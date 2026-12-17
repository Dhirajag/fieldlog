import * as SQLite from 'expo-sqlite';

let database: SQLite.SQLiteDatabase | null = null;

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!database) {
    database = await SQLite.openDatabaseAsync('fieldlog.db');
  }
  return database;
}

export async function initializeDatabase(): Promise<void> {
  const db = await getDatabase();
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS visits (
      id TEXT PRIMARY KEY NOT NULL,
      shop_name TEXT NOT NULL,
      outcome TEXT NOT NULL,
      note TEXT NOT NULL,
      photo_uri TEXT,
      created_at INTEGER NOT NULL,
      sync_status TEXT NOT NULL,
      retry_count INTEGER NOT NULL DEFAULT 0,
      next_retry_at INTEGER,
      synced_at INTEGER
    );
  `);
}
