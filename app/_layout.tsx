import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { Stack } from 'expo-router';
import NetInfo from '@react-native-community/netinfo';
import { StatusBar } from 'expo-status-bar';
import { initializeDatabase } from '../src/database/database';
import { useVisitStore } from '../src/store/visitStore';

export default function RootLayout() {
  const syncTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const databaseReady = initializeDatabase().then(() => useVisitStore.getState().loadVisits());
    const syncAndRefresh = () => {
      void databaseReady
        .then(() => useVisitStore.getState().syncVisits())
        .catch(error => console.error('Failed to synchronize visits', error));
    };

    syncAndRefresh();

    const unsubscribe = NetInfo.addEventListener(state => {
      if (state.isConnected) syncAndRefresh();
    });

    const appStateSubscription = AppState.addEventListener('change', state => {
      if (state === 'active') syncAndRefresh();
    });

    syncTimer.current = setInterval(() => {
      syncAndRefresh();
    }, 30000);

    return () => {
      unsubscribe();
      appStateSubscription.remove();
      if (syncTimer.current) clearInterval(syncTimer.current);
    };
  }, []);

  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }} />
    </>
  );
}
