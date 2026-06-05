import { Router, type Request, type Response } from 'express'
import { getPrisma } from '../lib/prisma.js'
import { TaskStatus, ApprovalStatus } from '../../generated/prisma/enums.js'

const router = Router()

router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      status,
      groupId,
      userId,
      materialName,
      spaceGroup,
      dateFrom,
      dateTo
    } = req.query

    const prisma = await getPrisma()

    const where: any = {}

    if (status && typeof status === 'string') {
      where.status = status as TaskStatus
    }

    if (groupId && typeof groupId === 'string') {
      where.researchGroupId = groupId
    }

    if (userId && typeof userId === 'string') {
      where.userId = userId
    }

    if (materialName && typeof materialName === 'string') {
      where.crystalStructure = {
        formula: {
          contains: materialName
        }
      }
    }

    if (spaceGroup && typeof spaceGroup === 'string') {
      where.crystalStructure = {
        ...where.crystalStructure,
        spaceGroup: {
          contains: spaceGroup
        }
      }
    }

    if (dateFrom || dateTo) {
      where.createdAt = {}
      if (dateFrom && typeof dateFrom === 'string') {
        where.createdAt.gte = new Date(dateFrom)
      }
      if (dateTo && typeof dateTo === 'string') {
        where.createdAt.lte = new Date(dateTo)
      }
    }

    const tasks = await prisma.calculationTask.findMany({
      where,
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
        crystalStructure: {
          select: {
            id: true,
            formula: true,
            spaceGroup: true,
            spaceGroupNumber: true
          }
        },
        approval: {
          select: {
            id: true,
            status: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    res.json({
      success: true,
      data: tasks
    })
  } catch (error) {
    console.error('[Tasks] 获取任务列表错误:', error)
    res.status(500).json({
      success: false,
      error: '获取任务列表失败'
    })
  }
})

router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params

    const prisma = await getPrisma()
    const task = await prisma.calculationTask.findUnique({
      where: { id },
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
        crystalStructure: true,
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

    if (!task) {
      res.status(404).json({
        success: false,
        error: '任务不存在'
      })
      return
    }

    res.json({
      success: true,
      data: task
    })
  } catch (error) {
    console.error('[Tasks] 获取任务详情错误:', error)
    res.status(500).json({
      success: false,
      error: '获取任务详情失败'
    })
  }
})

router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      name,
      userId,
      researchGroupId,
      crystalStructure,
      parameters,
      cifData,
      poscarData
    } = req.body

    if (!name || !userId || !researchGroupId || !crystalStructure) {
      res.status(400).json({
        success: false,
        error: '缺少必要参数'
      })
      return
    }

    const prisma = await getPrisma()

    const structure = await prisma.crystalStructure.create({
      data: {
        formula: crystalStructure.formula,
        spaceGroup: crystalStructure.spaceGroup,
        spaceGroupNumber: crystalStructure.spaceGroupNumber,
        lattice: crystalStructure.lattice,
        atoms: crystalStructure.atoms,
        needsSupercell: crystalStructure.needsSupercell || false,
        supercellMatrix: crystalStructure.supercellMatrix,
        cifData,
        poscarData
      }
    })

    const task = await prisma.calculationTask.create({
      data: {
        name,
        userId,
        researchGroupId,
        crystalStructureId: structure.id,
        status: TaskStatus.PENDING_SUBMIT,
        parameters: parameters || {},
        amplitude: parameters?.displacementAmplitude || 0.01
      },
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
    })

    res.status(201).json({
      success: true,
      data: task
    })
  } catch (error) {
    console.error('[Tasks] 创建任务错误:', error)
    res.status(500).json({
      success: false,
      error: '创建任务失败'
    })
  }
})

router.post('/:id/submit', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params

    const prisma = await getPrisma()

    const task = await prisma.calculationTask.findUnique({
      where: { id }
    })

    if (!task) {
      res.status(404).json({
        success: false,
        error: '任务不存在'
      })
      return
    }

    if (task.status !== TaskStatus.PENDING_SUBMIT) {
      res.status(400).json({
        success: false,
        error: '任务状态不允许提交'
      })
      return
    }

    const updatedTask = await prisma.calculationTask.update({
      where: { id },
      data: {
        status: TaskStatus.STRUCTURE_VALIDATING,
        progress: 5,
        logs: {
          push: {
            id: `log-${Date.now()}`,
            level: 'info',
            message: '任务已提交，开始结构验证',
            timestamp: new Date().toISOString()
          }
        }
      },
      include: {
        user: {
          select: {
            id: true,
            name: true
          }
        },
        researchGroup: {
          select: {
            id: true,
            name: true
          }
        },
        crystalStructure: {
          select: {
            formula: true,
            spaceGroup: true
          }
        }
      }
    })

    await prisma.approval.create({
      data: {
        taskId: id,
        status: ApprovalStatus.PENDING_LEADER
      }
    })

    res.json({
      success: true,
      data: updatedTask
    })
  } catch (error) {
    console.error('[Tasks] 提交任务错误:', error)
    res.status(500).json({
      success: false,
      error: '提交任务失败'
    })
  }
})

router.post('/:id/cancel', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params

    const prisma = await getPrisma()

    const task = await prisma.calculationTask.findUnique({
      where: { id }
    })

    if (!task) {
      res.status(404).json({
        success: false,
        error: '任务不存在'
      })
      return
    }

    if (task.status === TaskStatus.COMPLETED || task.status === TaskStatus.ERROR) {
      res.status(400).json({
        success: false,
        error: '已完成或出错的任务无法取消'
      })
      return
    }

    const updatedTask = await prisma.calculationTask.update({
      where: { id },
      data: {
        status: TaskStatus.ERROR,
        logs: {
          push: {
            id: `log-${Date.now()}`,
            level: 'warn',
            message: '任务已被用户取消',
            timestamp: new Date().toISOString()
          }
        }
      }
    })

    res.json({
      success: true,
      data: updatedTask
    })
  } catch (error) {
    console.error('[Tasks] 取消任务错误:', error)
    res.status(500).json({
      success: false,
      error: '取消任务失败'
    })
  }
})

router.delete('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params

    const prisma = await getPrisma()

    const task = await prisma.calculationTask.findUnique({
      where: { id },
      include: {
        approval: true,
        materialDatabase: true
      }
    })

    if (!task) {
      res.status(404).json({
        success: false,
        error: '任务不存在'
      })
      return
    }

    if (task.approval?.archived) {
      res.status(400).json({
        success: false,
        error: '已归档的任务无法删除'
      })
      return
    }

    if (task.approval) {
      await prisma.approval.delete({
        where: { id: task.approval.id }
      })
    }

    await prisma.calculationTask.delete({
      where: { id }
    })

    await prisma.crystalStructure.delete({
      where: { id: task.crystalStructureId }
    })

    res.json({
      success: true,
      data: { message: '任务删除成功' }
    })
  } catch (error) {
    console.error('[Tasks] 删除任务错误:', error)
    res.status(500).json({
      success: false,
      error: '删除任务失败'
    })
  }
})

router.get('/:id/logs', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params

    const prisma = await getPrisma()
    const task = await prisma.calculationTask.findUnique({
      where: { id },
      select: {
        logs: true
      }
    })

    if (!task) {
      res.status(404).json({
        success: false,
        error: '任务不存在'
      })
      return
    }

    res.json({
      success: true,
      data: task.logs
    })
  } catch (error) {
    console.error('[Tasks] 获取任务日志错误:', error)
    res.status(500).json({
      success: false,
      error: '获取任务日志失败'
    })
  }
})

router.get('/:id/results', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params

    const prisma = await getPrisma()
    const task = await prisma.calculationTask.findUnique({
      where: { id },
      select: {
        id: true,
        status: true,
        results: true,
        crystalStructure: {
          select: {
            formula: true,
            spaceGroup: true
          }
        }
      }
    })

    if (!task) {
      res.status(404).json({
        success: false,
        error: '任务不存在'
      })
      return
    }

    if (task.status !== TaskStatus.COMPLETED) {
      res.status(400).json({
        success: false,
        error: '任务尚未完成，无法获取结果'
      })
      return
    }

    res.json({
      success: true,
      data: task.results
    })
  } catch (error) {
    console.error('[Tasks] 获取计算结果错误:', error)
    res.status(500).json({
      success: false,
      error: '获取计算结果失败'
    })
  }
})

export default router
