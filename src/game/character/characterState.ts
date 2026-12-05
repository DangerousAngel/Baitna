import { ROOM, STAIRCASE } from '@/game/config/roomLayout';
import type { InteractionTarget } from '@/game/interactions';
import { pushOutOfObstacles, type Obstacle } from '@/game/physics/collision';
import { approachAngle, clamp, easeInOut, lerp, moveToward, shortestAngleDelta } from '@/game/math/transform';
import type { Vec2 } from '@/game/types';

export type CharacterPhase =
  | 'IDLE'
  | 'WALKING'
  | 'APPROACHING_INTERACTION'
  | 'SITTING'
  | 'LYING'
  | 'STANDING_UP';

export const CHARACTER_RADIUS = 0.3;

const WALK_SPEED = 2.2;
export const GAIT_RATE = 4.2;
const TURN_SPEED = 9;
const ALIGN_SPEED = 5;
const BLEND_SPEED = 6;
const ENTER_DURATION = 0.9;
const EXIT_DURATION = 0.9;
const ARRIVE_DISTANCE = 0.12;
const APPROACH_TIMEOUT = 10;
const STALL_TIME = 0.4;

const BOUNDS = {
  minX: -ROOM.width / 2 + CHARACTER_RADIUS,
  maxX: ROOM.width / 2 - CHARACTER_RADIUS,
  minZ: -ROOM.depth / 2 + CHARACTER_RADIUS,
  maxZ: ROOM.depth / 2 - CHARACTER_RADIUS,
};

export interface ActiveInteraction {
  target: InteractionTarget;
  step: 'walk' | 'turn' | 'enter' | 'seated' | 'exit';
  elapsed: number;
  from: Vec2;
  fromYaw: number;
}

export interface SimState {
  x: number;
  y: number;
  z: number;
  vy: number;
  jumpOffset: number;
  idleTime: number;
  yaw: number;
  phase: CharacterPhase;
  walkPhase: number;
  walkAmt: number;
  sit: number;
  lie: number;
  surfaceHeight: number;
  active: ActiveInteraction | null;
  nearbyId: string | null;
  stillTime: number;
  camYaw: number;
  camPitch: number;
}

export interface MoveIntent {
  moveX: number;
  moveZ: number;
  interact: boolean;
  standUp: boolean;
  jump: boolean;
}

export interface WorldQuery {
  obstacles: readonly Obstacle[];
  targets: readonly InteractionTarget[];
}

export interface SpawnPose {
  x: number;
  y?: number;
  z: number;
  yaw: number;
}

export function createSimState(spawn: SpawnPose): SimState {
  return {
    x: spawn.x,
    y: spawn.y ?? 0,
    z: spawn.z,
    vy: 0,
    jumpOffset: 0,
    idleTime: 0,
    yaw: spawn.yaw,
    phase: 'IDLE',
    walkPhase: 0,
    walkAmt: 0,
    sit: 0,
    lie: 0,
    surfaceHeight: 0,
    active: null,
    nearbyId: null,
    stillTime: 0,
    camYaw: spawn.yaw + Math.PI,
    camPitch: 0.42,
  };
}

export function resetCharacter(sim: SimState, spawn: SpawnPose): void {
  sim.x = spawn.x;
  sim.y = spawn.y ?? 0;
  sim.z = spawn.z;
  sim.vy = 0;
  sim.jumpOffset = 0;
  sim.yaw = spawn.yaw;
  sim.phase = 'IDLE';
  sim.active = null;
  sim.nearbyId = null;
  sim.stillTime = 0;
  sim.walkAmt = 0;
  sim.surfaceHeight = 0;
  setPose(sim, 'sit', 0);
  sim.camYaw = spawn.yaw + Math.PI;
}

export function cancelApproach(sim: SimState): void {
  const active = sim.active;
  if (sim.phase !== 'APPROACHING_INTERACTION' || !active) return;
  if (active.step !== 'walk' && active.step !== 'turn') return;
  sim.active = null;
  sim.phase = 'IDLE';
}

const JUMP_VELOCITY = 5.4;
const GRAVITY = 15.5;

export function stepCharacter(sim: SimState, dt: number, intent: MoveIntent, world: WorldQuery): void {
  sim.idleTime += dt;

  switch (sim.phase) {
    case 'IDLE':
    case 'WALKING':
      updateFreeMovement(sim, dt, intent, world);
      stepJump(sim, dt);
      return;
    case 'APPROACHING_INTERACTION':
      stepJump(sim, dt);
      updateApproach(sim, dt, world);
      return;
    case 'SITTING':
    case 'LYING':
      if (intent.standUp || intent.interact) beginExit(sim);
      return;
    case 'STANDING_UP':
      updateExit(sim, dt);
      return;
  }
}

function stepJump(sim: SimState, dt: number): void {
  if (sim.jumpOffset <= 0 && sim.vy <= 0) return;
  sim.jumpOffset += sim.vy * dt;
  sim.vy -= GRAVITY * dt;
  if (sim.jumpOffset <= 0) {
    sim.jumpOffset = 0;
    sim.vy = 0;
  }
}

function updateFreeMovement(sim: SimState, dt: number, intent: MoveIntent, world: WorldQuery): void {
  if (intent.jump && sim.jumpOffset <= 0.001) {
    sim.vy = JUMP_VELOCITY;
  }

  if (intent.interact && sim.nearbyId && sim.jumpOffset <= 0.05) {
    const target = world.targets.find((t) => t.id === sim.nearbyId);
    if (target) {
      sim.active = { target, step: 'walk', elapsed: 0, from: [sim.x, sim.z], fromYaw: sim.yaw };
      sim.phase = 'APPROACHING_INTERACTION';
      return;
    }
  }

  const length = Math.hypot(intent.moveX, intent.moveZ);
  if (length < 1e-3) {
    sim.phase = 'IDLE';
    sim.walkAmt = moveToward(sim.walkAmt, 0, BLEND_SPEED * dt);
    return;
  }

  const dirX = intent.moveX / length;
  const dirZ = intent.moveZ / length;
  sim.phase = 'WALKING';
  sim.yaw = approachAngle(sim.yaw, Math.atan2(dirX, dirZ), TURN_SPEED * dt);
  sim.walkAmt = moveToward(sim.walkAmt, 1, BLEND_SPEED * dt);
  advanceWalk(sim, dirX, dirZ, WALK_SPEED * dt, world.obstacles);
}

function updateApproach(sim: SimState, dt: number, world: WorldQuery): void {
  const active = sim.active;
  if (!active) {
    sim.phase = 'IDLE';
    return;
  }
  active.elapsed += dt;

  if (active.step === 'walk') {
    walkToEntry(sim, active, dt, world.obstacles);
  } else if (active.step === 'turn') {
    turnToSeat(sim, active, dt);
  } else if (active.step === 'enter') {
    enterSeat(sim, active);
  }
}

function walkToEntry(sim: SimState, active: ActiveInteraction, dt: number, obstacles: readonly Obstacle[]): void {
  if (active.elapsed > APPROACH_TIMEOUT) {
    cancelApproach(sim);
    return;
  }

  const [entryX, entryZ] = active.target.entry;
  const dx = entryX - sim.x;
  const dz = entryZ - sim.z;
  const distance = Math.hypot(dx, dz);
  sim.walkAmt = moveToward(sim.walkAmt, 1, BLEND_SPEED * dt);

  if (distance <= ARRIVE_DISTANCE) {
    sim.x = entryX;
    sim.z = entryZ;
    beginTurn(sim, active);
    return;
  }

  const dirX = dx / distance;
  const dirZ = dz / distance;
  const beforeX = sim.x;
  const beforeZ = sim.z;
  sim.yaw = approachAngle(sim.yaw, Math.atan2(dirX, dirZ), TURN_SPEED * dt);
  advanceWalk(sim, dirX, dirZ, Math.min(WALK_SPEED * dt, distance), obstacles);

  const moved = Math.hypot(sim.x - beforeX, sim.z - beforeZ);
  sim.stillTime = moved < 1e-4 ? sim.stillTime + dt : 0;
  if (sim.stillTime >= STALL_TIME) beginTurn(sim, active);
}

function beginTurn(sim: SimState, active: ActiveInteraction): void {
  active.step = 'turn';
  active.elapsed = 0;
  sim.stillTime = 0;
}

function turnToSeat(sim: SimState, active: ActiveInteraction, dt: number): void {
  sim.walkAmt = moveToward(sim.walkAmt, 0, BLEND_SPEED * dt);
  const [anchorX, anchorZ] = active.target.anchor;
  const facing = Math.atan2(anchorX - sim.x, anchorZ - sim.z);
  sim.yaw = approachAngle(sim.yaw, facing, ALIGN_SPEED * dt);
  if (Math.abs(shortestAngleDelta(sim.yaw, facing)) > 1e-3) return;

  active.step = 'enter';
  active.elapsed = 0;
  active.from = [sim.x, sim.z];
  active.fromYaw = sim.yaw;
}

function enterSeat(sim: SimState, active: ActiveInteraction): void {
  const progress = Math.min(1, active.elapsed / ENTER_DURATION);
  const eased = easeInOut(progress);
  const { target } = active;
  const [anchorX, anchorZ] = target.anchor;

  sim.x = lerp(active.from[0], anchorX, eased);
  sim.z = lerp(active.from[1], anchorZ, eased);
  sim.y = target.floorY;
  sim.yaw = active.fromYaw + shortestAngleDelta(active.fromYaw, target.yaw) * eased;
  sim.surfaceHeight = lerp(0, target.height, eased);
  sim.jumpOffset = Math.sin(progress * Math.PI) * 0.15;
  setPose(sim, target.kind, eased);

  if (progress < 1) return;

  sim.x = anchorX;
  sim.y = target.floorY;
  sim.z = anchorZ;
  sim.yaw = target.yaw;
  sim.surfaceHeight = target.height;
  sim.jumpOffset = 0;
  setPose(sim, target.kind, 1);
  active.step = 'seated';
  sim.phase = target.kind === 'sit' ? 'SITTING' : 'LYING';
}

function beginExit(sim: SimState): void {
  const active = sim.active;
  if (!active) return;
  active.step = 'exit';
  active.elapsed = 0;
  active.from = [sim.x, sim.z];
  active.fromYaw = sim.yaw;
  sim.phase = 'STANDING_UP';
}

function updateExit(sim: SimState, dt: number): void {
  const active = sim.active;
  if (!active) {
    sim.phase = 'IDLE';
    return;
  }
  active.elapsed += dt;
  const progress = Math.min(1, active.elapsed / EXIT_DURATION);
  const eased = easeInOut(progress);
  const { target } = active;

  sim.x = lerp(active.from[0], target.exit[0], eased);
  sim.z = lerp(active.from[1], target.exit[1], eased);
  sim.yaw = active.fromYaw + shortestAngleDelta(active.fromYaw, target.exitYaw) * eased;
  sim.surfaceHeight = lerp(target.height, 0, eased);
  sim.jumpOffset = Math.sin(progress * Math.PI) * 0.12;
  setPose(sim, target.kind, 1 - eased);

  if (progress < 1) return;

  sim.x = target.exit[0];
  sim.y = target.floorY;
  sim.z = target.exit[1];
  sim.yaw = target.exitYaw;
  sim.surfaceHeight = 0;
  sim.jumpOffset = 0;
  sim.phase = 'IDLE';
  sim.active = null;
}

function setPose(sim: SimState, kind: 'sit' | 'lie', amount: number): void {
  sim.sit = kind === 'sit' ? amount : 0;
  sim.lie = kind === 'lie' ? amount : 0;
}

function computeSurfaceY(x: number, z: number, currentY: number): number {
  const onStairX = x >= STAIRCASE.minX - 0.12 && x <= STAIRCASE.maxX + 0.12;
  const onStairZ = z >= STAIRCASE.topZ && z <= STAIRCASE.bottomZ;
  if (onStairX && onStairZ) {
    const t = clamp((STAIRCASE.bottomZ - z) / (STAIRCASE.bottomZ - STAIRCASE.topZ), 0, 1);
    return t * STAIRCASE.rise;
  }
  return currentY >= ROOM.floorHeight * 0.5 ? ROOM.floorHeight : 0;
}

function advanceWalk(sim: SimState, dirX: number, dirZ: number, distance: number, obstacles: readonly Obstacle[]): void {
  moveWithCollision(sim, dirX * distance, dirZ * distance, obstacles);
  sim.walkPhase += distance * GAIT_RATE;
}

function moveWithCollision(sim: SimState, dx: number, dz: number, obstacles: readonly Obstacle[]): void {
  const activeFloor: 1 | 2 = sim.y >= ROOM.floorHeight * 0.5 ? 2 : 1;
  const [x, z] = pushOutOfObstacles([sim.x + dx, sim.z + dz], CHARACTER_RADIUS, obstacles, activeFloor);
  sim.x = clamp(x, BOUNDS.minX, BOUNDS.maxX);
  sim.z = clamp(z, BOUNDS.minZ, BOUNDS.maxZ);
  sim.y = computeSurfaceY(sim.x, sim.z, sim.y);
}
