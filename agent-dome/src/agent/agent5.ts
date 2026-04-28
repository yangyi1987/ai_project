import { ToolMessage } from '@langchain/core/messages'
import { tool } from '@langchain/core/tools'
import z from 'zod'

const tools = [
    tool(()=>{}, {name: 'get_stock_k_link_data', schema: z.object({ stock: z.string().describe('股票代码')})})
]