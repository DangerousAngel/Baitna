import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Vector3 } from 'three';
import { clampCameraToRoom } from '@/game/camera/cameraMath';
import type { SimState } from '@/game/character/characterState';
import { useGameStore } from '@/game/store';
import { clamp } from '@/game/math/transform';

const MIN_DISTANCE = 1.4;
const MAX_DISTANCE = 6.5;
const DEFAULT_DISTANCE = 3.7;
const MIN_PITCH = 0.14;
const MAX_PITCH = 1.05;
const ORBIT_RADIANS_PER_PIXEL = 0.0058;
const ZOOM_PER_WHEEL_PIXEL = 0.004;

export function ThirdPersonCamera({ sim }: { sim: SimState }) {
  const gl = useThree((state) => state.gl);
  const camera = useThree((state) => state.camera);
  const rig = useRef({
    distance: DEFAULT_DISTANCE,
    targetDistance: DEFAULT_DISTANCE,
    focus: new Vector3(sim.x, sim.y + 1.05, sim.z),
    position: new Vector3(),
    initialized: false,
  });

  useEffect(() => {
    const element = gl.domElement;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    const onPointerDown = (event: PointerEvent) => {
      dragging = true;
      lastX = event.clientX;
      lastY = event.clientY;
      element.setPointerCapture(event.pointerId);
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!dragging) return;
      const scale = ORBIT_RADIANS_PER_PIXEL * useGameStore.getState().settings.sensitivity;
      sim.camYaw -= (event.clientX - lastX) * scale;
      sim.camPitch = clamp(sim.camPitch + (event.clientY - lastY) * scale, MIN_PITCH, MAX_PITCH);
      lastX = event.clientX;
      lastY = event.clientY;
    };
    const onPointerUp = (event: PointerEvent) => {
      dragging = false;
      if (element.hasPointerCapture(event.pointerId)) element.releasePointerCapture(event.pointerId);
    };
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const speed = useGameStore.getState().settings.zoomSpeed;
      rig.current.targetDistance = clamp(
        rig.current.targetDistance + event.deltaY * ZOOM_PER_WHEEL_PIXEL * speed,
        MIN_DISTANCE,
        MAX_DISTANCE,
      );
    };

    element.addEventListener('pointerdown', onPointerDown);
    element.addEventListener('pointermove', onPointerMove);
    element.addEventListener('pointerup', onPointerUp);
    element.addEventListener('pointercancel', onPointerUp);
    element.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      element.removeEventListener('pointerdown', onPointerDown);
      element.removeEventListener('pointermove', onPointerMove);
      element.removeEventListener('pointerup', onPointerUp);
      element.removeEventListener('pointercancel', onPointerUp);
      element.removeEventListener('wheel', onWheel);
    };
  }, [gl, sim]);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const state = rig.current;
    const followBlend = 1 - Math.exp(-20 * dt);
    const zoomBlend = 1 - Math.exp(-14 * dt);

    state.distance += (state.targetDistance - state.distance) * zoomBlend;
    const desiredFocus = new Vector3(
      sim.x,
      sim.y + sim.jumpOffset * 0.35 + 1.05 + sim.surfaceHeight * 0.5,
      sim.z,
    );
    state.focus.lerp(desiredFocus, followBlend);

    const cosP = Math.cos(sim.camPitch);
    const desired = new Vector3(
      state.focus.x + Math.sin(sim.camYaw) * cosP * state.distance,
      state.focus.y + Math.sin(sim.camPitch) * state.distance,
      state.focus.z + Math.cos(sim.camYaw) * cosP * state.distance,
    );

    const safe = clampCameraToRoom(state.focus, desired, sim.y);

    if (!state.initialized) {
      state.position.copy(safe);
      state.initialized = true;
    } else {
      const safeDist = safe.distanceTo(state.focus);
      const prevDist = state.position.distanceTo(state.focus);

      // Snap inward immediately when blocked by a wall; smoothly ease outward when clear
      if (safeDist <= prevDist + 0.02) {
        state.position.copy(safe);
      } else {
        const outBlend = 1 - Math.exp(-11 * dt);
        state.position.lerp(safe, outBlend);
        state.position.copy(clampCameraToRoom(state.focus, state.position, sim.y));
      }
    }

    camera.position.copy(state.position);
    camera.lookAt(state.focus);
  });

  return null;
}
