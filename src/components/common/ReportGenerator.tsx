import React, { useState, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FileText, FileJson, FileSpreadsheet, Eye, Download, X, Loader2, CheckCircle2, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { CalculationTask } from '@/types';
import PhononDispersionChart from '@/components/charts/PhononDispersionChart';
import DOSChart from '@/components/charts/DOSChart';
import ThermodynamicChart from '@/components/charts/ThermodynamicChart';
import { TaskStatusBadge } from './StatusBadge';

export type ReportFormat = 'pdf' | 'word' | 'excel' | 'csv' | 'json';

export interface ReportGeneratorProps {
  tasks: CalculationTask[];
  isGenerating?: boolean;
  progress?: number;
  onGenerate?: (format: ReportFormat) => void;
  onCancel?: () => void;
  downloadUrl?: string;
}

interface ReportSection {
  id: string;
  title: string;
  icon: React.ReactNode;
  content: React.ReactNode;
}

const ReportGenerator: React.FC<ReportGeneratorProps> = ({
  tasks,
  isGenerating = false,
  progress = 0,
  onGenerate,
  onCancel,
  downloadUrl
}) => {
  const [showPreview, setShowPreview] = useState(false);
  const [selectedFormat, setSelectedFormat] = useState<ReportFormat>('pdf');
  const [activeSection, setActiveSection] = useState<string>('task-info');

  const formatOptions: { value: ReportFormat; label: string; icon: React.ReactNode; color: string }[] = [
    { value: 'pdf', label: 'PDF', icon: <FileText className="w-4 h-4" />, color: '#EF4444' },
    { value: 'word', label: 'Word', icon: <FileText className="w-4 h-4" />, color: '#3B82F6' },
    { value: 'excel', label: 'Excel', icon: <FileSpreadsheet className="w-4 h-4" />, color: '#10B981' },
    { value: 'csv', label: 'CSV', icon: <FileSpreadsheet className="w-4 h-4" />, color: '#F59E0B' },
    { value: 'json', label: 'JSON', icon: <FileJson className="w-4 h-4" />, color: '#8B5CF6' }
  ];

  const hasValidTasks = useMemo(() => {
    return tasks.some(t => t.results);
  }, [tasks]);

  const primaryTask = useMemo(() => {
    return tasks.find(t => t.results) || tasks[0];
  }, [tasks]);

  const generateConclusion = useCallback((task: CalculationTask): string => {
    if (!task.results) return '计算未完成，无法生成结论。';
    
    const hasImaginary = task.hasUnresolvedImaginaryFreq;
    const imaginaryCount = task.imaginaryFrequencyCount;
    const adjustmentCount = task.amplitudeAdjustmentCount;
    
    let conclusion = `本次计算针对 ${task.structure.formula} 材料的晶格动力学特性进行了系统分析。`;
    
    if (hasImaginary) {
      conclusion += `计算过程中检测到 ${imaginaryCount} 次虚频，经过 ${adjustmentCount} 次振幅调整后仍存在不可消除的虚频。`;
      conclusion += `这可能表明该结构在当前条件下存在动力学不稳定性，建议进一步优化结构或考虑其他晶相。`;
    } else {
      if (adjustmentCount > 0) {
        conclusion += `计算过程中检测到虚频，经过 ${adjustmentCount} 次振幅调整后成功消除。`;
      }
      conclusion += `声子谱计算结果显示该结构在热力学上是稳定的，无虚频存在。`;
    }
    
    conclusion += `热力学数据覆盖了 0-1000K 温度范围，可用于后续的材料性能预测和工程应用分析。`;
    
    return conclusion;
  }, []);

  const reportSections: ReportSection[] = useMemo(() => {
    if (!primaryTask) return [];
    
    const sections: ReportSection[] = [
      {
        id: 'task-info',
        title: '任务信息',
        icon: <FileText className="w-4 h-4" />,
        content: (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground mb-1">任务名称</p>
                <p className="font-medium">{primaryTask.name}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">任务状态</p>
                <TaskStatusBadge status={primaryTask.status} size="sm" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">创建用户</p>
                <p className="font-medium">{primaryTask.user.name}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">课题组</p>
                <p className="font-medium">{primaryTask.researchGroup.name}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">创建时间</p>
                <p className="font-medium font-mono text-sm">
                  {new Date(primaryTask.createdAt).toLocaleString('zh-CN')}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">完成时间</p>
                <p className="font-medium font-mono text-sm">
                  {primaryTask.results 
                    ? new Date(primaryTask.results.calculatedAt).toLocaleString('zh-CN')
                    : '-'
                  }
                </p>
              </div>
            </div>
          </div>
        )
      },
      {
        id: 'structure-info',
        title: '结构信息',
        icon: <span className="text-lg">💎</span>,
        content: (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <div>
                <p className="text-sm text-muted-foreground mb-1">材料化学式</p>
                <p className="font-medium text-lg font-display">{primaryTask.structure.formula}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">空间群</p>
                <p className="font-medium">{primaryTask.structure.spaceGroup} ({primaryTask.structure.spaceGroupNumber})</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">原子数</p>
                <p className="font-medium">{primaryTask.structure.atoms.length} 个</p>
              </div>
            </div>
            <div className="p-4 bg-muted/30 rounded-lg">
              <p className="text-sm text-muted-foreground mb-2">晶格参数</p>
              <div className="grid grid-cols-3 gap-4 font-mono text-sm">
                <div>a = {primaryTask.structure.lattice.a.toFixed(3)} Å</div>
                <div>b = {primaryTask.structure.lattice.b.toFixed(3)} Å</div>
                <div>c = {primaryTask.structure.lattice.c.toFixed(3)} Å</div>
                <div>α = {primaryTask.structure.lattice.alpha.toFixed(1)}°</div>
                <div>β = {primaryTask.structure.lattice.beta.toFixed(1)}°</div>
                <div>γ = {primaryTask.structure.lattice.gamma.toFixed(1)}°</div>
              </div>
            </div>
            {primaryTask.structure.needsSupercell && primaryTask.structure.supercellSize && (
              <div className="flex items-center gap-2 text-sm">
                <AlertTriangle className="w-4 h-4 text-warning" />
                <span className="text-muted-foreground">使用超胞: </span>
                <span className="font-mono">{primaryTask.structure.supercellSize.join(' × ')}</span>
              </div>
            )}
          </div>
        )
      },
      {
        id: 'calculation-params',
        title: '计算参数',
        icon: <span className="text-lg">⚙️</span>,
        content: (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground mb-1">位移振幅</p>
                <p className="font-medium font-mono">{primaryTask.parameters.displacementAmplitude.toFixed(4)} Å</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">振幅范围</p>
                <p className="font-medium font-mono">
                  [{primaryTask.parameters.amplitudeRange[0].toFixed(4)}, {primaryTask.parameters.amplitudeRange[1].toFixed(4)}] Å
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">最大调整次数</p>
                <p className="font-medium">{primaryTask.parameters.maxAdjustments} 次</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">实际调整次数</p>
                <p className={cn(
                  "font-medium",
                  primaryTask.amplitudeAdjustmentCount > 0 ? "text-warning" : "text-success"
                )}>
                  {primaryTask.amplitudeAdjustmentCount} 次
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">温度范围</p>
                <p className="font-medium font-mono">
                  [{primaryTask.parameters.temperatureRange[0]}, {primaryTask.parameters.temperatureRange[1]}] K
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">温度步长</p>
                <p className="font-medium font-mono">{primaryTask.parameters.temperatureStep} K</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">计算精度</p>
                <p className="font-medium capitalize">{primaryTask.parameters.calculationPrecision}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">超胞策略</p>
                <p className="font-medium capitalize">{primaryTask.parameters.supercellStrategy}</p>
              </div>
            </div>
            {primaryTask.amplitudeAdjustmentHistory.length > 0 && (
              <div className="p-4 bg-muted/30 rounded-lg">
                <p className="text-sm text-muted-foreground mb-2">振幅调整历史</p>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {primaryTask.amplitudeAdjustmentHistory.map((adj) => (
                    <div key={adj.id} className="flex items-center justify-between text-sm font-mono">
                      <span>第 {adj.attemptNumber} 次</span>
                      <span>振幅: {adj.amplitude.toFixed(4)} Å</span>
                      {adj.minImaginaryFrequency !== undefined && (
                        <span className="text-warning">
                          最小虚频: {adj.minImaginaryFrequency.toFixed(2)} THz
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )
      }
    ];

    if (primaryTask.results) {
      sections.push(
        {
          id: 'phonon-dispersion',
          title: '声子谱图',
          icon: <span className="text-lg">📈</span>,
          content: (
            <div className="space-y-4">
              <PhononDispersionChart 
                data={primaryTask.results.phononDispersion}
                height={300}
              />
              {primaryTask.results.phononDispersion.imaginaryRegions.length > 0 && (
                <div className="flex items-center gap-2 p-3 bg-warning/10 border border-warning/30 rounded-lg">
                  <AlertTriangle className="w-4 h-4 text-warning flex-shrink-0" />
                  <span className="text-sm text-warning">
                    检测到 {primaryTask.results.phononDispersion.imaginaryRegions.length} 处虚频区域
                  </span>
                </div>
              )}
            </div>
          )
        },
        {
          id: 'dos',
          title: '态密度图',
          icon: <span className="text-lg">📊</span>,
          content: (
            <DOSChart 
              data={primaryTask.results.densityOfStates}
              height={300}
            />
          )
        },
        {
          id: 'thermodynamic',
          title: '热力学曲线',
          icon: <span className="text-lg">🌡️</span>,
          content: (
            <ThermodynamicChart 
              data={primaryTask.results.thermodynamicProperties}
              height={300}
            />
          )
        },
        {
          id: 'conclusion',
          title: '计算结论',
          icon: <span className="text-lg">📝</span>,
          content: (
            <div className="space-y-4">
              <div className="p-4 bg-primary/5 border border-primary/20 rounded-lg">
                <p className="text-foreground leading-relaxed">
                  {generateConclusion(primaryTask)}
                </p>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="p-3 bg-muted/30 rounded-lg text-center">
                  <p className="text-sm text-muted-foreground mb-1">虚频检测</p>
                  <p className={cn(
                    "font-medium",
                    primaryTask.hasUnresolvedImaginaryFreq ? "text-danger" : "text-success"
                  )}>
                    {primaryTask.hasUnresolvedImaginaryFreq ? '存在虚频' : '无虚频'}
                  </p>
                </div>
                <div className="p-3 bg-muted/30 rounded-lg text-center">
                  <p className="text-sm text-muted-foreground mb-1">结构稳定性</p>
                  <p className={cn(
                    "font-medium",
                    primaryTask.hasUnresolvedImaginaryFreq ? "text-warning" : "text-success"
                  )}>
                    {primaryTask.hasUnresolvedImaginaryFreq ? '需验证' : '稳定'}
                  </p>
                </div>
                <div className="p-3 bg-muted/30 rounded-lg text-center">
                  <p className="text-sm text-muted-foreground mb-1">数据完整性</p>
                  <p className="font-medium text-success">完整</p>
                </div>
              </div>
            </div>
          )
        }
      );
    }

    return sections;
  }, [primaryTask, generateConclusion]);

  const handleGenerate = useCallback(() => {
    if (onGenerate) {
      onGenerate(selectedFormat);
    }
  }, [onGenerate, selectedFormat]);

  if (!hasValidTasks && tasks.length === 0) {
    return (
      <div className="chart-container text-center py-8">
        <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-50" />
        <p className="text-muted-foreground">请先选择要生成报告的任务</p>
      </div>
    );
  }

  return (
    <div className="chart-container">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold font-display text-foreground">
            计算总结报告
          </h3>
          <p className="text-sm text-muted-foreground mt-1">
            已选择 {tasks.length} 个任务
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowPreview(true)}
            disabled={!hasValidTasks}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium
                       bg-muted/50 hover:bg-muted text-foreground 
                       disabled:opacity-50 disabled:cursor-not-allowed
                       transition-all duration-200"
          >
            <Eye className="w-4 h-4" />
            预览报告
          </button>
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <p className="text-sm text-muted-foreground mb-2">导出格式</p>
          <div className="flex flex-wrap gap-2">
            {formatOptions.map((option) => (
              <button
                key={option.value}
                onClick={() => setSelectedFormat(option.value)}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200",
                  selectedFormat === option.value
                    ? "text-white"
                    : "bg-muted/30 text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                )}
                style={selectedFormat === option.value ? {
                  backgroundColor: option.color,
                  boxShadow: `0 0 15px ${option.color}40`
                } : {}}
              >
                {option.icon}
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {isGenerating ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 text-primary animate-spin" />
                <span className="text-sm">正在生成 {selectedFormat.toUpperCase()} 文件...</span>
              </div>
              <span className="text-sm font-mono text-primary">{Math.round(progress)}%</span>
            </div>
            <div className="h-2 bg-muted/50 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                className="h-full bg-primary rounded-full"
                style={{ boxShadow: '0 0 10px rgba(37, 99, 235, 0.5)' }}
              />
            </div>
            <button
              onClick={onCancel}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              取消生成
            </button>
          </div>
        ) : progress === 100 && downloadUrl ? (
          <div className="flex items-center justify-between p-4 bg-success/10 border border-success/30 rounded-lg">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-success" />
              <div>
                <p className="font-medium text-success">报告生成完成</p>
                <p className="text-sm text-muted-foreground">
                  {selectedFormat.toUpperCase()} 文件已准备好下载
                </p>
              </div>
            </div>
            <button
              onClick={() => window.open(downloadUrl, '_blank')}
              className="flex items-center gap-2 px-4 py-2 rounded-lg font-medium
                         bg-success hover:bg-success/90 text-white transition-all duration-200
                         hover:shadow-glow active:scale-95"
            >
              <Download className="w-4 h-4" />
              下载
            </button>
          </div>
        ) : (
          <button
            onClick={handleGenerate}
            disabled={!hasValidTasks}
            className="w-full flex items-center justify-center gap-2 px-6 py-3 rounded-lg font-medium
                       bg-primary hover:bg-primary/90 text-white transition-all duration-200
                       hover:shadow-glow active:scale-[0.98]
                       disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-none"
          >
            <FileText className="w-5 h-5" />
            生成 {selectedFormat.toUpperCase()} 报告
          </button>
        )}
      </div>

      <AnimatePresence>
        {showPreview && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <div 
              className="absolute inset-0 bg-black/70 backdrop-blur-sm"
              onClick={() => setShowPreview(false)}
            />
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="relative w-full max-w-4xl max-h-[90vh] bg-background rounded-xl border border-border overflow-hidden flex flex-col"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-card">
                <div>
                  <h3 className="text-lg font-semibold font-display">报告预览</h3>
                  <p className="text-sm text-muted-foreground">{primaryTask?.name}</p>
                </div>
                <button
                  onClick={() => setShowPreview(false)}
                  className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/5 transition-all"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex flex-1 overflow-hidden">
                <div className="w-56 border-r border-border bg-card/50 p-4 overflow-y-auto">
                  <nav className="space-y-1">
                    {reportSections.map((section) => (
                      <button
                        key={section.id}
                        onClick={() => setActiveSection(section.id)}
                        className={cn(
                          "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left text-sm transition-all",
                          activeSection === section.id
                            ? "bg-primary/20 text-primary font-medium"
                            : "text-muted-foreground hover:text-foreground hover:bg-white/5"
                        )}
                      >
                        {section.icon}
                        {section.title}
                      </button>
                    ))}
                  </nav>
                </div>

                <div className="flex-1 overflow-y-auto p-6">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeSection}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.2 }}
                    >
                      {reportSections.find(s => s.id === activeSection)?.content}
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ReportGenerator;
