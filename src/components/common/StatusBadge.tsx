import React from 'react';
import { CheckCircle2, Clock, AlertTriangle, XCircle, Loader2 } from 'lucide-react';
import { TaskStatus, ApprovalStatus, TASK_STATUS_LABELS, TASK_STATUS_COLORS, APPROVAL_STATUS_LABELS } from '../../types';
import { cn } from '../../lib/utils';

interface TaskStatusBadgeProps {
  status: TaskStatus;
  showIcon?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const TaskStatusBadge: React.FC<TaskStatusBadgeProps> = ({ 
  status, 
  showIcon = true,
  size = 'md' 
}) => {
  const color = TASK_STATUS_COLORS[status];
  const label = TASK_STATUS_LABELS[status];
  
  const sizeClasses = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-3 py-1 text-xs',
    lg: 'px-4 py-1.5 text-sm'
  };

  const getIcon = () => {
    switch (status) {
      case TaskStatus.COMPLETED:
        return <CheckCircle2 className={cn(size === 'sm' ? 'w-3 h-3' : 'w-4 h-4')} />;
      case TaskStatus.ERROR:
        return <XCircle className={cn(size === 'sm' ? 'w-3 h-3' : 'w-4 h-4')} />;
      case TaskStatus.PENDING_SUBMIT:
        return <Clock className={cn(size === 'sm' ? 'w-3 h-3' : 'w-4 h-4')} />;
      case TaskStatus.STRUCTURE_VALIDATING:
      case TaskStatus.SUPERCELL_GENERATING:
      case TaskStatus.FORCE_CONSTANT_CALCULATING:
      case TaskStatus.PHONON_SOLVING:
      case TaskStatus.THERMODYNAMIC_INTEGRATING:
        return <Loader2 className={cn(size === 'sm' ? 'w-3 h-3' : 'w-4 h-4', 'animate-spin')} />;
      default:
        return null;
    }
  };

  return (
    <span
      className={cn(
        'status-badge font-medium',
        sizeClasses[size]
      )}
      style={{ 
        backgroundColor: `${color}20`,
        color: color,
        border: `1px solid ${color}40`
      }}
    >
      {showIcon && getIcon()}
      {label}
    </span>
  );
};

interface ApprovalStatusBadgeProps {
  status: ApprovalStatus;
  showIcon?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const ApprovalStatusBadge: React.FC<ApprovalStatusBadgeProps> = ({ 
  status, 
  showIcon = true,
  size = 'md' 
}) => {
  const getColor = () => {
    switch (status) {
      case ApprovalStatus.ARCHIVED:
        return '#10B981';
      case ApprovalStatus.APPROVED:
        return '#3B82F6';
      case ApprovalStatus.PENDING_LEADER:
      case ApprovalStatus.PENDING_DIRECTOR:
        return '#F59E0B';
      case ApprovalStatus.REJECTED:
        return '#EF4444';
      default:
        return '#94A3B8';
    }
  };

  const color = getColor();
  const label = APPROVAL_STATUS_LABELS[status];
  
  const sizeClasses = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-3 py-1 text-xs',
    lg: 'px-4 py-1.5 text-sm'
  };

  const getIcon = () => {
    switch (status) {
      case ApprovalStatus.ARCHIVED:
      case ApprovalStatus.APPROVED:
        return <CheckCircle2 className={cn(size === 'sm' ? 'w-3 h-3' : 'w-4 h-4')} />;
      case ApprovalStatus.PENDING_LEADER:
      case ApprovalStatus.PENDING_DIRECTOR:
        return <Clock className={cn(size === 'sm' ? 'w-3 h-3' : 'w-4 h-4')} />;
      case ApprovalStatus.REJECTED:
        return <XCircle className={cn(size === 'sm' ? 'w-3 h-3' : 'w-4 h-4')} />;
      default:
        return null;
    }
  };

  return (
    <span
      className={cn(
        'status-badge font-medium',
        sizeClasses[size]
      )}
      style={{ 
        backgroundColor: `${color}20`,
        color: color,
        border: `1px solid ${color}40`
      }}
    >
      {showIcon && getIcon()}
      {label}
    </span>
  );
};

interface ImaginaryBadgeProps {
  hasImaginary: boolean;
  count?: number;
  size?: 'sm' | 'md' | 'lg';
}

export const ImaginaryBadge: React.FC<ImaginaryBadgeProps> = ({ 
  hasImaginary, 
  count = 0,
  size = 'md' 
}) => {
  const sizeClasses = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-3 py-1 text-xs',
    lg: 'px-4 py-1.5 text-sm'
  };

  if (!hasImaginary) {
    return (
      <span
        className={cn(
          'status-badge font-medium',
          sizeClasses[size]
        )}
        style={{ 
          backgroundColor: 'rgba(16, 185, 129, 0.15)',
          color: '#10B981',
          border: '1px solid rgba(16, 185, 129, 0.3)'
        }}
      >
        <CheckCircle2 className={cn(size === 'sm' ? 'w-3 h-3' : 'w-4 h-4')} />
        无虚频
      </span>
    );
  }

  return (
    <span
      className={cn(
        'status-badge font-medium animate-pulse',
        sizeClasses[size]
      )}
      style={{ 
        backgroundColor: 'rgba(139, 92, 246, 0.15)',
        color: '#8B5CF6',
        border: '1px solid rgba(139, 92, 246, 0.4)',
        boxShadow: '0 0 10px rgba(139, 92, 246, 0.3)'
      }}
    >
      <AlertTriangle className={cn(size === 'sm' ? 'w-3 h-3' : 'w-4 h-4')} />
      虚频 {count > 0 && `(${count}次)`}
    </span>
  );
};
