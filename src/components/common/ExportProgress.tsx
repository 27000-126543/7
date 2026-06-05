import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, CheckCircle2, Download, Loader2, Clock, FileText } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ExportProgressProps {
  isExporting: boolean;
  progress: number;
  totalTasks: number;
  currentTaskIndex?: string;
  estimatedTimeRemaining?: number;
  fileName?: string;
  downloadUrl?: string;
  onCancel: () => void;
  onDownload?: () => void;
}

const ExportProgress: React.FC<ExportProgressProps> = ({
  isExporting,
  progress,
  totalTasks,
  currentTaskIndex,
  estimatedTimeRemaining,
  fileName,
  onCancel,
  onDownload
}) => {
  const [displayProgress, setDisplayProgress] = useState(0);

  useEffect(() => {
    if (progress > displayProgress) {
      const timer = setTimeout(() => {
        setDisplayProgress(prev => Math.min(prev + 1, progress));
      }, 30);
      return () => clearTimeout(timer);
    } else if (progress === 100 && displayProgress === 100) {
      return;
    }
  }, [progress, displayProgress]);

  const formatTime = useCallback((seconds?: number) => {
    if (!seconds || seconds <= 0) return '--:--';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }, []);

  const statusText = useMemo(() => {
    if (!isExporting && progress === 100) return '导出完成';
    if (!isExporting) return '已取消';
    if (progress === 0) return '准备导出...';
    if (progress < 30) return '正在处理数据...';
    if (progress < 60) return '正在生成文件...';
    if (progress < 90) return '正在压缩数据...';
    return '即将完成...';
  }, [isExporting, progress]);

  const progressColor = useMemo(() => {
    if (!isExporting && progress === 100) return '#10B981';
    if (!isExporting) return '#EF4444';
    if (progress < 30) return '#3B82F6';
    if (progress < 60) return '#8B5CF6';
    if (progress < 90) return '#F59E0B';
    return '#10B981';
  }, [isExporting, progress]);

  return (
    <AnimatePresence>
      {(isExporting || progress === 100) && (
        <motion.div
          initial={{ opacity: 0, y: 20, height: 0 }}
          animate={{ opacity: 1, y: 0, height: 'auto' }}
          exit={{ opacity: 0, y: -20, height: 0 }}
          transition={{ duration: 0.3 }}
          className="chart-container overflow-hidden"
        >
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-3">
              <div
                className="p-2.5 rounded-xl"
                style={{ backgroundColor: `${progressColor}15`, color: progressColor }}
              >
                {isExporting ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : progress === 100 ? (
                  <CheckCircle2 className="w-5 h-5" />
                ) : (
                  <FileText className="w-5 h-5" />
                )}
              </div>
              <div>
                <h4 className="font-semibold text-foreground">
                  {statusText}
                </h4>
                {currentTaskIndex && (
                  <p className="text-sm text-muted-foreground mt-0.5">
                  {currentTaskIndex}
                  </p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {estimatedTimeRemaining !== undefined && isExporting && (
                <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Clock className="w-4 h-4" />
                  <span>剩余 {formatTime(estimatedTimeRemaining)}</span>
                </div>
              )}
              {isExporting && (
                <button
                  onClick={onCancel}
                  className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/5 transition-all duration-200"
                  title="取消导出"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="relative">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-muted-foreground">
                共 {totalTasks} 个任务
              </span>
              <span
                className="text-sm font-medium font-mono"
                style={{ color: progressColor }}
              >
                {Math.round(displayProgress)}%
              </span>
            </div>
            <div className="relative h-2 bg-muted/50 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${displayProgress}%` }}
                transition={{ duration: 0.3 }}
                className="absolute inset-y-0 left-0 rounded-full"
                style={{
                  backgroundColor: progressColor,
                  boxShadow: `0 0 10px ${progressColor}`
                }}
              />
              {isExporting && (
                <div
                  className="absolute inset-y-0 rounded-full animate-pulse"
                  style={{
                    left: `${Math.max(0, displayProgress - 10)}%`,
                    width: '10%',
                    background: `linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent)`,
                  }}
                />
              )}
            </div>
          </div>

          {progress === 100 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="mt-4 pt-4 border-t border-border"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">
                    {fileName || '数据导出完成'}
                  </p>
                  {fileName && (
                    <p className="text-xs text-muted-foreground mt-1">
                      文件名: {fileName}
                    </p>
                  )}
                </div>
                <button
                  onClick={onDownload}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all duration-200",
                    "bg-success hover:bg-success/90 text-white hover:shadow-glow active:scale-95"
                  )}
                >
                  <Download className="w-4 h-4" />
                  下载文件
                </button>
              </div>
            </motion.div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default ExportProgress;
