import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Calendar, Check, ChevronDown, Search } from 'lucide-react-native';
import React, { useMemo, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { formatMoney, parseIdrInput } from '../../src/core/money/money';
import { databasePort } from '../../src/infrastructure/app-container';
import { gamificationService, transactionsService } from '../../src/modules/services';
import { FadeSlideIn } from '../../src/shared/motion/motion';
import { useSessionStore } from '../../src/shared/state/session.store';
import { radius, spacing, typography } from '../../src/shared/theme/tokens';
import { AppHeader } from '../../src/shared/ui/AppHeader';
import { ASSET_CATEGORY_META } from '../../src/shared/ui/asset-meta';
import { BottomSheet } from '../../src/shared/ui/BottomSheet';
import { CategoryIcon } from '../../src/shared/ui/CategoryIcon';
import {
  AppButton,
  AppCard,
  ConfirmationDialog,
  SegmentedControl,
  SelectField,
  useAppTheme,
} from '../../src/shared/ui/Primitives';

type TxKindOption = 'EXPENSE' | 'INCOME' | 'TRANSFER';

const CAPTION_PROMPT: Record<TxKindOption, string> = {
  EXPENSE: 'Pengeluaran ini untuk apa?',
  INCOME: 'Pemasukan ini dari mana?',
  TRANSFER: 'Catatan transfer (opsional)',
};

export default function AddTransactionScreen() {
  const router = useRouter();
  const theme = useAppTheme();
  const scopeId = useSessionStore((s) => s.activeScopeId);
  const activeWalletId = useSessionStore((s) => s.activeWalletId);
  const setActiveWalletId = useSessionStore((s) => s.setActiveWalletId);
  const idempotencyRef = useRef<string | null>(null);

  const [txKind, setTxKind] = useState<TxKindOption>('EXPENSE');
  const [amountText, setAmountText] = useState('');
  const [amountFocused, setAmountFocused] = useState(false);
  const [caption, setCaption] = useState('');
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(activeWalletId);
  const [destinationAssetId, setDestinationAssetId] = useState<string | null>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [categorySheetOpen, setCategorySheetOpen] = useState(false);
  const [categorySearch, setCategorySearch] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [touchedCaption, setTouchedCaption] = useState(false);
  const [touchedCategory, setTouchedCategory] = useState(false);
  const [confirmDiscardVisible, setConfirmDiscardVisible] = useState(false);

  const assetsQuery = useQuery({
    queryKey: ['assets', scopeId],
    queryFn: () => databasePort.assets.listByScope(scopeId),
  });

  const categoriesQuery = useQuery({
    queryKey: ['categories', scopeId, txKind === 'INCOME' ? 'INCOME' : 'EXPENSE'],
    queryFn: () => databasePort.categories.listByScope(scopeId, txKind === 'INCOME' ? 'INCOME' : 'EXPENSE'),
    enabled: txKind !== 'TRANSFER',
  });

  const assets = useMemo(() => assetsQuery.data ?? [], [assetsQuery.data]);
  const categories = useMemo(() => categoriesQuery.data ?? [], [categoriesQuery.data]);

  const activeAssetId = selectedAssetId ?? activeWalletId ?? assets[0]?.id ?? null;
  const activeCategoryId = selectedCategoryId;
  const selectedCategory = categories.find((c) => c.id === activeCategoryId) ?? null;

  const isTransfer = txKind === 'TRANSFER';
  const captionIsEmpty = !isTransfer && touchedCaption && !caption.trim();
  const categoryIsMissing = !isTransfer && touchedCategory && !activeCategoryId;

  const isDirty =
    amountText.trim().length > 0 ||
    caption.trim().length > 0 ||
    selectedCategoryId !== null ||
    destinationAssetId !== null;

  const liveFormattedAmount = useMemo(() => {
    if (!amountText.trim()) return null;
    try {
      return formatMoney(parseIdrInput(amountText, 'IDR'), 'IDR');
    } catch {
      return null;
    }
  }, [amountText]);

  const walletOptions = useMemo(
    () =>
      assets.map((asset) => {
        const meta = ASSET_CATEGORY_META[asset.assetType];
        return {
          value: asset.id,
          label: asset.name,
          subtitle: meta.label,
          trailing: formatMoney(asset.cachedBalanceMinor, asset.currencyCode),
          leading: (
            <View style={[styles.optionBadge, { backgroundColor: theme.colors.brandMintSoft }]}>
              {meta.renderIcon(theme.colors.brandPrimary, 16)}
            </View>
          ),
        };
      }),
    [assets, theme]
  );

  const destinationOptions = useMemo(
    () => walletOptions.filter((w) => w.value !== activeAssetId),
    [walletOptions, activeAssetId]
  );

  const filteredCategories = useMemo(() => {
    const q = categorySearch.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter((c) => c.name.toLowerCase().includes(q));
  }, [categories, categorySearch]);

  const exitScreen = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/transaksi');
    }
  };

  const handleClose = () => {
    if (submitting || justSaved) return;
    if (isDirty) {
      setConfirmDiscardVisible(true);
      return;
    }
    exitScreen();
  };

  const handleKindChange = (next: TxKindOption) => {
    setTxKind(next);
    setSelectedCategoryId(null);
    setTouchedCategory(false);
    setErrorText(null);
    if (next !== 'TRANSFER') {
      setDestinationAssetId(null);
    }
  };

  const handleSubmit = async () => {
    if (submitting) return;
    setTouchedCaption(true);
    setTouchedCategory(true);
    setErrorText(null);

    if (!activeAssetId) {
      setErrorText('Buat dompet/aset terlebih dahulu di tab Aset.');
      return;
    }
    if (isTransfer) {
      if (!destinationAssetId || destinationAssetId === activeAssetId) {
        setErrorText('Pilih dompet tujuan yang berbeda dari dompet asal.');
        return;
      }
    } else {
      if (!caption.trim()) {
        setErrorText(`Isi dulu: "${CAPTION_PROMPT[txKind]}"`);
        return;
      }
      if (!activeCategoryId) {
        setErrorText('Pilih kategori transaksi terlebih dahulu.');
        return;
      }
    }

    try {
      setSubmitting(true);
      const amountMinor = parseIdrInput(amountText, 'IDR');
      if (!idempotencyRef.current) {
        idempotencyRef.current = `tx_${Date.now()}_${Math.random().toString(36).slice(2)}`;
      }
      await transactionsService.recordTransaction({
        ownerScopeId: scopeId,
        idempotencyKey: idempotencyRef.current,
        txKind,
        amountMinor,
        assetId: activeAssetId,
        counterpartyAssetId: isTransfer ? destinationAssetId : null,
        categoryId: isTransfer ? null : activeCategoryId,
        note: caption.trim() || (isTransfer ? 'Transfer antar dompet' : null),
      });
      await gamificationService.awardHealthyActionXp(scopeId, 'DAILY_LOG');
      setActiveWalletId(activeAssetId);
      idempotencyRef.current = null;
      setJustSaved(true);
      exitScreen();
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : 'Gagal menyimpan transaksi.');
    } finally {
      setSubmitting(false);
    }
  };

  const nowLabel = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('id-ID', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date());
    } catch {
      return new Date().toISOString().slice(0, 16);
    }
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.bgCanvas }}>
      <AppHeader
        title="Catat Transaksi"
        subtitle={nowLabel}
        mode="close"
        onPress={handleClose}
      />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.innerContainer}>
          <SegmentedControl
            options={[
              { value: 'EXPENSE', label: 'Pengeluaran' },
              { value: 'INCOME', label: 'Pemasukan' },
              { value: 'TRANSFER', label: 'Transfer' },
            ]}
            value={txKind}
            onChange={handleKindChange}
          />

          {/* Amount Input Visual Centerpiece */}
          <FadeSlideIn distance={6}>
            <AppCard
              style={[
                styles.amountCard,
                {
                  borderColor: amountFocused ? theme.colors.brandPrimary : theme.colors.borderSubtle,
                  borderWidth: amountFocused ? 2 : 1,
                },
              ]}
            >
              <Text style={[typography.caption, { color: theme.colors.textSecondary }]}>
                Nominal Transaksi
              </Text>
              <View style={styles.amountInputRow}>
                <Text style={[styles.currencyPrefix, { color: theme.colors.brandPrimary }]}>Rp</Text>
                <TextInput
                  value={amountText}
                  onChangeText={setAmountText}
                  onFocus={() => setAmountFocused(true)}
                  onBlur={() => setAmountFocused(false)}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor={theme.colors.textSecondary}
                  accessibilityLabel="Nominal transaksi dalam Rupiah"
                  style={[styles.amountInput, { color: theme.colors.textPrimary }]}
                />
              </View>
              <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
                {liveFormattedAmount ? `Terbaca: ${liveFormattedAmount}` : 'Ketik angka, misal 50.000'}
              </Text>
            </AppCard>
          </FadeSlideIn>

          {/* Dynamic Fields */}
          <AppCard style={{ gap: spacing.lg }}>
            <SelectField
              label={isTransfer ? 'Dompet Asal' : txKind === 'INCOME' ? 'Dompet Tujuan' : 'Dompet Sumber'}
              placeholder="Pilih dompet/aset"
              value={activeAssetId}
              options={walletOptions}
              onChange={(val) => {
                setSelectedAssetId(val);
                if (val === destinationAssetId) setDestinationAssetId(null);
              }}
              helperText="Default dompet aktif terakhir. Bisa diganti kapan saja."
            />

            {isTransfer ? (
              <SelectField
                label="Dompet Tujuan"
                placeholder="Pilih dompet tujuan"
                value={destinationAssetId}
                options={destinationOptions}
                onChange={setDestinationAssetId}
                helperText={
                  destinationOptions.length === 0
                    ? 'Tambahkan minimal 2 aset di tab Aset untuk melakukan transfer.'
                    : undefined
                }
              />
            ) : (
              <View style={{ gap: spacing.xs }}>
                <Text style={[typography.caption, { color: theme.colors.textSecondary }]}>Kategori</Text>
                <Pressable
                  onPress={() => setCategorySheetOpen(true)}
                  accessibilityRole="button"
                  accessibilityLabel={`Kategori: ${selectedCategory ? selectedCategory.name : 'Pilih kategori'}`}
                  style={[
                    styles.selectBox,
                    {
                      backgroundColor: theme.colors.bgSurfaceSubtle,
                      borderColor: categoryIsMissing ? theme.colors.semanticExpense : theme.colors.borderSubtle,
                    },
                  ]}
                >
                  {selectedCategory ? (
                    <View style={[styles.optionBadge, { backgroundColor: theme.colors.brandMintSoft }]}>
                      <CategoryIcon iconKey={selectedCategory.iconKey} color={theme.colors.brandPrimary} size={16} />
                    </View>
                  ) : null}
                  <Text
                    style={{
                      flex: 1,
                      color: selectedCategory ? theme.colors.textPrimary : theme.colors.textSecondary,
                      fontSize: 15,
                      fontWeight: selectedCategory ? '700' : '400',
                    }}
                  >
                    {selectedCategory ? selectedCategory.name : 'Pilih kategori'}
                  </Text>
                  <ChevronDown color={theme.colors.iconMuted} size={18} />
                </Pressable>
                {categoryIsMissing ? (
                  <Text style={{ color: theme.colors.semanticExpense, fontSize: 12 }}>
                    Kategori wajib dipilih.
                  </Text>
                ) : null}
              </View>
            )}

            <View style={{ gap: spacing.xs }}>
              <Text style={[typography.caption, { color: theme.colors.textSecondary }]}>
                {CAPTION_PROMPT[txKind]}
              </Text>
              <TextInput
                value={caption}
                onChangeText={setCaption}
                onBlur={() => setTouchedCaption(true)}
                placeholder={isTransfer ? 'Mis. Top up dana darurat' : 'Tulis keterangan singkat...'}
                placeholderTextColor={theme.colors.textSecondary}
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.colors.bgSurfaceSubtle,
                    borderColor: captionIsEmpty ? theme.colors.semanticExpense : theme.colors.borderSubtle,
                    color: theme.colors.textPrimary,
                  },
                ]}
              />
              {captionIsEmpty ? (
                <Text style={{ color: theme.colors.semanticExpense, fontSize: 12 }}>Wajib diisi.</Text>
              ) : null}
            </View>

            <View style={[styles.dateChip, { backgroundColor: theme.colors.bgSurfaceSubtle }]}>
              <Calendar color={theme.colors.textSecondary} size={15} />
              <Text style={{ color: theme.colors.textSecondary, fontSize: 12, fontWeight: '600' }}>
                Waktu pencatatan: {nowLabel}
              </Text>
            </View>

            {errorText ? (
              <View style={[styles.errorBanner, { backgroundColor: theme.colors.semanticExpenseSoft }]}>
                <Text style={{ color: theme.colors.semanticExpense, fontSize: 13, fontWeight: '600' }}>
                  {errorText}
                </Text>
              </View>
            ) : null}
          </AppCard>
        </View>
      </ScrollView>

      {/* Sticky Save Bar */}
      <View
        style={[
          styles.stickyBar,
          { backgroundColor: theme.colors.bgSurface, borderTopColor: theme.colors.borderSubtle },
        ]}
      >
        <View style={styles.stickyInner}>
          <AppButton
            label={submitting ? 'Menyimpan...' : `Simpan ${txKind === 'INCOME' ? 'Pemasukan' : txKind === 'TRANSFER' ? 'Transfer' : 'Pengeluaran'}`}
            onPress={() => void handleSubmit()}
            disabled={submitting || !liveFormattedAmount}
          />
        </View>
      </View>

      {/* Searchable Category Grid BottomSheet */}
      <BottomSheet
        visible={categorySheetOpen}
        title="Pilih Kategori"
        subtitle={txKind === 'INCOME' ? 'Kategori Pemasukan' : 'Kategori Pengeluaran'}
        onClose={() => setCategorySheetOpen(false)}
      >
        <View style={{ gap: spacing.md }}>
          <View
            style={[
              styles.searchBar,
              { backgroundColor: theme.colors.bgSurfaceSubtle, borderColor: theme.colors.borderSubtle },
            ]}
          >
            <Search color={theme.colors.textSecondary} size={16} />
            <TextInput
              value={categorySearch}
              onChangeText={setCategorySearch}
              placeholder="Cari kategori..."
              placeholderTextColor={theme.colors.textSecondary}
              style={{ flex: 1, minHeight: 40, color: theme.colors.textPrimary, fontSize: 14 }}
            />
          </View>

          <ScrollView style={{ maxHeight: 320 }}>
            <View style={styles.catGrid}>
              {filteredCategories.map((cat) => {
                const active = cat.id === activeCategoryId;
                return (
                  <Pressable
                    key={cat.id}
                    onPress={() => {
                      setSelectedCategoryId(cat.id);
                      setCategorySheetOpen(false);
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    style={[
                      styles.catTile,
                      {
                        backgroundColor: active ? theme.colors.brandMintSoft : theme.colors.bgSurfaceSubtle,
                        borderColor: active ? theme.colors.brandPrimary : theme.colors.borderSubtle,
                        borderWidth: active ? 2 : 1,
                      },
                    ]}
                  >
                    <View style={styles.catTileTop}>
                      <CategoryIcon
                        iconKey={cat.iconKey}
                        color={active ? theme.colors.brandPrimary : theme.colors.textPrimary}
                        size={18}
                      />
                      {active ? <Check color={theme.colors.brandPrimary} size={15} /> : null}
                    </View>
                    <Text
                      style={{
                        color: theme.colors.textPrimary,
                        fontWeight: active ? '700' : '600',
                        fontSize: 13,
                      }}
                      numberOfLines={1}
                    >
                      {cat.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        </View>
      </BottomSheet>

      <ConfirmationDialog
        visible={confirmDiscardVisible}
        title="Buang transaksi ini?"
        description="Nominal, kategori, atau catatan yang sudah kamu isi belum tersimpan dan akan hilang."
        confirmLabel="Buang"
        cancelLabel="Tetap di sini"
        destructive
        onCancel={() => setConfirmDiscardVisible(false)}
        onConfirm={() => {
          setConfirmDiscardVisible(false);
          exitScreen();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: 110,
  },
  innerContainer: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    gap: spacing.lg,
  },
  amountCard: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
    gap: spacing.xs,
  },
  amountInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  currencyPrefix: {
    fontSize: 24,
    fontWeight: '800',
  },
  amountInput: {
    fontSize: 34,
    fontWeight: '800',
    minWidth: 120,
    textAlign: 'center',
    paddingVertical: 4,
  },
  selectBox: {
    minHeight: 52,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    fontSize: 15,
  },
  dateChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.sm,
  },
  errorBanner: {
    padding: spacing.md,
    borderRadius: radius.sm,
  },
  stickyBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopWidth: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: Platform.OS === 'ios' ? spacing.xl : spacing.md,
  },
  stickyInner: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  optionBadge: {
    width: 32,
    height: 32,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBar: {
    minHeight: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  catGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  catTile: {
    width: '48%',
    flexGrow: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 6,
  },
  catTileTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
