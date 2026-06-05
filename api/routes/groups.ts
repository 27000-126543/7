import { Router, type Request, type Response } from 'express'
import { getPrisma } from '../lib/prisma.js'
import { UserRole } from '../../generated/prisma/enums.js'

const router = Router()

router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { includeMembers = 'false', includeStats = 'false' } = req.query

    const prisma = await getPrisma()

    const include: any = {
      leader: {
        select: {
          id: true,
          name: true,
          email: true
        }
      }
    }

    if (includeMembers === 'true') {
      include.members = {
        select: {
          id: true,
          name: true,
          email: true,
          role: true
        }
      }
    }

    let groups: any[] = await prisma.researchGroup.findMany({
      include,
      orderBy: {
        createdAt: 'desc'
      }
    })

    if (includeStats === 'true') {
      const groupIds = groups.map(g => g.id)
      const taskStats = await prisma.calculationTask.groupBy({
        by: ['researchGroupId', 'status'],
        where: {
          researchGroupId: {
            in: groupIds
          }
        },
        _count: {
          id: true
        }
      })

      groups = groups.map(group => {
        const groupTaskStats = taskStats.filter(s => s.researchGroupId === group.id)
        const totalTasks = groupTaskStats.reduce((sum, s) => sum + s._count.id, 0)
        const completedTasks = groupTaskStats.find(s => s.status === 'COMPLETED')?._count.id || 0
        const runningTasks = groupTaskStats.filter(s =>
          !['COMPLETED', 'ERROR', 'PENDING_SUBMIT'].includes(s.status)
        ).reduce((sum, s) => sum + s._count.id, 0)
        const errorTasks = groupTaskStats.find(s => s.status === 'ERROR')?._count.id || 0

        return {
          ...group,
          stats: {
            totalTasks,
            completedTasks,
            runningTasks,
            errorTasks,
            memberCount: (group as any).members?.length || 0
          }
        }
      })
    }

    res.json({
      success: true,
      data: groups
    })
  } catch (error) {
    console.error('[Groups] 获取课题组列表错误:', error)
    res.status(500).json({
      success: false,
      error: '获取课题组列表失败'
    })
  }
})

router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, leaderId } = req.body

    const userRole = req.headers['x-user-role'] as string
    if (userRole !== UserRole.ADMIN && userRole !== UserRole.DIRECTOR && userRole !== UserRole.CHAIR) {
      res.status(403).json({
        success: false,
        error: '您没有权限创建课题组'
      })
      return
    }

    if (!name || !leaderId) {
      res.status(400).json({
        success: false,
        error: '课题组名称和负责人不能为空'
      })
      return
    }

    const prisma = await getPrisma()

    const existingGroup = await prisma.researchGroup.findFirst({
      where: { name }
    })

    if (existingGroup) {
      res.status(400).json({
        success: false,
        error: '该课题组名称已存在'
      })
      return
    }

    const leader = await prisma.user.findUnique({
      where: { id: leaderId }
    })

    if (!leader) {
      res.status(404).json({
        success: false,
        error: '负责人不存在'
      })
      return
    }

    const group = await prisma.researchGroup.create({
      data: {
        name,
        leaderId
      },
      include: {
        leader: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    })

    await prisma.user.update({
      where: { id: leaderId },
      data: {
        researchGroupId: group.id,
        role: UserRole.LEADER
      }
    })

    res.status(201).json({
      success: true,
      data: group
    })
  } catch (error) {
    console.error('[Groups] 创建课题组错误:', error)
    res.status(500).json({
      success: false,
      error: '创建课题组失败'
    })
  }
})

router.put('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params
    const { name, leaderId } = req.body

    const userRole = req.headers['x-user-role'] as string
    if (userRole !== UserRole.ADMIN && userRole !== UserRole.DIRECTOR && userRole !== UserRole.CHAIR) {
      res.status(403).json({
        success: false,
        error: '您没有权限修改课题组'
      })
      return
    }

    const prisma = await getPrisma()

    const existingGroup = await prisma.researchGroup.findUnique({
      where: { id }
    })

    if (!existingGroup) {
      res.status(404).json({
        success: false,
        error: '课题组不存在'
      })
      return
    }

    const updateData: any = {}

    if (name !== undefined) updateData.name = name
    if (leaderId !== undefined) {
      const newLeader = await prisma.user.findUnique({
        where: { id: leaderId }
      })
      if (!newLeader) {
        res.status(404).json({
          success: false,
          error: '新负责人不存在'
        })
        return
      }
      updateData.leaderId = leaderId

      await prisma.user.update({
        where: { id: leaderId },
        data: {
          researchGroupId: id,
          role: UserRole.LEADER
        }
      })
    }

    const group = await prisma.researchGroup.update({
      where: { id },
      data: updateData,
      include: {
        leader: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        members: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true
          }
        }
      }
    })

    res.json({
      success: true,
      data: group
    })
  } catch (error) {
    console.error('[Groups] 更新课题组错误:', error)
    res.status(500).json({
      success: false,
      error: '更新课题组失败'
    })
  }
})

router.post('/:id/suspend', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params
    const { reason } = req.body

    const userRole = req.headers['x-user-role'] as string
    if (userRole !== UserRole.DIRECTOR && userRole !== UserRole.CHAIR && userRole !== UserRole.ADMIN) {
      res.status(403).json({
        success: false,
        error: '您没有权限暂停课题组'
      })
      return
    }

    const prisma = await getPrisma()

    const existingGroup = await prisma.researchGroup.findUnique({
      where: { id }
    })

    if (!existingGroup) {
      res.status(404).json({
        success: false,
        error: '课题组不存在'
      })
      return
    }

    if (existingGroup.isSuspended) {
      res.status(400).json({
        success: false,
        error: '课题组已处于暂停状态'
      })
      return
    }

    const group = await prisma.researchGroup.update({
      where: { id },
      data: {
        isSuspended: true
      },
      include: {
        leader: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        members: {
          select: {
            id: true,
            name: true
          }
        }
      }
    })

    const usersToNotify = [existingGroup.leaderId, ...(group.members || []).map(m => m.id)]
    const uniqueUserIds = [...new Set(usersToNotify)]

    await prisma.notification.createMany({
      data: uniqueUserIds.map(userId => ({
        userId,
        type: 'warning',
        title: '课题组暂停通知',
        message: `课题组 "${group.name}" 已被暂停${reason ? `，原因：${reason}` : '，新任务提交将被禁止。'}`
      }))
    })

    res.json({
      success: true,
      data: group
    })
  } catch (error) {
    console.error('[Groups] 暂停课题组错误:', error)
    res.status(500).json({
      success: false,
      error: '暂停课题组失败'
    })
  }
})

router.post('/:id/resume', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params

    const userRole = req.headers['x-user-role'] as string
    if (userRole !== UserRole.DIRECTOR && userRole !== UserRole.CHAIR && userRole !== UserRole.ADMIN) {
      res.status(403).json({
        success: false,
        error: '您没有权限恢复课题组'
      })
      return
    }

    const prisma = await getPrisma()

    const existingGroup = await prisma.researchGroup.findUnique({
      where: { id }
    })

    if (!existingGroup) {
      res.status(404).json({
        success: false,
        error: '课题组不存在'
      })
      return
    }

    if (!existingGroup.isSuspended) {
      res.status(400).json({
        success: false,
        error: '课题组未处于暂停状态'
      })
      return
    }

    const group = await prisma.researchGroup.update({
      where: { id },
      data: {
        isSuspended: false,
        consecutiveImaginaryCount: 0
      },
      include: {
        leader: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        members: {
          select: {
            id: true,
            name: true
          }
        }
      }
    })

    const usersToNotify = [existingGroup.leaderId, ...(group.members || []).map(m => m.id)]
    const uniqueUserIds = [...new Set(usersToNotify)]

    await prisma.notification.createMany({
      data: uniqueUserIds.map(userId => ({
        userId,
        type: 'success',
        title: '课题组恢复通知',
        message: `课题组 "${group.name}" 已恢复正常，可以继续提交新任务。`
      }))
    })

    res.json({
      success: true,
      data: group
    })
  } catch (error) {
    console.error('[Groups] 恢复课题组错误:', error)
    res.status(500).json({
      success: false,
      error: '恢复课题组失败'
    })
  }
})

export default router
