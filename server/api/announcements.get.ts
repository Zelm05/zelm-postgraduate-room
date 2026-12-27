import { getDb } from '~/server/utils/db'
import { listActiveAnnouncements } from '~/queries/announcements'

export default defineEventHandler(async (event) => {
  const db = getDb(event)
  const items = await listActiveAnnouncements(db)
  return { data: { items } }
})
