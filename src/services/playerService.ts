import type { SavedPlayerState } from '@/game/types';

const PLAYER_ID_KEY = 'baitna.playerId';
const PLAYER_STATE_KEY = 'baitna.playerState';

// Per tab: each open tab is its own resident, and a refresh keeps the same identity.
export function getOrCreatePlayerId(): string {
  try {
    const existing = window.sessionStorage.getItem(PLAYER_ID_KEY);
    if (existing) return existing;
    const id = crypto.randomUUID();
    window.sessionStorage.setItem(PLAYER_ID_KEY, id);
    return id;
  } catch {
    return crypto.randomUUID();
  }
}

export async function loadPlayerState(playerId: string): Promise<SavedPlayerState | null> {
  try {
    const raw = window.sessionStorage.getItem(`${PLAYER_STATE_KEY}.${playerId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedPlayerState>;
    const state = {
      x: Number(parsed.x),
      z: Number(parsed.z),
      rotation: Number(parsed.rotation),
    };
    const valid = Number.isFinite(state.x) && Number.isFinite(state.z) && Number.isFinite(state.rotation);
    return valid ? state : null;
  } catch {
    return null;
  }
}

export async function savePlayerState(playerId: string, state: SavedPlayerState): Promise<void> {
  try {
    window.sessionStorage.setItem(`${PLAYER_STATE_KEY}.${playerId}`, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}
