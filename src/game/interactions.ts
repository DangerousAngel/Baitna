import { localToWorld } from '@/game/math/transform';
import type { FurnitureItem, Vec2 } from '@/game/types';

export interface InteractionTarget {
  id: string;
  name: string;
  kind: 'sit' | 'lie';
  radius: number;
  height: number;
  floorY: number;
  entry: Vec2;
  anchor: Vec2;
  exit: Vec2;
  yaw: number;
  exitYaw: number;
}

const STICKY_BONUS = 0.35;

export function buildInteractionTargets(items: readonly FurnitureItem[]): InteractionTarget[] {
  return items.flatMap((item) => {
    const interaction = item.interaction;
    if (!interaction) return [];
    const origin: Vec2 = [item.position[0], item.position[2]];
    return [
      {
        id: item.id,
        name: item.name,
        kind: interaction.kind,
        radius: interaction.radius,
        height: interaction.height,
        floorY: item.position[1],
        entry: localToWorld(origin, item.rotationY, interaction.entry),
        anchor: localToWorld(origin, item.rotationY, interaction.anchor),
        exit: localToWorld(origin, item.rotationY, interaction.exit),
        yaw: item.rotationY,
        exitYaw: item.rotationY + interaction.exitYawOffset,
      },
    ];
  });
}

export function findNearbyInteraction(
  x: number,
  y: number,
  z: number,
  targets: readonly InteractionTarget[],
  currentId: string | null,
): string | null {
  let bestId: string | null = null;
  let bestScore = Infinity;
  for (const target of targets) {
    if (Math.abs(target.floorY - y) > 1.5) continue;
    const distance = Math.hypot(target.anchor[0] - x, target.anchor[1] - z);
    const isCurrent = target.id === currentId;
    const bonus = isCurrent ? STICKY_BONUS : 0;
    if (distance > target.radius + bonus) continue;
    const score = distance - bonus;
    if (score < bestScore) {
      bestScore = score;
      bestId = target.id;
    }
  }
  return bestId;
}
