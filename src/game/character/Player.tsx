import { useFrame } from '@react-three/fiber';
import { useRef, type RefObject } from 'react';
import { cancelApproach, stepCharacter, type MoveIntent, type SimState, type WorldQuery } from '@/game/character/characterState';
import { computeRigPose } from '@/game/character/characterPose';
import { applyRigPose, CharacterBody, type RigRefs } from '@/game/character/CharacterBody';
import { findNearbyInteraction } from '@/game/interactions';
import type { InputState } from '@/game/input/keyboard';
import type { PlayerSaver } from '@/game/persistence/playerPersistence';
import { useGameStore } from '@/game/store';
import type { Resident } from '@/game/residents';
import type { RoomLink } from '@/services/roomChannel';

interface PlayerProps {
  sim: SimState;
  input: { current: InputState };
  rig: RigRefs;
  world: WorldQuery;
  saver: PlayerSaver;
  resident: Resident;
  link: RefObject<RoomLink | null>;
}

const CHECKPOINT_PHASES = new Set(['APPROACHING_INTERACTION', 'SITTING', 'LYING', 'STANDING_UP']);
const POSE_SEND_INTERVAL_S = 0.1;

export function Player({ sim, input, rig, world, saver, resident, link }: PlayerProps) {
  const poseClock = useRef(0);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const store = useGameStore.getState();
    const keys = input.current;
    const pressed = (code: string) => keys.presses.has(code);
    const held = (...codes: string[]) => codes.some((code) => keys.held.has(code));
    const escape = pressed('Escape');
    const eKey = pressed('KeyE');
    const space = pressed('Space');
    keys.presses.clear();

    const seated = sim.phase === 'SITTING' || sim.phase === 'LYING';
    let standUp = false;
    if (escape) {
      if (store.menu === 'none') {
        if (seated) standUp = true;
        else store.setMenu('pause');
      } else if (store.menu === 'pause') {
        store.setMenu('none');
      } else {
        store.setMenu('pause');
      }
    }

    const paused = useGameStore.getState().menu !== 'none';
    const intent: MoveIntent = { moveX: 0, moveZ: 0, interact: false, standUp: false, jump: false };
    if (!paused) {
      const strafe = (held('KeyD', 'ArrowRight') ? 1 : 0) - (held('KeyA', 'ArrowLeft') ? 1 : 0);
      const forwardInput = (held('KeyW', 'ArrowUp') ? 1 : 0) - (held('KeyS', 'ArrowDown') ? 1 : 0);
      const cosYaw = Math.cos(sim.camYaw);
      const sinYaw = Math.sin(sim.camYaw);
      intent.moveX = strafe * cosYaw - forwardInput * sinYaw;
      intent.moveZ = -strafe * sinYaw - forwardInput * cosYaw;
      intent.interact = eKey;
      intent.standUp = standUp || (seated && space);
      intent.jump = !seated && space;
      if (Math.abs(intent.moveX) + Math.abs(intent.moveZ) > 0.1 && sim.phase === 'APPROACHING_INTERACTION') {
        cancelApproach(sim);
      }
    }

    const prevPhase = sim.phase;
    if (!paused) stepCharacter(sim, dt, intent, world);

    if (sim.phase === 'IDLE' || sim.phase === 'WALKING') {
      sim.nearbyId = findNearbyInteraction(sim.x, sim.y, sim.z, world.targets, sim.nearbyId);
    }

    const activeFloor: 1 | 2 = sim.y >= 2.0 ? 2 : 1;
    if (activeFloor !== store.currentFloor) {
      store.setCurrentFloor(activeFloor);
    }

    const target = sim.active ? sim.active.target : world.targets.find((t) => t.id === sim.nearbyId);
    const nowSeated = sim.phase === 'SITTING' || sim.phase === 'LYING';
    let prompt: string | null = null;
    if (nowSeated) {
      prompt = 'Press E, Space or Esc to get up';
    } else if (sim.phase === 'APPROACHING_INTERACTION' && target) {
      prompt = `Heading to ${target.name}...`;
    } else if (sim.phase !== 'STANDING_UP' && target) {
      prompt = `${target.name} \u2014 Press E to ${target.kind === 'sit' ? 'sit down' : 'lie down'}`;
    }
    if (prompt !== store.prompt) store.setPrompt(prompt);

    if (prevPhase !== sim.phase && CHECKPOINT_PHASES.has(prevPhase) !== CHECKPOINT_PHASES.has(sim.phase)) {
      saver.flush();
    } else if (sim.phase === 'WALKING') {
      saver.request();
    }

    applyRigPose(rig, sim.x, sim.y + sim.jumpOffset, sim.z, sim.yaw, computeRigPose(sim));

    poseClock.current += dt;
    if (poseClock.current >= POSE_SEND_INTERVAL_S) {
      poseClock.current = 0;
      link.current?.sendPose({
        x: sim.x,
        y: sim.y + sim.jumpOffset,
        z: sim.z,
        yaw: sim.yaw,
        sit: sim.sit,
        lie: sim.lie,
        surfaceHeight: sim.surfaceHeight,
        walkAmt: sim.walkAmt,
        walkPhase: sim.walkPhase,
      });
    }
  });

  return <CharacterBody rig={rig} resident={resident} />;
}
