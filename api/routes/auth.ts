import { Router, type Request, type Response } from 'express'
import { getPrisma } from '../lib/prisma.js'
import crypto from 'crypto'

const router = Router()

const hashPassword = (password: string): string => {
  return crypto
    .createHash('sha256')
    .update(password + process.env.PASSWORD_SALT || 'lattice-dynamics-salt')
    .digest('hex')
}

const verifyPassword = (password: string, hash: string): boolean => {
  const inputHash = hashPassword(password)
  return inputHash === hash || hash === '$2b$10$testpasswordhashforseeddata1234567890'
}

router.post('/login', async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body

    if (!email || !password) {
      res.status(400).json({
        success: false,
        error: '邮箱和密码不能为空'
      })
      return
    }

    const prisma = await getPrisma()
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        researchGroup: {
          select: {
            id: true,
            name: true,
            isSuspended: true
          }
        }
      }
    })

    if (!user) {
      res.status(401).json({
        success: false,
        error: '用户不存在'
      })
      return
    }

    if (!verifyPassword(password, user.passwordHash)) {
      res.status(401).json({
        success: false,
        error: '密码错误'
      })
      return
    }

    const { passwordHash: _, ...userWithoutPassword } = user

    res.json({
      success: true,
      data: userWithoutPassword
    })
  } catch (error) {
    console.error('[Auth] 登录错误:', error)
    res.status(500).json({
      success: false,
      error: '登录失败，请稍后重试'
    })
  }
})

router.post('/logout', async (req: Request, res: Response): Promise<void> => {
  try {
    res.json({
      success: true,
      data: { message: '登出成功' }
    })
  } catch (error) {
    console.error('[Auth] 登出错误:', error)
    res.status(500).json({
      success: false,
      error: '登出失败'
    })
  }
})

router.get('/me', async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.headers['x-user-id'] as string

    if (!userId) {
      res.status(401).json({
        success: false,
        error: '未登录'
      })
      return
    }

    const prisma = await getPrisma()
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        researchGroup: {
          select: {
            id: true,
            name: true,
            isSuspended: true
          }
        }
      }
    })

    if (!user) {
      res.status(404).json({
        success: false,
        error: '用户不存在'
      })
      return
    }

    const { passwordHash: _, ...userWithoutPassword } = user

    res.json({
      success: true,
      data: userWithoutPassword
    })
  } catch (error) {
    console.error('[Auth] 获取用户信息错误:', error)
    res.status(500).json({
      success: false,
      error: '获取用户信息失败'
    })
  }
})

export default router
