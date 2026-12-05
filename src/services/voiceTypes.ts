export type VoiceSignalPayload =
  | { type: 'offer'; sdp: RTCSessionDescriptionInit }
  | { type: 'answer'; sdp: RTCSessionDescriptionInit }
  | { type: 'candidate'; candidate: RTCIceCandidateInit }
  | { type: 'mic-state'; muted: boolean; speaking: boolean };

export interface VoiceSignalMessage {
  fromSlot: number;
  toSlot: number; // 0 for broadcast, or specific recipient slot (1..4)
  payload: VoiceSignalPayload;
}

export interface RemoteVoicePeer {
  slot: number;
  muted: boolean;
  speaking: boolean;
  distance: number;
  volume: number; // 0 to 1
  inRange: boolean; // distance <= 2.0m
  connectionState: RTCPeerConnectionState;
}
