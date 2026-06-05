import React from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, AlertTriangle, Loader2, Sparkles } from 'lucide-react';
import { TaskStatus, TASK_STATUS_LABELS, TASK_STATUS_COLORS } from '../../types';
import { cn } from '../../lib/utils';

interface StatusTimelineProps {
  currentStatus: TaskStatus;
  hasImaginaryFrequency?: boolean;
  imaginaryDetectedAt?: TaskStatus;
  statusTimestamps?: Partial<Record<TaskStatus, Date>>;
}

const STATUS_ORDER: TaskStatus[] = [
  TaskStatus.PENDING_SUBMIT,
  TaskStatus.STRUCTURE_VALIDATING,
  TaskStatus.SUPERCELL_GENERATING,
  TaskStatus.FORCE_CONSTANT_CALCULATING,
  TaskStatus.PHONON_SOLVING,
  TaskStatus.THERMODYNAMIC_INTEGRATING,
  TaskStatus.COMPLETED,
  TaskStatus.ERROR
];

const formatTime = (date?: Date): string => {
  if (!date) return '--:--:--';
  return new Date(date).toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
};

const getStatusIndex = (status: TaskStatus): number => {
  return STATUS_ORDER.indexOf(status);
};

const isStatusCompleted = (current: TaskStatus, target: TaskStatus): boolean => {
  const currentIdx = getStatusIndex(current);
  const targetIdx = getStatusIndex(target);
  return targetIdx < currentIdx;
};

const isStatusCurrent = (current: TaskStatus, target: TaskStatus): boolean => {
  return current === target;
};

export const StatusTimeline: React.FC<StatusTimelineProps> = ({
  currentStatus,
  hasImaginaryFrequency = false,
  imaginaryDetectedAt = TaskStatus.PHONON_SOLVING,
  statusTimestamps = {}
}) => {
  const currentIdx = getStatusIndex(currentStatus);

  return (
    <div className="chart-container p-6">
      <h3 className="text-lg font-semibold mb-6 font-display flex items-center gap-2">
        <Sparkles className="w-5 h-5 text-primary" />
        计算状态时间线
      </h3>

      <div className="relative">
        <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-border">
          <motion.div
            className="w-full bg-gradient-to-b from-primary via-secondary to-success origin-top"
            initial={{ scaleY: 0 }}
            animate={{ scaleY: Math.min(1, (currentIdx + 1) / STATUS_ORDER.length) }}
            transition={{ duration: 1, ease: 'easeOut' }}
          />
        </div>

        <div className="space-y-2">
          {STATUS_ORDER.map((status, index) => {
            const completed = isStatusCompleted(currentStatus, status);
            const current = isStatusCurrent(currentStatus, status);
            const isError = status === TaskStatus.ERROR;
            const isImaginaryNode = status === imaginaryDetectedAt && hasImaginaryFrequency;
            const color = TASK_STATUS_COLORS[status];
            const timestamp = statusTimestamps[status];

            return (
              <motion.div
                key={status}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: index * 0.1 }}
                className="relative flex items-start gap-4 pl-12 py-2"
              >
                <div className="absolute left-0 top-2">
                  <motion.div
                    animate={current ? {
                      boxShadow: [
                        `0 0 0 0 ${color}00`,
                        `0 0 0 8px ${color}33`,
                        `0 0 0 0 ${color}00`
                      ]
                    } : {}}
                    transition={current ? {
                      duration: 2,
                      repeat: Infinity,
                      ease: 'easeInOut'
                    } : {}}
                    className={cn(
                      'w-12 h-12 rounded-full flex items-center justify-center border-2 transition-all duration-300',
                      completed ? 'border-success bg-success/10' :
                        current ? 'border-primary bg-primary/10' :
                        isError && current ? 'border-danger bg-danger/10' :
                        'border-border bg-muted/30'
                    )}
                    style={current ? {
                      borderColor: color,
                      backgroundColor: `${color}15`
                    } : {}}
                  >
                    {completed ? (
                      <CheckCircle2 className="w-6 h-6 text-success" />
                    ) : current && status !== TaskStatus.ERROR && status !== TaskStatus.COMPLETED ? (
                      <Loader2 className="w-6 h-6 animate-spin" style={{ color }} />
                    ) : current && status === TaskStatus.ERROR ? (
                      <AlertTriangle className="w-6 h-6 text-danger" />
                    ) : current && status === TaskStatus.COMPLETED ? (
                      <CheckCircle2 className="w-6 h-6 text-success" />
                    ) : (
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: completed ? '#10B981' : '#475569' }}
                      />
                    )}

                    {isImaginaryNode && (
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: 0.5, type: 'spring' }}
                        className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-imaginary flex items-center justify-center"
                      >
                        <AlertTriangle className="w-3 h-3 text-white" />
                      </motion.div>
                    )}
                  </motion.div>
                </div>

                <div className="flex-1 pt-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          'font-medium transition-colors duration-300',
                          completed ? 'text-success' :
                            current ? 'text-foreground' :
                            'text-muted-foreground'
                        )}
                        style={current ? { color } : {}}
                      >
                        {TASK_STATUS_LABELS[status]}
                      </span>
                      {current && (
                        <motion.span
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                          className="px-2 py-0.5 rounded text-xs font-medium"
                          style={{ backgroundColor: `${color}20`, color }}
                        >
                          进行中
                        </motion.span>
                      )}
                      {isImaginaryNode && (
                        <motion.span
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: 0.3 }}
                          className="px-2 py-0.5 rounded text-xs font-medium bg-imaginary/20 text-imaginary animate-pulse"
                        >
                          虚频检测
                        </motion.span>
                      )}
                    </div>
                    <span className="text-sm text-muted-foreground font-mono">
                      {formatTime(timestamp)}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">
                    {status === TaskStatus.PENDING_SUBMIT && '任务已创建，等待提交到计算队列'}
                    {status === TaskStatus.STRUCTURE_VALIDATING && '验证晶体结构的合理性和完整性'}
                    {status === TaskStatus.SUPERCELL_GENERATING && '根据空间群对称性生成超胞结构'}
                    {status === TaskStatus.FORCE_CONSTANT_CALCULATING && '基于DFT计算原子间力常数矩阵'}
                    {status === TaskStatus.PHONON_SOLVING && '求解声子色散关系，检测虚频模式'}
                    {status === TaskStatus.THERMODYNAMIC_INTEGRATING && '基于声子谱进行热力学性质积分计算'}
                    {status === TaskStatus.COMPLETED && '所有计算步骤完成，结果已生成'}
                    {status === TaskStatus.ERROR && '计算过程中发生错误，请检查日志'}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
