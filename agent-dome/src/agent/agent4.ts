import dotenv from 'dotenv'
import { createReactAgent } from 'langchain/agents'
import { ChatDeepSeek } from '@langchain/deepseek'
import { tool } from '@langchain/core/tools'
import { z } from 'zod'
import axios from 'axios'
import { ToolMessage } from '@langchain/core/messages'

dotenv.config()

// 为工具输入定义统一的校验 schema
const stockSchema = z.object({
    stock_code: z.string().describe('股票代码，例如 600519'),
    query: z.string().describe('查询条件，如日K/周K')
})

/**
 * 工具：searchDatabase
 * 功能：根据股票代码与查询条件检索数据库中的K线或基础信息
 * 参数：
 * - stock_code: 股票代码，例如 600519
 * - query: 查询条件，如日K/周K等
 * 返回：查询结果字符串（示例）；生产环境应替换为真实数据库或API调用
 */
export const searchDatabase = tool(
    async (query: z.infer<typeof stockSchema>, _config?: any) => {
        const lmt = 30
        let stock_data: any
        const stock_code = query?.stock_code
        const jQuery351009393786798680459_1760276600534 =()=> (stock_data = data)
        const key = 'jQuery351009393786798680459_1760276600534'
        const result = await axios.get(`https://push2his.eastmoney.com/api/qt/stock/kline/get?cb=${key}&secid=${stock_code}&ut=fa5fd1943c7b386f172d6893dbfba10b&fields1=f1,f2,f3,f4,f5,f6&fields2=f51,f52,f53,f54,f55,f56,f57,f58,f59,f60,f61&klt=101&fqt=1&end=20500101&lmt=${lmt}&_=${Date.now()}`)
        console.log("result", result)
        const data: string = result?.data || ''
        eval(data)
        const kline_list: any[] = stock_data?.data?.klines || []

        const list = kline_list.map(item=>{
            const stock_info = item.split(',')
            const items = {
                交易日: stock_info[0],
                开盘价: stock_info[1],
                收盘价: stock_info[2],
                高位: stock_info[3],
                低位: stock_info[4],
                成交量: stock_info[5],
                成交额: stock_info[6],
                振幅: stock_info[7] + '%',
                涨跌幅: stock_info[8] + '%',
                涨跌额: stock_info[9],
                换手率: stock_info[10] + '%'
            }
            return items
        })
        console.log("list", list)
        return list
    },
    {
        name: 'search_stock_kline',
        description: 'get stock kline data',
        schema: stockSchema
    }
)

const agent = createReactAgent({
    llm: new ChatDeepSeek({
        apiKey: process.env.DEEPSEEK_API_KEY || '',
        modelName: 'deepseek-chat',
        temperature: 0.2
    }),
    tools: [searchDatabase],
    verbose: true
})


agent.invoke('')
