import dotenv from 'dotenv'
import { ConversationReActAgent } from './agent/agent3.js'

dotenv.config()

/**
 * 简单测试 agent3 的基本功能
 */
async function testAgent3Simple() {
    console.log('=== 测试 ConversationReActAgent ===')
    
    try {
        const agent = new ConversationReActAgent()
        
        // 测试基本问答
        console.log('\n1. 测试基本问答:')
        await agent.ask('你好，请介绍一下自己')
        
        console.log('\n2. 测试工具调用:')
        await agent.ask('请搜索一下今天的天气情况')
        
        console.log('\n测试完成！')
        
    } catch (error: any) {
        console.error('测试过程中出现错误:', error)
        
        // 检查是否是我们修复的 OUTPUT_PARSING_FAILURE 错误
        if (error?.message && error.message.includes('OUTPUT_PARSING_FAILURE')) {
            console.error('❌ OUTPUT_PARSING_FAILURE 错误仍然存在')
        } else {
            console.log('✅ 没有出现 OUTPUT_PARSING_FAILURE 错误')
        }
    }
}

// 运行测试
testAgent3Simple()