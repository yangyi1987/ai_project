import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ThemeMode = 'light' | 'dark' | 'system';
export type ColorScheme = 'blue' | 'green' | 'purple' | 'orange' | 'red';
export type FontSize = 'small' | 'medium' | 'large';
export type LayoutDensity = 'compact' | 'comfortable' | 'spacious';

export interface ThemeState {
  // 状态
  mode: ThemeMode;
  colorScheme: ColorScheme;
  fontSize: FontSize;
  layoutDensity: LayoutDensity;
  isSidebarCollapsed: boolean;
  isAnimationsEnabled: boolean;
  isHighContrast: boolean;
  isReducedMotion: boolean;
  
  // Actions
  toggleTheme: () => void;
  setThemeMode: (mode: ThemeMode) => void;
  setColorScheme: (scheme: ColorScheme) => void;
  setFontSize: (size: FontSize) => void;
  setLayoutDensity: (density: LayoutDensity) => void;
  toggleSidebar: () => void;
  toggleAnimations: () => void;
  toggleHighContrast: () => void;
  toggleReducedMotion: () => void;
  resetToDefaults: () => void;
  
  // Selectors
  getEffectiveTheme: () => 'light' | 'dark';
  getColorPalette: () => Record<string, string>;
  getFontSizeValue: () => number;
  getLayoutSpacing: () => Record<string, string>;
  isDarkMode: () => boolean;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      // 初始状态
      mode: 'system',
      colorScheme: 'blue',
      fontSize: 'medium',
      layoutDensity: 'comfortable',
      isSidebarCollapsed: false,
      isAnimationsEnabled: true,
      isHighContrast: false,
      isReducedMotion: false,

      // Actions
      toggleTheme: () => {
        const currentMode = get().mode;
        const newMode: ThemeMode = currentMode === 'light' ? 'dark' : 'light';
        set({ mode: newMode });
      },

      setThemeMode: (mode: ThemeMode) => {
        set({ mode });
      },

      setColorScheme: (scheme: ColorScheme) => {
        set({ colorScheme: scheme });
      },

      setFontSize: (size: FontSize) => {
        set({ fontSize: size });
      },

      setLayoutDensity: (density: LayoutDensity) => {
        set({ layoutDensity: density });
      },

      toggleSidebar: () => {
        set(state => ({ isSidebarCollapsed: !state.isSidebarCollapsed }));
      },

      toggleAnimations: () => {
        set(state => ({ isAnimationsEnabled: !state.isAnimationsEnabled }));
      },

      toggleHighContrast: () => {
        set(state => ({ isHighContrast: !state.isHighContrast }));
      },

      toggleReducedMotion: () => {
        set(state => ({ isReducedMotion: !state.isReducedMotion }));
      },

      resetToDefaults: () => {
        set({
          mode: 'system',
          colorScheme: 'blue',
          fontSize: 'medium',
          layoutDensity: 'comfortable',
          isSidebarCollapsed: false,
          isAnimationsEnabled: true,
          isHighContrast: false,
          isReducedMotion: false,
        });
      },

      // Selectors
      getEffectiveTheme: () => {
        const { mode } = get();
        
        if (mode === 'system') {
          // 检测系统主题偏好
          if (typeof window !== 'undefined' && window.matchMedia) {
            return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
          }
          return 'light';
        }
        
        return mode;
      },

      getColorPalette: () => {
        const { colorScheme, isHighContrast } = get();
        
        // 基础颜色方案
        const schemes: Record<ColorScheme, Record<string, string>> = {
          blue: {
            primary: '#3B82F6',
            secondary: '#1D4ED8',
            accent: '#60A5FA',
            background: '#F8FAFC',
            surface: '#FFFFFF',
            text: '#1E293B',
            textSecondary: '#64748B',
          },
          green: {
            primary: '#10B981',
            secondary: '#059669',
            accent: '#34D399',
            background: '#F0FDF4',
            surface: '#FFFFFF',
            text: '#064E3B',
            textSecondary: '#047857',
          },
          purple: {
            primary: '#8B5CF6',
            secondary: '#7C3AED',
            accent: '#A78BFA',
            background: '#FAF5FF',
            surface: '#FFFFFF',
            text: '#4C1D95',
            textSecondary: '#6D28D9',
          },
          orange: {
            primary: '#F59E0B',
            secondary: '#D97706',
            accent: '#FBBF24',
            background: '#FFFBEB',
            surface: '#FFFFFF',
            text: '#78350F',
            textSecondary: '#B45309',
          },
          red: {
            primary: '#EF4444',
            secondary: '#DC2626',
            accent: '#F87171',
            background: '#FEF2F2',
            surface: '#FFFFFF',
            text: '#7F1D1D',
            textSecondary: '#B91C1C',
          },
        };
        
        let palette = schemes[colorScheme];
        
        // 高对比度调整
        if (isHighContrast) {
          palette = {
            ...palette,
            primary: '#000000',
            secondary: '#333333',
            accent: '#666666',
            background: '#FFFFFF',
            surface: '#F0F0F0',
            text: '#000000',
            textSecondary: '#333333',
          };
        }
        
        // 暗色模式调整
        const isDark = get().isDarkMode();
        if (isDark) {
          palette = {
            ...palette,
            background: '#1E293B',
            surface: '#334155',
            text: '#F1F5F9',
            textSecondary: '#94A3B8',
          };
        }
        
        return palette;
      },

      getFontSizeValue: () => {
        const { fontSize } = get();
        const sizes: Record<FontSize, number> = {
          small: 14,
          medium: 16,
          large: 18,
        };
        return sizes[fontSize];
      },

      getLayoutSpacing: () => {
        const { layoutDensity } = get();
        const spacing: Record<LayoutDensity, Record<string, string>> = {
          compact: {
            padding: '0.5rem',
            margin: '0.25rem',
            gap: '0.5rem',
            borderRadius: '0.25rem',
          },
          comfortable: {
            padding: '1rem',
            margin: '0.5rem',
            gap: '1rem',
            borderRadius: '0.5rem',
          },
          spacious: {
            padding: '1.5rem',
            margin: '1rem',
            gap: '1.5rem',
            borderRadius: '0.75rem',
          },
        };
        return spacing[layoutDensity];
      },

      isDarkMode: () => {
        return get().getEffectiveTheme() === 'dark';
      },
    }),
    {
      name: 'theme-storage',
      partialize: (state) => ({
        mode: state.mode,
        colorScheme: state.colorScheme,
        fontSize: state.fontSize,
        layoutDensity: state.layoutDensity,
        isSidebarCollapsed: state.isSidebarCollapsed,
        isAnimationsEnabled: state.isAnimationsEnabled,
        isHighContrast: state.isHighContrast,
        isReducedMotion: state.isReducedMotion,
      }),
    }
  )
);