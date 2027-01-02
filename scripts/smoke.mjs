// 本地 HTTP 冒烟（阶段 4 / m14688）：起本地 wrangler dev，逐个 GET 22 个静态路由断言 200 且恰有 1 个 <h1>，
// 再断言 /api/site-config 200、未知写方法 405、未登记写方法 405、超限 429。
// 依赖本地 D1（先 npm run build；如本地库未初始化：npm run db:migrate:local && npm run db:seed:local）。
// CI 中作为可选步骤（workflow 里 if: false），本地手动执行：npm run smoke:http
import { spawn } from 'node:child_process'
import { existsSync, openSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const ROOT = process.cwd()
const PORT = Number(process.env.SMOKE_PORT || 8788)
const BASE = 'http://127.0.0.1:' + PORT
const LOG = join(tmpdir(), 'zelm-smoke-wrangler.log')

if (!existsSync(resolve(ROOT, '.output/server/index.mjs'))) {
  console.error('[smoke] 缺少 .output/server/index.mjs，请先运行 npm run build')
  process.exit(1)
}

export const STATIC_ROUTES = [
  '/',
  '/admin',
  '/admin/content',
  '/admin/dashboard',
  '/admin/reports',
  '/admin/site-config',
  '/admin/users',
  '/chat',
  '/community',
  '/community/new',
  '/me',
  '/me/badges',
  '/me/favorites',
  '/notifications',
  '/settings',
  '/study-room/life',
  '/study-room/resources',
  '/study-room/works',
  '/tools',
  '/tools/breathing',
  '/tools/countdown',
  '/tools/pomodoro',
  '/tools/stopwatch',
  '/tools/todo',
  '/tools/week-plan',
]

const results = []
function check(name, ok, detail = '') {
  results.push({ name, ok, detail })
  console.log((ok ? 'PASS' : 'FAIL') + ' ' + name + (detail ? ' — ' + detail : ''))
}

function h1Count(html) {
  return (html.match(/<h1[\s>]/gi) || []).length
}

async function waitReady(ms) {
  const deadline = Date.now() + ms
  while (Date.now() < deadline) {
    try {
      const res = await fetch(BASE + '/', { headers: { accept: 'text/html' } })
      if (res.status) return true
    } catch {}
    await new Promise((r) => setTimeout(r, 500))
  }
  return false
}

const out = openSync(LOG, 'w')
// 阶段 5：直接 spawn 真实 node 进程（wrangler-dist/cli.js），不走 shell:true 的 .cmd 包装脚本，
// 这样退出时 taskkill /pid <node pid> /T /F 才能连同 cli.js 拉起的 workerd 子进程一起终止，避免残留进程锁住 .output/public。
const WRANGLER_CLI = resolve(ROOT, 'node_modules/wrangler/wrangler-dist/cli.js')
if (!existsSync(WRANGLER_CLI)) {
  console.error('[smoke] 未找到本地 wrangler：' + WRANGLER_CLI + '，请先 npm install')
  process.exit(1)
}
const child = spawn(
  process.execPath,
  [WRANGLER_CLI, 'dev', '--ip', '127.0.0.1', '--port', String(PORT), '--show-interactive-dev-session=false'],
  {
    cwd: ROOT,
    stdio: ['ignore', out, out],
    shell: false,
    windowsHide: true,
    env: { ...process.env, NO_PROXY: '*' },
  },
)

function killProcessTree(proc) {
  const pid = proc?.pid
  if (!pid) return Promise.resolve()
  return new Promise((resolvePromise) => {
    if (process.platform === 'win32') {
      // 真实 node 进程 pid：/T 连同 cli.js 拉起的 workerd 等子孙进程一并结束
      const tk = spawn('taskkill', ['/pid', String(pid), '/T', '/F'], { stdio: 'ignore', shell: false, windowsHide: true })
      tk.on('exit', () => resolvePromise())
      tk.on('error', () => { try { proc.kill('SIGKILL') } catch {} ; resolvePromise() })
      return
    }
    try { proc.kill('SIGTERM') } catch {}
    const timer = setTimeout(() => { try { proc.kill('SIGKILL') } catch {} ; resolvePromise() }, 1500)
    proc.once('exit', () => { clearTimeout(timer); resolvePromise() })
  })
}

let exitCode = 1
try {
  const ready = await waitReady(60000)
  if (!ready) {
    console.error('[smoke] wrangler dev 未在 60s 内就绪，日志：' + LOG)
    process.exitCode = 1
  } else {
    for (const route of STATIC_ROUTES) {
      const res = await fetch(BASE + route, { headers: { accept: 'text/html' }, redirect: 'manual' })
      const html = await res.text()
      const n = h1Count(html)
      check('GET ' + route + ' 200 且恰 1 个 h1', res.status === 200 && n === 1, 'status=' + res.status + ' h1=' + n)
    }

    const cfg = await fetch(BASE + '/api/site-config')
    check('GET /api/site-config 200', cfg.status === 200, 'status=' + cfg.status)

    const unknownMethod = await fetch(BASE + '/api/posts', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: '{}' })
    check('未知写方法 PUT /api/posts 405', unknownMethod.status === 405, 'status=' + unknownMethod.status + ' allow=' + (unknownMethod.headers.get('allow') || ''))

    const unregistered = await fetch(BASE + '/api/site-config', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })
    check('未登记写方法 POST /api/site-config 405', unregistered.status === 405, 'status=' + unregistered.status + ' allow=' + (unregistered.headers.get('allow') || ''))

    // 超限 429：注册接口 IP 维度 5 次/小时；第 6 次应 429
    let last = 0
    for (let i = 0; i < 6; i++) {
      const res = await fetch(BASE + '/api/auth/register', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ nickname: 'smoke' + i, password: 'SmokePass123!', confirm_password: 'SmokePass123!' }),
      })
      last = res.status
      if (last === 429) break
    }
    check('注册接口超限 429', last === 429, 'last=' + last)
  }
} finally {
  await killProcessTree(child)
  await new Promise((r) => setTimeout(r, 800))
  const failed = results.filter((r) => !r.ok)
  console.log('\n[smoke] ' + (results.length - failed.length) + '/' + results.length + ' PASS')
  if (failed.length) {
    console.log('失败项：')
    for (const f of failed) console.log(' - ' + f.name + (f.detail ? ' (' + f.detail + ')' : ''))
    exitCode = 1
  } else {
    exitCode = 0
  }
  process.exit(exitCode)
}
