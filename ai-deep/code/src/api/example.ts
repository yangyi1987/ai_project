/**
 * API 使用示例
 */

import { homeApi } from './home';
import { useHome, useSubmitTestimonial } from '../hooks/useHome';

/**
 * 示例 1: 直接使用 API 服务
 */
async function exampleDirectApiUsage() {
  try {
    // 获取首页数据
    const homeData = await homeApi.getHomeData(true); // 使用 mock 数据
    console.log('首页数据:', homeData);

    // 获取用户评价
    const testimonials = await homeApi.getTestimonials(
      { page: 1, pageSize: 5 },
      true // 使用 mock 数据
    );
    console.log('用户评价:', testimonials);

    // 获取统计数据
    const statistics = await homeApi.getStatistics(true);
    console.log('统计数据:', statistics);

    // 提交用户评价
    const newTestimonial = await homeApi.submitTestimonial(
      {
        user: {
          name: '测试用户',
          avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=test',
          role: '测试工程师'
        },
        content: '这是一个测试评价',
        rating: 5,
        project: '测试项目'
      },
      true
    );
    console.log('提交的评价:', newTestimonial);

  } catch (error) {
    console.error('API 调用失败:', error);
  }
}

/**
 * 示例 2: 在 React 组件中使用 hooks
 */
function ExampleComponent() {
  // 使用组合 hook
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

  // 或者使用单独的 hooks
  const { data: homeData2, isLoading: isLoading2 } = useHome();
  const { data: testimonials2 } = useTestimonials({ page: 1, pageSize: 6 });
  const { mutate: submitTestimonial2 } = useSubmitTestimonial();

  if (isLoading) {
    return <div>加载中...</div>;
  }

  if (isError) {
    return <div>错误: {error?.message}</div>;
  }

  const handleSubmitTestimonial = () => {
    submitTestimonial({
      user: {
        name: '新用户',
        avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=newuser',
        role: '开发者'
      },
      content: '这个平台很棒！',
      rating: 5,
      project: '我的项目'
    });
  };

  return (
    <div>
      <h1>欢迎, {homeData?.userInfo.name}</h1>
      
      <div>
        <h2>特色功能</h2>
        {homeData?.features.map(feature => (
          <div key={feature.id}>
            <h3>{feature.title}</h3>
            <p>{feature.description}</p>
          </div>
        ))}
      </div>

      <div>
        <h2>统计数据</h2>
        {statistics?.map(stat => (
          <div key={stat.id}>
            <span>{stat.label}: {stat.value}{stat.unit}</span>
            <span> ({stat.change > 0 ? '+' : ''}{stat.change}%)</span>
          </div>
        ))}
      </div>

      <div>
        <h2>用户评价</h2>
        {testimonials?.items.map(testimonial => (
          <div key={testimonial.id}>
            <p>{testimonial.content}</p>
            <small>— {testimonial.user.name}, {testimonial.user.role}</small>
          </div>
        ))}
      </div>

      <button 
        onClick={handleSubmitTestimonial}
        disabled={isSubmittingTestimonial}
      >
        {isSubmittingTestimonial ? '提交中...' : '提交评价'}
      </button>

      <button onClick={refetch}>刷新数据</button>
    </div>
  );
}

/**
 * 示例 3: 批量获取数据
 */
async function exampleBatchData() {
  try {
    const batchData = await homeApi.getHomeDataBatch(true);
    console.log('批量数据:', batchData);
  } catch (error) {
    console.error('批量获取失败:', error);
  }
}

/**
 * 示例 4: 错误处理
 */
async function exampleErrorHandling() {
  try {
    // 这里会触发模拟错误
    const data = await homeApi.getHomeData(true);
  } catch (error: any) {
    if (error.success === false) {
      console.error('API 错误:', error.error.code, error.error.message);
      
      // 根据错误码处理不同的错误
      switch (error.error.code) {
        case 'NETWORK_ERROR':
          console.error('网络错误，请检查连接');
          break;
        case 'HTTP_404':
          console.error('资源不存在');
          break;
        case 'HTTP_500':
          console.error('服务器错误');
          break;
        default:
          console.error('未知错误');
      }
    }
  }
}

// 运行示例
exampleDirectApiUsage();
exampleBatchData();
exampleErrorHandling();

export {
  exampleDirectApiUsage,
  ExampleComponent,
  exampleBatchData,
  exampleErrorHandling
};