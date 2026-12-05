import { useEffect, useMemo } from 'react';
import { FURNITURE, ROOM, SPAWN } from '@/game/config/roomLayout';
import { type SimState, type SpawnPose, CHARACTER_RADIUS } from '@/game/character/characterState';
import { buildObstacles, pushOutOfObstacles } from '@/game/physics/collision';
import { useGameStore } from '@/game/store';
import { loadPlayerState, savePlayerState } from '@/services/playerService';
import type { SavedPlayerState } from '@/game/types';

const SAVE_DEBOUNCE_MS = 900;
const OBSTACLES = buildObstacles(FURNITURE);

export const DEFAULT_SPAWN: SpawnPose = { x: SPAWN.x, z: SPAWN.z, yaw: SPAWN.yaw };

export function snapshotForSave(sim: SimState): SavedPlayerState {
  const active = sim.active;
  const seated = sim.phase === 'SITTING' || sim.phase === 'LYING' || sim.phase === 'STANDING_UP';
  if (seated && active) {
    return { x: active.target.exit[0], z: active.target.exit[1], rotation: active.target.exitYaw };
  }
  return { x: sim.x, z: sim.z, rotation: sim.yaw };
}

export function resolveSpawn(saved: SavedPlayerState | null): SpawnPose {
  if (!saved) return DEFAULT_SPAWN;
  const halfW = ROOM.width / 2 - CHARACTER_RADIUS;
  const halfD = ROOM.depth / 2 - CHARACTER_RADIUS;
  const x = Math.min(halfW, Math.max(-halfW, saved.x));
  const z = Math.min(halfD, Math.max(-halfD, saved.z));
  const [sx, sz] = pushOutOfObstacles([x, z], CHARACTER_RADIUS, OBSTACLES, 1);
  return { x: sx, y: 0, z: sz, yaw: saved.rotation };
}

const SPAWN_LOAD_TIMEOUT_MS = 8000;

export async function fetchSpawn(playerId: string): Promise<SpawnPose> {
  try {
    const timeout = new Promise<never>((_, reject) => {
      window.setTimeout(() => reject(new Error('Timed out loading saved position')), SPAWN_LOAD_TIMEOUT_MS);
    });
    return resolveSpawn(await Promise.race([loadPlayerState(playerId), timeout]));
  } catch (error) {
    console.error('Could not load saved position', error);
    useGameStore.getState().setNotice("Couldn't load your saved position, so you're starting at the entrance.");
    return DEFAULT_SPAWN;
  }
}

export interface PlayerSaver {
  request: () => void;
  flush: () => void;
}

export function usePlayerSaver(playerId: string, sim: SimState): PlayerSaver {
  const saver = useMemo(() => {
    let timer: number | undefined;
    const flush = () => {
      window.clearTimeout(timer);
      timer = undefined;
      savePlayerState(playerId, snapshotForSave(sim)).catch((error: unknown) => {
        console.error('Could not save position', error);
        useGameStore.getState().setNotice("Your position couldn't be saved. Check your connection.");
      });
    };
    const request = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(flush, SAVE_DEBOUNCE_MS);
    };
    return { request, flush };
  }, [playerId, sim]);

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') saver.flush();
    };
    document.addEventListener('visibilitychange', onHide);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      saver.flush();
    };
  }, [saver]);

  return saver;
}
