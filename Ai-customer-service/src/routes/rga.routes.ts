import { Router, Request, Response } from 'express';
import { RGAAgent } from '../agents/rgaAgent';

/**
 * RGA 路由
 */
export function createRGARouter(rgaAgent: RGAAgent): Router {
  const router = Router();

  /**
   * POST /api/rga/chat
   * 处理RGA相关的聊天消息
   */
  router.post('/chat', async (req: Request, res: Response) => {
    try {
      const { userId, message, metadata } = req.body;

      if (!userId || !message) {
        return res.status(400).json({
          error: 'userId 和 message 是必填字段',
        });
      }

      const response = await rgaAgent.processMessage(userId, message, metadata);

      res.json({
        success: true,
        response,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error in /api/rga/chat:', error);
      res.status(500).json({
        error: '处理消息时发生错误',
      });
    }
  });

  /**
   * GET /api/rga/history/:userId
   * 获取用户对话历史
   */
  router.get('/history/:userId', async (req: Request, res: Response) => {
    try {
      const { userId } = req.params;
      const history = await rgaAgent.getHistory(userId);

      res.json({
        success: true,
        messages: history,
      });
    } catch (error) {
      console.error('Error in /api/rga/history:', error);
      res.status(500).json({
        error: '获取历史记录时发生错误',
      });
    }
  });

  /**
   * DELETE /api/rga/history/:userId
   * 清除用户对话历史
   */
  router.delete('/history/:userId', async (req: Request, res: Response) => {
    try {
      const { userId } = req.params;
      await rgaAgent.clearHistory(userId);

      res.json({
        success: true,
        message: '对话历史已清除',
      });
    } catch (error) {
      console.error('Error in /api/rga/history:', error);
      res.status(500).json({
        error: '清除历史记录时发生错误',
      });
    }
  });

  /**
   * POST /api/rga/batch
   * 批量处理消息
   */
  router.post('/batch', async (req: Request, res: Response) => {
    try {
      const { messages } = req.body;

      if (!messages || !Array.isArray(messages)) {
        return res.status(400).json({
          error: 'messages 字段必须是数组',
        });
      }

      const responses = await rgaAgent.processBatch(messages);

      res.json({
        success: true,
        responses,
      });
    } catch (error) {
      console.error('Error in /api/rga/batch:', error);
      res.status(500).json({
        error: '批量处理消息时发生错误',
      });
    }
  });

  /**
   * PUT /api/rga/system-prompt
   * 更新系统提示词
   */
  router.put('/system-prompt', (req: Request, res: Response) => {
    try {
      const { prompt } = req.body;

      if (!prompt) {
        return res.status(400).json({
          error: 'prompt 字段是必填的',
        });
      }

      rgaAgent.updateSystemPrompt(prompt);

      res.json({
        success: true,
        message: '系统提示词已更新',
      });
    } catch (error) {
      console.error('Error in /api/rga/system-prompt:', error);
      res.status(500).json({
        error: '更新系统提示词时发生错误',
      });
    }
  });

  return router;
}
