import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, Filter, FileSpreadsheet, FileJson, FileText,
  CheckSquare, Square, Thermometer, Calendar,
  Users, Layers, AlertTriangle, X,
  History
} from 'lucide-react';
import { AutoComplete, DatePicker, Select, Slider, Checkbox } from 'antd';
import type { AutoCompleteProps } from 'antd';
import dayjs from 'dayjs';
import { saveAs } from 'file-saver';
import { useAppStore } from '@/store';
import { cn } from '@/lib/utils';
import { CalculationTask, TaskStatus, TASK_STATUS_LABELS, TASK_STATUS_COLORS } from '@/types';
import { TaskStatusBadge, ImaginaryBadge } from '@/components/common/StatusBadge';
import ExportProgress from '@/components/common/ExportProgress';
import ReportGenerator, { ReportFormat } from '@/components/common/ReportGenerator';

const { RangePicker } = DatePicker;
const { Option } = Select;

interface SearchFilters {
  materialName: string;
  spaceGroup: string;
  dateFrom: Date | null;
  dateTo: Date | null;
  status: TaskStatus | null;
  groupId: string | null;
  tempMin: number;
  tempMax: number;
}

interface ExportHistoryItem {
  id: string;
  fileName: string;
  format: string;
  taskCount: number;
  createdAt: Date;
  size: string;
}

interface ExportState {
  isExporting: boolean;
  progress: number;
  currentTask: string;
  estimatedTime: number;
  format: 'csv' | 'excel' | 'json' | null;
}

const DataExport: React.FC = () => {
  const { tasks, groups, searchTasks, exportThermodynamicData } = useAppStore();

  const [filters, setFilters] = useState<SearchFilters>({
    materialName: '',
    spaceGroup: '',
    dateFrom: null,
    dateTo: null,
    status: null,
    groupId: null,
    tempMin: 0,
    tempMax: 1000
  });

  const [selectedTasks, setSelectedTasks] = useState<Set<string>>(new Set());
  const [searchResults, setSearchResults] = useState<CalculationTask[]>([]);
  const [exportState, setExportState] = useState<ExportState>({
    isExporting: false,
    progress: 0,
    currentTask: '',
    estimatedTime: 0,
    format: null
  });
  const [exportHistory, setExportHistory] = useState<ExportHistoryItem[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [activeTab, setActiveTab] = useState<'export' | 'report'>('export');
  const [showFilters, setShowFilters] = useState(true);

  const exportTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const materialOptions = useMemo<AutoCompleteProps['options']>(() => {
    const materials = [...new Set(tasks.map(t => t.structure.formula))];
    return materials.map(m => ({ value: m, label: m }));
  }, [tasks]);

  const spaceGroupOptions = useMemo(() => {
    const sgs = [...new Set(tasks.map(t => `${t.structure.spaceGroup} (${t.structure.spaceGroupNumber})`))];
    return sgs.map(sg => ({ value: sg, label: sg }));
  }, [tasks]);

  useEffect(() => {
    const results = searchTasks({
      materialName: filters.materialName || undefined,
      spaceGroup: filters.spaceGroup || undefined,
      dateFrom: filters.dateFrom || undefined,
      dateTo: filters.dateTo || undefined,
      status: filters.status || undefined,
      groupId: filters.groupId || undefined
    });
    setSearchResults(results);
  }, [filters, searchTasks]);

  const handleFilterChange = useCallback((key: keyof SearchFilters, value: unknown) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  }, []);

  const handleSelectAll = useCallback(() => {
    if (selectedTasks.size === searchResults.length) {
      setSelectedTasks(new Set());
    } else {
      setSelectedTasks(new Set(searchResults.map(t => t.id)));
    }
  }, [searchResults, selectedTasks.size]);

  const handleSelectTask = useCallback((taskId: string) => {
    setSelectedTasks(prev => {
      const next = new Set(prev);
      if (next.has(taskId)) {
        next.delete(taskId);
      } else {
        next.add(taskId);
      }
      return next;
    });
  }, []);

  const handleClearFilters = useCallback(() => {
    setFilters({
      materialName: '',
      spaceGroup: '',
      dateFrom: null,
      dateTo: null,
      status: null,
      groupId: null,
      tempMin: 0,
      tempMax: 1000
    });
    setSelectedTasks(new Set());
  }, []);

  const generateFileName = useCallback((format: string) => {
    const dateStr = dayjs().format('YYYYMMDD_HHmmss');
    const count = selectedTasks.size;
    return `thermodynamic_data_${count}_tasks_${dateStr}.${format}`;
  }, [selectedTasks.size]);

  const simulateExport = useCallback((format: 'csv' | 'excel' | 'json') => {
    if (selectedTasks.size === 0) return;

    setExportState({
      isExporting: true,
      progress: 0,
      currentTask: '准备导出数据...',
      estimatedTime: selectedTasks.size * 2,
      format
    });

    const taskArray = Array.from(selectedTasks);
    let currentStep = 0;
    const totalSteps = taskArray.length + 2;

    const runStep = () => {
      currentStep++;
      const progress = Math.min(Math.round((currentStep / totalSteps) * 100), 100);
      
      let currentTaskText = '';
      if (currentStep <= taskArray.length) {
        const task = tasks.find(t => t.id === taskArray[currentStep - 1]);
        currentTaskText = `正在处理: ${task?.structure.formula || '任务 ' + currentStep}`;
      } else if (currentStep === taskArray.length + 1) {
        currentTaskText = `正在生成 ${format.toUpperCase()} 文件...`;
      } else {
        currentTaskText = '导出完成！';
      }

      setExportState(prev => ({
        ...prev,
        progress,
        currentTask: currentTaskText,
        estimatedTime: Math.max(0, prev.estimatedTime - 2)
      }));

      if (currentStep < totalSteps) {
        exportTimeoutRef.current = setTimeout(runStep, 1500);
      } else {
        setTimeout(() => {
          const fileName = generateFileName(format);
          const csvContent = exportThermodynamicData(
            Array.from(selectedTasks),
            [filters.tempMin, filters.tempMax]
          );

          let blob: Blob;
          if (format === 'json') {
            const jsonData = {
              exportedAt: new Date().toISOString(),
              temperatureRange: [filters.tempMin, filters.tempMax],
              taskCount: selectedTasks.size,
              data: csvContent
            };
            blob = new Blob([JSON.stringify(jsonData, null, 2)], { type: 'application/json' });
          } else if (format === 'excel') {
            blob = new Blob(['\ufeff' + csvContent], { type: 'application/vnd.ms-excel;charset=utf-8' });
          } else {
            blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
          }

          saveAs(blob, fileName);

          const historyItem: ExportHistoryItem = {
            id: Math.random().toString(36).substring(2, 15),
            fileName,
            format: format.toUpperCase(),
            taskCount: selectedTasks.size,
            createdAt: new Date(),
            size: (blob.size / 1024).toFixed(1) + ' KB'
          };
          setExportHistory(prev => [historyItem, ...prev]);

          setExportState(prev => ({
            ...prev,
            isExporting: false
          }));
        }, 500);
      }
    };

    exportTimeoutRef.current = setTimeout(runStep, 500);
  }, [selectedTasks, tasks, exportThermodynamicData, generateFileName, filters.tempMin, filters.tempMax]);

  const handleCancelExport = useCallback(() => {
    if (exportTimeoutRef.current) {
      clearTimeout(exportTimeoutRef.current);
    }
    setExportState({
      isExporting: false,
      progress: 0,
      currentTask: '',
      estimatedTime: 0,
      format: null
    });
  }, []);

  const handleDownload = useCallback(() => {
    setExportState({
      isExporting: false,
      progress: 0,
      currentTask: '',
      estimatedTime: 0,
      format: null
    });
  }, []);

  const handleGenerateReport = useCallback((format: ReportFormat) => {
    console.log('Generating report:', format);
  }, []);

  const selectedTasksData = useMemo(() => {
    return tasks.filter(t => selectedTasks.has(t.id));
  }, [tasks, selectedTasks]);

  const stats = useMemo(() => ({
    total: searchResults.length,
    selected: selectedTasks.size,
    withResults: searchResults.filter(t => t.results).length,
    withImaginary: searchResults.filter(t => t.hasUnresolvedImaginaryFreq).length
  }), [searchResults, selectedTasks]);

  useEffect(() => {
    return () => {
      if (exportTimeoutRef.current) {
        clearTimeout(exportTimeoutRef.current);
      }
    };
  }, []);

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div>
          <h1 className="text-2xl font-bold font-display text-gradient">
            数据导出
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            多条件检索历史数据，批量导出热力学数据表
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex bg-card border border-border rounded-lg p-1">
            <button
              onClick={() => setActiveTab('export')}
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all",
                activeTab === 'export'
                  ? "bg-primary text-white"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <FileSpreadsheet className="w-4 h-4" />
              数据导出
            </button>
            <button
              onClick={() => setActiveTab('report')}
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all",
                activeTab === 'report'
                  ? "bg-primary text-white"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <FileText className="w-4 h-4" />
              计算报告
            </button>
          </div>

          <button
            onClick={() => setShowHistory(!showHistory)}
            className="flex items-center gap-2 px-4 py-2 bg-card border border-border rounded-lg
                       text-sm hover:bg-white/5 transition-all duration-200"
          >
            <History className="w-4 h-4" />
            导出历史
          </button>
        </div>
      </motion.div>

      <AnimatePresence>
        {showHistory && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="chart-container overflow-hidden"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold">导出历史记录</h3>
              <button
                onClick={() => setShowHistory(false)}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/5"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {exportHistory.length === 0 ? (
              <p className="text-muted-foreground text-sm text-center py-4">
                暂无导出记录
              </p>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {exportHistory.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-3 bg-muted/30 rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      {item.format === 'CSV' ? (
                        <FileSpreadsheet className="w-5 h-5 text-success" />
                      ) : item.format === 'JSON' ? (
                        <FileJson className="w-5 h-5 text-warning" />
                      ) : (
                        <FileSpreadsheet className="w-5 h-5 text-primary" />
                      )}
                      <div>
                        <p className="text-sm font-medium">{item.fileName}</p>
                        <p className="text-xs text-muted-foreground">
                          {item.taskCount} 个任务 · {item.size} · {new Date(item.createdAt).toLocaleString('zh-CN')}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs px-2 py-1 rounded bg-muted/50">
                      {item.format}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {activeTab === 'export' ? (
        <div className="flex flex-col lg:flex-row gap-6">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className={cn(
              "lg:w-2/5 space-y-4",
              !showFilters && "hidden lg:block"
            )}
          >
            <div className="chart-container">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4 text-primary" />
                  <h3 className="font-semibold">筛选条件</h3>
                </div>
                <button
                  onClick={handleClearFilters}
                  className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                  清除筛选
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm text-muted-foreground mb-2">
                    材料名称
                  </label>
                  <AutoComplete
                    value={filters.materialName}
                    onChange={(value) => handleFilterChange('materialName', value)}
                    options={materialOptions}
                    placeholder="搜索材料化学式..."
                    allowClear
                    className="w-full"
                    style={{ width: '100%' }}
                  />
                </div>

                <div>
                  <label className="block text-sm text-muted-foreground mb-2">
                    <Layers className="w-3.5 h-3.5 inline mr-1" />
                    空间群
                  </label>
                  <AutoComplete
                    value={filters.spaceGroup}
                    onChange={(value) => handleFilterChange('spaceGroup', value)}
                    options={spaceGroupOptions}
                    placeholder="搜索空间群..."
                    allowClear
                    style={{ width: '100%' }}
                  />
                </div>

                <div>
                  <label className="block text-sm text-muted-foreground mb-2">
                    <Calendar className="w-3.5 h-3.5 inline mr-1" />
                    日期范围
                  </label>
                  <RangePicker
                    value={filters.dateFrom && filters.dateTo ? [dayjs(filters.dateFrom), dayjs(filters.dateTo)] : null}
                    onChange={(dates) => {
                      handleFilterChange('dateFrom', dates?.[0]?.toDate() || null);
                      handleFilterChange('dateTo', dates?.[1]?.toDate() || null);
                    }}
                    style={{ width: '100%' }}
                    placeholder={['开始日期', '结束日期']}
                  />
                </div>

                <div>
                  <label className="block text-sm text-muted-foreground mb-2">
                    任务状态
                  </label>
                  <Select
                    value={filters.status}
                    onChange={(value) => handleFilterChange('status', value)}
                    placeholder="选择任务状态"
                    allowClear
                    style={{ width: '100%' }}
                  >
                    {Object.values(TaskStatus).map((status) => (
                      <Option key={status} value={status}>
                        <span className="flex items-center gap-2">
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: TASK_STATUS_COLORS[status] }}
                          />
                          {TASK_STATUS_LABELS[status]}
                        </span>
                      </Option>
                    ))}
                  </Select>
                </div>

                <div>
                  <label className="block text-sm text-muted-foreground mb-2">
                    <Users className="w-3.5 h-3.5 inline mr-1" />
                    课题组
                  </label>
                  <Select
                    value={filters.groupId}
                    onChange={(value) => handleFilterChange('groupId', value)}
                    placeholder="选择课题组"
                    allowClear
                    style={{ width: '100%' }}
                  >
                    {groups.filter(g => g.id !== 'admin').map((group) => (
                      <Option key={group.id} value={group.id}>
                        {group.name}
                      </Option>
                    ))}
                  </Select>
                </div>

                <div>
                  <label className="block text-sm text-muted-foreground mb-2">
                    <Thermometer className="w-3.5 h-3.5 inline mr-1" />
                    温度范围 (K)
                  </label>
                  <div className="px-2">
                    <Slider
                      range
                      min={0}
                      max={1000}
                      step={10}
                      value={[filters.tempMin, filters.tempMax]}
                      onChange={(values) => {
                        handleFilterChange('tempMin', values[0]);
                        handleFilterChange('tempMax', values[1]);
                      }}
                      tooltip={{
                        formatter: (value) => `${value} K`
                      }}
                    />
                    <div className="flex justify-between text-xs text-muted-foreground mt-1">
                      <span>{filters.tempMin} K</span>
                      <span>{filters.tempMax} K</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="chart-container">
              <h3 className="font-semibold mb-4">导出设置</h3>
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Checkbox defaultChecked>
                    <span className="text-sm">包含声子谱数据</span>
                  </Checkbox>
                </div>
                <div className="flex items-center gap-2">
                  <Checkbox defaultChecked>
                    <span className="text-sm">包含态密度数据</span>
                  </Checkbox>
                </div>
                <div className="flex items-center gap-2">
                  <Checkbox>
                    <span className="text-sm">包含结构信息</span>
                  </Checkbox>
                </div>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:w-3/5 space-y-4"
          >
            <div className="lg:hidden flex items-center justify-between mb-2">
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="flex items-center gap-2 text-sm text-muted-foreground"
              >
                <Filter className="w-4 h-4" />
                {showFilters ? '隐藏筛选' : '显示筛选'}
              </button>
            </div>

            <div className="chart-container">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <Search className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">
                      共 <span className="text-foreground font-medium">{stats.total}</span> 条结果
                    </span>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    已选 <span className="text-primary font-medium">{stats.selected}</span> 条
                  </div>
                  {stats.withImaginary > 0 && (
                    <div className="flex items-center gap-1 text-sm text-warning">
                      <AlertTriangle className="w-4 h-4" />
                      {stats.withImaginary} 条含虚频
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleSelectAll}
                    className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {selectedTasks.size === searchResults.length && searchResults.length > 0 ? (
                      <CheckSquare className="w-4 h-4 text-primary" />
                    ) : (
                      <Square className="w-4 h-4" />
                    )}
                    全选
                  </button>
                  <span className="text-border">|</span>
                  <button
                    onClick={() => setSelectedTasks(new Set())}
                    className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    取消
                  </button>
                </div>
              </div>

              <div className="max-h-96 overflow-y-auto space-y-2 pr-1">
                {searchResults.length === 0 ? (
                  <div className="text-center py-12">
                    <Search className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-50" />
                    <p className="text-muted-foreground">未找到匹配的计算任务</p>
                    <p className="text-sm text-muted-foreground mt-1">请调整筛选条件</p>
                  </div>
                ) : (
                  searchResults.map((task, idx) => (
                    <motion.div
                      key={task.id}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.03 }}
                      className={cn(
                        "flex items-center gap-3 p-3 rounded-lg border transition-all cursor-pointer group",
                        selectedTasks.has(task.id)
                          ? "bg-primary/10 border-primary/30"
                          : "bg-card border-border hover:border-primary/30 hover:bg-white/5"
                      )}
                      onClick={() => handleSelectTask(task.id)}
                    >
                      <div onClick={(e) => e.stopPropagation()}>
                        {selectedTasks.has(task.id) ? (
                          <CheckSquare className="w-5 h-5 text-primary" />
                        ) : (
                          <Square className="w-5 h-5 text-muted-foreground group-hover:text-foreground" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium truncate">{task.structure.formula}</span>
                          <span className="text-xs text-muted-foreground font-mono">
                            {task.structure.spaceGroup}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 mt-1">
                          <TaskStatusBadge status={task.status} size="sm" showIcon={false} />
                          {task.results && (
                            <ImaginaryBadge 
                              hasImaginary={task.hasUnresolvedImaginaryFreq} 
                              count={task.imaginaryFrequencyCount}
                              size="sm"
                            />
                          )}
                          <span className="text-xs text-muted-foreground">
                            {task.researchGroup.name.replace('课题组', '')}
                          </span>
                        </div>
                      </div>

                      <div className="text-right flex-shrink-0">
                        <p className="text-xs text-muted-foreground">
                          {new Date(task.createdAt).toLocaleDateString('zh-CN')}
                        </p>
                        {task.results && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                            }}
                            className="text-xs text-primary hover:underline mt-1"
                          >
                            查看详情
                          </button>
                        )}
                      </div>
                    </motion.div>
                  ))
                )}
              </div>
            </div>

            <AnimatePresence>
              {(exportState.isExporting || exportState.progress === 100) && (
                <ExportProgress
                  isExporting={exportState.isExporting}
                  progress={exportState.progress}
                  totalTasks={selectedTasks.size}
                  currentTaskIndex={exportState.currentTask}
                  estimatedTimeRemaining={exportState.estimatedTime}
                  fileName={exportState.format ? generateFileName(exportState.format) : undefined}
                  onCancel={handleCancelExport}
                  onDownload={handleDownload}
                />
              )}
            </AnimatePresence>

            <div className="chart-container">
              <h3 className="font-semibold mb-4">批量扫描导出</h3>
              <p className="text-sm text-muted-foreground mb-4">
                按温度范围批量导出选中任务的热力学数据表
              </p>
              
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                <button
                  onClick={() => simulateExport('csv')}
                  disabled={selectedTasks.size === 0 || exportState.isExporting}
                  className="flex flex-col items-center gap-2 p-4 rounded-xl border border-border
                             hover:border-success/50 hover:bg-success/5 transition-all
                             disabled:opacity-50 disabled:cursor-not-allowed group"
                >
                  <FileSpreadsheet className="w-6 h-6 text-success group-hover:scale-110 transition-transform" />
                  <span className="text-sm font-medium">CSV</span>
                </button>
                <button
                  onClick={() => simulateExport('excel')}
                  disabled={selectedTasks.size === 0 || exportState.isExporting}
                  className="flex flex-col items-center gap-2 p-4 rounded-xl border border-border
                             hover:border-primary/50 hover:bg-primary/5 transition-all
                             disabled:opacity-50 disabled:cursor-not-allowed group"
                >
                  <FileSpreadsheet className="w-6 h-6 text-primary group-hover:scale-110 transition-transform" />
                  <span className="text-sm font-medium">Excel</span>
                </button>
                <button
                  onClick={() => simulateExport('json')}
                  disabled={selectedTasks.size === 0 || exportState.isExporting}
                  className="flex flex-col items-center gap-2 p-4 rounded-xl border border-border
                             hover:border-warning/50 hover:bg-warning/5 transition-all
                             disabled:opacity-50 disabled:cursor-not-allowed group"
                >
                  <FileJson className="w-6 h-6 text-warning group-hover:scale-110 transition-transform" />
                  <span className="text-sm font-medium">JSON</span>
                </button>
                <button
                  onClick={() => setActiveTab('report')}
                  disabled={selectedTasks.size === 0}
                  className="flex flex-col items-center gap-2 p-4 rounded-xl border border-border
                             hover:border-purple-500/50 hover:bg-purple-500/5 transition-all
                             disabled:opacity-50 disabled:cursor-not-allowed group"
                >
                  <FileText className="w-6 h-6 text-purple-500 group-hover:scale-110 transition-transform" />
                  <span className="text-sm font-medium">PDF报告</span>
                </button>
              </div>

              <div className="p-3 bg-muted/30 rounded-lg">
                <p className="text-xs text-muted-foreground">
                  <Thermometer className="w-3.5 h-3.5 inline mr-1" />
                  导出温度范围: <span className="font-mono text-foreground">{filters.tempMin} - {filters.tempMax} K</span>
                  <span className="mx-2">·</span>
                  包含 <span className="text-foreground font-medium">{selectedTasks.size}</span> 个任务
                  <span className="mx-2">·</span>
                  约 <span className="text-foreground font-medium">{selectedTasks.size * 101}</span> 条数据记录
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      ) : (
        <ReportGenerator
          tasks={selectedTasksData}
          onGenerate={handleGenerateReport}
        />
      )}
    </div>
  );
};

export default DataExport;
