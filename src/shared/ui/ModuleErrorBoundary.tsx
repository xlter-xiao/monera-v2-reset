import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { logger } from '../../infrastructure/monitoring/logger';
import { radius, spacing } from '../theme/tokens';

interface Props {
  moduleName: string;
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
}

/**
 * Isolates module failures so one broken widget/tab does not crash MONERA (SPEC-003, DEC-018).
 */
export class ModuleErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    logger.error(error, {
      moduleName: this.props.moduleName,
      errorCode: 'MODULE_RENDER_ERROR',
    });
  }

  private handleRetry = (): void => {
    this.setState({ hasError: false });
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <View style={styles.container} accessibilityRole="alert">
          <Text style={styles.title}>Bagian ini sedang bermasalah</Text>
          <Text style={styles.subtitle}>Data keuangan Anda tetap aman. Coba muat ulang bagian ini.</Text>
          <Pressable
            onPress={this.handleRetry}
            style={styles.button}
            accessibilityRole="button"
            accessibilityLabel="Muat ulang modul"
          >
            <Text style={styles.buttonText}>Coba Lagi</Text>
          </Pressable>
        </View>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: '#FECDD3',
    alignItems: 'center',
    gap: spacing.sm,
    margin: spacing.md,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#9F1239',
  },
  subtitle: {
    fontSize: 13,
    color: '#475569',
    textAlign: 'center',
  },
  button: {
    minHeight: 48,
    paddingHorizontal: spacing.lg,
    justifyContent: 'center',
    borderRadius: radius.md,
    backgroundColor: '#0D9488',
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
