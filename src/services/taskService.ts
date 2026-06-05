import apiClient from './apiClient';
import type { ApiResponse } from './apiClient';
import type {
  CalculationTask,
  CalculationLog,
  CalculationResults,
  TaskStatus,
  CrystalStructure,
  CalculationParameters
} from '../types';

export interface TaskFilters {
  status?: TaskStatus;
  groupId?: string;
  userId?: string;
  materialName?: string;
  spaceGroup?: string;
  dateFrom?: Date;
  dateTo?: Date;
}

export interface CreateTaskData {
  name: string;
  userId: string;
  researchGroupId: string;
  crystalStructure: CrystalStructure;
  parameters: CalculationParameters;
  cifData?: string;
  poscarData?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export const taskService = {
  async getTasks(filters?: TaskFilters): Promise<CalculationTask[]> {
    try {
      const params: Record<string, unknown> = {};
      
      if (filters) {
        if (filters.status) params.status = filters.status;
        if (filters.groupId) params.groupId = filters.groupId;
        if (filters.userId) params.userId = filters.userId;
        if (filters.materialName) params.materialName = filters.materialName;
        if (filters.spaceGroup) params.spaceGroup = filters.spaceGroup;
        if (filters.dateFrom) params.dateFrom = filters.dateFrom.toISOString();
        if (filters.dateTo) params.dateTo = filters.dateTo.toISOString();
      }

      const response = await apiClient.get<ApiResponse<CalculationTask[]>>('/tasks', { params });
      
      if (!response.data.success) {
        throw new Error(response.data.error || '获取任务列表失败');
      }
      
      return response.data.data || [];
    } catch (error) {
      console.error('[taskService] getTasks error:', error);
      throw error;
    }
  },

  async getTask(id: string): Promise<CalculationTask> {
    try {
      const response = await apiClient.get<ApiResponse<CalculationTask>>(`/tasks/${id}`);
      
      if (!response.data.success) {
        throw new Error(response.data.error || '获取任务详情失败');
      }
      
      if (!response.data.data) {
        throw new Error('任务不存在');
      }
      
      return response.data.data;
    } catch (error) {
      console.error('[taskService] getTask error:', error);
      throw error;
    }
  },

  async createTask(data: CreateTaskData): Promise<CalculationTask> {
    try {
      const formData = new FormData();
      
      formData.append('name', data.name);
      formData.append('userId', data.userId);
      formData.append('researchGroupId', data.researchGroupId);
      formData.append('crystalStructure', JSON.stringify(data.crystalStructure));
      formData.append('parameters', JSON.stringify(data.parameters));
      
      if (data.cifData) {
        formData.append('cifData', data.cifData);
      }
      
      if (data.poscarData) {
        formData.append('poscarData', data.poscarData);
      }

      const response = await apiClient.post<ApiResponse<CalculationTask>>('/tasks', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      
      if (!response.data.success) {
        throw new Error(response.data.error || '创建任务失败');
      }
      
      if (!response.data.data) {
        throw new Error('创建任务失败，未返回任务数据');
      }
      
      return response.data.data;
    } catch (error) {
      console.error('[taskService] createTask error:', error);
      throw error;
    }
  },

  async submitTask(id: string): Promise<CalculationTask> {
    try {
      const response = await apiClient.post<ApiResponse<CalculationTask>>(`/tasks/${id}/submit`);
      
      if (!response.data.success) {
        throw new Error(response.data.error || '提交任务失败');
      }
      
      if (!response.data.data) {
        throw new Error('提交任务失败');
      }
      
      return response.data.data;
    } catch (error) {
      console.error('[taskService] submitTask error:', error);
      throw error;
    }
  },

  async cancelTask(id: string): Promise<CalculationTask> {
    try {
      const response = await apiClient.post<ApiResponse<CalculationTask>>(`/tasks/${id}/cancel`);
      
      if (!response.data.success) {
        throw new Error(response.data.error || '取消任务失败');
      }
      
      if (!response.data.data) {
        throw new Error('取消任务失败');
      }
      
      return response.data.data;
    } catch (error) {
      console.error('[taskService] cancelTask error:', error);
      throw error;
    }
  },

  async deleteTask(id: string): Promise<void> {
    try {
      const response = await apiClient.delete<ApiResponse<{ message: string }>>(`/tasks/${id}`);
      
      if (!response.data.success) {
        throw new Error(response.data.error || '删除任务失败');
      }
    } catch (error) {
      console.error('[taskService] deleteTask error:', error);
      throw error;
    }
  },

  async getTaskLogs(id: string): Promise<CalculationLog[]> {
    try {
      const response = await apiClient.get<ApiResponse<CalculationLog[]>>(`/tasks/${id}/logs`);
      
      if (!response.data.success) {
        throw new Error(response.data.error || '获取任务日志失败');
      }
      
      return response.data.data || [];
    } catch (error) {
      console.error('[taskService] getTaskLogs error:', error);
      throw error;
    }
  },

  async getTaskResults(id: string): Promise<CalculationResults> {
    try {
      const response = await apiClient.get<ApiResponse<CalculationResults>>(`/tasks/${id}/results`);
      
      if (!response.data.success) {
        throw new Error(response.data.error || '获取计算结果失败');
      }
      
      if (!response.data.data) {
        throw new Error('计算结果不存在');
      }
      
      return response.data.data;
    } catch (error) {
      console.error('[taskService] getTaskResults error:', error);
      throw error;
    }
  },

  async searchTasks(filters: TaskFilters): Promise<CalculationTask[]> {
    return this.getTasks(filters);
  },
};

export default taskService;
