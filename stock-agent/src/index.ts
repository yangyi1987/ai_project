import dotenv from 'dotenv';
import { StockAgent } from './agents/stock_agent';

// 加载环境变量
dotenv.config();

/**
 * 主函数 - 程序入口点
 */
async function main() {
  try {
    // 获取OpenAI API密钥
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error('未找到OPENAI_API_KEY环境变量，请在.env文件中设置');
    }

    // 创建股票分析代理
    const stockAgent = new StockAgent(apiKey);
    
    // 示例股票数据 (这里使用模拟数据，实际应用中应从API获取)
    const stockData = {
      symbol: 'AAPL',
      data: `
公司名称: 苹果公司 (Apple Inc.)
股票代码: AAPL
当前价格: 178.72美元
市值: 2.78万亿美元
52周最高: 199.62美元
52周最低: 124.17美元
市盈率(TTM): 29.45
每股收益(TTM): 6.07美元
股息收益率: 0.54%

最近季度财务数据:
- 营收: 817.97亿美元
- 净利润: 233.43亿美元
- 毛利率: 46.14%
- 营业利润率: 30.11%

技术指标:
- RSI(14): 58.24
- MACD(12,26,9): 1.25
- 50日均线: 175.34
- 200日均线: 168.92
      `
    };

    // 用户问题
    const userQuestion = '请分析苹果公司的股票表现，并评估其投资价值';

    console.log('正在分析股票...');
    
    // 调用股票分析
    const analysis = await stockAgent.analyzeStock(userQuestion, stockData.data);
    
    console.log('\n===== 股票分析结果 =====');
    console.log(`股票: ${stockData.symbol}`);
    console.log(`问题: ${userQuestion}`);
    console.log('\n分析:');
    console.log(analysis);

    // 示例：批量分析多支股票
    const multipleStocks = [
      stockData,
      {
        symbol: 'MSFT',
        data: `
公司名称: 微软公司 (Microsoft Corporation)
股票代码: MSFT
当前价格: 337.22美元
市值: 2.51万亿美元
52周最高: 366.78美元
52周最低: 219.35美元
市盈率(TTM): 32.68
每股收益(TTM): 10.32美元
股息收益率: 0.82%

最近季度财务数据:
- 营收: 521.49亿美元
- 净利润: 183.94亿美元
- 毛利率: 69.74%
- 营业利润率: 41.77%

技术指标:
- RSI(14): 62.17
- MACD(12,26,9): 2.34
- 50日均线: 332.56
- 200日均线: 310.78
        `
      }
    ];

    // 如果需要批量分析，可以取消下面的注释
    /*
    console.log('\n\n===== 批量分析多支股票 =====');
    const multiAnalysis = await stockAgent.analyzeMultipleStocks(
      '评估这些公司的财务健康状况和增长前景',
      multipleStocks
    );

    multiAnalysis.forEach(result => {
      console.log(`\n----- ${result.symbol} 分析 -----`);
      console.log(result.analysis);
    });
    */

  } catch (error) {
    console.error('程序执行出错:', error);
    process.exit(1);
  }
}

// 执行主函数
main();