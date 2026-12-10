import { QueryClientProvider } from '@tanstack/react-query';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import {
  authLock,
  initializeAppInfrastructure,
  queryClient,
} from '../src/infrastructure/app-container';
import { categoriesService } from '../src/modules/services';
import { useSessionStore } from '../src/shared/state/session.store';
import { ModuleErrorBoundary } from '../src/shared/ui/ModuleErrorBoundary';
import { useAppTheme } from '../src/shared/ui/Primitives';

function RootNavigatorGate() {
  const router = useRouter();
  const segments = useSegments();
  const theme = useAppTheme();
  const isLocked = useSessionStore((s) => s.isLocked);
  const setLocked = useSessionStore((s) => s.setLocked);
  const activeScopeId = useSessionStore((s) => s.activeScopeId);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    async function bootstrap() {
      await initializeAppInfrastructure();
      await categoriesService.ensureDefaultCategories(activeScopeId);
      const hasPin = await authLock.hasPinConfigured();
      if (mounted) {
        if (hasPin) setLocked(true);
        setReady(true);
      }
    }
    void bootstrap();
    return () => {
      mounted = false;
    };
  }, [activeScopeId, setLocked]);

  useEffect(() => {
    if (!ready) return;
    const inLockGroup = segments[0] === '(lock)';
    if (isLocked && !inLockGroup) {
      router.replace('/(lock)');
    } else if (!isLocked && inLockGroup) {
      router.replace('/(tabs)');
    }
  }, [ready, isLocked, segments, router]);

  if (!ready) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.colors.bgCanvas,
        }}
      >
        <ActivityIndicator size="large" color={theme.colors.brandPrimary} />
      </View>
    );
  }

  return (
    <>
      <StatusBar style={theme.isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, animation: 'fade_from_bottom' }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="transaksi/tambah"
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <ModuleErrorBoundary moduleName="root">
      <QueryClientProvider client={queryClient}>
        <RootNavigatorGate />
      </QueryClientProvider>
    </ModuleErrorBoundary>
  );
}
