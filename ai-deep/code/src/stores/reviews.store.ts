import { create } from 'zustand';

export interface Review {
  id: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  rating: number;
  title: string;
  content: string;
  date: string;
  helpfulCount: number;
  isVerified: boolean;
  featureId?: string;
  tags: string[];
}

export interface ReviewStats {
  averageRating: number;
  totalReviews: number;
  ratingDistribution: {
    5: number;
    4: number;
    3: number;
    2: number;
    1: number;
  };
  helpfulReviews: number;
  recentReviews: number;
}

export interface ReviewsState {
  // 状态
  reviews: Review[];
  stats: ReviewStats | null;
  isLoading: boolean;
  error: string | null;
  sortBy: 'recent' | 'helpful' | 'rating';
  filterByRating: number | null;
  searchQuery: string;
  
  // Actions
  loadReviews: () => Promise<void>;
  addReview: (reviewData: {
    rating: number;
    title: string;
    content: string;
    featureId?: string;
    tags?: string[];
  }) => Promise<void>;
  markHelpful: (reviewId: string) => Promise<void>;
  setSortBy: (sortBy: 'recent' | 'helpful' | 'rating') => void;
  setFilterByRating: (rating: number | null) => void;
  setSearchQuery: (query: string) => void;
  clearFilters: () => void;
  clearError: () => void;
  
  // Selectors
  getFilteredReviews: () => Review[];
  getAverageRating: () => number;
  getRecentReviews: (count?: number) => Review[];
  getTopReviews: (count?: number) => Review[];
  getReviewsByFeature: (featureId: string) => Review[];
  hasReviews: () => boolean;
}

export const useReviewsStore = create<ReviewsState>((set, get) => ({
  // 初始状态
  reviews: [],
  stats: null,
  isLoading: false,
  error: null,
  sortBy: 'recent',
  filterByRating: null,
  searchQuery: '',

  // Actions
  loadReviews: async () => {
    set({ isLoading: true, error: null });
    
    try {
      // 模拟 API 调用
      await new Promise(resolve => setTimeout(resolve, 700));
      
      // 模拟评价数据
      const mockReviews: Review[] = [
        {
          id: '1',
          userId: 'user1',
          userName: '张明',
          userAvatar: '/avatars/user1.jpg',
          rating: 5,
          title: '非常棒的 AI 助手',
          content: '使用体验非常好，响应速度快，回答准确。特别适合处理日常工作问题。',
          date: '2024-01-15',
          helpfulCount: 42,
          isVerified: true,
          featureId: '1',
          tags: ['高效', '准确', '实用'],
        },
        {
          id: '2',
          userId: 'user2',
          userName: '李华',
          userAvatar: '/avatars/user2.jpg',
          rating: 4,
          title: '代码生成功能强大',
          content: '代码生成功能很实用，节省了大量开发时间。希望支持更多编程语言。',
          date: '2024-01-14',
          helpfulCount: 28,
          isVerified: true,
          featureId: '2',
          tags: ['开发', '效率', '代码'],
        },
        {
          id: '3',
          userId: 'user3',
          userName: '王芳',
          userAvatar: '/avatars/user3.jpg',
          rating: 5,
          title: '文档分析准确',
          content: '上传文档后能快速提取关键信息，准确率很高。',
          date: '2024-01-13',
          helpfulCount: 35,
          isVerified: false,
          featureId: '3',
          tags: ['文档', '分析', '办公'],
        },
        {
          id: '4',
          userId: 'user4',
          userName: '刘强',
          userAvatar: '/avatars/user4.jpg',
          rating: 3,
          title: '语音识别有待改进',
          content: '语音识别功能不错，但在嘈杂环境下准确率下降。',
          date: '2024-01-12',
          helpfulCount: 15,
          isVerified: true,
          featureId: '5',
          tags: ['语音', '识别', '改进'],
        },
        {
          id: '5',
          userId: 'user5',
          userName: '陈静',
          userAvatar: '/avatars/user5.jpg',
          rating: 5,
          title: '图像识别惊艳',
          content: '图像识别功能超出预期，能准确描述复杂图像内容。',
          date: '2024-01-11',
          helpfulCount: 31,
          isVerified: true,
          featureId: '4',
          tags: ['图像', '识别', '准确'],
        },
        {
          id: '6',
          userId: 'user6',
          userName: '赵伟',
          userAvatar: '/avatars/user6.jpg',
          rating: 4,
          title: '数据可视化实用',
          content: '将数据转换为图表的功能很实用，但图表样式可以更丰富。',
          date: '2024-01-10',
          helpfulCount: 22,
          isVerified: false,
          featureId: '6',
          tags: ['数据', '可视化', '图表'],
        },
      ];
      
      // 计算统计数据
      const stats = calculateReviewStats(mockReviews);
      
      set({
        reviews: mockReviews,
        stats,
        isLoading: false,
        error: null,
      });
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : '加载评价数据失败',
      });
    }
  },

  addReview: async (reviewData) => {
    set({ isLoading: true, error: null });
    
    try {
      // 模拟 API 调用
      await new Promise(resolve => setTimeout(resolve, 500));
      
      const { user } = await import('./auth.store');
      const authStore = user.useAuthStore?.();
      const currentUser = authStore?.user;
      
      if (!currentUser) {
        throw new Error('请先登录后再发表评价');
      }
      
      const newReview: Review = {
        id: `review_${Date.now()}`,
        userId: currentUser.id,
        userName: currentUser.name,
        userAvatar: currentUser.avatar,
        rating: reviewData.rating,
        title: reviewData.title,
        content: reviewData.content,
        date: new Date().toISOString().split('T')[0],
        helpfulCount: 0,
        isVerified: true,
        featureId: reviewData.featureId,
        tags: reviewData.tags || [],
      };
      
      const updatedReviews = [newReview, ...get().reviews];
      const stats = calculateReviewStats(updatedReviews);
      
      set({
        reviews: updatedReviews,
        stats,
        isLoading: false,
        error: null,
      });
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : '发表评价失败',
      });
    }
  },

  markHelpful: async (reviewId: string) => {
    const { reviews } = get();
    
    try {
      // 模拟 API 调用
      await new Promise(resolve => setTimeout(resolve, 100));
      
      const updatedReviews = reviews.map(review =>
        review.id === reviewId
          ? { ...review, helpfulCount: review.helpfulCount + 1 }
          : review
      );
      
      const stats = calculateReviewStats(updatedReviews);
      
      set({
        reviews: updatedReviews,
        stats,
      });
    } catch (error) {
      console.error('标记有帮助失败:', error);
    }
  },

  setSortBy: (sortBy: 'recent' | 'helpful' | 'rating') => {
    set({ sortBy });
  },

  setFilterByRating: (rating: number | null) => {
    set({ filterByRating: rating });
  },

  setSearchQuery: (query: string) => {
    set({ searchQuery: query });
  },

  clearFilters: () => {
    set({
      sortBy: 'recent',
      filterByRating: null,
      searchQuery: '',
    });
  },

  clearError: () => {
    set({ error: null });
  },

  // Selectors
  getFilteredReviews: () => {
    const { reviews, sortBy, filterByRating, searchQuery } = get();
    
    let filtered = [...reviews];
    
    // 按评分过滤
    if (filterByRating !== null) {
      filtered = filtered.filter(review => review.rating === filterByRating);
    }
    
    // 按搜索词过滤
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(review =>
        review.title.toLowerCase().includes(query) ||
        review.content.toLowerCase().includes(query) ||
        review.userName.toLowerCase().includes(query) ||
        review.tags.some(tag => tag.toLowerCase().includes(query))
      );
    }
    
    // 排序
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'recent':
          return new Date(b.date).getTime() - new Date(a.date).getTime();
        case 'helpful':
          return b.helpfulCount - a.helpfulCount;
        case 'rating':
          return b.rating - a.rating;
        default:
          return new Date(b.date).getTime() - new Date(a.date).getTime();
      }
    });
    
    return filtered;
  },

  getAverageRating: () => {
    const { stats } = get();
    return stats?.averageRating || 0;
  },

  getRecentReviews: (count = 3) => {
    const reviews = get().getFilteredReviews();
    return reviews.slice(0, count);
  },

  getTopReviews: (count = 3) => {
    const { reviews } = get();
    return [...reviews]
      .sort((a, b) => b.helpfulCount - a.helpfulCount)
      .slice(0, count);
  },

  getReviewsByFeature: (featureId: string) => {
    const { reviews } = get();
    return reviews.filter(review => review.featureId === featureId);
  },

  hasReviews: () => {
    const { reviews } = get();
    return reviews.length > 0;
  },
}));

// 辅助函数：计算评价统计数据
function calculateReviewStats(reviews: Review[]): ReviewStats {
  if (reviews.length === 0) {
    return {
      averageRating: 0,
      totalReviews: 0,
      ratingDistribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
      helpfulReviews: 0,
      recentReviews: 0,
    };
  }
  
  const totalRating = reviews.reduce((sum, review) => sum + review.rating, 0);
  const averageRating = totalRating / reviews.length;
  
  const ratingDistribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  reviews.forEach(review => {
    ratingDistribution[review.rating as keyof typeof ratingDistribution]++;
  });
  
  const helpfulReviews = reviews.filter(review => review.helpfulCount > 10).length;
  
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const recentReviews = reviews.filter(review => 
    new Date(review.date) >= thirtyDaysAgo
  ).length;
  
  return {
    averageRating: parseFloat(averageRating.toFixed(1)),
    totalReviews: reviews.length,
    ratingDistribution,
    helpfulReviews,
    recentReviews,
  };
}