import { getDb } from '../utils/db'
import { badRequest, queryInt, queryString } from '../utils/api'
import {
  listPublicFeed,
  PUBLIC_FEED_KINDS,
  PUBLIC_FEED_KEYWORD_MAX,
  type PublicFeedFilterKind,
} from '~/queries/publicFeed'

// GET /api/public-feed?kind=diary|resource|work&q=关键词&page=1&pageSize=10
// 公共空间「公开内容」：diaries/resources/works 三表 is_public=1 AND published=1 聚合流（D-041）
// 阶段 10：kind 过滤（缺省三表聚合，非法值 400）；q 关键词（LIKE ? ESCAPE '\'，% _ \ 已转义，最长 60 字）
export default defineEventHandler(async (event) => {
  const page = queryInt(event, 'page', 1, 1, 100000)
  const pageSize = queryInt(event, 'pageSize', 10, 1, 50)

  const rawKind = queryString(event, 'kind')
  if (rawKind && !PUBLIC_FEED_KINDS.includes(rawKind as PublicFeedFilterKind)) {
    badRequest('kind 不合法')
  }
  const kind = rawKind ? (rawKind as PublicFeedFilterKind) : undefined

  const rawQ = queryString(event, 'q')
  const q = rawQ ? Array.from(rawQ).slice(0, PUBLIC_FEED_KEYWORD_MAX).join('') : undefined

  const data = await listPublicFeed(getDb(event), page, pageSize, { kind, q })
  return { data }
})
