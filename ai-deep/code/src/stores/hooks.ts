/**
 * 自定义 hooks 集合
 * 提供组合 store 状态和逻辑的便捷 hooks
 */

import { useAuthStore, type User } from './auth.store';
import { useHomeStore, type HomeStats, type HomeBanner } from './home.store';
import { useFeaturesStore, type Feature } from './features.store';
import { useReviewsStore, type Review, type ReviewStats } from './reviews.store';
import { useThemeStore, type ThemeMode, type ColorScheme } from './theme.store';

// ==================== 认证相关 hooks ====================

/**
 * 获取当前用户信息的 hook
 */
export const useCurrentUser = () => {
  const user = useAuthStore(state => state.user);
  const getUserName = useAuthStore(state => state.getUserName);
  const getUserInitials = useAuthStore(state => state.getUserInitials);
  const isAdmin = useAuthStore(state => state.isAdmin);
  
  return {
    user,
    name: getUserName(),
    initials: getUserInitials(),
    isAdmin: isAdmin(),
    isAuthenticated: !!user,
  };
};

/**
 * 认证状态管理的 hook
 */
export const useAuth = () => {
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const isLoading = useAuthStore(state => state.isLoading);
  const error = useAuthStore(state => state.error);
  const login = useAuthStore(state => state.login);
  const logout = useAuthStore(state => state.logout);
  const register = useAuthStore(state => state.register);
  const updateProfile = useAuthStore(state => state.updateProfile);
  const clearError = useAuthStore(state => state.clearError);
  
  return {
    isAuthenticated,
    isLoading,
    error,
    login,
    logout,
    register,
    updateProfile,
    clearError,
  };
};

// ==================== 首页相关 hooks ====================

/**
 * 首页数据管理的 hook
 */
export const useHomeData = () => {
  const stats = useHomeStore(state => state.stats);
  const banners = useHomeStore(state => state.banners);
  const isLoading = useHomeStore(state => state.isLoading);
  const error = useHomeStore(state => state.error);
  const lastUpdated = useHomeStore(state => state.lastUpdated);
  const loadHomeData = useHomeStore(state => state.loadHomeData);
  const refreshStats = useHomeStore(state => state.refreshStats);
  const getActiveBanners = useHomeStore(state => state.getActiveBanners);
  const getStatsPercentage = useHomeStore(state => state.getStatsPercentage);
  const isLoadingComplete = useHomeStore(state => state.isLoadingComplete);
  
  return {
    stats,
    banners,
    activeBanners: getActiveBanners(),
    isLoading,
    isLoadingComplete: isLoadingComplete(),
    error,
    lastUpdated,
    loadHomeData,
    refreshStats,
    getStatsPercentage,
  };
};

// ==================== 功能相关 hooks ====================

/**
 * 功能列表管理的 hook
 */
export const useFeatures = () => {
  const features = useFeaturesStore(state => state.features);
  const filteredFeatures = useFeaturesStore(state => state.filteredFeatures);
  const selectedTags = useFeaturesStore(state => state.selectedTags);
  const searchQuery = useFeaturesStore(state => state.searchQuery);
  const sortBy = useFeaturesStore(state => state.sortBy);
  const isLoading = useFeaturesStore(state => state.isLoading);
  const error = useFeaturesStore(state => state.error);
  const loadFeatures = useFeaturesStore(state => state.loadFeatures);
  const toggleTag = useFeaturesStore(state => state.toggleTag);
  const setSearchQuery = useFeaturesStore(state => state.setSearchQuery);
  const setSortBy = useFeaturesStore(state => state.setSortBy);
  const incrementUsage = useFeaturesStore(state => state.incrementUsage);
  const clearFilters = useFeaturesStore(state => state.clearFilters);
  const getAllTags = useFeaturesStore(state => state.getAllTags);
  const getPopularFeatures = useFeaturesStore(state => state.getPopularFeatures);
  const getNewFeatures = useFeaturesStore(state => state.getNewFeatures);
  const getFilteredCount = useFeaturesStore(state => state.getFilteredCount);
  const hasActiveFilters = useFeaturesStore(state => state.hasActiveFilters);
  
  return {
    features,
    filteredFeatures,
    selectedTags,
    searchQuery,
    sortBy,
    isLoading,
    error,
    loadFeatures,
    toggleTag,
    setSearchQuery,
    setSortBy,
    incrementUsage,
    clearFilters,
    allTags: getAllTags(),
    popularFeatures: getPopularFeatures(),
    newFeatures: getNewFeatures(),
    filteredCount: getFilteredCount(),
    hasActiveFilters: hasActiveFilters(),
  };
};

/**
 * 单个功能管理的 hook
 */
export const useFeature = (featureId: string) => {
  const features = useFeaturesStore(state => state.features);
  const incrementUsage = useFeaturesStore(state => state.incrementUsage);
  
  const feature = features.find(f => f.id === featureId);
  
  const useFeature = () => {
    if (!feature) return null;
    
    return {
      ...feature,
      use: () => incrementUsage(featureId),
    };
  };
  
  return useFeature();
};

// ==================== 评价相关 hooks ====================

/**
 * 评价数据管理的 hook
 */
export const useReviews = () => {
  const reviews = useReviewsStore(state => state.reviews);
  const stats = useReviewsStore(state => state.stats);
  const isLoading = useReviewsStore(state => state.isLoading);
  const error = useReviewsStore(state => state.error);
  const sortBy = useReviewsStore(state => state.sortBy);
  const filterByRating = useReviewsStore(state => state.filterByRating);
  const searchQuery = useReviewsStore(state => state.searchQuery);
  const loadReviews = useReviewsStore(state => state.loadReviews);
  const addReview = useReviewsStore(state => state.addReview);
  const markHelpful = useReviewsStore(state => state.markHelpful);
  const setSortBy = useReviewsStore(state => state.setSortBy);
  const setFilterByRating = useReviewsStore(state => state.setFilterByRating);
  const setSearchQuery = useReviewsStore(state => state.setSearchQuery);
  const clearFilters = useReviewsStore(state => state.clearFilters);
  const getFilteredReviews = useReviewsStore(state => state.getFilteredReviews);
  const getAverageRating = useReviewsStore(state => state.getAverageRating);
  const getRecentReviews = useReviewsStore(state => state.getRecentReviews);
  const getTopReviews = useReviewsStore(state => state.getTopReviews);
  const getReviewsByFeature = useReviewsStore(state => state.getReviewsByFeature);
  const hasReviews = useReviewsStore(state => state.hasReviews);
  
  return {
    reviews,
    filteredReviews: getFilteredReviews(),
    stats,
    isLoading,
    error,
    sortBy,
    filterByRating,
    searchQuery,
    loadReviews,
    addReview,
    markHelpful,
    setSortBy,
    setFilterByRating,
    setSearchQuery,
    clearFilters,
    averageRating: getAverageRating(),
    recentReviews: getRecentReviews(),
    topReviews: getTopReviews(),
    getReviewsByFeature,
    hasReviews: hasReviews(),
  };
};

// ==================== 主题相关 hooks ====================

/**
 * 主题管理的 hook
 */
export const useTheme = () => {
  const mode = useThemeStore(state => state.mode);
  const colorScheme = useThemeStore(state => state.colorScheme);
  const fontSize = useThemeStore(state => state.fontSize);
  const layoutDensity = useThemeStore(state => state.layoutDensity);
  const isSidebarCollapsed = useThemeStore(state => state.isSidebarCollapsed);
  const isAnimationsEnabled = useThemeStore(state => state.isAnimationsEnabled);
  const isHighContrast = useThemeStore(state => state.isHighContrast);
  const isReducedMotion = useThemeStore(state => state.isReducedMotion);
  const toggleTheme = useThemeStore(state => state.toggleTheme);
  const setThemeMode = useThemeStore(state => state.setThemeMode);
  const setColorScheme = useThemeStore(state => state.setColorScheme);
  const setFontSize = useThemeStore(state => state.setFontSize);
  const setLayoutDensity = useThemeStore(state => state.setLayoutDensity);
  const toggleSidebar = useThemeStore(state => state.toggleSidebar);
  const toggleAnimations = useThemeStore(state => state.toggleAnimations);
  const toggleHighContrast = useThemeStore(state => state.toggleHighContrast);
  const toggleReducedMotion = useThemeStore(state => state.toggleReducedMotion);
  const resetToDefaults = useThemeStore(state => state.resetToDefaults);
  const getEffectiveTheme = useThemeStore(state => state.getEffectiveTheme);
  const getColorPalette = useThemeStore(state => state.getColorPalette);
  const getFontSizeValue = useThemeStore(state => state.getFontSizeValue);
  const getLayoutSpacing = useThemeStore(state => state.getLayoutSpacing);
  const isDarkMode = useThemeStore(state => state.isDarkMode);
  
  return {
    mode,
    colorScheme,
    fontSize,
    layoutDensity,
    isSidebarCollapsed,
    isAnimationsEnabled,
    isHighContrast,
    isReducedMotion,
    toggleTheme,
    setThemeMode,
    setColorScheme,
    setFontSize,
    setLayoutDensity,
    toggleSidebar,
    toggleAnimations,
    toggleHighContrast,
    toggleReducedMotion,
    resetToDefaults,
    effectiveTheme: getEffectiveTheme(),
    colorPalette: getColorPalette(),
    fontSizeValue: getFontSizeValue(),
    layoutSpacing: getLayoutSpacing(),
    isDark: isDarkMode(),
  };
};

// ==================== 组合 hooks ====================

/**
 * 首页所有数据的组合 hook
 */
export const useHomePage = () => {
  const auth = useCurrentUser();
  const homeData = useHomeData();
  const features = useFeatures();
  const reviews = useReviews();
  const theme = useTheme();
  
  const isLoading = homeData.isLoading || features.isLoading || reviews.isLoading;
  
  return {
    auth,
    homeData,
    features,
    reviews,
    theme,
    isLoading,
    isReady: !isLoading && homeData.isLoadingComplete && features.features.length > 0,
  };
};

/**
 * 初始化应用数据的 hook
 */
export const useAppInitializer = () => {
  const loadHomeData = useHomeStore(state => state.loadHomeData);
  const loadFeatures = useFeaturesStore(state => state.loadFeatures);
  const loadReviews = useReviewsStore(state => state.loadReviews);
  
  const initializeApp = async () => {
    try {
      await Promise.all([
        loadHomeData(),
        loadFeatures(),
        loadReviews(),
      ]);
    } catch (error) {
      console.error('初始化应用数据失败:', error);
    }
  };
  
  return { initializeApp };
};

// ==================== 类型导出 ====================

export type {
  User,
  HomeStats,
  HomeBanner,
  Feature,
  Review,
  ReviewStats,
  ThemeMode,
  ColorScheme,
};