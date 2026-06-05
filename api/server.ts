/**
 * local server entry file, for local development
 */
import { createServer } from 'http';
import { Socket } from 'socket.io';
import app from './app.js';
import { getPrisma } from './lib/prisma.js';
import { WebSocketManager } from './lib/websocket.js';
import { TaskScheduler } from './lib/taskScheduler.js';
import { ImaginaryMonitor } from './lib/imaginaryMonitor.js';
import { MaterialDatabaseManager } from './lib/materialDatabase.js';
import { setupSocketHandlers, authenticateSocket } from './routes/socket.js';

const PORT = process.env.PORT || 3001;

const startServer = async () => {
  try {
    console.log('[Server] 正在启动服务...');

    const prisma = await getPrisma();
    console.log('[Server] 数据库连接成功');

    const httpServer = createServer(app);
    console.log('[Server] HTTP Server 创建成功');

    const wsManager = new WebSocketManager();
    const taskScheduler = new TaskScheduler(2);
    const imaginaryMonitor = new ImaginaryMonitor();
    const materialDB = new MaterialDatabaseManager();

    wsManager.init(httpServer);
    console.log('[Server] Socket.IO 初始化成功');

    const io = wsManager.getIO();
    if (io) {
      io.use((socket: Socket, next) => {
        authenticateSocket(socket, next, prisma);
      });

      setupSocketHandlers(io, {
        prisma,
        wsManager,
        taskScheduler,
      });

      console.log('[Server] Socket.IO 认证和事件处理已设置');
    }

    taskScheduler.setStatusUpdateCallback((taskId, status, progress) => {
      wsManager.sendStatus(taskId, status, progress);
    });

    taskScheduler.setLogCallback((taskId, level, message) => {
      wsManager.sendLog(taskId, level, message);
    });

    taskScheduler.setResultCallback((taskId, result) => {
      wsManager.sendResult(taskId, result);
    });

    taskScheduler.setErrorCallback((taskId, error) => {
      wsManager.sendError(taskId, error);
    });

    app.set('prisma', prisma);
    app.set('wsManager', wsManager);
    app.set('taskScheduler', taskScheduler);
    app.set('imaginaryMonitor', imaginaryMonitor);
    app.set('materialDB', materialDB);

    console.log('[Server] 所有管理器已附加到 app 上下文');

    const server = httpServer.listen(PORT, () => {
      console.log(`[Server] 服务启动成功，监听端口 ${PORT}`);
      console.log(`[Server] HTTP: http://localhost:${PORT}`);
      console.log(`[Server] Socket.IO: ws://localhost:${PORT}`);
    });

    process.on('SIGTERM', () => {
      console.log('[Server] SIGTERM 信号 received');
      server.close(() => {
        wsManager.disconnect();
        console.log('[Server] 服务已关闭');
        process.exit(0);
      });
    });

    process.on('SIGINT', () => {
      console.log('[Server] SIGINT 信号 received');
      server.close(() => {
        wsManager.disconnect();
        console.log('[Server] 服务已关闭');
        process.exit(0);
      });
    });

    return app;
  } catch (error) {
    console.error('[Server] 服务启动失败:', error);
    process.exit(1);
  }
};

export default startServer();
