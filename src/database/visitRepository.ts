import { getDatabase } from './database';
import { Visit } from '../types/visit';

function mapVisit(row: any): Visit {
  return {
    id: row.id,
    shopName: row.shop_name,
    outcome: row.outcome,
    note: row.note,
    photoUri: row.photo_uri ?? undefined,
    createdAt: row.created_at,
    syncStatus: row.sync_status,
    retryCount: row.retry_count,
    nextRetryAt: row.next_retry_at ?? null,
    syncedAt: row.synced_at ?? null,
  };
}

export async function saveVisit(visit: Visit): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO visits (id, shop_name, outcome, note, photo_uri, created_at, sync_status, retry_count, next_retry_at, synced_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [visit.id, visit.shopName, visit.outcome, visit.note, visit.photoUri ?? null, visit.createdAt,
     visit.syncStatus, visit.retryCount, visit.nextRetryAt, visit.syncedAt]
  );
}

export async function fetchTodaysVisits(now = Date.now()): Promise<Visit[]> {
  const db = await getDatabase();
  const date = new Date(now);
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const end = start + 24 * 60 * 60 * 1000;
  const rows = await db.getAllAsync<any>(
    'SELECT * FROM visits WHERE created_at >= ? AND created_at < ? ORDER BY created_at DESC',
    [start, end]
  );
  return rows.map(mapVisit);
}

export async function fetchUnsyncedVisits(now = Date.now()): Promise<Visit[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<any>(
    `SELECT * FROM visits
     WHERE sync_status != 'synced'
       AND (next_retry_at IS NULL OR next_retry_at <= ?)
     ORDER BY created_at ASC`,
    [now]
  );
  return rows.map(mapVisit);
}

export async function markVisitSynced(id: string, now = Date.now()): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE visits SET sync_status = 'synced', retry_count = 0, next_retry_at = NULL, synced_at = ? WHERE id = ?`,
    [now, id]
  );
}

export async function markVisitFailed(id: string, retryCount: number, nextRetryAt: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE visits SET sync_status = 'failed', retry_count = ?, next_retry_at = ? WHERE id = ?`,
    [retryCount, nextRetryAt, id]
  );
}
