import NetInfo from '@react-native-community/netinfo';
import { fetchUnsyncedVisits, markVisitSynced, markVisitFailed } from '../database/visitRepository';
import { submitVisit } from './mockApi';
import { getRetryDelayMs } from '../utils/retry';

let activeSync: Promise<void> | null = null;

export async function synchronizeVisits(): Promise<void> {
  if (activeSync) return activeSync;

  activeSync = (async () => {
    const network = await NetInfo.fetch();
    if (!network.isConnected) return;

    const visits = await fetchUnsyncedVisits();
    for (const visit of visits) {
      try {
        await submitVisit(visit);
        await markVisitSynced(visit.id);
      } catch {
        const retryCount = visit.retryCount + 1;
        await markVisitFailed(visit.id, retryCount, Date.now() + getRetryDelayMs(retryCount));
      }
    }
  })();

  try {
    await activeSync;
  } finally {
    activeSync = null;
  }
}
