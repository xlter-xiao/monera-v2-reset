import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronRight,
  Eye,
  EyeOff,
  Plus,
  User,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

import { formatMoney } from '../../src/core/money/money';
import { databasePort } from '../../src/infrastructure/app-container';
import { MoneMascot } from '../../src/shared/mone/MoneMascot';
import { FadeSlideIn, MotionPressable } from '../../src/shared/motion/motion';
import { useSessionStore } from '../../src/shared/state/session.store';
import { radius, spacing, typography } from '../../src/shared/theme/tokens';
import { AnimatedCounter } from '../../src/shared/ui/AnimatedCounter';
import { ASSET_CATEGORY_META } from '../../src/shared/ui/asset-meta';
import { CategoryIcon } from '../../src/shared/ui/CategoryIcon';
import { ModuleErrorBoundary } from '../../src/shared/ui/ModuleErrorBoundary';
import {
  AppCard,
  GlassBadge,
  MoneyText,
  PageContainer,
  useAppTheme,
} from '../../src/shared/ui/Primitives';
import { AnimatedProgressBar } from '../../src/shared/ui/ProgressVisuals';

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 11) return 'Selamat Pagi';
  if (hour < 15) return 'Selamat Siang';
  if (hour < 19) return 'Selamat Sore';
  return 'Selamat Malam';
}

export default function DashboardScreen() {
  const router = useRouter();
  const theme = useAppTheme();
  const { width } = useWindowDimensions();
  const isWide = width >= 760;
  const scopeId = useSessionStore((s) => s.activeScopeId);
  const currentMonth = new Date().toISOString().slice(0, 7);
  const [balanceHidden, setBalanceHidden] = useState(false);
  const [moneTipAlt, setMoneTipAlt] = useState(false);

  const assetsQuery = useQuery({
    queryKey: ['assets', scopeId],
    queryFn: () => databasePort.assets.listByScope(scopeId),
  });

  const summaryQuery = useQuery({
    queryKey: ['dashboard', scopeId, currentMonth],
    queryFn: () => databasePort.transactions.getMonthlySummary(scopeId, currentMonth),
  });

  const recentTxQuery = useQuery({
    queryKey: ['transactions', scopeId, 'recent'],
    queryFn: () => databasePort.transactions.listByScope(scopeId, { limit: 4 }),
  });

  const categoriesQuery = useQuery({
    queryKey: ['categories', scopeId],
    queryFn: () => databasePort.categories.listByScope(scopeId),
  });

  const assets = useMemo(() => assetsQuery.data ?? [], [assetsQuery.data]);
  const recentTxs = useMemo(() => recentTxQuery.data ?? [], [recentTxQuery.data]);
  const categoryMap = useMemo(
    () => new Map((categoriesQuery.data ?? []).map((c) => [c.id, c])),
    [categoriesQuery.data]
  );

  const { totalAssetsMinor, totalLiabilitiesMinor, netWorthMinor } = useMemo(() => {
    let pos = 0;
    let liab = 0;
    for (const a of assets) {
      if (a.cachedBalanceMinor >= 0) pos += a.cachedBalanceMinor;
      else liab += Math.abs(a.cachedBalanceMinor);
    }
    return { totalAssetsMinor: pos, totalLiabilitiesMinor: liab, netWorthMinor: pos - liab };
  }, [assets]);

  const incomeMinor = summaryQuery.data?.incomeMinor ?? 0;
  const expenseMinor = summaryQuery.data?.expenseMinor ?? 0;
  const netCashflowMinor = incomeMinor - expenseMinor;
  const totalFlow = incomeMinor + expenseMinor;
  const incomeRatio = totalFlow > 0 ? Math.round((incomeMinor / totalFlow) * 100) : 50;

  const dateLabel = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(new Date());
    } catch {
      return currentMonth;
    }
  }, [currentMonth]);

  const moneContext = useMemo(() => {
    if (assets.length === 0) {
      return {
        mood: 'empty' as const,
        title: 'Mulai dengan dompet pertamamu',
        caption: 'Tambahkan dompet di tab Aset agar Mone bisa merangkum saldo dan arus kasmu.',
      };
    }
    if (recentTxs.length === 0) {
      return {
        mood: 'welcome' as const,
        title: 'Siap mencatat hari ini?',
        caption: 'Catat pemasukan atau pengeluaran kecil sekalipun agar anggaranmu tetap terkendali.',
      };
    }
    if (expenseMinor > incomeMinor && expenseMinor > 0) {
      return {
        mood: 'reminder' as const,
        title: 'Pengeluaran lebih besar dari pemasukan',
        caption: 'Bulan ini pengeluaranmu melampaui pemasukan tercatat. Yuk cek rinciannya di Aktivitas.',
      };
    }
    return {
      mood: 'coin' as const,
      title: 'Arus kasmu terjaga rapi',
      caption: `${recentTxs.length} aktivitas terbaru tercatat aman. Pertahankan kebiasaan baik ini!`,
    };
  }, [assets.length, recentTxs.length, expenseMinor, incomeMinor]);

  return (
    <ModuleErrorBoundary moduleName="dashboard">
      <ScrollView style={{ flex: 1, backgroundColor: theme.colors.bgCanvas }}>
        <PageContainer>
          {/* A. Personalized Dashboard Header */}
          <FadeSlideIn distance={6}>
            <View style={styles.topHeader}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ color: theme.colors.textSecondary, fontSize: 12, fontWeight: '600' }}>
                  {dateLabel}
                </Text>
                <Text style={[typography.h1, { color: theme.colors.textPrimary }]}>
                  {getGreeting()}, Sobat MONERA
                </Text>
              </View>
              <MotionPressable
                onPress={() => router.push('/(tabs)/lainnya')}
                accessibilityRole="button"
                accessibilityLabel="Buka profil dan pengaturan"
                style={[
                  styles.avatarBtn,
                  {
                    backgroundColor: theme.colors.brandMintSoft,
                    borderColor: theme.colors.borderSubtle,
                  },
                ]}
              >
                <User color={theme.colors.brandPrimary} size={18} />
              </MotionPressable>
            </View>
          </FadeSlideIn>

          {/* B. Hero Financial Overview */}
          <FadeSlideIn delay={40}>
            <View
              style={[
                styles.heroCard,
                {
                  backgroundColor: theme.colors.brandPrimary,
                  ...theme.shadows.hero,
                },
              ]}
            >
              <View style={styles.heroGlossTop} pointerEvents="none" />
              <View style={styles.heroGlossBottom} pointerEvents="none" />

              <View style={[styles.heroTopRow, isWide && styles.heroTopRowWide]}>
                <View style={{ gap: 6, flex: 1 }}>
                  <View style={styles.heroBadgeRow}>
                    <GlassBadge label="KEKAYAAN BERSIH" />
                    <Pressable
                      onPress={() => setBalanceHidden((v) => !v)}
                      accessibilityRole="button"
                      accessibilityLabel={balanceHidden ? 'Tampilkan saldo' : 'Sembunyikan saldo'}
                      hitSlop={8}
                      style={[
                        styles.eyeBtn,
                        {
                          backgroundColor: theme.colors.glassSurface,
                          borderColor: theme.colors.glassBorder,
                        },
                      ]}
                    >
                      {balanceHidden ? (
                        <EyeOff color="#FFFFFF" size={15} />
                      ) : (
                        <Eye color="#FFFFFF" size={15} />
                      )}
                    </Pressable>
                  </View>
                  <AnimatedCounter
                    valueMinor={netWorthMinor}
                    size="display"
                    colorOverride="#FFFFFF"
                    masked={balanceHidden}
                  />
                  <View style={styles.heroSubRow}>
                    <Text style={styles.heroSub}>
                      Aset {balanceHidden ? 'Rp••••••' : formatMoney(totalAssetsMinor, 'IDR')}
                    </Text>
                    <Text style={styles.heroDot}>•</Text>
                    <Text style={styles.heroSub}>
                      Liabilitas {balanceHidden ? 'Rp••••••' : formatMoney(totalLiabilitiesMinor, 'IDR')}
                    </Text>
                  </View>
                </View>

                <MotionPressable
                  onPress={() => router.push('/transaksi/tambah')}
                  accessibilityRole="button"
                  accessibilityLabel="Catat transaksi baru"
                  style={styles.quickActionBtn}
                >
                  <Plus color="#0F766E" size={18} strokeWidth={2.6} />
                  <Text style={styles.quickActionText}>Catat Transaksi</Text>
                </MotionPressable>
              </View>
            </View>
          </FadeSlideIn>

          {/* C. Cash Flow Overview + Visual Comparison Bar */}
          <FadeSlideIn delay={80}>
            <AppCard style={{ gap: spacing.md }}>
              <View style={styles.sectionHeader}>
                <Text style={[typography.h2, { color: theme.colors.textPrimary }]}>
                  Arus Kas Bulan Ini
                </Text>
                <Text
                  style={{
                    color:
                      netCashflowMinor >= 0 ? theme.colors.semanticIncome : theme.colors.semanticExpense,
                    fontSize: 13,
                    fontWeight: '700',
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  Arus Bersih {netCashflowMinor >= 0 ? '+' : ''}
                  {formatMoney(netCashflowMinor, 'IDR')}
                </Text>
              </View>

              <View style={[styles.cashflowRow, !isWide && styles.cashflowRowMobile]}>
                <View
                  style={[
                    styles.flowTile,
                    { backgroundColor: theme.colors.bgSurfaceSubtle },
                  ]}
                >
                  <View style={styles.flowTileTop}>
                    <View style={[styles.iconCircle, { backgroundColor: theme.colors.semanticIncomeSoft }]}>
                      <ArrowDownLeft color={theme.colors.semanticIncome} size={16} />
                    </View>
                    <Text style={[typography.caption, { color: theme.colors.textSecondary }]}>
                      Pemasukan
                    </Text>
                  </View>
                  <AnimatedCounter
                    valueMinor={incomeMinor}
                    tone="income"
                    size="lg"
                    masked={balanceHidden}
                  />
                </View>

                <View
                  style={[
                    styles.flowTile,
                    { backgroundColor: theme.colors.bgSurfaceSubtle },
                  ]}
                >
                  <View style={styles.flowTileTop}>
                    <View style={[styles.iconCircle, { backgroundColor: theme.colors.semanticExpenseSoft }]}>
                      <ArrowUpRight color={theme.colors.semanticExpense} size={16} />
                    </View>
                    <Text style={[typography.caption, { color: theme.colors.textSecondary }]}>
                      Pengeluaran
                    </Text>
                  </View>
                  <AnimatedCounter
                    valueMinor={expenseMinor}
                    tone="expense"
                    size="lg"
                    masked={balanceHidden}
                  />
                </View>
              </View>

              {/* Compact Visual Ratio Bar */}
              <View style={{ gap: 4 }}>
                <AnimatedProgressBar
                  progress={totalFlow === 0 ? 0 : incomeRatio / 100}
                  color={totalFlow === 0 ? theme.colors.borderSubtle : theme.colors.semanticIncome}
                  trackColor={totalFlow === 0 ? theme.colors.bgSurfaceSubtle : theme.colors.semanticExpenseSoft}
                />
                <Text style={{ color: theme.colors.textSecondary, fontSize: 11 }}>
                  {totalFlow === 0
                    ? 'Belum ada pemasukan atau pengeluaran tercatat bulan ini.'
                    : `Rasio pemasukan ${incomeRatio}% vs pengeluaran ${100 - incomeRatio}%`}
                </Text>
              </View>
            </AppCard>
          </FadeSlideIn>

          {/* D. Compact Contextual Interactive Mone Companion */}
          <FadeSlideIn delay={120}>
            <MotionPressable
              onPress={() => setMoneTipAlt((v) => !v)}
              accessibilityRole="button"
              accessibilityLabel="Interaksi dengan Mone"
            >
              <MoneMascot
                compact
                mood={moneContext.mood}
                title={moneTipAlt ? 'Tips Mone Hari Ini' : moneContext.title}
                caption={
                  moneTipAlt
                    ? 'Sisihkan minimal 10% pemasukan ke Saving Jar sebelum mulai belanja bulanan.'
                    : moneContext.caption
                }
              />
            </MotionPressable>
          </FadeSlideIn>

          {/* E & F. Asymmetric Two-Column Summary on Desktop */}
          <View style={[styles.gridRow, !isWide && styles.gridCol]}>
            <AppCard style={{ flex: 5, gap: spacing.md }}>
              <View style={styles.sectionHeader}>
                <Text style={[typography.h2, { color: theme.colors.textPrimary }]}>Aset Utama</Text>
                <Pressable
                  onPress={() => router.push('/(tabs)/aset')}
                  style={styles.linkBtn}
                  accessibilityRole="button"
                >
                  <Text style={[typography.caption, { color: theme.colors.brandPrimary }]}>Kelola</Text>
                  <ChevronRight color={theme.colors.brandPrimary} size={15} />
                </Pressable>
              </View>

              {assets.length === 0 ? (
                <Text style={{ color: theme.colors.textSecondary, fontSize: 13 }}>
                  Belum ada aset. Ketuk Kelola untuk membuat dompet pertama.
                </Text>
              ) : (
                assets.slice(0, 4).map((asset, idx) => {
                  const meta = ASSET_CATEGORY_META[asset.assetType];
                  return (
                    <View
                      key={asset.id}
                      style={[
                        styles.listItem,
                        idx < Math.min(assets.length, 4) - 1 && {
                          borderBottomWidth: 1,
                          borderBottomColor: theme.colors.borderSubtle,
                        },
                      ]}
                    >
                      <View style={styles.listItemLeft}>
                        <View style={[styles.smallBadge, { backgroundColor: theme.colors.brandMintSoft }]}>
                          {meta.renderIcon(theme.colors.brandPrimary, 16)}
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text
                            style={{ color: theme.colors.textPrimary, fontWeight: '600', fontSize: 14 }}
                            numberOfLines={1}
                          >
                            {asset.name}
                          </Text>
                          <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
                            {meta.label}
                          </Text>
                        </View>
                      </View>
                      <MoneyText amountMinor={asset.cachedBalanceMinor} size="sm" />
                    </View>
                  );
                })
              )}
            </AppCard>

            <AppCard style={{ flex: 7, gap: spacing.md }}>
              <View style={styles.sectionHeader}>
                <Text style={[typography.h2, { color: theme.colors.textPrimary }]}>
                  Aktivitas Terbaru
                </Text>
                <Pressable
                  onPress={() => router.push('/(tabs)/transaksi')}
                  style={styles.linkBtn}
                  accessibilityRole="button"
                >
                  <Text style={[typography.caption, { color: theme.colors.brandPrimary }]}>Semua</Text>
                  <ChevronRight color={theme.colors.brandPrimary} size={15} />
                </Pressable>
              </View>

              {recentTxs.length === 0 ? (
                <Text style={{ color: theme.colors.textSecondary, fontSize: 13 }}>
                  Belum ada transaksi tercatat. Ketuk Catat Transaksi di atas.
                </Text>
              ) : (
                recentTxs.map((tx, idx) => {
                  const category = tx.categoryId ? categoryMap.get(tx.categoryId) : undefined;
                  const toneColor =
                    tx.txKind === 'INCOME'
                      ? theme.colors.semanticIncome
                      : tx.txKind === 'EXPENSE'
                        ? theme.colors.semanticExpense
                        : theme.colors.brandPrimary;
                  const toneBg =
                    tx.txKind === 'INCOME'
                      ? theme.colors.semanticIncomeSoft
                      : tx.txKind === 'EXPENSE'
                        ? theme.colors.semanticExpenseSoft
                        : theme.colors.brandMintSoft;

                  return (
                    <Pressable
                      key={tx.id}
                      onPress={() => router.push('/(tabs)/transaksi')}
                      style={[
                        styles.listItem,
                        idx < recentTxs.length - 1 && {
                          borderBottomWidth: 1,
                          borderBottomColor: theme.colors.borderSubtle,
                        },
                      ]}
                    >
                      <View style={styles.listItemLeft}>
                        <View style={[styles.smallBadge, { backgroundColor: toneBg }]}>
                          <CategoryIcon
                            iconKey={category?.iconKey}
                            txKind={tx.txKind}
                            color={toneColor}
                            size={16}
                          />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text
                            style={{ color: theme.colors.textPrimary, fontWeight: '600', fontSize: 14 }}
                            numberOfLines={1}
                          >
                            {tx.note || tx.txKind}
                          </Text>
                          <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
                            {tx.occurredAt.slice(0, 10)} •{' '}
                            {tx.status === 'REVERSED' ? 'Dibatalkan' : 'Tercatat'}
                          </Text>
                        </View>
                      </View>
                      <MoneyText
                        amountMinor={tx.amountMinor}
                        size="sm"
                        tone={
                          tx.txKind === 'INCOME'
                            ? 'income'
                            : tx.txKind === 'EXPENSE'
                              ? 'expense'
                              : 'neutral'
                        }
                      />
                    </Pressable>
                  );
                })
              )}
            </AppCard>
          </View>
        </PageContainer>
      </ScrollView>
    </ModuleErrorBoundary>
  );
}

const styles = StyleSheet.create({
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  avatarBtn: {
    width: 42,
    height: 42,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCard: {
    borderRadius: radius.xl,
    padding: spacing.xl,
    overflow: 'hidden',
    position: 'relative',
  },
  heroGlossTop: {
    position: 'absolute',
    top: -60,
    right: -40,
    width: 190,
    height: 190,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  heroGlossBottom: {
    position: 'absolute',
    bottom: -70,
    left: -30,
    width: 160,
    height: 160,
    borderRadius: 999,
    backgroundColor: 'rgba(15, 118, 110, 0.35)',
  },
  heroTopRow: {
    gap: spacing.lg,
  },
  heroTopRowWide: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  eyeBtn: {
    width: 30,
    height: 30,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  heroSub: {
    color: 'rgba(255, 255, 255, 0.84)',
    fontSize: 12,
    fontWeight: '600',
  },
  heroDot: {
    color: 'rgba(255, 255, 255, 0.55)',
    fontSize: 12,
  },
  quickActionBtn: {
    minHeight: 46,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    alignSelf: 'flex-start',
  },
  quickActionText: {
    color: '#0F766E',
    fontWeight: '700',
    fontSize: 14,
  },
  cashflowRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  cashflowRowMobile: {
    flexDirection: 'column',
  },
  flowTile: {
    flex: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 6,
  },
  flowTileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconCircle: {
    width: 28,
    height: 28,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ratioTrack: {
    height: 8,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  ratioFill: {
    height: '100%',
    borderRadius: radius.pill,
  },
  gridRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  gridCol: {
    flexDirection: 'column',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  linkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 34,
    gap: 2,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  listItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
  },
  smallBadge: {
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
