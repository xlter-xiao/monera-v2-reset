import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import {
  Plus,
  RotateCcw,
  Search,
  Wallet,
  X,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { formatMoney } from '../../src/core/money/money';
import { TransactionEntity, TxKind } from '../../src/core/types/domain.types';
import { databasePort } from '../../src/infrastructure/app-container';
import { transactionsService } from '../../src/modules/services';
import { MoneMascot } from '../../src/shared/mone/MoneMascot';
import { FadeSlideIn, MotionPressable } from '../../src/shared/motion/motion';
import { useSessionStore } from '../../src/shared/state/session.store';
import { radius, spacing, typography } from '../../src/shared/theme/tokens';
import { AnimatedCounter } from '../../src/shared/ui/AnimatedCounter';
import { BottomSheet } from '../../src/shared/ui/BottomSheet';
import { CategoryIcon } from '../../src/shared/ui/CategoryIcon';
import { FilterChips } from '../../src/shared/ui/FilterChips';
import { ModuleErrorBoundary } from '../../src/shared/ui/ModuleErrorBoundary';
import {
  AppButton,
  AppCard,
  ConfirmationDialog,
  MoneyText,
  PageContainer,
  useAppTheme,
} from '../../src/shared/ui/Primitives';

type TypeFilter = 'ALL' | 'EXPENSE' | 'INCOME' | 'TRANSFER';
type StatusFilter = 'ALL' | 'POSTED' | 'REVERSED';

const STATUS_LABEL: Record<string, string> = {
  POSTED: 'Tercatat',
  REVERSED: 'Dibatalkan',
};

const TX_KIND_LABEL: Record<TxKind, string> = {
  EXPENSE: 'Pengeluaran',
  INCOME: 'Pemasukan',
  TRANSFER: 'Transfer',
  REVERSAL: 'Pembatalan',
  ADJUSTMENT: 'Penyesuaian',
};

function getDateGroupLabel(isoDate: string): string {
  const datePart = isoDate.slice(0, 10);
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const yesterdayDate = new Date(now);
  yesterdayDate.setDate(now.getDate() - 1);
  const yesterday = yesterdayDate.toISOString().slice(0, 10);

  if (datePart === today) return 'HARI INI';
  if (datePart === yesterday) return 'KEMARIN';

  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
      .format(new Date(isoDate))
      .toUpperCase();
  } catch {
    return datePart;
  }
}

export default function TransactionsScreen() {
  const router = useRouter();
  const theme = useAppTheme();
  const scopeId = useSessionStore((s) => s.activeScopeId);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('ALL');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [walletFilter, setWalletFilter] = useState<string>('ALL');
  const [walletPickerOpen, setWalletPickerOpen] = useState(false);
  const [selectedTx, setSelectedTx] = useState<TransactionEntity | null>(null);
  const [confirmReverseTx, setConfirmReverseTx] = useState<TransactionEntity | null>(null);
  const [reversing, setReversing] = useState(false);

  const txQuery = useQuery({
    queryKey: ['transactions', scopeId],
    queryFn: () => databasePort.transactions.listByScope(scopeId, { limit: 200 }),
  });

  const assetsQuery = useQuery({
    queryKey: ['assets', scopeId],
    queryFn: () => databasePort.assets.listByScope(scopeId, true),
  });

  const categoriesQuery = useQuery({
    queryKey: ['categories', scopeId],
    queryFn: () => databasePort.categories.listByScope(scopeId),
  });

  const assetMap = useMemo(
    () => new Map((assetsQuery.data ?? []).map((a) => [a.id, a])),
    [assetsQuery.data]
  );
  const categoryMap = useMemo(
    () => new Map((categoriesQuery.data ?? []).map((c) => [c.id, c])),
    [categoriesQuery.data]
  );

  const allTransactions = useMemo(() => txQuery.data ?? [], [txQuery.data]);

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allTransactions.filter((tx) => {
      if (typeFilter !== 'ALL' && tx.txKind !== typeFilter) return false;
      if (statusFilter !== 'ALL' && tx.status !== statusFilter) return false;
      if (
        walletFilter !== 'ALL' &&
        tx.assetId !== walletFilter &&
        tx.counterpartyAssetId !== walletFilter
      ) {
        return false;
      }
      if (q) {
        const catName = (tx.categoryId ? categoryMap.get(tx.categoryId)?.name : '') ?? '';
        const assetName = assetMap.get(tx.assetId)?.name ?? '';
        const noteText = tx.note ?? '';
        const haystack = `${noteText} ${catName} ${assetName} ${TX_KIND_LABEL[tx.txKind]}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [allTransactions, typeFilter, statusFilter, walletFilter, searchQuery, categoryMap, assetMap]);

  const periodSummary = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of filteredTransactions) {
      if (tx.status !== 'POSTED') continue;
      if (tx.txKind === 'INCOME') income += tx.amountMinor;
      if (tx.txKind === 'EXPENSE') expense += tx.amountMinor;
    }
    return { income, expense, net: income - expense };
  }, [filteredTransactions]);

  const groupedSections = useMemo(() => {
    const groups: { title: string; items: TransactionEntity[] }[] = [];
    const byLabel = new Map<string, TransactionEntity[]>();
    for (const tx of filteredTransactions) {
      const label = getDateGroupLabel(tx.occurredAt);
      let list = byLabel.get(label);
      if (!list) {
        list = [];
        byLabel.set(label, list);
        groups.push({ title: label, items: list });
      }
      list.push(tx);
    }
    return groups;
  }, [filteredTransactions]);

  const handleConfirmReverse = async () => {
    if (!confirmReverseTx || reversing) return;
    try {
      setReversing(true);
      await transactionsService.reverseTransaction(scopeId, confirmReverseTx.id);
      setConfirmReverseTx(null);
      setSelectedTx(null);
    } catch (err) {
      Alert.alert('Gagal', err instanceof Error ? err.message : 'Tidak dapat membatalkan transaksi.');
    } finally {
      setReversing(false);
    }
  };

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    typeFilter !== 'ALL' ||
    statusFilter !== 'ALL' ||
    walletFilter !== 'ALL';

  const resetFilters = () => {
    setSearchQuery('');
    setTypeFilter('ALL');
    setStatusFilter('ALL');
    setWalletFilter('ALL');
  };

  return (
    <ModuleErrorBoundary moduleName="transactions">
      <ScrollView style={{ flex: 1, backgroundColor: theme.colors.bgCanvas }}>
        <PageContainer>
          {/* A. Transaction Header */}
          <FadeSlideIn>
            <View style={styles.headerRow}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[typography.h1, { color: theme.colors.textPrimary }]}>Aktivitas</Text>
                <Text style={{ color: theme.colors.textSecondary, fontSize: 13 }}>
                  Riwayat pemasukan, pengeluaran & transfer Anda
                </Text>
              </View>

              <MotionPressable
                onPress={() => router.push('/transaksi/tambah')}
                accessibilityRole="button"
                accessibilityLabel="Catat transaksi baru"
                style={[styles.addPill, { backgroundColor: theme.colors.brandPrimary }]}
              >
                <Plus color={theme.colors.textOnPrimary} size={16} strokeWidth={2.5} />
                <Text style={{ color: theme.colors.textOnPrimary, fontWeight: '700', fontSize: 13 }}>
                  Catat
                </Text>
              </MotionPressable>
            </View>
          </FadeSlideIn>

          {/* B. Compact Financial Summary Bar */}
          <AppCard style={styles.summaryStrip}>
            <View style={styles.summaryCol}>
              <Text style={[typography.caption, { color: theme.colors.textSecondary }]}>Pemasukan</Text>
              <AnimatedCounter valueMinor={periodSummary.income} tone="income" size="md" />
            </View>
            <View style={[styles.vDivider, { backgroundColor: theme.colors.borderSubtle }]} />
            <View style={styles.summaryCol}>
              <Text style={[typography.caption, { color: theme.colors.textSecondary }]}>Pengeluaran</Text>
              <AnimatedCounter valueMinor={periodSummary.expense} tone="expense" size="md" />
            </View>
            <View style={[styles.vDivider, { backgroundColor: theme.colors.borderSubtle }]} />
            <View style={styles.summaryCol}>
              <Text style={[typography.caption, { color: theme.colors.textSecondary }]}>Arus Bersih</Text>
              <AnimatedCounter
                valueMinor={periodSummary.net}
                tone={periodSummary.net > 0 ? 'income' : periodSummary.net < 0 ? 'expense' : 'neutral'}
                size="md"
              />
            </View>
          </AppCard>

          {/* C. Search & Filters */}
          <View style={{ gap: spacing.sm }}>
            <View
              style={[
                styles.searchBar,
                {
                  backgroundColor: theme.colors.bgSurface,
                  borderColor: searchFocused ? theme.colors.brandPrimary : theme.colors.borderSubtle,
                  borderWidth: searchFocused ? 2 : 1,
                },
              ]}
            >
              <Search color={searchFocused ? theme.colors.brandPrimary : theme.colors.textSecondary} size={18} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setSearchFocused(false)}
                placeholder="Cari catatan, kategori, atau dompet..."
                placeholderTextColor={theme.colors.textSecondary}
                accessibilityLabel="Cari transaksi"
                style={[styles.searchInput, { color: theme.colors.textPrimary }]}
              />
              {searchQuery.length > 0 ? (
                <Pressable
                  onPress={() => setSearchQuery('')}
                  accessibilityRole="button"
                  accessibilityLabel="Hapus pencarian"
                  hitSlop={8}
                >
                  <X color={theme.colors.textSecondary} size={16} />
                </Pressable>
              ) : null}
            </View>

            <FilterChips
              value={typeFilter}
              onChange={setTypeFilter}
              options={[
                { value: 'ALL', label: 'Semua' },
                { value: 'EXPENSE', label: 'Pengeluaran' },
                { value: 'INCOME', label: 'Pemasukan' },
                { value: 'TRANSFER', label: 'Transfer' },
              ]}
            />

            <View style={styles.subFilterRow}>
              <Pressable
                onPress={() => setWalletPickerOpen(true)}
                accessibilityRole="button"
                style={[
                  styles.subChip,
                  {
                    backgroundColor:
                      walletFilter !== 'ALL' ? theme.colors.brandMintSoft : theme.colors.bgSurface,
                    borderColor:
                      walletFilter !== 'ALL' ? theme.colors.brandPrimary : theme.colors.borderSubtle,
                  },
                ]}
              >
                <Wallet
                  color={walletFilter !== 'ALL' ? theme.colors.brandPrimary : theme.colors.textSecondary}
                  size={14}
                />
                <Text
                  style={{
                    color: walletFilter !== 'ALL' ? theme.colors.brandPrimary : theme.colors.textPrimary,
                    fontSize: 12,
                    fontWeight: '600',
                  }}
                >
                  {walletFilter === 'ALL'
                    ? 'Semua Dompet'
                    : assetMap.get(walletFilter)?.name ?? 'Dompet'}
                </Text>
              </Pressable>

              <Pressable
                onPress={() =>
                  setStatusFilter((prev) =>
                    prev === 'ALL' ? 'POSTED' : prev === 'POSTED' ? 'REVERSED' : 'ALL'
                  )
                }
                accessibilityRole="button"
                style={[
                  styles.subChip,
                  {
                    backgroundColor:
                      statusFilter !== 'ALL' ? theme.colors.brandMintSoft : theme.colors.bgSurface,
                    borderColor:
                      statusFilter !== 'ALL' ? theme.colors.brandPrimary : theme.colors.borderSubtle,
                  },
                ]}
              >
                <Text
                  style={{
                    color: statusFilter !== 'ALL' ? theme.colors.brandPrimary : theme.colors.textPrimary,
                    fontSize: 12,
                    fontWeight: '600',
                  }}
                >
                  Status: {statusFilter === 'ALL' ? 'Semua' : STATUS_LABEL[statusFilter]}
                </Text>
              </Pressable>
            </View>
          </View>

          {/* D. Date-Grouped Timeline */}
          {groupedSections.length === 0 ? (
            <View style={{ gap: spacing.md }}>
              <MoneMascot
                mood="empty"
                title={hasActiveFilters ? 'Tidak ada transaksi yang cocok' : 'Belum ada aktivitas'}
                caption={
                  hasActiveFilters
                    ? 'Coba ubah kata kunci pencarian atau reset filter untuk melihat semua transaksi.'
                    : 'Catat pemasukan, pengeluaran, atau transfer pertamamu agar arus kas terlihat rapi.'
                }
              />
              {hasActiveFilters ? (
                <AppButton label="Reset Filter" variant="secondary" onPress={resetFilters} />
              ) : (
                <AppButton
                  label="Catat Transaksi Pertama"
                  onPress={() => router.push('/transaksi/tambah')}
                />
              )}
            </View>
          ) : (
            <View style={{ gap: spacing.lg }}>
              {groupedSections.map((group) => (
                <View key={group.title} style={{ gap: spacing.sm }}>
                  <Text style={[styles.groupTitle, { color: theme.colors.textSecondary }]}>
                    {group.title}
                  </Text>
                  <AppCard style={styles.groupCard}>
                    {group.items.map((item, idx) => {
                      const category = item.categoryId ? categoryMap.get(item.categoryId) : undefined;
                      const asset = assetMap.get(item.assetId);
                      const counterparty = item.counterpartyAssetId
                        ? assetMap.get(item.counterpartyAssetId)
                        : undefined;
                      const isReversed = item.status === 'REVERSED';
                      const isReversalEntry = item.txKind === 'REVERSAL';

                      const badgeBg =
                        item.txKind === 'INCOME'
                          ? theme.colors.semanticIncomeSoft
                          : item.txKind === 'EXPENSE'
                            ? theme.colors.semanticExpenseSoft
                            : item.txKind === 'REVERSAL'
                              ? theme.colors.semanticWarningSoft
                              : theme.colors.brandMintSoft;

                      const badgeColor =
                        item.txKind === 'INCOME'
                          ? theme.colors.semanticIncome
                          : item.txKind === 'EXPENSE'
                            ? theme.colors.semanticExpense
                            : item.txKind === 'REVERSAL'
                              ? theme.colors.semanticWarning
                              : theme.colors.brandPrimary;

                      const subtitleText =
                        item.txKind === 'TRANSFER'
                          ? `${asset?.name ?? 'Dompet'} → ${counterparty?.name ?? 'Tujuan'}`
                          : `${category?.name ?? TX_KIND_LABEL[item.txKind]} • ${asset?.name ?? 'Aset'}`;

                      return (
                        <MotionPressable
                          key={item.id}
                          onPress={() => setSelectedTx(item)}
                          accessibilityRole="button"
                          accessibilityLabel={`Detail transaksi ${item.note || TX_KIND_LABEL[item.txKind]}`}
                          style={[
                            styles.txRow,
                            idx < group.items.length - 1 && {
                              borderBottomWidth: 1,
                              borderBottomColor: theme.colors.borderSubtle,
                            },
                            isReversed && { opacity: 0.65 },
                          ]}
                        >
                          <View style={[styles.iconBox, { backgroundColor: badgeBg }]}>
                            <CategoryIcon iconKey={category?.iconKey} txKind={item.txKind} color={badgeColor} size={18} />
                          </View>

                          <View style={{ flex: 1, gap: 2 }}>
                            <View style={styles.titleLine}>
                              <Text
                                style={{
                                  color: theme.colors.textPrimary,
                                  fontWeight: '700',
                                  fontSize: 14,
                                  flexShrink: 1,
                                }}
                                numberOfLines={1}
                              >
                                {item.note || TX_KIND_LABEL[item.txKind]}
                              </Text>
                              {isReversed || isReversalEntry ? (
                                <View
                                  style={[
                                    styles.statusPill,
                                    { backgroundColor: theme.colors.semanticWarningSoft },
                                  ]}
                                >
                                  <Text
                                    style={{
                                      color: theme.colors.semanticWarning,
                                      fontSize: 10,
                                      fontWeight: '700',
                                    }}
                                  >
                                    {isReversalEntry ? 'Pembatalan' : 'Dibatalkan'}
                                  </Text>
                                </View>
                              ) : null}
                            </View>
                            <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }} numberOfLines={1}>
                              {subtitleText}
                            </Text>
                          </View>

                          <View style={{ alignItems: 'flex-end', gap: 2 }}>
                            <Text
                              style={{
                                color:
                                  item.txKind === 'INCOME'
                                    ? theme.colors.semanticIncome
                                    : item.txKind === 'EXPENSE'
                                      ? theme.colors.semanticExpense
                                      : theme.colors.textPrimary,
                                fontSize: 14,
                                fontWeight: '700',
                                fontVariant: ['tabular-nums'],
                                textDecorationLine: isReversed ? 'line-through' : 'none',
                              }}
                            >
                              {item.txKind === 'INCOME' ? '+' : item.txKind === 'EXPENSE' ? '-' : ''}
                              {formatMoney(item.amountMinor, item.currencyCode)}
                            </Text>
                            <Text style={{ color: theme.colors.textSecondary, fontSize: 11 }}>
                              {item.occurredAt.slice(11, 16) || '—'}
                            </Text>
                          </View>
                        </MotionPressable>
                      );
                    })}
                  </AppCard>
                </View>
              ))}
            </View>
          )}
        </PageContainer>
      </ScrollView>

      {/* Wallet Filter BottomSheet */}
      <BottomSheet
        visible={walletPickerOpen}
        title="Filter Dompet"
        onClose={() => setWalletPickerOpen(false)}
      >
        <ScrollView style={{ maxHeight: 340 }}>
          <Pressable
            onPress={() => {
              setWalletFilter('ALL');
              setWalletPickerOpen(false);
            }}
            style={styles.sheetOption}
          >
            <Text style={{ color: theme.colors.textPrimary, fontWeight: walletFilter === 'ALL' ? '700' : '500' }}>
              Semua Dompet & Aset
            </Text>
          </Pressable>
          {(assetsQuery.data ?? []).map((a) => (
            <Pressable
              key={a.id}
              onPress={() => {
                setWalletFilter(a.id);
                setWalletPickerOpen(false);
              }}
              style={[styles.sheetOption, { borderTopWidth: 1, borderTopColor: theme.colors.borderSubtle }]}
            >
              <Text style={{ color: theme.colors.textPrimary, fontWeight: walletFilter === a.id ? '700' : '500' }}>
                {a.name}
              </Text>
              <MoneyText amountMinor={a.cachedBalanceMinor} size="sm" />
            </Pressable>
          ))}
        </ScrollView>
      </BottomSheet>

      {/* Transaction Detail BottomSheet */}
      <BottomSheet
        visible={selectedTx !== null}
        title="Detail Transaksi"
        subtitle={selectedTx ? TX_KIND_LABEL[selectedTx.txKind] : undefined}
        onClose={() => setSelectedTx(null)}
      >
        {selectedTx ? (
          <View style={{ gap: spacing.md }}>
            <View style={[styles.detailAmountBox, { backgroundColor: theme.colors.bgSurfaceSubtle }]}>
              <MoneyText
                amountMinor={selectedTx.amountMinor}
                currency={selectedTx.currencyCode}
                size="lg"
                tone={
                  selectedTx.txKind === 'INCOME'
                    ? 'income'
                    : selectedTx.txKind === 'EXPENSE'
                      ? 'expense'
                      : 'neutral'
                }
              />
              <Text style={{ color: theme.colors.textSecondary, fontSize: 12, fontWeight: '600' }}>
                Status: {STATUS_LABEL[selectedTx.status] ?? selectedTx.status}
              </Text>
            </View>

            <View style={{ gap: spacing.sm }}>
              <DetailRow label="Deskripsi" value={selectedTx.note || TX_KIND_LABEL[selectedTx.txKind]} />
              <DetailRow
                label="Kategori"
                value={
                  selectedTx.txKind === 'TRANSFER'
                    ? 'Transfer Antar Aset'
                    : (selectedTx.categoryId ? categoryMap.get(selectedTx.categoryId)?.name : undefined) ?? 'Umum'
                }
              />
              <DetailRow
                label={selectedTx.txKind === 'TRANSFER' ? 'Dompet Asal' : 'Dompet / Aset'}
                value={assetMap.get(selectedTx.assetId)?.name ?? 'Tidak diketahui'}
              />
              {selectedTx.counterpartyAssetId ? (
                <DetailRow
                  label="Dompet Tujuan"
                  value={assetMap.get(selectedTx.counterpartyAssetId)?.name ?? 'Tidak diketahui'}
                />
              ) : null}
              <DetailRow label="Tanggal & Waktu" value={selectedTx.occurredAt.replace('T', ' ').slice(0, 16)} />
              {selectedTx.reversesTxId ? (
                <DetailRow label="Membatalkan ID" value={selectedTx.reversesTxId.slice(0, 12)} />
              ) : null}
            </View>

            {selectedTx.status === 'POSTED' && selectedTx.txKind !== 'REVERSAL' ? (
              <AppButton
                label="Batalkan Transaksi (Reversal)"
                variant="secondary"
                icon={<RotateCcw color={theme.colors.semanticWarning} size={16} />}
                onPress={() => setConfirmReverseTx(selectedTx)}
              />
            ) : null}
          </View>
        ) : null}
      </BottomSheet>

      <ConfirmationDialog
        visible={confirmReverseTx !== null}
        title="Batalkan transaksi ini?"
        description="MONERA menjaga catatan ledger tetap dapat diaudit dengan membuat transaksi pembatalan (reversal) dan mengembalikan saldo dompet."
        confirmLabel={reversing ? 'Memproses...' : 'Ya, Batalkan'}
        cancelLabel="Tutup"
        destructive
        onCancel={() => setConfirmReverseTx(null)}
        onConfirm={() => void handleConfirmReverse()}
      />
    </ModuleErrorBoundary>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  const theme = useAppTheme();
  return (
    <View style={styles.detailRow}>
      <Text style={{ color: theme.colors.textSecondary, fontSize: 13 }}>{label}</Text>
      <Text style={{ color: theme.colors.textPrimary, fontSize: 13, fontWeight: '600', flexShrink: 1, textAlign: 'right' }}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  addPill: {
    minHeight: 42,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  summaryStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
  },
  summaryCol: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  vDivider: {
    width: 1,
    height: 32,
  },
  searchBar: {
    minHeight: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    minHeight: 44,
  },
  subFilterRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  subChip: {
    minHeight: 36,
    borderRadius: radius.pill,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  groupTitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    paddingHorizontal: 2,
  },
  groupCard: {
    padding: 0,
    overflow: 'hidden',
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusPill: {
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  sheetOption: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
  },
  detailAmountBox: {
    borderRadius: radius.md,
    padding: spacing.lg,
    alignItems: 'center',
    gap: 4,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: 4,
  },
});
