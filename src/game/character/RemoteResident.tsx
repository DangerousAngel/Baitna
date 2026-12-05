import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { computeRigPose } from '@/game/character/characterPose';
import { applyRigPose, CharacterBody, createRigRefs } from '@/game/character/CharacterBody';
import { GAIT_RATE } from '@/game/character/characterState';
import type { PoseBook } from '@/game/multiplayer/useRoomLink';
import { useRoomStore } from '@/game/multiplayer/roomStore';
import type { Resident } from '@/game/residents';
import { shortestAngleDelta } from '@/game/math/transform';

const POSITION_RATE = 12;
const SNAP_DISTANCE = 2.5;
const WALK_SPEED_THRESHOLD = 0.12;

interface SmoothedPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  walkAmt: number;
  walkPhase: number;
}

interface RemoteResidentProps {
  resident: Resident;
  poses: PoseBook;
}

export function RemoteResident({ resident, poses }: RemoteResidentProps) {
  const rig = useMemo(() => createRigRefs(), []);
  const smoothed = useRef<SmoothedPose | null>(null);

  useFrame((frameState, rawDt) => {
    const root = rig.root.current;
    if (!root) return;

    const target = poses.get(resident.slot);
    const online = useRoomStore.getState().online.includes(resident.slot);
    root.visible = online && target !== undefined;
    if (!target) {
      smoothed.current = null;
      return;
    }

    const dt = Math.min(rawDt, 0.05);
    let state = smoothed.current;
    if (!state || Math.hypot(target.x - state.x, target.y - state.y, target.z - state.z) > SNAP_DISTANCE) {
      state = { x: target.x, y: target.y, z: target.z, yaw: target.yaw, walkAmt: 0, walkPhase: 0 };
      smoothed.current = state;
    }

    const blend = 1 - Math.exp(-POSITION_RATE * dt);
    const previousX = state.x;
    const previousZ = state.z;
    state.x += (target.x - state.x) * blend;
    state.y += (target.y - state.y) * blend;
    state.z += (target.z - state.z) * blend;
    state.yaw += shortestAngleDelta(state.yaw, target.yaw) * blend;

    const moved = Math.hypot(state.x - previousX, state.z - previousZ);
    const speed = moved / Math.max(dt, 1e-3);
    const walkTarget = speed > WALK_SPEED_THRESHOLD ? 1 : 0;
    state.walkAmt += (walkTarget - state.walkAmt) * Math.min(1, dt * 8);
    state.walkPhase += moved * GAIT_RATE;

    const pose = computeRigPose({
      sit: target.sit,
      lie: target.lie,
      surfaceHeight: target.surfaceHeight,
      walkAmt: state.walkAmt,
      walkPhase: state.walkPhase,
      idleTime: frameState.clock.elapsedTime,
    });
    applyRigPose(rig, state.x, state.y, state.z, state.yaw, pose);
  });

  return <CharacterBody rig={rig} resident={resident} />;
}
