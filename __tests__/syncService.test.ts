import NetInfo from '@react-native-community/netinfo';
import {
  fetchUnsyncedVisits,
  markVisitFailed,
  markVisitSynced,
} from '../src/database/visitRepository';
import { submitVisit } from '../src/services/mockApi';
import { synchronizeVisits } from '../src/services/syncService';
import { Visit } from '../src/types/visit';

jest.mock('@react-native-community/netinfo', () => ({
  __esModule: true,
  default: { fetch: jest.fn() },
}));

jest.mock('../src/database/visitRepository', () => ({
  fetchUnsyncedVisits: jest.fn(),
  markVisitFailed: jest.fn(),
  markVisitSynced: jest.fn(),
}));

jest.mock('../src/services/mockApi', () => ({
  submitVisit: jest.fn(),
}));

const visit: Visit = {
  id: 'visit-123',
  shopName: 'Corner Shop',
  outcome: 'order_placed',
  note: '',
  createdAt: 1,
  syncStatus: 'pending',
  retryCount: 0,
  nextRetryAt: null,
  syncedAt: null,
};

const connectedState = {
  type: 'wifi',
  isConnected: true,
  isInternetReachable: true,
  details: {
    isConnectionExpensive: false,
    ssid: null,
    bssid: null,
    strength: 100,
    ipAddress: null,
    subnet: null,
    frequency: null,
    linkSpeed: null,
    rxLinkSpeed: null,
    txLinkSpeed: null,
  },
} as Awaited<ReturnType<typeof NetInfo.fetch>>;

const disconnectedState = {
  type: 'none',
  isConnected: false,
  isInternetReachable: false,
  details: null,
} as Awaited<ReturnType<typeof NetInfo.fetch>>;

describe('synchronizeVisits', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(NetInfo.fetch).mockResolvedValue(connectedState);
    jest.mocked(fetchUnsyncedVisits).mockResolvedValue([visit]);
    jest.mocked(submitVisit).mockResolvedValue({ success: true, visitId: visit.id });
  });

  it('marks a visit synced after a successful upload', async () => {
    await synchronizeVisits();

    expect(submitVisit).toHaveBeenCalledWith(visit);
    expect(markVisitSynced).toHaveBeenCalledWith(visit.id);
    expect(markVisitFailed).not.toHaveBeenCalled();
  });

  it('retains a failed visit and schedules a retry', async () => {
    jest.mocked(submitVisit).mockRejectedValueOnce(new Error('API unavailable'));
    const startedAt = Date.now();

    await synchronizeVisits();

    expect(markVisitSynced).not.toHaveBeenCalled();
    expect(markVisitFailed).toHaveBeenCalledWith(visit.id, 1, expect.any(Number));
    const scheduledAt = jest.mocked(markVisitFailed).mock.calls[0][2];
    expect(scheduledAt).toBeGreaterThanOrEqual(startedAt + 5000);
    expect(scheduledAt).toBeLessThanOrEqual(Date.now() + 5000);
  });

  it('does not request uploads while offline', async () => {
    jest.mocked(NetInfo.fetch).mockResolvedValue(disconnectedState);

    await synchronizeVisits();

    expect(fetchUnsyncedVisits).not.toHaveBeenCalled();
    expect(submitVisit).not.toHaveBeenCalled();
  });

  it('does not upload a visit twice when sync requests overlap', async () => {
    jest.mocked(submitVisit).mockImplementation(
      () => new Promise(resolve => setTimeout(() => resolve({ success: true, visitId: visit.id }), 10))
    );

    await Promise.all([synchronizeVisits(), synchronizeVisits()]);

    expect(fetchUnsyncedVisits).toHaveBeenCalledTimes(1);
    expect(submitVisit).toHaveBeenCalledTimes(1);
  });
});
