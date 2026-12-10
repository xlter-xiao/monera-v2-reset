import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleProp, Text, TextStyle } from 'react-native';

import { formatMoney } from '../../core/money/money';
import { CurrencyCode } from '../../core/types/domain.types';
import { MOTION_TIMING, useReducedMotion } from '../motion/motion';
import { useAppTheme } from './Primitives';

/**
 * Smooth numerical transition for Indonesian currency values (450-650ms).
 * Never mutates stored financial data; skips animation if unchanged, masked, or reduced-motion.
 */
export function AnimatedCounter({
  valueMinor,
  currency = 'IDR',
  tone = 'neutral',
  size = 'md',
  colorOverride,
  prefix = '',
  masked = false,
  style,
}: {
  valueMinor: number;
  currency?: CurrencyCode;
  tone?: 'neutral' | 'income' | 'expense';
  size?: 'sm' | 'md' | 'lg' | 'display';
  colorOverride?: string;
  prefix?: string;
  masked?: boolean;
  style?: StyleProp<TextStyle>;
}) {
  const theme = useAppTheme();
  const reduced = useReducedMotion();
  const prevValueRef = useRef(valueMinor);
  const [displayMinor, setDisplayMinor] = useState(valueMinor);
  const [animValue] = useState(() => new Animated.Value(valueMinor));

  useEffect(() => {
    if (masked || reduced || prevValueRef.current === valueMinor) {
      prevValueRef.current = valueMinor;
      animValue.setValue(valueMinor);
      return;
    }

    const startVal = prevValueRef.current;
    prevValueRef.current = valueMinor;
    animValue.setValue(startVal);

    const listenerId = animValue.addListener(({ value }) => {
      setDisplayMinor(Math.round(value));
    });

    Animated.timing(animValue, {
      toValue: valueMinor,
      duration: MOTION_TIMING.number,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start(() => {
      setDisplayMinor(valueMinor);
    });

    return () => {
      animValue.removeListener(listenerId);
    };
  }, [valueMinor, masked, reduced, animValue]);

  const effectiveMinor = masked || reduced ? valueMinor : displayMinor;

  const color =
    colorOverride ??
    (tone === 'income'
      ? theme.colors.semanticIncome
      : tone === 'expense'
        ? theme.colors.semanticExpense
        : theme.colors.textPrimary);

  const fontSize = size === 'display' ? 32 : size === 'lg' ? 22 : size === 'md' ? 16 : 13;
  const formatted = masked ? 'Rp••••••••' : `${prefix}${formatMoney(effectiveMinor, currency)}`;

  return (
    <Text
      style={[
        {
          color,
          fontSize,
          fontWeight: size === 'display' ? '800' : size === 'lg' ? '700' : '600',
          fontVariant: ['tabular-nums'],
          letterSpacing: size === 'display' ? -0.6 : -0.2,
        },
        style,
      ]}
    >
      {formatted}
    </Text>
  );
}
