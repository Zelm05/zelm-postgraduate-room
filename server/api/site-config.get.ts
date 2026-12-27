import { getSiteConfig } from '../../queries'
import { getDb } from '../utils/db'

export default defineEventHandler((event) => getSiteConfig(getDb(event)))
