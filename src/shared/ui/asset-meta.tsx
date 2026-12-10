import {
  CreditCard,
  HandCoins,
  PiggyBank,
  Store,
  TrendingUp,
  Wallet,
} from 'lucide-react-native';
import React from 'react';

import { AssetType } from '../../core/types/domain.types';

export interface AssetCategoryMeta {
  type: AssetType;
  label: string;
  subtitle: string;
  isLiabilityDefault: boolean;
  renderIcon: (color: string, size?: number) => React.ReactNode;
}

export const ASSET_CATEGORY_META: Record<AssetType, AssetCategoryMeta> = {
  WALLET: {
    type: 'WALLET',
    label: 'Dompet',
    subtitle: 'Tunai, bank & e-wallet',
    isLiabilityDefault: false,
    renderIcon: (color, size = 20) => <Wallet color={color} size={size} />,
  },
  BUSINESS_POS: {
    type: 'BUSINESS_POS',
    label: 'Bisnis & POS',
    subtitle: 'Kas usaha terpisah',
    isLiabilityDefault: false,
    renderIcon: (color, size = 20) => <Store color={color} size={size} />,
  },
  CREDIT_PAYLATER: {
    type: 'CREDIT_PAYLATER',
    label: 'Kartu Kredit & PayLater',
    subtitle: 'Limit & tagihan cicilan',
    isLiabilityDefault: true,
    renderIcon: (color, size = 20) => <CreditCard color={color} size={size} />,
  },
  SAVING_JAR: {
    type: 'SAVING_JAR',
    label: 'Saving Jar',
    subtitle: 'Dana target tabungan',
    isLiabilityDefault: false,
    renderIcon: (color, size = 20) => <PiggyBank color={color} size={size} />,
  },
  DEBT_CREDIT: {
    type: 'DEBT_CREDIT',
    label: 'Utang Piutang',
    subtitle: 'Catatan pinjaman personal',
    isLiabilityDefault: true,
    renderIcon: (color, size = 20) => <HandCoins color={color} size={size} />,
  },
  INVESTMENT: {
    type: 'INVESTMENT',
    label: 'Aset Investasi',
    subtitle: 'Reksadana, emas & saham',
    isLiabilityDefault: false,
    renderIcon: (color, size = 20) => <TrendingUp color={color} size={size} />,
  },
};
