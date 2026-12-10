import { create } from 'zustand';

import { OwnerScopeId } from '../../core/types/domain.types';

export type ThemePreference = 'system' | 'light' | 'dark';

interface EphemeralSessionState {
  activeScopeId: OwnerScopeId;
  isLocked: boolean;
  hasCompletedOnboarding: boolean;
  themePreference: ThemePreference;
  isSyncing: boolean;
  /**
   * Last asset/wallet the user picked as the default transaction source (DEC: "wallet aktif
   * jadi default source, bisa diganti"). This is just a UI pointer, never a financial value,
   * so keeping it here (not SQLite/Supabase) is consistent with the "no financial data in
   * Zustand" rule below. NOTE: like the rest of this store today, it resets on app restart —
   * persisting it (e.g. via expo-secure-store or a small row in sync_state) is a follow-up,
   * not part of this UI/UX pass.
   */
  activeWalletId: string | null;
  setActiveScopeId: (scopeId: OwnerScopeId) => void;
  setLocked: (locked: boolean) => void;
  setOnboardingCompleted: (completed: boolean) => void;
  setThemePreference: (pref: ThemePreference) => void;
  setSyncing: (syncing: boolean) => void;
  setActiveWalletId: (assetId: string | null) => void;
}

/**
 * Ephemeral UI/session state ONLY (DEC-026).
 * Financial data MUST NEVER be persisted in Zustand; SQLite/Supabase is the source of truth.
 */
export const useSessionStore = create<EphemeralSessionState>((set) => ({
  activeScopeId: 'local',
  isLocked: false,
  hasCompletedOnboarding: false,
  themePreference: 'system',
  isSyncing: false,
  activeWalletId: null,
  setActiveScopeId: (activeScopeId) => set({ activeScopeId }),
  setLocked: (isLocked) => set({ isLocked }),
  setOnboardingCompleted: (hasCompletedOnboarding) => set({ hasCompletedOnboarding }),
  setThemePreference: (themePreference) => set({ themePreference }),
  setSyncing: (isSyncing) => set({ isSyncing }),
  setActiveWalletId: (activeWalletId) => set({ activeWalletId }),
}));
