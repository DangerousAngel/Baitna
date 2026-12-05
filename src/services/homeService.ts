import Peer, { type DataConnection, type PeerOptions } from 'peerjs';

export const MAX_HOME_MEMBERS = 8;
const KEY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const HOST_PEER_PREFIX = 'baitna-home-';

export const PEER_OPTIONS: PeerOptions = {
  config: {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun2.l.google.com:19302' },
    ],
  },
};

export function normalizeHomeKey(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

export function generateHomeKey(): string {
  let code = '';
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  for (let i = 0; i < 6; i++) {
    code += KEY_ALPHABET[bytes[i] % KEY_ALPHABET.length];
  }
  return code;
}

export function hostPeerIdForKey(homeKey: string): string {
  return `${HOST_PEER_PREFIX}${normalizeHomeKey(homeKey)}`;
}

export interface ProbeHomeResult {
  exists: boolean;
  nextSlot: number | null;
  memberCount: number;
  reason?: string;
}

interface ProbeAckMessage {
  type: 'probe-ack';
  ok: boolean;
  nextSlot: number | null;
  memberCount: number;
  reason?: string;
}

export interface PendingGuestLink {
  homeKey: string;
  peer: Peer;
  conn: DataConnection;
}

let pendingGuestLink: PendingGuestLink | null = null;

export function clearPendingGuestConnection(): void {
  if (!pendingGuestLink) return;
  try {
    pendingGuestLink.conn.close();
  } catch {
    // Safe cleanup
  }
  try {
    pendingGuestLink.peer.destroy();
  } catch {
    // Safe cleanup
  }
  pendingGuestLink = null;
}

export function takePendingGuestConnection(homeKey: string): PendingGuestLink | null {
  const normalized = normalizeHomeKey(homeKey);
  if (!pendingGuestLink) return null;
  if (pendingGuestLink.homeKey !== normalized || !pendingGuestLink.conn.open || pendingGuestLink.peer.destroyed) {
    clearPendingGuestConnection();
    return null;
  }
  const link = pendingGuestLink;
  pendingGuestLink = null;
  return link;
}

/**
 * Connects directly to the Admin's PeerJS Home Server using the Home Key
 * to confirm the server is live and has space for another resident.
 * Keeps the open DataConnection ready so joining is instantaneous.
 */
export function probeHome(homeKey: string, timeoutMs = 8000): Promise<ProbeHomeResult> {
  const normalized = normalizeHomeKey(homeKey);
  if (normalized.length < 4) {
    return Promise.resolve({
      exists: false,
      nextSlot: null,
      memberCount: 0,
      reason: 'Please enter a valid Home Key.',
    });
  }

  clearPendingGuestConnection();

  return new Promise((resolve) => {
    let settled = false;
    const peer = new Peer(PEER_OPTIONS);
    let activeConn: DataConnection | null = null;

    const cleanupFailure = () => {
      try {
        activeConn?.close();
      } catch {
        // Safe cleanup
      }
      try {
        peer.destroy();
      } catch {
        // Safe cleanup
      }
    };

    const fail = (reason: string) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      cleanupFailure();
      resolve({
        exists: false,
        nextSlot: null,
        memberCount: 0,
        reason,
      });
    };

    const timer = window.setTimeout(() => {
      fail('Timed out connecting to Home Server. Check the key and ensure the Admin is online.');
    }, timeoutMs);

    peer.on('error', (err) => {
      const errType = (err as { type?: string }).type;
      if (errType === 'peer-unavailable') {
        fail('No active Home Server found for that key. Ask the Admin to create the home first.');
      } else {
        fail('Connection error while checking Home Key. Please try again.');
      }
    });

    peer.on('open', () => {
      if (settled) return;
      const conn = peer.connect(hostPeerIdForKey(normalized), { reliable: true, serialization: 'json' });
      activeConn = conn;

      conn.on('open', () => {
        if (settled) return;
        conn.send({ type: 'probe' });
      });

      const onData = (raw: unknown) => {
        if (settled || typeof raw !== 'object' || raw === null) return;
        const msg = raw as Partial<ProbeAckMessage>;
        if (msg.type === 'probe-ack') {
          settled = true;
          window.clearTimeout(timer);
          conn.off('data', onData);
          if (msg.ok) {
            pendingGuestLink = { homeKey: normalized, peer, conn };
          } else {
            cleanupFailure();
          }
          resolve({
            exists: Boolean(msg.ok),
            nextSlot: typeof msg.nextSlot === 'number' ? msg.nextSlot : null,
            memberCount: typeof msg.memberCount === 'number' ? msg.memberCount : 0,
            reason: msg.reason,
          });
        }
      };

      conn.on('data', onData);

      conn.on('error', () => {
        fail('Could not reach the Home Server.');
      });
    });
  });
}
