import { ROUTES } from './routes'

// 状态文案单一来源（IA.md §5）：空态 H-1 / L-1~L-6 / D-1，错误态 E-1 / E-2
export type EmptyVariant = 'sheet' | 'checklist' | 'calendar' | 'frame' | 'missing'

export interface EmptyStateCopy {
  title: string
  description: string
  variant: EmptyVariant
  actionLabel?: string
  actionTo?: string
}

export type EmptyPresetId = 'H-1' | 'L-1' | 'L-4' | 'L-5' | 'L-6' | 'D-1' | 'D-2' | 'D-3' | 'C-1' | 'C-2' | 'F-1' | 'F-2' | 'M-1' | 'M-2' | 'N-1' | 'B-1'

export const EMPTY_STATE_PRESETS: Record<EmptyPresetId, EmptyStateCopy> = {
  'H-1': { title: '还没有日记', description: '新的记录出现后会显示在这里。', variant: 'sheet' },
  'L-1': { title: '还没有公开的日记', description: '站主发布第一篇日记后会出现在这里。', variant: 'sheet' },
  'L-4': { title: '资料库还是空的', description: '新资料整理好后会放到这里。', variant: 'sheet' },
  'L-5': {
    title: '这个科目还没有资料',
    description: '可以切换到其他科目看看。',
    variant: 'sheet',
    actionLabel: '查看全部资料',
    actionTo: ROUTES.resources,
  },
  'L-6': { title: '还没有项目作品', description: '新的项目作品完成后会展示在这里。', variant: 'frame' },
  'D-1': {
    title: '找不到这篇日记',
    description: '它可能已经下线，或链接有误。',
    variant: 'missing',
    actionLabel: '返回生活记录列表',
    actionTo: ROUTES.life,
  },
  // 项目作品详情未命中（D-019）：与 D-1 同语义（404 态），文案换为项目作品
  'D-2': {
    title: '找不到这个项目作品',
    description: '它可能已经下线，或链接有误。',
    variant: 'missing',
    actionLabel: '返回项目作品列表',
    actionTo: ROUTES.works,
  },
  // 公共空间 C-1 / C-2（IA v2 §5.1）与帖子未命中 D-3（IA v2 §5.3，R6）
  'C-1': {
    title: '还没有帖子',
    description: '来发第一帖吧。',
    variant: 'sheet',
    actionLabel: '发帖',
  },
  'C-2': {
    title: '还没有评论',
    description: '来说点什么吧。',
    variant: 'sheet',
    actionLabel: '写评论',
  },
  'D-3': {
    title: '帖子已删除或不可见',
    description: '它可能已被作者删除或平台处理。',
    variant: 'missing',
    actionLabel: '返回公共空间',
    actionTo: ROUTES.community,
  },
  // 好友 / 私信 / 通知（IA v2 §5.1，R7）
  'F-1': {
    title: '还没有好友',
    description: '去公共空间找同路的伙伴。',
    variant: 'sheet',
    actionLabel: '去公共空间',
    actionTo: ROUTES.community,
  },
  'F-2': {
    title: '没有新的申请',
    description: '有申请时会出现在这里。',
    variant: 'sheet',
  },
  'M-1': {
    title: '还没有会话',
    description: '',
    variant: 'sheet',
    actionLabel: '去公共空间',
    actionTo: ROUTES.community,
  },
  'M-2': {
    title: '打个招呼吧',
    description: '',
    variant: 'sheet',
  },
  'N-1': {
    title: '暂无通知',
    description: '有新消息时会出现在这里。',
    variant: 'sheet',
  },
  // 勋章墙（IA §4.12）
  'B-1': {
    title: '还没有勋章',
    description: '多参与公共空间与内容分享，勋章会出现在这里。',
    variant: 'sheet',
    actionLabel: '去生活记录',
    actionTo: ROUTES.life,
  },
}

export type ErrorPresetId = 'E-1' | 'E-2'

export interface ErrorStateCopy {
  title: string
  description: string
  variant: 'block' | 'page'
}

export const ERROR_STATE_PRESETS: Record<ErrorPresetId, ErrorStateCopy> = {
  'E-1': { title: '内容暂时没有加载出来', description: '请稍后刷新页面重试。', variant: 'block' },
  'E-2': { title: '页面暂时打不开', description: '请稍后刷新重试。', variant: 'page' },
}
