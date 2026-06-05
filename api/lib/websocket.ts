/**
 * WebSocket 管理器
 * 集成 socket.io，实现实时日志、状态和结果推送
 */
import { Server as HTTPServer } from 'http'
import { Server, Socket } from 'socket.io'
import { TaskStatus } from '../../generated/prisma/enums.js'
import type { CalculationResults } from '@/types'

export interface LogMessage {
  taskId: string
  level: 'info' | 'warn' | 'error'
  message: string
  timestamp: Date
}

export interface StatusMessage {
  taskId: string
  status: TaskStatus
  progress: number
  timestamp: Date
}

export interface ResultMessage {
  taskId: string
  result: CalculationResults
  timestamp: Date
}

export class WebSocketManager {
  private io: Server | null = null
  private taskRooms: Map<string, Set<string>> = new Map()
  private clientRooms: Map<string, Set<string>> = new Map()

  init(server: HTTPServer): void {
    if (this.io) {
      console.warn('[WebSocketManager] 已经初始化')
      return
    }

    this.io = new Server(server, {
      cors: {
        origin: '*',
        methods: ['GET', 'POST'],
        credentials: true,
      },
      transports: ['websocket', 'polling'],
    })

    this.io.on('connection', (socket: Socket) => {
      console.log(`[WebSocketManager] 客户端连接: ${socket.id}`)

      this.clientRooms.set(socket.id, new Set())

      socket.on('join-task', (taskId: string) => {
        this.joinTaskRoom(socket, taskId)
      })

      socket.on('leave-task', (taskId: string) => {
        this.leaveTaskRoom(socket, taskId)
      })

      socket.on('disconnect', () => {
        console.log(`[WebSocketManager] 客户端断开: ${socket.id}`)
        this.cleanupClient(socket.id)
      })

      socket.on('error', (error) => {
        console.error(`[WebSocketManager] 客户端错误 ${socket.id}:`, error)
      })
    })

    console.log('[WebSocketManager] 初始化完成')
  }

  private joinTaskRoom(socket: Socket, taskId: string): void {
    socket.join(`task:${taskId}`)

    if (!this.taskRooms.has(taskId)) {
      this.taskRooms.set(taskId, new Set())
    }
    this.taskRooms.get(taskId)!.add(socket.id)

    const clientRooms = this.clientRooms.get(socket.id)
    if (clientRooms) {
      clientRooms.add(taskId)
    }

    console.log(`[WebSocketManager] 客户端 ${socket.id} 加入任务房间: ${taskId}`)
  }

  private leaveTaskRoom(socket: Socket, taskId: string): void {
    socket.leave(`task:${taskId}`)

    const taskClients = this.taskRooms.get(taskId)
    if (taskClients) {
      taskClients.delete(socket.id)
      if (taskClients.size === 0) {
        this.taskRooms.delete(taskId)
      }
    }

    const clientRooms = this.clientRooms.get(socket.id)
    if (clientRooms) {
      clientRooms.delete(taskId)
    }

    console.log(`[WebSocketManager] 客户端 ${socket.id} 离开任务房间: ${taskId}`)
  }

  private cleanupClient(socketId: string): void {
    const clientRooms = this.clientRooms.get(socketId)
    if (clientRooms) {
      clientRooms.forEach(taskId => {
        const taskClients = this.taskRooms.get(taskId)
        if (taskClients) {
          taskClients.delete(socketId)
          if (taskClients.size === 0) {
            this.taskRooms.delete(taskId)
          }
        }
      })
    }
    this.clientRooms.delete(socketId)
  }

  sendLog(taskId: string, level: 'info' | 'warn' | 'error', message: string): void {
    if (!this.io) {
      console.warn('[WebSocketManager] 未初始化')
      return
    }

    const logMessage: LogMessage = {
      taskId,
      level,
      message,
      timestamp: new Date(),
    }

    this.io.to(`task:${taskId}`).emit('task:log', logMessage)
    console.log(`[WebSocketManager] 发送日志 ${taskId} [${level}]: ${message.substring(0, 50)}...`)
  }

  sendStatus(taskId: string, status: TaskStatus, progress: number): void {
    if (!this.io) {
      console.warn('[WebSocketManager] 未初始化')
      return
    }

    const statusMessage: StatusMessage = {
      taskId,
      status,
      progress,
      timestamp: new Date(),
    }

    this.io.to(`task:${taskId}`).emit('task:status', statusMessage)
    console.log(`[WebSocketManager] 发送状态 ${taskId}: ${status} (${progress}%)`)
  }

  sendResult(taskId: string, result: CalculationResults): void {
    if (!this.io) {
      console.warn('[WebSocketManager] 未初始化')
      return
    }

    const resultMessage: ResultMessage = {
      taskId,
      result,
      timestamp: new Date(),
    }

    this.io.to(`task:${taskId}`).emit('task:result', resultMessage)
    console.log(`[WebSocketManager] 发送结果 ${taskId}`)
  }

  sendError(taskId: string, error: string): void {
    if (!this.io) {
      console.warn('[WebSocketManager] 未初始化')
      return
    }

    this.io.to(`task:${taskId}`).emit('task:error', {
      taskId,
      error,
      timestamp: new Date(),
    })
    console.error(`[WebSocketManager] 发送错误 ${taskId}: ${error}`)
  }

  broadcast(message: string, data?: unknown): void {
    if (!this.io) {
      console.warn('[WebSocketManager] 未初始化')
      return
    }

    this.io.emit('broadcast', { message, data, timestamp: new Date() })
  }

  getTaskRoomSize(taskId: string): number {
    return this.taskRooms.get(taskId)?.size || 0
  }

  getTotalConnections(): number {
    return this.io?.engine.clientsCount || 0
  }

  getActiveRooms(): string[] {
    return Array.from(this.taskRooms.keys())
  }

  disconnect(): void {
    if (this.io) {
      this.io.close()
      this.io = null
      this.taskRooms.clear()
      this.clientRooms.clear()
      console.log('[WebSocketManager] 已断开')
    }
  }

  getIO(): Server | null {
    return this.io
  }
}

export const websocketManager = new WebSocketManager()
export default websocketManager
