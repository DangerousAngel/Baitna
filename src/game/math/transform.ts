import type { Vec2 } from '@/game/types';

const TAU = Math.PI * 2;

export function rotatePoint(x: number, z: number, angle: number): Vec2 {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [x * c + z * s, -x * s + z * c];
}

export function localToWorld(origin: Vec2, angle: number, local: Vec2): Vec2 {
  const [dx, dz] = rotatePoint(local[0], local[1], angle);
  return [origin[0] + dx, origin[1] + dz];
}

export function worldToLocal(origin: Vec2, angle: number, world: Vec2): Vec2 {
  return rotatePoint(world[0] - origin[0], world[1] - origin[1], -angle);
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function lerp(from: number, to: number, t: number): number {
  return from + (to - from) * t;
}

export function easeInOut(t: number): number {
  return t * t * (3 - 2 * t);
}

export function moveToward(current: number, target: number, maxDelta: number): number {
  if (Math.abs(target - current) <= maxDelta) return target;
  return current + Math.sign(target - current) * maxDelta;
}

export function shortestAngleDelta(from: number, to: number): number {
  return ((((to - from + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
}

export function approachAngle(current: number, target: number, maxStep: number): number {
  const delta = shortestAngleDelta(current, target);
  if (Math.abs(delta) <= maxStep) return target;
  return current + Math.sign(delta) * maxStep;
}
