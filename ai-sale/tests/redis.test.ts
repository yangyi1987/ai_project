import { describe, it, expect, beforeAll, afterAll, beforeEach, afterEach } from 'vitest';
import {
  createRedisClient,
  getRedisClient,
  closeRedis,
  testRedisConnection,
} from '@/redis/index';

describe('Redis Connection Tests', () => {
  // 使用唯一的测试 key 前缀避免冲突
  const testKeyPrefix = 'test:';
  const testKey = `${testKeyPrefix}sample`;
  const testValue = 'hello-world';

  beforeAll(async () => {
    // 确保 Redis 连接已建立
    const client = getRedisClient();
    await client.ping();
  });

  afterAll(async () => {
    // 清理测试数据并关闭连接
    const client = getRedisClient();
    const keys = await client.keys(`${testKeyPrefix}*`);
    if (keys.length > 0) {
      await client.del(...keys);
    }
    await closeRedis();
  });

  beforeEach(async () => {
    // 每个测试前清理测试 key
    const client = getRedisClient();
    await client.del(testKey);
  });

  describe('Connection', () => {
    it('should create and return a Redis client', () => {
      const client = createRedisClient();
      expect(client).toBeDefined();
    });

    it('should return the same client instance (singleton)', () => {
      const client1 = getRedisClient();
      const client2 = getRedisClient();
      expect(client1).toBe(client2);
    });

    it('should successfully ping Redis', async () => {
      const client = getRedisClient();
      const result = await client.ping();
      expect(result).toBe('PONG');
    });

    it('should test connection successfully', async () => {
      const isConnected = await testRedisConnection();
      expect(isConnected).toBe(true);
    });
  });

  describe('Write Operations', () => {
    it('should set a string value', async () => {
      const client = getRedisClient();
      const result = await client.set(testKey, testValue);
      expect(result).toBe('OK');
    });

    it('should set a value with expiration', async () => {
      const client = getRedisClient();
      const result = await client.set(testKey, testValue, 'EX', 10);
      expect(result).toBe('OK');

      const ttl = await client.ttl(testKey);
      expect(ttl).toBeGreaterThan(0);
      expect(ttl).toBeLessThanOrEqual(10);
    });

    it('should set a JSON object', async () => {
      const client = getRedisClient();
      const jsonObj = { name: 'test', value: 123 };
      const result = await client.set(testKey, JSON.stringify(jsonObj));
      expect(result).toBe('OK');
    });

    it('should increment a value', async () => {
      const client = getRedisClient();
      await client.set(`${testKeyPrefix}counter`, '0');
      const result = await client.incr(`${testKeyPrefix}counter`);
      expect(result).toBe(1);
    });
  });

  describe('Read Operations', () => {
    it('should get a string value', async () => {
      const client = getRedisClient();
      await client.set(testKey, testValue);
      const result = await client.get(testKey);
      expect(result).toBe(testValue);
    });

    it('should return null for non-existent key', async () => {
      const client = getRedisClient();
      const result = await client.get(`${testKeyPrefix}nonexistent`);
      expect(result).toBeNull();
    });

    it('should get and parse a JSON object', async () => {
      const client = getRedisClient();
      const jsonObj = { name: 'test', value: 123 };
      await client.set(testKey, JSON.stringify(jsonObj));

      const result = await client.get(testKey);
      const parsed = JSON.parse(result!);
      expect(parsed).toEqual(jsonObj);
    });

    it('should check if key exists', async () => {
      const client = getRedisClient();
      await client.set(testKey, testValue);

      const exists = await client.exists(testKey);
      expect(exists).toBe(1);

      const notExists = await client.exists(`${testKeyPrefix}nonexistent`);
      expect(notExists).toBe(0);
    });
  });

  describe('Delete Operations', () => {
    it('should delete a key', async () => {
      const client = getRedisClient();
      await client.set(testKey, testValue);

      const deleteResult = await client.del(testKey);
      expect(deleteResult).toBe(1);

      const getResult = await client.get(testKey);
      expect(getResult).toBeNull();
    });

    it('should return 0 when deleting non-existent key', async () => {
      const client = getRedisClient();
      const result = await client.del(`${testKeyPrefix}nonexistent`);
      expect(result).toBe(0);
    });
  });

  describe('Hash Operations', () => {
    const hashKey = `${testKeyPrefix}hash`;

    afterEach(async () => {
      const client = getRedisClient();
      await client.del(hashKey);
    });

    it('should set and get hash fields', async () => {
      const client = getRedisClient();
      await client.hset(hashKey, 'field1', 'value1');
      await client.hset(hashKey, 'field2', 'value2');

      const value1 = await client.hget(hashKey, 'field1');
      const value2 = await client.hget(hashKey, 'field2');

      expect(value1).toBe('value1');
      expect(value2).toBe('value2');
    });

    it('should get all hash fields', async () => {
      const client = getRedisClient();
      await client.hset(hashKey, 'field1', 'value1');
      await client.hset(hashKey, 'field2', 'value2');

      const allFields = await client.hgetall(hashKey);
      expect(allFields).toEqual({
        field1: 'value1',
        field2: 'value2',
      });
    });
  });

  describe('Connection Management', () => {
    it('should close connection successfully', async () => {
      // 创建一个独立的客户端实例用于测试关闭
      const client = getRedisClient();
      expect(client).toBeDefined();

      await closeRedis();

      // 关闭后重新获取客户端应该创建新连接
      const newClient = createRedisClient();
      expect(newClient).toBeDefined();

      // 验证新连接可用
      const result = await newClient.ping();
      expect(result).toBe('PONG');
    });
  });
});
