import { MongoClient, Db } from "mongodb";
import { appConfig } from "@config/index";
import { logger } from "@utils/index";

// MongoDB 客户端实例
let mongoClient: MongoClient | null = null;
let db: Db | null = null;

/**
 * 创建 MongoDB 连接
 */
export async function createMongoClient(): Promise<{ client: MongoClient; db: Db }> {
  if (mongoClient && db) {
    return { client: mongoClient, db };
  }

  const { uri, dbName } = appConfig.mongodb;

  mongoClient = new MongoClient(uri, {
    connectTimeoutMS: 10000,
    serverSelectionTimeoutMS: 10000,
    maxPoolSize: 10,
    minPoolSize: 2,
  });

  // 连接事件监听
  mongoClient.on("connectionPoolCreated", () => {
    logger.info(`MongoDB connection pool created for ${dbName}`);
  });

  mongoClient.on("connectionPoolClosed", () => {
    logger.info("MongoDB connection pool closed");
  });

  try {
    await mongoClient.connect();
    db = mongoClient.db(dbName);
    logger.info(`MongoDB connected to ${dbName}`);
    return { client: mongoClient, db };
  } catch (error) {
    logger.error("MongoDB connection failed:", error);
    mongoClient = null;
    db = null;
    throw error;
  }
}

/**
 * 获取 MongoDB 数据库实例
 */
export async function getDb(): Promise<Db> {
  if (db) {
    return db;
  }
  const result = await createMongoClient();
  return result.db;
}

/**
 * 获取 MongoDB 客户端实例
 */
export async function getMongoClient(): Promise<MongoClient> {
  if (mongoClient) {
    return mongoClient;
  }
  const result = await createMongoClient();
  return result.client;
}

/**
 * 关闭 MongoDB 连接
 */
export async function closeMongo(): Promise<void> {
  if (mongoClient) {
    await mongoClient.close();
    mongoClient = null;
    db = null;
    logger.info("MongoDB connection closed");
  }
}

/**
 * 测试 MongoDB 连接
 */
export async function testMongoConnection(): Promise<boolean> {
  try {
    const client = await getMongoClient();
    const result = await client.db("admin").command({ ping: 1 });
    return result.ok === 1;
  } catch (error) {
    logger.error("MongoDB connection test failed:", error);
    return false;
  }
}

export default getDb;
