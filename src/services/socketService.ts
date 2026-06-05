import { io, type Socket } from 'socket.io-client';
import type { CalculationResults, TaskStatus } from '../types';

export interface LogMessage {
  taskId: string;
  level: 'info' | 'warn' | 'error';
  message: string;
  timestamp: Date;
}

export interface StatusMessage {
  taskId: string;
  status: TaskStatus;
  progress: number;
  timestamp: Date;
}

export interface ResultMessage {
  taskId: string;
  result: CalculationResults;
  timestamp: Date;
}

export type LogCallback = (data: LogMessage) => void;
export type StatusCallback = (data: StatusMessage) => void;
export type ResultCallback = (data: ResultMessage) => void;

class SocketService {
  private static instance: SocketService;
  private socket: Socket | null = null;
  private userId: string | null = null;
  private isConnected: boolean = false;
  private eventListeners: Map<string, Set<(...args: unknown[]) => void>> = new Map();

  private constructor() {}

  static getInstance(): SocketService {
    if (!SocketService.instance) {
      SocketService.instance = new SocketService();
    }
    return SocketService.instance;
  }

  connect(userId: string): void {
    if (this.socket && this.isConnected) {
      console.warn('[SocketService] 已经连接');
      return;
    }

    this.userId = userId;

    this.socket = io('http://localhost:3001', {
      auth: {
        userId,
      },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    this.socket.on('connect', () => {
      this.isConnected = true;
      console.log('[SocketService] 已连接:', this.socket?.id);
    });

    this.socket.on('disconnect', () => {
      this.isConnected = false;
      console.log('[SocketService] 已断开连接');
    });

    this.socket.on('connect_error', (error) => {
      this.isConnected = false;
      console.error('[SocketService] 连接错误:', error.message);
    });

    this.socket.on('error', (error) => {
      console.error('[SocketService] 错误:', error.message || error);
    });
  }

  disconnect(): void {
    if (this.socket) {
      this.eventListeners.clear();
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
      this.userId = null;
      console.log('[SocketService] 已断开');
    }
  }

  joinTask(taskId: string): void {
    if (!this.socket || !this.isConnected) {
      console.warn('[SocketService] 未连接，无法加入任务房间');
      return;
    }

    this.socket.emit('joinTask', taskId);
    
    this.socket.once('joinedTask', (data: { taskId: string; success: boolean }) => {
      if (data.success) {
        console.log(`[SocketService] 已加入任务房间: ${taskId}`);
      } else {
        console.error(`[SocketService] 加入任务房间失败: ${taskId}`);
      }
    });
  }

  leaveTask(taskId: string): void {
    if (!this.socket || !this.isConnected) {
      console.warn('[SocketService] 未连接，无法离开任务房间');
      return;
    }

    this.socket.emit('leaveTask', taskId);
    
    this.socket.once('leftTask', (data: { taskId: string; success: boolean }) => {
      if (data.success) {
        console.log(`[SocketService] 已离开任务房间: ${taskId}`);
      } else {
        console.error(`[SocketService] 离开任务房间失败: ${taskId}`);
      }
    });
  }

  onLog(callback: LogCallback): void {
    if (!this.socket) {
      console.warn('[SocketService] 未连接');
      return;
    }

    const listener = (data: LogMessage) => {
      callback({
        ...data,
        timestamp: new Date(data.timestamp),
      });
    };

    if (!this.eventListeners.has('task:log')) {
      this.eventListeners.set('task:log', new Set());
    }
    this.eventListeners.get('task:log')!.add(listener);

    this.socket.on('task:log', listener);
  }

  onStatus(callback: StatusCallback): void {
    if (!this.socket) {
      console.warn('[SocketService] 未连接');
      return;
    }

    const listener = (data: StatusMessage) => {
      callback({
        ...data,
        timestamp: new Date(data.timestamp),
      });
    };

    if (!this.eventListeners.has('task:status')) {
      this.eventListeners.set('task:status', new Set());
    }
    this.eventListeners.get('task:status')!.add(listener);

    this.socket.on('task:status', listener);
  }

  onResult(callback: ResultCallback): void {
    if (!this.socket) {
      console.warn('[SocketService] 未连接');
      return;
    }

    const listener = (data: ResultMessage) => {
      callback({
        ...data,
        timestamp: new Date(data.timestamp),
      });
    };

    if (!this.eventListeners.has('task:result')) {
      this.eventListeners.set('task:result', new Set());
    }
    this.eventListeners.get('task:result')!.add(listener);

    this.socket.on('task:result', listener);
  }

  off(event: 'task:log' | 'task:status' | 'task:result', callback: (...args: unknown[]) => void): void {
    if (!this.socket) {
      return;
    }

    const listeners = this.eventListeners.get(event);
    if (listeners) {
      listeners.delete(callback);
      if (listeners.size === 0) {
        this.eventListeners.delete(event);
      }
    }

    this.socket.off(event, callback);
  }

  getSocket(): Socket | null {
    return this.socket;
  }

  isConnectedStatus(): boolean {
    return this.isConnected;
  }

  getCurrentUserId(): string | null {
    return this.userId;
  }
}

export const socketService = SocketService.getInstance();
export default socketService;
