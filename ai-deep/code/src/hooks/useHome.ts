/**
 * 首页相关 React Query hooks
 */
import { useQuery, useMutation, useQueryClient, UseQueryOptions, UseMutationOptions } from '@tanstack/react-query';
import { 
  HomeDataResponse, 
  Testimonial, 
  Statistic,
  PaginationParams,
  PaginatedResponse
} from '../types/home';
import { homeApi } from '../api/home';

/**
 * Query keys
 */
export const HOME_QUERY_KEYS = {
  all: ['home'] as const,
  homeData: () => [...HOME_QUERY_KEYS.all, 'data'] as const,
  testimonials: (params?: PaginationParams) => 
    [...HOME_QUERY_KEYS.all, 'testimonials', params] as const,
  statistics: () => [...HOME_QUERY_KEYS.all, 'statistics'] as const,
  features: () => [...HOME_QUERY_KEYS.all, 'features'] as const,
  batch: () => [...HOME_QUERY_KEYS.all, 'batch'] as const,
} as const;

/**
 * 获取首页数据的 hook
 */
export const useHomeData = (
  options?: Omit<UseQueryOptions<HomeDataResponse, Error>, 'queryKey' | 'queryFn'>
) => {
  return useQuery<HomeDataResponse, Error>({
    queryKey: HOME_QUERY_KEYS.homeData(),
    queryFn: () => homeApi.getHomeData(),
    staleTime: 5 * 60 * 1000, // 5分钟
    gcTime: 10 * 60 * 1000, // 10分钟
    ...options
  });
};

/**
 * 获取用户评价列表的 hook
 */
export const useTestimonials = (
  params?: PaginationParams,
  options?: Omit<UseQueryOptions<PaginatedResponse<Testimonial>, Error>, 'queryKey' | 'queryFn'>
) => {
  return useQuery<PaginatedResponse<Testimonial>, Error>({
    queryKey: HOME_QUERY_KEYS.testimonials(params),
    queryFn: () => homeApi.getTestimonials(params),
    staleTime: 2 * 60 * 1000, // 2分钟
    gcTime: 5 * 60 * 1000, // 5分钟
    ...options
  });
};

/**
 * 获取统计数据的 hook
 */
export const useStatistics = (
  options?: Omit<UseQueryOptions<Statistic[], Error>, 'queryKey' | 'queryFn'>
) => {
  return useQuery<Statistic[], Error>({
    queryKey: HOME_QUERY_KEYS.statistics(),
    queryFn: () => homeApi.getStatistics(),
    staleTime: 1 * 60 * 1000, // 1分钟
    gcTime: 3 * 60 * 1000, // 3分钟
    ...options
  });
};

/**
 * 获取特色功能列表的 hook
 */
export const useFeatures = (
  options?: Omit<UseQueryOptions<any, Error>, 'queryKey' | 'queryFn'>
) => {
  return useQuery<any, Error>({
    queryKey: HOME_QUERY_KEYS.features(),
    queryFn: () => homeApi.getFeatures(),
    staleTime: 10 * 60 * 1000, // 10分钟
    gcTime: 30 * 60 * 1000, // 30分钟
    ...options
  });
};

/**
 * 批量获取首页数据的 hook
 */
export const useHomeDataBatch = (
  options?: Omit<UseQueryOptions<{
    homeData: HomeDataResponse;
    testimonials: PaginatedResponse<Testimonial>;
    statistics: Statistic[];
  }, Error>, 'queryKey' | 'queryFn'>
) => {
  return useQuery<{
    homeData: HomeDataResponse;
    testimonials: PaginatedResponse<Testimonial>;
    statistics: Statistic[];
  }, Error>({
    queryKey: HOME_QUERY_KEYS.batch(),
    queryFn: () => homeApi.getHomeDataBatch(),
    staleTime: 2 * 60 * 1000, // 2分钟
    gcTime: 5 * 60 * 1000, // 5分钟
    ...options
  });
};

/**
 * 提交用户评价的 mutation hook
 */
export const useSubmitTestimonial = (
  options?: Omit<UseMutationOptions<Testimonial, Error, Omit<Testimonial, 'id' | 'date'>>, 'mutationFn'>
) => {
  const queryClient = useQueryClient();

  return useMutation<Testimonial, Error, Omit<Testimonial, 'id' | 'date'>>({
    mutationFn: (testimonial) => homeApi.submitTestimonial(testimonial),
    onSuccess: (newTestimonial) => {
      // 更新用户评价列表的缓存
      queryClient.setQueryData<PaginatedResponse<Testimonial>>(
        HOME_QUERY_KEYS.testimonials({ page: 1, pageSize: 10 }),
        (oldData) => {
          if (!oldData) return undefined;
          
          return {
            ...oldData,
            items: [newTestimonial, ...oldData.items.slice(0, -1)], // 添加到开头，移除最后一个
            pagination: {
              ...oldData.pagination,
              total: oldData.pagination.total + 1
            }
          };
        }
      );

      // 使相关查询失效，触发重新获取
      queryClient.invalidateQueries({ queryKey: HOME_QUERY_KEYS.testimonials() });
    },
    ...options
  });
};

/**
 * 更新统计数据的 mutation hook
 */
export const useUpdateStatistic = (
  options?: Omit<UseMutationOptions<Statistic, Error, { statisticId: string; updates: Partial<Statistic> }>, 'mutationFn'>
) => {
  const queryClient = useQueryClient();

  return useMutation<Statistic, Error, { statisticId: string; updates: Partial<Statistic> }>({
    mutationFn: ({ statisticId, updates }) => homeApi.updateStatistic(statisticId, updates),
    onSuccess: (updatedStatistic) => {
      // 更新统计数据的缓存
      queryClient.setQueryData<Statistic[]>(
        HOME_QUERY_KEYS.statistics(),
        (oldData) => {
          if (!oldData) return undefined;
          
          return oldData.map(statistic => 
            statistic.id === updatedStatistic.id ? updatedStatistic : statistic
          );
        }
      );

      // 使相关查询失效
      queryClient.invalidateQueries({ queryKey: HOME_QUERY_KEYS.statistics() });
    },
    ...options
  });
};

/**
 * 预取首页数据
 */
export const prefetchHomeData = async (queryClient: any) => {
  await queryClient.prefetchQuery({
    queryKey: HOME_QUERY_KEYS.homeData(),
    queryFn: () => homeApi.getHomeData(),
  });
};

/**
 * 预取用户评价
 */
export const prefetchTestimonials = async (queryClient: any, params?: PaginationParams) => {
  await queryClient.prefetchQuery({
    queryKey: HOME_QUERY_KEYS.testimonials(params),
    queryFn: () => homeApi.getTestimonials(params),
  });
};

/**
 * 预取统计数据
 */
export const prefetchStatistics = async (queryClient: any) => {
  await queryClient.prefetchQuery({
    queryKey: HOME_QUERY_KEYS.statistics(),
    queryFn: () => homeApi.getStatistics(),
  });
};

/**
 * 首页相关 hooks 集合
 */
export const useHome = () => {
  const homeDataQuery = useHomeData();
  const testimonialsQuery = useTestimonials({ page: 1, pageSize: 6 });
  const statisticsQuery = useStatistics();
  const submitTestimonialMutation = useSubmitTestimonial();
  const updateStatisticMutation = useUpdateStatistic();

  return {
    homeData: homeDataQuery.data,
    testimonials: testimonialsQuery.data,
    statistics: statisticsQuery.data,
    isLoading: homeDataQuery.isLoading || testimonialsQuery.isLoading || statisticsQuery.isLoading,
    isError: homeDataQuery.isError || testimonialsQuery.isError || statisticsQuery.isError,
    error: homeDataQuery.error || testimonialsQuery.error || statisticsQuery.error,
    refetch: () => {
      homeDataQuery.refetch();
      testimonialsQuery.refetch();
      statisticsQuery.refetch();
    },
    submitTestimonial: submitTestimonialMutation.mutate,
    submitTestimonialAsync: submitTestimonialMutation.mutateAsync,
    isSubmittingTestimonial: submitTestimonialMutation.isPending,
    updateStatistic: updateStatisticMutation.mutate,
    updateStatisticAsync: updateStatisticMutation.mutateAsync,
    isUpdatingStatistic: updateStatisticMutation.isPending
  };
};

export default useHome;