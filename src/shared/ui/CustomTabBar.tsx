import React, { useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MOTION_TIMING, useReducedMotion } from '../motion/motion';
import { radius, spacing } from '../theme/tokens';
import { useAppTheme } from './Primitives';

interface TabRoute {
  key: string;
  name: string;
}

interface TabDescriptor {
  options?: {
    title?: string;
    tabBarLabel?: unknown;
    tabBarIcon?: (props: { focused: boolean; color: string; size: number }) => React.ReactNode;
  };
}

export interface CustomTabBarProps {
  state: {
    index: number;
    routes: TabRoute[];
  };
  descriptors: Record<string, TabDescriptor>;
  emitter?: {
    emit: (options: { type: 'tabPress'; target: string; canPreventDefault: true }) => {
      defaultPrevented?: boolean;
    };
  };
  navigateToTab?: (routeKey: string) => void;
  navigation?: {
    emit: (event: { type: 'tabPress'; target: string; canPreventDefault: boolean }) => {
      defaultPrevented: boolean;
    };
    navigate: (name: string) => void;
  };
}

/**
 * Custom animated Bottom Navigation Bar (Part 5 — Global Navigation Redesign).
 * Features a sliding liquid-mint pill indicator, responsive desktop centering, and safe-area awareness.
 */
export function CustomTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  navigation,
}: CustomTabBarProps) {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const [barWidth, setBarWidth] = useState(0);

  const tabCount = state.routes.length;
  const horizontalPad = 8;
  const innerWidth = Math.max(0, barWidth - horizontalPad * 2);
  const tabWidth = tabCount > 0 ? innerWidth / tabCount : 0;

  const [slideX] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (tabWidth <= 0) return;
    const target = state.index * tabWidth;
    if (reduced) {
      slideX.setValue(target);
      return;
    }
    Animated.timing(slideX, {
      toValue: target,
      duration: MOTION_TIMING.component,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [state.index, tabWidth, reduced, slideX]);

  const bottomPad = Math.max(insets.bottom, Platform.OS === 'ios' ? 20 : 10);

  return (
    <View
      style={[
        styles.outerBar,
        {
          backgroundColor: theme.colors.bgSurface,
          borderTopColor: theme.colors.borderSubtle,
          paddingBottom: bottomPad,
        },
      ]}
    >
      <View
        onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}
        style={styles.innerDock}
      >
        {tabWidth > 0 ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.activePillTrack,
              {
                width: tabWidth,
                transform: [{ translateX: slideX }],
              },
            ]}
          >
            <View
              style={[
                styles.activePill,
                { backgroundColor: theme.colors.brandMintSoft },
              ]}
            />
          </Animated.View>
        ) : null}

        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key] ?? {};
          const label =
            typeof options?.tabBarLabel === 'string'
              ? options.tabBarLabel
              : options?.title ?? route.name;
          const isFocused = state.index === index;

          const onPress = () => {
            const event = emitter
              ? emitter.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                })
              : navigation
                ? navigation.emit({
                    type: 'tabPress',
                    target: route.key,
                    canPreventDefault: true,
                  })
                : { defaultPrevented: false };

            if (!isFocused && !event.defaultPrevented) {
              if (navigateToTab) {
                navigateToTab(route.key);
              } else {
                navigation?.navigate(route.name);
              }
            }
          };

          const color = isFocused ? theme.colors.brandPrimary : theme.colors.textSecondary;

          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              accessibilityRole="tab"
              accessibilityState={{ selected: isFocused }}
              accessibilityLabel={label}
              style={({ pressed }) => [
                styles.tabItem,
                pressed && { opacity: 0.75 },
              ]}
            >
              <View style={styles.iconWrap}>
                {options?.tabBarIcon?.({ focused: isFocused, color, size: 22 })}
              </View>
              <Text
                style={[
                  styles.label,
                  {
                    color,
                    fontWeight: isFocused ? '700' : '600',
                  },
                ]}
                numberOfLines={1}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerBar: {
    borderTopWidth: 1,
    paddingTop: spacing.xs + 2,
    alignItems: 'center',
  },
  innerDock: {
    width: '100%',
    maxWidth: 680,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    position: 'relative',
  },
  activePillTrack: {
    position: 'absolute',
    top: 2,
    left: 8,
    alignItems: 'center',
  },
  activePill: {
    width: 56,
    height: 30,
    borderRadius: radius.pill,
  },
  tabItem: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 2,
  },
  iconWrap: {
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 11,
  },
});
