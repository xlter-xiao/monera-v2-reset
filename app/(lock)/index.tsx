import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { SecurityLockoutError } from '../../src/core/errors/domain.errors';
import { authLock } from '../../src/infrastructure/app-container';
import { useSessionStore } from '../../src/shared/state/session.store';
import { radius, spacing } from '../../src/shared/theme/tokens';
import { AppButton, AppCard, MoneMascotPlaceholder, useAppTheme } from '../../src/shared/ui/Primitives';

export default function LockScreen() {
  const theme = useAppTheme();
  const setLocked = useSessionStore((s) => s.setLocked);
  const [pin, setPin] = useState('');
  const [errorText, setErrorText] = useState<string | null>(null);

  const handleUnlockPin = async () => {
    try {
      setErrorText(null);
      const ok = await authLock.verifyPin(pin);
      if (ok) {
        setPin('');
        setLocked(false);
      } else {
        setErrorText('PIN salah. Silakan coba lagi.');
      }
    } catch (err) {
      if (err instanceof SecurityLockoutError) {
        setErrorText(`Terlalu banyak percobaan salah. Coba lagi dalam ${err.retryAfterSeconds} detik.`);
      } else {
        setErrorText('Gagal memverifikasi PIN.');
      }
    }
  };

  const handleBiometric = async () => {
    const ok = await authLock.authenticateBiometric('Buka kunci MONERA');
    if (ok) setLocked(false);
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.bgCanvas }]}>
      <MoneMascotPlaceholder mood="welcome" caption="MONERA terkunci untuk melindungi privasi Anda." />
      <AppCard style={{ gap: spacing.md, width: '100%' }}>
        <Text style={[styles.title, { color: theme.colors.textPrimary }]}>Masukkan PIN 6 Digit</Text>
        <TextInput
          value={pin}
          onChangeText={setPin}
          keyboardType="number-pad"
          secureTextEntry
          maxLength={6}
          placeholder="••••••"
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
        <AppButton label="Buka dengan PIN" onPress={() => void handleUnlockPin()} />
        <AppButton label="Gunakan Biometrik" variant="secondary" onPress={() => void handleBiometric()} />
      </AppCard>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: spacing.xl, justifyContent: 'center', gap: spacing.lg },
  title: { fontSize: 18, fontWeight: '700' },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    fontSize: 18,
    letterSpacing: 6,
    textAlign: 'center',
  },
});
