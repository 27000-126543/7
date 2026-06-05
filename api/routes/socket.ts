import { Server, Socket } from 'socket.io';
import { PrismaClient } from '../../generated/prisma/client.js';
import { WebSocketManager } from '../lib/websocket.js';
import { TaskScheduler } from '../lib/taskScheduler.js';

export interface SocketContext {
  prisma: PrismaClient;
  wsManager: WebSocketManager;
  taskScheduler: TaskScheduler;
}

const userSockets: Map<string, Set<string>> = new Map();

export const setupSocketHandlers = (io: Server, context: SocketContext): void => {
  const { prisma, wsManager, taskScheduler } = context;

  io.on('connection', (socket: Socket) => {
    console.log(`[Socket] 新连接: ${socket.id}`);

    socket.on('joinTask', async (taskId: string) => {
      try {
        const task = await prisma.calculationTask.findUnique({
          where: { id: taskId },
        });

        if (!task) {
          socket.emit('error', { message: `任务 ${taskId} 不存在` });
          return;
        }

        socket.join(`task:${taskId}`);
        console.log(`[Socket] ${socket.id} 加入任务房间: ${taskId}`);

        socket.emit('joinedTask', { taskId, success: true });
      } catch (error) {
        socket.emit('error', { message: '加入任务房间失败' });
      }
    });

    socket.on('leaveTask', (taskId: string) => {
      socket.leave(`task:${taskId}`);
      console.log(`[Socket] ${socket.id} 离开任务房间: ${taskId}`);
      socket.emit('leftTask', { taskId, success: true });
    });

    socket.on('getStatus', async (taskId: string) => {
      try {
        const task = await prisma.calculationTask.findUnique({
          where: { id: taskId },
          select: {
          id: true,
          status: true,
          progress: true,
          updatedAt: true,
        },
      });

        if (!task) {
          socket.emit('error', { message: `任务 ${taskId} 不存在` });
          return;
        }

        socket.emit('status', {
          taskId,
          status: task.status,
          progress: task.progress,
          updatedAt: task.updatedAt,
        });
      } catch (error) {
        socket.emit('error', { message: '获取任务状态失败' });
      }
    });

    socket.on('getLogs', async (taskId: string) => {
      try {
        const task = await prisma.calculationTask.findUnique({
          where: { id: taskId },
          select: {
          logs: true,
        },
      });

        if (!task) {
          socket.emit('error', { message: `任务 ${taskId} 不存在` });
          return;
        }

        socket.emit('logs', {
          taskId,
          logs: task.logs,
        });
      } catch (error) {
        socket.emit('error', { message: '获取任务日志失败' });
      }
    });

    socket.on('disconnect', () => {
      console.log(`[Socket] 断开连接: ${socket.id}`);
      for (const [userId, sockets] of userSockets) {
        if (sockets.delete(socket.id)) {
          if (sockets.size === 0) {
            userSockets.delete(userId);
          }
          break;
        }
      }
    });
  });
};

export const authenticateSocket = async (
  socket: Socket,
  next: (err?: Error) => void,
  prisma: PrismaClient
): Promise<void> => {
  try {
    const userId = socket.handshake.auth.userId || socket.handshake.headers['x-user-id'];

    if (!userId) {
      return next(new Error('未授权：缺少用户ID'));
    }

    const user = await prisma.user.findUnique({
      where: { id: userId as string },
    });

    if (!user) {
      return next(new Error('未授权：用户不存在'));
    }

    (socket as any).user = user;

    if (!userSockets.has(user.id)) {
      userSockets.set(user.id, new Set());
    }
    userSockets.get(user.id)!.add(socket.id);

    console.log(`[Socket] 用户 ${user.id} 已认证，连接ID: ${socket.id}`);

    next();
  } catch (error) {
    next(new Error('认证失败'));
  }
};

export default setupSocketHandlers;
