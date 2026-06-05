import { Request, Response, NextFunction } from 'express';

export const authMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.headers['x-user-id'] as string;

    if (!userId) {
      res.status(401).json({
        success: false,
        error: '未授权：缺少用户ID',
      });
      return;
    }

    const user = await req.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      res.status(401).json({
        success: false,
        error: '未授权：用户不存在',
      });
      return;
    }

    req.user = user;
    next();
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '认证失败',
    });
  }
};

export const optionalAuthMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.headers['x-user-id'] as string;

    if (userId) {
      const user = await req.prisma.user.findUnique({
        where: { id: userId },
      });
      if (user) {
        req.user = user;
      }
    }
  } catch {
  }

  next();
};

export default authMiddleware;
