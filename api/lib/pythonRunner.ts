/**
 * Python 脚本执行器
 * 负责执行晶格动力学计算引擎，实时捕获输出和日志
 */
import { spawn, ChildProcess } from 'child_process'
import path from 'path'
import { fileURLToPath } from 'url'
import type { CrystalStructure, CalculationParameters, CalculationResults } from '@/types'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

export interface CalculationResult {
  success: boolean
  results?: CalculationResults
  error?: string
  exitCode?: number
}

export interface LogEntry {
  level: 'info' | 'warn' | 'error'
  message: string
  timestamp: Date
}

export type LogCallback = (taskId: string, level: 'info' | 'warn' | 'error', message: string) => void
export type ProgressCallback = (taskId: string, progress: number) => void

export class PythonRunner {
  private runningProcesses: Map<string, ChildProcess> = new Map()
  private pythonPath: string
  private enginePath: string

  constructor() {
    this.pythonPath = process.env.PYTHON_PATH || 'python3'
    this.enginePath = path.resolve(__dirname, '../../engine/main.py')
  }

  private parseLogLevel(line: string): 'info' | 'warn' | 'error' {
    const lowerLine = line.toLowerCase()
    if (lowerLine.includes('error') || lowerLine.includes('exception')) {
      return 'error'
    }
    if (lowerLine.includes('warn') || lowerLine.includes('warning')) {
      return 'warn'
    }
    return 'info'
  }

  private extractProgress(line: string): number | null {
    const progressMatch = line.match(/progress[:\s]+(\d+\.?\d*)%/i)
    if (progressMatch) {
      const progress = parseFloat(progressMatch[1])
      return isNaN(progress) ? null : Math.min(100, Math.max(0, progress))
    }
    return null
  }

  private tryParseResult(stdoutData: string): CalculationResults | null {
    try {
      const jsonMatch = stdoutData.match(/\{[\s\S]*"phononDispersion"[\s\S]*\}/)
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]) as CalculationResults
      }

      const lines = stdoutData.split('\n').filter(line => line.trim())
      for (let i = lines.length - 1; i >= 0; i--) {
        try {
          const parsed = JSON.parse(lines[i])
          if (parsed && parsed.phononDispersion) {
            return parsed as CalculationResults
          }
        } catch {
          continue
        }
      }
      return null
    } catch {
      return null
    }
  }

  async runCalculation(
    taskId: string,
    structureData: CrystalStructure,
    parameters: CalculationParameters,
    onLog?: LogCallback,
    onProgress?: ProgressCallback
  ): Promise<CalculationResult> {
    return new Promise((resolve, reject) => {
      const inputData = JSON.stringify({
        taskId,
        structure: structureData,
        parameters,
      })

      console.log(`[PythonRunner] 启动计算任务: ${taskId}`)
      console.log(`[PythonRunner] Python路径: ${this.pythonPath}`)
      console.log(`[PythonRunner] 引擎路径: ${this.enginePath}`)

      const pythonProcess = spawn(this.pythonPath, [this.enginePath], {
        cwd: path.dirname(this.enginePath),
        env: {
          ...process.env,
          PYTHONUNBUFFERED: '1',
          PYTHONIOENCODING: 'utf-8',
        },
      })

      this.runningProcesses.set(taskId, pythonProcess)

      let stdoutData = ''
      let stderrData = ''

      pythonProcess.stdout?.on('data', (data: Buffer) => {
        const text = data.toString('utf-8')
        stdoutData += text

        const lines = text.split('\n').filter(line => line.trim())
        for (const line of lines) {
          const progress = this.extractProgress(line)
          if (progress !== null && onProgress) {
            onProgress(taskId, progress)
          }

          const level = this.parseLogLevel(line)
          if (onLog) {
            onLog(taskId, level, line.trim())
          }
        }
      })

      pythonProcess.stderr?.on('data', (data: Buffer) => {
        const text = data.toString('utf-8')
        stderrData += text

        const lines = text.split('\n').filter(line => line.trim())
        for (const line of lines) {
          const level = this.parseLogLevel(line)
          if (onLog) {
            onLog(taskId, level, line.trim())
          }
        }
      })

      pythonProcess.on('error', (error) => {
        console.error(`[PythonRunner] 进程错误 ${taskId}:`, error)
        this.runningProcesses.delete(taskId)
        reject({
          success: false,
          error: `进程启动失败: ${error.message}`,
        })
      })

      pythonProcess.on('close', (code) => {
        console.log(`[PythonRunner] 进程结束 ${taskId}, 退出码: ${code}`)
        this.runningProcesses.delete(taskId)

        if (code === 0) {
          const results = this.tryParseResult(stdoutData)
          if (results) {
            resolve({
              success: true,
              results,
              exitCode: code,
            })
          } else {
            resolve({
              success: false,
              error: '无法解析计算结果',
              exitCode: code,
            })
          }
        } else {
          resolve({
            success: false,
            error: stderrData || `计算进程异常退出，退出码: ${code}`,
            exitCode: code,
          })
        }
      })

      if (pythonProcess.stdin) {
        pythonProcess.stdin.write(inputData)
        pythonProcess.stdin.end()
      }
    })
  }

  cancelCalculation(taskId: string): boolean {
    const process = this.runningProcesses.get(taskId)
    if (process) {
      console.log(`[PythonRunner] 取消计算任务: ${taskId}`)
      process.kill('SIGTERM')

      setTimeout(() => {
        if (!process.killed) {
          console.warn(`[PythonRunner] 强制终止进程: ${taskId}`)
          process.kill('SIGKILL')
        }
      }, 5000)

      this.runningProcesses.delete(taskId)
      return true
    }
    return false
  }

  isRunning(taskId: string): boolean {
    return this.runningProcesses.has(taskId)
  }

  getRunningCount(): number {
    return this.runningProcesses.size
  }
}

export const pythonRunner = new PythonRunner()
export default pythonRunner
