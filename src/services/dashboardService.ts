import apiClient from './apiClient';
import type { ApiResponse } from './apiClient';
import type { TaskStatus } from '../types';

export interface DashboardStatsData {
  totalTasks: number;
  completedTasks: number;
  runningTasks: number;
  errorTasks: number;
  pendingTasks: number;
  totalUsers: number;
  totalGroups: number;
  totalMaterials: number;
  pendingApprovals: number;
  todayTasks: number;
  todayCompleted: number;
  tasksWithImaginary: number;
  suspendedGroups: number;
  completionRate: string;
}

export interface GroupPerformanceData {
  groupId: string;
  groupName: string;
  leaderName: string;
  memberCount: number;
  totalTasks: number;
  periodTotalTasks: number;
  periodCompletedTasks: number;
  periodErrorTasks: number;
  periodImaginaryCount: number;
  completionRate: string;
  errorRate: string;
  imaginaryRate: string;
  avgProgress: number;
  isSuspended: boolean;
  consecutiveImaginaryCount: number;
}

export interface TaskDistributionData {
  statusDistribution: Array<{
    status: TaskStatus;
    count: number;
  }>;
  periodDistribution: Array<{
    status: TaskStatus;
    count: number;
  }>;
  topFormulas: Array<{
    formula: string;
    count: number;
  }>;
  topSpaceGroups: Array<{
    spaceGroup: string;
    count: number;
  }>;
  crystalSystemDistribution: Array<{
    name: string;
    count: number;
  }>;
  dailyTrend: Array<{
    date: string;
    created: number;
    completed: number;
  }>;
}

export const dashboardService = {
  async getStats(): Promise<DashboardStatsData> {
    try {
      const response = await apiClient.get<ApiResponse<DashboardStatsData>>(
        '/dashboard/stats'
      );

      if (!response.data.success) {
        throw new Error(response.data.error || '获取统计数据失败');
      }

      if (!response.data.data) {
        throw new Error('统计数据为空');
      }

      return response.data.data;
    } catch (error) {
      console.error('[dashboardService] getStats error:', error);
      throw error;
    }
  },

  async getGroupPerformance(days?: number): Promise<GroupPerformanceData[]> {
    try {
      const params: Record<string, unknown> = {};
      if (days !== undefined) {
        params.days = days;
      }

      const response = await apiClient.get<
        ApiResponse<GroupPerformanceData[]>
      >('/dashboard/group-performance', { params });

      if (!response.data.success) {
        throw new Error(response.data.error || '获取课题组性能数据失败');
      }

      return response.data.data || [];
    } catch (error) {
      console.error('[dashboardService] getGroupPerformance error:', error);
      throw error;
    }
  },

  async getTaskDistribution(days?: number): Promise<TaskDistributionData> {
    try {
      const params: Record<string, unknown> = {};
      if (days !== undefined) {
        params.days = days;
      }

      const response = await apiClient.get<
        ApiResponse<TaskDistributionData>
      >('/dashboard/task-distribution', { params });

      if (!response.data.success) {
        throw new Error(response.data.error || '获取任务分布数据失败');
      }

      if (!response.data.data) {
        throw new Error('任务分布数据为空');
      }

      return response.data.data;
    } catch (error) {
      console.error('[dashboardService] getTaskDistribution error:', error);
      throw error;
    }
  },
};

export default dashboardService;
