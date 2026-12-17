import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Crypto from 'expo-crypto';
import * as ImagePicker from 'expo-image-picker';
import { ArrowLeft, Camera, Info } from 'lucide-react-native';
import { useVisitStore } from '../src/store/visitStore';
import { theme } from '../src/constants/theme';
import { VisitOutcome } from '../src/types/visit';

const outcomes: { value: VisitOutcome; label: string }[] = [
  { value: 'order_placed', label: 'Order placed' },
  { value: 'no_order', label: 'No order' },
  { value: 'follow_up', label: 'Follow-up' },
  { value: 'shop_closed', label: 'Shop closed' },
];

export default function LogVisitScreen() {
  const router = useRouter();
  const addVisit = useVisitStore(state => state.addVisit);
  const syncVisits = useVisitStore(state => state.syncVisits);
  const [shopName, setShopName] = useState('');
  const [outcome, setOutcome] = useState<VisitOutcome | null>(null);
  const [note, setNote] = useState('');
  const [photoUri, setPhotoUri] = useState<string>();
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const pickPhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) return;
    const result = await ImagePicker.launchCameraAsync({ quality: 0.7 });
    if (!result.canceled) setPhotoUri(result.assets[0].uri);
  };

  const save = async () => {
    if (saving) return;
    if (!shopName.trim()) { setError('Shop name is required'); return; }
    if (!outcome) { setError('Visit outcome is required'); return; }
    setError('');
    setSaving(true);
    try {
      const now = Date.now();
      await addVisit({
        id: Crypto.randomUUID(),
        shopName: shopName.trim(),
        outcome,
        note: note.trim(),
        photoUri,
        createdAt: now,
        syncStatus: 'pending',
        retryCount: 0,
        nextRetryAt: null,
        syncedAt: null,
      });
      await syncVisits();
      router.replace('/');
      Alert.alert('Visit saved', 'Your visit is saved on this device.');
    } catch {
      setError('Could not save the visit. Please try again.');
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.back} onPress={() => router.back()}><ArrowLeft size={22} /></TouchableOpacity>
        <Text style={styles.headerTitle}>Log New Visit</Text>
        <View style={{ width: 40 }} />
      </View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.sectionTitle}>Shop details</Text>
          <Text style={styles.label}>Shop name *</Text>
          <TextInput
            value={shopName}
            onChangeText={setShopName}
            placeholder="Enter shop name"
            placeholderTextColor="#94A3B8"
            style={styles.input}
          />
          <Text style={[styles.label, { marginTop: 20 }]}>Visit outcome *</Text>
          <View style={styles.outcomes}>
            {outcomes.map(item => (
              <TouchableOpacity
                key={item.value}
                style={[styles.outcome, outcome === item.value && styles.outcomeSelected]}
                onPress={() => setOutcome(item.value)}
              >
                <Text style={[styles.outcomeText, outcome === item.value && styles.outcomeTextSelected]}>{item.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={[styles.label, { marginTop: 20 }]}>Notes</Text>
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="Add details about the visit"
            placeholderTextColor="#94A3B8"
            style={[styles.input, styles.textarea]}
            multiline
            textAlignVertical="top"
          />
          <TouchableOpacity style={styles.photoButton} onPress={pickPhoto}>
            <Camera size={20} />
            <Text style={[styles.photoText, photoUri && { color: theme.primary }]}>
              {photoUri ? 'Photo added' : 'Add shop photo'}
            </Text>
          </TouchableOpacity>
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <View style={styles.info}>
            <Info size={16} />
            <Text style={styles.infoText}>Visits are saved on this device</Text>
          </View>
          <TouchableOpacity style={[styles.saveButton, saving && { opacity: 0.7 }]} onPress={save} disabled={saving}>
            <Text style={styles.saveText}>{saving ? 'Saving...' : 'Save Visit'}</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.background },
  header: { height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, backgroundColor: theme.card, borderBottomWidth: 1, borderBottomColor: theme.border },
  back: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 17, fontWeight: '800', color: theme.text },
  content: { padding: 20, paddingBottom: 40 },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: theme.text, marginBottom: 18 },
  label: { fontSize: 13, fontWeight: '700', color: theme.text, marginBottom: 8 },
  input: { height: 52, borderRadius: 12, borderWidth: 1, borderColor: theme.border, backgroundColor: theme.card, paddingHorizontal: 14, color: theme.text },
  outcomes: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  outcome: { width: '48%', height: 48, borderRadius: 12, borderWidth: 1, borderColor: theme.border, backgroundColor: theme.card, alignItems: 'center', justifyContent: 'center' },
  outcomeSelected: { borderColor: theme.primary, backgroundColor: '#ECFDF5' },
  outcomeText: { color: theme.text, fontWeight: '700', fontSize: 13 },
  outcomeTextSelected: { color: theme.primary },
  textarea: { height: 110, paddingTop: 14 },
  photoButton: { height: 88, borderRadius: 12, borderWidth: 1, borderStyle: 'dashed', borderColor: '#CBD5E1', alignItems: 'center', justifyContent: 'center', marginTop: 16, gap: 6 },
  photoText: { color: theme.secondary, fontWeight: '700', fontSize: 13 },
  error: { color: theme.red, fontSize: 13, marginTop: 12 },
  info: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 18 },
  infoText: { color: theme.secondary, fontSize: 12 },
  saveButton: { height: 56, borderRadius: 16, backgroundColor: theme.primary, alignItems: 'center', justifyContent: 'center', marginTop: 16 },
  saveText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
});
