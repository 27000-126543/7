import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowLeft, 
  RefreshCw, 
  Download, 
  Trash2, 
  Loader2,
  Play,
  Square,
  FileText,
  Clock,
  AlertCircle,
  CheckCircle,
  ChevronUp
} from 'lucide-react';
import { useAppStore } from '@/store';
import { cn } from '@/lib/utils';
import { TaskStatus, TASK_STATUS_LABELS, TASK_STATUS_COLORS } from '@/types';
import { TaskStatusBadge, ImaginaryBadge } from '@/components/common/StatusBadge';
import TaskInfoPanel from '@/components/task/TaskInfoPanel';
import ResultCharts from '@/components/task/ResultCharts';

const pageVariants = {
  initial: {
    opacity: 0,
    y: 20
  },
  animate: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
      ease: 'easeOut'
    }
  },
  exit: {
    opacity: 0,
    y: -20,
    transition: {
      duration: 0.3
    }
  }
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
  }
};

const fadeInUp = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.4,
      ease: 'easeOut'
    }
  }
};

interface SkeletonCardProps {
  className?: string;
}

const SkeletonCard: React.FC<SkeletonCardProps> = ({ className }) => (
  <div className={cn('bg-card rounded-xl border border-border p-6', className)}>
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-6 w-48 skeleton rounded" />
          <div className="h-4 w-32 skeleton rounded" />
        </div>
        <div className="h-8 w-24 skeleton rounded-full" />
      </div>
      <div className="h-64 skeleton rounded-lg" />
    </div>
  </div>
);

interface LogEntryProps {
  level: 'info' | 'warn' | 'error';
  message: string;
  timestamp: Date;
  index: number;
}

const LogEntry: React.FC<LogEntryProps> = ({ level, message, timestamp, index }) => {
  const formatTime = (date: Date) => {
    return new Date(date).toLocaleTimeString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const getIcon = () => {
    switch (level) {
      case 'error':
        return <AlertCircle className="w-4 h-4 text-danger" />;
      case 'warn':
        return <AlertCircle className="w-4 h-4 text-warning" />;
      default:
        return <CheckCircle className="w-4 h-4 text-success" />;
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.02 }}
      className={cn(
        "flex items-start gap-3 p-3 rounded-lg transition-colors",
        level === 'error' ? "bg-danger/5 hover:bg-danger/10" :
        level === 'warn' ? "bg-warning/5 hover:bg-warning/10" :
        "hover:bg-white/5"
      )}
    >
      {getIcon()}
      <div className="flex-1 min-w-0">
        <p className="text-sm text-foreground font-mono break-all">{message}</p>
        <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
          <Clock className="w-3 h-3" />
          {formatTime(timestamp)}
        </p>
      </div>
    </motion.div>
  );
};

export default function TaskDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getTaskById, submitTask, stopCalculation, isCalculating, exportThermodynamicData } = useAppStore();
  const [loading, setLoading] = useState(true);
  const [showLogs, setShowLogs] = useState(true);
  const [task, setTask] = useState(getTaskById(id || ''));

  useEffect(() => {
    if (!id) {
      navigate('/tasks');
      return;
    }

    const timer = setTimeout(() => {
      setLoading(false);
    }, 800);

    const interval = setInterval(() => {
      const currentTask = getTaskById(id);
      if (currentTask) {
        setTask(currentTask);
      }
    }, 1000);

    return () => {
      clearTimeout(timer);
      clearInterval(interval);
    };
  }, [id, navigate, getTaskById]);

  const handleRecalculate = useCallback(() => {
    if (!task) return;
    submitTask(task.id);
  }, [task, submitTask]);

  const handleStopCalculation = useCallback(() => {
    if (!task) return;
    stopCalculation(task.id);
  }, [task, stopCalculation]);

  const handleExport = useCallback(() => {
    if (!task) return;
    const csvContent = exportThermodynamicData([task.id]);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${task.name}_export_${Date.now()}.csv`;
    link.click();
  }, [task, exportThermodynamicData]);

  const handleDelete = useCallback(() => {
    if (!task) return;
    if (confirm(`确定要删除任务 "${task.name}" 吗？此操作不可恢复。`)) {
      navigate('/tasks');
    }
  }, [task, navigate]);

  const getProgressColor = () => {
    if (!task) return '#94A3B8';
    return TASK_STATUS_COLORS[task.status];
  };

  const isCurrentlyCalculating = task && [
    TaskStatus.STRUCTURE_VALIDATING,
    TaskStatus.SUPERCELL_GENERATING,
    TaskStatus.FORCE_CONSTANT_CALCULATING,
    TaskStatus.PHONON_SOLVING,
    TaskStatus.THERMODYNAMIC_INTEGRATING
  ].includes(task.status);

  if (loading) {
    return (
      <motion.div
        variants={pageVariants}
        initial="initial"
        animate="animate"
        className="space-y-6"
      >
        <div className="flex items-center gap-4 mb-8">
          <button
            onClick={() => navigate(-1)}
            className="p-2 rounded-lg hover:bg-white/5 text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="space-y-2 flex-1">
            <div className="h-8 w-64 skeleton rounded" />
            <div className="h-4 w-48 skeleton rounded" />
          </div>
          <div className="flex gap-2">
            <div className="h-10 w-24 skeleton rounded-lg" />
            <div className="h-10 w-24 skeleton rounded-lg" />
            <div className="h-10 w-24 skeleton rounded-lg" />
          </div>
        </div>

        {task && (
          <div className="mb-6">
            <div className="h-2 w-full skeleton rounded-full overflow-hidden">
              <div 
                className="h-full skeleton rounded-full transition-all duration-500"
                style={{ width: `${task.progress}%`, backgroundColor: getProgressColor() }}
              />
            </div>
            <div className="flex justify-between mt-2 text-xs text-muted-foreground">
              <span>{TASK_STATUS_LABELS[task.status]}</span>
              <span>{task.progress}%</span>
            </div>
          </div>
        )}

        <div className="flex flex-col xl:flex-row gap-6">
          <div className="w-full xl:w-[35%] space-y-4">
            <div className="h-96 skeleton rounded-xl" />
          </div>
          <div className="w-full xl:w-[65%] space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
            </div>
          </div>
        </div>
      </motion.div>
    );
  }

  if (!task) {
    return (
      <motion.div
        variants={pageVariants}
        initial="initial"
        animate="animate"
        className="flex flex-col items-center justify-center h-96"
      >
        <FileText className="w-16 h-16 text-muted-foreground opacity-30 mb-4" />
        <h2 className="text-xl font-semibold text-foreground mb-2">任务不存在</h2>
        <p className="text-muted-foreground mb-6">找不到ID为 {id} 的计算任务</p>
        <button
          onClick={() => navigate('/tasks')}
          className="btn-primary"
        >
          返回任务列表
        </button>
      </motion.div>
    );
  }

  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-6">
        <div className="flex items-center gap-4 flex-1 min-w-0">
          <button
            onClick={() => navigate(-1)}
            className="p-2 rounded-lg hover:bg-white/5 text-muted-foreground hover:text-foreground transition-colors flex-shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-2xl font-bold text-gradient font-display truncate">
              {task.name}
            </h1>
            <div className="flex items-center gap-3 mt-1">
              <TaskStatusBadge status={task.status} size="sm" />
              <ImaginaryBadge 
                hasImaginary={task.hasUnresolvedImaginaryFreq} 
                count={task.imaginaryFrequencyCount}
                size="sm"
              />
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {isCurrentlyCalculating ? (
            <button
              onClick={handleStopCalculation}
              className="flex items-center gap-2 px-4 py-2.5 bg-danger/10 text-danger border border-danger/30 rounded-lg hover:bg-danger/20 transition-all duration-300"
            >
              <Square className="w-4 h-4" />
              停止计算
            </button>
          ) : (
            <button
              onClick={handleRecalculate}
              disabled={isCalculating}
              className="flex items-center gap-2 px-4 py-2.5 bg-primary/10 text-primary border border-primary/30 rounded-lg hover:bg-primary/20 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isCalculating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Play className="w-4 h-4" />
              )}
              重新计算
            </button>
          )}
          <button
            onClick={handleExport}
            disabled={!task.results}
            className="flex items-center gap-2 px-4 py-2.5 bg-success/10 text-success border border-success/30 rounded-lg hover:bg-success/20 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Download className="w-4 h-4" />
            导出
          </button>
          <button
            onClick={handleDelete}
            className="flex items-center gap-2 px-4 py-2.5 bg-danger/10 text-danger border border-danger/30 rounded-lg hover:bg-danger/20 transition-all duration-300"
          >
            <Trash2 className="w-4 h-4" />
            删除
          </button>
        </div>
      </div>

      <div className="mb-6">
        <div className="h-2 w-full bg-muted/50 rounded-full overflow-hidden">
          <motion.div 
            className="h-full rounded-full transition-all duration-500"
            initial={{ width: 0 }}
            animate={{ width: `${task.progress}%` }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            style={{ backgroundColor: getProgressColor() }}
          />
        </div>
        <div className="flex justify-between mt-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            {isCurrentlyCalculating && <RefreshCw className="w-3 h-3 animate-spin" />}
            {TASK_STATUS_LABELS[task.status]}
          </span>
          <span className="font-mono">{task.progress}%</span>
        </div>
      </div>

      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
        className="flex flex-col xl:flex-row gap-6"
      >
        <motion.div 
          variants={fadeInUp}
          className="w-full xl:w-[35%] xl:flex-shrink-0 xl:sticky xl:top-0 xl:max-h-[calc(100vh-180px)] xl:overflow-y-auto"
        >
          <TaskInfoPanel task={task} />
        </motion.div>

        <motion.div 
          variants={fadeInUp}
          className="w-full xl:w-[65%] space-y-6"
        >
          <ResultCharts 
            results={task.results} 
            status={task.status}
          />
        </motion.div>
      </motion.div>

      <motion.div
        variants={fadeInUp}
        className="mt-6"
      >
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          <button
            onClick={() => setShowLogs(!showLogs)}
            className="w-full flex items-center justify-between p-4 hover:bg-white/5 transition-colors"
          >
            <div className="flex items-center gap-3">
              <FileText className="w-5 h-5 text-primary" />
              <h3 className="font-semibold text-foreground">计算日志</h3>
              <span className="px-2 py-0.5 text-xs bg-muted rounded-full text-muted-foreground">
                {task.logs.length} 条
              </span>
            </div>
            <motion.div
              animate={{ rotate: showLogs ? 180 : 0 }}
              transition={{ duration: 0.2 }}
              className="text-muted-foreground"
            >
              <ChevronUp className="w-5 h-5" />
            </motion.div>
          </button>
          
          <AnimatePresence>
            {showLogs && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="overflow-hidden border-t border-border"
              >
                <div className="p-4 max-h-64 overflow-y-auto space-y-2">
                  {task.logs.slice().reverse().map((log, idx) => (
                    <LogEntry
                      key={log.id}
                      level={log.level}
                      message={log.message}
                      timestamp={log.timestamp}
                      index={idx}
                    />
                  ))}
                  {task.logs.length === 0 && (
                    <div className="text-center py-8 text-muted-foreground">
                      暂无计算日志
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </motion.div>
  );
}
