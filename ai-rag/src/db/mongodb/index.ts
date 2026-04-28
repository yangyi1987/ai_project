import { MongoClient, type Db } from "mongodb";

let client: MongoClient | null = null;
let db: Db | null = null;

function getMongoConfig() {
  return {
    url: process.env.MONGO_URL || "mongodb://127.0.0.1:27017",
    dbName: process.env.MONGO_DB_NAME || "ai_rag",
  };
}

export async function createMongoClient(): Promise<Db> {
  if (db) {
    return db;
  }

  const { url, dbName } = getMongoConfig();

  client = new MongoClient(url);

  client.on("connectionPoolCreated", () => {
    console.log(`[mongo] connected to ${url}`);
  });

  client.on("connectionPoolClosed", () => {
    console.warn("[mongo] connection pool closed");
  });

  await client.connect();
  db = client.db(dbName);

  console.log(`[mongo] using database: ${dbName}`);
  return db;
}

export async function getMongoDb(): Promise<Db> {
  if (!db) {
    return createMongoClient();
  }
  return db;
}

export async function closeMongo(): Promise<void> {
  if (client) {
    await client.close();
    client = null;
    db = null;
    console.log("[mongo] connection closed");
  }
}

export default getMongoDb;
