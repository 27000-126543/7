import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ChevronDown, 
  ChevronRight, 
  User, 
  Users, 
  Calendar, 
  Hash,
  Atom,
  Layers,
  Thermometer,
  Target,
  AlertTriangle,
  CheckCircle,
  Settings,
  Clock
} from 'lucide-react';
import { CalculationTask } from '@/types';
import { cn } from '@/lib/utils';
import { ApprovalStatusBadge, ImaginaryBadge } from '../common/StatusBadge';
import CrystalViewer from '../crystal/CrystalViewer';

interface TaskInfoPanelProps {
  task: CalculationTask;
  className?: string;
}

interface CollapsibleSectionProps {
  title: string;
  icon: React.ReactNode;
  defaultOpen?: boolean;
  children: React.ReactNode;
}

const CollapsibleSection: React.FC<CollapsibleSectionProps> = ({
  title,
  icon,
  defaultOpen = true,
  children
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="border border-border rounded-lg overflow-hidden">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-4 bg-muted/30 hover:bg-muted/50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <span className="text-primary">{icon}</span>
          <span className="font-medium text-foreground">{title}</span>
        </div>
        <motion.div
          animate={{ rotate: isOpen ? 180 : 0 }}
          transition={{ duration: 0.2 }}
          className="text-muted-foreground"
        >
          <ChevronDown className="w-5 h-5" />
        </motion.div>
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="p-4 border-t border-border">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

interface InfoItemProps {
  label: string;
  value: React.ReactNode;
  highlight?: boolean;
}

const InfoItem: React.FC<InfoItemProps> = ({ label, value, highlight = false }) => (
  <div className="flex items-start justify-between py-2">
    <span className="text-muted-foreground text-sm">{label}</span>
    <span className={cn(
      "text-sm font-medium text-right",
      highlight ? "text-primary" : "text-foreground"
    )}>
      {value}
    </span>
  </div>
);

const TaskInfoPanel: React.FC<TaskInfoPanelProps> = ({ task, className }) => {
  const formatDate = (date: Date) => {
    return new Date(date).toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatLattice = (value: number) => value.toFixed(4);

  return (
    <div className={cn('space-y-4', className)}>
      <CollapsibleSection
        title="基本信息"
        icon={<Hash className="w-5 h-5" />}
        defaultOpen
      >
        <div className="space-y-1">
          <InfoItem label="任务ID" value={<code className="text-xs bg-muted px-2 py-0.5 rounded">{task.id}</code>} />
          <InfoItem label="创建者" value={
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-primary" />
              <span>{task.user.name}</span>
            </div>
          } />
          <InfoItem label="课题组" value={
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-secondary" />
              <span>{task.researchGroup.name}</span>
            </div>
          } />
          <InfoItem label="创建时间" value={
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-success" />
              <span>{formatDate(task.createdAt)}</span>
            </div>
          } />
          <InfoItem label="更新时间" value={
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-warning" />
              <span>{formatDate(task.updatedAt)}</span>
            </div>
          } />
          <div className="pt-2 border-t border-border mt-2">
            <InfoItem label="审批状态" value={<ApprovalStatusBadge status={task.approval.status} size="sm" />} />
          </div>
        </div>
      </CollapsibleSection>

      <CollapsibleSection
        title="晶体结构"
        icon={<Atom className="w-5 h-5" />}
        defaultOpen
      >
        <div className="mb-4 rounded-lg overflow-hidden border border-border" style={{ height: '180px' }}>
          <CrystalViewer structure={task.structure} />
        </div>
        <div className="space-y-1">
          <InfoItem label="化学式" value={<span className="font-display text-lg text-primary">{task.structure.formula}</span>} highlight />
          <InfoItem label="空间群" value={`${task.structure.spaceGroup} (No. ${task.structure.spaceGroupNumber})`} />
          <div className="pt-2 border-t border-border mt-2">
            <p className="text-sm text-muted-foreground mb-2">晶格参数 (Å, °)</p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1">
              <InfoItem label="a" value={formatLattice(task.structure.lattice.a)} />
              <InfoItem label="α" value={formatLattice(task.structure.lattice.alpha)} />
              <InfoItem label="b" value={formatLattice(task.structure.lattice.b)} />
              <InfoItem label="β" value={formatLattice(task.structure.lattice.beta)} />
              <InfoItem label="c" value={formatLattice(task.structure.lattice.c)} />
              <InfoItem label="γ" value={formatLattice(task.structure.lattice.gamma)} />
            </div>
          </div>
          <div className="pt-2 border-t border-border mt-2">
            <InfoItem label="超胞尺寸" value={
              task.structure.needsSupercell 
                ? `${task.structure.supercellSize?.[0]}×${task.structure.supercellSize?.[1]}×${task.structure.supercellSize?.[2]}`
                : '原始胞'
            } />
            <InfoItem label="原子数" value={task.structure.atoms.length} />
          </div>
        </div>
      </CollapsibleSection>

      <CollapsibleSection
        title="计算参数"
        icon={<Settings className="w-5 h-5" />}
        defaultOpen
      >
        <div className="space-y-1">
          <InfoItem label="位移振幅" value={`${task.parameters.displacementAmplitude.toFixed(4)} Å`} />
          <InfoItem label="振幅范围" value={`${task.parameters.amplitudeRange[0]} - ${task.parameters.amplitudeRange[1]} Å`} />
          <InfoItem label="最大调整次数" value={task.parameters.maxAdjustments} />
          <InfoItem label="超胞策略" value={task.parameters.supercellStrategy === 'auto' ? '自动' : '手动'} />
          <InfoItem label="超胞尺寸" value={`${task.parameters.supercellSize[0]}×${task.parameters.supercellSize[1]}×${task.parameters.supercellSize[2]}`} />
          <div className="pt-2 border-t border-border mt-2">
            <p className="text-sm text-muted-foreground mb-2">温度范围</p>
            <div className="flex items-center gap-2">
              <Thermometer className="w-4 h-4 text-danger" />
              <span className="text-foreground font-mono">
                {task.parameters.temperatureRange[0]} - {task.parameters.temperatureRange[1]} K
              </span>
              <span className="text-muted-foreground text-sm">
                (步长 {task.parameters.temperatureStep} K)
              </span>
            </div>
          </div>
          <div className="pt-2 border-t border-border mt-2">
            <InfoItem label="计算精度" value={
              <span className={cn(
                "px-2 py-0.5 rounded text-xs font-medium",
                task.parameters.calculationPrecision === 'high' ? "bg-success/20 text-success" :
                task.parameters.calculationPrecision === 'medium' ? "bg-warning/20 text-warning" :
                "bg-muted text-muted-foreground"
              )}>
                {task.parameters.calculationPrecision === 'high' ? '高精度' :
                 task.parameters.calculationPrecision === 'medium' ? '中等精度' : '低精度'}
              </span>
            } />
          </div>
        </div>
      </CollapsibleSection>

      <CollapsibleSection
        title="虚频信息"
        icon={<AlertTriangle className="w-5 h-5" />}
        defaultOpen
      >
        <div className="space-y-4">
          <div className="flex items-center justify-center py-3">
            <ImaginaryBadge 
              hasImaginary={task.hasUnresolvedImaginaryFreq} 
              count={task.imaginaryFrequencyCount}
              size="lg"
            />
          </div>
          <div className="space-y-1">
            <InfoItem label="虚频检测次数" value={
              <span className={task.imaginaryFrequencyCount > 0 ? "text-danger" : "text-success"}>
                {task.imaginaryFrequencyCount} 次
              </span>
            } />
            <InfoItem label="振幅调整次数" value={
              <span className={task.amplitudeAdjustmentCount > 0 ? "text-warning" : "text-success"}>
                {task.amplitudeAdjustmentCount} 次
              </span>
            } />
            <InfoItem label="是否已消除" value={
              task.hasUnresolvedImaginaryFreq ? (
                <span className="flex items-center gap-1 text-danger">
                  <AlertTriangle className="w-4 h-4" />
                  未消除
                </span>
              ) : (
                <span className="flex items-center gap-1 text-success">
                  <CheckCircle className="w-4 h-4" />
                  已消除
                </span>
              )
            } />
          </div>
          {task.amplitudeAdjustmentHistory.length > 0 && (
            <div className="pt-2 border-t border-border mt-2">
              <p className="text-sm text-muted-foreground mb-3 flex items-center gap-2">
                <Layers className="w-4 h-4" />
                调整历史
              </p>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {task.amplitudeAdjustmentHistory.map((adjustment, idx) => (
                  <motion.div
                    key={adjustment.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    className="flex items-center justify-between p-3 bg-muted/30 rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-medium text-sm">
                        {adjustment.attemptNumber}
                      </div>
                      <div>
                        <p className="text-sm text-foreground">
                          振幅: <span className="font-mono">{adjustment.amplitude.toFixed(4)} Å</span>
                        </p>
                        {adjustment.minImaginaryFrequency !== undefined && (
                          <p className="text-xs text-muted-foreground">
                            最小虚频: {adjustment.minImaginaryFrequency.toFixed(3)} THz
                          </p>
                        )}
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  </motion.div>
                ))}
              </div>
            </div>
          )}
        </div>
      </CollapsibleSection>

      <CollapsibleSection
        title="状态时间线"
        icon={<Target className="w-5 h-5" />}
        defaultOpen
      >
        <div className="relative">
          <div className="absolute left-4 top-0 bottom-0 w-px bg-border" />
          <div className="space-y-4">
            {task.logs.slice(-6).map((log, idx) => (
              <motion.div
                key={log.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.05 }}
                className="relative pl-10"
              >
                <div className={cn(
                  "absolute left-2 top-1 w-4 h-4 rounded-full border-2",
                  log.level === 'error' ? "bg-danger border-danger" :
                  log.level === 'warn' ? "bg-warning border-warning" :
                  "bg-primary border-primary"
                )} />
                <div>
                  <p className="text-sm text-foreground">{log.message}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {formatDate(log.timestamp)}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </CollapsibleSection>
    </div>
  );
};

export default TaskInfoPanel;
