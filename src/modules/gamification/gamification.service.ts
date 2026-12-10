import * as Crypto from 'expo-crypto';

import { DatabasePort } from '../../core/ports/database.port';
import { GamificationStateEntity, OwnerScopeId } from '../../core/types/domain.types';

/**
 * Non-manipulative gamification (DEC-012, SPEC-008):
 * Rewards healthy financial habits only; never encourages unnecessary spending.
 */
export function computeLevelFromXp(xpTotal: number): number {
  let level = 1;
  let remaining = xpTotal;
  while (remaining >= 100 * level) {
    remaining -= 100 * level;
    level += 1;
  }
  return level;
}

export class GamificationService {
  constructor(private readonly db: DatabasePort) {}

  async awardHealthyActionXp(
    scopeId: OwnerScopeId,
    action: 'DAILY_LOG' | 'BUDGET_OR_JAR' | 'GOAL_OR_DEBT_SETTLED'
  ): Promise<GamificationStateEntity> {
    const now = new Date().toISOString();
    const today = now.slice(0, 10);
    const existing = await this.db.gamification.getByScope(scopeId);

    const state: GamificationStateEntity = existing ?? {
      id: Crypto.randomUUID(),
      ownerScopeId: scopeId,
      xpTotal: 0,
      level: 1,
      currentStreakDays: 0,
      lastLogDate: null,
      unlockedBadgesJson: '[]',
      syncVersion: 1,
      createdAt: now,
      updatedAt: now,
      serverUpdatedAt: null,
      deletedAt: null,
    };

    let xpDelta = 0;
    let streak = state.currentStreakDays;
    let lastLogDate = state.lastLogDate;

    if (action === 'DAILY_LOG') {
      if (state.lastLogDate !== today) {
        xpDelta = 10; // Capped at 1x/day
        streak = state.lastLogDate ? state.currentStreakDays + 1 : 1;
        lastLogDate = today;
      }
    } else if (action === 'BUDGET_OR_JAR') {
      xpDelta = 25;
    } else if (action === 'GOAL_OR_DEBT_SETTLED') {
      xpDelta = 30;
    }

    const nextXp = state.xpTotal + xpDelta;
    const updated: GamificationStateEntity = {
      ...state,
      xpTotal: nextXp,
      level: computeLevelFromXp(nextXp),
      currentStreakDays: streak,
      lastLogDate,
      syncVersion: state.syncVersion + 1,
      updatedAt: now,
    };

    await this.db.gamification.upsert(updated);
    return updated;
  }
}
