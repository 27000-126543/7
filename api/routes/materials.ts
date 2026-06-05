import { Router, type Request, type Response } from 'express'
import { getPrisma } from '../lib/prisma.js'
import { UserRole } from '../../generated/prisma/enums.js'

const router = Router()

router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      formula,
      spaceGroup,
      spaceGroupNumber,
      minTemperature,
      maxTemperature,
      hasImaginaryFreq,
      page = 1,
      pageSize = 20
    } = req.query

    const prisma = await getPrisma()

    const where: any = {}

    if (formula && typeof formula === 'string') {
      where.formula = {
        contains: formula
      }
    }

    if (spaceGroup && typeof spaceGroup === 'string') {
      where.spaceGroup = {
        contains: spaceGroup
      }
    }

    if (spaceGroupNumber !== undefined) {
      where.structureData = {
        path: ['spaceGroupNumber'],
        equals: Number(spaceGroupNumber)
      }
    }

    if (hasImaginaryFreq !== undefined) {
      where.phononData = {
        path: ['imaginaryRegions'],
        array_contains: hasImaginaryFreq === 'true' ? {} : undefined
      }
    }

    const total = await prisma.materialDatabase.count({ where })

    const materials = await prisma.materialDatabase.findMany({
      where,
      skip: (Number(page) - 1) * Number(pageSize),
      take: Number(pageSize),
      include: {
        task: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true
              }
            },
            researchGroup: {
              select: {
                id: true,
                name: true
              }
            }
          }
        },
        approval: {
          include: {
            leader: {
              select: {
                id: true,
                name: true
              }
            },
            director: {
              select: {
                id: true,
                name: true
              }
            }
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    res.json({
      success: true,
      data: {
        items: materials,
        total,
        page: Number(page),
        pageSize: Number(pageSize)
      }
    })
  } catch (error) {
    console.error('[Materials] 搜索材料数据库错误:', error)
    res.status(500).json({
      success: false,
      error: '搜索材料数据库失败'
    })
  }
})

router.get('/stats', async (req: Request, res: Response): Promise<void> => {
  try {
    const prisma = await getPrisma()

    const totalMaterials = await prisma.materialDatabase.count()

    const formulaStats = await prisma.materialDatabase.groupBy({
      by: ['formula'],
      _count: {
        id: true
      },
      orderBy: {
        _count: {
          id: 'desc'
        }
      },
      take: 10
    })

    const spaceGroupStats = await prisma.materialDatabase.groupBy({
      by: ['spaceGroup'],
      _count: {
        id: true
      },
      orderBy: {
        _count: {
          id: 'desc'
        }
      },
      take: 10
    })

    const allGroups = await prisma.researchGroup.findMany()

    const groupTaskCounts = await Promise.all(
      allGroups.map(async (group) => {
        const count = await prisma.calculationTask.count({
          where: {
            researchGroupId: group.id,
            materialDatabase: {
              isNot: null
            }
          }
        })
        return {
          ...group,
          _count: { tasks: count }
        }
      })
    )

    const groupStats = groupTaskCounts.sort((a, b) => b._count.tasks - a._count.tasks)

    const recentMaterials = await prisma.materialDatabase.findMany({
      take: 5,
      orderBy: {
        createdAt: 'desc'
      },
      select: {
        id: true,
        formula: true,
        spaceGroup: true,
        createdAt: true
      }
    })

    const thisMonth = new Date()
    thisMonth.setDate(1)
    thisMonth.setHours(0, 0, 0, 0)

    const lastMonth = new Date(thisMonth)
    lastMonth.setMonth(lastMonth.getMonth() - 1)

    const thisMonthCount = await prisma.materialDatabase.count({
      where: {
        createdAt: {
          gte: thisMonth
        }
      }
    })

    const lastMonthCount = await prisma.materialDatabase.count({
      where: {
        createdAt: {
          gte: lastMonth,
          lt: thisMonth
        }
      }
    })

    res.json({
      success: true,
      data: {
        totalMaterials,
        thisMonthCount,
        lastMonthCount,
        growthRate: lastMonthCount > 0
          ? ((thisMonthCount - lastMonthCount) / lastMonthCount * 100).toFixed(1)
          : thisMonthCount > 0 ? '100' : '0',
        topFormulas: formulaStats.map(f => ({
          formula: f.formula,
          count: f._count.id
        })),
        topSpaceGroups: spaceGroupStats.map(s => ({
          spaceGroup: s.spaceGroup,
          count: s._count.id
        })),
        groupContributions: groupStats.map(g => ({
          groupId: g.id,
          groupName: g.name,
          count: g._count.tasks
        })),
        recentMaterials
      }
    })
  } catch (error) {
    console.error('[Materials] 获取数据库统计错误:', error)
    res.status(500).json({
      success: false,
      error: '获取数据库统计失败'
    })
  }
})

router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params

    const prisma = await getPrisma()

    const material = await prisma.materialDatabase.findUnique({
      where: { id },
      include: {
        task: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true
              }
            },
            researchGroup: {
              select: {
                id: true,
                name: true
              }
            },
            crystalStructure: true
          }
        },
        approval: {
          include: {
            leader: {
              select: {
                id: true,
                name: true
              }
            },
            director: {
              select: {
                id: true,
                name: true
              }
            }
          }
        }
      }
    })

    if (!material) {
      res.status(404).json({
        success: false,
        error: '材料不存在'
      })
      return
    }

    res.json({
      success: true,
      data: material
    })
  } catch (error) {
    console.error('[Materials] 获取材料详情错误:', error)
    res.status(500).json({
      success: false,
      error: '获取材料详情失败'
    })
  }
})

router.delete('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params

    const userRole = req.headers['x-user-role'] as string
    if (userRole !== UserRole.DIRECTOR && userRole !== UserRole.CHAIR && userRole !== UserRole.ADMIN) {
      res.status(403).json({
        success: false,
        error: '您没有权限删除材料'
      })
      return
    }

    const prisma = await getPrisma()

    const material = await prisma.materialDatabase.findUnique({
      where: { id },
      include: {
        approval: true
      }
    })

    if (!material) {
      res.status(404).json({
        success: false,
        error: '材料不存在'
      })
      return
    }

    if (material.approval) {
      await prisma.approval.update({
        where: { id: material.approvalId },
        data: {
          status: 'APPROVED',
          archived: false,
          archivedAt: null
        }
      })
    }

    await prisma.materialDatabase.delete({
      where: { id }
    })

    res.json({
      success: true,
      data: { message: '材料删除成功' }
    })
  } catch (error) {
    console.error('[Materials] 删除材料错误:', error)
    res.status(500).json({
      success: false,
      error: '删除材料失败'
    })
  }
})

export default router
