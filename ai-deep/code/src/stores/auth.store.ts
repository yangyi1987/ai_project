import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  role: 'user' | 'admin';
  createdAt: string;
}

export interface AuthState {
  // 状态
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  
  // Actions
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  register: (userData: {
    email: string;
    password: string;
    name: string;
  }) => Promise<void>;
  updateProfile: (profileData: Partial<User>) => Promise<void>;
  clearError: () => void;
  
  // Selectors
  getUserName: () => string;
  getUserInitials: () => string;
  isAdmin: () => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      // 初始状态
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      // Actions
      login: async (email: string, password: string) => {
        set({ isLoading: true, error: null });
        
        try {
          // 模拟 API 调用
          await new Promise(resolve => setTimeout(resolve, 1000));
          
          // 模拟成功登录
          const mockUser: User = {
            id: '1',
            email,
            name: '测试用户',
            role: 'user',
            createdAt: new Date().toISOString(),
          };
          
          const mockToken = 'mock-jwt-token';
          
          set({
            user: mockUser,
            token: mockToken,
            isAuthenticated: true,
            isLoading: false,
            error: null,
          });
        } catch (error) {
          set({
            isLoading: false,
            error: error instanceof Error ? error.message : '登录失败',
          });
        }
      },

      logout: () => {
        set({
          user: null,
          token: null,
          isAuthenticated: false,
          error: null,
        });
      },

      register: async (userData) => {
        set({ isLoading: true, error: null });
        
        try {
          // 模拟 API 调用
          await new Promise(resolve => setTimeout(resolve, 1000));
          
          // 模拟成功注册
          const mockUser: User = {
            id: '2',
            email: userData.email,
            name: userData.name,
            role: 'user',
            createdAt: new Date().toISOString(),
          };
          
          const mockToken = 'mock-jwt-token-register';
          
          set({
            user: mockUser,
            token: mockToken,
            isAuthenticated: true,
            isLoading: false,
            error: null,
          });
        } catch (error) {
          set({
            isLoading: false,
            error: error instanceof Error ? error.message : '注册失败',
          });
        }
      },

      updateProfile: async (profileData) => {
        set({ isLoading: true, error: null });
        
        try {
          // 模拟 API 调用
          await new Promise(resolve => setTimeout(resolve, 500));
          
          const currentUser = get().user;
          if (!currentUser) {
            throw new Error('用户未登录');
          }
          
          const updatedUser: User = {
            ...currentUser,
            ...profileData,
          };
          
          set({
            user: updatedUser,
            isLoading: false,
            error: null,
          });
        } catch (error) {
          set({
            isLoading: false,
            error: error instanceof Error ? error.message : '更新失败',
          });
        }
      },

      clearError: () => {
        set({ error: null });
      },

      // Selectors
      getUserName: () => {
        const user = get().user;
        return user?.name || '访客';
      },

      getUserInitials: () => {
        const user = get().user;
        if (!user?.name) return 'U';
        
        return user.name
          .split(' ')
          .map(word => word[0])
          .join('')
          .toUpperCase()
          .slice(0, 2);
      },

      isAdmin: () => {
        const user = get().user;
        return user?.role === 'admin';
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);