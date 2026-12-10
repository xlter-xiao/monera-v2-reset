import { ArrowLeft, X } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { radius, spacing, typography } from '../theme/tokens';
import { useAppTheme } from './Primitives';

/**
 * Shared secondary-page header (Phase 2 — Navigation Overhaul).
 * The root layout renders routes via a bare <Slot/>, so expo-router does NOT provide an
 * automatic back/close button for any screen outside the (tabs) group — this component is
 * what every secondary screen should use instead, so exit behavior is consistent everywhere.
 */
export function AppHeader({
  title,
  subtitle,
  mode = 'back',
  onPress,
  rightAction,
}: {
  title: string;
  subtitle?: string;
  /** 'back' shows a left chevron (drill-down screens), 'close' shows an X (modal-like flows like Add Transaction). */
  mode?: 'back' | 'close';
  onPress: () => void;
  rightAction?: React.ReactNode;
}) {
  const theme = useAppTheme();
  const Icon = mode === 'close' ? X : ArrowLeft;

  return (
    <View
      style={[
        styles.row,
        { backgroundColor: theme.colors.bgSurface, borderBottomColor: theme.colors.borderSubtle },
      ]}
    >
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={mode === 'close' ? 'Tutup' : 'Kembali'}
        hitSlop={8}
        style={({ pressed }) => [
          styles.iconBtn,
          { backgroundColor: pressed ? theme.colors.bgSurfaceSubtle : 'transparent' },
        ]}
      >
        <Icon color={theme.colors.textPrimary} size={22} />
      </Pressable>

      <View style={styles.titleWrap}>
        <Text style={[typography.h2, { color: theme.colors.textPrimary }]} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>

      <View style={styles.rightSlot}>{rightAction}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    paddingHorizontal: spacing.sm,
    borderBottomWidth: 1,
    gap: spacing.sm,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleWrap: { flex: 1 },
  rightSlot: { minWidth: 40, alignItems: 'flex-end' },
});
