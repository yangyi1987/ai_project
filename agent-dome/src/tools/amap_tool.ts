
import { mcpClient } from '../mcp/amap_mcp.js'
import { z } from 'zod'
import { DynamicStructuredTool } from '@langchain/core/tools'

export function createAMapTools(): DynamicStructuredTool[] {
    return mcpClient.tools.map(tool=>(new DynamicStructuredTool({
        name: tool.name,
        description: tool.description,
        schema: tool.inputSchema,
        func: async (args: any)=>{
           try{
            const response: any =  await mcpClient.callTool(tool.name, args)
            return response
           }catch(e){
            return e
           }
        }
    })))
}