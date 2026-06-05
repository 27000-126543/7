import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trash2, Calendar, Users, RotateCcw, ChevronRight } from 'lucide-react';
import { CalculationTask, TaskStatus } from '../../types';
import { TaskStatusBadge, ImaginaryBadge } from '../common/StatusBadge';
import { cn } from '../../lib/utils';

interface TaskCardProps {
  task: CalculationTask;
  onClick?: () => void;
  onDelete?: (taskId: string) => void;
  selected?: boolean;
  onSelect?: (taskId: string, selected: boolean) => void;
  showCheckbox?: boolean;
}

const formatDate = (date: Date): string => {
  return new Date(date).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const getProgressColor = (status: TaskStatus): string => {
  switch (status) {
    case TaskStatus.COMPLETED:
      return '#10B981';
    case TaskStatus.ERROR:
      return '#EF4444';
    case TaskStatus.PENDING_SUBMIT:
      return '#94A3B8';
    default:
      return '#3B82F6';
  }
};

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  onClick,
  onDelete,
  selected = false,
  onSelect,
  showCheckbox = false
}) => {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowDeleteConfirm(true);
  };

  const handleConfirmDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete?.(task.id);
    setShowDeleteConfirm(false);
  };

  const handleCancelDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowDeleteConfirm(false);
  };

  const handleCheckboxChange = (e: React.MouseEvent) => {
    e.stopPropagation();
    onSelect?.(task.id, !selected);
  };

  const progressColor = getProgressColor(task.status);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.3 }}
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
      onClick={onClick}
      className={cn(
        'chart-container group cursor-pointer overflow-hidden relative',
        'transition-all duration-300 border border-border',
        isHovered && 'shadow-card-hover border-primary/50',
        selected && 'ring-2 ring-primary/50 border-primary'
      )}
    >
      <div className="relative">
        <AnimatePresence>
          {showDeleteConfirm && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-background/90 backdrop-blur-sm z-20 flex items-center justify-center rounded-xl"
            >
              <div className="text-center p-6">
                <p className="text-foreground mb-4 font-medium">确定删除此任务？</p>
                <div className="flex gap-3 justify-center">
                  <button
                    onClick={handleCancelDelete}
                    className="px-4 py-2 bg-muted hover:bg-muted/70 rounded-lg transition-colors text-sm"
                  >
                    取消
                  </button>
                  <button
                    onClick={handleConfirmDelete}
                    className="px-4 py-2 bg-danger hover:bg-danger/80 text-white rounded-lg transition-colors text-sm"
                  >
                    确认删除
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {showCheckbox && (
          <div
            onClick={handleCheckboxChange}
            className={cn(
              'absolute top-3 left-3 w-5 h-5 rounded border-2 z-10 flex items-center justify-center transition-all',
              selected
                ? 'bg-primary border-primary'
                : 'bg-transparent border-muted-foreground/50 hover:border-primary'
            )}
          >
            {selected && (
              <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fillRule="evenodd"
                  d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                  clipRule="evenodd"
                />
              </svg>
            )}
          </div>
        )}

        {task.amplitudeAdjustmentCount > 0 && (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="absolute top-3 right-3 z-10"
          >
            <span
              className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium"
              style={{
                backgroundColor: 'rgba(139, 92, 246, 0.15)',
                color: '#8B5CF6',
                border: '1px solid rgba(139, 92, 246, 0.4)'
              }}
            >
              <RotateCcw className="w-3 h-3" />
              {task.amplitudeAdjustmentCount} 次调整
            </span>
          </motion.div>
        )}

        <div className="p-5">
          <div className="flex items-start justify-between mb-3 pr-8">
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-lg font-display truncate pr-2 group-hover:text-primary transition-colors">
                {task.name}
              </h3>
              <div className="flex items-center gap-2 mt-1 flex-wrap">
                <span className="text-sm text-muted-foreground font-mono">
                  {task.structure.formula}
                </span>
                <span className="text-xs text-muted-foreground">·</span>
                <span className="text-sm text-muted-foreground">
                  {task.structure.spaceGroup}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mb-4">
            <TaskStatusBadge status={task.status} size="sm" />
            <ImaginaryBadge
              hasImaginary={task.hasUnresolvedImaginaryFreq || task.amplitudeAdjustmentCount > 0}
              count={task.imaginaryFrequencyCount}
              size="sm"
            />
          </div>

          <div className="mb-4">
            <div className="flex items-center justify-between text-sm mb-1.5">
              <span className="text-muted-foreground">计算进度</span>
              <span
                className="font-medium font-numeric"
                style={{ color: progressColor }}
              >
                {task.progress}%
              </span>
            </div>
            <div className="h-2 bg-muted/50 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${task.progress}%` }}
                transition={{ duration: 1, ease: 'easeOut' }}
                className="h-full rounded-full"
                style={{
                  backgroundColor: progressColor,
                  boxShadow: task.status !== TaskStatus.PENDING_SUBMIT && task.status !== TaskStatus.ERROR && task.status !== TaskStatus.COMPLETED
                    ? `0 0 10px ${progressColor}`
                    : 'none'
                }}
              />
            </div>
          </div>

          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4" />
              <span>{formatDate(task.createdAt)}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Users className="w-4 h-4" />
              <span className="truncate max-w-32">{task.researchGroup.name}</span>
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{
              opacity: isHovered ? 1 : 0,
              height: isHovered ? 'auto' : 0
            }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="flex items-center justify-between pt-4 mt-4 border-t border-border/50">
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">
                  提交人: {task.user.name}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {onDelete && (
                  <button
                    onClick={handleDeleteClick}
                    className="p-2 rounded-lg text-muted-foreground hover:text-danger hover:bg-danger/10 transition-colors"
                    title="删除任务"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
                <div className="flex items-center gap-1 text-primary text-sm font-medium">
                  <span>查看详情</span>
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
};
