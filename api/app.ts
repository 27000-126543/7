/**
 * This is a API server
 */

import express, {
  type Request,
  type Response,
  type NextFunction,
} from 'express'
import cors from 'cors'
import path from 'path'
import dotenv from 'dotenv'
import { fileURLToPath } from 'url'
import type { PrismaClient } from '../generated/prisma/client.js'
import type { WebSocketManager } from './lib/websocket.js'
import type { TaskScheduler } from './lib/taskScheduler.js'
import type { ImaginaryMonitor } from './lib/imaginaryMonitor.js'
import type { MaterialDatabaseManager } from './lib/materialDatabase.js'
import authRoutes from './routes/auth.js'
import taskRoutes from './routes/tasks.js'
import structureRoutes from './routes/structure.js'
import approvalRoutes from './routes/approval.js'
import userRoutes from './routes/users.js'
import groupRoutes from './routes/groups.js'
import materialRoutes from './routes/materials.js'
import dashboardRoutes from './routes/dashboard.js'
import exportRoutes from './routes/export.js'
import { optionalAuthMiddleware } from './middleware/auth.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

dotenv.config()

const app: express.Application = express()

app.use(cors())
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

app.use((req: Request, res: Response, next: NextFunction) => {
  const prisma = req.app.get('prisma') as PrismaClient
  const wsManager = req.app.get('wsManager') as WebSocketManager
  const taskScheduler = req.app.get('taskScheduler') as TaskScheduler
  const imaginaryMonitor = req.app.get('imaginaryMonitor') as ImaginaryMonitor
  const materialDB = req.app.get('materialDB') as MaterialDatabaseManager

  if (prisma) req.prisma = prisma
  if (wsManager) req.wsManager = wsManager
  if (taskScheduler) req.taskScheduler = taskScheduler
  if (imaginaryMonitor) req.imaginaryMonitor = imaginaryMonitor
  if (materialDB) req.materialDB = materialDB

  next()
})

app.use(optionalAuthMiddleware)

app.use('/api/auth', authRoutes)
app.use('/api/tasks', taskRoutes)
app.use('/api/structure', structureRoutes)
app.use('/api/approvals', approvalRoutes)
app.use('/api/users', userRoutes)
app.use('/api/groups', groupRoutes)
app.use('/api/materials', materialRoutes)
app.use('/api/dashboard', dashboardRoutes)
app.use('/api/export', exportRoutes)

app.use(
  '/api/health',
  (req: Request, res: Response, next: NextFunction): void => {
    res.status(200).json({
      success: true,
      message: 'ok',
    })
  },
)

app.use((error: Error, req: Request, res: Response, next: NextFunction) => {
  res.status(500).json({
    success: false,
    error: 'Server internal error',
  })
})

app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: 'API not found',
  })
})

export default app
