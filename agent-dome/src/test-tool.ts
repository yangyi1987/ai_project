import { ConversationReActAgent } from './agent/agent3.js'

/**
 * 测试工具定义和调用
 */
async function testTool() {
    console.log("🔧 开始测试工具定义...")
    
    try {
        const agent = new ConversationReActAgent()
        
        // 测试简单问题
        console.log("\n📝 测试问题: 今天的天气怎么样？")
        await agent.ask("今天的天气怎么样？")
        
        console.log("\n✅ 工具测试完成")
    } catch (error) {
        console.error("❌ 工具测试失败:", error)
    }
}

testTool().catch(console.error)