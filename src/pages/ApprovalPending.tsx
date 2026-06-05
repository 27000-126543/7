import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Clock,
  CheckCircle,
  Filter,
  Search,
  Calendar,
  Users,
  Atom,
  ChevronDown,
  CheckCircle2,
  XCircle,
  FileText,
  AlertTriangle
} from 'lucide-react';
import { CalculationTask, UserRole, ApprovalStatus } from '../types';
import { useAppStore } from '../store';
import { ApprovalCard, ApprovalModal, GroupSuspendWarning } from '../components/approval';
import { StatCard } from '../components/common/StatCard';
import { cn } from '../lib/utils';

type TabType = 'leader' | 'director';
type ViewMode = 'card' | 'list';

const formatDate = (date: Date): string => {
  return new Date(date).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
};

export default function ApprovalPending() {
  const [activeTab, setActiveTab] = useState<TabType>('leader');
  const [selectedTasks, setSelectedTasks] = useState<Set<string>>(new Set());
  const [viewMode, setViewMode] = useState<ViewMode>('card');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedTask, setSelectedTask] = useState<CalculationTask | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [batchComments, setBatchComments] = useState('');
  const [showBatchConfirm, setShowBatchConfirm] = useState(false);
  const [batchAction, setBatchAction] = useState<'approve' | 'reject'>('approve');

  const {
    currentUser,
    groups,
    tasks,
    getPendingApprovals,
    approveTask,
    rejectTask
  } = useAppStore();

  const leaderTasks = useMemo(() =>
    getPendingApprovals(UserRole.LEADER, currentUser.id),
    [getPendingApprovals, currentUser.id]
  );

  const directorTasks = useMemo(() =>
    getPendingApprovals(UserRole.DIRECTOR, currentUser.id),
    [getPendingApprovals, currentUser.id]
  );

  const currentTasks = activeTab === 'leader' ? leaderTasks : directorTasks;

  const filteredTasks = useMemo(() => {
    let filtered = [...currentTasks];

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(t =>
        t.name.toLowerCase().includes(query) ||
        t.structure.formula.toLowerCase().includes(query) ||
        t.structure.spaceGroup.toLowerCase().includes(query)
      );
    }

    if (selectedGroup !== 'all') {
      filtered = filtered.filter(t => t.researchGroupId === selectedGroup);
    }

    if (dateFrom) {
      const from = new Date(dateFrom);
      filtered = filtered.filter(t => t.createdAt >= from);
    }

    if (dateTo) {
      const to = new Date(dateTo);
      to.setHours(23, 59, 59);
      filtered = filtered.filter(t => t.createdAt <= to);
    }

    return filtered;
  }, [currentTasks, searchQuery, selectedGroup, dateFrom, dateTo]);

  const todayApproved = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return tasks.filter(t => {
      const approval = t.approval;
      if (activeTab === 'leader') {
        return approval.leaderApprovedAt && new Date(approval.leaderApprovedAt) >= today;
      } else {
        return approval.directorApprovedAt && new Date(approval.directorApprovedAt) >= today;
      }
    }).length;
  }, [tasks, activeTab]);

  const suspendedGroups = useMemo(() =>
    groups.filter(g => g.isSuspended),
    [groups]
  );

  const stats = [
    {
      title: '待审批数量',
      value: currentTasks.length,
      unit: '个',
      icon: <Clock className="w-6 h-6" />,
      color: '#F59E0B',
      delay: 0
    },
    {
      title: '今日已审批',
      value: todayApproved,
      unit: '个',
      icon: <CheckCircle className="w-6 h-6" />,
      color: '#10B981',
      delay: 0.1
    },
    {
      title: '涉及课题组',
      value: new Set(currentTasks.map(t => t.researchGroupId)).size,
      unit: '个',
      icon: <Users className="w-6 h-6" />,
      color: '#3B82F6',
      delay: 0.2
    },
    {
      title: '含虚频任务',
      value: currentTasks.filter(t => t.hasUnresolvedImaginaryFreq || t.amplitudeAdjustmentCount > 0).length,
      unit: '个',
      icon: <AlertTriangle className="w-6 h-6" />,
      color: '#8B5CF6',
      delay: 0.3
    }
  ];

  const toggleTaskSelection = (taskId: string, selected: boolean) => {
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

  const selectAll = () => {
    if (selectedTasks.size === filteredTasks.length) {
      setSelectedTasks(new Set());
    } else {
      setSelectedTasks(new Set(filteredTasks.map(t => t.id)));
    }
  };

  const handleBatchAction = async () => {
    if (selectedTasks.size === 0) return;

    const action = batchAction === 'approve' ? approveTask : rejectTask;
    const tasksArray = Array.from(selectedTasks);

    for (const taskId of tasksArray) {
      await new Promise(resolve => setTimeout(resolve, 200));
      action(taskId, activeTab, currentUser.id, batchComments);
    }

    setSelectedTasks(new Set());
    setBatchComments('');
    setShowBatchConfirm(false);
  };

  const handleViewDetail = (task: CalculationTask) => {
    setSelectedTask(task);
    setModalOpen(true);
  };

  const tabs = [
    { id: 'leader' as const, label: '待组长审批', count: leaderTasks.length },
    { id: 'director' as const, label: '待主任审批', count: directorTasks.length }
  ];

  const hasFilters = searchQuery || selectedGroup !== 'all' || dateFrom || dateTo;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gradient font-display mb-2">
            待我审批
          </h1>
          <p className="text-muted-foreground">
            审核计算任务结果，确保数据质量和计算可靠性
          </p>
        </div>
      </div>

      {suspendedGroups.length > 0 && (
        <div className="space-y-3">
          {suspendedGroups.map(group => (
            <GroupSuspendWarning key={group.id} group={group} />
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => (
          <StatCard key={index} {...stat} />
        ))}
      </div>

      <div className="chart-container">
        <div className="flex items-center gap-1 p-1 bg-muted/30 rounded-xl">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-medium transition-all',
                activeTab === tab.id
                  ? 'bg-card text-primary shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {tab.label}
              <span className={cn(
                'px-2 py-0.5 rounded-full text-xs font-medium',
                activeTab === tab.id
                  ? 'bg-primary/15 text-primary'
                  : 'bg-muted text-muted-foreground'
              )}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索任务名称、化学式..."
              className="pl-10 pr-4 py-2 bg-card border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all w-64"
            />
          </div>

          <button
            onClick={() => setShowFilters(!showFilters)}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all border',
              hasFilters
                ? 'bg-primary/10 border-primary/30 text-primary'
                : 'bg-card border-border text-muted-foreground hover:text-foreground'
            )}
          >
            <Filter className="w-4 h-4" />
            筛选
            {hasFilters && (
              <span className="w-2 h-2 rounded-full bg-primary" />
            )}
          </button>

          {selectedTasks.size > 0 && (
            <button
              onClick={() => setShowBatchConfirm(true)}
              className="flex items-center gap-2 px-4 py-2 bg-primary hover:bg-primary/90 text-white rounded-lg text-sm font-medium transition-all"
            >
              <CheckCircle2 className="w-4 h-4" />
              批量审批 ({selectedTasks.size})
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={selectAll}
            className={cn(
              'flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all border',
              selectedTasks.size === filteredTasks.length && filteredTasks.length > 0
                ? 'bg-primary/10 border-primary/30 text-primary'
                : 'bg-card border-border text-muted-foreground hover:text-foreground'
            )}
          >
            <div className={cn(
              'w-4 h-4 rounded border-2 flex items-center justify-center',
              selectedTasks.size === filteredTasks.length && filteredTasks.length > 0
                ? 'bg-primary border-primary'
                : 'border-muted-foreground/50'
            )}>
              {selectedTasks.size === filteredTasks.length && filteredTasks.length > 0 && (
                <svg className="w-2.5 h-2.5 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              )}
            </div>
            全选
          </button>
        </div>
      </div>

      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="chart-container">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-muted-foreground mb-2">
                    <Users className="w-4 h-4 inline mr-1.5" />
                    课题组
                  </label>
                  <select
                    value={selectedGroup}
                    onChange={(e) => setSelectedGroup(e.target.value)}
                    className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                  >
                    <option value="all">全部课题组</option>
                    {groups.filter(g => g.id !== 'admin').map(group => (
                      <option key={group.id} value={group.id}>
                        {group.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-muted-foreground mb-2">
                    <Calendar className="w-4 h-4 inline mr-1.5" />
                    开始日期
                  </label>
                  <input
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-muted-foreground mb-2">
                    <Calendar className="w-4 h-4 inline mr-1.5" />
                    结束日期
                  </label>
                  <input
                    type="date"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                    className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                  />
                </div>
              </div>
              {hasFilters && (
                <div className="mt-4 flex justify-end">
                  <button
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedGroup('all');
                      setDateFrom('');
                      setDateTo('');
                    }}
                    className="text-sm text-primary hover:text-primary/80 transition-colors"
                  >
                    清除筛选条件
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {filteredTasks.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="chart-container text-center py-16"
        >
          <div className="w-20 h-20 rounded-full bg-muted/30 flex items-center justify-center mx-auto mb-4">
            <FileText className="w-10 h-10 text-muted-foreground/50" />
          </div>
          <h3 className="text-xl font-semibold mb-2">暂无待审批任务</h3>
          <p className="text-muted-foreground mb-6">
            {hasFilters
              ? '没有找到符合筛选条件的任务，请尝试调整筛选条件'
              : '当前没有需要您审批的计算任务'}
          </p>
          {hasFilters && (
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedGroup('all');
                setDateFrom('');
                setDateTo('');
              }}
              className="px-6 py-2 bg-primary hover:bg-primary/90 text-white rounded-lg font-medium text-sm transition-all"
            >
              清除筛选
            </button>
          )}
        </motion.div>
      ) : (
        <motion.div
          layout
          className="grid grid-cols-1 lg:grid-cols-2 gap-6"
        >
          <AnimatePresence>
            {filteredTasks.map((task) => (
              <ApprovalCard
                key={task.id}
                task={task}
                role={activeTab}
                onViewDetail={handleViewDetail}
                selected={selectedTasks.has(task.id)}
                onSelect={toggleTaskSelection}
                showCheckbox={selectedTasks.size > 0 || true}
              />
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      <ApprovalModal
        task={selectedTask}
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        role={activeTab}
      />

      <AnimatePresence>
        {showBatchConfirm && (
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
              onClick={() => setShowBatchConfirm(false)}
              className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-lg bg-card border border-border rounded-2xl p-6 shadow-2xl"
            >
              <h3 className="text-xl font-bold font-display mb-2">
                批量{batchAction === 'approve' ? '通过' : '驳回'}
              </h3>
              <p className="text-muted-foreground text-sm mb-6">
                您确定要{batchAction === 'approve' ? '通过' : '驳回'}选中的 {selectedTasks.size} 个任务吗？
              </p>

              <div className="space-y-4 mb-6">
                <div className="flex gap-3">
                  <button
                    onClick={() => setBatchAction('approve')}
                    className={cn(
                      'flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-medium text-sm transition-all border-2',
                      batchAction === 'approve'
                        ? 'bg-success/10 border-success/30 text-success'
                        : 'bg-transparent border-border text-muted-foreground hover:border-success/30 hover:text-success'
                    )}
                  >
                    <CheckCircle2 className="w-5 h-5" />
                    通过
                  </button>
                  <button
                    onClick={() => setBatchAction('reject')}
                    className={cn(
                      'flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-medium text-sm transition-all border-2',
                      batchAction === 'reject'
                        ? 'bg-danger/10 border-danger/30 text-danger'
                        : 'bg-transparent border-border text-muted-foreground hover:border-danger/30 hover:text-danger'
                    )}
                  >
                    <XCircle className="w-5 h-5" />
                    驳回
                  </button>
                </div>

                <div>
                  <label className="block text-sm font-medium text-muted-foreground mb-2">
                    审批意见 {batchAction === 'reject' && <span className="text-danger">*</span>}
                  </label>
                  <textarea
                    value={batchComments}
                    onChange={(e) => setBatchComments(e.target.value)}
                    placeholder={`请输入批量${batchAction === 'approve' ? '通过' : '驳回'}的意见...`}
                    className="w-full px-4 py-3 bg-background border border-border rounded-lg text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                    rows={3}
                  />
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={() => setShowBatchConfirm(false)}
                  className="flex-1 px-4 py-2.5 bg-muted hover:bg-muted/70 border border-border rounded-lg font-medium text-sm transition-all"
                >
                  取消
                </button>
                <button
                  onClick={handleBatchAction}
                  disabled={batchAction === 'reject' && !batchComments.trim()}
                  className={cn(
                    'flex-1 px-4 py-2.5 text-white rounded-lg font-medium text-sm transition-all disabled:cursor-not-allowed flex items-center justify-center gap-2',
                    batchAction === 'approve'
                      ? 'bg-success hover:bg-success/90 disabled:bg-success/50'
                      : 'bg-danger hover:bg-danger/90 disabled:bg-danger/50'
                  )}
                >
                  确认{batchAction === 'approve' ? '通过' : '驳回'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
