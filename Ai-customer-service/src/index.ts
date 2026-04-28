import { startServer } from './core/app';
import * as dotenv from 'dotenv';

// 加载环境变量
dotenv.config();

const PORT = parseInt(process.env.PORT || '3000', 10);

// 启动服务器
startServer(PORT).catch(console.error);
