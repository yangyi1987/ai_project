/**
 * 首页相关 DTO 类型定义
 */

/**
 * 用户信息类型
 */
export interface UserInfo {
  id: string;
  name: string;
  avatar: string;
  role: string;
  bio: string;
  joinDate: string;
  stats: {
    projects: number;
    followers: number;
    following: number;
  };
}

/**
 * 特色功能类型
 */
export interface Feature {
  id: string;
  title: string;
  description: string;
  icon: string;
  color: string;
  link: string;
  stats: {
    users: number;
    rating: number;
  };
}

/**
 * 用户评价类型
 */
export interface Testimonial {
  id: string;
  user: {
    name: string;
    avatar: string;
    role: string;
  };
  content: string;
  rating: number;
  date: string;
  project: string;
}

/**
 * 统计数据类型
 */
export interface Statistic {
  id: string;
  label: string;
  value: number;
  unit: string;
  change: number; // 百分比变化
  trend: 'up' | 'down' | 'stable';
  icon: string;
}

/**
 * 首页数据响应类型
 */
export interface HomeDataResponse {
  userInfo: UserInfo;
  features: Feature[];
  testimonials: Testimonial[];
  statistics: Statistic[];
  lastUpdated: string;
}

/**
 * API 响应包装类型
 */
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  timestamp: string;
}

/**
 * API 错误响应类型
 */
export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Record<string, any>;
  };
  timestamp: string;
}

/**
 * 分页参数类型
 */
export interface PaginationParams {
  page: number;
  pageSize: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

/**
 * 分页响应类型
 */
export interface PaginatedResponse<T> {
  items: T[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}