import { Check, ChevronDown } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  FlatList,
  Modal,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  useColorScheme,
  View,
  ViewStyle,
} from 'react-native';

import { formatMoney } from '../../core/money/money';
import { CurrencyCode } from '../../core/types/domain.types';
import { MoneMascot, MoneMood } from '../mone/MoneMascot';
import { MOTION_TIMING, useReducedMotion } from '../motion/motion';
import { useSessionStore } from '../state/session.store';
import { darkTheme, lightTheme, MoneraTheme, radius, spacing, typography } from '../theme/tokens';

export function useAppTheme(): MoneraTheme {
  const systemScheme = useColorScheme();
  const pref = useSessionStore((s) => s.themePreference);
  const isDark = pref === 'dark' || (pref === 'system' && systemScheme === 'dark');
  return isDark ? darkTheme : lightTheme;
}

export function PageContainer({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[styles.pageContainer, style]}>{children}</View>;
}

export function AppCard({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const theme = useAppTheme();
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.bgSurface,
          borderColor: theme.colors.borderSubtle,
          ...theme.shadows.card,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function GlassBadge({ label }: { label: string }) {
  const theme = useAppTheme();
  return (
    <View
      style={[
        styles.glassBadge,
        {
          backgroundColor: theme.colors.glassSurface,
          borderColor: theme.colors.glassBorder,
        },
      ]}
    >
      {/* GlassBadge always sits on the brand-colored hero (teal in both themes), so its text is fixed white
          by design — not a stray hardcode, this mirrors heroChipBg/heroChipText below. */}
      <Text style={[typography.caption, { color: '#FFFFFF' }]}>{label}</Text>
    </View>
  );
}

export function AppButton({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  icon,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
  disabled?: boolean;
  icon?: React.ReactNode;
  style?: ViewStyle;
}) {
  const theme = useAppTheme();
  const isPrimary = variant === 'primary';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: isPrimary
            ? pressed
              ? theme.colors.brandPrimaryPressed
              : theme.colors.brandPrimary
            : pressed
              ? theme.colors.borderSubtle
              : theme.colors.bgSurfaceSubtle,
          opacity: disabled ? 0.5 : 1,
        },
        style,
      ]}
    >
      {icon}
      <Text
        style={[
          styles.buttonText,
          { color: isPrimary ? theme.colors.textOnPrimary : theme.colors.textPrimary },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

/**
 * Two-to-few-option toggle (e.g. Pengeluaran/Pemasukan). Replaces ad hoc Pressable rows
 * that used to be rebuilt per-screen.
 */
export function SegmentedControl<T extends string = string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const theme = useAppTheme();
  const reduced = useReducedMotion();
  const [rowWidth, setRowWidth] = useState(0);
  const activeIdx = Math.max(0, options.findIndex((o) => o.value === value));
  const [slideX] = useState(() => new Animated.Value(0));
  const segmentWidth = rowWidth > 8 ? (rowWidth - 8 - (options.length - 1) * 4) / options.length : 0;

  useEffect(() => {
    if (segmentWidth <= 0) return;
    const target = activeIdx * (segmentWidth + 4);
    if (reduced) {
      slideX.setValue(target);
      return;
    }
    Animated.timing(slideX, {
      toValue: target,
      duration: MOTION_TIMING.small,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [activeIdx, segmentWidth, reduced, slideX]);

  return (
    <View
      onLayout={(e) => setRowWidth(e.nativeEvent.layout.width)}
      style={[styles.segmentRow, { backgroundColor: theme.colors.bgSurfaceSubtle }]}
    >
      {segmentWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.segmentIndicator,
            {
              width: segmentWidth,
              backgroundColor: theme.colors.brandPrimary,
              transform: [{ translateX: slideX }],
            },
          ]}
        />
      ) : null}
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <Pressable
            key={opt.value}
            onPress={() => onChange(opt.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            accessibilityLabel={opt.label}
            style={[
              styles.segment,
              segmentWidth <= 0 && active && { backgroundColor: theme.colors.brandPrimary },
            ]}
          >
            <Text
              style={{
                color: active ? theme.colors.textOnPrimary : theme.colors.textPrimary,
                fontWeight: '700',
                fontSize: 13,
              }}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
  subtitle?: string;
  trailing?: string;
  leading?: React.ReactNode;
}

/**
 * Tappable field that opens a modal list to pick one option (wallet/category pickers, etc).
 * `variant="glass"` is for placing the field directly on the colored hero card.
 */
export function SelectField<T extends string = string>({
  label,
  placeholder = 'Pilih',
  value,
  options,
  onChange,
  disabled = false,
  helperText,
  errorText,
  variant = 'default',
}: {
  label: string;
  placeholder?: string;
  value: T | null;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  disabled?: boolean;
  helperText?: string;
  errorText?: string;
  variant?: 'default' | 'glass';
}) {
  const theme = useAppTheme();
  const [open, setOpen] = React.useState(false);
  const selected = options.find((o) => o.value === value) ?? null;
  const isGlass = variant === 'glass';
  const labelColor = isGlass ? 'rgba(255, 255, 255, 0.88)' : theme.colors.textSecondary;
  const valueColor = isGlass ? '#FFFFFF' : theme.colors.textPrimary;
  const subtitleColor = isGlass ? 'rgba(255, 255, 255, 0.72)' : theme.colors.textSecondary;

  return (
    <View style={{ gap: spacing.xs }}>
      <Text style={[typography.caption, { color: labelColor }]}>{label}</Text>
      <Pressable
        onPress={() => !disabled && setOpen(true)}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selected ? selected.label : placeholder}`}
        accessibilityState={{ disabled }}
        style={[
          styles.selectField,
          isGlass
            ? { backgroundColor: theme.colors.glassSurface, borderColor: theme.colors.glassBorder }
            : {
                backgroundColor: theme.colors.bgSurfaceSubtle,
                borderColor: errorText ? theme.colors.semanticExpense : theme.colors.borderSubtle,
              },
          disabled && { opacity: 0.6 },
        ]}
      >
        <View style={{ flex: 1 }}>
          {selected ? (
            <>
              <Text style={{ color: valueColor, fontSize: 15, fontWeight: '700' }} numberOfLines={1}>
                {selected.label}
              </Text>
              {selected.subtitle ? (
                <Text style={{ color: subtitleColor, fontSize: 12 }} numberOfLines={1}>
                  {selected.subtitle}
                </Text>
              ) : null}
            </>
          ) : (
            <Text style={{ color: subtitleColor, fontSize: 15 }}>{placeholder}</Text>
          )}
        </View>
        {selected?.trailing ? (
          <Text style={{ color: subtitleColor, fontSize: 13, fontWeight: '600' }}>{selected.trailing}</Text>
        ) : null}
        <ChevronDown color={isGlass ? '#FFFFFF' : theme.colors.iconMuted} size={18} />
      </Pressable>

      {errorText ? (
        <Text style={{ color: theme.colors.semanticExpense, fontSize: 12 }}>{errorText}</Text>
      ) : helperText ? (
        <Text style={{ color: isGlass ? subtitleColor : theme.colors.textSecondary, fontSize: 12 }}>
          {helperText}
        </Text>
      ) : null}

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={[styles.modalRoot, { backgroundColor: theme.colors.overlayScrim }]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setOpen(false)}
            accessibilityLabel="Tutup pilihan"
            accessibilityRole="button"
          />
          <View
            style={[
              styles.sheet,
              { backgroundColor: theme.colors.bgSurface, borderColor: theme.colors.borderSubtle },
            ]}
          >
            <Text style={[typography.h2, { color: theme.colors.textPrimary, marginBottom: spacing.sm }]}>
              {label}
            </Text>
            <FlatList
              data={options}
              keyExtractor={(item) => item.value}
              style={{ maxHeight: 360 }}
              ItemSeparatorComponent={() => (
                <View style={{ height: 1, backgroundColor: theme.colors.borderSubtle }} />
              )}
              ListEmptyComponent={
                <Text style={{ color: theme.colors.textSecondary, paddingVertical: spacing.md }}>
                  Belum ada pilihan.
                </Text>
              }
              renderItem={({ item }) => {
                const active = item.value === value;
                return (
                  <Pressable
                    onPress={() => {
                      onChange(item.value);
                      setOpen(false);
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    style={({ pressed }) => [
                      styles.optionRow,
                      { backgroundColor: pressed ? theme.colors.bgSurfaceSubtle : 'transparent' },
                    ]}
                  >
                    {item.leading}
                    <View style={{ flex: 1 }}>
                      <Text
                        style={{
                          color: theme.colors.textPrimary,
                          fontSize: 15,
                          fontWeight: active ? '700' : '500',
                        }}
                        numberOfLines={1}
                      >
                        {item.label}
                      </Text>
                      {item.subtitle ? (
                        <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }} numberOfLines={1}>
                          {item.subtitle}
                        </Text>
                      ) : null}
                    </View>
                    {item.trailing ? (
                      <Text style={{ color: theme.colors.textSecondary, fontSize: 13 }}>{item.trailing}</Text>
                    ) : null}
                    {active ? <Check color={theme.colors.brandPrimary} size={18} /> : null}
                  </Pressable>
                );
              }}
            />
            <View style={{ paddingTop: spacing.md }}>
              <AppButton label="Tutup" variant="secondary" onPress={() => setOpen(false)} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

/**
 * Simple blocking confirm/cancel dialog (e.g. "discard unsaved transaction?").
 * Deliberately not reused for destructive multi-step flows — keep those as dedicated screens.
 */
export function ConfirmationDialog({
  visible,
  title,
  description,
  confirmLabel = 'Lanjutkan',
  cancelLabel = 'Batal',
  destructive = false,
  onConfirm,
  onCancel,
}: {
  visible: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const theme = useAppTheme();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={[styles.modalRoot, styles.dialogRoot, { backgroundColor: theme.colors.overlayScrim }]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onCancel}
          accessibilityRole="button"
          accessibilityLabel={cancelLabel}
        />
        <View
          style={[
            styles.dialogCard,
            { backgroundColor: theme.colors.bgSurface, borderColor: theme.colors.borderSubtle },
          ]}
        >
          <Text style={[typography.h2, { color: theme.colors.textPrimary }]}>{title}</Text>
          {description ? (
            <Text style={{ color: theme.colors.textSecondary, fontSize: 13, marginTop: spacing.xs }}>
              {description}
            </Text>
          ) : null}
          <View style={styles.dialogActions}>
            <AppButton label={cancelLabel} variant="secondary" onPress={onCancel} style={{ flex: 1 }} />
            <AppButton
              label={confirmLabel}
              variant="primary"
              onPress={onConfirm}
              // `destructive` is intentionally not tinted red here: AppButton's text color is only
              // contrast-tuned against brandPrimary, not semanticExpense, in dark mode — pairing it
              // with a red background without also overriding text color risks a low-contrast combo.
              // The dialog's title/description carries the severity instead.
              style={{ flex: 1 }}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

/** Small labeled stat box, e.g. Total Aset / Total Liabilitas / Kekayaan Bersih on the dashboard. */
export function SummaryStat({
  label,
  amountMinor,
  tone = 'neutral',
  icon,
}: {
  label: string;
  amountMinor: number;
  tone?: 'neutral' | 'income' | 'expense';
  icon?: React.ReactNode;
}) {
  const theme = useAppTheme();
  return (
    <View style={[styles.statBox, { backgroundColor: theme.colors.bgSurfaceSubtle }]}>
      <View style={styles.statHeaderRow}>
        {icon}
        <Text style={[typography.caption, { color: theme.colors.textSecondary }]} numberOfLines={1}>
          {label}
        </Text>
      </View>
      <MoneyText amountMinor={amountMinor} tone={tone} size="md" />
    </View>
  );
}

export function MoneyText({
  amountMinor,
  currency = 'IDR',
  tone = 'neutral',
  size = 'md',
  colorOverride,
}: {
  amountMinor: number;
  currency?: CurrencyCode;
  tone?: 'neutral' | 'income' | 'expense';
  size?: 'sm' | 'md' | 'lg' | 'display';
  colorOverride?: string;
}) {
  const theme = useAppTheme();
  const color =
    colorOverride ??
    (tone === 'income'
      ? theme.colors.semanticIncome
      : tone === 'expense'
        ? theme.colors.semanticExpense
        : theme.colors.textPrimary);
  const fontSize = size === 'display' ? 32 : size === 'lg' ? 24 : size === 'md' ? 16 : 13;

  return (
    <Text
      style={{
        color,
        fontSize,
        fontWeight: size === 'display' ? '800' : size === 'lg' ? '700' : '600',
        fontVariant: ['tabular-nums'],
        letterSpacing: size === 'display' ? -0.6 : -0.2,
      }}
    >
      {formatMoney(amountMinor, currency)}
    </Text>
  );
}

/**
 * Re-exported intentional 2.5D Mone Mascot component (replaces legacy emoji placeholder).
 */
export function MoneMascotPlaceholder({
  mood = 'welcome',
  caption,
}: {
  mood?: MoneMood;
  caption?: string;
}) {
  return <MoneMascot mood={mood} caption={caption} />;
}

const styles = StyleSheet.create({
  pageContainer: {
    width: '100%',
    maxWidth: 960,
    alignSelf: 'center',
    padding: spacing.lg,
    gap: spacing.lg,
  },
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.lg,
  },
  glassBadge: {
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
  },
  button: {
    minHeight: 48,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '700',
  },
  segmentRow: {
    flexDirection: 'row',
    borderRadius: radius.md,
    padding: 4,
    gap: 4,
    position: 'relative',
  },
  segmentIndicator: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 4,
    borderRadius: radius.sm,
  },
  segment: {
    flex: 1,
    minHeight: 44,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectField: {
    minHeight: 52,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  dialogRoot: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  dialogCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.lg,
  },
  dialogActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  sheet: {
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderWidth: 1,
    borderBottomWidth: 0,
    padding: spacing.lg,
    maxHeight: '75%',
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    borderRadius: radius.sm,
  },
  statBox: {
    flex: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
    minWidth: 120,
  },
  statHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
});
