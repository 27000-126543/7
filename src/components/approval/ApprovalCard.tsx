import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronDown,
  ChevronUp,
  CheckCircle,
  XCircle,
  Clock,
  Eye,
  Users,
  AlertTriangle,
  RotateCcw,
  Waves,
  Calendar,
  User,
  CheckCircle2,
  XCircle as XCircleIcon
} from 'lucide-react';
import { CalculationTask, ApprovalStatus, UserRole, AmplitudeAdjustment } from '../../types';
import { useAppStore } from '../../store';
import { ApprovalStatusBadge, ImaginaryBadge } from '../common/StatusBadge';
import { PhononDispersionChart } from '../charts';
import { cn } from '../../lib/utils';

interface ApprovalCardProps {
  task: CalculationTask;
  onViewDetail?: (task: CalculationTask) => void;
  role: 'leader' | 'director';
  selected?: boolean;
  onSelect?: (taskId: string, selected: boolean) => void;
  showCheckbox?: boolean;
}

const formatDate = (date: Date): string => {
  return new Date(date).toLocaleDateString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const AdjustmentTimeline: React.FC<{ adjustments: AmplitudeAdjustment[] }> = ({ adjustments }) => {
  if (adjustments.length === 0) {
    return (
      <div className="text-sm text-muted-foreground text-center py-2">
        暂无振幅调整记录
      </div>
    );
  }

  return (
    <div className="relative">
      <div className="absolute left-3 top-2 bottom-2 w-0.5 bg-border" />
      <div className="space-y-3">
        {adjustments.slice(-5).map((adj, idx) => (
          <div key={adj.id} className="relative pl-8">
            <div
              className={cn(
                'absolute left-1.5 top-1.5 w-3 h-3 rounded-full border-2',
                adj.minImaginaryFrequency && adj.minImaginaryFrequency < 0
                  ? 'border-warning bg-warning/20'
                  : 'border-success bg-success/20'
              )}
            />
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-foreground">
                第 {adj.attemptNumber} 次调整
              </span>
              <span className="text-xs text-muted-foreground">
                {formatDate(adj.createdAt)}
              </span>
            </div>
            <div className="flex items-center gap-4 mt-1 text-xs">
              <span className="text-muted-foreground">
                振幅: <span className="text-foreground font-mono">{adj.amplitude.toFixed(4)} Å</span>
              </span>
              {adj.minImaginaryFrequency !== undefined && (
                <span className={cn(
                  'font-mono',
                  adj.minImaginaryFrequency < 0 ? 'text-warning' : 'text-success'
                )}>
                  最小虚频: {adj.minImaginaryFrequency.toFixed(3)} THz
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const ApprovalStepIndicator: React.FC<{
  leaderApproved: boolean;
  directorApproved: boolean;
  currentRole: 'leader' | 'director';
}> = ({ leaderApproved, directorApproved, currentRole }) => {
  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-1.5">
        <div
          className={cn(
            'w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium border-2 transition-all',
            leaderApproved
              ? 'bg-success/20 border-success text-success'
              : currentRole === 'leader'
                ? 'bg-primary/20 border-primary text-primary animate-pulse'
                : 'bg-muted border-border text-muted-foreground'
          )}
        >
          {leaderApproved ? <CheckCircle2 className="w-3.5 h-3.5" /> : '1'}
        </div>
        <span className={cn(
          'text-xs',
          leaderApproved ? 'text-success' : currentRole === 'leader' ? 'text-primary' : 'text-muted-foreground'
        )}>
          组长
        </span>
      </div>
      <div className="w-8 h-0.5 bg-border">
        <motion.div
          className="h-full bg-success"
          initial={{ width: 0 }}
          animate={{ width: leaderApproved ? '100%' : '0%' }}
          transition={{ duration: 0.5 }}
        />
      </div>
      <div className="flex items-center gap-1.5">
        <div
          className={cn(
            'w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium border-2 transition-all',
            directorApproved
              ? 'bg-success/20 border-success text-success'
              : currentRole === 'director'
                ? 'bg-primary/20 border-primary text-primary animate-pulse'
                : 'bg-muted border-border text-muted-foreground'
          )}
        >
          {directorApproved ? <CheckCircle2 className="w-3.5 h-3.5" /> : '2'}
        </div>
        <span className={cn(
          'text-xs',
          directorApproved ? 'text-success' : currentRole === 'director' ? 'text-primary' : 'text-muted-foreground'
        )}>
          主任
        </span>
      </div>
    </div>
  );
};

export const ApprovalCard: React.FC<ApprovalCardProps> = ({
  task,
  onViewDetail,
  role,
  selected = false,
  onSelect,
  showCheckbox = false
}) => {
  const [expanded, setExpanded] = useState(false);
  const [comments, setComments] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { approveTask, rejectTask, currentUser } = useAppStore();

  const leaderApproved = task.approval.leaderId !== undefined;
  const directorApproved = task.approval.directorId !== undefined;

  const handleApprove = async () => {
    setIsSubmitting(true);
    await new Promise(resolve => setTimeout(resolve, 500));
    approveTask(task.id, role, currentUser.id, comments);
    setComments('');
    setIsSubmitting(false);
  };

  const handleReject = async () => {
    if (!comments.trim()) {
      return;
    }
    setIsSubmitting(true);
    await new Promise(resolve => setTimeout(resolve, 500));
    rejectTask(task.id, role, currentUser.id, comments);
    setComments('');
    setIsSubmitting(false);
  };

  const handleCheckboxChange = (e: React.MouseEvent) => {
    e.stopPropagation();
    onSelect?.(task.id, !selected);
  };

  const hasImaginary = task.hasUnresolvedImaginaryFreq || task.amplitudeAdjustmentCount > 0;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.3 }}
      className={cn(
        'chart-container overflow-hidden relative',
        'transition-all duration-300 border border-border',
        selected && 'ring-2 ring-primary/50 border-primary'
      )}
    >
      {showCheckbox && (
        <div
          onClick={handleCheckboxChange}
          className={cn(
            'absolute top-4 left-4 w-5 h-5 rounded border-2 z-10 flex items-center justify-center transition-all cursor-pointer',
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

      <div className="p-5">
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 mb-2">
              <h3 className="font-semibold text-lg font-display truncate">
                {task.name}
              </h3>
              <ApprovalStatusBadge status={task.approval.status} size="sm" />
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-sm font-mono text-primary">
                {task.structure.formula}
              </span>
              <span className="text-xs text-muted-foreground">·</span>
              <span className="text-sm text-muted-foreground">
                {task.structure.spaceGroup} (#{task.structure.spaceGroupNumber})
              </span>
            </div>
          </div>
          <ApprovalStepIndicator
            leaderApproved={leaderApproved}
            directorApproved={directorApproved}
            currentRole={role}
          />
        </div>

        <div className="grid grid-cols-3 gap-4 mb-4">
          <div className="bg-muted/30 rounded-lg p-3">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
              <AlertTriangle className="w-3.5 h-3.5" />
              虚频检测
            </div>
            <div className="text-lg font-bold text-foreground">
              {task.imaginaryFrequencyCount} 次
            </div>
          </div>
          <div className="bg-muted/30 rounded-lg p-3">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
              <RotateCcw className="w-3.5 h-3.5" />
              振幅调整
            </div>
            <div className="text-lg font-bold text-foreground">
              {task.amplitudeAdjustmentCount} 次
            </div>
          </div>
          <div className="bg-muted/30 rounded-lg p-3">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
              <Users className="w-3.5 h-3.5" />
              课题组
            </div>
            <div className="text-sm font-medium text-foreground truncate">
              {task.researchGroup.name}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 mb-4">
          <ImaginaryBadge
            hasImaginary={hasImaginary}
            count={task.imaginaryFrequencyCount}
            size="sm"
          />
          {task.results?.phononDispersion.imaginaryRegions && task.results.phononDispersion.imaginaryRegions.length > 0 && (
            <span className="text-xs text-warning">
              虚频区域: {task.results.phononDispersion.imaginaryRegions.length} 处
            </span>
          )}
        </div>

        <AnimatePresence>
          {expanded && task.results && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3 }}
              className="overflow-hidden"
            >
              <div className="mb-4 p-4 bg-muted/20 rounded-lg">
                <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                  <Waves className="w-4 h-4 text-primary" />
                  声子色散曲线预览
                </h4>
                <PhononDispersionChart
                  data={task.results.phononDispersion}
                  height={200}
                  title=""
                  subtitle=""
                />
              </div>

              <div className="mb-4 p-4 bg-muted/20 rounded-lg">
                <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                  <RotateCcw className="w-4 h-4 text-imaginary" />
                  振幅调整历史
                </h4>
                <AdjustmentTimeline adjustments={task.amplitudeAdjustmentHistory} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex items-center justify-between mb-4 text-sm">
          <div className="flex items-center gap-4 text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <User className="w-4 h-4" />
              <span>{task.user.name}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4" />
              <span>{formatDate(task.createdAt)}</span>
            </div>
          </div>
          <button
            onClick={() => setExpanded(!expanded)}
            className="flex items-center gap-1 text-xs text-primary hover:text-primary/80 transition-colors"
          >
            {expanded ? (
              <>
                收起 <ChevronUp className="w-4 h-4" />
              </>
            ) : (
              <>
                展开声子谱 <ChevronDown className="w-4 h-4" />
              </>
            )}
          </button>
        </div>

        <div className="space-y-3">
          <textarea
            value={comments}
            onChange={(e) => setComments(e.target.value)}
            placeholder="请输入审批意见（驳回时必填）..."
            className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
            rows={2}
          />
          <div className="flex items-center gap-3">
            <button
              onClick={handleApprove}
              disabled={isSubmitting}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-success hover:bg-success/90 disabled:bg-success/50 text-white rounded-lg font-medium text-sm transition-all disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <Clock className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCircle className="w-4 h-4" />
              )}
              通过
            </button>
            <button
              onClick={handleReject}
              disabled={isSubmitting || !comments.trim()}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-danger hover:bg-danger/90 disabled:bg-danger/50 text-white rounded-lg font-medium text-sm transition-all disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <Clock className="w-4 h-4 animate-spin" />
              ) : (
                <XCircle className="w-4 h-4" />
              )}
              驳回
            </button>
            <button
              onClick={() => onViewDetail?.(task)}
              className="px-4 py-2 bg-muted hover:bg-muted/70 border border-border rounded-lg font-medium text-sm transition-all flex items-center gap-2"
            >
              <Eye className="w-4 h-4" />
              详情
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
