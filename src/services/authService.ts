import apiClient from './apiClient';
import type { ApiResponse } from './apiClient';
import type { User } from '../types';

export interface LoginResponse {
  id: string;
  email: string;
  name: string;
  role: string;
  researchGroupId: string;
  researchGroup?: {
    id: string;
    name: string;
    isSuspended: boolean;
  };
  createdAt: Date;
}

export const authService = {
  async login(email: string, password: string): Promise<User> {
    try {
      const response = await apiClient.post<ApiResponse<LoginResponse>>(
        '/auth/login',
        {
          email,
          password,
        }
      );

      if (!response.data.success) {
        throw new Error(response.data.error || '登录失败');
      }

      if (!response.data.data) {
        throw new Error('登录失败，未返回用户信息');
      }

      const userData = response.data.data;
      
      const user: User = {
        id: userData.id,
        email: userData.email,
        name: userData.name,
        role: userData.role as User['role'],
        researchGroupId: userData.researchGroupId,
        createdAt: new Date(userData.createdAt),
      };

      localStorage.setItem('userId', user.id);
      localStorage.setItem('userRole', user.role);

      return user;
    } catch (error) {
      console.error('[authService] login error:', error);
      throw error;
    }
  },

  async logout(): Promise<void> {
    try {
      await apiClient.post<ApiResponse<{ message: string }>>('/auth/logout');
      
      localStorage.removeItem('userId');
      localStorage.removeItem('userRole');
    } catch (error) {
      console.error('[authService] logout error:', error);
      throw error;
    }
  },

  async getCurrentUser(): Promise<User> {
    try {
      const response = await apiClient.get<ApiResponse<LoginResponse>>('/auth/me');

      if (!response.data.success) {
        throw new Error(response.data.error || '获取用户信息失败');
      }

      if (!response.data.data) {
        throw new Error('用户信息不存在');
      }

      const userData = response.data.data;
      
      const user: User = {
        id: userData.id,
        email: userData.email,
        name: userData.name,
        role: userData.role as User['role'],
        researchGroupId: userData.researchGroupId,
        createdAt: new Date(userData.createdAt),
      };

      return user;
    } catch (error) {
      console.error('[authService] getCurrentUser error:', error);
      throw error;
    }
  },
};

export default authService;
