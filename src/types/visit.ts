export type VisitOutcome = 'order_placed' | 'no_order' | 'follow_up' | 'shop_closed';
export type SyncStatus = 'pending' | 'synced' | 'failed';

export interface Visit {
  id: string;
  shopName: string;
  outcome: VisitOutcome;
  note: string;
  photoUri?: string;
  createdAt: number;
  syncStatus: SyncStatus;
  retryCount: number;
  nextRetryAt: number | null;
  syncedAt: number | null;
}
