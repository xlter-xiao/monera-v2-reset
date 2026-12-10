import { Image } from 'expo-image';
import React, { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';

import { useReducedMotion } from '../hooks/useReducedMotion';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, Stop } from 'react-native-svg';

import { radius, spacing, typography } from '../theme/tokens';
import { useAppTheme } from '../ui/Primitives';

export type MoneMood = 'welcome' | 'empty' | 'coin' | 'reminder';

interface MoneMascotProps {
  mood?: MoneMood;
  title?: string;
  caption?: string;
  /** Optional future .webp asset source (DEC-029). When provided, renders via expo-image. */
  assetSource?: number | { uri: string };
  compact?: boolean;
}

const MOOD_TITLES: Record<MoneMood, string> = {
  welcome: 'Mone siap menemani',
  coin: 'Mone menjaga catatanmu',
  empty: 'Mulai langkah pertamamu',
  reminder: 'Pengingat lembut Mone',
};

/**
 * 2.5D Cute Glossy Mone Mascot presenter (DEC-004, DEC-005, DEC-015, DEC-029).
 * Renders a layered 2.5D-styled vector mascot (white cat, mint/teal accents, gold coin)
 * with subtle idle breathing, and accepts a final WebP `assetSource` drop-in.
 */
export function MoneMascot({
  mood = 'welcome',
  title,
  caption,
  assetSource,
  compact = false,
}: MoneMascotProps) {
  const theme = useAppTheme();
  const [floatAnim] = useState(() => new Animated.Value(0));
  // Respect the OS "reduce motion" accessibility setting (SPEC Q11: "hormati reduced-motion").
  const reduceMotionEnabled = useReducedMotion();

  useEffect(() => {
    if (reduceMotionEnabled) {
      floatAnim.stopAnimation();
      floatAnim.setValue(0);
      return undefined;
    }

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: -3,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [floatAnim, reduceMotionEnabled]);

  const avatarSize = compact ? 64 : 84;

  return (
    <View
      style={[
        styles.container,
        compact && styles.containerCompact,
        {
          backgroundColor: theme.isDark ? theme.colors.bgSurface : '#FFFFFF',
          borderColor: theme.colors.borderSubtle,
          ...theme.shadows.card,
        },
      ]}
      accessibilityLabel="Maskot Mone MONERA"
    >
      <View
        style={[
          styles.avatarStage,
          {
            width: avatarSize,
            height: avatarSize,
            backgroundColor: theme.colors.brandMintSoft,
          },
        ]}
      >
        <Animated.View style={{ transform: [{ translateY: floatAnim }] }}>
          {assetSource ? (
            <Image
              source={assetSource}
              style={{ width: avatarSize - 8, height: avatarSize - 8 }}
              contentFit="contain"
              transition={200}
            />
          ) : (
            <Svg width={avatarSize - 10} height={avatarSize - 10} viewBox="0 0 96 96">
              <Defs>
                <LinearGradient id="moneBody" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0%" stopColor="#FFFFFF" />
                  <Stop offset="100%" stopColor="#E6F4F1" />
                </LinearGradient>
                <LinearGradient id="tealAccent" x1="0" y1="0" x2="1" y2="1">
                  <Stop offset="0%" stopColor="#5EEAD4" />
                  <Stop offset="100%" stopColor="#0D9488" />
                </LinearGradient>
                <LinearGradient id="goldCoin" x1="0" y1="0" x2="1" y2="1">
                  <Stop offset="0%" stopColor="#FDE68A" />
                  <Stop offset="55%" stopColor="#F59E0B" />
                  <Stop offset="100%" stopColor="#D97706" />
                </LinearGradient>
              </Defs>

              {/* Soft ground shadow */}
              <Ellipse cx="48" cy="86" rx="26" ry="5" fill="rgba(13,148,136,0.16)" />

              {/* Left & right cat ears */}
              <Path d="M24 38 L20 14 L40 26 Z" fill="url(#moneBody)" stroke="#0D9488" strokeWidth="2" strokeLinejoin="round" />
              <Path d="M72 38 L76 14 L56 26 Z" fill="url(#moneBody)" stroke="#0D9488" strokeWidth="2" strokeLinejoin="round" />
              <Path d="M25 32 L23 19 L35 27 Z" fill="#5EEAD4" />
              <Path d="M71 32 L73 19 L61 27 Z" fill="#5EEAD4" />

              {/* Rounded 2.5D head */}
              <Ellipse cx="48" cy="48" rx="28" ry="24" fill="url(#moneBody)" stroke="#0D9488" strokeWidth="2" />

              {/* Glossy forehead highlight */}
              <Ellipse cx="41" cy="33" rx="11" ry="4" fill="rgba(255,255,255,0.85)" />

              {/* Mint collar */}
              <Path d="M28 66 Q48 74 68 66 L65 73 Q48 80 31 73 Z" fill="url(#tealAccent)" />

              {/* Eyes */}
              {mood === 'coin' ? (
                <>
                  <Path d="M34 46 Q38 42 42 46" stroke="#0F172A" strokeWidth="2.5" strokeLinecap="round" fill="none" />
                  <Path d="M54 46 Q58 42 62 46" stroke="#0F172A" strokeWidth="2.5" strokeLinecap="round" fill="none" />
                </>
              ) : (
                <>
                  <Circle cx="38" cy="46" r="3.4" fill="#0F172A" />
                  <Circle cx="58" cy="46" r="3.4" fill="#0F172A" />
                  <Circle cx="39" cy="44.8" r="1.1" fill="#FFFFFF" />
                  <Circle cx="59" cy="44.8" r="1.1" fill="#FFFFFF" />
                </>
              )}

              {/* Cute nose & cheeks */}
              <Ellipse cx="31" cy="52" rx="4" ry="2.2" fill="#99F6E4" />
              <Ellipse cx="65" cy="52" rx="4" ry="2.2" fill="#99F6E4" />
              <Path d="M46 50 L50 50 L48 53 Z" fill="#0D9488" />
              <Path d="M43 55 Q48 59 53 55" stroke="#0F172A" strokeWidth="2" strokeLinecap="round" fill="none" />

              {/* Gold coin held by Mone */}
              <Circle cx="72" cy="70" r="12" fill="url(#goldCoin)" stroke="#B45309" strokeWidth="1.5" />
              <Ellipse cx="69" cy="65" rx="4" ry="2" fill="rgba(255,255,255,0.65)" />
              <Path d="M72 64 V76 M69 67 H75 M69 73 H75" stroke="#92400E" strokeWidth="1.8" strokeLinecap="round" />
            </Svg>
          )}
        </Animated.View>
      </View>

      <View style={styles.textCol}>
        <Text style={[typography.h2, { color: theme.colors.textPrimary, fontSize: compact ? 15 : 16 }]}>
          {title ?? MOOD_TITLES[mood]}
        </Text>
        {caption ? (
          <Text style={[typography.body, { color: theme.colors.textSecondary, fontSize: 13, lineHeight: 19 }]}>
            {caption}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.md,
  },
  containerCompact: {
    padding: spacing.sm,
  },
  avatarStage: {
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  textCol: {
    flex: 1,
    gap: 2,
  },
});
