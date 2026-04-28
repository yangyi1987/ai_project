/**
 * 首页 API 服务
 */
import { 
  HomeDataResponse, 
  Testimonial, 
  Statistic,
  PaginationParams,
  PaginatedResponse,
  ApiResponse
} from '../types/home';
import { 
  generateHomeData, 
  generateTestimonials, 
  generateStatistics,
  simulateApiDelay,
  simulateApiError 
} from '../mocks/home';
import { apiClient } from './client';

/**
 * 首页 API 端点
 */
export const HOME_API_ENDPOINTS = {
  HOME_DATA: '/home',
  TESTIMONIALS: '/home/testimonials',
  STATISTICS: '/home/statistics',
  FEATURES: '/home/features'
} as const;

/**
 * 获取首页数据
 * @param useMock 是否使用 mock 数据（开发环境可用）
 */
export const getHomeData = async (useMock: boolean = false): Promise<HomeDataResponse> => {
  if (useMock) {
    // 模拟 API 延迟
    await simulateApiDelay();
    
    // 模拟 API 错误（10% 概率）
    if (simulateApiError(0.1)) {
      throw {
        success: false,
        error: {
          code: 'MOCK_ERROR',
          message: '模拟 API 错误'
        },
        timestamp: new Date().toISOString()
      };
    }
    
    return generateHomeData();
  }

  try {
    const response = await apiClient.get<HomeDataResponse>(HOME_API_ENDPOINTS.HOME_DATA);
    return response;
  } catch (error) {
    console.error('获取首页数据失败:', error);
    throw error;
  }
};

/**
 * 获取用户评价列表
 * @param params 分页参数
 * @param useMock 是否使用 mock 数据
 */
export const getTestimonials = async (
  params?: PaginationParams,
  useMock: boolean = false
): Promise<PaginatedResponse<Testimonial>> => {
  const defaultParams: PaginationParams = {
    page: 1,
    pageSize: 10,
    ...params
  };

  if (useMock) {
    await simulateApiDelay();
    
    const allTestimonials = generateTestimonials();
    const startIndex = (defaultParams.page - 1) * defaultParams.pageSize;
    const endIndex = startIndex + defaultParams.pageSize;
    const items = allTestimonials.slice(startIndex, endIndex);
    
    return {
      items,
      pagination: {
        page: defaultParams.page,
        pageSize: defaultParams.pageSize,
        total: allTestimonials.length,
        totalPages: Math.ceil(allTestimonials.length / defaultParams.pageSize),
        hasNext: endIndex < allTestimonials.length,
        hasPrev: startIndex > 0
      }
    };
  }

  try {
    const response = await apiClient.get<PaginatedResponse<Testimonial>>(
      HOME_API_ENDPOINTS.TESTIMONIALS,
      { params: defaultParams }
    );
    return response;
  } catch (error) {
    console.error('获取用户评价失败:', error);
    throw error;
  }
};

/**
 * 获取统计数据
 * @param useMock 是否使用 mock 数据
 */
export const getStatistics = async (useMock: boolean = false): Promise<Statistic[]> => {
  if (useMock) {
    await simulateApiDelay();
    return generateStatistics();
  }

  try {
    const response = await apiClient.get<Statistic[]>(HOME_API_ENDPOINTS.STATISTICS);
    return response;
  } catch (error) {
    console.error('获取统计数据失败:', error);
    throw error;
  }
};

/**
 * 获取特色功能列表
 * @param useMock 是否使用 mock 数据
 */
export const getFeatures = async (useMock: boolean = false) => {
  if (useMock) {
    await simulateApiDelay();
    const homeData = generateHomeData();
    return homeData.features;
  }

  try {
    const response = await apiClient.get(HOME_API_ENDPOINTS.FEATURES);
    return response;
  } catch (error) {
    console.error('获取特色功能失败:', error);
    throw error;
  }
};

/**
 * 提交用户评价
 * @param testimonial 用户评价数据
 * @param useMock 是否使用 mock 数据
 */
export const submitTestimonial = async (
  testimonial: Omit<Testimonial, 'id' | 'date'>,
  useMock: boolean = false
): Promise<Testimonial> => {
  const newTestimonial: Testimonial = {
    ...testimonial,
    id: `testimonial_${Date.now()}`,
    date: new Date().toISOString().split('T')[0]
  };

  if (useMock) {
    await simulateApiDelay(500, 1500);
    
    // 模拟提交成功
    return newTestimonial;
  }

  try {
    const response = await apiClient.post<Testimonial>(
      HOME_API_ENDPOINTS.TESTIMONIALS,
      newTestimonial
    );
    return response;
  } catch (error) {
    console.error('提交用户评价失败:', error);
    throw error;
  }
};

/**
 * 更新统计数据
 * @param statisticId 统计 ID
 * @param updates 更新数据
 * @param useMock 是否使用 mock 数据
 */
export const updateStatistic = async (
  statisticId: string,
  updates: Partial<Statistic>,
  useMock: boolean = false
): Promise<Statistic> => {
  if (useMock) {
    await simulateApiDelay();
    
    // 模拟更新成功
    const statistics = generateStatistics();
    const statistic = statistics.find(s => s.id === statisticId);
    if (!statistic) {
      throw {
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: '统计项不存在'
        },
        timestamp: new Date().toISOString()
      };
    }
    
    return { ...statistic, ...updates };
  }

  try {
    const response = await apiClient.patch<Statistic>(
      `${HOME_API_ENDPOINTS.STATISTICS}/${statisticId}`,
      updates
    );
    return response;
  } catch (error) {
    console.error('更新统计数据失败:', error);
    throw error;
  }
};

/**
 * 批量获取首页数据（优化版，减少请求次数）
 * @param useMock 是否使用 mock 数据
 */
export const getHomeDataBatch = async (useMock: boolean = false): Promise<{
  homeData: HomeDataResponse;
  testimonials: PaginatedResponse<Testimonial>;
  statistics: Statistic[];
}> => {
  if (useMock) {
    await simulateApiDelay(500, 2000);
    
    const homeData = generateHomeData();
    const testimonials = await getTestimonials({ page: 1, pageSize: 6 }, true);
    const statistics = generateStatistics();
    
    return {
      homeData,
      testimonials,
      statistics
    };
  }

  try {
    // 可以并行请求多个接口
    const [homeData, testimonials, statistics] = await Promise.all([
      getHomeData(false),
      getTestimonials({ page: 1, pageSize: 6 }, false),
      getStatistics(false)
    ]);

    return {
      homeData,
      testimonials,
      statistics
    };
  } catch (error) {
    console.error('批量获取首页数据失败:', error);
    throw error;
  }
};

/**
 * 首页 API 服务对象
 */
export const homeApi = {
  getHomeData,
  getTestimonials,
  getStatistics,
  getFeatures,
  submitTestimonial,
  updateStatistic,
  getHomeDataBatch
};

export default homeApi;