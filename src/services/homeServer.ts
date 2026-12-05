import Peer, { type DataConnection } from 'peerjs';
import type { Gender, HomeSession, Resident, ResidentLook } from '@/game/residents';
import { hostPeerIdForKey, MAX_HOME_MEMBERS, PEER_OPTIONS } from '@/services/homeService';
import type { OutgoingPose, PoseMessage, RoomHandlers } from '@/services/roomChannel';
import type { VoiceSignalMessage } from '@/services/voiceTypes';

const DEFAULT_LOOK: ResidentLook = {
  shirt: '#b83b35',
  pants: '#2e4a63',
  hair: '#241d1a',
  skin: '#e0ad89',
};

interface JoinPayload {
  type: 'join';
  playerId: string;
  name: string;
  gender: Gender;
  look: ResidentLook;
}

class AdminHomeServer {
  private peer: Peer | null = null;
  private activeKey: string | null = null;
  private members = new Map<number, Resident>();
  private connections = new Map<number, DataConnection>();
  private playerToSlot = new Map<string, number>();
  private latestPoses = new Map<number, PoseMessage>();
  private handlers: RoomHandlers | null = null;
  private statusListeners = new Set<() => void>();

  public isRunningFor(homeKey: string): boolean {
    return Boolean(this.peer && !this.peer.destroyed && this.activeKey === homeKey);
  }

  public getGuestCount(): number {
    return Math.max(0, this.members.size - 1);
  }

  public onStatusChange(listener: () => void): () => void {
    this.statusListeners.add(listener);
    return () => {
      this.statusListeners.delete(listener);
    };
  }

  private notifyStatus() {
    for (const listener of this.statusListeners) listener();
  }

  private getSortedMembers(): Resident[] {
    return [...this.members.values()].sort((a, b) => a.slot - b.slot);
  }

  private findNextFreeSlot(): number | null {
    for (let s = 2; s <= MAX_HOME_MEMBERS; s++) {
      if (!this.members.has(s)) return s;
    }
    return null;
  }

  public async start(identity: HomeSession): Promise<{ ok: boolean; unavailable?: boolean; error?: string }> {
    this.stop();

    return new Promise((resolve) => {
      let settled = false;
      const peer = new Peer(hostPeerIdForKey(identity.homeKey), PEER_OPTIONS);
      this.peer = peer;
      this.activeKey = identity.homeKey;

      this.members.set(1, {
        slot: 1,
        name: identity.name,
        gender: identity.gender,
        isAdmin: true,
        look: identity.look,
      });
      this.playerToSlot.set(identity.playerId, 1);

      const finish = (result: { ok: boolean; unavailable?: boolean; error?: string }) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        resolve(result);
      };

      const timer = window.setTimeout(() => {
        this.stop();
        finish({ ok: false, error: 'Timed out starting Home Server. Check your internet connection.' });
      }, 10000);

      peer.on('open', () => {
        this.notifyStatus();
        finish({ ok: true });
      });

      peer.on('error', (err) => {
        const errType = (err as { type?: string }).type;
        if (!settled) {
          this.stop();
          finish({
            ok: false,
            unavailable: errType === 'unavailable-id',
            error:
              errType === 'unavailable-id'
                ? 'Home Key already in use.'
                : 'Could not start Home Server. Please check your connection.',
          });
        }
      });

      peer.on('connection', (conn) => {
        this.handleIncomingConnection(conn);
      });
    });
  }

  private handleIncomingConnection(conn: DataConnection): void {
    let assignedSlot: number | null = null;
    let assignedPlayerId: string | null = null;

    conn.on('data', (raw) => {
      if (typeof raw !== 'object' || raw === null) return;
      const msg = raw as Record<string, unknown>;

      if (msg.type === 'probe') {
        const nextSlot = this.findNextFreeSlot();
        conn.send({
          type: 'probe-ack',
          ok: nextSlot !== null,
          nextSlot,
          memberCount: this.members.size,
          maxMembers: MAX_HOME_MEMBERS,
          reason: nextSlot === null ? 'This home is currently full.' : undefined,
        });
        return;
      }

      if (msg.type === 'join') {
        const payload = msg as unknown as JoinPayload;
        const playerId = typeof payload.playerId === 'string' && payload.playerId ? payload.playerId : crypto.randomUUID();
        const existingSlot = this.playerToSlot.get(playerId);

        const slot = existingSlot && existingSlot >= 2 ? existingSlot : this.findNextFreeSlot();
        if (slot === null) {
          conn.send({ type: 'join-error', reason: 'This home is currently full.' });
          conn.close();
          return;
        }

        // Replace stale connection if same player reconnected
        const prevConn = this.connections.get(slot);
        if (prevConn && prevConn !== conn) {
          try {
            prevConn.close();
          } catch {
            // Safe close
          }
        }

        assignedSlot = slot;
        assignedPlayerId = playerId;
        const member: Resident = {
          slot,
          name: typeof payload.name === 'string' && payload.name.trim() ? payload.name.trim().slice(0, 16) : `Guest ${slot}`,
          gender: payload.gender === 'female' ? 'female' : 'male',
          isAdmin: false,
          look: payload.look ?? DEFAULT_LOOK,
        };

        this.playerToSlot.set(playerId, slot);
        this.connections.set(slot, conn);
        this.members.set(slot, member);

        const membersList = this.getSortedMembers();
        conn.send({ type: 'welcome', slot, members: membersList });

        // Send current poses of everyone already in the home
        for (const pose of this.latestPoses.values()) {
          if (pose.slot !== slot) {
            conn.send({ type: 'pose', pose });
          }
        }

        this.broadcastPresence();
        this.notifyStatus();
        return;
      }

      if (assignedSlot === null) return;

      if (msg.type === 'pose' && typeof msg.pose === 'object' && msg.pose !== null) {
        const fullPose: PoseMessage = {
          ...(msg.pose as OutgoingPose),
          slot: assignedSlot,
        };
        this.latestPoses.set(assignedSlot, fullPose);
        this.handlers?.onPose(fullPose);

        for (const [peerSlot, peerConn] of this.connections.entries()) {
          if (peerSlot !== assignedSlot && peerConn.open) {
            peerConn.send({ type: 'pose', pose: fullPose });
          }
        }
        return;
      }

      if (msg.type === 'voice-signal' && typeof msg.signal === 'object' && msg.signal !== null) {
        const signal = {
          ...(msg.signal as VoiceSignalMessage),
          fromSlot: assignedSlot,
        };

        if (signal.toSlot === 0) {
          this.handlers?.onVoiceSignal(signal);
          for (const [peerSlot, peerConn] of this.connections.entries()) {
            if (peerSlot !== assignedSlot && peerConn.open) {
              peerConn.send({ type: 'voice-signal', signal });
            }
          }
        } else if (signal.toSlot === 1) {
          this.handlers?.onVoiceSignal(signal);
        } else {
          const targetConn = this.connections.get(signal.toSlot);
          if (targetConn && targetConn.open) {
            targetConn.send({ type: 'voice-signal', signal });
          }
        }
      }
    });

    const handleDisconnect = () => {
      if (assignedSlot === null) return;
      if (this.connections.get(assignedSlot) !== conn) return;

      this.connections.delete(assignedSlot);
      this.members.delete(assignedSlot);
      this.latestPoses.delete(assignedSlot);
      if (assignedPlayerId) this.playerToSlot.delete(assignedPlayerId);

      this.broadcastPresence();
      this.notifyStatus();
    };

    conn.on('close', handleDisconnect);
    conn.on('error', handleDisconnect);
  }

  private broadcastPresence(): void {
    const membersList = this.getSortedMembers();
    this.handlers?.onPresence(membersList);
    for (const conn of this.connections.values()) {
      if (conn.open) {
        conn.send({ type: 'presence', members: membersList });
      }
    }
  }

  public attachHandlers(handlers: RoomHandlers): () => void {
    this.handlers = handlers;
    handlers.onPresence(this.getSortedMembers());
    for (const pose of this.latestPoses.values()) {
      if (pose.slot !== 1) handlers.onPose(pose);
    }

    return () => {
      if (this.handlers === handlers) {
        this.handlers = null;
      }
    };
  }

  public broadcastAdminPose(pose: OutgoingPose): void {
    const fullPose: PoseMessage = { ...pose, slot: 1 };
    this.latestPoses.set(1, fullPose);
    for (const conn of this.connections.values()) {
      if (conn.open) {
        conn.send({ type: 'pose', pose: fullPose });
      }
    }
  }

  public sendAdminVoiceSignal(signal: VoiceSignalMessage): void {
    const tagged: VoiceSignalMessage = { ...signal, fromSlot: 1 };
    if (tagged.toSlot === 0) {
      for (const conn of this.connections.values()) {
        if (conn.open) conn.send({ type: 'voice-signal', signal: tagged });
      }
    } else if (tagged.toSlot > 1) {
      const targetConn = this.connections.get(tagged.toSlot);
      if (targetConn && targetConn.open) {
        targetConn.send({ type: 'voice-signal', signal: tagged });
      }
    }
  }

  public stop(): void {
    for (const conn of this.connections.values()) {
      try {
        if (conn.open) conn.send({ type: 'server-closed', reason: 'The Admin has closed this home.' });
        conn.close();
      } catch {
        // Safe cleanup
      }
    }
    this.connections.clear();
    this.members.clear();
    this.playerToSlot.clear();
    this.latestPoses.clear();
    this.handlers = null;
    this.activeKey = null;
    if (this.peer) {
      try {
        this.peer.destroy();
      } catch {
        // Safe cleanup
      }
      this.peer = null;
    }
    this.notifyStatus();
  }
}

export const adminHomeServer = new AdminHomeServer();
