import {
  ArrowLeftRight,
  Briefcase,
  Car,
  Receipt,
  RotateCcw,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Tag,
  Utensils,
} from 'lucide-react-native';
import React from 'react';

import { TxKind } from '../../core/types/domain.types';

export function CategoryIcon({
  iconKey,
  txKind,
  color,
  size = 18,
}: {
  iconKey?: string | null;
  txKind?: TxKind;
  color: string;
  size?: number;
}) {
  if (txKind === 'TRANSFER') return <ArrowLeftRight color={color} size={size} />;
  if (txKind === 'REVERSAL') return <RotateCcw color={color} size={size} />;
  if (txKind === 'ADJUSTMENT') return <SlidersHorizontal color={color} size={size} />;

  switch (iconKey) {
    case 'utensils':
      return <Utensils color={color} size={size} />;
    case 'car':
      return <Car color={color} size={size} />;
    case 'shopping-bag':
      return <ShoppingBag color={color} size={size} />;
    case 'receipt':
      return <Receipt color={color} size={size} />;
    case 'briefcase':
      return <Briefcase color={color} size={size} />;
    case 'sparkles':
      return <Sparkles color={color} size={size} />;
    default:
      return <Tag color={color} size={size} />;
  }
}
