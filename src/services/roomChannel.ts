import Peer, { type DataConnection } from 'peerjs';
import type { HomeSession, Resident } from '@/game/residents';
import { adminHomeServer } from '@/services/homeServer';
import {
  hostPeerIdForKey,
  MAX_HOME_MEMBERS,
  PEER_OPTIONS,
  takePendingGuestConnection,
} from '@/services/homeService';
import type { VoiceSignalMessage } from '@/services/voiceTypes';

export interface PoseMessage {
  slot: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  sit: number;
  lie: number;
  surfaceHeight: number;
  walkAmt: number;
  walkPhase: number;
}

export type OutgoingPose = Omit<PoseMessage, 'slot'>;

export interface RoomHandlers {
  onPresence: (members: Resident[]) => void;
  onPose: (pose: PoseMessage) => void;
  onVoiceSignal: (signal: VoiceSignalMessage) => void;
  onAssignedSlot?: (slot: number) => void;
  onServerClosed?: (reason: string) => void;
}

export interface RoomLink {
  sendPose: (pose: OutgoingPose) => void;
  sendVoiceSignal: (signal: VoiceSignalMessage) => void;
  close: () => void;
}

function isSlot(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= MAX_HOME_MEMBERS;
}

function parsePose(payload: unknown): PoseMessage | null {
  if (typeof payload !== 'object' || payload === null) return null;
  const candidate = payload as Record<string, unknown>;
  const numbers = ['x', 'z', 'yaw', 'sit', 'lie', 'surfaceHeight', 'walkAmt', 'walkPhase'] as const;
  if (!isSlot(candidate.slot)) return null;
  if (!numbers.every((key) => typeof candidate[key] === 'number' && Number.isFinite(candidate[key] as number))) return null;
  const y = typeof candidate.y === 'number' && Number.isFinite(candidate.y) ? candidate.y : 0;
  return { ...(candidate as unknown as PoseMessage), y };
}

function parseVoiceSignal(payload: unknown): VoiceSignalMessage | null {
  if (typeof payload !== 'object' || payload === null) return null;
  const candidate = payload as Record<string, unknown>;
  if (!isSlot(candidate.fromSlot)) return null;
  if (typeof candidate.toSlot !== 'number') return null;
  if (typeof candidate.payload !== 'object' || candidate.payload === null) return null;
  return candidate as unknown as VoiceSignalMessage;
}

export function joinRoom(identity: HomeSession, handlers: RoomHandlers): RoomLink {
  if (identity.isAdmin) {
    let closed = false;
    let detach: (() => void) | null = null;

    if (!adminHomeServer.isRunningFor(identity.homeKey)) {
      void adminHomeServer.start(identity).then((res) => {
        if (closed) return;
        if (!res.ok) {
          handlers.onServerClosed?.(res.error ?? 'Failed to start Home Server.');
          return;
        }
        detach = adminHomeServer.attachHandlers(handlers);
      });
    } else {
      detach = adminHomeServer.attachHandlers(handlers);
    }

    return {
      sendPose: (pose) => {
        if (!closed) adminHomeServer.broadcastAdminPose(pose);
      },
      sendVoiceSignal: (signal) => {
        if (!closed) adminHomeServer.sendAdminVoiceSignal(signal);
      },
      close: () => {
        closed = true;
        detach?.();
      },
    };
  }

  // Guest mode: reuse the already-open connection from probeHome if available
  let closed = false;
  let assignedSlot = identity.slot;
  let ready = false;

  const pending = takePendingGuestConnection(identity.homeKey);
  const peer = pending ? pending.peer : new Peer(PEER_OPTIONS);
  let conn: DataConnection | null = pending ? pending.conn : null;

  const wireConnection = (connection: DataConnection) => {
    conn = connection;

    const sendJoin = () => {
      if (closed) return;
      connection.send({
        type: 'join',
        playerId: identity.playerId,
        name: identity.name,
        gender: identity.gender,
        look: identity.look,
      });
    };

    connection.on('data', (raw) => {
      if (closed || typeof raw !== 'object' || raw === null) return;
      const msg = raw as Record<string, unknown>;

      if (msg.type === 'welcome' && isSlot(msg.slot) && Array.isArray(msg.members)) {
        ready = true;
        assignedSlot = msg.slot;
        handlers.onAssignedSlot?.(assignedSlot);
        handlers.onPresence(msg.members as Resident[]);
        return;
      }

      if (msg.type === 'presence' && Array.isArray(msg.members)) {
        handlers.onPresence(msg.members as Resident[]);
        return;
      }

      if (msg.type === 'pose') {
        const pose = parsePose(msg.pose);
        if (pose) handlers.onPose(pose);
        return;
      }

      if (msg.type === 'voice-signal') {
        const signal = parseVoiceSignal(msg.signal);
        if (signal) handlers.onVoiceSignal(signal);
        return;
      }

      if (msg.type === 'server-closed' || msg.type === 'join-error') {
        const reason = typeof msg.reason === 'string' ? msg.reason : 'Disconnected from Home Server.';
        handlers.onServerClosed?.(reason);
      }
    });

    connection.on('close', () => {
      if (!closed) {
        ready = false;
        handlers.onServerClosed?.('Lost connection to the Home Server.');
      }
    });

    if (connection.open) {
      sendJoin();
    } else {
      connection.on('open', sendJoin);
    }
  };

  if (pending) {
    wireConnection(pending.conn);
  } else {
    peer.on('open', () => {
      if (closed) return;
      const connection = peer.connect(hostPeerIdForKey(identity.homeKey), {
        reliable: true,
        serialization: 'json',
      });
      wireConnection(connection);
    });
  }

  peer.on('error', (err) => {
    if (closed) return;
    const errType = (err as { type?: string }).type;
    if (errType === 'peer-unavailable') {
      handlers.onServerClosed?.('The Home Server is offline or unreachable.');
    }
  });

  return {
    sendPose: (pose) => {
      if (!closed && ready && conn?.open) {
        conn.send({ type: 'pose', pose });
      }
    },
    sendVoiceSignal: (signal) => {
      if (!closed && ready && conn?.open) {
        conn.send({
          type: 'voice-signal',
          signal: { ...signal, fromSlot: assignedSlot },
        });
      }
    },
    close: () => {
      closed = true;
      ready = false;
      try {
        conn?.close();
      } catch {
        // Safe cleanup
      }
      try {
        peer.destroy();
      } catch {
        // Safe cleanup
      }
    },
  };
}
