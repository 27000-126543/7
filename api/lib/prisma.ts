/**
 * Prisma 单例客户端
 * 负责数据库连接管理和实例复用
 */
import { PrismaClient } from '../../generated/prisma/client.js'
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

let prisma: PrismaClient
let isConnected = false

const createPrismaClient = (): PrismaClient => {
  const dbUrl = process.env.DATABASE_URL || 'file:./dev.db'
  const filePath = dbUrl.replace('file:', '')
  const absolutePath = path.resolve(__dirname, '../../', filePath)
  
  console.log(`[Prisma] 数据库路径: ${absolutePath}`)
  
  const adapter = new PrismaBetterSqlite3({ url: absolutePath })
  
  const client = new PrismaClient({
    adapter,
    log: [
      { level: 'error', emit: 'event' },
      { level: 'warn', emit: 'event' },
    ],
  })

  client.$on('error', (e) => {
    console.error('[Prisma] 数据库错误:', e.message)
  })

  client.$on('warn', (e) => {
    console.warn('[Prisma] 警告:', e.message)
  })

  return client
}

const testConnection = async (client: PrismaClient): Promise<boolean> => {
  try {
    const result = await client.$queryRaw`SELECT 1 as test`
    return Array.isArray(result) && result.length > 0
  } catch (error) {
    console.error('[Prisma] 连接测试失败:', error)
    return false
  }
}

const getPrisma = async (): Promise<PrismaClient> => {
  if (!prisma) {
    prisma = createPrismaClient()

    try {
      await prisma.$connect()
      isConnected = await testConnection(prisma)

      if (isConnected) {
        console.log('[Prisma] 数据库连接成功')
      } else {
        console.error('[Prisma] 数据库连接失败: 无法执行查询')
      }
    } catch (error) {
      isConnected = false
      console.error('[Prisma] 数据库连接异常:', error)
      throw new Error('数据库连接失败，请检查配置')
    }
  }

  if (!isConnected) {
    throw new Error('数据库未连接，请稍后重试')
  }

  return prisma
}

export { prisma, getPrisma, isConnected }
export default prisma
