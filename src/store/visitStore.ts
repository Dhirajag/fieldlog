import { create } from 'zustand';
import { Visit } from '../types/visit';
import { fetchTodaysVisits, saveVisit } from '../database/visitRepository';
import { synchronizeVisits } from '../services/syncService';

interface VisitStore {
  visits: Visit[];
  isSyncing: boolean;
  loadVisits: () => Promise<void>;
  addVisit: (visit: Visit) => Promise<void>;
  syncVisits: () => Promise<void>;
}

export const useVisitStore = create<VisitStore>((set, get) => ({
  visits: [],
  isSyncing: false,
  loadVisits: async () => set({ visits: await fetchTodaysVisits() }),
  addVisit: async visit => {
    await saveVisit(visit);
    await get().loadVisits();
  },
  syncVisits: async () => {
    set({ isSyncing: true });
    try {
      await synchronizeVisits();
      await get().loadVisits();
    } finally {
      set({ isSyncing: false });
    }
  },
}));
