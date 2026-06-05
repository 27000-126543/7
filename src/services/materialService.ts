import apiClient from './apiClient';
import type { ApiResponse } from './apiClient';
import type { PaginatedResponse } from './taskService';

export interface MaterialFilters {
  formula?: string;
  spaceGroup?: string;
  spaceGroupNumber?: number;
  minTemperature?: number;
  maxTemperature?: number;
  hasImaginaryFreq?: boolean;
  page?: number;
  pageSize?: number;
}

export interface MaterialDatabaseEntry {
  id: string;
  taskId: string;
  formula: string;
  spaceGroup: string;
  structureData: Record<string, unknown>;
  phononData: Record<string, unknown>;
  thermodynamicData: Array<Record<string, unknown>>;
  approvalId: string;
  archivedBy: string;
  createdAt: Date;
  task?: {
    id: string;
    user: {
      id: string;
      name: string;
      email: string;
    };
    researchGroup: {
      id: string;
      name: string;
    };
  };
  approval?: {
    leader?: {
      id: string;
      name: string;
    };
    director?: {
      id: string;
      name: string;
    };
  };
}

export interface MaterialStats {
  totalMaterials: number;
  thisMonthCount: number;
  lastMonthCount: number;
  growthRate: string;
  topFormulas: Array<{ formula: string; count: number }>;
  topSpaceGroups: Array<{ spaceGroup: string; count: number }>;
  groupContributions: Array<{ groupId: string; groupName: string; count: number }>;
  recentMaterials: Array<{
    id: string;
    formula: string;
    spaceGroup: string;
    createdAt: Date;
  }>;
}

export const materialService = {
  async searchMaterials(
    filters?: MaterialFilters
  ): Promise<PaginatedResponse<MaterialDatabaseEntry>> {
    try {
      const params: Record<string, unknown> = {};

      if (filters) {
        if (filters.formula) params.formula = filters.formula;
        if (filters.spaceGroup) params.spaceGroup = filters.spaceGroup;
        if (filters.spaceGroupNumber !== undefined)
          params.spaceGroupNumber = filters.spaceGroupNumber;
        if (filters.minTemperature !== undefined)
          params.minTemperature = filters.minTemperature;
        if (filters.maxTemperature !== undefined)
          params.maxTemperature = filters.maxTemperature;
        if (filters.hasImaginaryFreq !== undefined)
          params.hasImaginaryFreq = filters.hasImaginaryFreq;
        if (filters.page !== undefined) params.page = filters.page;
        if (filters.pageSize !== undefined) params.pageSize = filters.pageSize;
      }

      const response = await apiClient.get<
        ApiResponse<PaginatedResponse<MaterialDatabaseEntry>>
      >('/materials', { params });

      if (!response.data.success) {
        throw new Error(response.data.error || '搜索材料失败');
      }

      if (!response.data.data) {
        throw new Error('搜索结果为空');
      }

      return response.data.data;
    } catch (error) {
      console.error('[materialService] searchMaterials error:', error);
      throw error;
    }
  },

  async getMaterial(id: string): Promise<MaterialDatabaseEntry> {
    try {
      const response = await apiClient.get<ApiResponse<MaterialDatabaseEntry>>(
        `/materials/${id}`
      );

      if (!response.data.success) {
        throw new Error(response.data.error || '获取材料详情失败');
      }

      if (!response.data.data) {
        throw new Error('材料不存在');
      }

      return response.data.data;
    } catch (error) {
      console.error('[materialService] getMaterial error:', error);
      throw error;
    }
  },

  async deleteMaterial(id: string): Promise<void> {
    try {
      const response = await apiClient.delete<ApiResponse<{ message: string }>>(
        `/materials/${id}`
      );

      if (!response.data.success) {
        throw new Error(response.data.error || '删除材料失败');
      }
    } catch (error) {
      console.error('[materialService] deleteMaterial error:', error);
      throw error;
    }
  },

  async getMaterialStats(): Promise<MaterialStats> {
    try {
      const response = await apiClient.get<ApiResponse<MaterialStats>>(
        '/materials/stats'
      );

      if (!response.data.success) {
        throw new Error(response.data.error || '获取材料统计失败');
      }

      if (!response.data.data) {
        throw new Error('材料统计数据为空');
      }

      return response.data.data;
    } catch (error) {
      console.error('[materialService] getMaterialStats error:', error);
      throw error;
    }
  },
};

export default materialService;
