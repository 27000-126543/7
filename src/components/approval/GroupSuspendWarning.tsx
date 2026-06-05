import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertTriangle,
  Users,
  Clock,
  Bell,
  Unlock,
  X,
  CheckCircle2
} from 'lucide-react';
import { ResearchGroup, UserRole } from '../../types';
import { useAppStore } from '../../store';
import { cn } from '../../lib/utils';

interface GroupSuspendWarningProps {
  group: ResearchGroup;
  onDismiss?: () => void;
  className?: string;
}

const formatDate = (date: Date): string => {
  return new Date(date).toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
};

export const GroupSuspendWarning: React.FC<GroupSuspendWarningProps> = ({
  group,
  onDismiss,
  className
}) => {
  const [showConfirm, setShowConfirm] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const { currentUser, users, notifications } = useAppStore();

  const isAdmin = currentUser.role === UserRole.ADMIN || currentUser.role === UserRole.CHAIR;

  const chairNotified = notifications.some(
    n => n.type === 'error' && n.message.includes(group.name) && n.message.includes('连续3次')
  );

  const chairs = users.filter(u => u.role === UserRole.CHAIR);

  const handleUnsuspend = async () => {
    setIsProcessing(true);
    await new Promise(resolve => setTimeout(resolve, 800));
    useAppStore.setState(state => ({
      groups: state.groups.map(g =>
        g.id === group.id
          ? { ...g, isSuspended: false, consecutiveImaginaryCount: 0, suspendedAt: undefined }
          : g
      )
    }));
    setIsProcessing(false);
    setShowConfirm(false);
  };

  if (!group.isSuspended) {
    return null;
  }

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        className={cn(
          'relative overflow-hidden rounded-xl border-2 p-5',
          'bg-danger/5 border-danger/40',
          className
        )}
        style={{
          boxShadow: '0 0 20px rgba(239, 68, 68, 0.2), inset 0 0 30px rgba(239, 68, 68, 0.05)'
        }}
      >
        <motion.div
          className="absolute inset-0 pointer-events-none"
          animate={{
            boxShadow: [
              '0 0 0 0 rgba(239, 68, 68, 0)',
              '0 0 0 8px rgba(239, 68, 68, 0.1)',
              '0 0 0 0 rgba(239, 68, 68, 0)'
            ]
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: 'easeInOut'
          }}
        />

        <div className="relative z-10">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-start gap-4">
              <motion.div
                animate={{
                  scale: [1, 1.1, 1],
                  opacity: [0.8, 1, 0.8]
                }}
                transition={{
                  duration: 1.5,
                  repeat: Infinity,
                  ease: 'easeInOut'
                }}
                className="w-12 h-12 rounded-xl bg-danger/20 flex items-center justify-center flex-shrink-0"
              >
                <AlertTriangle className="w-6 h-6 text-danger" />
              </motion.div>
              <div>
                <h3 className="text-lg font-bold font-display text-danger mb-1">
                  课题组异常预警
                </h3>
                <p className="text-sm text-foreground/80">
                  该课题组连续多次出现不可消除虚频，已自动暂停新任务提交
                </p>
              </div>
            </div>
            {onDismiss && (
              <button
                onClick={onDismiss}
                className="p-1.5 rounded-lg hover:bg-danger/10 text-muted-foreground hover:text-danger transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div className="bg-background/40 rounded-lg p-3">
              <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                <Users className="w-3.5 h-3.5" />
                课题组名称
              </div>
              <div className="text-sm font-semibold text-foreground">
                {group.name}
              </div>
            </div>
            <div className="bg-background/40 rounded-lg p-3">
              <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                连续异常次数
              </div>
              <div className="text-sm font-bold text-danger">
                {group.consecutiveImaginaryCount >= 3 ? 3 : group.consecutiveImaginaryCount} 次
              </div>
            </div>
            <div className="bg-background/40 rounded-lg p-3">
              <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                <Clock className="w-3.5 h-3.5" />
                暂停时间
              </div>
              <div className="text-sm font-medium text-foreground">
                {group.suspendedAt ? formatDate(group.suspendedAt) : '-'}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className={cn('w-4 h-4', chairNotified ? 'text-success' : 'text-muted-foreground')} />
              <span className="text-sm text-muted-foreground">
                学科带头人通知状态:
              </span>
              {chairNotified ? (
                <span className="inline-flex items-center gap-1 text-sm text-success">
                  <CheckCircle2 className="w-4 h-4" />
                  已通知
                </span>
              ) : (
                <span className="text-sm text-warning">未通知</span>
              )}
              {chairs.length > 0 && (
                <span className="text-xs text-muted-foreground ml-2">
                  ({chairs.map(c => c.name).join(', ')})
                </span>
              )}
            </div>

            {isAdmin && (
              <button
                onClick={() => setShowConfirm(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-success hover:bg-success/90 text-white rounded-lg font-medium text-sm transition-all"
              >
                <Unlock className="w-4 h-4" />
                解除暂停
              </button>
            )}
          </div>
        </div>
      </motion.div>

      <AnimatePresence>
        {showConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowConfirm(false)}
              className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-md bg-card border border-border rounded-2xl p-6 shadow-2xl"
            >
              <div className="text-center mb-6">
                <div className="w-16 h-16 rounded-full bg-warning/20 flex items-center justify-center mx-auto mb-4">
                  <AlertTriangle className="w-8 h-8 text-warning" />
                </div>
                <h3 className="text-xl font-bold font-display mb-2">
                  确认解除暂停？
                </h3>
                <p className="text-muted-foreground text-sm">
                  解除暂停后，{group.name}将恢复正常的任务提交权限。
                  请确保已对连续虚频问题进行了充分的调查和整改。
                </p>
              </div>

              <div className="bg-muted/30 rounded-lg p-4 mb-6">
                <div className="text-sm text-muted-foreground mb-2">课题组信息</div>
                <div className="font-medium">{group.name}</div>
                <div className="text-xs text-muted-foreground mt-1">
                  连续 {group.consecutiveImaginaryCount >= 3 ? 3 : group.consecutiveImaginaryCount} 次出现不可消除虚频
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={() => setShowConfirm(false)}
                  className="flex-1 px-4 py-2.5 bg-muted hover:bg-muted/70 border border-border rounded-lg font-medium text-sm transition-all"
                >
                  取消
                </button>
                <button
                  onClick={handleUnsuspend}
                  disabled={isProcessing}
                  className="flex-1 px-4 py-2.5 bg-success hover:bg-success/90 disabled:bg-success/50 text-white rounded-lg font-medium text-sm transition-all disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isProcessing ? (
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                    >
                      <Clock className="w-4 h-4" />
                    </motion.div>
                  ) : (
                    <Unlock className="w-4 h-4" />
                  )}
                  确认解除
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
