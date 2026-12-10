import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { parseIdrInput } from '../../src/core/money/money';
import { assetsService } from '../../src/modules/services';
import { useSessionStore } from '../../src/shared/state/session.store';
import { radius, spacing } from '../../src/shared/theme/tokens';
import { AppButton, AppCard, MoneMascotPlaceholder, useAppTheme } from '../../src/shared/ui/Primitives';

export default function OnboardingScreen() {
  const router = useRouter();
  const theme = useAppTheme();
  const activeScopeId = useSessionStore((s) => s.activeScopeId);
  const setOnboardingCompleted = useSessionStore((s) => s.setOnboardingCompleted);

  const [walletName, setWalletName] = useState('Dompet Utama');
  const [initialAmount, setInitialAmount] = useState('0');
  const [errorText, setErrorText] = useState<string | null>(null);

  const handleSkip = () => {
    setOnboardingCompleted(true);
    router.replace('/(tabs)');
  };

  const handleCreateFirstWallet = async () => {
    try {
      setErrorText(null);
      const minor = initialAmount.trim() === '0' ? 0 : parseIdrInput(initialAmount, 'IDR');
      await assetsService.createAsset({
        ownerScopeId: activeScopeId,
        assetType: 'WALLET',
        name: walletName,
        initialBalanceMinor: minor,
      });
      setOnboardingCompleted(true);
      router.replace('/(tabs)');
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : 'Gagal membuat dompet awal.');
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.bgCanvas }}
      contentContainerStyle={styles.container}
    >
      <View style={styles.topBar}>
        <Pressable
          onPress={handleSkip}
          style={styles.skipButton}
          accessibilityRole="button"
          accessibilityLabel="Lewati onboarding"
        >
          <Text style={{ color: theme.colors.brandPrimary, fontWeight: '700' }}>Lewati (Skip)</Text>
        </Pressable>
      </View>

      <MoneMascotPlaceholder
        mood="welcome"
        caption="Halo! Aku Mone, teman mengelola keuangan pribadimu di MONERA."
      />

      <AppCard style={{ gap: spacing.md }}>
        <Text style={[styles.title, { color: theme.colors.textPrimary }]}>Buat Dompet Pertama (Opsional)</Text>
        <Text style={{ color: theme.colors.textSecondary }}>
          Atau tekan Lewati di kanan atas untuk langsung menjelajahi Dashboard.
        </Text>

        <TextInput
          value={walletName}
          onChangeText={setWalletName}
          placeholder="Nama dompet (mis. Tunai / BCA)"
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

        <TextInput
          value={initialAmount}
          onChangeText={setInitialAmount}
          keyboardType="numeric"
          placeholder="Saldo awal (mis. 500.000)"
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

        {errorText ? <Text style={{ color: theme.colors.semanticExpense }}>{errorText}</Text> : null}

        <AppButton label="Simpan & Mulai" onPress={() => void handleCreateFirstWallet()} />
      </AppCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.xl, gap: spacing.lg },
  topBar: { alignItems: 'flex-end', paddingTop: spacing.md },
  skipButton: { minHeight: 48, justifyContent: 'center', paddingHorizontal: spacing.md },
  title: { fontSize: 20, fontWeight: '700' },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    fontSize: 15,
  },
});
