import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, X, Clock, PlayCircle, CheckCircle, AlertTriangle, Loader2 } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface QueueTask {
  id: string;
  name: string;
  userName: string;
  createdAt: Date;
  priority: 'high' | 'medium' | 'low';
  estimatedTime?: number;
}

export interface QueueCardProps {
  title: string;
  status: 'queued' | 'running' | 'completed' | 'error';
  count: number;
  maxCount?: number;
  tasks: QueueTask[];
  color: string;
  onCancel?: (taskId: string) => void;
  onView?: (taskId: string) => void;
}

export const QueueCard: React.FC<QueueCardProps> = ({
  title,
  status,
  count,
  maxCount = 20,
  tasks,
  color,
  onCancel,
  onView
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const progress = Math.min((count / maxCount) * 100, 100);

  const getStatusIcon = () => {
    switch (status) {
      case 'queued':
        return <Clock className="w-5 h-5" style={{ color }} />;
      case 'running':
        return <Loader2 className="w-5 h-5 animate-spin" style={{ color }} />;
      case 'completed':
        return <CheckCircle className="w-5 h-5" style={{ color }} />;
      case 'error':
        return <AlertTriangle className="w-5 h-5" style={{ color }} />;
      default:
        return <PlayCircle className="w-5 h-5" style={{ color }} />;
    }
  };

  const getPriorityColor = (priority: string): string => {
    switch (priority) {
      case 'high':
        return '#EF4444';
      case 'medium':
        return '#F59E0B';
      case 'low':
        return '#10B981';
      default:
        return '#94A3B8';
    }
  };

  const getPriorityLabel = (priority: string): string => {
    switch (priority) {
      case 'high':
        return '高';
      case 'medium':
        return '中';
      case 'low':
        return '低';
      default:
        return '-';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="chart-container"
    >
      <div
        className="flex items-center justify-between cursor-pointer"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-3">
          <div
            className="p-2 rounded-lg"
            style={{ backgroundColor: `${color}15`, color }}
          >
            {getStatusIcon()}
          </div>
          <div>
            <h3 className="font-semibold text-foreground">{title}</h3>
            <p className="text-sm text-muted-foreground">
              {count} 个任务 / 最大 {maxCount}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span
            className="text-2xl font-bold font-mono"
            style={{ color }}
          >
            {count}
          </span>
          <motion.div
            animate={{ rotate: isExpanded ? 180 : 0 }}
            transition={{ duration: 0.3 }}
          >
            <ChevronDown className="w-5 h-5 text-muted-foreground" />
          </motion.div>
        </div>
      </div>

      <div className="mt-4">
        <div
          className="h-2 rounded-full overflow-hidden"
          style={{ backgroundColor: `${color}20` }}
        >
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 1, ease: 'easeOut' }}
            className="h-full rounded-full"
            style={{ backgroundColor: color }}
          />
        </div>
        <div className="flex justify-between mt-1 text-xs text-muted-foreground">
          <span>队列容量</span>
          <span>{progress.toFixed(0)}%</span>
        </div>
      </div>

      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
            className="overflow-hidden"
          >
            <div className="mt-4 pt-4 border-t border-border">
              {tasks.length === 0 ? (
                <p className="text-center text-muted-foreground py-4">暂无任务</p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {tasks.map((task, index) => (
                    <motion.div
                      key={task.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className="flex items-center justify-between p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-sm truncate">{task.name}</p>
                          <span
                            className="px-1.5 py-0.5 rounded text-xs font-medium"
                            style={{
                              backgroundColor: `${getPriorityColor(task.priority)}20`,
                              color: getPriorityColor(task.priority)
                            }}
                          >
                            {getPriorityLabel(task.priority)}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                          {task.userName} · {new Date(task.createdAt).toLocaleTimeString('zh-CN')}
                          {task.estimatedTime && ` · 预计 ${task.estimatedTime} 分钟`}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 ml-2">
                        {status === 'queued' && onCancel && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onCancel(task.id);
                            }}
                            className="p-1.5 rounded-lg text-muted-foreground hover:text-danger hover:bg-danger/10 transition-colors"
                            title="取消任务"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                        {onView && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onView(task.id);
                            }}
                            className="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
                            title="查看详情"
                          >
                            <PlayCircle className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
