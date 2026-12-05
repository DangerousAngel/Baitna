import { INTERIOR_WALLS, STAIRCASE } from '@/game/config/roomLayout';
import { clamp, localToWorld, worldToLocal } from '@/game/math/transform';
import type { FurnitureItem, Vec2 } from '@/game/types';

export interface Obstacle {
  floor: 1 | 2;
  center: Vec2;
  angle: number;
  halfX: number;
  halfZ: number;
}

const WALL_HALF_THICK = 0.13;

function interiorWallObstacles(): Obstacle[] {
  const result: Obstacle[] = [];

  for (const wall of INTERIOR_WALLS) {
    const dx = wall.to[0] - wall.from[0];
    const dz = wall.to[1] - wall.from[1];
    const len = Math.hypot(dx, dz);
    if (len < 0.05) continue;

    const ux = dx / len;
    const uz = dz / len;
    const angle = Math.atan2(dx, dz);

    if (wall.doorAt === undefined) {
      result.push({
        floor: wall.floor,
        center: [(wall.from[0] + wall.to[0]) / 2, (wall.from[1] + wall.to[1]) / 2],
        angle,
        halfX: WALL_HALF_THICK,
        halfZ: len / 2,
      });
      continue;
    }

    const doorCenterDist = wall.doorAt * len;
    const halfDoor = (wall.doorWidth ?? 1.7) / 2;
    const seg1End = Math.max(0, doorCenterDist - halfDoor);
    const seg2Start = Math.min(len, doorCenterDist + halfDoor);

    if (seg1End > 0.05) {
      const mid = seg1End / 2;
      result.push({
        floor: wall.floor,
        center: [wall.from[0] + ux * mid, wall.from[1] + uz * mid],
        angle,
        halfX: WALL_HALF_THICK,
        halfZ: seg1End / 2,
      });
    }
    const seg2Len = len - seg2Start;
    if (seg2Len > 0.05) {
      const mid = seg2Start + seg2Len / 2;
      result.push({
        floor: wall.floor,
        center: [wall.from[0] + ux * mid, wall.from[1] + uz * mid],
        angle,
        halfX: WALL_HALF_THICK,
        halfZ: seg2Len / 2,
      });
    }
  }

  return result;
}

function staircaseStructuralObstacles(): Obstacle[] {
  const midZ = (STAIRCASE.bottomZ + STAIRCASE.topZ) / 2;
  const halfLen = (STAIRCASE.bottomZ - STAIRCASE.topZ) / 2;
  const wallX = STAIRCASE.maxX + 0.14;

  return [
    // Floor 1: side walls flanking the stairs + back under-stair wall
    { floor: 1, center: [-wallX, midZ], angle: 0, halfX: 0.14, halfZ: halfLen + 0.1 },
    { floor: 1, center: [wallX, midZ], angle: 0, halfX: 0.14, halfZ: halfLen + 0.1 },
    { floor: 1, center: [0, STAIRCASE.topZ - 0.15], angle: 0, halfX: STAIRCASE.maxX, halfZ: 0.15 },

    // Floor 2: stairwell balustrade railings on left, right, and front edge (leaving z = topZ open for entry)
    { floor: 2, center: [-wallX, midZ], angle: 0, halfX: 0.14, halfZ: halfLen + 0.15 },
    { floor: 2, center: [wallX, midZ], angle: 0, halfX: 0.14, halfZ: halfLen + 0.15 },
    { floor: 2, center: [0, STAIRCASE.bottomZ + 0.15], angle: 0, halfX: STAIRCASE.maxX + 0.14, halfZ: 0.15 },
  ];
}

export function buildObstacles(items: readonly FurnitureItem[]): Obstacle[] {
  const furnitureObstacles = items.flatMap((item) =>
    item.collider
      ? [
          {
            floor: item.floor ?? (item.position[1] >= 2 ? 2 : 1),
            center: [item.position[0], item.position[2]] as Vec2,
            angle: item.rotationY,
            halfX: item.collider.halfX,
            halfZ: item.collider.halfZ,
          },
        ]
      : [],
  );
  return [...furnitureObstacles, ...staircaseStructuralObstacles(), ...interiorWallObstacles()];
}

export function pushOutOfObstacles(
  point: Vec2,
  radius: number,
  obstacles: readonly Obstacle[],
  floor: 1 | 2 = 1,
): Vec2 {
  let current = point;
  for (let pass = 0; pass < 2; pass++) {
    for (const obstacle of obstacles) {
      if (obstacle.floor !== floor) continue;
      current = resolveObstacle(current, radius, obstacle);
    }
  }
  return current;
}

function resolveObstacle(point: Vec2, radius: number, obstacle: Obstacle): Vec2 {
  const [lx, lz] = worldToLocal(obstacle.center, obstacle.angle, point);
  const closestX = clamp(lx, -obstacle.halfX, obstacle.halfX);
  const closestZ = clamp(lz, -obstacle.halfZ, obstacle.halfZ);
  const dx = lx - closestX;
  const dz = lz - closestZ;
  const distSq = dx * dx + dz * dz;

  if (distSq >= radius * radius) return point;

  let nx: number;
  let nz: number;
  let push: number;
  if (distSq > 1e-10) {
    const dist = Math.sqrt(distSq);
    nx = dx / dist;
    nz = dz / dist;
    push = radius - dist;
  } else {
    const penX = obstacle.halfX - Math.abs(lx);
    const penZ = obstacle.halfZ - Math.abs(lz);
    if (penX < penZ) {
      nx = lx < 0 ? -1 : 1;
      nz = 0;
      push = penX + radius;
    } else {
      nx = 0;
      nz = lz < 0 ? -1 : 1;
      push = penZ + radius;
    }
  }

  return localToWorld(obstacle.center, obstacle.angle, [lx + nx * push, lz + nz * push]);
}
