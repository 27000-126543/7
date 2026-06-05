/**
 * 虚频监控器
 * 监控计算中的虚频情况，自动调整振幅，检查组连续虚频次数
 */
import { getPrisma } from './prisma.js'
import websocketManager from './websocket.js'
import type { ImaginaryRegion, CalculationTask } from '@/types'

export interface ImaginaryCheckResult {
  hasImaginary: boolean
  imaginaryRegions: ImaginaryRegion[]
  minImaginaryFrequency: number
  totalImaginaryModes: number
}

export interface AmplitudeAdjustmentResult {
  newAmplitude: number
  shouldRetry: boolean
  reason: string
}

export interface GroupSuspensionCheckResult {
  shouldSuspend: boolean
  consecutiveCount: number
  threshold: number
  suspensionDuration: number
}

export interface AmplitudeAdjustmentRecord {
  taskId: string
  attemptNumber: number
  amplitude: number
  minImaginaryFrequency?: number
  createdAt: Date
}

export class ImaginaryMonitor {
  private consecutiveImaginaryThreshold: number = 3
  private suspensionDurationHours: number = 24
  private minAmplitude: number = 0.01
  private maxAmplitude: number = 0.5
  private amplitudeAdjustmentFactor: number = 1.5

  constructor(options?: {
    consecutiveThreshold?: number
    suspensionDurationHours?: number
    minAmplitude?: number
    maxAmplitude?: number
    adjustmentFactor?: number
  }) {
    if (options?.consecutiveThreshold !== undefined) {
      this.consecutiveImaginaryThreshold = options.consecutiveThreshold
    }
    if (options?.suspensionDurationHours !== undefined) {
      this.suspensionDurationHours = options.suspensionDurationHours
    }
    if (options?.minAmplitude !== undefined) {
      this.minAmplitude = options.minAmplitude
    }
    if (options?.maxAmplitude !== undefined) {
      this.maxAmplitude = options.maxAmplitude
    }
    if (options?.adjustmentFactor !== undefined) {
      this.amplitudeAdjustmentFactor = options.adjustmentFactor
    }
  }

  checkImaginary(taskId: string, frequencies: number[][]): ImaginaryCheckResult {
    const imaginaryRegions: ImaginaryRegion[] = []
    let minImaginaryFrequency = 0
    let totalImaginaryModes = 0
    let currentRegion: ImaginaryRegion | null = null

    for (let bandIdx = 0; bandIdx < frequencies.length; bandIdx++) {
      const band = frequencies[bandIdx]

      for (let qIdx = 0; qIdx < band.length; qIdx++) {
        const freq = band[qIdx]

        if (freq < 0) {
          totalImaginaryModes++

          if (freq < minImaginaryFrequency) {
            minImaginaryFrequency = freq
          }

          if (!currentRegion) {
            currentRegion = {
              start: qIdx,
              end: qIdx,
              minFreq: freq,
            }
          } else {
            currentRegion.end = qIdx
            if (freq < currentRegion.minFreq) {
              currentRegion.minFreq = freq
            }
          }
        } else {
          if (currentRegion) {
            imaginaryRegions.push(currentRegion)
            currentRegion = null
          }
        }
      }

      if (currentRegion) {
        imaginaryRegions.push(currentRegion)
        currentRegion = null
      }
    }

    const hasImaginary = totalImaginaryModes > 0

    console.log(
      `[ImaginaryMonitor] 任务 ${taskId} 虚频检查: ${hasImaginary ? '发现虚频' : '无虚频'}, ` +
      `虚频模式数: ${totalImaginaryModes}, 最小虚频: ${minImaginaryFrequency.toFixed(4)}`
    )

    if (hasImaginary) {
      websocketManager.sendLog(
        taskId,
        'warn',
        `检测到 ${totalImaginaryModes} 个虚频模式，最小虚频: ${minImaginaryFrequency.toFixed(4)} THz`
      )
    }

    return {
      hasImaginary,
      imaginaryRegions,
      minImaginaryFrequency,
      totalImaginaryModes,
    }
  }

  adjustAmplitude(
    currentAmplitude: number,
    minImaginaryFreq: number,
    maxAdjustments: number = 5,
    currentAttempt: number = 0
  ): AmplitudeAdjustmentResult {
    if (currentAttempt >= maxAdjustments) {
      return {
        newAmplitude: currentAmplitude,
        shouldRetry: false,
        reason: `已达到最大调整次数 (${maxAdjustments})`,
      }
    }

    const imaginaryMagnitude = Math.abs(minImaginaryFreq)
    let newAmplitude: number

    if (imaginaryMagnitude < 0.1) {
      newAmplitude = currentAmplitude * this.amplitudeAdjustmentFactor
    } else if (imaginaryMagnitude < 1) {
      newAmplitude = currentAmplitude * this.amplitudeAdjustmentFactor * 1.2
    } else {
      newAmplitude = currentAmplitude * this.amplitudeAdjustmentFactor * 1.5
    }

    newAmplitude = Math.min(newAmplitude, this.maxAmplitude)
    newAmplitude = Math.max(newAmplitude, this.minAmplitude)

    if (newAmplitude >= this.maxAmplitude && currentAmplitude >= this.maxAmplitude) {
      return {
        newAmplitude: currentAmplitude,
        shouldRetry: false,
        reason: `振幅已达上限 (${this.maxAmplitude})，无法继续调整`,
      }
    }

    if (newAmplitude === currentAmplitude) {
      return {
        newAmplitude: currentAmplitude,
        shouldRetry: false,
        reason: '振幅调整后无变化，停止重试',
      }
    }

    console.log(
      `[ImaginaryMonitor] 振幅调整: ${currentAmplitude.toFixed(4)} → ${newAmplitude.toFixed(4)}, ` +
      `尝试次数: ${currentAttempt + 1}/${maxAdjustments}`
    )

    return {
      newAmplitude,
      shouldRetry: true,
      reason: `虚频幅度 ${imaginaryMagnitude.toFixed(4)} THz，调整振幅重试`,
    }
  }

  async checkGroupSuspension(groupId: string): Promise<GroupSuspensionCheckResult> {
    const prisma = await getPrisma()

    const group = await prisma.researchGroup.findUnique({
      where: { id: groupId },
      include: {
        tasks: {
          orderBy: { createdAt: 'desc' },
          take: this.consecutiveImaginaryThreshold + 1,
        },
      },
    })

    if (!group) {
      throw new Error(`研究组 ${groupId} 不存在`)
    }

    if (group.isSuspended) {
      return {
        shouldSuspend: true,
        consecutiveCount: group.consecutiveImaginaryCount,
        threshold: this.consecutiveImaginaryThreshold,
        suspensionDuration: this.suspensionDurationHours,
      }
    }

    const recentTasks = group.tasks || []
    let consecutiveCount = 0

    for (const task of recentTasks) {
      if (task.hasUnresolvedImaginaryFreq) {
        consecutiveCount++
      } else {
        break
      }
    }

    await prisma.researchGroup.update({
      where: { id: groupId },
      data: {
        consecutiveImaginaryCount: consecutiveCount,
      },
    })

    const shouldSuspend = consecutiveCount >= this.consecutiveImaginaryThreshold

    if (shouldSuspend && !group.isSuspended) {
      await prisma.researchGroup.update({
        where: { id: groupId },
        data: {
          isSuspended: true,
        },
      })

      console.warn(
        `[ImaginaryMonitor] 研究组 ${groupId} 因连续 ${consecutiveCount} 次虚频被暂停，` +
        `封禁时长: ${this.suspensionDurationHours} 小时`
      )

      websocketManager.broadcast(
        `研究组「${group.name}」因连续 ${consecutiveCount} 次出现未解决虚频，已被暂停计算权限`,
        { groupId, groupName: group.name, consecutiveCount }
      )
    }

    return {
      shouldSuspend,
      consecutiveCount,
      threshold: this.consecutiveImaginaryThreshold,
      suspensionDuration: this.suspensionDurationHours,
    }
  }

  async recordAdjustment(
    taskId: string,
    attemptNumber: number,
    amplitude: number,
    minImaginaryFrequency?: number
  ): Promise<void> {
    const prisma = await getPrisma()

    const task = await prisma.calculationTask.findUnique({
      where: { id: taskId },
      select: { amplitudeAdjustmentHistory: true },
    })

    if (!task) {
      throw new Error(`任务 ${taskId} 不存在`)
    }

    const history = task.amplitudeAdjustmentHistory as unknown as AmplitudeAdjustmentRecord[]
    const newRecord: AmplitudeAdjustmentRecord = {
      taskId,
      attemptNumber,
      amplitude,
      minImaginaryFrequency,
      createdAt: new Date(),
    }
    history.push(newRecord)

    await prisma.calculationTask.update({
      where: { id: taskId },
      data: {
        amplitudeAdjustmentCount: attemptNumber,
        amplitudeAdjustmentHistory: history as unknown as object,
        amplitude,
        minImaginaryFreq: minImaginaryFrequency,
      },
    })

    console.log(
      `[ImaginaryMonitor] 记录振幅调整: 任务 ${taskId}, 第 ${attemptNumber} 次, ` +
      `振幅 ${amplitude.toFixed(4)}`
    )
  }

  async resetGroupConsecutiveCount(groupId: string): Promise<void> {
    const prisma = await getPrisma()

    await prisma.researchGroup.update({
      where: { id: groupId },
      data: {
        consecutiveImaginaryCount: 0,
        isSuspended: false,
      },
    })

    console.log(`[ImaginaryMonitor] 研究组 ${groupId} 连续虚频计数已重置`)
  }

  getThreshold(): number {
    return this.consecutiveImaginaryThreshold
  }

  getSuspensionDuration(): number {
    return this.suspensionDurationHours
  }
}

export const imaginaryMonitor = new ImaginaryMonitor()
export default imaginaryMonitor
