import axios, { type AxiosInstance, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
import { useAppStore } from '../store';

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

const apiClient: AxiosInstance = axios.create({
  baseURL: 'http://localhost:3001/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig): InternalAxiosRequestConfig => {
    const state = useAppStore.getState();
    const currentUser = state.currentUser;

    if (currentUser) {
      config.headers['x-user-id'] = currentUser.id;
      config.headers['x-user-role'] = currentUser.role;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

apiClient.interceptors.response.use(
  (response: AxiosResponse): AxiosResponse => {
    return response;
  },
  (error) => {
    if (error.response) {
      const { status, data } = error.response;
      
      if (status === 401) {
        console.error('未授权，请重新登录');
      } else if (status === 403) {
        console.error('没有权限执行此操作');
      } else if (status === 404) {
        console.error('请求的资源不存在');
      } else if (status >= 500) {
        console.error('服务器错误，请稍后重试');
      }

      const errorMessage = data?.error || error.message || '请求失败';
      return Promise.reject(new Error(errorMessage));
    } else if (error.request) {
      console.error('网络错误，请检查网络连接');
      return Promise.reject(new Error('网络连接失败，请检查网络'));
    } else {
      console.error('请求配置错误:', error.message);
      return Promise.reject(error);
    }
  }
);

export default apiClient;
