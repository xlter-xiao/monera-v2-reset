import { Tabs } from 'expo-router';
import {
  ArrowLeftRight,
  LayoutGrid,
  PieChart,
  User,
  Wallet,
} from 'lucide-react-native';
import React from 'react';

import { CustomTabBar } from '../../src/shared/ui/CustomTabBar';
import { useAppTheme } from '../../src/shared/ui/Primitives';

export default function TabsLayout() {
  const theme = useAppTheme();

  return (
    <Tabs
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        headerStyle: {
          backgroundColor: theme.colors.bgSurface,
          borderBottomColor: theme.colors.borderSubtle,
          borderBottomWidth: 1,
        },
        headerTitleStyle: {
          fontWeight: '700',
          fontSize: 18,
          color: theme.colors.textPrimary,
        },
        headerShadowVisible: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          headerShown: false,
          tabBarIcon: ({ color, size }) => <LayoutGrid color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="transaksi"
        options={{
          title: 'Aktivitas',
          headerShown: false,
          tabBarIcon: ({ color, size }) => <ArrowLeftRight color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="anggaran"
        options={{
          title: 'Rencana',
          headerShown: false,
          tabBarIcon: ({ color, size }) => <PieChart color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="aset"
        options={{
          title: 'Aset',
          tabBarIcon: ({ color, size }) => <Wallet color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="lainnya"
        options={{
          title: 'Profil',
          tabBarIcon: ({ color, size }) => <User color={color} size={size} />,
        }}
      />
    </Tabs>
  );
}
