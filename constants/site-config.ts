import type { SiteConfig, SubjectOption, WeatherOption } from '~/types/content'
import { DEFAULT_NAV_ITEMS } from '~/constants/nav'

// 品牌名（v3 定稿：Zelm Postgraduate Room，纯英文）；DB 里 site.title 的历史值留待后续迁移，界面字标统一用此处
export const BRAND_NAME = 'Zelm Postgraduate Room'

// 缺配置时的代码默认值（DATABASE.md §2.1：未配置的键由服务端使用代码默认值兜底）
export const DEFAULT_SUBJECTS: SubjectOption[] = [
  { value: 'politics', label: '政治', order: 1 },
  { value: 'english', label: '英语', order: 2 },
  { value: 'math', label: '数学', order: 3 },
  { value: 'major', label: '专业课', order: 4 },
]

export const DEFAULT_WEATHER: WeatherOption[] = [
  { value: 'sunny', label: '晴', emoji: '☀️' },
  { value: 'cloudy', label: '多云', emoji: '⛅' },
  { value: 'overcast', label: '阴', emoji: '☁️' },
  { value: 'rain', label: '小雨', emoji: '🌧️' },
  { value: 'windy', label: '大风', emoji: '💨' },
]

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  'site.title': BRAND_NAME,
  'site.slogan': '',
  'site.description': 'Zelm Postgraduate Room：记录复习日常、整理资料与项目作品，和同学一起坐下来学习。',
  'nav.items': DEFAULT_NAV_ITEMS.map(({ key, label }) => ({ key, label })),
  'home.hero.subtitle': '',
  'home.hero.note': '',
  'home.hero.slogans': [],
  'resources.subjects': DEFAULT_SUBJECTS,
  'weather': DEFAULT_WEATHER,
  // 考研初试日期（YYYY-MM-DD）；改日期只改 site_config 同名键，过期后首页倒计时胶囊自动隐藏
  'home.countdown.date': '2027-12-18',
}
