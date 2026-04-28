/**
 * API 层导出文件
 */

// 客户端
export { apiClient, createApiClient, getApiClient } from './client';

// 首页 API
export { homeApi, HOME_API_ENDPOINTS } from './home';
export type { 
  HomeDataResponse, 
  Testimonial, 
  Statistic,
  PaginationParams,
  PaginatedResponse,
  ApiResponse
} from '../types/home';

// Mock 数据
export { 
  generateHomeData, 
  generateTestimonials, 
  generateStatistics,
  simulateApiDelay,
  simulateApiError 
} from '../mocks/home';

// Hooks
export { 
  useHomeData, 
  useTestimonials, 
  useStatistics, 
  useFeatures,
  useHomeDataBatch,
  useSubmitTestimonial,
  useUpdateStatistic,
  useHome,
  HOME_QUERY_KEYS,
  prefetchHomeData,
  prefetchTestimonials,
  prefetchStatistics
} from '../hooks/useHome';

// 类型
export type {
  UserInfo,
  Feature,
  ApiErrorResponse
} from '../types/home';