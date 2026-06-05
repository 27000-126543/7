import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Clock,
  CheckCircle,
  XCircle,
  Filter,
  Search,
  Calendar,
  Users,
  Download,
  List,
  GitBranch,
  Eye,
  FileText,
  User as UserIcon,
  ChevronRight
} from 'lucide-react';
import { saveAs } from 'file-saver';
import { Parser } from '@json2csv/plainjs';
import { CalculationTask, ApprovalStatus, UserRole, User } from '../types';
import { useAppStore } from '../store';
import { ApprovalStatusBadge, ImaginaryBadge } from '../components/common/StatusBadge';
import { ApprovalModal } from '../components/approval';
import { StatCard } from '../components/common/StatCard';
import { cn } from '../lib/utils';

type ViewMode = 'list' | 'timeline';

interface ApprovalRecord {
  id: string;
  taskId: string;
  taskName: string;
  formula: string;
  spaceGroup: string;
  groupName: string;
  submitter: string;
  approver: string;
  approverRole: 'leader' | 'director';
  status: 'approved' | 'rejected';
  comments?: string;
  approvedAt: Date;
  hasImaginary: boolean;
  adjustmentCount: number;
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

const formatDateShort = (date: Date): string => {
  return new Date(date).toLocaleDateString('zh-CN', {
    month: '2-digit',
    day: '2-digit'
  });
};

const getApprovalRecords = (tasks: CalculationTask[], users: User[]): ApprovalRecord[] => {
  const records: ApprovalRecord[] = [];

  tasks.forEach(task => {
    const approval = task.approval;

    if (approval.leaderId && approval.leaderApprovedAt) {
      const approver = users.find(u => u.id === approval.leaderId);
      records.push({
        id: `${task.id}-leader`,
        taskId: task.id,
        taskName: task.name,
        formula: task.structure.formula,
        spaceGroup: task.structure.spaceGroup,
        groupName: task.researchGroup.name,
        submitter: task.user.name,
        approver: approver?.name || '未知',
        approverRole: 'leader',
        status: approval.status !== ApprovalStatus.PENDING_LEADER ? 'approved' : 'rejected',
        comments: approval.leaderComments,
        approvedAt: approval.leaderApprovedAt,
        hasImaginary: task.hasUnresolvedImaginaryFreq || task.amplitudeAdjustmentCount > 0,
        adjustmentCount: task.amplitudeAdjustmentCount
      });
    }

    if (approval.directorId && approval.directorApprovedAt) {
      const approver = users.find(u => u.id === approval.directorId);
      records.push({
        id: `${task.id}-director`,
        taskId: task.id,
        taskName: task.name,
        formula: task.structure.formula,
        spaceGroup: task.structure.spaceGroup,
        groupName: task.researchGroup.name,
        submitter: task.user.name,
        approver: approver?.name || '未知',
        approverRole: 'director',
        status: approval.status === ApprovalStatus.APPROVED || approval.status === ApprovalStatus.ARCHIVED ? 'approved' : 'rejected',
        comments: approval.directorComments,
        approvedAt: approval.directorApprovedAt,
        hasImaginary: task.hasUnresolvedImaginaryFreq || task.amplitudeAdjustmentCount > 0,
        adjustmentCount: task.amplitudeAdjustmentCount
      });
    }
  });

  return records.sort((a, b) => b.approvedAt.getTime() - a.approvedAt.getTime());
};

export default function ApprovalHistory() {
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedApprover, setSelectedApprover] = useState<string>('all');
  const [selectedRole, setSelectedRole] = useState<'all' | 'leader' | 'director'>('all');
  const [selectedStatus, setSelectedStatus] = useState<'all' | 'approved' | 'rejected'>('all');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedTask, setSelectedTask] = useState<CalculationTask | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const { tasks, users, getTaskById } = useAppStore();

  const allRecords = useMemo(() => getApprovalRecords(tasks, users), [tasks, users]);

  const approvers = useMemo(() => {
    const uniqueApprovers = new Set(allRecords.map(r => r.approver));
    return Array.from(uniqueApprovers);
  }, [allRecords]);

  const filteredRecords = useMemo(() => {
    let filtered = [...allRecords];

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(r =>
        r.taskName.toLowerCase().includes(query) ||
        r.formula.toLowerCase().includes(query) ||
        r.approver.toLowerCase().includes(query) ||
        r.submitter.toLowerCase().includes(query)
      );
    }

    if (selectedApprover !== 'all') {
      filtered = filtered.filter(r => r.approver === selectedApprover);
    }

    if (selectedRole !== 'all') {
      filtered = filtered.filter(r => r.approverRole === selectedRole);
    }

    if (selectedStatus !== 'all') {
      filtered = filtered.filter(r => r.status === selectedStatus);
    }

    if (dateFrom) {
      const from = new Date(dateFrom);
      filtered = filtered.filter(r => r.approvedAt >= from);
    }

    if (dateTo) {
      const to = new Date(dateTo);
      to.setHours(23, 59, 59);
      filtered = filtered.filter(r => r.approvedAt <= to);
    }

    return filtered;
  }, [allRecords, searchQuery, selectedApprover, selectedRole, selectedStatus, dateFrom, dateTo]);

  const stats = useMemo(() => {
    const total = allRecords.length;
    const approved = allRecords.filter(r => r.status === 'approved').length;
    const rejected = allRecords.filter(r => r.status === 'rejected').length;
    const withImaginary = allRecords.filter(r => r.hasImaginary).length;

    return [
      {
        title: '总审批数',
        value: total,
        unit: '条',
        icon: <FileText className="w-6 h-6" />,
        color: '#3B82F6',
        delay: 0
      },
      {
        title: '已通过',
        value: approved,
        unit: '条',
        icon: <CheckCircle className="w-6 h-6" />,
        color: '#10B981',
        delay: 0.1
      },
      {
        title: '已驳回',
        value: rejected,
        unit: '条',
        icon: <XCircle className="w-6 h-6" />,
        color: '#EF4444',
        delay: 0.2
      },
      {
        title: '含虚频审批',
        value: withImaginary,
        unit: '条',
        icon: <Clock className="w-6 h-6" />,
        color: '#8B5CF6',
        delay: 0.3
      }
    ];
  }, [allRecords]);

  const handleExport = async () => {
    setIsExporting(true);
    await new Promise(resolve => setTimeout(resolve, 500));

    const exportData = filteredRecords.map(r => ({
      '任务名称': r.taskName,
      '化学式': r.formula,
      '空间群': r.spaceGroup,
      '课题组': r.groupName,
      '提交人': r.submitter,
      '审批人': r.approver,
      '审批角色': r.approverRole === 'leader' ? '课题组长' : '实验室主任',
      '审批结果': r.status === 'approved' ? '通过' : '驳回',
      '审批意见': r.comments || '',
      '审批时间': formatDate(r.approvedAt),
      '是否含虚频': r.hasImaginary ? '是' : '否',
      '振幅调整次数': r.adjustmentCount
    }));

    try {
      const parser = new Parser();
      const csv = parser.parse(exportData);
      const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
      saveAs(blob, `审批历史_${new Date().toLocaleDateString('zh-CN')}.csv`);
    } catch (error) {
      console.error('Export error:', error);
    }

    setIsExporting(false);
  };

  const handleViewDetail = (record: ApprovalRecord) => {
    const task = getTaskById(record.taskId);
    if (task) {
      setSelectedTask(task);
      setModalOpen(true);
    }
  };

  const hasFilters = searchQuery || selectedApprover !== 'all' || selectedRole !== 'all' || selectedStatus !== 'all' || dateFrom || dateTo;

  const groupedByDate = useMemo(() => {
    const groups: Record<string, ApprovalRecord[]> = {};
    filteredRecords.forEach(record => {
      const dateKey = formatDateShort(record.approvedAt);
      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }
      groups[dateKey].push(record);
    });
    return groups;
  }, [filteredRecords]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gradient font-display mb-2">
            审批历史
          </h1>
          <p className="text-muted-foreground">
            查看所有审批记录，支持筛选和导出
          </p>
        </div>
        <button
          onClick={handleExport}
          disabled={isExporting || filteredRecords.length === 0}
          className="flex items-center gap-2 px-4 py-2 bg-primary hover:bg-primary/90 disabled:bg-primary/50 text-white rounded-lg font-medium text-sm transition-all disabled:cursor-not-allowed"
        >
          {isExporting ? (
            <Clock className="w-4 h-4 animate-spin" />
          ) : (
            <Download className="w-4 h-4" />
          )}
          导出Excel
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => (
          <StatCard key={index} {...stat} />
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索任务、审批人、提交人..."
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
        </div>

        <div className="flex items-center gap-1 p-1 bg-muted/30 rounded-xl">
          <button
            onClick={() => setViewMode('list')}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all',
              viewMode === 'list'
                ? 'bg-card text-primary shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <List className="w-4 h-4" />
            列表视图
          </button>
          <button
            onClick={() => setViewMode('timeline')}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all',
              viewMode === 'timeline'
                ? 'bg-card text-primary shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <GitBranch className="w-4 h-4" />
            时间轴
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
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                <div>
                  <label className="block text-sm font-medium text-muted-foreground mb-2">
                    <UserIcon className="w-4 h-4 inline mr-1.5" />
                    审批人
                  </label>
                  <select
                    value={selectedApprover}
                    onChange={(e) => setSelectedApprover(e.target.value)}
                    className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                  >
                    <option value="all">全部审批人</option>
                    {approvers.map(name => (
                      <option key={name} value={name}>{name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-muted-foreground mb-2">
                    <Users className="w-4 h-4 inline mr-1.5" />
                    审批角色
                  </label>
                  <select
                    value={selectedRole}
                    onChange={(e) => setSelectedRole(e.target.value as typeof selectedRole)}
                    className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                  >
                    <option value="all">全部角色</option>
                    <option value="leader">课题组长</option>
                    <option value="director">实验室主任</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-muted-foreground mb-2">
                    <CheckCircle className="w-4 h-4 inline mr-1.5" />
                    审批结果
                  </label>
                  <select
                    value={selectedStatus}
                    onChange={(e) => setSelectedStatus(e.target.value as typeof selectedStatus)}
                    className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                  >
                    <option value="all">全部结果</option>
                    <option value="approved">通过</option>
                    <option value="rejected">驳回</option>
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
                      setSelectedApprover('all');
                      setSelectedRole('all');
                      setSelectedStatus('all');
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

      {filteredRecords.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="chart-container text-center py-16"
        >
          <div className="w-20 h-20 rounded-full bg-muted/30 flex items-center justify-center mx-auto mb-4">
            <FileText className="w-10 h-10 text-muted-foreground/50" />
          </div>
          <h3 className="text-xl font-semibold mb-2">暂无审批记录</h3>
          <p className="text-muted-foreground mb-6">
            {hasFilters
              ? '没有找到符合筛选条件的审批记录，请尝试调整筛选条件'
              : '当前还没有审批记录'}
          </p>
          {hasFilters && (
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedApprover('all');
                setSelectedRole('all');
                setSelectedStatus('all');
                setDateFrom('');
                setDateTo('');
              }}
              className="px-6 py-2 bg-primary hover:bg-primary/90 text-white rounded-lg font-medium text-sm transition-all"
            >
              清除筛选
            </button>
          )}
        </motion.div>
      ) : viewMode === 'list' ? (
        <div className="chart-container overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border bg-muted/20">
                  <th className="text-left py-4 px-4 text-xs font-medium text-muted-foreground">任务信息</th>
                  <th className="text-left py-4 px-4 text-xs font-medium text-muted-foreground">提交人</th>
                  <th className="text-left py-4 px-4 text-xs font-medium text-muted-foreground">审批人</th>
                  <th className="text-left py-4 px-4 text-xs font-medium text-muted-foreground">审批结果</th>
                  <th className="text-left py-4 px-4 text-xs font-medium text-muted-foreground">审批意见</th>
                  <th className="text-left py-4 px-4 text-xs font-medium text-muted-foreground">审批时间</th>
                  <th className="text-left py-4 px-4 text-xs font-medium text-muted-foreground">操作</th>
                </tr>
              </thead>
              <tbody>
                {filteredRecords.map((record, idx) => (
                  <motion.tr
                    key={record.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className="border-b border-border/50 hover:bg-muted/30 transition-colors"
                  >
                    <td className="py-4 px-4">
                      <div className="flex items-start gap-3">
                        <div>
                          <div className="font-medium text-foreground">{record.taskName}</div>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-xs font-mono text-primary">{record.formula}</span>
                            <span className="text-xs text-muted-foreground">·</span>
                            <span className="text-xs text-muted-foreground">{record.spaceGroup}</span>
                            <span className="text-xs text-muted-foreground">·</span>
                            <span className="text-xs text-muted-foreground">{record.groupName}</span>
                          </div>
                          {record.hasImaginary && (
                            <div className="mt-2">
                              <ImaginaryBadge
                                hasImaginary={record.hasImaginary}
                                count={record.adjustmentCount}
                                size="sm"
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="text-sm">{record.submitter}</div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="text-sm">{record.approver}</div>
                      <div className="text-xs text-muted-foreground mt-1">
                        {record.approverRole === 'leader' ? '课题组长' : '实验室主任'}
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <span className={cn(
                        'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium',
                        record.status === 'approved'
                          ? 'bg-success/15 text-success border border-success/30'
                          : 'bg-danger/15 text-danger border border-danger/30'
                      )}>
                        {record.status === 'approved' ? (
                          <CheckCircle className="w-3.5 h-3.5" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5" />
                        )}
                        {record.status === 'approved' ? '通过' : '驳回'}
                      </span>
                    </td>
                    <td className="py-4 px-4 max-w-xs">
                      <p className="text-sm text-foreground/80 truncate">
                        {record.comments || <span className="text-muted-foreground">-</span>}
                      </p>
                    </td>
                    <td className="py-4 px-4">
                      <div className="text-sm text-muted-foreground">
                        {formatDate(record.approvedAt)}
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <button
                        onClick={() => handleViewDetail(record)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-muted hover:bg-muted/70 text-foreground transition-all"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        详情
                      </button>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          {Object.entries(groupedByDate).map(([date, records]) => (
            <motion.div
              key={date}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="relative"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                  <Calendar className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground">{date}</h3>
                  <p className="text-sm text-muted-foreground">{records.length} 条审批记录</p>
                </div>
              </div>

              <div className="relative pl-14">
                <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-border" />

                <div className="space-y-4">
                  {records.map((record, idx) => (
                    <motion.div
                      key={record.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.1 }}
                      className="relative"
                    >
                      <div
                        className={cn(
                          'absolute -left-10 top-4 w-3 h-3 rounded-full border-2',
                          record.status === 'approved'
                            ? 'bg-success border-success'
                            : 'bg-danger border-danger'
                        )}
                      />

                      <div
                        onClick={() => handleViewDetail(record)}
                        className="chart-container cursor-pointer hover:border-primary/50 hover:shadow-card-hover transition-all group"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <h4 className="font-semibold text-foreground group-hover:text-primary transition-colors">
                                {record.taskName}
                              </h4>
                              <span className={cn(
                                'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium',
                                record.status === 'approved'
                                  ? 'bg-success/15 text-success'
                                  : 'bg-danger/15 text-danger'
                              )}>
                                {record.status === 'approved' ? '通过' : '驳回'}
                              </span>
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground">
                                {record.approverRole === 'leader' ? '组长审批' : '主任审批'}
                              </span>
                            </div>

                            <div className="flex items-center gap-4 text-sm text-muted-foreground mb-3">
                              <span className="font-mono text-primary">{record.formula}</span>
                              <span>·</span>
                              <span>{record.spaceGroup}</span>
                              <span>·</span>
                              <span>{record.groupName}</span>
                            </div>

                            {record.comments && (
                              <div className="bg-muted/30 rounded-lg p-3 mb-3">
                                <p className="text-sm text-foreground/80">
                                  <span className="text-muted-foreground">审批意见：</span>
                                  {record.comments}
                                </p>
                              </div>
                            )}

                            <div className="flex items-center gap-4 text-xs text-muted-foreground">
                              <span>提交人: {record.submitter}</span>
                              <span>审批人: {record.approver}</span>
                              <span>{formatDate(record.approvedAt)}</span>
                            </div>
                          </div>

                          <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all" />
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <ApprovalModal
        task={selectedTask}
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        role="leader"
      />
    </div>
  );
}
