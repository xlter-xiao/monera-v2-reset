import * as Crypto from 'expo-crypto';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { SecurityLockoutError, ValidationError } from '../../core/errors/domain.errors';
import { AuthLockPort, SecureStoragePort } from '../../core/ports/platform.ports';

const PIN_HASH_KEY = 'monera.security.pin_hash';
const PIN_SALT_KEY = 'monera.security.pin_salt';
const PIN_FAIL_COUNT_KEY = 'monera.security.pin_fail_count';
const PIN_LOCK_UNTIL_KEY = 'monera.security.pin_lock_until';

const MAX_ATTEMPTS = 5;

function getLockoutSecondsForFailures(failures: number): number {
  if (failures < MAX_ATTEMPTS) return 0;
  const tier = failures - MAX_ATTEMPTS;
  if (tier === 0) return 30; // 30 seconds
  if (tier === 1) return 120; // 2 minutes
  return 900; // 15 minutes
}

/**
 * Hardware-backed SecureStore on Mobile; session-only memory fallback on Web (no localStorage).
 */
export class ExpoSecureStorageAdapter implements SecureStoragePort {
  private readonly webMemoryFallback = new Map<string, string>();

  async getItem(key: string): Promise<string | null> {
    if (Platform.OS === 'web') {
      return this.webMemoryFallback.get(key) ?? null;
    }
    return SecureStore.getItemAsync(key);
  }

  async setItem(key: string, value: string): Promise<void> {
    if (Platform.OS === 'web') {
      this.webMemoryFallback.set(key, value);
      return;
    }
    await SecureStore.setItemAsync(key, value, {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
  }

  async deleteItem(key: string): Promise<void> {
    if (Platform.OS === 'web') {
      this.webMemoryFallback.delete(key);
      return;
    }
    await SecureStore.deleteItemAsync(key);
  }
}

async function hashPinWithSalt(pin: string, salt: string): Promise<string> {
  // Iterated SHA-256 stretching (lightweight & Expo-native without native C deps)
  let digest = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${pin}`);
  for (let i = 0; i < 1000; i += 1) {
    digest = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${digest}:${salt}`);
  }
  return digest;
}

export class PinBiometricLockAdapter implements AuthLockPort {
  constructor(private readonly storage: SecureStoragePort) {}

  async hasPinConfigured(): Promise<boolean> {
    const hash = await this.storage.getItem(PIN_HASH_KEY);
    return Boolean(hash);
  }

  async setPin(pin: string): Promise<void> {
    if (!/^\d{6}$/.test(pin)) {
      throw new ValidationError('INVALID_PIN_FORMAT', 'PIN wajib 6 digit angka.', 'security');
    }
    const salt = Crypto.randomUUID();
    const hash = await hashPinWithSalt(pin, salt);
    await this.storage.setItem(PIN_SALT_KEY, salt);
    await this.storage.setItem(PIN_HASH_KEY, hash);
    await this.storage.deleteItem(PIN_FAIL_COUNT_KEY);
    await this.storage.deleteItem(PIN_LOCK_UNTIL_KEY);
  }

  async verifyPin(pin: string): Promise<boolean> {
    const lockUntilRaw = await this.storage.getItem(PIN_LOCK_UNTIL_KEY);
    if (lockUntilRaw) {
      const lockUntilMs = Number(lockUntilRaw);
      const remainingSec = Math.ceil((lockUntilMs - Date.now()) / 1000);
      if (remainingSec > 0) {
        throw new SecurityLockoutError(remainingSec);
      }
    }

    const salt = await this.storage.getItem(PIN_SALT_KEY);
    const storedHash = await this.storage.getItem(PIN_HASH_KEY);
    if (!salt || !storedHash) return false;

    const candidateHash = await hashPinWithSalt(pin, salt);
    if (candidateHash === storedHash) {
      await this.storage.deleteItem(PIN_FAIL_COUNT_KEY);
      await this.storage.deleteItem(PIN_LOCK_UNTIL_KEY);
      return true;
    }

    const currentFails = Number((await this.storage.getItem(PIN_FAIL_COUNT_KEY)) ?? '0') + 1;
    await this.storage.setItem(PIN_FAIL_COUNT_KEY, String(currentFails));

    const lockoutSec = getLockoutSecondsForFailures(currentFails);
    if (lockoutSec > 0) {
      await this.storage.setItem(PIN_LOCK_UNTIL_KEY, String(Date.now() + lockoutSec * 1000));
      throw new SecurityLockoutError(lockoutSec);
    }

    return false;
  }

  async clearPin(): Promise<void> {
    await this.storage.deleteItem(PIN_HASH_KEY);
    await this.storage.deleteItem(PIN_SALT_KEY);
    await this.storage.deleteItem(PIN_FAIL_COUNT_KEY);
    await this.storage.deleteItem(PIN_LOCK_UNTIL_KEY);
  }

  async isBiometricAvailable(): Promise<boolean> {
    if (Platform.OS === 'web') return false;
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const isEnrolled = await LocalAuthentication.isEnrolledAsync();
    return hasHardware && isEnrolled;
  }

  async authenticateBiometric(promptMessage: string): Promise<boolean> {
    if (!(await this.isBiometricAvailable())) return false;
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage,
      fallbackLabel: 'Gunakan PIN',
      disableDeviceFallback: true,
    });
    return result.success;
  }
}
