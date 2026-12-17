import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import NetInfo, { NetInfoState } from '@react-native-community/netinfo';
import { Check, Clock3, Plus, RefreshCw, Store, WifiOff } from 'lucide-react-native';
import { useVisitStore } from '../src/store/visitStore';
import { theme } from '../src/constants/theme';
import { Visit } from '../src/types/visit';

const labels: Record<Visit['outcome'], string> = {
  order_placed: 'Order placed',
  no_order: 'No order',
  follow_up: 'Follow-up',
  shop_closed: 'Shop closed',
};

export default function TodayScreen() {
  const router = useRouter();
  const { visits, loadVisits, isSyncing, syncVisits } = useVisitStore();
  const [network, setNetwork] = useState<NetInfoState | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => NetInfo.addEventListener(setNetwork), []);

  useFocusEffect(useCallback(() => {
    loadVisits();
  }, [loadVisits]));

  const refresh = async () => {
    setRefreshing(true);
    await loadVisits();
    setRefreshing(false);
  };

  const syncAll = async () => {
    await syncVisits();
  };

  const synced = visits.filter(v => v.syncStatus === 'synced').length;
  const pending = visits.length - synced;
  const isOnline = network?.isConnected !== false;
  const dateText = new Intl.DateTimeFormat('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long',
  }).format(new Date());

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={theme.primary} />}
      >
        <View style={styles.header}>
          <Text style={styles.brand}>FieldLog</Text>
          <View style={[styles.network, { backgroundColor: isOnline ? '#ECFDF5' : '#FEF2F2' }]}>
            {isOnline ? <View style={styles.dot} /> : <WifiOff size={12} />}
            <Text style={[styles.networkText, { color: isOnline ? theme.primary : theme.red }]}>
              {isOnline ? 'Online' : 'Offline'}
            </Text>
          </View>
        </View>

        <Text style={styles.title}>Today's Visits</Text>
        <Text style={styles.date}>{dateText}</Text>

        <View style={styles.summary}>
          <View style={styles.stat}><Text style={styles.statValue}>{visits.length.toString().padStart(2, '0')}</Text><Text style={styles.statLabel}>Visits</Text></View>
          <View style={styles.statDivider} />
          <View style={styles.stat}><Text style={[styles.statValue, { color: theme.primary }]}>{synced.toString().padStart(2, '0')}</Text><Text style={styles.statLabel}>Synced</Text></View>
          <View style={styles.statDivider} />
          <View style={styles.stat}><Text style={[styles.statValue, { color: theme.amber }]}>{pending.toString().padStart(2, '0')}</Text><Text style={styles.statLabel}>Pending</Text></View>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent visits</Text>
          <TouchableOpacity style={styles.syncButton} onPress={syncAll} disabled={isSyncing}>
            <RefreshCw size={15} />
            <Text style={styles.syncText}>{isSyncing ? 'Syncing...' : 'Sync all'}</Text>
          </TouchableOpacity>
        </View>

        {visits.length === 0 ? (
          <View style={styles.empty}>
            <View style={styles.emptyIcon}><Store size={28} /></View>
            <Text style={styles.emptyTitle}>No visits yet</Text>
            <Text style={styles.emptyText}>Log your first shop visit for today.</Text>
          </View>
        ) : visits.map(visit => {
          const time = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' }).format(visit.createdAt);
          const syncedVisit = visit.syncStatus === 'synced';
          return (
            <View style={styles.visitCard} key={visit.id}>
              <View style={styles.cardTop}>
                <View style={styles.storeIcon}><Store size={18} /></View>
                <View style={styles.cardInfo}>
                  <Text style={styles.shopName}>{visit.shopName}</Text>
                  <Text style={styles.outcome}>{labels[visit.outcome]} · {time}</Text>
                </View>
              </View>
              {visit.note ? <Text style={styles.note}>{visit.note}</Text> : null}
              <View style={[styles.badge, { backgroundColor: syncedVisit ? '#ECFDF5' : visit.syncStatus === 'failed' ? '#FEF2F2' : '#FFFBEB' }]}>
                {syncedVisit ? <Check size={13} /> : <Clock3 size={13} />}
                <Text style={[styles.badgeText, { color: syncedVisit ? theme.primary : visit.syncStatus === 'failed' ? theme.red : theme.amber }]}>
                  {syncedVisit ? 'Synced' : visit.syncStatus === 'failed' ? 'Retry scheduled' : 'Pending sync'}
                </Text>
              </View>
            </View>
          );
        })}
      </ScrollView>

      <View style={styles.bottom}>
        <TouchableOpacity style={styles.logButton} onPress={() => router.push('/log-visit')}>
          <Plus size={20} />
          <Text style={styles.logButtonText}>Log New Visit</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.background },
  content: { paddingHorizontal: 20, paddingBottom: 110 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 8 },
  brand: { fontSize: 20, fontWeight: '800', color: theme.text },
  network: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 7 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: theme.primary },
  networkText: { fontSize: 12, fontWeight: '700' },
  title: { fontSize: 28, fontWeight: '800', color: theme.text, marginTop: 26 },
  date: { fontSize: 14, color: theme.secondary, marginTop: 5 },
  summary: { flexDirection: 'row', backgroundColor: theme.card, borderRadius: 16, marginTop: 18, paddingVertical: 18, borderWidth: 1, borderColor: theme.border },
  stat: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 24, fontWeight: '800', color: theme.text },
  statLabel: { fontSize: 12, color: theme.secondary, marginTop: 3 },
  statDivider: { width: 1, height: 38, backgroundColor: theme.border },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 24, marginBottom: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: theme.text },
  syncButton: { flexDirection: 'row', alignItems: 'center', gap: 5, padding: 6 },
  syncText: { color: theme.primary, fontWeight: '700', fontSize: 13 },
  visitCard: { backgroundColor: theme.card, borderRadius: 16, borderWidth: 1, borderColor: theme.border, padding: 16, marginBottom: 12 },
  cardTop: { flexDirection: 'row', alignItems: 'center' },
  storeIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#ECFDF5' },
  cardInfo: { marginLeft: 12, flex: 1 },
  shopName: { fontSize: 15, fontWeight: '800', color: theme.text },
  outcome: { fontSize: 13, color: theme.secondary, marginTop: 3 },
  note: { color: theme.text, fontSize: 13, marginTop: 12, lineHeight: 19 },
  badge: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 12, marginTop: 12, paddingHorizontal: 8, paddingVertical: 5 },
  badgeText: { fontSize: 12, fontWeight: '700' },
  empty: { alignItems: 'center', backgroundColor: theme.card, borderRadius: 16, borderWidth: 1, borderColor: theme.border, paddingVertical: 36 },
  emptyIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: theme.background, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontWeight: '800', color: theme.text, marginTop: 12 },
  emptyText: { color: theme.secondary, fontSize: 13, marginTop: 5 },
  bottom: { position: 'absolute', left: 20, right: 20, bottom: 18 },
  logButton: { height: 56, borderRadius: 16, backgroundColor: theme.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  logButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
});
