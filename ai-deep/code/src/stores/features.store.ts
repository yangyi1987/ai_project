import { create } from 'zustand';

export interface Feature {
  id: string;
  title: string;
  description: string;
  icon: string;
  color: string;
  tags: string[];
  isNew: boolean;
  isPopular: boolean;
  usageCount: number;
  rating: number;
  link: string;
  order: number;
}

export interface FeaturesState {
  // 状态
  features: Feature[];
  filteredFeatures: Feature[];
  selectedTags: string[];
  searchQuery: string;
  sortBy: 'popular' | 'new' | 'rating' | 'usage';
  isLoading: boolean;
  error: string | null;
  
  // Actions
  loadFeatures: () => Promise<void>;
  toggleTag: (tag: string) => void;
  setSearchQuery: (query: string) => void;
  setSortBy: (sortBy: 'popular' | 'new' | 'rating' | 'usage') => void;
  incrementUsage: (featureId: string) => Promise<void>;
  clearFilters: () => void;
  clearError: () => void;
  
  // Selectors
  getAllTags: () => string[];
  getPopularFeatures: () => Feature[];
  getNewFeatures: () => Feature[];
  getFilteredCount: () => number;
  hasActiveFilters: () => boolean;
}

export const useFeaturesStore = create<FeaturesState>((set, get) => ({
  // 初始状态
  features: [],
  filteredFeatures: [],
  selectedTags: [],
  searchQuery: '',
  sortBy: 'popular',
  isLoading: false,
  error: null,

  // Actions
  loadFeatures: async () => {
    set({ isLoading: true, error: null });
    
    try {
      // 模拟 API 调用
      await new Promise(resolve => setTimeout(resolve, 600));
      
      // 模拟功能数据
      const mockFeatures: Feature[] = [
        {
          id: '1',
          title: '智能对话',
          description: '基于 GPT-4 的智能对话系统，支持多轮对话和上下文理解',
          icon: '💬',
          color: '#3B82F6',
          tags: ['AI', '对话', '智能'],
          isNew: false,
          isPopular: true,
          usageCount: 12543,
          rating: 4.8,
          link: '/features/chat',
          order: 1,
        },
        {
          id: '2',
          title: '代码生成',
          description: '根据需求自动生成代码，支持多种编程语言',
          icon: '💻',
          color: '#10B981',
          tags: ['开发', '代码', '自动化'],
          isNew: true,
          isPopular: true,
          usageCount: 8921,
          rating: 4.9,
          link: '/features/code',
          order: 2,
        },
        {
          id: '3',
          title: '文档分析',
          description: '上传文档并自动分析内容，提取关键信息',
          icon: '📄',
          color: '#8B5CF6',
          tags: ['文档', '分析', '办公'],
          isNew: false,
          isPopular: false,
          usageCount: 6543,
          rating: 4.6,
          link: '/features/docs',
          order: 3,
        },
        {
          id: '4',
          title: '图像识别',
          description: '识别图像内容并生成描述，支持多种图像格式',
          icon: '🖼️',
          color: '#EF4444',
          tags: ['图像', '识别', 'AI'],
          isNew: true,
          isPopular: false,
          usageCount: 4321,
          rating: 4.5,
          link: '/features/image',
          order: 4,
        },
        {
          id: '5',
          title: '语音助手',
          description: '语音输入和输出，支持实时语音对话',
          icon: '🎤',
          color: '#F59E0B',
          tags: ['语音', '助手', '实时'],
          isNew: false,
          isPopular: true,
          usageCount: 7654,
          rating: 4.7,
          link: '/features/voice',
          order: 5,
        },
        {
          id: '6',
          title: '数据可视化',
          description: '将数据转换为图表和可视化报告',
          icon: '📊',
          color: '#06B6D4',
          tags: ['数据', '可视化', '分析'],
          isNew: false,
          isPopular: false,
          usageCount: 5432,
          rating: 4.4,
          link: '/features/visualization',
          order: 6,
        },
      ];
      
      set({
        features: mockFeatures,
        filteredFeatures: mockFeatures,
        isLoading: false,
        error: null,
      });
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : '加载功能列表失败',
      });
    }
  },

  toggleTag: (tag: string) => {
    const { selectedTags, features, searchQuery, sortBy } = get();
    const newSelectedTags = selectedTags.includes(tag)
      ? selectedTags.filter(t => t !== tag)
      : [...selectedTags, tag];
    
    // 更新过滤后的功能列表
    const filtered = filterAndSortFeatures(features, newSelectedTags, searchQuery, sortBy);
    
    set({
      selectedTags: newSelectedTags,
      filteredFeatures: filtered,
    });
  },

  setSearchQuery: (query: string) => {
    const { features, selectedTags, sortBy } = get();
    const filtered = filterAndSortFeatures(features, selectedTags, query, sortBy);
    
    set({
      searchQuery: query,
      filteredFeatures: filtered,
    });
  },

  setSortBy: (sortBy: 'popular' | 'new' | 'rating' | 'usage') => {
    const { features, selectedTags, searchQuery } = get();
    const filtered = filterAndSortFeatures(features, selectedTags, searchQuery, sortBy);
    
    set({
      sortBy,
      filteredFeatures: filtered,
    });
  },

  incrementUsage: async (featureId: string) => {
    const { features } = get();
    
    try {
      // 模拟 API 调用
      await new Promise(resolve => setTimeout(resolve, 100));
      
      const updatedFeatures = features.map(feature =>
        feature.id === featureId
          ? { ...feature, usageCount: feature.usageCount + 1 }
          : feature
      );
      
      const { selectedTags, searchQuery, sortBy } = get();
      const filtered = filterAndSortFeatures(updatedFeatures, selectedTags, searchQuery, sortBy);
      
      set({
        features: updatedFeatures,
        filteredFeatures: filtered,
      });
    } catch (error) {
      console.error('增加使用次数失败:', error);
    }
  },

  clearFilters: () => {
    const { features, sortBy } = get();
    const filtered = filterAndSortFeatures(features, [], '', sortBy);
    
    set({
      selectedTags: [],
      searchQuery: '',
      filteredFeatures: filtered,
    });
  },

  clearError: () => {
    set({ error: null });
  },

  // Selectors
  getAllTags: () => {
    const { features } = get();
    const allTags = features.flatMap(feature => feature.tags);
    return Array.from(new Set(allTags)).sort();
  },

  getPopularFeatures: () => {
    const { features } = get();
    return features.filter(feature => feature.isPopular);
  },

  getNewFeatures: () => {
    const { features } = get();
    return features.filter(feature => feature.isNew);
  },

  getFilteredCount: () => {
    const { filteredFeatures, features } = get();
    return filteredFeatures.length;
  },

  hasActiveFilters: () => {
    const { selectedTags, searchQuery } = get();
    return selectedTags.length > 0 || searchQuery.length > 0;
  },
}));

// 辅助函数：过滤和排序功能列表
function filterAndSortFeatures(
  features: Feature[],
  selectedTags: string[],
  searchQuery: string,
  sortBy: 'popular' | 'new' | 'rating' | 'usage'
): Feature[] {
  let filtered = [...features];
  
  // 按标签过滤
  if (selectedTags.length > 0) {
    filtered = filtered.filter(feature =>
      selectedTags.every(tag => feature.tags.includes(tag))
    );
  }
  
  // 按搜索词过滤
  if (searchQuery.trim()) {
    const query = searchQuery.toLowerCase();
    filtered = filtered.filter(feature =>
      feature.title.toLowerCase().includes(query) ||
      feature.description.toLowerCase().includes(query) ||
      feature.tags.some(tag => tag.toLowerCase().includes(query))
    );
  }
  
  // 排序
  filtered.sort((a, b) => {
    switch (sortBy) {
      case 'popular':
        if (a.isPopular && !b.isPopular) return -1;
        if (!a.isPopular && b.isPopular) return 1;
        return b.usageCount - a.usageCount;
      case 'new':
        if (a.isNew && !b.isNew) return -1;
        if (!a.isNew && b.isNew) return 1;
        return b.order - a.order;
      case 'rating':
        return b.rating - a.rating;
      case 'usage':
        return b.usageCount - a.usageCount;
      default:
        return a.order - b.order;
    }
  });
  
  return filtered;
}