import { Router, type Request, type Response } from 'express'
import { getPrisma } from '../lib/prisma.js'
import { UserRole } from '../../generated/prisma/enums.js'
import crypto from 'crypto'

const router = Router()

const hashPassword = (password: string): string => {
  return crypto
    .createHash('sha256')
    .update(password + (process.env.PASSWORD_SALT || 'lattice-dynamics-salt'))
    .digest('hex')
}

router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { role, groupId, search, page = 1, pageSize = 20 } = req.query

    const prisma = await getPrisma()

    const where: any = {}

    if (role && typeof role === 'string') {
      where.role = role as UserRole
    }

    if (groupId && typeof groupId === 'string') {
      where.researchGroupId = groupId
    }

    if (search && typeof search === 'string') {
      where.OR = [
        { name: { contains: search } },
        { email: { contains: search } }
      ]
    }

    const total = await prisma.user.count({ where })

    const users = await prisma.user.findMany({
      where,
      skip: (Number(page) - 1) * Number(pageSize),
      take: Number(pageSize),
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        researchGroupId: true,
        researchGroup: {
          select: {
            id: true,
            name: true
          }
        },
        createdAt: true,
        updatedAt: true
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    res.json({
      success: true,
      data: {
        items: users,
        total,
        page: Number(page),
        pageSize: Number(pageSize)
      }
    })
  } catch (error) {
    console.error('[Users] 获取用户列表错误:', error)
    res.status(500).json({
      success: false,
      error: '获取用户列表失败'
    })
  }
})

router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, name, password, role, researchGroupId } = req.body

    const userRole = req.headers['x-user-role'] as string
    if (userRole !== UserRole.ADMIN && userRole !== UserRole.DIRECTOR && userRole !== UserRole.CHAIR) {
      res.status(403).json({
        success: false,
        error: '您没有权限创建用户'
      })
      return
    }

    if (!email || !name || !password) {
      res.status(400).json({
        success: false,
        error: '邮箱、姓名和密码不能为空'
      })
      return
    }

    const prisma = await getPrisma()

    const existingUser = await prisma.user.findUnique({
      where: { email }
    })

    if (existingUser) {
      res.status(400).json({
        success: false,
        error: '该邮箱已被注册'
      })
      return
    }

    const user = await prisma.user.create({
      data: {
        email,
        name,
        passwordHash: hashPassword(password),
        role: role || UserRole.RESEARCHER,
        researchGroupId
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        researchGroupId: true,
        createdAt: true
      }
    })

    res.status(201).json({
      success: true,
      data: user
    })
  } catch (error) {
    console.error('[Users] 创建用户错误:', error)
    res.status(500).json({
      success: false,
      error: '创建用户失败'
    })
  }
})

router.put('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params
    const { name, role, researchGroupId } = req.body

    const currentUserId = req.headers['x-user-id'] as string
    const userRole = req.headers['x-user-role'] as string

    if (userRole !== UserRole.ADMIN && userRole !== UserRole.DIRECTOR &&
        userRole !== UserRole.CHAIR && currentUserId !== id) {
      res.status(403).json({
        success: false,
        error: '您没有权限修改此用户'
      })
      return
    }

    const prisma = await getPrisma()

    const existingUser = await prisma.user.findUnique({
      where: { id }
    })

    if (!existingUser) {
      res.status(404).json({
        success: false,
        error: '用户不存在'
      })
      return
    }

    const updateData: any = {}

    if (name !== undefined) updateData.name = name
    if (role !== undefined && userRole !== UserRole.RESEARCHER) updateData.role = role
    if (researchGroupId !== undefined) updateData.researchGroupId = researchGroupId

    const user = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        researchGroupId: true,
        researchGroup: {
          select: {
            id: true,
            name: true
          }
        },
        updatedAt: true
      }
    })

    res.json({
      success: true,
      data: user
    })
  } catch (error) {
    console.error('[Users] 更新用户错误:', error)
    res.status(500).json({
      success: false,
      error: '更新用户失败'
    })
  }
})

router.delete('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params

    const userRole = req.headers['x-user-role'] as string
    if (userRole !== UserRole.ADMIN) {
      res.status(403).json({
        success: false,
        error: '只有管理员可以删除用户'
      })
      return
    }

    const currentUserId = req.headers['x-user-id'] as string
    if (currentUserId === id) {
      res.status(400).json({
        success: false,
        error: '不能删除自己'
      })
      return
    }

    const prisma = await getPrisma()

    const existingUser = await prisma.user.findUnique({
      where: { id },
      include: {
        tasks: true,
        ledGroups: true
      }
    })

    if (!existingUser) {
      res.status(404).json({
        success: false,
        error: '用户不存在'
      })
      return
    }

    if (existingUser.tasks.length > 0) {
      res.status(400).json({
        success: false,
        error: '该用户有关联的任务，无法删除'
      })
      return
    }

    if (existingUser.ledGroups.length > 0) {
      res.status(400).json({
        success: false,
        error: '该用户是课题组负责人，无法删除'
      })
      return
    }

    await prisma.user.delete({
      where: { id }
    })

    res.json({
      success: true,
      data: { message: '用户删除成功' }
    })
  } catch (error) {
    console.error('[Users] 删除用户错误:', error)
    res.status(500).json({
      success: false,
      error: '删除用户失败'
    })
  }
})

router.post('/:id/reset-password', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params
    const { newPassword } = req.body

    const currentUserId = req.headers['x-user-id'] as string
    const userRole = req.headers['x-user-role'] as string

    if (userRole !== UserRole.ADMIN && userRole !== UserRole.DIRECTOR &&
        userRole !== UserRole.CHAIR && currentUserId !== id) {
      res.status(403).json({
        success: false,
        error: '您没有权限重置此用户的密码'
      })
      return
    }

    if (!newPassword || newPassword.length < 6) {
      res.status(400).json({
        success: false,
        error: '密码长度不能少于6位'
      })
      return
    }

    const prisma = await getPrisma()

    const existingUser = await prisma.user.findUnique({
      where: { id }
    })

    if (!existingUser) {
      res.status(404).json({
        success: false,
        error: '用户不存在'
      })
      return
    }

    await prisma.user.update({
      where: { id },
      data: {
        passwordHash: hashPassword(newPassword)
      }
    })

    res.json({
      success: true,
      data: { message: '密码重置成功' }
    })
  } catch (error) {
    console.error('[Users] 重置密码错误:', error)
    res.status(500).json({
      success: false,
      error: '重置密码失败'
    })
  }
})

export default router
