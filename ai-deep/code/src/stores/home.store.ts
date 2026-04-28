import { create } from 'zustand';

export interface HomeStats {
  totalUsers: number;
  activeUsers: number;
  totalConversations: number;
  avgResponseTime: number;
  satisfactionRate: number;
}

export interface HomeBanner {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  ctaText: string;
  ctaLink: string;
  isActive: boolean;
}

export interface HomeState {
  // 状态
  stats: HomeStats | null;
  banners: HomeBanner[];
  isLoading: boolean;
  error: string | null;
  lastUpdated: string | null;
  
  // Actions
  loadHomeData: () => Promise<void>;
  refreshStats: () => Promise<void>;
  updateBanner: (bannerId: string, updates: Partial<HomeBanner>) => Promise<void>;
  clearError: () => void;
  
  // Selectors
  getActiveBanners: () => HomeBanner[];
  getStatsPercentage: (key: keyof HomeStats) => number;
  isLoadingComplete: () => boolean;
}

export const useHomeStore = create<HomeState>((set, get) => ({
  // 初始状态
  stats: null,
  banners: [],
  isLoading: false,
  error: null,
  lastUpdated: null,

  // Actions
  loadHomeData: async () => {
    set({ isLoading: true, error: null });
    
    try {
      // 模拟 API 调用
      await new Promise(resolve => setTimeout(resolve, 800));
      
      // 模拟统计数据
      const mockStats: HomeStats = {
        totalUsers: 12543,
        activeUsers: 3241,
        totalConversations: 89234,
        avgResponseTime: 1.2,
        satisfactionRate: 94.5,
      };
      
      // 模拟横幅数据
      const mockBanners: HomeBanner[] = [
        {
          id: '1',
          title: '欢迎使用 AI 助手',
          description: '体验最先进的 AI 对话技术，提升您的工作效率',
          imageUrl: '/banners/welcome.jpg',
          ctaText: '开始体验',
          ctaLink: '/chat',
          isActive: true,
        },
        {
          id: '2',
          title: '新功能上线',
          description: '支持多语言对话和文件上传功能',
          imageUrl: '/banners/new-feature.jpg',
          ctaText: '了解更多',
          ctaLink: '/features',
          isActive: true,
        },
        {
          id: '3',
          title: '限时优惠',
          description: '高级会员享受 8 折优惠',
          imageUrl: '/banners/promo.jpg',
          ctaText: '立即购买',
          ctaLink: '/pricing',
          isActive: false,
        },
      ];
      
      set({
        stats: mockStats,
        banners: mockBanners,
        isLoading: false,
        error: null,
        lastUpdated: new Date().toISOString(),
      });
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : '加载首页数据失败',
      });
    }
  },

  refreshStats: async () => {
    const currentStats = get().stats;
    if (!currentStats) return;
    
    set({ isLoading: true });
    
    try {
      // 模拟 API 调用
      await new Promise(resolve => setTimeout(resolve, 300));
      
      // 模拟更新统计数据
      const updatedStats: HomeStats = {
        ...currentStats,
        totalUsers: currentStats.totalUsers + Math.floor(Math.random() * 100),
        activeUsers: currentStats.activeUsers + Math.floor(Math.random() * 50),
        totalConversations: currentStats.totalConversations + Math.floor(Math.random() * 500),
        avgResponseTime: Math.max(0.5, currentStats.avgResponseTime + (Math.random() - 0.5) * 0.2),
        satisfactionRate: Math.min(100, Math.max(0, currentStats.satisfactionRate + (Math.random() - 0.5) * 2)),
      };
      
      set({
        stats: updatedStats,
        isLoading: false,
        lastUpdated: new Date().toISOString(),
      });
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : '刷新统计数据失败',
      });
    }
  },

  updateBanner: async (bannerId: string, updates: Partial<HomeBanner>) => {
    set({ isLoading: true });
    
    try {
      // 模拟 API 调用
      await new Promise(resolve => setTimeout(resolve, 200));
      
      const currentBanners = get().banners;
      const updatedBanners = currentBanners.map(banner =>
        banner.id === bannerId ? { ...banner, ...updates } : banner
      );
      
      set({
        banners: updatedBanners,
        isLoading: false,
        lastUpdated: new Date().toISOString(),
      });
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : '更新横幅失败',
      });
    }
  },

  clearError: () => {
    set({ error: null });
  },

  // Selectors
  getActiveBanners: () => {
    const banners = get().banners;
    return banners.filter(banner => banner.isActive);
  },

  getStatsPercentage: (key: keyof HomeStats) => {
    const stats = get().stats;
    if (!stats) return 0;
    
    const value = stats[key];
    if (typeof value !== 'number') return 0;
    
    // 根据不同的指标计算百分比
    switch (key) {
      case 'satisfactionRate':
        return value; // 已经是百分比
      case 'avgResponseTime':
        return Math.max(0, 100 - (value * 20)); // 响应时间越短，百分比越高
      default:
        return Math.min(100, (value / 100000) * 100); // 其他指标按比例计算
    }
  },

  isLoadingComplete: () => {
    const { stats, banners, isLoading } = get();
    return !isLoading && stats !== null && banners.length > 0;
  },
}));