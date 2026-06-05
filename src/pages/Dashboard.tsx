import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  LayoutDashboard, RefreshCw, Download, Calendar, TrendingUp, 
  CheckCircle2, Clock, AlertTriangle, Zap, ChevronDown,
  ArrowUpDown, Eye
} from 'lucide-react';
import dayjs from 'dayjs';
import { useAppStore } from '@/store';
import { useNavigate } from 'react-router-dom';
import { StatCard } from '@/components/common/StatCard';
import { RadarChart, PieChart } from '@/components/charts';
import { cn } from '@/lib/utils';
import { TaskStatus, TASK_STATUS_LABELS, GroupPerformance } from '@/types';

type TimeRange = 'today' | 'week' | 'month' | 'year';

interface DateRange {
  start: Date;
  end: Date;
}

const timeRangeOptions: { value: TimeRange; label: string }[] = [
  { value: 'today', label: '今日' },
  { value: 'week', label: '本周' },
  { value: 'month', label: '本月' },
  { value: 'year', label: '全年' }
];

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const { 
    dashboardStats, 
    groupPerformances, 
    getTasksByStatus
  } = useAppStore();

  const [timeRange, setTimeRange] = useState<TimeRange>('today');
  const [dateRange, setDateRange] = useState<DateRange>({
    start: dayjs().startOf('day').toDate(),
    end: dayjs().endOf('day').toDate()
  });
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [sortField, setSortField] = useState<keyof GroupPerformance>('totalTasks');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const handleRowClick = useCallback((groupId: string) => {
    setSelectedGroup(groupId === selectedGroup ? null : groupId);
  }, [selectedGroup]);

  useEffect(() => {
    const interval = setInterval(() => {
      setIsRefreshing(true);
      setTimeout(() => {
        setLastRefresh(new Date());
        setIsRefreshing(false);
      }, 1000);
    }, 5 * 60 * 1000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const now = dayjs();
    let start: Date, end: Date;

    switch (timeRange) {
      case 'today':
        start = now.startOf('day').toDate();
        end = now.endOf('day').toDate();
        break;
      case 'week':
        start = now.startOf('week').toDate();
        end = now.endOf('week').toDate();
        break;
      case 'month':
        start = now.startOf('month').toDate();
        end = now.endOf('month').toDate();
        break;
      case 'year':
        start = now.startOf('year').toDate();
        end = now.endOf('year').toDate();
        break;
    }

    setDateRange({ start, end });
  }, [timeRange]);

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    setTimeout(() => {
      setLastRefresh(new Date());
      setIsRefreshing(false);
    }, 1000);
  }, []);

  const handleExportDailyReport = useCallback(() => {
    const reportData = {
      date: dayjs().format('YYYY-MM-DD'),
      stats: dashboardStats,
      groupPerformances,
      exportedAt: new Date().toISOString()
    };

    const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `daily-report-${dayjs().format('YYYY-MM-DD')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [dashboardStats, groupPerformances]);

  const handleStatusClick = useCallback((status: TaskStatus) => {
    navigate(`/tasks?status=${status}`);
  }, [navigate]);



  const pieChartData = useMemo(() => {
    const statuses = Object.values(TaskStatus);
    return statuses.map(status => ({
      name: TASK_STATUS_LABELS[status],
      value: getTasksByStatus(status).length,
      status
    })).filter(d => d.value > 0);
  }, [getTasksByStatus]);

  const sortedGroups = useMemo(() => {
    return [...groupPerformances].sort((a, b) => {
      const aVal = a[sortField];
      const bVal = b[sortField];
      if (sortOrder === 'asc') {
        return aVal > bVal ? 1 : -1;
      }
      return aVal < bVal ? 1 : -1;
    });
  }, [groupPerformances, sortField, sortOrder]);

  const handleSort = useCallback((field: keyof GroupPerformance) => {
    if (sortField === field) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  }, [sortField]);

  const SortIcon = ({ field }: { field: keyof GroupPerformance }) => (
    <ArrowUpDown 
      className={cn(
        "w-3.5 h-3.5 ml-1 inline transition-colors",
        sortField === field ? "text-primary" : "text-muted-foreground opacity-50"
      )} 
    />
  );

  const statCards = useMemo(() => [
    {
      title: '总任务数',
      value: dashboardStats.totalTasks,
      unit: '个',
      icon: <LayoutDashboard className="w-5 h-5" />,
      trend: 12.5,
      color: '#3B82F6',
      delay: 0
    },
    {
      title: '完成率',
      value: dashboardStats.completionRate,
      unit: '',
      icon: <CheckCircle2 className="w-5 h-5" />,
      trend: 5.2,
      color: '#10B981',
      delay: 0.1,
      isPercentage: true
    },
    {
      title: '平均虚频率',
      value: dashboardStats.avgImaginaryFrequency,
      unit: '',
      icon: <AlertTriangle className="w-5 h-5" />,
      trend: -3.1,
      color: '#F59E0B',
      delay: 0.2,
      isPercentage: true
    },
    {
      title: '平均计算耗时',
      value: dashboardStats.avgCalculationTime,
      unit: '分钟',
      icon: <Clock className="w-5 h-5" />,
      trend: -8.6,
      color: '#8B5CF6',
      delay: 0.3
    }
  ], [dashboardStats]);

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div>
          <h1 className="text-2xl font-bold font-display text-gradient">
            性能统计看板
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            最后更新: {lastRefresh.toLocaleTimeString('zh-CN')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <button
              onClick={() => setShowDatePicker(!showDatePicker)}
              className="flex items-center gap-2 px-4 py-2 bg-card border border-border rounded-lg
                         text-sm hover:bg-white/5 transition-all duration-200"
            >
              <Calendar className="w-4 h-4 text-muted-foreground" />
              <span>
                {dayjs(dateRange.start).format('YYYY/MM/DD')} - {dayjs(dateRange.end).format('YYYY/MM/DD')}
              </span>
              <ChevronDown className={cn(
                "w-4 h-4 text-muted-foreground transition-transform",
                showDatePicker && "rotate-180"
              )} />
            </button>

            <AnimatePresence>
              {showDatePicker && (
                <motion.div
                  initial={{ opacity: 0, y: -10, height: 0 }}
                  animate={{ opacity: 1, y: 0, height: 'auto' }}
                  exit={{ opacity: 0, y: -10, height: 0 }}
                  className="absolute top-full left-0 mt-2 z-20 bg-card border border-border rounded-xl p-2 shadow-xl"
                >
                  {timeRangeOptions.map((option) => (
                    <button
                      key={option.value}
                      onClick={() => {
                        setTimeRange(option.value);
                        setShowDatePicker(false);
                      }}
                      className={cn(
                        "w-full px-4 py-2 rounded-lg text-left text-sm transition-all",
                        timeRange === option.value
                          ? "bg-primary/20 text-primary font-medium"
                          : "text-muted-foreground hover:text-foreground hover:bg-white/5"
                      )}
                    >
                      {option.label}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="flex items-center gap-2 px-4 py-2 bg-card border border-border rounded-lg
                       text-sm hover:bg-white/5 transition-all duration-200
                       disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RefreshCw className={cn(
              "w-4 h-4",
              isRefreshing && "animate-spin"
            )} />
            刷新
          </button>

          <button
            onClick={handleExportDailyReport}
            className="flex items-center gap-2 px-4 py-2 bg-primary hover:bg-primary/90 text-white
                       rounded-lg text-sm font-medium transition-all duration-200
                       hover:shadow-glow active:scale-95"
          >
            <Download className="w-4 h-4" />
            日度报告
          </button>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card, idx) => (
          <StatCard
            key={idx}
            {...card}
          />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RadarChart
          data={groupPerformances}
        />
        <PieChart
          data={pieChartData}
          onStatusClick={handleStatusClick}
        />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="chart-container"
      >
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold font-display text-foreground">
              课题组性能排行
            </h3>
            <p className="text-sm text-muted-foreground mt-1">
              按各项指标对课题组进行综合排名
            </p>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Zap className="w-4 h-4 text-warning" />
            <span>实时更新</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                  排名
                </th>
                <th 
                  className="text-left py-3 px-4 text-sm font-medium text-muted-foreground cursor-pointer hover:text-foreground transition-colors"
                  onClick={() => handleSort('groupName')}
                >
                  课题组
                  <SortIcon field="groupName" />
                </th>
                <th 
                  className="text-center py-3 px-4 text-sm font-medium text-muted-foreground cursor-pointer hover:text-foreground transition-colors"
                  onClick={() => handleSort('totalTasks')}
                >
                  任务量
                  <SortIcon field="totalTasks" />
                </th>
                <th 
                  className="text-center py-3 px-4 text-sm font-medium text-muted-foreground cursor-pointer hover:text-foreground transition-colors"
                  onClick={() => handleSort('completionRate')}
                >
                  完成率
                  <SortIcon field="completionRate" />
                </th>
                <th 
                  className="text-center py-3 px-4 text-sm font-medium text-muted-foreground cursor-pointer hover:text-foreground transition-colors"
                  onClick={() => handleSort('successRate')}
                >
                  成功率
                  <SortIcon field="successRate" />
                </th>
                <th 
                  className="text-center py-3 px-4 text-sm font-medium text-muted-foreground cursor-pointer hover:text-foreground transition-colors"
                  onClick={() => handleSort('avgImaginaryRate')}
                >
                  虚频率
                  <SortIcon field="avgImaginaryRate" />
                </th>
                <th 
                  className="text-center py-3 px-4 text-sm font-medium text-muted-foreground cursor-pointer hover:text-foreground transition-colors"
                  onClick={() => handleSort('avgDuration')}
                >
                  平均耗时
                  <SortIcon field="avgDuration" />
                </th>
                <th className="text-center py-3 px-4 text-sm font-medium text-muted-foreground">
                  操作
                </th>
              </tr>
            </thead>
            <tbody>
              {sortedGroups.map((group, idx) => (
                <motion.tr
                  key={group.groupId}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.5 + idx * 0.1 }}
                  className={cn(
                    "border-b border-border/50 transition-colors cursor-pointer",
                    selectedGroup === group.groupId ? "bg-primary/10" : "hover:bg-white/5"
                  )}
                  onClick={() => handleRowClick(group.groupId)}
                >
                  <td className="py-4 px-4">
                    <span className={cn(
                      "inline-flex items-center justify-center w-7 h-7 rounded-full text-sm font-bold font-mono",
                      idx === 0 ? "bg-yellow-500/20 text-yellow-400" :
                      idx === 1 ? "bg-gray-400/20 text-gray-300" :
                      idx === 2 ? "bg-orange-600/20 text-orange-400" :
                      "bg-muted/50 text-muted-foreground"
                    )}>
                      {idx + 1}
                    </span>
                  </td>
                  <td className="py-4 px-4">
                    <div className="font-medium">{group.groupName}</div>
                  </td>
                  <td className="py-4 px-4 text-center font-mono">
                    {group.totalTasks}
                  </td>
                  <td className="py-4 px-4 text-center">
                    <span className={cn(
                      "font-medium",
                      group.completionRate >= 80 ? "text-success" :
                      group.completionRate >= 60 ? "text-warning" : "text-danger"
                    )}>
                      {group.completionRate.toFixed(1)}%
                    </span>
                  </td>
                  <td className="py-4 px-4 text-center">
                    <span className={cn(
                      "font-medium",
                      group.successRate >= 90 ? "text-success" :
                      group.successRate >= 70 ? "text-warning" : "text-danger"
                    )}>
                      {group.successRate.toFixed(1)}%
                    </span>
                  </td>
                  <td className="py-4 px-4 text-center">
                    <span className={cn(
                      "font-medium",
                      group.avgImaginaryRate <= 15 ? "text-success" :
                      group.avgImaginaryRate <= 25 ? "text-warning" : "text-danger"
                    )}>
                      {group.avgImaginaryRate.toFixed(1)}%
                    </span>
                  </td>
                  <td className="py-4 px-4 text-center font-mono">
                    <span className={cn(
                      group.avgDuration <= 120 ? "text-success" :
                      group.avgDuration <= 150 ? "text-warning" : "text-danger"
                    )}>
                      {group.avgDuration.toFixed(1)} min
                    </span>
                  </td>
                  <td className="py-4 px-4 text-center">
                    <button
                      onClick={() => navigate(`/tasks?group=${group.groupId}`)}
                      className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/5 transition-all"
                      title="查看详情"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>

        <AnimatePresence>
          {selectedGroup && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-4 pt-4 border-t border-border"
            >
              <div className="p-4 bg-primary/5 rounded-lg">
                <div className="flex items-center gap-3 mb-3">
                  <TrendingUp className="w-5 h-5 text-primary" />
                  <h4 className="font-semibold">
                    {groupPerformances.find(g => g.groupId === selectedGroup)?.groupName} 详细分析
                  </h4>
                </div>
                <p className="text-sm text-muted-foreground">
                  该课题组在本次统计周期内表现
                  {(() => {
                    const group = groupPerformances.find(g => g.groupId === selectedGroup);
                    if (!group) return '';
                    if (group.completionRate >= 80 && group.avgImaginaryRate <= 15) {
                      return '优秀，任务完成率高且虚频率控制良好。';
                    } else if (group.avgImaginaryRate > 25) {
                      return '有待提升，建议关注虚频问题，优化计算参数。';
                    } else {
                      return '良好，继续保持并进一步提升效率。';
                    }
                  })()}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};

export default Dashboard;
