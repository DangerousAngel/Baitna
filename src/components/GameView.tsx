import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ThirdPersonCamera } from '@/game/camera/ThirdPersonCamera';
import { createRigRefs } from '@/game/character/CharacterBody';
import { Player } from '@/game/character/Player';
import { RemoteResident } from '@/game/character/RemoteResident';
import { createSimState, resetCharacter, type SimState, type SpawnPose } from '@/game/character/characterState';
import { FURNITURE } from '@/game/config/roomLayout';
import { buildInteractionTargets } from '@/game/interactions';
import { useKeyboardInput } from '@/game/input/keyboard';
import { DEFAULT_SPAWN, usePlayerSaver } from '@/game/persistence/playerPersistence';
import { FurnitureModel } from '@/game/scene/FurnitureModel';
import { RoomShell } from '@/game/scene/RoomShell';
import { useGameStore } from '@/game/store';
import { buildObstacles } from '@/game/physics/collision';
import { useRoomStore } from '@/game/multiplayer/roomStore';
import { useRoomLink, type PoseBook } from '@/game/multiplayer/useRoomLink';
import type { HomeSession, Resident } from '@/game/residents';
import { Hud } from '@/components/Hud';
import { MenuOverlay } from '@/components/MenuOverlay';
import { useProximityVoice } from '@/game/voice/useProximityVoice';
import type { VoiceSignalMessage } from '@/services/voiceTypes';

interface GameViewProps {
  session: HomeSession;
  spawn: SpawnPose;
  onLeaveHome: (notice?: string) => void;
}

interface SpatialAudioDriverProps {
  sim: SimState;
  poses: PoseBook;
  onUpdate: (
    localX: number,
    localY: number,
    localZ: number,
    remotePositions: Map<number, { x: number; y: number; z: number }>,
  ) => void;
}

function SpatialAudioDriver({ sim, poses, onUpdate }: SpatialAudioDriverProps) {
  const remoteMap = useMemo(() => new Map<number, { x: number; y: number; z: number }>(), []);

  useFrame(() => {
    remoteMap.clear();
    for (const [slotKey, pose] of poses.entries()) {
      remoteMap.set(slotKey, { x: pose.x, y: pose.y, z: pose.z });
    }
    onUpdate(sim.x, sim.y, sim.z, remoteMap);
  });

  return null;
}

export function GameView({
  session,
  spawn,
  onLeaveHome,
}: GameViewProps) {
  const [activeSlot, setActiveSlot] = useState(session.slot);

  const resident: Resident = useMemo(
    () => ({
      slot: activeSlot,
      name: session.name,
      gender: session.gender,
      isAdmin: session.isAdmin,
      look: session.look,
    }),
    [activeSlot, session],
  );

  const [sim] = useState(() => createSimState(spawn));
  const saver = usePlayerSaver(session.playerId, sim);
  const input = useKeyboardInput();
  const rig = useMemo(() => createRigRefs(), []);

  const world = useMemo(
    () => ({
      obstacles: buildObstacles(FURNITURE),
      targets: buildInteractionTargets(FURNITURE),
    }),
    [],
  );

  const poses = useMemo<PoseBook>(() => new Map(), []);
  const voiceSignalHandlerRef = useRef<((signal: VoiceSignalMessage) => void) | undefined>(undefined);
  const voiceSetSlotRef = useRef<((slot: number) => void) | undefined>(undefined);

  const link = useRoomLink(session, poses, {
    onVoiceSignal: (signal) => {
      voiceSignalHandlerRef.current?.(signal);
    },
    onAssignedSlot: (assignedSlot) => {
      setActiveSlot(assignedSlot);
      voiceSetSlotRef.current?.(assignedSlot);
    },
    onServerClosed: (reason) => {
      saver.flush();
      useGameStore.getState().setMenu('none');
      onLeaveHome(reason);
    },
  });

  const voice = useProximityVoice(session.slot, link);
  voiceSignalHandlerRef.current = voice.handleVoiceSignal;
  voiceSetSlotRef.current = voice.setSlot;

  const members = useRoomStore((state) => state.members);
  const quality = useGameStore((state) => state.settings.quality);
  const currentFloor = useGameStore((state) => state.currentFloor);

  useEffect(
    () =>
      useGameStore.subscribe((state, previous) => {
        if (state.menu === 'pause' && previous.menu !== 'pause') {
          saver.flush();
        }
      }),
    [saver],
  );

  const returnToRoom = () => {
    resetCharacter(sim, DEFAULT_SPAWN);
    saver.flush();
    useGameStore.getState().setMenu('none');
  };

  const leaveHome = () => {
    saver.flush();
    useGameStore.getState().setMenu('none');
    onLeaveHome();
  };

  const hudSession = useMemo(
    () => ({ ...session, slot: activeSlot }),
    [session, activeSlot],
  );

  return (
    <div className="fixed inset-0 z-0 h-screen w-screen overflow-hidden bg-stone-200">
      <Canvas
        shadows
        className="block"
        style={{
          width: '100%',
          height: '100%',
          display: 'block',
        }}
        dpr={quality === 'high' ? [1, 1.5] : [1, 1]}
        camera={{
          fov: 46,
          near: 0.1,
          far: 80,
          position: [0, 2, 8],
        }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <color attach="background" args={['#e9dbc6']} />

        <RoomShell shadowMapSize={quality === 'high' ? 1024 : 512} currentFloor={currentFloor} sim={sim} />

        {FURNITURE.filter((item) => (item.floor ?? 1) === 1 || currentFloor === 2).map((item) => (
          <FurnitureModel key={item.id} item={item} />
        ))}

        <Player
          sim={sim}
          input={input}
          rig={rig}
          world={world}
          saver={saver}
          resident={resident}
          link={link}
        />

        {members
          .filter((entry) => entry.slot !== activeSlot)
          .map((entry) => (
            <RemoteResident
              key={entry.slot}
              resident={entry}
              poses={poses}
            />
          ))}

        <ThirdPersonCamera sim={sim} />

        <SpatialAudioDriver
          sim={sim}
          poses={poses}
          onUpdate={voice.updateSpatialAudio}
        />
      </Canvas>

      <Hud
        session={hudSession}
        onToggleMute={voice.toggleMute}
        onStartMic={voice.startMicrophone}
      />

      <MenuOverlay
        onReturnToRoom={returnToRoom}
        onLeaveSeat={leaveHome}
      />
    </div>
  );
}
