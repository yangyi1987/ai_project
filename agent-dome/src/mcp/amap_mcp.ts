import dotenv from 'dotenv'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import {
  ListToolsResultSchema,
  CallToolResultSchema,
  type Tool,
} from '@modelcontextprotocol/sdk/types.js'
import { id } from 'zod/v4/locales'

// 加载 .env，确保 AMAP_MAPS_API_KEY 可用
dotenv.config()

/**
 * MCP 客户端：通过 stdio 启动 AMap MCP Server 并进行工具调用
 */
export class AMAPMCPClient {
  private static instance: AMAPMCPClient | null = null
  private client: Client | null = null
  private transport: StdioClientTransport | null = null
  private connected = false
  public tools: any[] = []

  private constructor() {}

  static getInstance(): AMAPMCPClient {
    if (!AMAPMCPClient.instance) {
      AMAPMCPClient.instance = new AMAPMCPClient()
    }
    return AMAPMCPClient.instance
  }

  /**
   * 启动 AMap MCP Server 并建立连接
   * 依赖：安装了包 @amap/amap-maps-mcp-server；.env 中配置 AMAP_MAPS_API_KEY
   */
  async connectAmapServer(): Promise<void> {
    if (this.connected) return

    if (!process.env.AMAP_MAPS_API_KEY) {
      console.error('AMAP_MAPS_API_KEY 未配置，请在 .env 文件中添加')
      throw new Error('AMAP_MAPS_API_KEY 未配置，请在 .env 文件中添加')
    }

    if (!this.transport) {
      this.transport = new StdioClientTransport({
        command: 'npx',
        args: ['-y', '@amap/amap-maps-mcp-server'],
        env: { AMAP_MAPS_API_KEY: process.env.AMAP_MAPS_API_KEY ?? '' },
        stderr: 'pipe',
      })
    }

    if (!this.client) {
      this.client = new Client(
        { name: 'agent-dome-mcp-client', version: '1.0.0' },
        { capabilities: {} }
      )
    }

      await this.client!.connect(this.transport!)
      this.connected = true

      const toolsInfo = await this.listTools()

      toolsInfo.forEach(tool=>{
        this.tools.push({
          name: tool.name,
          description: tool.description,
          inputSchema: tool.inputSchema as Tool['inputSchema'],
        })
      })
      // const toolNames = (toolsInfo as Tool[]).map(t => `方法：${t.name}\n描述：${t.description}\n inputSchema：${JSON.stringify(t.inputSchema)}`).join('\n\n')

      // this.c
      // console.log(`已连接 MCP Server，可用工具: ${toolNames}`)
  }

  /** 列出 MCP Server 暴露的工具 */
  async listTools(): Promise<Tool[]> {
    if (!this.client) throw new Error('MCP 客户端未连接')
    const resp = await this.client.request({ method: 'tools/list' }, ListToolsResultSchema)
    return resp.tools as Tool[]
  }

  /**
   * 调用指定工具
   * @param name 工具名（例如 'geocode' / 'reverse_geocode'，以实际服务为准）
   * @param args 工具参数对象（需符合该工具的 JSON schema）
   */
  async callTool<T = unknown>(name: string, args: Record<string, any>): Promise<T> {
    if (!this.client) throw new Error('MCP 客户端未连接')

    const resp = await this.client.callTool({
            name,
            arguments: args,
        },
        CallToolResultSchema
    )

    const content = (resp as any)?.content
    if (Array.isArray(content)) {
      const text = content.map((c: any) => c?.text).filter(Boolean).join('\n')
      try { return JSON.parse(text) as T } catch { return text as unknown as T }
    }
    return content as T
  }
  /** 断开连接并清理资源 */
  async disconnect(): Promise<void> {
    await this.transport?.close()
    this.transport = null
    this.client = null
    this.connected = false
  }
}
// 单例导出，避免多模块重复实例化
export const mcpClient = AMAPMCPClient.getInstance()


 