import { fetchTodaysVisits, saveVisit } from '../src/database/visitRepository';
import { synchronizeVisits } from '../src/services/syncService';
import { useVisitStore } from '../src/store/visitStore';
import { Visit } from '../src/types/visit';

jest.mock('../src/database/visitRepository', () => ({
  fetchTodaysVisits: jest.fn(),
  saveVisit: jest.fn(),
}));

jest.mock('../src/services/syncService', () => ({
  synchronizeVisits: jest.fn(),
}));

const syncedVisit: Visit = {
  id: 'visit-123',
  shopName: 'Corner Shop',
  outcome: 'order_placed',
  note: '',
  createdAt: 1,
  syncStatus: 'synced',
  retryCount: 0,
  nextRetryAt: null,
  syncedAt: 2,
};

describe('visit store synchronization', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useVisitStore.setState({ visits: [], isSyncing: false });
    jest.mocked(fetchTodaysVisits).mockResolvedValue([syncedVisit]);
    jest.mocked(synchronizeVisits).mockResolvedValue();
  });

  it('reloads visits after synchronization so statuses are current', async () => {
    await useVisitStore.getState().syncVisits();

    expect(synchronizeVisits).toHaveBeenCalledTimes(1);
    expect(fetchTodaysVisits).toHaveBeenCalledTimes(1);
    expect(useVisitStore.getState().visits).toEqual([syncedVisit]);
    expect(useVisitStore.getState().isSyncing).toBe(false);
  });

  it('clears the syncing state if synchronization fails', async () => {
    jest.mocked(synchronizeVisits).mockRejectedValueOnce(new Error('Database unavailable'));

    await expect(useVisitStore.getState().syncVisits()).rejects.toThrow('Database unavailable');

    expect(useVisitStore.getState().isSyncing).toBe(false);
  });
});
