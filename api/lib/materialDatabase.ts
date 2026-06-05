/**
 * 材料数据库管理器
 * 负责将审批通过的任务归档到材料数据库，提供材料搜索功能
 */
import { getPrisma } from './prisma.js'
import { ApprovalStatus } from '../../generated/prisma/enums.js'
import type { CalculationTask, CalculationResults, CrystalStructure, PhononDispersionData, DOSData, ThermodynamicData } from '@/types'

export interface MaterialSearchFilters {
  formula?: string
  spaceGroup?: string
  hasNoImaginaryFreq?: boolean
  archivedBy?: string
  archivedFrom?: Date
  archivedTo?: Date
  page?: number
  pageSize?: number
}

export interface MaterialDatabaseEntry {
  id: string
  taskId: string
  formula: string
  spaceGroup: string
  structure: CrystalStructure
  results: CalculationResults
  hasImaginaryFreq: boolean
  minFrequency: number
  maxFrequency: number
  archivedBy: string
  archivedAt: Date
  task: CalculationTask
}

export interface ArchiveResult {
  success: boolean
  materialId?: string
  error?: string
}

export interface SearchResult<T> {
  data: T[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export class MaterialDatabaseManager {
  private parseResults(phononData: unknown, thermodynamicData: unknown): CalculationResults {
    const phonon = phononData as { dispersion: PhononDispersionData; dos: DOSData }
    const thermodynamic = thermodynamicData as ThermodynamicData[]

    return {
      id: '',
      taskId: '',
      phononDispersion: phonon.dispersion,
      densityOfStates: phonon.dos,
      thermodynamicProperties: thermodynamic,
      calculatedAt: new Date(),
    }
  }

  private transformToEntry(material: {
    id: string
    taskId: string
    formula: string
    spaceGroup: string
    structureData: unknown
    phononData: unknown
    thermodynamicData: unknown
    archivedBy: string
    createdAt: Date
    task: {
      id: string
      name: string
      userId: string
      researchGroupId: string
      crystalStructure: unknown
      status: string
      progress: number
      imaginaryFrequencyCount: number
      amplitudeAdjustmentCount: number
      hasUnresolvedImaginaryFreq: boolean
      results?: unknown
      createdAt: Date
      updatedAt: Date
    }
  }): MaterialDatabaseEntry {
    const structure = material.structureData as unknown as CrystalStructure
    const results = this.parseResults(material.phononData, material.thermodynamicData)

    let minFrequency = Infinity
    let maxFrequency = -Infinity
    let hasImaginaryFreq = false

    for (const band of results.phononDispersion.bands) {
      for (const freq of band.frequency) {
        if (freq < 0) {
          hasImaginaryFreq = true
        }
        minFrequency = Math.min(minFrequency, freq)
        maxFrequency = Math.max(maxFrequency, freq)
      }
    }

    return {
      id: material.id,
      taskId: material.taskId,
      formula: material.formula,
      spaceGroup: material.spaceGroup,
      structure,
      results,
      hasImaginaryFreq,
      minFrequency,
      maxFrequency,
      archivedBy: material.archivedBy,
      archivedAt: material.createdAt,
      task: material.task as unknown as CalculationTask,
    }
  }

  async archiveTask(taskId: string, approverId: string): Promise<ArchiveResult> {
    const prisma = await getPrisma()

    try {
      const task = await prisma.calculationTask.findUnique({
        where: { id: taskId },
        include: {
          crystalStructure: true,
          approval: true,
          user: true,
          researchGroup: true,
        },
      })

      if (!task) {
        return {
          success: false,
          error: `任务 ${taskId} 不存在`,
        }
      }

      if (!task.approval) {
        return {
          success: false,
          error: `任务 ${taskId} 没有审批记录`,
        }
      }

      const approvalStatus = task.approval.status as unknown as ApprovalStatus
      if (approvalStatus !== ApprovalStatus.APPROVED) {
        return {
          success: false,
          error: `任务 ${taskId} 未通过审批，当前状态: ${approvalStatus}`,
        }
      }

      if (!task.results) {
        return {
          success: false,
          error: `任务 ${taskId} 没有计算结果，无法归档`,
        }
      }

      const existingArchive = await prisma.materialDatabase.findFirst({
        where: { taskId },
      })

      if (existingArchive) {
        return {
          success: false,
          error: `任务 ${taskId} 已归档`,
        }
      }

      const calculationTask = task as unknown as CalculationTask
      const results = calculationTask.results!
      const structure = calculationTask.structure

      const resultsData = results as unknown as {
        phononDispersion: PhononDispersionData
        densityOfStates: DOSData
        thermodynamicProperties: ThermodynamicData[]
      }

      const material = await prisma.materialDatabase.create({
        data: {
          taskId,
          formula: structure.formula,
          spaceGroup: structure.spaceGroup,
          structureData: structure as unknown as object,
          phononData: {
            dispersion: resultsData.phononDispersion,
            dos: resultsData.densityOfStates,
          } as unknown as object,
          thermodynamicData: resultsData.thermodynamicProperties as unknown as object,
          approvalId: task.approval.id,
          archivedBy: approverId,
        },
      })

      await prisma.approval.update({
        where: { id: task.approval.id },
        data: {
          status: ApprovalStatus.ARCHIVED,
          archived: true,
          archivedAt: new Date(),
        },
      })

      await prisma.calculationTask.update({
        where: { id: taskId },
        data: {
          updatedAt: new Date(),
        },
      })

      console.log(
        `[MaterialDatabase] 任务 ${taskId} 已归档到材料数据库，` +
        `材料ID: ${material.id}, 分子式: ${structure.formula}`
      )

      return {
        success: true,
        materialId: material.id,
      }
    } catch (error) {
      console.error(`[MaterialDatabase] 归档失败 ${taskId}:`, error)
      return {
        success: false,
        error: error instanceof Error ? error.message : '归档失败',
      }
    }
  }

  async searchMaterials(filters: MaterialSearchFilters): Promise<SearchResult<MaterialDatabaseEntry>> {
    const prisma = await getPrisma()
    const page = filters.page || 1
    const pageSize = filters.pageSize || 20
    const skip = (page - 1) * pageSize

    const where: Record<string, unknown> = {}

    if (filters.formula) {
      where.formula = {
        contains: filters.formula,
        mode: 'insensitive',
      }
    }

    if (filters.spaceGroup) {
      where.spaceGroup = {
        contains: filters.spaceGroup,
        mode: 'insensitive',
      }
    }

    if (filters.archivedBy) {
      where.archivedBy = filters.archivedBy
    }

    if (filters.archivedFrom) {
      where.createdAt = {
        gte: filters.archivedFrom,
      }
    }

    if (filters.archivedTo) {
      where.createdAt = {
        ...(where.createdAt as object),
        lte: filters.archivedTo,
      }
    }

    const [total, materials] = await Promise.all([
      prisma.materialDatabase.count({ where }),
      prisma.materialDatabase.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        include: {
          task: {
            include: {
              user: true,
              researchGroup: true,
            },
          },
        },
      }),
    ])

    const data = materials.map(m => this.transformToEntry(m as unknown as Parameters<typeof this.transformToEntry>[0]))

    if (filters.hasNoImaginaryFreq !== undefined) {
      const filtered = data.filter(m => m.hasImaginaryFreq !== filters.hasNoImaginaryFreq)
      return {
        data: filtered,
        total: filtered.length,
        page,
        pageSize,
        totalPages: Math.ceil(filtered.length / pageSize),
      }
    }

    console.log(
      `[MaterialDatabase] 搜索完成，找到 ${total} 条记录，` +
      `返回第 ${page} 页，共 ${Math.ceil(total / pageSize)} 页`
    )

    return {
      data,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    }
  }

  async getMaterialById(materialId: string): Promise<MaterialDatabaseEntry | null> {
    const prisma = await getPrisma()

    const material = await prisma.materialDatabase.findUnique({
      where: { id: materialId },
      include: {
        task: {
          include: {
            user: true,
            researchGroup: true,
            approval: true,
          },
        },
      },
    })

    if (!material) {
      return null
    }

    return this.transformToEntry(material as unknown as Parameters<typeof this.transformToEntry>[0])
  }

  async getMaterialByTaskId(taskId: string): Promise<MaterialDatabaseEntry | null> {
    const prisma = await getPrisma()

    const material = await prisma.materialDatabase.findFirst({
      where: { taskId },
      include: {
        task: {
          include: {
            user: true,
            researchGroup: true,
            approval: true,
          },
        },
      },
    })

    if (!material) {
      return null
    }

    return this.transformToEntry(material as unknown as Parameters<typeof this.transformToEntry>[0])
  }

  async deleteMaterial(materialId: string, operatorId: string): Promise<boolean> {
    const prisma = await getPrisma()

    try {
      const material = await prisma.materialDatabase.findUnique({
        where: { id: materialId },
      })

      if (!material) {
        console.warn(`[MaterialDatabase] 材料 ${materialId} 不存在`)
        return false
      }

      await prisma.$transaction([
        prisma.materialDatabase.delete({
          where: { id: materialId },
        }),
        prisma.approval.updateMany({
          where: { taskId: material.taskId },
          data: {
            status: ApprovalStatus.APPROVED,
            archived: false,
            archivedAt: null,
          },
        }),
      ])

      console.log(
        `[MaterialDatabase] 材料 ${materialId} 已被操作员 ${operatorId} 删除`
      )

      return true
    } catch (error) {
      console.error(`[MaterialDatabase] 删除材料失败 ${materialId}:`, error)
      return false
    }
  }

  async getStats(): Promise<{
    totalMaterials: number
    uniqueFormulas: number
    materialsWithNoImaginary: number
    archivedThisMonth: number
  }> {
    const prisma = await getPrisma()

    const now = new Date()
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)

    const [total, thisMonth] = await Promise.all([
      prisma.materialDatabase.count(),
      prisma.materialDatabase.count({
        where: {
          createdAt: {
            gte: monthStart,
          },
        },
      }),
    ])

    const uniqueFormulas = await prisma.materialDatabase.groupBy({
      by: ['formula'],
      _count: {
        formula: true,
      },
    })

    const allMaterials = await prisma.materialDatabase.findMany({
      select: { phononData: true },
    })

    let materialsWithNoImaginary = 0
    for (const m of allMaterials) {
      try {
        const phonon = m.phononData as unknown as { dispersion: PhononDispersionData }
        const hasImaginary = phonon.dispersion.bands.some(band =>
          band.frequency.some(freq => freq < 0)
        )
        if (!hasImaginary) {
          materialsWithNoImaginary++
        }
      } catch {
        continue
      }
    }

    return {
      totalMaterials: total,
      uniqueFormulas: uniqueFormulas.length,
      materialsWithNoImaginary,
      archivedThisMonth: thisMonth,
    }
  }

  async getSimilarMaterials(structure: CrystalStructure, limit: number = 5): Promise<MaterialDatabaseEntry[]> {
    const prisma = await getPrisma()

    const materials = await prisma.materialDatabase.findMany({
      where: {
        spaceGroup: structure.spaceGroup,
      },
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        task: {
          include: {
            user: true,
            researchGroup: true,
          },
        },
      },
    })

    return materials.map(m => this.transformToEntry(m as unknown as Parameters<typeof this.transformToEntry>[0]))
  }
}

export const materialDatabaseManager = new MaterialDatabaseManager()
export default materialDatabaseManager
