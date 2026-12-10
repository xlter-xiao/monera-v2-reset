import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

import { ExpoSecureStorageAdapter } from '../../security/secure-lock';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

const secureStorage = new ExpoSecureStorageAdapter();

const authStorageAdapter = {
  getItem: (key: string) => secureStorage.getItem(key),
  setItem: (key: string, value: string) => secureStorage.setItem(key, value),
  removeItem: (key: string) => secureStorage.deleteItem(key),
};

let clientInstance: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(supabaseUrl.trim() && supabaseAnonKey.trim());
}

export function getSupabaseClient(): SupabaseClient {
  if (!clientInstance) {
    clientInstance = createClient(
      supabaseUrl || 'https://placeholder.supabase.co',
      supabaseAnonKey || 'placeholder-anon-key',
      {
        auth: {
          storage: authStorageAdapter,
          autoRefreshToken: true,
          persistSession: Platform.OS !== 'web',
          detectSessionInUrl: Platform.OS === 'web',
        },
      }
    );
  }
  return clientInstance;
}
