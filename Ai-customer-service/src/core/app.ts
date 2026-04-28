import express from 'express';
import { CustomerService } from '../services/customer-service.service';
import { CustomerServiceConfig } from '../types/customer-service';
import { RGAAgent } from '../agents/rgaAgent';
import { createRGARouter } from '../routes/rga.routes';

/**
 * 创建应用实例
 */
export function createApp(customerService: CustomerService, rgaAgent: RGAAgent) {
  const app = express();

  app.use(express.json());

  // 健康检查
  app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // 发送消息
  app.post('/api/chat', async (req, res) => {
    try {
      const { userId, message } = req.body;

      if (!userId || !message) {
        return res.status(400).json({ error: 'userId and message are required' });
      }

      const response = await customerService.handleMessage(userId, message);
      res.json(response);
    } catch (error) {
      console.error('Error in /api/chat:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // 获取对话历史
  app.get('/api/history/:userId', (req, res) => {
    const { userId } = req.params;
    const history = customerService.getConversationHistory(userId);
    res.json({ messages: history });
  });

  // 清除对话
  app.delete('/api/history/:userId', (req, res) => {
    const { userId } = req.params;
    customerService.clearConversation(userId);
    res.json({ success: true });
  });

  // RGA 路由
  app.use('/api/rga', createRGARouter(rgaAgent));

  return app;
}

/**
 * 启动服务器
 */
export async function startServer(port: number = 3000) {
  const config: CustomerServiceConfig = {
    model: 'claude-3-5-sonnet-20241022',
    temperature: 0.7,
    maxTokens: 2000,
  };

  const customerService = new CustomerService(config);
  const rgaAgent = new RGAAgent({
    model: 'claude-3-5-sonnet-20241022',
    temperature: 0.7,
    maxTokens: 2000,
  });

  const app = createApp(customerService, rgaAgent);

  app.listen(port, () => {
    console.log(`🚀 AI Customer Service Server is running on http://localhost:${port}`);
    console.log(`📋 Available endpoints:`);
    console.log(`   - GET  /health`);
    console.log(`   - POST /api/chat`);
    console.log(`   - GET  /api/history/:userId`);
    console.log(`   - DEL  /api/history/:userId`);
    console.log(`   - POST /api/rga/chat`);
    console.log(`   - GET  /api/rga/history/:userId`);
    console.log(`   - DEL  /api/rga/history/:userId`);
    console.log(`   - POST /api/rga/batch`);
    console.log(`   - PUT  /api/rga/system-prompt`);
  });

  return app;
}
