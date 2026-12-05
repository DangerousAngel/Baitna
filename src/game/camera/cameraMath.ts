import { Vector3 } from 'three';
import { INTERIOR_WALLS, ROOM, STAIRCASE } from '@/game/config/roomLayout';

const HALF_W = ROOM.width / 2;
const HALF_D = ROOM.depth / 2;
const WALL_MARGIN = 0.3;
const CAM_PAD = 0.26;
const PARTITION_H = 3.5;
const DOOR_H = 2.35;

interface AABB {
  floor: 1 | 2;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

function buildCameraWalls(): AABB[] {
  const boxes: AABB[] = [];

  for (const wall of INTERIOR_WALLS) {
    const baseY = wall.floor === 2 ? ROOM.floorHeight : 0;
    const dx = wall.to[0] - wall.from[0];
    const dz = wall.to[1] - wall.from[1];
    const len = Math.hypot(dx, dz);
    if (len < 0.05) continue;

    const ux = dx / len;
    const uz = dz / len;
    const isX = Math.abs(ux) >= Math.abs(uz);
    const halfThick = 0.11 + CAM_PAD;

    const addSeg = (startDist: number, endDist: number, yMin: number, yMax: number) => {
      if (endDist - startDist < 0.05) return;
      const x1 = wall.from[0] + ux * startDist;
      const z1 = wall.from[1] + uz * startDist;
      const x2 = wall.from[0] + ux * endDist;
      const z2 = wall.from[1] + uz * endDist;
      boxes.push({
        floor: wall.floor,
        minX: Math.min(x1, x2) - (isX ? CAM_PAD * 0.5 : halfThick),
        maxX: Math.max(x1, x2) + (isX ? CAM_PAD * 0.5 : halfThick),
        minY: yMin,
        maxY: yMax,
        minZ: Math.min(z1, z2) - (isX ? halfThick : CAM_PAD * 0.5),
        maxZ: Math.max(z1, z2) + (isX ? halfThick : CAM_PAD * 0.5),
      });
    };

    if (wall.doorAt === undefined) {
      addSeg(0, len, baseY, baseY + PARTITION_H);
    } else {
      const doorCenter = wall.doorAt * len;
      const halfDoor = (wall.doorWidth ?? 1.7) / 2;
      const seg1End = Math.max(0, doorCenter - halfDoor);
      const seg2Start = Math.min(len, doorCenter + halfDoor);
      addSeg(0, seg1End, baseY, baseY + PARTITION_H);
      addSeg(seg2Start, len, baseY, baseY + PARTITION_H);
      // Door lintel above doorway
      addSeg(seg1End, seg2Start, baseY + DOOR_H, baseY + PARTITION_H);
    }
  }

  // Staircase cheek walls on Floor 1
  const wallX = STAIRCASE.maxX + 0.12;
  for (const sx of [-wallX, wallX]) {
    boxes.push({
      floor: 1,
      minX: sx - 0.08 - CAM_PAD,
      maxX: sx + 0.08 + CAM_PAD,
      minY: 0,
      maxY: ROOM.floorHeight - 0.2,
      minZ: STAIRCASE.topZ - CAM_PAD,
      maxZ: STAIRCASE.bottomZ + CAM_PAD,
    });
  }

  return boxes;
}

const CAMERA_WALLS = buildCameraWalls();

function intersectSegmentAABB(from: Vector3, to: Vector3, box: AABB): number | null {
  let tMin = 0;
  let tMax = 1;

  const checkAxis = (p0: number, p1: number, bMin: number, bMax: number): boolean => {
    const d = p1 - p0;
    if (Math.abs(d) < 1e-6) {
      return p0 >= bMin && p0 <= bMax;
    }
    let t1 = (bMin - p0) / d;
    let t2 = (bMax - p0) / d;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    return tMin <= tMax;
  };

  if (!checkAxis(from.x, to.x, box.minX, box.maxX)) return null;
  if (!checkAxis(from.y, to.y, box.minY, box.maxY)) return null;
  if (!checkAxis(from.z, to.z, box.minZ, box.maxZ)) return null;

  // Ignore if focus point itself starts inside padding
  if (tMin <= 0) return null;
  return tMin;
}

export function clampCameraToRoom(from: Vector3, to: Vector3, playerY = 0): Vector3 {
  let t = 1;
  const limit = (start: number, end: number, bound: number) => {
    const delta = end - start;
    if (Math.abs(delta) < 1e-6) return;
    t = Math.min(t, (bound - start) / delta);
  };

  const activeFloor: 1 | 2 = playerY >= ROOM.floorHeight * 0.5 ? 2 : 1;
  const floorBaseY = activeFloor === 2 ? ROOM.floorHeight : 0;

  // Clamp inside all 4 perimeter walls
  const minX = -HALF_W + WALL_MARGIN;
  const maxX = HALF_W - WALL_MARGIN;
  const minZ = -HALF_D + WALL_MARGIN;
  const maxZ = HALF_D - WALL_MARGIN;
  const minY = floorBaseY + 0.28;
  const maxY = floorBaseY + ROOM.floorHeight - 0.36;

  if (to.x > maxX) limit(from.x, to.x, maxX);
  if (to.x < minX) limit(from.x, to.x, minX);
  if (to.z > maxZ) limit(from.z, to.z, maxZ);
  if (to.z < minZ) limit(from.z, to.z, minZ);
  if (to.y < minY) limit(from.y, to.y, minY);

  // Keep camera beneath ceiling (unless passing cleanly up through the stairwell opening)
  const inStairwell =
    from.x > STAIRCASE.minX - 0.2 &&
    from.x < STAIRCASE.maxX + 0.2 &&
    from.z > STAIRCASE.topZ - 0.3 &&
    from.z < STAIRCASE.bottomZ + 0.3;

  if (!inStairwell && to.y > maxY) {
    limit(from.y, to.y, maxY);
  }

  // Collide against all solid interior partition walls on current floor
  for (const wall of CAMERA_WALLS) {
    if (wall.floor !== activeFloor) continue;
    const hitT = intersectSegmentAABB(from, to, wall);
    if (hitT !== null && hitT < t) {
      t = hitT;
    }
  }

  const safeT = Math.min(1, Math.max(0.16, t));
  return from.clone().lerp(to, safeT);
}
