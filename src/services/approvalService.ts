import apiClient from './apiClient';
import type { ApiResponse } from './apiClient';
import type { PaginatedResponse } from './taskService';
import type { ApprovalInfo, ApprovalStatus, UserRole } from '../types';

export interface ApprovalWithTask extends ApprovalInfo {
  task: {
    id: string;
    name: string;
    userId: string;
    user: {
      id: string;
      name: string;
      email: string;
    };
    researchGroupId: string;
    researchGroup: {
      id: string;
      name: string;
    };
    crystalStructure: {
      formula: string;
      spaceGroup: string;
      spaceGroupNumber: number;
    };
  };
  leader?: {
    id: string;
    name: string;
  };
  director?: {
    id: string;
    name: string;
  };
}

export interface ApprovalHistoryFilters {
  page?: number;
  pageSize?: number;
  status?: ApprovalStatus;
}

export const approvalService = {
  async getPendingApprovals(): Promise<ApprovalWithTask[]> {
    try {
      const response = await apiClient.get<ApiResponse<ApprovalWithTask[]>>(
        '/approvals/pending'
      );

      if (!response.data.success) {
        throw new Error(response.data.error || '获取待审批任务失败');
      }

      return response.data.data || [];
    } catch (error) {
      console.error('[approvalService] getPendingApprovals error:', error);
      throw error;
    }
  },

  async getApprovalHistory(
    filters?: ApprovalHistoryFilters
  ): Promise<PaginatedResponse<ApprovalWithTask>> {
    try {
      const params: Record<string, unknown> = {};

      if (filters) {
        if (filters.page !== undefined) params.page = filters.page;
        if (filters.pageSize !== undefined) params.pageSize = filters.pageSize;
        if (filters.status) params.status = filters.status;
      }

      const response = await apiClient.get<
        ApiResponse<PaginatedResponse<ApprovalWithTask>>
      >('/approvals/history', { params });

      if (!response.data.success) {
        throw new Error(response.data.error || '获取审批历史失败');
      }

      if (!response.data.data) {
        throw new Error('审批历史数据为空');
      }

      return response.data.data;
    } catch (error) {
      console.error('[approvalService] getApprovalHistory error:', error);
      throw error;
    }
  },

  async approveTask(
    id: string,
    role: UserRole,
    comments?: string
  ): Promise<ApprovalWithTask> {
    try {
      const response = await apiClient.post<ApiResponse<ApprovalWithTask>>(
        `/approvals/${id}/approve`,
        {
          comments,
        }
      );

      if (!response.data.success) {
        throw new Error(response.data.error || '审批通过失败');
      }

      if (!response.data.data) {
        throw new Error('审批操作失败，未返回数据');
      }

      return response.data.data;
    } catch (error) {
      console.error('[approvalService] approveTask error:', error);
      throw error;
    }
  },

  async rejectTask(
    id: string,
    role: UserRole,
    comments?: string
  ): Promise<ApprovalWithTask> {
    try {
      const response = await apiClient.post<ApiResponse<ApprovalWithTask>>(
        `/approvals/${id}/reject`,
        {
          comments,
        }
      );

      if (!response.data.success) {
        throw new Error(response.data.error || '驳回失败');
      }

      if (!response.data.data) {
        throw new Error('驳回操作失败，未返回数据');
      }

      return response.data.data;
    } catch (error) {
      console.error('[approvalService] rejectTask error:', error);
      throw error;
    }
  },

  async archiveTask(id: string): Promise<ApprovalWithTask> {
    try {
      const response = await apiClient.post<ApiResponse<ApprovalWithTask>>(
        `/approvals/${id}/archive`
      );

      if (!response.data.success) {
        throw new Error(response.data.error || '归档失败');
      }

      if (!response.data.data) {
        throw new Error('归档操作失败，未返回数据');
      }

      return response.data.data;
    } catch (error) {
      console.error('[approvalService] archiveTask error:', error);
      throw error;
    }
  },
};

export default approvalService;
