import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  CheckCircle,
  XCircle,
  Clock,
  AlertTriangle,
  RotateCcw,
  FileText,
  User,
  Calendar,
  ArrowLeftRight,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { CalculationTask, AmplitudeAdjustment, UserRole, PhononDispersionData } from '../../types';
import { useAppStore } from '../../store';
import { ApprovalStatusBadge, ImaginaryBadge } from '../common/StatusBadge';
import { PhononDispersionChart } from '../charts';
import { CalculationLog } from '../task';
import { cn } from '../../lib/utils';

interface ApprovalModalProps {
  task: CalculationTask | null;
  isOpen: boolean;
  onClose: () => void;
  role: 'leader' | 'director';
}

const formatDate = (date: Date): string => {
  return new Date(date).toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
};

const AdjustmentDetailTable: React.FC<{ adjustments: AmplitudeAdjustment[] }> = ({ adjustments }) => {
  if (adjustments.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <RotateCcw className="w-12 h-12 mx-auto mb-3 opacity-30" />
        <p>暂无振幅调整记录</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-border">
            <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground">调整次数</th>
            <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground">位移振幅 (Å)</th>
            <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground">最小虚频 (THz)</th>
            <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground">调整时间</th>
          </tr>
        </thead>
        <tbody>
          {adjustments.map((adj, idx) => (
            <motion.tr
              key={adj.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
              className="border-b border-border/50 hover:bg-muted/30 transition-colors"
            >
              <td className="py-3 px-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-6 h-6 rounded-full bg-primary/20 text-primary text-xs font-medium flex items-center justify-center">
                    {adj.attemptNumber}
                  </span>
                  <span className="text-sm font-medium">第 {adj.attemptNumber} 次</span>
                </span>
              </td>
              <td className="py-3 px-4">
                <span className="font-mono text-sm text-foreground">{adj.amplitude.toFixed(4)}</span>
              </td>
              <td className="py-3 px-4">
                {adj.minImaginaryFrequency !== undefined ? (
                  <span className={cn(
                    'font-mono text-sm',
                    adj.minImaginaryFrequency < 0 ? 'text-warning' : 'text-success'
                  )}>
                    {adj.minImaginaryFrequency.toFixed(3)}
                    {adj.minImaginaryFrequency < 0 && 'i'}
                  </span>
                ) : (
                  <span className="text-muted-foreground text-sm">-</span>
                )}
              </td>
              <td className="py-3 px-4">
                <span className="text-sm text-muted-foreground">{formatDate(adj.createdAt)}</span>
              </td>
            </motion.tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

const LogSummary: React.FC<{ task: CalculationTask }> = ({ task }) => {
  const summary = useMemo(() => {
    const errorLogs = task.logs.filter(l => l.level === 'error');
    const warnLogs = task.logs.filter(l => l.level === 'warn');
    const infoLogs = task.logs.filter(l => l.level === 'info');

    const keyEvents = task.logs
      .filter(l => l.level !== 'info' || l.message.includes('完成') || l.message.includes('开始'))
      .slice(-10);

    return {
      total: task.logs.length,
      errors: errorLogs.length,
      warnings: warnLogs.length,
      infos: infoLogs.length,
      keyEvents
    };
  }, [task.logs]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-muted/30 rounded-lg p-4 text-center">
          <div className="text-2xl font-bold text-foreground">{summary.total}</div>
          <div className="text-xs text-muted-foreground mt-1">总日志数</div>
        </div>
        <div className="bg-muted/30 rounded-lg p-4 text-center">
          <div className="text-2xl font-bold text-info">{summary.infos}</div>
          <div className="text-xs text-muted-foreground mt-1">信息</div>
        </div>
        <div className="bg-muted/30 rounded-lg p-4 text-center">
          <div className="text-2xl font-bold text-warning">{summary.warnings}</div>
          <div className="text-xs text-muted-foreground mt-1">警告</div>
        </div>
        <div className="bg-muted/30 rounded-lg p-4 text-center">
          <div className="text-2xl font-bold text-danger">{summary.errors}</div>
          <div className="text-xs text-muted-foreground mt-1">错误</div>
        </div>
      </div>

      <div className="bg-muted/20 rounded-lg p-4">
        <h5 className="text-sm font-semibold mb-3 flex items-center gap-2">
          <FileText className="w-4 h-4 text-primary" />
          关键事件摘要
        </h5>
        <div className="space-y-2 max-h-48 overflow-y-auto">
          {summary.keyEvents.map((log, idx) => (
            <div
              key={log.id}
              className={cn(
                'flex items-start gap-2 text-sm p-2 rounded-lg',
                log.level === 'error' && 'bg-danger/10',
                log.level === 'warn' && 'bg-warning/10',
                log.level === 'info' && 'bg-muted/30'
              )}
            >
              <span
                className={cn(
                  'w-2 h-2 rounded-full mt-1.5 flex-shrink-0',
                  log.level === 'error' && 'bg-danger',
                  log.level === 'warn' && 'bg-warning',
                  log.level === 'info' && 'bg-info'
                )}
              />
              <div className="flex-1 min-w-0">
                <p className="text-foreground">{log.message}</p>
                <p className="text-xs text-muted-foreground mt-1">{formatDate(log.timestamp)}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const ComparisonSelector: React.FC<{
  adjustments: AmplitudeAdjustment[];
  selectedIndex: number;
  onSelect: (index: number) => void;
}> = ({ adjustments, selectedIndex, onSelect }) => {
  const [showDropdown, setShowDropdown] = useState(false);

  if (adjustments.length === 0) return null;

  const options = [
    { label: '最终结果', value: -1 },
    ...adjustments.map((adj, idx) => ({
      label: `第 ${adj.attemptNumber} 次调整`,
      value: idx
    }))
  ];

  return (
    <div className="relative">
      <button
        onClick={() => setShowDropdown(!showDropdown)}
        className="flex items-center gap-2 px-3 py-2 bg-muted hover:bg-muted/70 border border-border rounded-lg text-sm transition-colors"
      >
        <ArrowLeftRight className="w-4 h-4 text-primary" />
        <span>{options.find(o => o.value === selectedIndex)?.label}</span>
        {showDropdown ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
      </button>

      <AnimatePresence>
        {showDropdown && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute right-0 top-full mt-2 bg-card border border-border rounded-lg shadow-xl overflow-hidden z-30 min-w-48"
          >
            {options.map((option) => (
              <button
                key={option.value}
                onClick={() => {
                  onSelect(option.value);
                  setShowDropdown(false);
                }}
                className={cn(
                  'w-full px-4 py-2.5 text-left text-sm hover:bg-muted/50 transition-colors flex items-center justify-between',
                  selectedIndex === option.value && 'bg-primary/10 text-primary'
                )}
              >
                <span>{option.label}</span>
                {option.value === -1 && (
                  <span className="text-xs text-success">当前</span>
                )}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export const ApprovalModal: React.FC<ApprovalModalProps> = ({
  task,
  isOpen,
  onClose,
  role
}) => {
  const [activeTab, setActiveTab] = useState<'dispersion' | 'adjustments' | 'logs'>('dispersion');
  const [comments, setComments] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [comparisonIndex, setComparisonIndex] = useState(-1);
  const { approveTask, rejectTask, currentUser, users } = useAppStore();

  const comparisonData = useMemo((): PhononDispersionData | undefined => {
    if (!task?.results) return undefined;
    if (comparisonIndex === -1) return task.results.phononDispersion;

    const adjustment = task.amplitudeAdjustmentHistory[comparisonIndex];
    if (!adjustment) return task.results.phononDispersion;

    const baseData = task.results.phononDispersion;
    const offset = adjustment.minImaginaryFrequency || 0;

    return {
      ...baseData,
      bands: baseData.bands.map((band, bandIdx) => {
        if (bandIdx === 0 && offset < 0) {
          return {
            ...band,
            frequency: band.frequency.map((f, i) => {
              if (i > 30 && i < 50) {
                return f + offset * Math.sin((i - 30) / 20 * Math.PI);
              }
              return f;
            }),
            hasImaginary: true
          };
        }
        return band;
      })
    };
  }, [task?.results, comparisonIndex, task?.amplitudeAdjustmentHistory]);

  const handleApprove = async () => {
    if (!task) return;
    setIsSubmitting(true);
    await new Promise(resolve => setTimeout(resolve, 500));
    approveTask(task.id, role, currentUser.id, comments);
    setComments('');
    setIsSubmitting(false);
    onClose();
  };

  const handleReject = async () => {
    if (!task || !comments.trim()) return;
    setIsSubmitting(true);
    await new Promise(resolve => setTimeout(resolve, 500));
    rejectTask(task.id, role, currentUser.id, comments);
    setComments('');
    setIsSubmitting(false);
    onClose();
  };

  const leader = task?.approval.leaderId ? users.find(u => u.id === task.approval.leaderId) : undefined;
  const director = task?.approval.directorId ? users.find(u => u.id === task.approval.directorId) : undefined;

  const tabs = [
    { id: 'dispersion', label: '声子色散曲线', icon: <AlertTriangle className="w-4 h-4" /> },
    { id: 'adjustments', label: '振幅调整详情', icon: <RotateCcw className="w-4 h-4" /> },
    { id: 'logs', label: '计算日志摘要', icon: <FileText className="w-4 h-4" /> }
  ];

  return (
    <AnimatePresence>
      {isOpen && task && (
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
            onClick={onClose}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ duration: 0.3 }}
            className="relative w-full max-w-5xl max-h-[90vh] overflow-hidden bg-card border border-border rounded-2xl shadow-2xl flex flex-col"
          >
            <div className="flex items-center justify-between p-6 border-b border-border">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 mb-2">
                  <h2 className="text-xl font-bold font-display truncate">{task.name}</h2>
                  <ApprovalStatusBadge status={task.approval.status} size="sm" />
                </div>
                <div className="flex items-center gap-4 text-sm">
                  <span className="font-mono text-primary">{task.structure.formula}</span>
                  <span className="text-muted-foreground">·</span>
                  <span className="text-muted-foreground">{task.structure.spaceGroup} (#{task.structure.spaceGroupNumber})</span>
                  <span className="text-muted-foreground">·</span>
                  <span className="text-muted-foreground">{task.researchGroup.name}</span>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 rounded-lg hover:bg-muted/50 transition-colors text-muted-foreground hover:text-foreground"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 px-6 py-4 border-b border-border bg-muted/20">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">提交人:</span>
                  <span className="text-sm font-medium">{task.user.name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">提交时间:</span>
                  <span className="text-sm">{formatDate(task.createdAt)}</span>
                </div>
              </div>
              <div className="flex items-center justify-end gap-4">
                <ImaginaryBadge
                  hasImaginary={task.hasUnresolvedImaginaryFreq || task.amplitudeAdjustmentCount > 0}
                  count={task.imaginaryFrequencyCount}
                  size="sm"
                />
                {task.amplitudeAdjustmentCount > 0 && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-imaginary/15 text-imaginary border border-imaginary/30">
                    <RotateCcw className="w-3 h-3" />
                    {task.amplitudeAdjustmentCount} 次振幅调整
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 px-6 py-3 border-b border-border">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                  className={cn(
                    'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all',
                    activeTab === tab.id
                      ? 'bg-primary/15 text-primary'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                  )}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              ))}
              {activeTab === 'dispersion' && task.amplitudeAdjustmentHistory.length > 0 && (
                <div className="ml-auto">
                  <ComparisonSelector
                    adjustments={task.amplitudeAdjustmentHistory}
                    selectedIndex={comparisonIndex}
                    onSelect={setComparisonIndex}
                  />
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {activeTab === 'dispersion' && task.results && (
                <div className="space-y-6">
                  <PhononDispersionChart
                    data={comparisonData}
                    height={350}
                    title="声子色散曲线"
                    subtitle={comparisonIndex === -1 ? '最终计算结果' : `第 ${task.amplitudeAdjustmentHistory[comparisonIndex]?.attemptNumber} 次调整结果`}
                  />

                  {task.results.phononDispersion.imaginaryRegions.length > 0 && (
                    <div className="bg-warning/10 border border-warning/30 rounded-lg p-4">
                      <h5 className="text-sm font-semibold text-warning mb-2 flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4" />
                        虚频区域检测
                      </h5>
                      <div className="grid grid-cols-3 gap-4">
                        {task.results.phononDispersion.imaginaryRegions.map((region, idx) => (
                          <div key={idx} className="bg-background/50 rounded-lg p-3">
                            <div className="text-xs text-muted-foreground mb-1">区域 {idx + 1}</div>
                            <div className="text-sm">
                              <span className="font-mono">{region.start.toFixed(2)} - {region.end.toFixed(2)}</span>
                            </div>
                            <div className="text-xs text-warning mt-1">
                              最小虚频: {region.minFreq.toFixed(3)} THz
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'adjustments' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-3 gap-4">
                    <div className="bg-muted/30 rounded-lg p-4">
                      <div className="text-xs text-muted-foreground mb-1">初始振幅</div>
                      <div className="text-xl font-bold font-mono">
                        {task.parameters.amplitudeRange[0].toFixed(4)} Å
                      </div>
                    </div>
                    <div className="bg-muted/30 rounded-lg p-4">
                      <div className="text-xs text-muted-foreground mb-1">最终振幅</div>
                      <div className="text-xl font-bold font-mono text-primary">
                        {task.parameters.displacementAmplitude.toFixed(4)} Å
                      </div>
                    </div>
                    <div className="bg-muted/30 rounded-lg p-4">
                      <div className="text-xs text-muted-foreground mb-1">最大调整次数</div>
                      <div className="text-xl font-bold">
                        {task.parameters.maxAdjustments} 次
                      </div>
                    </div>
                  </div>

                  <div className="chart-container">
                    <h5 className="text-sm font-semibold mb-4">振幅调整历史详情</h5>
                    <AdjustmentDetailTable adjustments={task.amplitudeAdjustmentHistory} />
                  </div>
                </div>
              )}

              {activeTab === 'logs' && (
                <div className="space-y-6">
                  <LogSummary task={task} />
                  <CalculationLog logs={task.logs} defaultExpanded={true} />
                </div>
              )}
            </div>

            {(leader || director) && (
              <div className="px-6 py-4 border-t border-border bg-muted/10">
                <h5 className="text-sm font-semibold mb-3">审批记录</h5>
                <div className="grid grid-cols-2 gap-4">
                  {leader && task.approval.leaderApprovedAt && (
                    <div className="flex items-start gap-3 p-3 bg-background/50 rounded-lg">
                      <div className="w-10 h-10 rounded-full bg-success/20 flex items-center justify-center">
                        <CheckCircle className="w-5 h-5 text-success" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-sm">{leader.name}</span>
                          <span className="text-xs px-2 py-0.5 rounded-full bg-success/15 text-success">
                            课题组长
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                          {formatDate(task.approval.leaderApprovedAt)}
                        </p>
                        {task.approval.leaderComments && (
                          <p className="text-sm mt-2 text-foreground/80">
                            "{task.approval.leaderComments}"
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                  {director && task.approval.directorApprovedAt && (
                    <div className="flex items-start gap-3 p-3 bg-background/50 rounded-lg">
                      <div className="w-10 h-10 rounded-full bg-success/20 flex items-center justify-center">
                        <CheckCircle className="w-5 h-5 text-success" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-sm">{director.name}</span>
                          <span className="text-xs px-2 py-0.5 rounded-full bg-primary/15 text-primary">
                            实验室主任
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                          {formatDate(task.approval.directorApprovedAt)}
                        </p>
                        {task.approval.directorComments && (
                          <p className="text-sm mt-2 text-foreground/80">
                            "{task.approval.directorComments}"
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="p-6 border-t border-border bg-card">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-muted-foreground mb-2">
                    审批意见 {role === 'leader' ? '(组长)' : '(主任)'}
                  </label>
                  <textarea
                    value={comments}
                    onChange={(e) => setComments(e.target.value)}
                    placeholder="请输入审批意见，驳回时必填..."
                    className="w-full px-4 py-3 bg-background border border-border rounded-lg text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                    rows={3}
                  />
                </div>
                <div className="flex items-center justify-end gap-3">
                  <button
                    onClick={onClose}
                    className="px-6 py-2.5 bg-muted hover:bg-muted/70 border border-border rounded-lg font-medium text-sm transition-all"
                  >
                    取消
                  </button>
                  <button
                    onClick={handleReject}
                    disabled={isSubmitting || !comments.trim()}
                    className="px-6 py-2.5 bg-danger hover:bg-danger/90 disabled:bg-danger/50 text-white rounded-lg font-medium text-sm transition-all disabled:cursor-not-allowed flex items-center gap-2"
                  >
                    {isSubmitting ? (
                      <Clock className="w-4 h-4 animate-spin" />
                    ) : (
                      <XCircle className="w-4 h-4" />
                    )}
                    驳回
                  </button>
                  <button
                    onClick={handleApprove}
                    disabled={isSubmitting}
                    className="px-6 py-2.5 bg-success hover:bg-success/90 disabled:bg-success/50 text-white rounded-lg font-medium text-sm transition-all disabled:cursor-not-allowed flex items-center gap-2"
                  >
                    {isSubmitting ? (
                      <Clock className="w-4 h-4 animate-spin" />
                    ) : (
                      <CheckCircle className="w-4 h-4" />
                    )}
                    通过审批
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
