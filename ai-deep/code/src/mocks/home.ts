/**
 * 首页 mock 数据生成函数
 */
import { 
  UserInfo, 
  Feature, 
  Testimonial, 
  Statistic, 
  HomeDataResponse 
} from '../types/home';

/**
 * 生成随机 ID
 */
const generateId = (): string => {
  return Math.random().toString(36).substring(2, 9);
};

/**
 * 生成随机日期（最近 30 天内）
 */
const generateRandomDate = (): string => {
  const now = new Date();
  const daysAgo = Math.floor(Math.random() * 30);
  const date = new Date(now);
  date.setDate(now.getDate() - daysAgo);
  return date.toISOString().split('T')[0];
};

/**
 * 生成用户信息 mock 数据
 */
export const generateUserInfo = (): UserInfo => {
  return {
    id: generateId(),
    name: '张明',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=zhangming',
    role: '高级前端工程师',
    bio: '专注于 React 和 TypeScript 开发，热爱开源项目，喜欢探索新技术。',
    joinDate: '2023-01-15',
    stats: {
      projects: 24,
      followers: 156,
      following: 89
    }
  };
};

/**
 * 生成特色功能 mock 数据
 */
export const generateFeatures = (): Feature[] => {
  const features: Feature[] = [
    {
      id: generateId(),
      title: '智能代码生成',
      description: '基于 AI 的代码自动生成工具，支持多种编程语言和框架',
      icon: '💻',
      color: '#4F46E5',
      link: '/features/code-generation',
      stats: {
        users: 1250,
        rating: 4.8
      }
    },
    {
      id: generateId(),
      title: '实时协作编辑',
      description: '多人实时协作的代码编辑器，支持团队协作开发',
      icon: '👥',
      color: '#10B981',
      link: '/features/collaboration',
      stats: {
        users: 890,
        rating: 4.7
      }
    },
    {
      id: generateId(),
      title: '代码质量分析',
      description: '自动检测代码质量问题，提供优化建议和最佳实践',
      icon: '🔍',
      color: '#F59E0B',
      link: '/features/code-analysis',
      stats: {
        users: 1100,
        rating: 4.9
      }
    },
    {
      id: generateId(),
      title: '项目模板库',
      description: '丰富的项目模板，快速启动新项目，支持自定义模板',
      icon: '📁',
      color: '#EF4444',
      link: '/features/templates',
      stats: {
        users: 750,
        rating: 4.6
      }
    },
    {
      id: generateId(),
      title: '部署自动化',
      description: '一键部署到多种云平台，支持 CI/CD 流水线',
      icon: '🚀',
      color: '#8B5CF6',
      link: '/features/deployment',
      stats: {
        users: 620,
        rating: 4.5
      }
    },
    {
      id: generateId(),
      title: '性能监控',
      description: '实时监控应用性能，提供详细的性能报告和分析',
      icon: '📊',
      color: '#06B6D4',
      link: '/features/monitoring',
      stats: {
        users: 480,
        rating: 4.4
      }
    }
  ];

  return features;
};

/**
 * 生成用户评价 mock 数据
 */
export const generateTestimonials = (): Testimonial[] => {
  const users = [
    { name: '王小红', role: '全栈工程师', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=wangxiaohong' },
    { name: '李强', role: '技术总监', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=liqiang' },
    { name: '赵敏', role: '产品经理', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=zhaomin' },
    { name: '刘伟', role: '前端开发', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=liuwei' },
    { name: '陈静', role: 'UI设计师', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=chenjing' },
    { name: '孙浩', role: '后端工程师', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=sunhao' }
  ];

  const contents = [
    '这个平台的代码生成功能太强大了，大大提高了我们的开发效率！',
    '实时协作功能让团队开发变得更加顺畅，减少了沟通成本。',
    '代码质量分析工具帮助我们发现了许多潜在的问题，提升了代码质量。',
    '项目模板库非常实用，让我们能够快速启动新项目，节省了大量时间。',
    '部署自动化功能让我们的发布流程变得更加简单和可靠。',
    '性能监控工具提供了详细的数据，帮助我们优化了应用性能。'
  ];

  const projects = [
    '电商平台项目',
    '企业管理系统',
    '移动应用开发',
    '数据可视化平台',
    '社交网络应用',
    '在线教育平台'
  ];

  return users.map((user, index) => ({
    id: generateId(),
    user,
    content: contents[index],
    rating: 4.5 + Math.random() * 0.5, // 4.5-5.0 之间的评分
    date: generateRandomDate(),
    project: projects[index]
  }));
};

/**
 * 生成统计数据 mock 数据
 */
export const generateStatistics = (): Statistic[] => {
  return [
    {
      id: generateId(),
      label: '活跃用户',
      value: 12500,
      unit: '人',
      change: 12.5,
      trend: 'up',
      icon: '👥'
    },
    {
      id: generateId(),
      label: '项目总数',
      value: 3560,
      unit: '个',
      change: 8.3,
      trend: 'up',
      icon: '📁'
    },
    {
      id: generateId(),
      label: '代码生成量',
      value: 89200,
      unit: '行',
      change: 15.2,
      trend: 'up',
      icon: '💻'
    },
    {
      id: generateId(),
      label: '平均响应时间',
      value: 120,
      unit: 'ms',
      change: -5.3,
      trend: 'down',
      icon: '⚡'
    },
    {
      id: generateId(),
      label: '用户满意度',
      value: 96.5,
      unit: '%',
      change: 2.1,
      trend: 'up',
      icon: '⭐'
    },
    {
      id: generateId(),
      label: 'API 调用次数',
      value: 245000,
      unit: '次',
      change: 18.7,
      trend: 'up',
      icon: '📊'
    }
  ];
};

/**
 * 生成完整的首页数据
 */
export const generateHomeData = (): HomeDataResponse => {
  return {
    userInfo: generateUserInfo(),
    features: generateFeatures(),
    testimonials: generateTestimonials(),
    statistics: generateStatistics(),
    lastUpdated: new Date().toISOString()
  };
};

/**
 * 模拟 API 延迟
 */
export const simulateApiDelay = (min: number = 300, max: number = 1000): Promise<void> => {
  const delay = Math.random() * (max - min) + min;
  return new Promise(resolve => setTimeout(resolve, delay));
};

/**
 * 模拟 API 错误
 */
export const simulateApiError = (errorRate: number = 0.1): boolean => {
  return Math.random() < errorRate;
};