import { useQuery } from '@tanstack/react-query';
import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput } from 'react-native';

import {
  authLock,
  databasePort,
  filePortability,
  syncEngine,
} from '../../src/infrastructure/app-container';
import {
  buildBackupJson,
  buildTransactionsCsv,
  restoreBackupJson,
} from '../../src/infrastructure/portability/portability.service';
import { useSessionStore } from '../../src/shared/state/session.store';
import { radius, spacing } from '../../src/shared/theme/tokens';
import { ModuleErrorBoundary } from '../../src/shared/ui/ModuleErrorBoundary';
import { AppButton, AppCard, PageContainer, useAppTheme } from '../../src/shared/ui/Primitives';

export default function MoreAndSettingsScreen() {
  const theme = useAppTheme();
  const scopeId = useSessionStore((s) => s.activeScopeId);
  const setThemePref = useSessionStore((s) => s.setThemePreference);
  const [newPin, setNewPin] = useState('');

  const gamificationQuery = useQuery({
    queryKey: ['gamification', scopeId],
    queryFn: () => databasePort.gamification.getByScope(scopeId),
  });

  const handleSetPin = async () => {
    try {
      await authLock.setPin(newPin);
      setNewPin('');
      Alert.alert('Berhasil', 'PIN 6 digit telah disimpan aman di SecureStore.');
    } catch (err) {
      Alert.alert('Gagal', err instanceof Error ? err.message : 'Format PIN tidak valid.');
    }
  };

  const handleExportJson = async () => {
    const json = await buildBackupJson(databasePort, scopeId);
    await filePortability.exportTextFile('monera-backup.json', json, 'application/json');
  };

  const handleExportCsv = async () => {
    const [txs, assets, cats] = await Promise.all([
      databasePort.transactions.listByScope(scopeId, { limit: 100_000 }),
      databasePort.assets.listByScope(scopeId, true),
      databasePort.categories.listByScope(scopeId),
    ]);
    const csv = buildTransactionsCsv(txs, assets, cats);
    await filePortability.exportTextFile('monera-transaksi.csv', csv, 'text/csv');
  };

  const handleImportJson = async () => {
    const raw = await filePortability.pickTextFile(['application/json', 'text/plain']);
    if (!raw) return;
    await restoreBackupJson(databasePort, scopeId, raw);
    Alert.alert('Berhasil', 'Backup JSON berhasil dipulihkan.');
  };

  const handleSync = async () => {
    const res = await syncEngine.syncNow(scopeId);
    Alert.alert('Sinkronisasi', `Push: ${res.pushed}, Pull: ${res.pulled}, Konflik: ${res.conflicts}`);
  };

  return (
    <ModuleErrorBoundary moduleName="settings">
      <ScrollView style={{ flex: 1, backgroundColor: theme.colors.bgCanvas }}>
        <PageContainer>
        <AppCard style={{ gap: spacing.xs }}>
          <Text style={[styles.heading, { color: theme.colors.textPrimary }]}>Mone Gamifikasi</Text>
          <Text style={{ color: theme.colors.textSecondary }}>
            Level {gamificationQuery.data?.level ?? 1} • {gamificationQuery.data?.xpTotal ?? 0} XP • Streak{' '}
            {gamificationQuery.data?.currentStreakDays ?? 0} hari
          </Text>
        </AppCard>

        <AppCard style={{ gap: spacing.sm }}>
          <Text style={[styles.heading, { color: theme.colors.textPrimary }]}>Keamanan PIN & Biometrik</Text>
          <TextInput
            value={newPin}
            onChangeText={setNewPin}
            keyboardType="number-pad"
            secureTextEntry
            maxLength={6}
            placeholder="Atur PIN 6 digit"
            placeholderTextColor={theme.colors.textSecondary}
            style={[
              styles.input,
              {
                backgroundColor: theme.colors.bgSurfaceSubtle,
                borderColor: theme.colors.borderSubtle,
                color: theme.colors.textPrimary,
              },
            ]}
          />
          <AppButton label="Simpan PIN Keamanan" onPress={() => void handleSetPin()} />
        </AppCard>

        <AppCard style={{ gap: spacing.sm }}>
          <Text style={[styles.heading, { color: theme.colors.textPrimary }]}>Portabilitas & Sinkronisasi</Text>
          <AppButton label="Ekspor Backup JSON" onPress={() => void handleExportJson()} />
          <AppButton label="Ekspor Transaksi CSV" variant="secondary" onPress={() => void handleExportCsv()} />
          <AppButton label="Pulihkan Backup JSON" variant="secondary" onPress={() => void handleImportJson()} />
          <AppButton label="Sinkronkan Cloud Sekarang" variant="secondary" onPress={() => void handleSync()} />
        </AppCard>

        <AppCard style={{ gap: spacing.sm }}>
          <Text style={[styles.heading, { color: theme.colors.textPrimary }]}>Tema Tampilan</Text>
          <AppButton label="Mode Terang" variant="secondary" onPress={() => setThemePref('light')} />
          <AppButton label="Mode Gelap" variant="secondary" onPress={() => setThemePref('dark')} />
          <AppButton label="Ikuti Sistem" variant="secondary" onPress={() => setThemePref('system')} />
        </AppCard>
        </PageContainer>
      </ScrollView>
    </ModuleErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, gap: spacing.md },
  heading: { fontSize: 17, fontWeight: '700' },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    fontSize: 15,
  },
});
