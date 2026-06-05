import apiClient from './apiClient';
import type { ApiResponse } from './apiClient';
import type { CrystalStructure } from '../types';

export type FileType = 'cif' | 'poscar';

export interface SymmetryAnalysis {
  crystalSystem: string;
  pointGroup: string;
  spaceGroupNumber: number;
  isCentrosymmetric: boolean;
  hasInversionCenter: boolean;
  numberOfSymmetryOperations: number;
}

export interface SupercellSuggestion {
  supercellMatrix: number[][];
  supercellSize: [number, number, number];
  estimatedAtoms: number;
  originalVolume: number;
  supercellVolume: number;
  reason: string;
}

export interface ParseStructureResult {
  structure: CrystalStructure;
  symmetry: SymmetryAnalysis;
}

export const structureService = {
  async parseStructure(file: File, fileType: FileType): Promise<ParseStructureResult> {
    try {
      const fileContent = await file.text();
      const fileName = file.name;

      const requestData: Record<string, unknown> = {
        fileName,
      };

      if (fileType === 'cif') {
        requestData.cifData = fileContent;
      } else if (fileType === 'poscar') {
        requestData.poscarData = fileContent;
      }

      const response = await apiClient.post<ApiResponse<ParseStructureResult>>(
        '/structure/parse',
        requestData
      );

      if (!response.data.success) {
        throw new Error(response.data.error || '文件解析失败');
      }

      if (!response.data.data) {
        throw new Error('解析结果为空');
      }

      return response.data.data;
    } catch (error) {
      console.error('[structureService] parseStructure error:', error);
      throw error;
    }
  },

  async analyzeSymmetry(structure: CrystalStructure): Promise<SymmetryAnalysis> {
    try {
      const response = await apiClient.post<ApiResponse<SymmetryAnalysis>>(
        '/structure/analyze-symmetry',
        {
          spaceGroupNumber: structure.spaceGroupNumber,
          spaceGroup: structure.spaceGroup,
        }
      );

      if (!response.data.success) {
        throw new Error(response.data.error || '对称性分析失败');
      }

      if (!response.data.data) {
        throw new Error('对称性分析结果为空');
      }

      return response.data.data;
    } catch (error) {
      console.error('[structureService] analyzeSymmetry error:', error);
      throw error;
    }
  },

  async suggestSupercell(
    structure: CrystalStructure,
    minAtoms?: number,
    maxAtoms?: number
  ): Promise<SupercellSuggestion> {
    try {
      const response = await apiClient.post<ApiResponse<SupercellSuggestion>>(
        '/structure/suggest-supercell',
        {
          spaceGroupNumber: structure.spaceGroupNumber,
          lattice: structure.lattice,
          minAtoms,
          maxAtoms,
        }
      );

      if (!response.data.success) {
        throw new Error(response.data.error || '超胞建议计算失败');
      }

      if (!response.data.data) {
        throw new Error('超胞建议结果为空');
      }

      return response.data.data;
    } catch (error) {
      console.error('[structureService] suggestSupercell error:', error);
      throw error;
    }
  },
};

export default structureService;
