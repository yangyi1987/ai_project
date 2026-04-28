# Redis 连接使用文档

## 概述

本项目使用 `ioredis` 作为 Redis 客户端，支持连接池、自动重连和连接状态监控。

## Docker 部署 Redis

### 启动 Redis 容器

```bash
docker run -d \
  --name ai-sale-redis \
  -p 6379:6379 \
  redis:7-alpine
```

### 带 password 启动

```bash
docker run -d \
  --name ai-sale-redis \
  -p 6379:6379 \
  redis:7-alpine \
  redis-server --requirepass your_password
```

### 验证 Redis 运行状态

```bash
docker ps | grep redis
docker exec -it ai-sale-redis redis-cli ping
```

## 环境变量配置

在 `.env` 文件中添加以下配置：

```env
# Redis 配置
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=           # 可选，Docker 部署时设置的密码
REDIS_DB=0                # 数据库编号 0-15
REDIS_KEY_PREFIX=ai-sale: # 键前缀，用于区分不同环境
```

## 使用方法

### 基础使用

```typescript
import { getRedisClient, testRedisConnection } from "@redis";

// 测试连接
const isConnected = await testRedisConnection();
console.log("Redis connected:", isConnected);

// 获取客户端实例
const redis = getRedisClient();

// 基本操作
await redis.set("key", "value");
await redis.set("key", "value", "EX", 3600); // 设置过期时间 1 小时

const value = await redis.get("key");
console.log(value); // "value"

// 删除 key
await redis.del("key");
```

### JSON 数据存储

```typescript
import { getRedisClient } from "@redis";

const redis = getRedisClient();

// 存储 JSON
const userData = { id: 1, name: "张三", role: "VIP" };
await redis.set("user:1", JSON.stringify(userData));

// 读取 JSON
const data = await redis.get("user:1");
if (data) {
  const user = JSON.parse(data);
  console.log(user.name);
}
```

### Hash 操作

```typescript
import { getRedisClient } from "@redis";

const redis = getRedisClient();

// 设置 hash 字段
await redis.hset("session:abc123", "userId", "1");
await redis.hset("session:abc123", "createdAt", Date.now().toString());

// 获取单个字段
const userId = await redis.hget("session:abc123", "userId");

// 获取所有字段
const session = await redis.hgetall("session:abc123");
console.log(session); // { userId: "1", createdAt: "1234567890" }

// 删除字段
await redis.hdel("session:abc123", "userId");
```

### List 操作

```typescript
import { getRedisClient } from "@redis";

const redis = getRedisClient();

// 添加到列表
await redis.lpush("messages", JSON.stringify({ role: "user", content: "你好" }));
await redis.rpush("messages", JSON.stringify({ role: "assistant", content: "您好！" }));

// 获取列表长度
const length = await redis.llen("messages");

// 获取列表范围
const messages = await redis.lrange("messages", 0, -1);
```

### 过期时间设置

```typescript
import { getRedisClient } from "@redis";

const redis = getRedisClient();

// 设置键并设置过期时间（秒）
await redis.set("token:abc", "valid", "EX", 3600); // 1 小时

// 为已存在的键设置过期时间
await redis.expire("session:xyz", 7200); // 2 小时

// 查看剩余过期时间
const ttl = await redis.ttl("session:xyz");
console.log(`剩余 ${ttl} 秒`);
```

### 在 Agent 中使用（会话持久化）

```typescript
import { getRedisClient } from "@redis";
import { logger } from "@utils";

// 保存会话消息
async function saveSessionMessage(sessionId: string, message: Message) {
  const redis = getRedisClient();
  const key = `session:${sessionId}:messages`;
  await redis.rpush(key, JSON.stringify(message));
  await redis.expire(key, 86400); // 24 小时过期
}

// 获取会话历史
async function getSessionHistory(sessionId: string): Promise<Message[]> {
  const redis = getRedisClient();
  const key = `session:${sessionId}:messages`;
  const messages = await redis.lrange(key, 0, -1);
  return messages.map((m) => JSON.parse(m));
}
```

## API 参考

### 导出函数

| 函数 | 说明 | 返回值 |
|------|------|--------|
| `createRedisClient()` | 创建新的 Redis 连接 | `Redis` |
| `getRedisClient()` | 获取 Redis 客户端实例（单例） | `Redis` |
| `closeRedis()` | 关闭 Redis 连接 | `Promise<void>` |
| `testRedisConnection()` | 测试连接是否正常 | `Promise<boolean>` |

### 配置项

| 配置 | 环境变量 | 默认值 | 说明 |
|------|----------|--------|------|
| host | REDIS_HOST | localhost | Redis 服务器地址 |
| port | REDIS_PORT | 6379 | Redis 端口 |
| password | REDIS_PASSWORD | - | Redis 密码 |
| db | REDIS_DB | 0 | 数据库编号 |
| keyPrefix | REDIS_KEY_PREFIX | ai-sale: | 键前缀 |

## 注意事项

1. **键前缀**: 所有键会自动添加 `ai-sale:` 前缀，无需手动添加
2. **自动重连**: 连接断开时会自动重试（最多 3 次）
3. **离线队列**: 启用了离线队列，连接断开时的命令会被缓存
4. **连接关闭**: 应用退出时应调用 `closeRedis()` 优雅关闭连接

## 常见问题

### 连接被拒绝

检查 Docker 容器是否运行：
```bash
docker ps | grep redis
```

### 密码错误

确保 `.env` 中的 `REDIS_PASSWORD` 与 Docker 启动时设置的密码一致。

### 端口被占用

检查 6379 端口：
```bash
lsof -i :6379
```
