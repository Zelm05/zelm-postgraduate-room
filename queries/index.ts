// 只读查询模块出口：导出 SELECT 系列读函数（D-003 / DATABASE.md §3）；v3 V2（D-037）起 diaries/resources/works 查询层同时承载归属写入
export { getSiteConfig } from './site-config'
export { getHomeDiaries, getDiaries, getDiaryBySlug } from './diaries'
export { getResources, getResourceById } from './resources'
export { getWorks, getWorkBySlug } from './works'
export { makeExcerpt, toPlainText } from './excerpt'

// IA.md §3.3 命名别名（与阶段 7 任务书命名等价）
export { getHomeDiaries as listLatestDiaries, getDiaries as listPublishedDiaries, getDiaryBySlug as getPublishedDiaryBySlug } from './diaries'
export { getResources as listPublishedResources } from './resources'
export { getWorks as listPublishedWorks } from './works'
export { getWorkBySlug as getPublishedWorkBySlug } from './works'
