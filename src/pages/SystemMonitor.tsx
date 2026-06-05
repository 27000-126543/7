import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Cpu, HardDrive, Network, Activity, Pause, Play, Trash2,
  Filter, AlertTriangle, ChevronDown, RefreshCw, Clock, Zap
} from 'lucide-react';
import ReactECharts from 'echarts-for-react';
import { ResourceGauge } from '@/components/common/ResourceGauge';
import { QueueCard, QueueTask } from '@/components/common/QueueCard';
import { StatCard } from '@/components/common/StatCard';
import { cn } from '@/lib/utils';
import { mockUsers, mockTasks } from '@/data/mockData';
import { useNavigate } from 'react-router-dom';

interface SystemMetrics {
  cpu: number;
  memory: number;
  disk: number;
  network: number;
  timestamp: Date;
}

interface LogEntry {
  id: string;
  timestamp: Date;
  level: 'info' | 'warn' | 'error';
  taskId: string;
  taskName: string;
  message: string;
}

const generateLogEntry = (): LogEntry => {
  const levels: Array<'info' | 'warn' | 'error'> = ['info', 'info', 'info', 'warn', 'error'];
  const level = levels[Math.floor(Math.random() * levels.length)];
  const task = mockTasks[Math.floor(Math.random() * mockTasks.length)];
  const messages = {
    info: [
      '开始晶体结构解析',
      '完成力常数计算',
      '正在进行声子谱求解',
      '热力学积分计算中',
      '超胞生成完成',
      '结构校验通过',
      '计算资源分配成功'
    ],
    warn: [
      '检测到虚频，正在自动调整参数',
      '计算精度较高，预计耗时较长',
      '内存使用率接近阈值',
      '队列等待时间过长'
    ],
    error: [
      '晶体结构格式错误',
      '计算资源不足，任务中断',
      '参数配置异常',
      '网络连接超时'
    ]
  };

  return {
    id: Math.random().toString(36).substring(2, 15),
    timestamp: new Date(),
    level,
    taskId: task.id,
    taskName: task.name,
    message: messages[level][Math.floor(Math.random() * messages[level].length)]
  };
};

const initialQueueTasks: Record<string, QueueTask[]> = {
  queued: mockTasks.slice(0, 3).map(task => ({
    id: task.id,
    name: task.name,
    userName: task.user.name,
    createdAt: new Date(Date.now() - Math.random() * 3600000),
    priority: Math.random() > 0.7 ? 'high' : Math.random() > 0.5 ? 'medium' : 'low',
    estimatedTime: 30 + Math.floor(Math.random() * 60)
  })),
  running: mockTasks.slice(3, 5).map(task => ({
    id: task.id,
    name: task.name,
    userName: task.user.name,
    createdAt: new Date(Date.now() - Math.random() * 1800000),
    priority: 'high' as const,
    estimatedTime: Math.floor(Math.random() * 30)
  })),
  completed: mockTasks.slice(5, 8).map(task => ({
    id: task.id,
    name: task.name,
    userName: task.user.name,
    createdAt: new Date(Date.now() - Math.random() * 7200000),
    priority: 'medium' as const
  })),
  error: mockTasks.slice(8, 10).map(task => ({
    id: task.id,
    name: task.name,
    userName: task.user.name,
    createdAt: new Date(Date.now() - Math.random() * 3600000),
    priority: 'low' as const
  }))
};

const SystemMonitor: React.FC = () => {
  const navigate = useNavigate();
  const [metrics, setMetrics] = useState<SystemMetrics>({
    cpu: 45,
    memory: 62,
    disk: 73,
    network: 128,
    timestamp: new Date()
  });
  const [metricsHistory, setMetricsHistory] = useState<SystemMetrics[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isLogPaused, setIsLogPaused] = useState(false);
  const [logFilter, setLogFilter] = useState<'all' | 'info' | 'warn' | 'error'>('all');
  const [showLogFilter, setShowLogFilter] = useState(false);
  const [queueTasks, setQueueTasks] = useState(initialQueueTasks);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());
  const [isRefreshing, setIsRefreshing] = useState(false);
  const logContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const initialHistory: SystemMetrics[] = Array.from({ length: 60 }, (_, i) => ({
      cpu: 30 + Math.random() * 50,
      memory: 50 + Math.random() * 30,
      disk: 70 + Math.random() * 10,
      network: 80 + Math.random() * 100,
      timestamp: new Date(Date.now() - (60 - i) * 1000)
    }));
    setMetricsHistory(initialHistory);

    const initialLogs: LogEntry[] = Array.from({ length: 20 }, () => generateLogEntry())
      .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
    setLogs(initialLogs);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      const newMetrics: SystemMetrics = {
        cpu: Math.max(10, Math.min(95, metrics.cpu + (Math.random() - 0.5) * 10)),
        memory: Math.max(30, Math.min(90, metrics.memory + (Math.random() - 0.5) * 5)),
        disk: Math.max(60, Math.min(95, metrics.disk + (Math.random() - 0.5) * 2)),
        network: Math.max(10, Math.min(500, metrics.network + (Math.random() - 0.5) * 50)),
        timestamp: new Date()
      };
      setMetrics(newMetrics);
      setLastUpdate(new Date());

      setMetricsHistory(prev => [...prev.slice(1), newMetrics]);
    }, 1000);

    return () => clearInterval(interval);
  }, [metrics]);

  useEffect(() => {
    if (isLogPaused) return;

    const interval = setInterval(() => {
      const newLog = generateLogEntry();
      setLogs(prev => [...prev.slice(-100), newLog]);
    }, 2000);

    return () => clearInterval(interval);
  }, [isLogPaused]);

  useEffect(() => {
    if (logContainerRef.current && !isLogPaused) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [logs, isLogPaused]);

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    setTimeout(() => {
      setLastUpdate(new Date());
      setIsRefreshing(false);
    }, 1000);
  }, []);

  const handleClearLogs = useCallback(() => {
    setLogs([]);
  }, []);

  const handleCancelTask = useCallback((taskId: string) => {
    setQueueTasks(prev => {
      const newTasks = { ...prev };
      Object.keys(newTasks).forEach(key => {
        newTasks[key as keyof typeof newTasks] = newTasks[key as keyof typeof newTasks]
          .filter(t => t.id !== taskId);
      });
      return newTasks;
    });
  }, []);

  const handleViewTask = useCallback((taskId: string) => {
    navigate(`/tasks/${taskId}`);
  }, [navigate]);

  const filteredLogs = useMemo(() => {
    if (logFilter === 'all') return logs;
    return logs.filter(log => log.level === logFilter);
  }, [logs, logFilter]);

  const getLogColor = (level: string): string => {
    switch (level) {
      case 'error': return '#EF4444';
      case 'warn': return '#F59E0B';
      default: return '#10B981';
    }
  };

  const trendChartOption = useMemo(() => ({
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(15, 23, 42, 0.95)',
      borderColor: 'rgba(30, 58, 95, 0.8)',
      textStyle: { color: '#e2e8f0' },
      axisPointer: {
        type: 'cross',
        lineStyle: { color: 'rgba(59, 130, 246, 0.5)' }
      }
    },
    legend: {
      data: ['CPU', '内存', '磁盘', '网络'],
      textStyle: { color: '#94a3b8' },
      top: 10
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      top: 60,
      containLabel: true
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: metricsHistory.map(m => m.timestamp.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })),
      axisLine: { lineStyle: { color: 'rgba(30, 58, 95, 0.8)' } },
      axisLabel: { color: '#64748b', fontSize: 10 }
    },
    yAxis: [
      {
        type: 'value',
        name: '使用率 (%)',
        max: 100,
        axisLine: { lineStyle: { color: 'rgba(30, 58, 95, 0.8)' } },
        axisLabel: { color: '#64748b', fontSize: 10 },
        splitLine: { lineStyle: { color: 'rgba(30, 58, 95, 0.3)' } }
      },
      {
        type: 'value',
        name: '流量 (MB/s)',
        max: 500,
        axisLine: { lineStyle: { color: 'rgba(30, 58, 95, 0.8)' } },
        axisLabel: { color: '#64748b', fontSize: 10 },
        splitLine: { show: false }
      }
    ],
    series: [
      {
        name: 'CPU',
        type: 'line',
        smooth: true,
        symbol: 'none',
        data: metricsHistory.map(m => m.cpu.toFixed(1)),
        lineStyle: { color: '#3B82F6', width: 2 },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(59, 130, 246, 0.3)' },
              { offset: 1, color: 'rgba(59, 130, 246, 0)' }
            ]
          }
        }
      },
      {
        name: '内存',
        type: 'line',
        smooth: true,
        symbol: 'none',
        data: metricsHistory.map(m => m.memory.toFixed(1)),
        lineStyle: { color: '#8B5CF6', width: 2 },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(139, 92, 246, 0.3)' },
              { offset: 1, color: 'rgba(139, 92, 246, 0)' }
            ]
          }
        }
      },
      {
        name: '磁盘',
        type: 'line',
        smooth: true,
        symbol: 'none',
        data: metricsHistory.map(m => m.disk.toFixed(1)),
        lineStyle: { color: '#F59E0B', width: 2 },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(245, 158, 11, 0.3)' },
              { offset: 1, color: 'rgba(245, 158, 11, 0)' }
            ]
          }
        }
      },
      {
        name: '网络',
        type: 'line',
        smooth: true,
        symbol: 'none',
        yAxisIndex: 1,
        data: metricsHistory.map(m => m.network.toFixed(1)),
        lineStyle: { color: '#10B981', width: 2 },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(16, 185, 129, 0.3)' },
              { offset: 1, color: 'rgba(16, 185, 129, 0)' }
            ]
          }
        }
      }
    ]
  }), [metricsHistory]);

  const statCards = useMemo(() => [
    {
      title: 'CPU使用率',
      value: metrics.cpu,
      unit: '%',
      icon: <Cpu className="w-5 h-5" />,
      trend: (Math.random() - 0.5) * 10,
      color: '#3B82F6',
      delay: 0,
      isPercentage: true
    },
    {
      title: '内存使用率',
      value: metrics.memory,
      unit: '%',
      icon: <Activity className="w-5 h-5" />,
      trend: (Math.random() - 0.5) * 5,
      color: '#8B5CF6',
      delay: 0.1,
      isPercentage: true
    },
    {
      title: '磁盘使用率',
      value: metrics.disk,
      unit: '%',
      icon: <HardDrive className="w-5 h-5" />,
      trend: (Math.random() - 0.5) * 2,
      color: '#F59E0B',
      delay: 0.2,
      isPercentage: true
    },
    {
      title: '网络流量',
      value: metrics.network.toFixed(1),
      unit: 'MB/s',
      icon: <Network className="w-5 h-5" />,
      trend: (Math.random() - 0.5) * 20,
      color: '#10B981',
      delay: 0.3
    }
  ], [metrics]);

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div>
          <h1 className="text-2xl font-bold font-display text-gradient">
            系统监控
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            实时监控系统资源和任务运行状态 · 最后更新: {lastUpdate.toLocaleTimeString('zh-CN')}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="flex items-center gap-2 px-4 py-2 bg-card border border-border rounded-lg
                       text-sm hover:bg-white/5 transition-all duration-200
                       disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RefreshCw className={cn("w-4 h-4", isRefreshing && "animate-spin")} />
            刷新
          </button>
          <div className="flex items-center gap-2 px-4 py-2 bg-success/10 border border-success/30 rounded-lg">
            <Zap className="w-4 h-4 text-success animate-pulse" />
            <span className="text-sm text-success">系统运行正常</span>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card, idx) => (
          <StatCard key={idx} {...card} />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="flex items-center justify-center"
        >
          <ResourceGauge
            value={metrics.cpu}
            title="CPU"
            warningThreshold={70}
            dangerThreshold={90}
            size="md"
          />
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
          className="flex items-center justify-center"
        >
          <ResourceGauge
            value={metrics.memory}
            title="内存"
            warningThreshold={75}
            dangerThreshold={90}
            size="md"
          />
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="flex items-center justify-center"
        >
          <ResourceGauge
            value={metrics.disk}
            title="磁盘"
            warningThreshold={80}
            dangerThreshold={95}
            size="md"
          />
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.55 }}
          className="flex items-center justify-center"
        >
          <ResourceGauge
            value={Math.min((metrics.network / 500) * 100, 100)}
            title="网络"
            unit="%"
            warningThreshold={60}
            dangerThreshold={85}
            size="md"
          />
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.6 }}
          className="space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold font-display">任务队列监控</h2>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Clock className="w-4 h-4" />
              <span>实时更新</span>
            </div>
          </div>
          <QueueCard
            title="排队中"
            status="queued"
            count={queueTasks.queued.length}
            maxCount={20}
            tasks={queueTasks.queued}
            color="#F59E0B"
            onCancel={handleCancelTask}
            onView={handleViewTask}
          />
          <QueueCard
            title="运行中"
            status="running"
            count={queueTasks.running.length}
            maxCount={5}
            tasks={queueTasks.running}
            color="#3B82F6"
            onView={handleViewTask}
          />
          <QueueCard
            title="已完成"
            status="completed"
            count={queueTasks.completed.length}
            maxCount={100}
            tasks={queueTasks.completed}
            color="#10B981"
            onView={handleViewTask}
          />
          <QueueCard
            title="异常"
            status="error"
            count={queueTasks.error.length}
            maxCount={20}
            tasks={queueTasks.error}
            color="#EF4444"
            onView={handleViewTask}
          />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.6 }}
          className="chart-container flex flex-col h-[600px]"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold font-display">实时计算日志</h2>
            <div className="flex items-center gap-2">
              <div className="relative">
                <button
                  onClick={() => setShowLogFilter(!showLogFilter)}
                  className="flex items-center gap-2 px-3 py-1.5 bg-card border border-border rounded-lg
                             text-sm hover:bg-white/5 transition-all duration-200"
                >
                  <Filter className="w-4 h-4 text-muted-foreground" />
                  <span>{logFilter === 'all' ? '全部' : logFilter === 'info' ? '信息' : logFilter === 'warn' ? '警告' : '错误'}</span>
                  <ChevronDown className={cn(
                    "w-4 h-4 text-muted-foreground transition-transform",
                    showLogFilter && "rotate-180"
                  )} />
                </button>
                <AnimatePresence>
                  {showLogFilter && (
                    <motion.div
                      initial={{ opacity: 0, y: -10, height: 0 }}
                      animate={{ opacity: 1, y: 0, height: 'auto' }}
                      exit={{ opacity: 0, y: -10, height: 0 }}
                      className="absolute top-full right-0 mt-2 z-20 bg-card border border-border rounded-xl p-2 shadow-xl min-w-[120px]"
                    >
                      {(['all', 'info', 'warn', 'error'] as const).map(level => (
                        <button
                          key={level}
                          onClick={() => { setLogFilter(level); setShowLogFilter(false); }}
                          className={cn(
                            "w-full px-3 py-2 rounded-lg text-left text-sm transition-all",
                            logFilter === level
                              ? "bg-primary/20 text-primary font-medium"
                              : "text-muted-foreground hover:text-foreground hover:bg-white/5"
                          )}
                        >
                          {level === 'all' ? '全部' : level === 'info' ? '信息' : level === 'warn' ? '警告' : '错误'}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              <button
                onClick={() => setIsLogPaused(!isLogPaused)}
                className={cn(
                  "p-2 rounded-lg transition-colors",
                  isLogPaused
                    ? "bg-success/20 text-success hover:bg-success/30"
                    : "text-muted-foreground hover:text-warning hover:bg-warning/10"
                )}
                title={isLogPaused ? '继续' : '暂停'}
              >
                {isLogPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
              </button>
              <button
                onClick={handleClearLogs}
                className="p-2 rounded-lg text-muted-foreground hover:text-danger hover:bg-danger/10 transition-colors"
                title="清空"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div
            ref={logContainerRef}
            className="flex-1 overflow-y-auto space-y-1 font-mono text-sm"
          >
            {filteredLogs.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                <AlertTriangle className="w-12 h-12 opacity-30 mb-2" />
                <p>暂无日志记录</p>
              </div>
            ) : (
              filteredLogs.map((log, index) => (
                <motion.div
                  key={log.id}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3 }}
                  className="p-2 rounded hover:bg-white/5 transition-colors"
                >
                  <div className="flex items-start gap-2">
                    <span className="text-muted-foreground shrink-0">
                      {log.timestamp.toLocaleTimeString('zh-CN')}
                    </span>
                    <span
                      className="shrink-0 px-1.5 py-0.5 rounded text-xs font-medium"
                      style={{
                        backgroundColor: `${getLogColor(log.level)}20`,
                        color: getLogColor(log.level)
                      }}
                    >
                      {log.level.toUpperCase()}
                    </span>
                    <span className="text-primary shrink-0">[{log.taskName}]</span>
                    <span className="text-foreground break-all">{log.message}</span>
                  </div>
                </motion.div>
              ))
            )}
          </div>

          {isLogPaused && (
            <div className="mt-2 p-2 bg-warning/10 border border-warning/30 rounded-lg text-center">
              <span className="text-sm text-warning">日志已暂停滚动</span>
            </div>
          )}
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7 }}
        className="chart-container"
      >
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-semibold font-display">系统资源使用趋势</h2>
            <p className="text-sm text-muted-foreground mt-1">
              最近60秒资源使用情况
            </p>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Activity className="w-4 h-4 text-primary animate-pulse" />
            <span>实时更新中</span>
          </div>
        </div>
        <div className="h-80">
          <ReactECharts
            option={trendChartOption}
            style={{ height: '100%', width: '100%' }}
            opts={{ renderer: 'canvas' }}
          />
        </div>
      </motion.div>
    </div>
  );
};

export default SystemMonitor;
