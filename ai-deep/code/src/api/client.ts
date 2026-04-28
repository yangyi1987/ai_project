/**
 * API 客户端配置
 */
import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse, AxiosError } from 'axios';
import { ApiResponse, ApiErrorResponse } from '../types/home';

/**
 * API 配置接口
 */
interface ApiConfig {
  baseURL: string;
  timeout: number;
  withCredentials: boolean;
  headers: Record<string, string>;
}

/**
 * API 客户端类
 */
class ApiClient {
  private client: AxiosInstance;
  private config: ApiConfig;

  constructor(config: Partial<ApiConfig> = {}) {
    this.config = {
      baseURL: config.baseURL || 'http://localhost:3000/api',
      timeout: config.timeout || 10000,
      withCredentials: config.withCredentials || false,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        ...config.headers
      }
    };

    this.client = axios.create(this.config);

    // 请求拦截器
    this.client.interceptors.request.use(
      (config) => {
        // 可以在这里添加认证 token
        const token = localStorage.getItem('auth_token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // 响应拦截器
    this.client.interceptors.response.use(
      (response: AxiosResponse<ApiResponse<any>>) => {
        // 统一处理响应格式
        if (response.data && response.data.success) {
          return response;
        } else {
          // 业务逻辑错误
          const error: ApiErrorResponse = {
            success: false,
            error: {
              code: 'BUSINESS_ERROR',
              message: response.data.message || '业务逻辑错误'
            },
            timestamp: new Date().toISOString()
          };
          return Promise.reject(error);
        }
      },
      (error: AxiosError) => {
        // 网络错误或服务器错误
        let apiError: ApiErrorResponse;

        if (error.response) {
          // 服务器返回了错误状态码
          apiError = {
            success: false,
            error: {
              code: `HTTP_${error.response.status}`,
              message: error.response.data?.message || `HTTP ${error.response.status} 错误`,
              details: error.response.data
            },
            timestamp: new Date().toISOString()
          };
        } else if (error.request) {
          // 请求已发送但没有收到响应
          apiError = {
            success: false,
            error: {
              code: 'NETWORK_ERROR',
              message: '网络连接错误，请检查网络设置'
            },
            timestamp: new Date().toISOString()
          };
        } else {
          // 请求配置错误
          apiError = {
            success: false,
            error: {
              code: 'REQUEST_ERROR',
              message: error.message || '请求配置错误'
            },
            timestamp: new Date().toISOString()
          };
        }

        return Promise.reject(apiError);
      }
    );
  }

  /**
   * GET 请求
   */
  async get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.client.get<ApiResponse<T>>(url, config);
    return response.data.data;
  }

  /**
   * POST 请求
   */
  async post<T>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.client.post<ApiResponse<T>>(url, data, config);
    return response.data.data;
  }

  /**
   * PUT 请求
   */
  async put<T>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.client.put<ApiResponse<T>>(url, data, config);
    return response.data.data;
  }

  /**
   * DELETE 请求
   */
  async delete<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.client.delete<ApiResponse<T>>(url, config);
    return response.data.data;
  }

  /**
   * PATCH 请求
   */
  async patch<T>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.client.patch<ApiResponse<T>>(url, data, config);
    return response.data.data;
  }

  /**
   * 获取原始 axios 实例（用于特殊需求）
   */
  getRawClient(): AxiosInstance {
    return this.client;
  }

  /**
   * 更新配置
   */
  updateConfig(config: Partial<ApiConfig>): void {
    Object.assign(this.config, config);
    this.client = axios.create(this.config);
  }
}

/**
 * 创建 API 客户端实例
 */
export const createApiClient = (config?: Partial<ApiConfig>): ApiClient => {
  return new ApiClient(config);
};

/**
 * 默认 API 客户端实例
 */
export const apiClient = createApiClient();

/**
 * Mock API 客户端（用于开发环境）
 */
export const createMockApiClient = () => {
  return {
    get: async <T>(url: string, config?: AxiosRequestConfig): Promise<T> => {
      // 模拟网络延迟
      await new Promise(resolve => setTimeout(resolve, 300));
      
      // 这里可以返回 mock 数据
      // 实际使用时应该根据 url 返回对应的 mock 数据
      return {} as T;
    },
    post: async <T>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> => {
      await new Promise(resolve => setTimeout(resolve, 300));
      return {} as T;
    },
    put: async <T>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> => {
      await new Promise(resolve => setTimeout(resolve, 300));
      return {} as T;
    },
    delete: async <T>(url: string, config?: AxiosRequestConfig): Promise<T> => {
      await new Promise(resolve => setTimeout(resolve, 300));
      return {} as T;
    },
    patch: async <T>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> => {
      await new Promise(resolve => setTimeout(resolve, 300));
      return {} as T;
    }
  };
};

/**
 * 环境判断
 */
export const isDevelopment = process.env.NODE_ENV === 'development';

/**
 * 根据环境选择 API 客户端
 */
export const getApiClient = () => {
  if (isDevelopment) {
    // 开发环境可以使用 mock 客户端
    // return createMockApiClient();
    return apiClient;
  }
  return apiClient;
};