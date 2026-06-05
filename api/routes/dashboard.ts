import { Router, type Request, type Response } from 'express'
import { getPrisma } from '../lib/prisma.js'
import { TaskStatus, ApprovalStatus } from '../../generated/prisma/enums.js'

const router = Router()

router.get('/stats', async (req: Request, res: Response): Promise<void> => {
  try {
    const prisma = await getPrisma()

    const totalTasks = await prisma.calculationTask.count()
    const completedTasks = await prisma.calculationTask.count({
      where: { status: TaskStatus.COMPLETED }
    })
    const runningTasks = await prisma.calculationTask.count({
      where: {
        status: {
          in: [
            TaskStatus.STRUCTURE_VALIDATING,
            TaskStatus.SUPERCELL_GENERATING,
            TaskStatus.FORCE_CONSTANT_CALCULATING,
            TaskStatus.PHONON_SOLVING,
            TaskStatus.THERMODYNAMIC_INTEGRATING
          ]
        }
      }
    })
    const errorTasks = await prisma.calculationTask.count({
      where: { status: TaskStatus.ERROR }
    })
    const pendingTasks = await prisma.calculationTask.count({
      where: { status: TaskStatus.PENDING_SUBMIT }
    })

    const totalUsers = await prisma.user.count()
    const totalGroups = await prisma.researchGroup.count()
    const totalMaterials = await prisma.materialDatabase.count()

    const pendingApprovals = await prisma.approval.count({
      where: {
        status: {
          in: [ApprovalStatus.PENDING_LEADER, ApprovalStatus.PENDING_DIRECTOR]
        }
      }
    })

    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const todayTasks = await prisma.calculationTask.count({
      where: {
        createdAt: {
          gte: today
        }
      }
    })

    const todayCompleted = await prisma.calculationTask.count({
      where: {
        status: TaskStatus.COMPLETED,
        updatedAt: {
          gte: today
        }
      }
    })

    const tasksWithImaginary = await prisma.calculationTask.count({
      where: {
        hasUnresolvedImaginaryFreq: true
      }
    })

    const suspendedGroups = await prisma.researchGroup.count({
      where: { isSuspended: true }
    })

    res.json({
      success: true,
      data: {
        totalTasks,
        completedTasks,
        runningTasks,
        errorTasks,
        pendingTasks,
        totalUsers,
        totalGroups,
        totalMaterials,
        pendingApprovals,
        todayTasks,
        todayCompleted,
        tasksWithImaginary,
        suspendedGroups,
        completionRate: totalTasks > 0
          ? ((completedTasks / totalTasks) * 100).toFixed(1)
          : '0'
      }
    })
  } catch (error) {
    console.error('[Dashboard] 获取统计卡片数据错误:', error)
    res.status(500).json({
      success: false,
      error: '获取统计数据失败'
    })
  }
})

router.get('/group-performance', async (req: Request, res: Response): Promise<void> => {
  try {
    const { days = 30 } = req.query

    const prisma = await getPrisma()

    const groups = await prisma.researchGroup.findMany({
      include: {
        leader: {
          select: {
            id: true,
            name: true
          }
        },
        _count: {
          select: {
            members: true,
            tasks: true
          }
        }
      }
    })

    const startDate = new Date()
    startDate.setDate(startDate.getDate() - Number(days))

    const groupTaskStats = await prisma.calculationTask.groupBy({
      by: ['researchGroupId', 'status'],
      where: {
        createdAt: {
          gte: startDate
        }
      },
      _count: {
        id: true
      }
    })

    const groupCompletedStats = await prisma.calculationTask.groupBy({
      by: ['researchGroupId'],
      where: {
        status: TaskStatus.COMPLETED,
        updatedAt: {
          gte: startDate
        }
      },
      _avg: {
        progress: true
      }
    })

    const groupImaginaryStats = await prisma.calculationTask.groupBy({
      by: ['researchGroupId'],
      where: {
        hasUnresolvedImaginaryFreq: true,
        createdAt: {
          gte: startDate
        }
      },
      _count: {
        id: true
      }
    })

    const performanceData = groups.map(group => {
      const groupTasks = groupTaskStats.filter(s => s.researchGroupId === group.id)
      const totalPeriodTasks = groupTasks.reduce((sum, s) => sum + s._count.id, 0)
      const completedPeriodTasks = groupTasks.find(s => s.status === TaskStatus.COMPLETED)?._count.id || 0
      const errorPeriodTasks = groupTasks.find(s => s.status === TaskStatus.ERROR)?._count.id || 0
      const imaginaryCount = groupImaginaryStats.find(s => s.researchGroupId === group.id)?._count.id || 0

      const avgProgress = groupCompletedStats.find(s => s.researchGroupId === group.id)?._avg.progress || 0

      return {
        groupId: group.id,
        groupName: group.name,
        leaderName: group.leader.name,
        memberCount: group._count.members,
        totalTasks: group._count.tasks,
        periodTotalTasks: totalPeriodTasks,
        periodCompletedTasks: completedPeriodTasks,
        periodErrorTasks: errorPeriodTasks,
        periodImaginaryCount: imaginaryCount,
        completionRate: totalPeriodTasks > 0
          ? ((completedPeriodTasks / totalPeriodTasks) * 100).toFixed(1)
          : '0',
        errorRate: totalPeriodTasks > 0
          ? ((errorPeriodTasks / totalPeriodTasks) * 100).toFixed(1)
          : '0',
        imaginaryRate: totalPeriodTasks > 0
          ? ((imaginaryCount / totalPeriodTasks) * 100).toFixed(1)
          : '0',
        avgProgress: avgProgress ? Number(avgProgress.toFixed(1)) : 0,
        isSuspended: group.isSuspended,
        consecutiveImaginaryCount: group.consecutiveImaginaryCount
      }
    })

    performanceData.sort((a, b) => Number(b.completionRate) - Number(a.completionRate))

    res.json({
      success: true,
      data: performanceData
    })
  } catch (error) {
    console.error('[Dashboard] 获取课题组性能数据错误:', error)
    res.status(500).json({
      success: false,
      error: '获取课题组性能数据失败'
    })
  }
})

router.get('/task-distribution', async (req: Request, res: Response): Promise<void> => {
  try {
    const { days = 30 } = req.query

    const prisma = await getPrisma()

    const statusDistribution = await prisma.calculationTask.groupBy({
      by: ['status'],
      _count: {
        id: true
      }
    })

    const startDate = new Date()
    startDate.setDate(startDate.getDate() - Number(days))

    const dailyStats = await prisma.calculationTask.groupBy({
      by: ['status'],
      where: {
        createdAt: {
          gte: startDate
        }
      },
      _count: {
        id: true
      }
    })

    const formulaStats = await prisma.calculationTask.findMany({
      select: {
        crystalStructure: {
          select: {
            formula: true
          }
        }
      },
      where: {
        createdAt: {
          gte: startDate
        }
      }
    })

    const formulaCount: Record<string, number> = {}
    formulaStats.forEach(task => {
      const formula = task.crystalStructure.formula
      formulaCount[formula] = (formulaCount[formula] || 0) + 1
    })

    const topFormulas = Object.entries(formulaCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([formula, count]) => ({ formula, count }))

    const spaceGroupStats = await prisma.calculationTask.findMany({
      select: {
        crystalStructure: {
          select: {
            spaceGroup: true,
            spaceGroupNumber: true
          }
        }
      },
      where: {
        createdAt: {
          gte: startDate
        }
      }
    })

    const spaceGroupCount: Record<string, number> = {}
    spaceGroupStats.forEach(task => {
      const sg = task.crystalStructure.spaceGroup
      spaceGroupCount[sg] = (spaceGroupCount[sg] || 0) + 1
    })

    const topSpaceGroups = Object.entries(spaceGroupCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([spaceGroup, count]) => ({ spaceGroup, count }))

    const crystalSystemDistribution = [
      { name: '三斜', range: [1, 2], count: 0 },
      { name: '单斜', range: [3, 15], count: 0 },
      { name: '正交', range: [16, 74], count: 0 },
      { name: '四方', range: [75, 142], count: 0 },
      { name: '三方', range: [143, 167], count: 0 },
      { name: '六方', range: [168, 194], count: 0 },
      { name: '立方', range: [195, 230], count: 0 }
    ]

    spaceGroupStats.forEach(task => {
      const sgNum = task.crystalStructure.spaceGroupNumber
      for (const system of crystalSystemDistribution) {
        if (sgNum >= system.range[0] && sgNum <= system.range[1]) {
          system.count++
          break
        }
      }
    })

    const dailyTrend: Array<{ date: string; created: number; completed: number }> = []
    for (let i = Number(days) - 1; i >= 0; i--) {
      const dayStart = new Date()
      dayStart.setDate(dayStart.getDate() - i)
      dayStart.setHours(0, 0, 0, 0)

      const dayEnd = new Date(dayStart)
      dayEnd.setHours(23, 59, 59, 999)

      const createdCount = await prisma.calculationTask.count({
        where: {
          createdAt: {
            gte: dayStart,
            lte: dayEnd
          }
        }
      })

      const completedCount = await prisma.calculationTask.count({
        where: {
          status: TaskStatus.COMPLETED,
          updatedAt: {
            gte: dayStart,
            lte: dayEnd
          }
        }
      })

      dailyTrend.push({
        date: dayStart.toISOString().split('T')[0],
        created: createdCount,
        completed: completedCount
      })
    }

    res.json({
      success: true,
      data: {
        statusDistribution: statusDistribution.map(s => ({
          status: s.status,
          count: s._count.id
        })),
        periodDistribution: dailyStats.map(s => ({
          status: s.status,
          count: s._count.id
        })),
        topFormulas,
        topSpaceGroups,
        crystalSystemDistribution: crystalSystemDistribution.map(s => ({
          name: s.name,
          count: s.count
        })),
        dailyTrend
      }
    })
  } catch (error) {
    console.error('[Dashboard] 获取任务分布数据错误:', error)
    res.status(500).json({
      success: false,
      error: '获取任务分布数据失败'
    })
  }
})

export default router
