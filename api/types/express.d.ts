import { PrismaClient } from '../../generated/prisma/client.js';
import { WebSocketManager } from '../lib/websocket.js';
import { TaskScheduler } from '../lib/taskScheduler.js';
import { ImaginaryMonitor } from '../lib/imaginaryMonitor.js';
import { MaterialDatabaseManager } from '../lib/materialDatabase.js';
import { User } from '../../generated/prisma/client.js';

declare global {
  namespace Express {
    interface Request {
      prisma: PrismaClient;
      wsManager: WebSocketManager;
      taskScheduler: TaskScheduler;
      imaginaryMonitor: ImaginaryMonitor;
      materialDB: MaterialDatabaseManager;
      user?: User;
    }
  }
}
