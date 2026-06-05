/**
 * 任务调度器
 * 管理计算任务队列，控制并发，支持任务取消
 */
import { pythonRunner, type LogCallback, type ProgressCallback } from './pythonRunner.js'
import { getPrisma } from './prisma.js'
import { TaskStatus } from '../../generated/prisma/enums.js'
import type { CalculationTask, CalculationResults } from '@/types'

export interface QueueTask {
  id: string
  status: TaskStatus
  priority: number
  addedAt: Date
  startedAt?: Date
  completedAt?: Date
}

export interface QueueStatus {
  waiting: QueueTask[]
  running: QueueTask[]
  completed: number
  failed: number
  maxConcurrency: number
}

export type StatusUpdateCallback = (taskId: string, status: TaskStatus, progress: number) => void
export type ResultCallback = (taskId: string, result: CalculationResults) => void
export type ErrorCallback = (taskId: string, error: string) => void

export class TaskScheduler {
  private waitingQueue: string[] = []
  private runningTasks: Set<string> = new Set()
  private completedTasks: number = 0
  private failedTasks: number = 0
  private maxConcurrency: number = 2
  private taskPriorities: Map<string, number> = new Map()

  private onStatusUpdate?: StatusUpdateCallback
  private onLog?: LogCallback
  private onProgress?: ProgressCallback
  private onResult?: ResultCallback
  private onError?: ErrorCallback

  constructor(maxConcurrency: number = 2) {
    this.maxConcurrency = maxConcurrency
  }

  setStatusUpdateCallback(callback: StatusUpdateCallback): void {
    this.onStatusUpdate = callback
  }

  setLogCallback(callback: LogCallback): void {
    this.onLog = callback
  }

  setProgressCallback(callback: ProgressCallback): void {
    this.onProgress = callback
  }

  setResultCallback(callback: ResultCallback): void {
    this.onResult = callback
  }

  setErrorCallback(callback: ErrorCallback): void {
    this.onError = callback
  }

  setMaxConcurrency(max: number): void {
    this.maxConcurrency = Math.max(1, max)
    this.processQueue()
  }

  async addTask(taskId: string, priority: number = 0): Promise<void> {
    if (this.waitingQueue.includes(taskId) || this.runningTasks.has(taskId)) {
      console.warn(`[TaskScheduler] 任务 ${taskId} 已在队列中`)
      return
    }

    this.taskPriorities.set(taskId, priority)
    this.waitingQueue.push(taskId)

    this.sortQueue()

    console.log(`[TaskScheduler] 任务 ${taskId} 已加入队列，当前等待: ${this.waitingQueue.length}`)

    await this.updateTaskStatus(taskId, TaskStatus.PENDING_SUBMIT, 0)
    this.processQueue()
  }

  private sortQueue(): void {
    this.waitingQueue.sort((a, b) => {
      const priorityA = this.taskPriorities.get(a) || 0
      const priorityB = this.taskPriorities.get(b) || 0
      return priorityB - priorityA
    })
  }

  private processQueue(): void {
    while (this.runningTasks.size < this.maxConcurrency && this.waitingQueue.length > 0) {
      const taskId = this.waitingQueue.shift()
      if (taskId) {
        this.executeTask(taskId)
      }
    }
  }

  private async executeTask(taskId: string): Promise<void> {
    this.runningTasks.add(taskId)
    console.log(`[TaskScheduler] 开始执行任务 ${taskId}, 并发数: ${this.runningTasks.size}/${this.maxConcurrency}`)

    try {
      const prisma = await getPrisma()
      const task = await prisma.calculationTask.findUnique({
        where: { id: taskId },
        include: { crystalStructure: true },
      })

      if (!task) {
        throw new Error(`任务 ${taskId} 不存在`)
      }

      const structure = task.crystalStructure as unknown as CalculationTask['structure']
      const parameters = task.parameters as unknown as CalculationTask['parameters']

      await this.updateTaskStatus(taskId, TaskStatus.STRUCTURE_VALIDATING, 10)

      const result = await pythonRunner.runCalculation(
        taskId,
        structure,
        parameters,
        (tid, level, message) => {
          if (this.onLog) {
            this.onLog(tid, level, message)
          }
        },
        (tid, progress) => {
          if (this.onProgress) {
            this.onProgress(tid, progress)
          }
        }
      )

      if (result.success && result.results) {
        this.completedTasks++
        await this.updateTaskStatus(taskId, TaskStatus.COMPLETED, 100)

        if (this.onResult) {
          this.onResult(taskId, result.results)
        }

        console.log(`[TaskScheduler] 任务 ${taskId} 完成`)
      } else {
        this.failedTasks++
        await this.updateTaskStatus(taskId, TaskStatus.ERROR, 0)

        if (this.onError) {
          this.onError(taskId, result.error || '计算失败')
        }

        console.error(`[TaskScheduler] 任务 ${taskId} 失败: ${result.error}`)
      }
    } catch (error) {
      this.failedTasks++
      const errorMessage = error instanceof Error ? error.message : '未知错误'
      await this.updateTaskStatus(taskId, TaskStatus.ERROR, 0)

      if (this.onError) {
        this.onError(taskId, errorMessage)
      }

      console.error(`[TaskScheduler] 任务 ${taskId} 异常:`, error)
    } finally {
      this.runningTasks.delete(taskId)
      this.taskPriorities.delete(taskId)
      this.processQueue()
    }
  }

  async cancelTask(taskId: string): Promise<boolean> {
    const waitIndex = this.waitingQueue.indexOf(taskId)
    if (waitIndex > -1) {
      this.waitingQueue.splice(waitIndex, 1)
      this.taskPriorities.delete(taskId)
      await this.updateTaskStatus(taskId, TaskStatus.ERROR, 0)
      console.log(`[TaskScheduler] 已取消等待中的任务 ${taskId}`)
      return true
    }

    if (this.runningTasks.has(taskId)) {
      const cancelled = pythonRunner.cancelCalculation(taskId)
      if (cancelled) {
        this.runningTasks.delete(taskId)
        this.taskPriorities.delete(taskId)
        await this.updateTaskStatus(taskId, TaskStatus.ERROR, 0)
        console.log(`[TaskScheduler] 已取消运行中的任务 ${taskId}`)
        return true
      }
    }

    return false
  }

  private async updateTaskStatus(taskId: string, status: TaskStatus, progress: number): Promise<void> {
    try {
      const prisma = await getPrisma()
      await prisma.calculationTask.update({
        where: { id: taskId },
        data: {
          status,
          progress,
          updatedAt: new Date(),
        },
      })

      if (this.onStatusUpdate) {
        this.onStatusUpdate(taskId, status, progress)
      }
    } catch (error) {
      console.error(`[TaskScheduler] 更新任务状态失败 ${taskId}:`, error)
    }
  }

  getQueueStatus(): QueueStatus {
    return {
      waiting: this.waitingQueue.map(id => ({
        id,
        status: TaskStatus.PENDING_SUBMIT,
        priority: this.taskPriorities.get(id) || 0,
        addedAt: new Date(),
      })),
      running: Array.from(this.runningTasks).map(id => ({
        id,
        status: TaskStatus.FORCE_CONSTANT_CALCULATING,
        priority: this.taskPriorities.get(id) || 0,
        addedAt: new Date(),
        startedAt: new Date(),
      })),
      completed: this.completedTasks,
      failed: this.failedTasks,
      maxConcurrency: this.maxConcurrency,
    }
  }

  isTaskRunning(taskId: string): boolean {
    return this.runningTasks.has(taskId)
  }

  isTaskWaiting(taskId: string): boolean {
    return this.waitingQueue.includes(taskId)
  }

  clearCompletedStats(): void {
    this.completedTasks = 0
    this.failedTasks = 0
  }
}

export const taskScheduler = new TaskScheduler(2)
export default taskScheduler
