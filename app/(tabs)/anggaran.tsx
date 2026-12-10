import { useQuery } from '@tanstack/react-query';
import {
  ChevronLeft,
  ChevronRight,
  PiggyBank,
  Plus,
  Target,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';

import { formatMoney, parseIdrInput } from '../../src/core/money/money';
import { SavingJarEntity } from '../../src/core/types/domain.types';
import { databasePort, queryClient } from '../../src/infrastructure/app-container';
import {
  assetsService,
  budgetingService,
  gamificationService,
  savingJarService,
} from '../../src/modules/services';
import { MoneMascot } from '../../src/shared/mone/MoneMascot';
import { FadeSlideIn, MotionPressable } from '../../src/shared/motion/motion';
import { useSessionStore } from '../../src/shared/state/session.store';
import { radius, spacing, typography } from '../../src/shared/theme/tokens';
import { AnimatedCounter } from '../../src/shared/ui/AnimatedCounter';
import { BottomSheet } from '../../src/shared/ui/BottomSheet';
import { CategoryIcon } from '../../src/shared/ui/CategoryIcon';
import { ModuleErrorBoundary } from '../../src/shared/ui/ModuleErrorBoundary';
import {
  AppButton,
  AppCard,
  MoneyText,
  PageContainer,
  SelectField,
  useAppTheme,
} from '../../src/shared/ui/Primitives';
import { AnimatedProgressBar, CircularProgressRing } from '../../src/shared/ui/ProgressVisuals';

function shiftMonth(monthStr: string, delta: number): string {
  const [yStr, mStr] = monthStr.split('-');
  const d = new Date(Number(yStr), Number(mStr) - 1 + delta, 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function formatMonthLabel(monthStr: string): string {
  try {
    const [yStr, mStr] = monthStr.split('-');
    const d = new Date(Number(yStr), Number(mStr) - 1, 1);
    return new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(d);
  } catch {
    return monthStr;
  }
}

export default function BudgetAndSavingScreen() {
  const theme = useAppTheme();
  const { width } = useWindowDimensions();
  const isWide = width >= 760;
  const scopeId = useSessionStore((s) => s.activeScopeId);

  const [selectedMonth, setSelectedMonth] = useState(() => new Date().toISOString().slice(0, 7));

  // Modals state
  const [budgetSheetOpen, setBudgetSheetOpen] = useState(false);
  const [budgetCategoryId, setBudgetCategoryId] = useState<string | null>(null);
  const [budgetLimitText, setBudgetLimitText] = useState('');
  const [budgetError, setBudgetError] = useState<string | null>(null);
  const [savingBudget, setSavingBudget] = useState(false);

  const [jarSheetOpen, setJarSheetOpen] = useState(false);
  const [jarTitle, setJarTitle] = useState('');
  const [jarTargetText, setJarTargetText] = useState('');
  const [jarError, setJarError] = useState<string | null>(null);
  const [savingJar, setSavingJar] = useState(false);

  const [depositJar, setDepositJar] = useState<SavingJarEntity | null>(null);
  const [depositWalletId, setDepositWalletId] = useState<string | null>(null);
  const [depositAmountText, setDepositAmountText] = useState('');
  const [depositError, setDepositError] = useState<string | null>(null);
  const [depositing, setDepositing] = useState(false);

  const budgetsQuery = useQuery({
    queryKey: ['budgets', scopeId, selectedMonth],
    queryFn: () => budgetingService.getMonthlyProgress(scopeId, selectedMonth),
  });

  const jarsQuery = useQuery({
    queryKey: ['saving-jars', scopeId],
    queryFn: () => databasePort.savingJars.listByScope(scopeId),
  });

  const categoriesQuery = useQuery({
    queryKey: ['categories', scopeId, 'EXPENSE'],
    queryFn: () => databasePort.categories.listByScope(scopeId, 'EXPENSE'),
  });

  const assetsQuery = useQuery({
    queryKey: ['assets', scopeId],
    queryFn: () => databasePort.assets.listByScope(scopeId),
  });

  const budgets = useMemo(() => budgetsQuery.data ?? [], [budgetsQuery.data]);
  const jars = useMemo(() => jarsQuery.data ?? [], [jarsQuery.data]);
  const expenseCategories = useMemo(() => categoriesQuery.data ?? [], [categoriesQuery.data]);
  const walletAssets = useMemo(
    () => (assetsQuery.data ?? []).filter((a) => a.assetType === 'WALLET' || a.assetType === 'BUSINESS_POS'),
    [assetsQuery.data]
  );

  const categoryMap = useMemo(
    () => new Map(expenseCategories.map((c) => [c.id, c])),
    [expenseCategories]
  );

  const { totalAllocated, totalSpent, totalRemaining, utilizationRatio } = useMemo(() => {
    let alloc = 0;
    let spent = 0;
    for (const b of budgets) {
      alloc += b.budget.limitMinor;
      spent += b.spentMinor;
    }
    const rem = alloc - spent;
    const ratio = alloc > 0 ? spent / alloc : 0;
    return {
      totalAllocated: alloc,
      totalSpent: spent,
      totalRemaining: rem,
      utilizationRatio: ratio,
    };
  }, [budgets]);

  const budgetCategoryOptions = useMemo(
    () =>
      expenseCategories.map((cat) => ({
        value: cat.id,
        label: cat.name,
        leading: (
          <View style={[styles.smallBadge, { backgroundColor: theme.colors.brandMintSoft }]}>
            <CategoryIcon iconKey={cat.iconKey} color={theme.colors.brandPrimary} size={16} />
          </View>
        ),
      })),
    [expenseCategories, theme]
  );

  const walletOptions = useMemo(
    () =>
      walletAssets.map((w) => ({
        value: w.id,
        label: w.name,
        trailing: formatMoney(w.cachedBalanceMinor, w.currencyCode),
      })),
    [walletAssets]
  );

  const handleSaveBudget = async () => {
    if (savingBudget) return;
    try {
      setBudgetError(null);
      if (!budgetCategoryId) {
        setBudgetError('Pilih kategori pengeluaran terlebih dahulu.');
        return;
      }
      const limitMinor = parseIdrInput(budgetLimitText, 'IDR');
      setSavingBudget(true);
      await budgetingService.setMonthlyBudget(scopeId, budgetCategoryId, selectedMonth, limitMinor);
      await gamificationService.awardHealthyActionXp(scopeId, 'BUDGET_OR_JAR');
      await queryClient.invalidateQueries({ queryKey: ['budgets'] });
      setBudgetSheetOpen(false);
      setBudgetCategoryId(null);
      setBudgetLimitText('');
    } catch (err) {
      setBudgetError(err instanceof Error ? err.message : 'Gagal menyimpan anggaran.');
    } finally {
      setSavingBudget(false);
    }
  };

  const handleCreateJar = async () => {
    if (savingJar) return;
    try {
      setJarError(null);
      if (!jarTitle.trim()) {
        setJarError('Nama target Saving Jar wajib diisi.');
        return;
      }
      const targetMinor = parseIdrInput(jarTargetText, 'IDR');
      setSavingJar(true);
      const linkedAsset = await assetsService.createAsset({
        ownerScopeId: scopeId,
        assetType: 'SAVING_JAR',
        name: `Saving Jar: ${jarTitle.trim()}`,
        initialBalanceMinor: 0,
        targetAmountMinor: targetMinor,
      });
      await savingJarService.createJar(scopeId, linkedAsset.id, jarTitle.trim(), targetMinor);
      await gamificationService.awardHealthyActionXp(scopeId, 'BUDGET_OR_JAR');
      await queryClient.invalidateQueries({ queryKey: ['saving-jars'] });
      await queryClient.invalidateQueries({ queryKey: ['assets'] });
      setJarSheetOpen(false);
      setJarTitle('');
      setJarTargetText('');
    } catch (err) {
      setJarError(err instanceof Error ? err.message : 'Gagal membuat Saving Jar.');
    } finally {
      setSavingJar(false);
    }
  };

  const handleDeposit = async () => {
    if (!depositJar || depositing) return;
    try {
      setDepositError(null);
      const sourceId = depositWalletId ?? walletAssets[0]?.id ?? null;
      if (!sourceId) {
        setDepositError('Buat Dompet terlebih dahulu di tab Aset untuk menyetor dana.');
        return;
      }
      const amountMinor = parseIdrInput(depositAmountText, 'IDR');
      setDepositing(true);
      const updated = await savingJarService.contribute(scopeId, depositJar, sourceId, amountMinor);
      if (updated.status === 'COMPLETED') {
        await gamificationService.awardHealthyActionXp(scopeId, 'GOAL_OR_DEBT_SETTLED');
      }
      await queryClient.invalidateQueries({ queryKey: ['saving-jars'] });
      await queryClient.invalidateQueries({ queryKey: ['assets'] });
      await queryClient.invalidateQueries({ queryKey: ['transactions'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setDepositJar(null);
      setDepositAmountText('');
    } catch (err) {
      setDepositError(err instanceof Error ? err.message : 'Gagal menyetor dana.');
    } finally {
      setDepositing(false);
    }
  };

  const utilizationPct = Math.round(utilizationRatio * 100);
  const overviewToneColor =
    utilizationRatio >= 1
      ? theme.colors.semanticExpense
      : utilizationRatio >= 0.75
        ? theme.colors.semanticWarning
        : theme.colors.brandPrimary;

  return (
    <ModuleErrorBoundary moduleName="budgeting">
      <ScrollView style={{ flex: 1, backgroundColor: theme.colors.bgCanvas }}>
        <PageContainer>
          {/* Header & Month Selector */}
          <FadeSlideIn distance={6}>
            <View style={styles.headerRow}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[typography.h1, { color: theme.colors.textPrimary }]}>Rencana</Text>
                <Text style={{ color: theme.colors.textSecondary, fontSize: 13 }}>
                  Anggaran bulanan & target tabungan Saving Jar
                </Text>
              </View>

              <View
                style={[
                  styles.monthPicker,
                  { backgroundColor: theme.colors.bgSurface, borderColor: theme.colors.borderSubtle },
                ]}
              >
                <Pressable
                  onPress={() => setSelectedMonth((m) => shiftMonth(m, -1))}
                  accessibilityRole="button"
                  accessibilityLabel="Bulan sebelumnya"
                  style={styles.monthArrow}
                >
                  <ChevronLeft color={theme.colors.textPrimary} size={16} />
                </Pressable>
                <Text style={{ color: theme.colors.textPrimary, fontSize: 13, fontWeight: '700' }}>
                  {formatMonthLabel(selectedMonth)}
                </Text>
                <Pressable
                  onPress={() => setSelectedMonth((m) => shiftMonth(m, 1))}
                  accessibilityRole="button"
                  accessibilityLabel="Bulan berikutnya"
                  style={styles.monthArrow}
                >
                  <ChevronRight color={theme.colors.textPrimary} size={16} />
                </Pressable>
              </View>
            </View>
          </FadeSlideIn>

          {/* 4.1 Monthly Budget Overview */}
          <FadeSlideIn delay={40}>
            <AppCard style={{ gap: spacing.md }}>
              <View style={styles.sectionHeader}>
                <View style={styles.titleWithIcon}>
                  <View style={[styles.smallBadge, { backgroundColor: theme.colors.brandMintSoft }]}>
                    <Target color={theme.colors.brandPrimary} size={16} />
                  </View>
                  <Text style={[typography.h2, { color: theme.colors.textPrimary }]}>
                    Anggaran Bulanan
                  </Text>
                </View>

                <MotionPressable
                  onPress={() => {
                    setBudgetCategoryId(expenseCategories[0]?.id ?? null);
                    setBudgetLimitText('');
                    setBudgetError(null);
                    setBudgetSheetOpen(true);
                  }}
                  accessibilityRole="button"
                  style={[styles.smallCta, { backgroundColor: theme.colors.brandPrimary }]}
                >
                  <Plus color={theme.colors.textOnPrimary} size={14} />
                  <Text style={{ color: theme.colors.textOnPrimary, fontSize: 12, fontWeight: '700' }}>
                    Atur
                  </Text>
                </MotionPressable>
              </View>

              {budgets.length === 0 ? (
                <View style={{ gap: spacing.md }}>
                  <MoneMascot
                    compact
                    mood="reminder"
                    title="Belum ada anggaran bulan ini"
                    caption="Tetapkan batas pengeluaran per kategori agar keuanganmu lebih terarah."
                  />
                  <AppButton
                    label="Buat Anggaran Pertama"
                    icon={<Plus color={theme.colors.textOnPrimary} size={17} />}
                    onPress={() => {
                      setBudgetCategoryId(expenseCategories[0]?.id ?? null);
                      setBudgetLimitText('');
                      setBudgetError(null);
                      setBudgetSheetOpen(true);
                    }}
                  />
                </View>
              ) : (
                <>
                  <View style={styles.overviewMetrics}>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={[typography.caption, { color: theme.colors.textSecondary }]}>
                        Total Anggaran
                      </Text>
                      <AnimatedCounter valueMinor={totalAllocated} size="md" />
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={[typography.caption, { color: theme.colors.textSecondary }]}>
                        Terpakai ({utilizationPct}%)
                      </Text>
                      <AnimatedCounter valueMinor={totalSpent} tone="expense" size="md" />
                    </View>
                    <View style={{ flex: 1, gap: 2, alignItems: 'flex-end' }}>
                      <Text style={[typography.caption, { color: theme.colors.textSecondary }]}>
                        Sisa
                      </Text>
                      <AnimatedCounter
                        valueMinor={totalRemaining}
                        tone={totalRemaining >= 0 ? 'income' : 'expense'}
                        size="md"
                      />
                    </View>
                  </View>

                  <AnimatedProgressBar progress={utilizationRatio} color={overviewToneColor} height={10} />

                  {/* 4.2 Category Budget Allocations */}
                  <View style={{ gap: spacing.sm, marginTop: spacing.xs }}>
                    {budgets.map((item) => {
                      const cat = categoryMap.get(item.budget.categoryId);
                      const ratio = item.budget.limitMinor > 0 ? item.spentMinor / item.budget.limitMinor : 0;
                      const remaining = item.budget.limitMinor - item.spentMinor;
                      const barColor =
                        item.status === 'EXCEEDED'
                          ? theme.colors.semanticExpense
                          : item.status === 'WARNING'
                            ? theme.colors.semanticWarning
                            : theme.colors.brandPrimary;

                      return (
                        <MotionPressable
                          key={item.budget.id}
                          onPress={() => {
                            setBudgetCategoryId(item.budget.categoryId);
                            setBudgetLimitText(String(item.budget.limitMinor));
                            setBudgetError(null);
                            setBudgetSheetOpen(true);
                          }}
                          style={[
                            styles.budgetItem,
                            { backgroundColor: theme.colors.bgSurfaceSubtle },
                          ]}
                        >
                          <View style={styles.budgetItemTop}>
                            <View style={styles.titleWithIcon}>
                              <CategoryIcon iconKey={cat?.iconKey} color={barColor} size={16} />
                              <Text style={{ color: theme.colors.textPrimary, fontWeight: '700', fontSize: 14 }}>
                                {cat?.name ?? 'Kategori'}
                              </Text>
                            </View>
                            <Text style={{ color: theme.colors.textSecondary, fontSize: 12, fontWeight: '600' }}>
                              Sisa {formatMoney(remaining, 'IDR')}
                            </Text>
                          </View>

                          <AnimatedProgressBar progress={ratio} color={barColor} height={6} />

                          <View style={styles.budgetItemBottom}>
                            <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
                              Terpakai {formatMoney(item.spentMinor, 'IDR')}
                            </Text>
                            <Text style={{ color: theme.colors.textPrimary, fontSize: 12, fontWeight: '600' }}>
                              Batas {formatMoney(item.budget.limitMinor, 'IDR')}
                            </Text>
                          </View>
                        </MotionPressable>
                      );
                    })}
                  </View>
                </>
              )}
            </AppCard>
          </FadeSlideIn>

          {/* 4.3 Saving Jar Section */}
          <FadeSlideIn delay={80}>
            <View style={{ gap: spacing.md }}>
              <View style={styles.sectionHeader}>
                <View style={styles.titleWithIcon}>
                  <View style={[styles.smallBadge, { backgroundColor: theme.colors.brandMintSoft }]}>
                    <PiggyBank color={theme.colors.brandPrimary} size={16} />
                  </View>
                  <Text style={[typography.h2, { color: theme.colors.textPrimary }]}>Saving Jar</Text>
                </View>

                <MotionPressable
                  onPress={() => {
                    setJarTitle('');
                    setJarTargetText('');
                    setJarError(null);
                    setJarSheetOpen(true);
                  }}
                  accessibilityRole="button"
                  style={[styles.smallCta, { backgroundColor: theme.colors.brandPrimary }]}
                >
                  <Plus color={theme.colors.textOnPrimary} size={14} />
                  <Text style={{ color: theme.colors.textOnPrimary, fontSize: 12, fontWeight: '700' }}>
                    Target Baru
                  </Text>
                </MotionPressable>
              </View>

              {jars.length === 0 ? (
                <AppCard style={{ gap: spacing.md }}>
                  <MoneMascot
                    compact
                    mood="coin"
                    title="Wujudkan target tabunganmu"
                    caption="Pisahkan dana darurat, liburan, atau barang impian dengan Saving Jar."
                  />
                  <AppButton
                    label="Buat Saving Jar Pertama"
                    variant="secondary"
                    icon={<Plus color={theme.colors.textPrimary} size={17} />}
                    onPress={() => {
                      setJarTitle('');
                      setJarTargetText('');
                      setJarError(null);
                      setJarSheetOpen(true);
                    }}
                  />
                </AppCard>
              ) : (
                <View style={[styles.jarGrid, !isWide && styles.jarGridMobile]}>
                  {jars.map((jar) => {
                    const progress = jar.targetMinor > 0 ? jar.currentMinor / jar.targetMinor : 0;
                    const remaining = Math.max(0, jar.targetMinor - jar.currentMinor);
                    const isCompleted = jar.status === 'COMPLETED' || remaining === 0;

                    return (
                      <AppCard
                        key={jar.id}
                        style={[styles.jarCard, isWide && { width: '48.8%' }]}
                      >
                        <View style={styles.jarTop}>
                          <CircularProgressRing
                            progress={progress}
                            size={64}
                            color={isCompleted ? theme.colors.semanticIncome : theme.colors.brandPrimary}
                          />
                          <View style={{ flex: 1, gap: 3 }}>
                            <Text
                              style={{ color: theme.colors.textPrimary, fontWeight: '700', fontSize: 15 }}
                              numberOfLines={1}
                            >
                              {jar.title}
                            </Text>
                            <MoneyText amountMinor={jar.currentMinor} tone="income" size="md" />
                            <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
                              {isCompleted
                                ? 'Target tercapai!'
                                : `Kurang ${formatMoney(remaining, 'IDR')} dari ${formatMoney(jar.targetMinor, 'IDR')}`}
                            </Text>
                          </View>
                        </View>

                        {!isCompleted ? (
                          <AppButton
                            label="Setor Dana"
                            variant="secondary"
                            icon={<Plus color={theme.colors.textPrimary} size={15} />}
                            onPress={() => {
                              setDepositJar(jar);
                              setDepositWalletId(walletAssets[0]?.id ?? null);
                              setDepositAmountText('');
                              setDepositError(null);
                            }}
                          />
                        ) : null}
                      </AppCard>
                    );
                  })}
                </View>
              )}
            </View>
          </FadeSlideIn>
        </PageContainer>
      </ScrollView>

      {/* Budget Modal */}
      <BottomSheet
        visible={budgetSheetOpen}
        title="Atur Anggaran Bulanan"
        subtitle={formatMonthLabel(selectedMonth)}
        onClose={() => setBudgetSheetOpen(false)}
      >
        <View style={{ gap: spacing.md }}>
          <SelectField
            label="Kategori Pengeluaran"
            placeholder="Pilih kategori"
            value={budgetCategoryId}
            options={budgetCategoryOptions}
            onChange={setBudgetCategoryId}
          />
          <View style={{ gap: 6 }}>
            <Text style={[typography.caption, { color: theme.colors.textSecondary }]}>
              Batas Anggaran (IDR)
            </Text>
            <TextInput
              value={budgetLimitText}
              onChangeText={setBudgetLimitText}
              keyboardType="numeric"
              placeholder="Contoh: 1.500.000"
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
          </View>
          {budgetError ? (
            <Text style={{ color: theme.colors.semanticExpense, fontSize: 13 }}>{budgetError}</Text>
          ) : null}
          <AppButton
            label={savingBudget ? 'Menyimpan...' : 'Simpan Anggaran'}
            onPress={() => void handleSaveBudget()}
            disabled={savingBudget}
          />
        </View>
      </BottomSheet>

      {/* Create Saving Jar Modal */}
      <BottomSheet
        visible={jarSheetOpen}
        title="Buat Saving Jar Baru"
        subtitle="Dana terpisah untuk tujuan finansialmu"
        onClose={() => setJarSheetOpen(false)}
      >
        <View style={{ gap: spacing.md }}>
          <View style={{ gap: 6 }}>
            <Text style={[typography.caption, { color: theme.colors.textSecondary }]}>
              Nama Tujuan Tabungan
            </Text>
            <TextInput
              value={jarTitle}
              onChangeText={setJarTitle}
              placeholder="Contoh: Dana Darurat / Laptop Baru"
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
          </View>
          <View style={{ gap: 6 }}>
            <Text style={[typography.caption, { color: theme.colors.textSecondary }]}>
              Target Dana (IDR)
            </Text>
            <TextInput
              value={jarTargetText}
              onChangeText={setJarTargetText}
              keyboardType="numeric"
              placeholder="Contoh: 5.000.000"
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
          </View>
          {jarError ? (
            <Text style={{ color: theme.colors.semanticExpense, fontSize: 13 }}>{jarError}</Text>
          ) : null}
          <AppButton
            label={savingJar ? 'Membuat...' : 'Simpan Saving Jar'}
            onPress={() => void handleCreateJar()}
            disabled={savingJar}
          />
        </View>
      </BottomSheet>

      {/* Deposit to Saving Jar Modal */}
      <BottomSheet
        visible={depositJar !== null}
        title="Setor ke Saving Jar"
        subtitle={depositJar?.title}
        onClose={() => setDepositJar(null)}
      >
        <View style={{ gap: spacing.md }}>
          <SelectField
            label="Dari Dompet"
            placeholder="Pilih dompet sumber"
            value={depositWalletId}
            options={walletOptions}
            onChange={setDepositWalletId}
          />
          <View style={{ gap: 6 }}>
            <Text style={[typography.caption, { color: theme.colors.textSecondary }]}>
              Nominal Setoran (IDR)
            </Text>
            <TextInput
              value={depositAmountText}
              onChangeText={setDepositAmountText}
              keyboardType="numeric"
              placeholder="Contoh: 250.000"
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
          </View>
          {depositError ? (
            <Text style={{ color: theme.colors.semanticExpense, fontSize: 13 }}>{depositError}</Text>
          ) : null}
          <AppButton
            label={depositing ? 'Menyetor...' : 'Konfirmasi Setoran'}
            onPress={() => void handleDeposit()}
            disabled={depositing}
          />
        </View>
      </BottomSheet>
    </ModuleErrorBoundary>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    flexWrap: 'wrap',
  },
  monthPicker: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.pill,
    borderWidth: 1,
    paddingHorizontal: 6,
    minHeight: 40,
    gap: 6,
  },
  monthArrow: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  titleWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  smallBadge: {
    width: 32,
    height: 32,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallCta: {
    minHeight: 34,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  overviewMetrics: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  budgetItem: {
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
  },
  budgetItemTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  budgetItemBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  jarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  jarGridMobile: {
    flexDirection: 'column',
  },
  jarCard: {
    gap: spacing.md,
  },
  jarTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    fontSize: 15,
  },
});
