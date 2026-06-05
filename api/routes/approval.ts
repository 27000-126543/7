import { Router, type Request, type Response } from 'express'
import { getPrisma } from '../lib/prisma.js'
import { ApprovalStatus, UserRole, TaskStatus } from '../../generated/prisma/enums.js'

const router = Router()

router.get('/pending', async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.headers['x-user-id'] as string
    const userRole = req.headers['x-user-role'] as string

    if (!userId) {
      res.status(401).json({
        success: false,
        error: '未登录'
      })
      return
    }

    const prisma = await getPrisma()

    let whereClause: any

    if (userRole === UserRole.LEADER) {
      whereClause = {
        status: ApprovalStatus.PENDING_LEADER,
        task: {
          researchGroup: {
            leaderId: userId
          }
        }
      }
    } else if (userRole === UserRole.DIRECTOR || userRole === UserRole.CHAIR) {
      whereClause = {
        status: {
          in: [ApprovalStatus.PENDING_LEADER, ApprovalStatus.PENDING_DIRECTOR]
        }
      }
    } else if (userRole === UserRole.ADMIN) {
      whereClause = {
        status: {
          not: ApprovalStatus.ARCHIVED
        }
      }
    } else {
      whereClause = {
        task: {
          userId
        },
        status: {
          not: ApprovalStatus.ARCHIVED
        }
      }
    }

    const approvals = await prisma.approval.findMany({
      where: whereClause,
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
            crystalStructure: {
              select: {
                formula: true,
                spaceGroup: true,
                spaceGroupNumber: true
              }
            }
          }
        },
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
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    res.json({
      success: true,
      data: approvals
    })
  } catch (error) {
    console.error('[Approval] 获取待审批任务错误:', error)
    res.status(500).json({
      success: false,
      error: '获取待审批任务失败'
    })
  }
})

router.get('/history', async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.headers['x-user-id'] as string
    const { page = 1, pageSize = 20, status } = req.query

    if (!userId) {
      res.status(401).json({
        success: false,
        error: '未登录'
      })
      return
    }

    const prisma = await getPrisma()

    const where: any = {
      status: {
        in: [ApprovalStatus.APPROVED, ApprovalStatus.REJECTED, ApprovalStatus.ARCHIVED]
      }
    }

    if (status && typeof status === 'string') {
      where.status = status as ApprovalStatus
    }

    const total = await prisma.approval.count({ where })

    const approvals = await prisma.approval.findMany({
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
            },
            crystalStructure: {
              select: {
                formula: true,
                spaceGroup: true
              }
            }
          }
        },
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
      },
      orderBy: {
        updatedAt: 'desc'
      }
    })

    res.json({
      success: true,
      data: {
        items: approvals,
        total,
        page: Number(page),
        pageSize: Number(pageSize)
      }
    })
  } catch (error) {
    console.error('[Approval] 获取审批历史错误:', error)
    res.status(500).json({
      success: false,
      error: '获取审批历史失败'
    })
  }
})

router.post('/:id/approve', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params
    const { comments } = req.body
    const userId = req.headers['x-user-id'] as string
    const userRole = req.headers['x-user-role'] as string

    if (!userId) {
      res.status(401).json({
        success: false,
        error: '未登录'
      })
      return
    }

    const prisma = await getPrisma()

    const approval = await prisma.approval.findUnique({
      where: { id },
      include: {
        task: {
          include: {
            researchGroup: true,
            crystalStructure: true
          }
        }
      }
    })

    if (!approval) {
      res.status(404).json({
        success: false,
        error: '审批记录不存在'
      })
      return
    }

    if (approval.status === ApprovalStatus.PENDING_LEADER) {
      if (userRole !== UserRole.LEADER && userRole !== UserRole.DIRECTOR &&
          userRole !== UserRole.CHAIR && userRole !== UserRole.ADMIN) {
        res.status(403).json({
          success: false,
          error: '您没有权限进行此审批'
        })
        return
      }

      if (userRole === UserRole.LEADER && approval.task.researchGroup.leaderId !== userId) {
        res.status(403).json({
          success: false,
          error: '您不是该课题组负责人，无法审批此任务'
        })
        return
      }

      const updatedApproval = await prisma.approval.update({
        where: { id },
        data: {
          status: ApprovalStatus.PENDING_DIRECTOR,
          leaderId: userId,
          leaderComments: comments,
          leaderApprovedAt: new Date()
        },
        include: {
          task: {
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
          },
          leader: {
            select: {
              id: true,
              name: true
            }
          }
        }
      })

      if (approval.task.hasUnresolvedImaginaryFreq) {
        await prisma.researchGroup.update({
          where: { id: approval.task.researchGroupId },
          data: {
            consecutiveImaginaryCount: {
              increment: 1
            }
          }
        })
      } else {
        await prisma.researchGroup.update({
          where: { id: approval.task.researchGroupId },
          data: {
            consecutiveImaginaryCount: 0
          }
        })
      }

      res.json({
        success: true,
        data: updatedApproval
      })
    } else if (approval.status === ApprovalStatus.PENDING_DIRECTOR) {
      if (userRole !== UserRole.DIRECTOR && userRole !== UserRole.CHAIR && userRole !== UserRole.ADMIN) {
        res.status(403).json({
          success: false,
          error: '您没有权限进行此审批'
        })
        return
      }

      const updatedApproval = await prisma.approval.update({
        where: { id },
        data: {
          status: ApprovalStatus.APPROVED,
          directorId: userId,
          directorComments: comments,
          directorApprovedAt: new Date()
        },
        include: {
          task: {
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
          },
          director: {
            select: {
              id: true,
              name: true
            }
          }
        }
      })

      res.json({
        success: true,
        data: updatedApproval
      })
    } else {
      res.status(400).json({
        success: false,
        error: '当前审批状态不允许批准操作'
      })
    }
  } catch (error) {
    console.error('[Approval] 审批通过错误:', error)
    res.status(500).json({
      success: false,
      error: '审批操作失败'
    })
  }
})

router.post('/:id/reject', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params
    const { comments } = req.body
    const userId = req.headers['x-user-id'] as string
    const userRole = req.headers['x-user-role'] as string

    if (!userId) {
      res.status(401).json({
        success: false,
        error: '未登录'
      })
      return
    }

    const prisma = await getPrisma()

    const approval = await prisma.approval.findUnique({
      where: { id },
      include: {
        task: {
          include: {
            researchGroup: true
          }
        }
      }
    })

    if (!approval) {
      res.status(404).json({
        success: false,
        error: '审批记录不存在'
      })
      return
    }

    if (approval.status !== ApprovalStatus.PENDING_LEADER && approval.status !== ApprovalStatus.PENDING_DIRECTOR) {
      res.status(400).json({
        success: false,
        error: '当前审批状态不允许驳回操作'
      })
      return
    }

    if (approval.status === ApprovalStatus.PENDING_LEADER) {
      if (userRole !== UserRole.LEADER && userRole !== UserRole.DIRECTOR &&
          userRole !== UserRole.CHAIR && userRole !== UserRole.ADMIN) {
        res.status(403).json({
          success: false,
          error: '您没有权限进行此操作'
        })
        return
      }

      if (userRole === UserRole.LEADER && approval.task.researchGroup.leaderId !== userId) {
        res.status(403).json({
          success: false,
          error: '您不是该课题组负责人，无法操作此任务'
        })
        return
      }
    }

    const updatedApproval = await prisma.approval.update({
      where: { id },
      data: {
        status: ApprovalStatus.REJECTED,
        ...(approval.status === ApprovalStatus.PENDING_LEADER
          ? { leaderId: userId, leaderComments: comments, leaderApprovedAt: new Date() }
          : { directorId: userId, directorComments: comments, directorApprovedAt: new Date() })
      },
      include: {
        task: {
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
        }
      }
    })

    await prisma.calculationTask.update({
      where: { id: approval.taskId },
      data: {
        status: TaskStatus.ERROR,
        logs: {
          push: {
            id: `log-${Date.now()}`,
            level: 'error',
            message: `任务被驳回: ${comments || '未提供原因'}`,
            timestamp: new Date().toISOString()
          }
        }
      }
    })

    res.json({
      success: true,
      data: updatedApproval
    })
  } catch (error) {
    console.error('[Approval] 驳回错误:', error)
    res.status(500).json({
      success: false,
      error: '驳回操作失败'
    })
  }
})

router.post('/:id/archive', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params
    const userId = req.headers['x-user-id'] as string
    const userRole = req.headers['x-user-role'] as string

    if (!userId) {
      res.status(401).json({
        success: false,
        error: '未登录'
      })
      return
    }

    if (userRole !== UserRole.DIRECTOR && userRole !== UserRole.CHAIR && userRole !== UserRole.ADMIN) {
      res.status(403).json({
        success: false,
        error: '您没有权限归档材料'
      })
      return
    }

    const prisma = await getPrisma()

    const approval = await prisma.approval.findUnique({
      where: { id },
      include: {
        task: {
          include: {
            crystalStructure: true
          }
        }
      }
    })

    if (!approval) {
      res.status(404).json({
        success: false,
        error: '审批记录不存在'
      })
      return
    }

    if (approval.status !== ApprovalStatus.APPROVED) {
      res.status(400).json({
        success: false,
        error: '只有已通过审批的任务才能归档'
      })
      return
    }

    if (approval.task.status !== TaskStatus.COMPLETED) {
      res.status(400).json({
        success: false,
        error: '只有已完成的任务才能归档'
      })
      return
    }

    const existingArchive = await prisma.materialDatabase.findUnique({
      where: { taskId: approval.taskId }
    })

    if (existingArchive) {
      res.status(400).json({
        success: false,
        error: '该材料已归档'
      })
      return
    }

    await prisma.materialDatabase.create({
      data: {
        taskId: approval.taskId,
        formula: approval.task.crystalStructure.formula,
        spaceGroup: approval.task.crystalStructure.spaceGroup,
        structureData: {
          lattice: approval.task.crystalStructure.lattice,
          atoms: approval.task.crystalStructure.atoms,
          spaceGroup: approval.task.crystalStructure.spaceGroup,
          spaceGroupNumber: approval.task.crystalStructure.spaceGroupNumber
        },
        phononData: (approval.task.results as any)?.phononDispersion || {},
        thermodynamicData: (approval.task.results as any)?.thermodynamicProperties || [],
        approvalId: id,
        archivedBy: userId
      }
    })

    const updatedApproval = await prisma.approval.update({
      where: { id },
      data: {
        status: ApprovalStatus.ARCHIVED,
        archived: true,
        archivedAt: new Date()
      },
      include: {
        task: {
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
        }
      }
    })

    res.json({
      success: true,
      data: updatedApproval
    })
  } catch (error) {
    console.error('[Approval] 归档错误:', error)
    res.status(500).json({
      success: false,
      error: '归档操作失败'
    })
  }
})

export default router
