# AI Deep 平台 - API 层设计

## 项目结构

```
src/
├── api/
│   ├── index.ts          # API 层导出文件
│   ├── client.ts         # API 客户端配置
│   └── home.ts           # 首页 API 服务
├── types/
│   ├── index.ts          # 类型定义导出
│   └── home.ts           # 首页相关 DTO 类型
├── mocks/
│   ├── index.ts          # Mock 数据导出
│   └── home.ts           # 首页 Mock 数据生成
├── hooks/
│   ├── index.ts          # Hooks 导出
│   └── useHome.ts        # 首页 React Query hooks
└── index.ts              # 主入口文件
```

## 快速开始

### 安装依赖

```bash
npm install axios @tanstack/react-query
```

### 基本使用

#### 1. 直接使用 API 服务

```typescript
import { homeApi } from './api';

// 获取首页数据
const homeData = await homeApi.getHomeData(true); // true 表示使用 mock 数据

// 获取用户评价
const testimonials = await homeApi.getTestimonials(
  { page: 1, pageSize: 5 },
  true
);

// 提交用户评价
const newTestimonial = await homeApi.submitTestimonial({
  user: {
    name: '测试用户',
    avatar: 'https://example.com/avatar.jpg',
    role: '开发者'
  },
  content: '这个平台很棒！',
  rating: 5,
  project: '测试项目'
}, true);
```

#### 2. 在 React 组件中使用 Hooks

```typescript
import { useHome } from './hooks/useHome';

function HomePage() {
  const {
    homeData,
    testimonials,
    statistics,
    isLoading,
    isError,
    error,
    refetch,
    submitTestimonial,
    isSubmittingTestimonial
  } = useHome();

  if (isLoading) return <div>加载中...</div>;
  if (isError) return <div>错误: {error?.message}</div>;

  return (
    <div>
      <h1>欢迎, {homeData?.userInfo.name}</h1>
      {/* 渲染其他内容 */}
    </div>
  );
}
```

#### 3. 使用单独的 Hooks

```typescript
import { useHomeData, useTestimonials, useSubmitTestimonial } from './hooks/useHome';

function HomeComponent() {
  const { data: homeData, isLoading } = useHomeData();
  const { data: testimonials } = useTestimonials({ page: 1, pageSize: 6 });
  const { mutate: submitTestimonial } = useSubmitTestimonial();

  // 使用数据...
}
```

## API 客户端配置

### 创建自定义 API 客户端

```typescript
import { createApiClient } from './api/client';

const customApiClient = createApiClient({
  baseURL: 'https://api.example.com',
  timeout: 15000,
  headers: {
    'X-Custom-Header': 'value'
  }
});
```

### 错误处理

```typescript
try {
  const data = await homeApi.getHomeData();
} catch (error: any) {
  if (error.success === false) {
    console.error('API 错误:', error.error.code, error.error.message);
    
    switch (error.error.code) {
      case 'NETWORK_ERROR':
        // 处理网络错误
        break;
      case 'HTTP_404':
        // 处理资源不存在
        break;
      case 'HTTP_500':
        // 处理服务器错误
        break;
      default:
        // 处理其他错误
    }
  }
}
```

## Mock 数据

### 生成 Mock 数据

```typescript
import { generateHomeData, generateTestimonials, generateStatistics } from './mocks/home';

// 生成完整的首页数据
const homeData = generateHomeData();

// 生成用户评价
const testimonials = generateTestimonials();

// 生成统计数据
const statistics = generateStatistics();
```

### 模拟 API 延迟和错误

```typescript
import { simulateApiDelay, simulateApiError } from './mocks/home';

// 模拟 300-1000ms 的延迟
await simulateApiDelay();

// 模拟 API 错误（10% 概率）
if (simulateApiError(0.1)) {
  throw new Error('模拟 API 错误');
}
```

## React Query 集成

### Query Keys

```typescript
import { HOME_QUERY_KEYS } from './hooks/useHome';

// 预取数据
await queryClient.prefetchQuery({
  queryKey: HOME_QUERY_KEYS.homeData(),
  queryFn: () => homeApi.getHomeData(),
});

// 使查询失效
queryClient.invalidateQueries({ queryKey: HOME_QUERY_KEYS.homeData() });
```

### 预取数据

```typescript
import { prefetchHomeData, prefetchTestimonials } from './hooks/useHome';

// 在路由加载器中预取数据
export async function loader({ queryClient }: any) {
  await Promise.all([
    prefetchHomeData(queryClient),
    prefetchTestimonials(queryClient, { page: 1, pageSize: 6 })
  ]);
  return null;
}
```

## 类型定义

### 主要类型

```typescript
import type {
  UserInfo,          // 用户信息
  Feature,           // 特色功能
  Testimonial,       // 用户评价
  Statistic,         // 统计数据
  HomeDataResponse,  // 首页数据响应
  ApiResponse,       // API 响应包装
  ApiErrorResponse,  // API 错误响应
  PaginationParams,  // 分页参数
  PaginatedResponse  // 分页响应
} from './types/home';
```

## 开发环境配置

### 使用 Mock 数据

在开发环境中，可以通过传递 `useMock: true` 参数来使用 Mock 数据：

```typescript
// 开发环境使用 Mock 数据
const useMock = process.env.NODE_ENV === 'development';

const data = await homeApi.getHomeData(useMock);
```

### 环境变量配置

创建 `.env` 文件：

```env
VITE_API_BASE_URL=http://localhost:3000/api
VITE_API_TIMEOUT=10000
VITE_USE_MOCK=true
```

在代码中使用：

```typescript
const apiClient = createApiClient({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: parseInt(import.meta.env.VITE_API_TIMEOUT || '10000')
});
```

## 最佳实践

1. **错误处理**: 始终使用 try-catch 包装 API 调用
2. **类型安全**: 充分利用 TypeScript 类型检查
3. **缓存策略**: 根据数据更新频率设置合理的 staleTime 和 gcTime
4. **性能优化**: 使用批量请求减少网络请求次数
5. **开发体验**: 在开发环境中使用 Mock 数据，避免依赖后端服务

## 扩展 API

要添加新的 API 端点：

1. 在 `src/types/` 中添加新的 DTO 类型
2. 在 `src/mocks/` 中添加 Mock 数据生成函数
3. 在 `src/api/` 中添加新的 API 服务文件
4. 在 `src/hooks/` 中添加对应的 React Query hooks
5. 更新 `src/api/index.ts` 导出新功能