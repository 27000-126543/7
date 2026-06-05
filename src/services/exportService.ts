import apiClient from './apiClient';
import type { ApiResponse } from './apiClient';

export interface ThermodynamicExportRequest {
  taskIds: string[];
  temperatureFrom?: number;
  temperatureTo?: number;
  temperatureStep?: number;
  format?: 'json' | 'csv';
  includePhonon?: boolean;
  includeStructure?: boolean;
}

export interface ThermodynamicExportResult {
  format: 'json' | 'csv';
  filename: string;
  content: string;
  mimeType: string;
}

export interface ReportExportRequest {
  taskIds: string[];
  reportType?: 'summary' | 'detailed';
  includeCharts?: boolean;
}

export interface ReportExportResult {
  report: Record<string, unknown>;
  markdown: string;
  filename: string;
  jsonContent: string;
  jsonFilename: string;
}

export const exportService = {
  async exportThermodynamic(
    taskIds: string[],
    tempRange?: [number, number],
    options?: Omit<ThermodynamicExportRequest, 'taskIds' | 'temperatureFrom' | 'temperatureTo'>
  ): Promise<ThermodynamicExportResult> {
    try {
      const requestData: ThermodynamicExportRequest = {
        taskIds,
        ...options,
      };

      if (tempRange) {
        requestData.temperatureFrom = tempRange[0];
        requestData.temperatureTo = tempRange[1];
      }

      const response = await apiClient.post<
        ApiResponse<ThermodynamicExportResult>
      >('/export/thermodynamic', requestData);

      if (!response.data.success) {
        throw new Error(response.data.error || '导出热力学数据失败');
      }

      if (!response.data.data) {
        throw new Error('导出数据为空');
      }

      return response.data.data;
    } catch (error) {
      console.error('[exportService] exportThermodynamic error:', error);
      throw error;
    }
  },

  async exportReport(
    filters: ReportExportRequest
  ): Promise<ReportExportResult> {
    try {
      const response = await apiClient.post<
        ApiResponse<ReportExportResult>
      >('/export/report', filters);

      if (!response.data.success) {
        throw new Error(response.data.error || '生成报告失败');
      }

      if (!response.data.data) {
        throw new Error('报告数据为空');
      }

      return response.data.data;
    } catch (error) {
      console.error('[exportService] exportReport error:', error);
      throw error;
    }
  },

  downloadFile(content: string, filename: string, mimeType: string): void {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  },
};

export default exportService;
