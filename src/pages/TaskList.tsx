import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Filter,
  Download,
  Trash2,
  ChevronLeft,
  ChevronRight,
  List,
  Grid,
  Calendar,
  CheckSquare,
  Square,
  RefreshCw
} from 'lucide-react';
import { TaskCard } from '../components/task/TaskCard';
import { useAppStore } from '../store';
import { TaskStatus, TASK_STATUS_LABELS } from '../types';
import { cn } from '../lib/utils';

const ITEMS_PER_PAGE = 8;

type ViewMode = 'grid' | 'list';

export default function TaskList() {
  const { tasks, groups, searchTasks, deleteTask } = useAppStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'all'>('all');
  const [groupFilter, setGroupFilter] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [currentPage, setCurrentPage] = useState(1);
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [selectedTasks, setSelectedTasks] = useState<Set<string>>(new Set());
  const [showBulkActions, setShowBulkActions] = useState(false);

  const filteredTasks = useMemo(() => {
    return searchTasks({
      materialName: searchQuery || undefined,
      dateFrom: dateFrom ? new Date(dateFrom) : undefined,
      dateTo: dateTo ? new Date(dateTo) : undefined,
      status: statusFilter === 'all' ? undefined : statusFilter,
      groupId: groupFilter === 'all' ? undefined : groupFilter
    });
  }, [searchQuery, statusFilter, groupFilter, dateFrom, dateTo, searchTasks]);

  const sortedTasks = useMemo(() => {
    return [...filteredTasks].sort((a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [filteredTasks]);

  const totalPages = Math.ceil(sortedTasks.length / ITEMS_PER_PAGE);
  const paginatedTasks = sortedTasks.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter, groupFilter, dateFrom, dateTo]);

  useEffect(() => {
    setShowBulkActions(selectedTasks.size > 0);
  }, [selectedTasks]);

  const handleTaskClick = (taskId: string) => {
    console.log('Navigate to task detail:', taskId);
  };

  const handleTaskDelete = (taskId: string) => {
    deleteTask(taskId);
    setSelectedTasks(prev => {
      const next = new Set(prev);
      next.delete(taskId);
      return next;
    });
  };

  const handleTaskSelect = (taskId: string, selected: boolean) => {
    setSelectedTasks(prev => {
      const next = new Set(prev);
      if (selected) {
        next.add(taskId);
      } else {
        next.delete(taskId);
      }
      return next;
    });
  };

  const handleSelectAll = () => {
    if (selectedTasks.size === paginatedTasks.length) {
      setSelectedTasks(new Set());
    } else {
      setSelectedTasks(new Set(paginatedTasks.map(t => t.id)));
    }
  };

  const handleBulkDelete = () => {
    if (confirm(`确定删除选中的 ${selectedTasks.size} 个任务？`)) {
      selectedTasks.forEach(taskId => deleteTask(taskId));
      setSelectedTasks(new Set());
    }
  };

  const handleBulkExport = () => {
    const taskIds = Array.from(selectedTasks);
    const csvContent = useAppStore.getState().exportThermodynamicData(taskIds);
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `thermodynamic-data-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setGroupFilter('all');
    setDateFrom('');
    setDateTo('');
  };

  const statusOptions = [
    { value: 'all', label: '全部状态' },
    ...Object.entries(TASK_STATUS_LABELS).map(([value, label]) => ({ value, label }))
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gradient font-display mb-2">
            任务列表
          </h1>
          <p className="text-muted-foreground">
            共 {sortedTasks.length} 个计算任务
          </p>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="chart-container p-4"
      >
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex-1 min-w-64">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <input
                type="text"
                placeholder="搜索材料名称、化学式..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="input-field pl-10"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as TaskStatus | 'all')}
              className="input-field min-w-32"
            >
              {statusOptions.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            <select
              value={groupFilter}
              onChange={(e) => setGroupFilter(e.target.value)}
              className="input-field min-w-40"
            >
              <option value="all">全部课题组</option>
              {groups.map(group => (
                <option key={group.id} value={group.id}>
                  {group.name}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-muted-foreground" />
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="input-field min-w-32"
              />
              <span className="text-muted-foreground">至</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="input-field min-w-32"
              />
            </div>

            <button
              onClick={handleResetFilters}
              className="btn-ghost flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              重置
            </button>

            <div className="flex items-center gap-1 bg-muted rounded-lg p-1">
              <button
                onClick={() => setViewMode('grid')}
                className={cn(
                  'p-2 rounded-md transition-colors',
                  viewMode === 'grid'
                    ? 'bg-primary text-white'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <Grid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={cn(
                  'p-2 rounded-md transition-colors',
                  viewMode === 'list'
                    ? 'bg-primary text-white'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </motion.div>

      <AnimatePresence>
        {showBulkActions && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="chart-container p-4 overflow-hidden"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button
                  onClick={handleSelectAll}
                  className="flex items-center gap-2 text-foreground"
                >
                  {selectedTasks.size === paginatedTasks.length && paginatedTasks.length > 0 ? (
                    <CheckSquare className="w-5 h-5 text-primary" />
                  ) : (
                    <Square className="w-5 h-5 text-muted-foreground" />
                  )}
                  <span className="text-sm">
                    已选择 <span className="text-primary font-medium">{selectedTasks.size}</span> 项
                  </span>
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleBulkExport}
                  className="btn-secondary flex items-center gap-2 text-sm py-2"
                >
                  <Download className="w-4 h-4" />
                  导出数据
                </button>
                <button
                  onClick={handleBulkDelete}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-danger/10 text-danger hover:bg-danger/20 transition-colors text-sm"
                >
                  <Trash2 className="w-4 h-4" />
                  删除选中
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {sortedTasks.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="chart-container p-12 text-center"
        >
          <Filter className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-30" />
          <h3 className="text-xl font-semibold mb-2">没有找到任务</h3>
          <p className="text-muted-foreground mb-4">
            尝试调整筛选条件或重置筛选器
          </p>
          <button onClick={handleResetFilters} className="btn-primary">
            重置筛选条件
          </button>
        </motion.div>
      ) : (
        <>
          <motion.div
            layout
            className={cn(
              'gap-6',
              viewMode === 'grid'
                ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
                : 'grid grid-cols-1'
            )}
          >
            <AnimatePresence>
              {paginatedTasks.map((task, index) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onClick={() => handleTaskClick(task.id)}
                  onDelete={handleTaskDelete}
                  selected={selectedTasks.has(task.id)}
                  onSelect={handleTaskSelect}
                  showCheckbox={showBulkActions || true}
                />
              ))}
            </AnimatePresence>
          </motion.div>

          {totalPages > 1 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center justify-center gap-2 mt-8"
            >
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="p-2 rounded-lg bg-muted hover:bg-muted/70 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => {
                const isActive = page === currentPage;
                const isNear = Math.abs(page - currentPage) <= 2;
                const isFirst = page === 1;
                const isLast = page === totalPages;

                if (!isNear && !isFirst && !isLast) {
                  if (Math.abs(page - currentPage) === 3) {
                    return <span key={page} className="px-2 text-muted-foreground">...</span>;
                  }
                  return null;
                }

                return (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={cn(
                      'w-10 h-10 rounded-lg font-medium transition-all',
                      isActive
                        ? 'bg-primary text-white shadow-glow'
                        : 'bg-muted hover:bg-muted/70 text-foreground'
                    )}
                  >
                    {page}
                  </button>
                );
              })}

              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="p-2 rounded-lg bg-muted hover:bg-muted/70 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>

              <span className="ml-4 text-sm text-muted-foreground">
                第 {(currentPage - 1) * ITEMS_PER_PAGE + 1} - {Math.min(currentPage * ITEMS_PER_PAGE, sortedTasks.length)} 项，
                共 {sortedTasks.length} 项
              </span>
            </motion.div>
          )}
        </>
      )}
    </div>
  );
}
