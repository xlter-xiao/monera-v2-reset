import { useQuery } from '@tanstack/react-query';
import { Plus, ShieldCheck } from 'lucide-react-native';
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
import { ASSET_TYPES, AssetType } from '../../src/core/types/domain.types';
import { databasePort } from '../../src/infrastructure/app-container';
import { assetsService } from '../../src/modules/services';
import { MoneMascot } from '../../src/shared/mone/MoneMascot';
import { useSessionStore } from '../../src/shared/state/session.store';
import { radius, spacing, typography } from '../../src/shared/theme/tokens';
import { ASSET_CATEGORY_META } from '../../src/shared/ui/asset-meta';
import { ModuleErrorBoundary } from '../../src/shared/ui/ModuleErrorBoundary';
import {
  AppButton,
  AppCard,
  MoneyText,
  PageContainer,
  useAppTheme,
} from '../../src/shared/ui/Primitives';

/**
 * Asset Studio (DEC-011): strictly locked to the 6 official fixed asset types.
 */
export default function AssetsStudioScreen() {
  const theme = useAppTheme();
  const { width } = useWindowDimensions();
  const isWide = width >= 720;
  const scopeId = useSessionStore((s) => s.activeScopeId);

  const [selectedType, setSelectedType] = useState<AssetType>('WALLET');
  const [name, setName] = useState('');
  const [initialAmount, setInitialAmount] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  const assetsQuery = useQuery({
    queryKey: ['assets', scopeId],
    queryFn: () => databasePort.assets.listByScope(scopeId),
  });

  const assets = useMemo(() => assetsQuery.data ?? [], [assetsQuery.data]);

  const { totalAssetsMinor, totalLiabilitiesMinor, netWorthMinor, countsByType } = useMemo(() => {
    let pos = 0;
    let liab = 0;
    const counts: Record<AssetType, number> = {
      WALLET: 0,
      BUSINESS_POS: 0,
      CREDIT_PAYLATER: 0,
      SAVING_JAR: 0,
      DEBT_CREDIT: 0,
      INVESTMENT: 0,
    };

    for (const a of assets) {
      counts[a.assetType] += 1;
      if (a.cachedBalanceMinor >= 0) {
        pos += a.cachedBalanceMinor;
      } else {
        liab += Math.abs(a.cachedBalanceMinor);
      }
    }

    return {
      totalAssetsMinor: pos,
      totalLiabilitiesMinor: liab,
      netWorthMinor: pos - liab,
      countsByType: counts,
    };
  }, [assets]);

  const liveFormattedPreview = useMemo(() => {
    const trimmed = initialAmount.trim();
    if (!trimmed) return null;
    try {
      const minor = parseIdrInput(trimmed, 'IDR');
      return formatMoney(minor, 'IDR');
    } catch {
      return null;
    }
  }, [initialAmount]);

  const handleAdd = async () => {
    if (submitting) return;
    try {
      setSubmitting(true);
      setErrorText(null);
      const trimmedAmount = initialAmount.trim();
      const minor = trimmedAmount === '' || trimmedAmount === '0' ? 0 : parseIdrInput(trimmedAmount, 'IDR');
      await assetsService.createAsset({
        ownerScopeId: scopeId,
        assetType: selectedType,
        name,
        initialBalanceMinor: minor,
      });
      setName('');
      setInitialAmount('');
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : 'Gagal menambah aset.');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedMeta = ASSET_CATEGORY_META[selectedType];

  return (
    <ModuleErrorBoundary moduleName="assets">
      <ScrollView style={{ flex: 1, backgroundColor: theme.colors.bgCanvas }}>
        <PageContainer>
          {/* A. Asset Overview (Total Assets, Liabilities, Net Worth) */}
          <View style={[styles.overviewGrid, !isWide && styles.overviewStack]}>
            <AppCard style={[styles.overviewCard, { borderTopWidth: 3, borderTopColor: theme.colors.semanticIncome }]}>
              <Text style={[typography.caption, { color: theme.colors.textSecondary }]}>Total Aset</Text>
              <MoneyText amountMinor={totalAssetsMinor} tone="income" size="lg" />
            </AppCard>
            <AppCard style={[styles.overviewCard, { borderTopWidth: 3, borderTopColor: theme.colors.semanticExpense }]}>
              <Text style={[typography.caption, { color: theme.colors.textSecondary }]}>Total Liabilitas</Text>
              <MoneyText amountMinor={totalLiabilitiesMinor} tone="expense" size="lg" />
            </AppCard>
            <AppCard style={[styles.overviewCard, { borderTopWidth: 3, borderTopColor: theme.colors.brandPrimary }]}>
              <Text style={[typography.caption, { color: theme.colors.textSecondary }]}>Kekayaan Bersih</Text>
              <MoneyText amountMinor={netWorthMinor} size="lg" />
            </AppCard>
          </View>

          {/* B. Asset Studio — 6 Fixed Categories Adaptive Grid */}
          <View style={{ gap: spacing.sm }}>
            <View style={styles.studioHeader}>
              <View>
                <Text style={[typography.h1, { color: theme.colors.textPrimary }]}>Asset Studio</Text>
                <Text style={[typography.body, { color: theme.colors.textSecondary, fontSize: 13 }]}>
                  Pilih salah satu dari 6 kategori aset resmi MONERA
                </Text>
              </View>
              <View style={[styles.lockBadge, { backgroundColor: theme.colors.brandMintSoft }]}>
                <ShieldCheck color={theme.colors.brandPrimary} size={14} />
                <Text style={[typography.caption, { color: theme.colors.brandPrimary }]}>6 Tipe Tetap</Text>
              </View>
            </View>

            <View style={styles.categoryGrid}>
              {ASSET_TYPES.map((type) => {
                const meta = ASSET_CATEGORY_META[type];
                const active = selectedType === type;
                const count = countsByType[type];
                return (
                  <Pressable
                    key={type}
                    onPress={() => setSelectedType(type)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    style={[
                      styles.categoryCard,
                      isWide ? styles.categoryCardWide : styles.categoryCardMobile,
                      {
                        backgroundColor: active ? theme.colors.brandMintSoft : theme.colors.bgSurface,
                        borderColor: active ? theme.colors.brandPrimary : theme.colors.borderSubtle,
                        borderWidth: active ? 2 : 1,
                        ...theme.shadows.card,
                      },
                    ]}
                  >
                    <View style={styles.categoryCardTop}>
                      <View
                        style={[
                          styles.categoryIconBox,
                          {
                            backgroundColor: active
                              ? theme.colors.brandPrimary
                              : theme.colors.bgSurfaceSubtle,
                          },
                        ]}
                      >
                        {meta.renderIcon(
                          active ? theme.colors.textOnPrimary : theme.colors.brandPrimary,
                          18
                        )}
                      </View>
                      <View
                        style={[
                          styles.countPill,
                          { backgroundColor: theme.colors.bgSurfaceSubtle },
                        ]}
                      >
                        <Text style={[typography.caption, { color: theme.colors.textSecondary }]}>
                          {count}
                        </Text>
                      </View>
                    </View>
                    <Text
                      style={{ color: theme.colors.textPrimary, fontWeight: '700', fontSize: 14 }}
                      numberOfLines={1}
                    >
                      {meta.label}
                    </Text>
                    <Text
                      style={{ color: theme.colors.textSecondary, fontSize: 12 }}
                      numberOfLines={1}
                    >
                      {meta.subtitle}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* C. Polished Asset Creation Form */}
          <AppCard style={{ gap: spacing.md }}>
            <View style={{ gap: 2 }}>
              <Text style={[typography.h2, { color: theme.colors.textPrimary }]}>
                Tambah {selectedMeta.label}
              </Text>
              <Text style={{ color: theme.colors.textSecondary, fontSize: 13 }}>
                {selectedMeta.subtitle} — tersimpan lokal dan siap sinkronisasi.
              </Text>
            </View>

            <View style={{ gap: 6 }}>
              <Text style={[typography.caption, { color: theme.colors.textPrimary }]}>
                Nama {selectedMeta.label}
              </Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder={`Contoh: ${selectedMeta.label === 'Dompet' ? 'BCA / Tunai / GoPay' : selectedMeta.label}`}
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
              <View style={styles.labelRow}>
                <Text style={[typography.caption, { color: theme.colors.textPrimary }]}>
                  Saldo Awal (IDR, Opsional)
                </Text>
                {liveFormattedPreview ? (
                  <Text style={[typography.caption, { color: theme.colors.brandPrimary }]}>
                    {liveFormattedPreview}
                  </Text>
                ) : null}
              </View>
              <TextInput
                value={initialAmount}
                onChangeText={setInitialAmount}
                keyboardType="numeric"
                placeholder="Contoh: 500.000 (kosongkan jika Rp0)"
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

            {errorText ? (
              <View style={[styles.errorBanner, { backgroundColor: theme.colors.semanticExpenseSoft }]}>
                <Text style={{ color: theme.colors.semanticExpense, fontSize: 13, fontWeight: '600' }}>
                  {errorText}
                </Text>
              </View>
            ) : null}

            <AppButton
              label={submitting ? 'Menyimpan...' : `Simpan ${selectedMeta.label}`}
              icon={<Plus color={theme.colors.textOnPrimary} size={18} />}
              onPress={() => void handleAdd()}
              disabled={submitting}
            />
          </AppCard>

          {/* D. Asset List */}
          <View style={{ gap: spacing.sm }}>
            <Text style={[typography.h2, { color: theme.colors.textPrimary }]}>
              Daftar Aset Anda ({assets.length})
            </Text>

            {assets.length === 0 ? (
              <MoneMascot
                mood="empty"
                title="Belum ada aset terdaftar"
                caption="Buat dompet atau aset pertamamu menggunakan formulir di atas."
              />
            ) : (
              assets.map((asset) => {
                const meta = ASSET_CATEGORY_META[asset.assetType];
                return (
                  <AppCard key={asset.id} style={styles.assetRow}>
                    <View style={styles.assetLeft}>
                      <View
                        style={[
                          styles.categoryIconBox,
                          { backgroundColor: theme.colors.brandMintSoft },
                        ]}
                      >
                        {meta.renderIcon(theme.colors.brandPrimary, 18)}
                      </View>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={{ color: theme.colors.textPrimary, fontWeight: '700', fontSize: 15 }}>
                          {asset.name}
                        </Text>
                        <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
                          {meta.label} • {asset.currencyCode}
                        </Text>
                      </View>
                    </View>
                    <MoneyText
                      amountMinor={asset.cachedBalanceMinor}
                      currency={asset.currencyCode}
                      tone={asset.cachedBalanceMinor < 0 ? 'expense' : 'neutral'}
                    />
                  </AppCard>
                );
              })
            )}
          </View>
        </PageContainer>
      </ScrollView>
    </ModuleErrorBoundary>
  );
}

const styles = StyleSheet.create({
  overviewGrid: { flexDirection: 'row', gap: spacing.md },
  overviewStack: { flexDirection: 'column' },
  overviewCard: { flex: 1, gap: 4 },
  studioHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  lockBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  categoryCard: {
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: 6,
  },
  categoryCardWide: {
    width: '32%',
    minWidth: 180,
    flexGrow: 1,
  },
  categoryCardMobile: {
    width: '48%',
    flexGrow: 1,
  },
  categoryCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  categoryIconBox: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countPill: {
    minWidth: 26,
    height: 24,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    fontSize: 15,
  },
  errorBanner: {
    padding: spacing.md,
    borderRadius: radius.sm,
  },
  assetRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
  },
  assetLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flex: 1,
  },
});
