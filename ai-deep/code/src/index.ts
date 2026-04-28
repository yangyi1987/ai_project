/**
 * AI Deep 平台 - 主入口文件
 */

// 导出所有 API 相关功能
export * from './api';
export * from './types';
export * from './mocks';
export * from './hooks';

// 默认导出
import { homeApi } from './api/home';
import { useHome } from './hooks/useHome';

export default {
  api: {
    home: homeApi
  },
  hooks: {
    useHome
  }
};