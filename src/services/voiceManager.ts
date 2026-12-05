import type { VoiceSignalMessage } from '@/services/voiceTypes';
import { useVoiceStore, MAX_VOICE_DISTANCE, MIN_VOICE_DISTANCE } from '@/game/voice/voiceStore';

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

interface PeerAudioEntry {
  source: MediaStreamAudioSourceNode;
  gain: GainNode;
  analyser: AnalyserNode;
  element?: HTMLAudioElement;
}

export class VoiceManager {
  private localStream: MediaStream | null = null;
  private audioContext: AudioContext | null = null;
  private localAnalyser: AnalyserNode | null = null;
  private localSource: MediaStreamAudioSourceNode | null = null;

  private peerConnections: Map<number, RTCPeerConnection> = new Map();
  private peerAudioNodes: Map<number, PeerAudioEntry> = new Map();
  private pendingCandidates: Map<number, RTCIceCandidateInit[]> = new Map();

  private mySlot: number = 0;
  private sendSignalCallback: ((msg: VoiceSignalMessage) => void) | null = null;
  private speakingMonitorTimer: number | null = null;
  private isMuted: boolean = false;
  private lastSpeakingState: boolean = false;

  public setMySlot(slot: number): void {
    this.mySlot = slot;
  }

  public init(mySlot: number, sendSignal: (msg: VoiceSignalMessage) => void): void {
    this.mySlot = mySlot;
    this.sendSignalCallback = sendSignal;

    // Check if user has previously allowed mic or if we can query permissions
    if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions
        .query({ name: 'microphone' as PermissionName })
        .then((permissionStatus) => {
          useVoiceStore.getState().setMicPermission(permissionStatus.state as 'prompt' | 'granted' | 'denied');
          if (permissionStatus.state === 'granted') {
            void this.startMicrophone();
          }
          permissionStatus.onchange = () => {
            useVoiceStore.getState().setMicPermission(permissionStatus.state as 'prompt' | 'granted' | 'denied');
          };
        })
        .catch(() => {
          // Permissions API microphone query not supported in some browsers
        });
    }

    // Prepare unlocking audio context on any first document click
    const unlockAudio = () => {
      this.ensureAudioContext();
      window.removeEventListener('click', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
      window.removeEventListener('touchstart', unlockAudio);
    };
    window.addEventListener('click', unlockAudio, { once: true });
    window.addEventListener('keydown', unlockAudio, { once: true });
    window.addEventListener('touchstart', unlockAudio, { once: true });
  }

  public ensureAudioContext(): AudioContext {
    if (!this.audioContext) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.audioContext = new AudioCtx();
    }
    if (this.audioContext.state === 'suspended') {
      void this.audioContext.resume().then(() => {
        useVoiceStore.getState().setAudioUnlocked(true);
      });
    } else {
      useVoiceStore.getState().setAudioUnlocked(true);
    }
    return this.audioContext;
  }

  public async startMicrophone(): Promise<boolean> {
    this.ensureAudioContext();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });

      this.localStream = stream;
      this.isMuted = false;
      useVoiceStore.getState().setMicEnabled(true);
      useVoiceStore.getState().setMicMuted(false);
      useVoiceStore.getState().setMicPermission('granted');

      this.setupLocalAnalyser(stream);

      // Attach audio track to all active peer connections
      const audioTrack = stream.getAudioTracks()[0];
      if (audioTrack) {
        for (const [remoteSlot, pc] of this.peerConnections.entries()) {
          const sender = pc.getSenders().find((s) => s.track?.kind === 'audio');
          if (sender) {
            void sender.replaceTrack(audioTrack);
          } else {
            pc.addTrack(audioTrack, stream);
            if (this.mySlot < remoteSlot) {
              void this.createAndSendOffer(remoteSlot);
            }
          }
        }
      }

      this.broadcastMicState();
      return true;
    } catch (err) {
      console.warn('Microphone permission denied or device not found:', err);
      useVoiceStore.getState().setMicPermission('denied');
      useVoiceStore.getState().setMicEnabled(false);
      return false;
    }
  }

  public toggleMute(): void {
    if (!this.localStream) {
      void this.startMicrophone();
      return;
    }
    this.isMuted = !this.isMuted;
    for (const track of this.localStream.getAudioTracks()) {
      track.enabled = !this.isMuted;
    }
    useVoiceStore.getState().setMicMuted(this.isMuted);
    if (this.isMuted) {
      useVoiceStore.getState().setLocalSpeaking(false, 0);
    }
    this.broadcastMicState();
  }

  public setMuted(muted: boolean): void {
    if (!this.localStream) return;
    this.isMuted = muted;
    for (const track of this.localStream.getAudioTracks()) {
      track.enabled = !muted;
    }
    useVoiceStore.getState().setMicMuted(muted);
    if (muted) {
      useVoiceStore.getState().setLocalSpeaking(false, 0);
    }
    this.broadcastMicState();
  }

  private setupLocalAnalyser(stream: MediaStream): void {
    const ctx = this.ensureAudioContext();
    if (this.localSource) {
      this.localSource.disconnect();
    }
    this.localSource = ctx.createMediaStreamSource(stream);
    this.localAnalyser = ctx.createAnalyser();
    this.localAnalyser.fftSize = 64;
    this.localAnalyser.smoothingTimeConstant = 0.3;
    this.localSource.connect(this.localAnalyser);
    // Note: local source is NOT connected to ctx.destination to avoid hearing own echo!

    if (this.speakingMonitorTimer) {
      window.clearInterval(this.speakingMonitorTimer);
    }

    const dataArray = new Uint8Array(this.localAnalyser.frequencyBinCount);
    this.speakingMonitorTimer = window.setInterval(() => {
      if (!this.localAnalyser || this.isMuted) {
        if (this.lastSpeakingState) {
          this.lastSpeakingState = false;
          useVoiceStore.getState().setLocalSpeaking(false, 0);
          this.broadcastMicState();
        }
        return;
      }
      this.localAnalyser.getByteFrequencyData(dataArray);
      let sum = 0;
      for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
      const avg = sum / dataArray.length;
      const normalizedLevel = Math.min(1, avg / 80);
      const isSpeaking = avg > 15;

      useVoiceStore.getState().setLocalSpeaking(isSpeaking, normalizedLevel);

      if (isSpeaking !== this.lastSpeakingState) {
        this.lastSpeakingState = isSpeaking;
        this.broadcastMicState();
      }
    }, 100);
  }

  private broadcastMicState(): void {
    if (!this.sendSignalCallback) return;
    this.sendSignalCallback({
      fromSlot: this.mySlot,
      toSlot: 0,
      payload: {
        type: 'mic-state',
        muted: this.isMuted || !this.localStream,
        speaking: this.lastSpeakingState,
      },
    });
  }

  public syncOnlinePeers(onlineSlots: number[]): void {
    const currentSlots = new Set(onlineSlots.filter((slot) => slot !== this.mySlot));

    // Remove peers that left
    for (const slot of [...this.peerConnections.keys()]) {
      if (!currentSlots.has(slot)) {
        this.closePeer(slot);
      }
    }

    // Connect to new peers
    for (const slot of currentSlots) {
      if (!this.peerConnections.has(slot)) {
        this.createPeerConnection(slot);
        // Smaller slot number initiates offer to avoid offer glare/conflict
        if (this.mySlot < slot) {
          void this.createAndSendOffer(slot);
        }
      }
    }
  }

  private createPeerConnection(remoteSlot: number): RTCPeerConnection {
    const pc = new RTCPeerConnection(RTC_CONFIG);
    this.peerConnections.set(remoteSlot, pc);

    // Attach local track or receive transceiver
    if (this.localStream && this.localStream.getAudioTracks().length > 0) {
      for (const track of this.localStream.getAudioTracks()) {
        pc.addTrack(track, this.localStream);
      }
    } else {
      pc.addTransceiver('audio', { direction: 'sendrecv' });
    }

    pc.onicecandidate = (event) => {
      if (event.candidate && this.sendSignalCallback) {
        this.sendSignalCallback({
          fromSlot: this.mySlot,
          toSlot: remoteSlot,
          payload: { type: 'candidate', candidate: event.candidate.toJSON() },
        });
      }
    };

    pc.ontrack = (event) => {
      const stream = event.streams[0] ?? new MediaStream([event.track]);
      this.attachRemoteStream(remoteSlot, stream);
    };

    pc.onconnectionstatechange = () => {
      useVoiceStore.getState().updatePeer(remoteSlot, {
        connectionState: pc.connectionState,
      });
      if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
        this.cleanupRemoteAudio(remoteSlot);
      }
    };

    useVoiceStore.getState().updatePeer(remoteSlot, {
      slot: remoteSlot,
      connectionState: pc.connectionState,
    });

    return pc;
  }

  private async createAndSendOffer(remoteSlot: number): Promise<void> {
    const pc = this.peerConnections.get(remoteSlot);
    if (!pc || !this.sendSignalCallback) return;

    try {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      this.sendSignalCallback({
        fromSlot: this.mySlot,
        toSlot: remoteSlot,
        payload: { type: 'offer', sdp: offer },
      });
    } catch (err) {
      console.warn(`Failed to create WebRTC offer to slot ${remoteSlot}:`, err);
    }
  }

  private attachRemoteStream(remoteSlot: number, stream: MediaStream): void {
    this.cleanupRemoteAudio(remoteSlot);

    const ctx = this.ensureAudioContext();
    const source = ctx.createMediaStreamSource(stream);
    const gain = ctx.createGain();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 64;
    analyser.smoothingTimeConstant = 0.4;

    // Default silent until spatial distance places them in range
    gain.gain.setValueAtTime(0, ctx.currentTime);

    source.connect(analyser);
    analyser.connect(gain);
    gain.connect(ctx.destination);

    // Audio element ensures browser audio subsystem stays alive for WebRTC
    const audioEl = document.createElement('audio');
    audioEl.srcObject = stream;
    audioEl.autoplay = true;
    audioEl.muted = true; // Muted to avoid double audio; Web Audio plays it via GainNode
    audioEl.play().catch(() => {});

    this.peerAudioNodes.set(remoteSlot, { source, gain, analyser, element: audioEl });
    useVoiceStore.getState().updatePeer(remoteSlot, {
      slot: remoteSlot,
      inRange: false,
      volume: 0,
    });
  }

  public async handleSignal(msg: VoiceSignalMessage): Promise<void> {
    const { fromSlot, toSlot, payload } = msg;
    if (fromSlot === this.mySlot) return;
    if (toSlot !== 0 && toSlot !== this.mySlot) return;

    switch (payload.type) {
      case 'offer': {
        let pc = this.peerConnections.get(fromSlot);
        if (!pc) {
          pc = this.createPeerConnection(fromSlot);
        }
        try {
          await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));

          // Drain queued candidates
          const queued = this.pendingCandidates.get(fromSlot) ?? [];
          for (const cand of queued) {
            await pc.addIceCandidate(new RTCIceCandidate(cand));
          }
          this.pendingCandidates.delete(fromSlot);

          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);

          if (this.sendSignalCallback) {
            this.sendSignalCallback({
              fromSlot: this.mySlot,
              toSlot: fromSlot,
              payload: { type: 'answer', sdp: answer },
            });
          }
        } catch (err) {
          console.warn(`Failed handling offer from slot ${fromSlot}:`, err);
        }
        break;
      }

      case 'answer': {
        const pc = this.peerConnections.get(fromSlot);
        if (pc && pc.signalingState !== 'stable') {
          try {
            await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
            const queued = this.pendingCandidates.get(fromSlot) ?? [];
            for (const cand of queued) {
              await pc.addIceCandidate(new RTCIceCandidate(cand));
            }
            this.pendingCandidates.delete(fromSlot);
          } catch (err) {
            console.warn(`Failed setting remote answer from slot ${fromSlot}:`, err);
          }
        }
        break;
      }

      case 'candidate': {
        const pc = this.peerConnections.get(fromSlot);
        if (pc && pc.remoteDescription && pc.remoteDescription.type) {
          try {
            await pc.addIceCandidate(new RTCIceCandidate(payload.candidate));
          } catch (err) {
            console.warn(`Failed adding ICE candidate from slot ${fromSlot}:`, err);
          }
        } else {
          const queued = this.pendingCandidates.get(fromSlot) ?? [];
          queued.push(payload.candidate);
          this.pendingCandidates.set(fromSlot, queued);
        }
        break;
      }

      case 'mic-state': {
        useVoiceStore.getState().updatePeer(fromSlot, {
          muted: payload.muted,
          speaking: payload.speaking,
        });
        break;
      }
    }
  }

  /**
   * Spatial Audio Attenuation:
   * Called on every frame. Users hear each other within ~2 meters.
   * As distance increases toward 2 meters, voice gradually fades out and vanishes.
   * Beyond 2 meters, target gain is exactly 0 (silence).
   */
  public updateSpatialAudio(
    localX: number,
    localY: number,
    localZ: number,
    remotePositions: Map<number, { x: number; y: number; z: number }>,
  ): void {
    const ctx = this.audioContext;
    const currentTime = ctx ? ctx.currentTime : 0;
    const freqData = new Uint8Array(32);

    for (const [slot, nodes] of this.peerAudioNodes.entries()) {
      const pos = remotePositions.get(slot);
      if (!pos) {
        if (ctx) nodes.gain.gain.setTargetAtTime(0, currentTime, 0.05);
        useVoiceStore.getState().updatePeer(slot, {
          distance: 999,
          volume: 0,
          inRange: false,
        });
        continue;
      }

      const dx = localX - pos.x;
      const dy = localY - pos.y;
      const dz = localZ - pos.z;
      const dist = Math.hypot(dx, dy, dz);

      let targetVolume = 0;
      if (dist < MAX_VOICE_DISTANCE) {
        if (dist <= MIN_VOICE_DISTANCE) {
          targetVolume = 1.0;
        } else {
          // Quadratic attenuation to naturally vanish at 2 meters
          const factor = (MAX_VOICE_DISTANCE - dist) / (MAX_VOICE_DISTANCE - MIN_VOICE_DISTANCE);
          targetVolume = Math.max(0, Math.min(1, factor * factor));
        }
      }

      if (ctx) {
        nodes.gain.gain.setTargetAtTime(targetVolume, currentTime, 0.04);
      }

      // Check remote speaking volume
      nodes.analyser.getByteFrequencyData(freqData);
      let sum = 0;
      for (let i = 0; i < freqData.length; i++) sum += freqData[i];
      const avg = sum / freqData.length;
      const isSpeaking = avg > 14;

      useVoiceStore.getState().updatePeer(slot, {
        distance: Math.round(dist * 10) / 10,
        volume: targetVolume,
        inRange: dist < MAX_VOICE_DISTANCE,
        speaking: isSpeaking,
      });
    }
  }

  private cleanupRemoteAudio(slot: number): void {
    const nodes = this.peerAudioNodes.get(slot);
    if (nodes) {
      try {
        nodes.source.disconnect();
        nodes.analyser.disconnect();
        nodes.gain.disconnect();
        if (nodes.element) {
          nodes.element.pause();
          nodes.element.srcObject = null;
          nodes.element.remove();
        }
      } catch {
        // Safe disposal
      }
      this.peerAudioNodes.delete(slot);
    }
  }

  private closePeer(slot: number): void {
    this.cleanupRemoteAudio(slot);
    const pc = this.peerConnections.get(slot);
    if (pc) {
      pc.close();
      this.peerConnections.delete(slot);
    }
    this.pendingCandidates.delete(slot);
    useVoiceStore.getState().removePeer(slot);
  }

  public dispose(): void {
    if (this.speakingMonitorTimer) {
      window.clearInterval(this.speakingMonitorTimer);
      this.speakingMonitorTimer = null;
    }
    for (const slot of [...this.peerConnections.keys()]) {
      this.closePeer(slot);
    }
    if (this.localStream) {
      for (const track of this.localStream.getTracks()) {
        track.stop();
      }
      this.localStream = null;
    }
    if (this.localSource) {
      this.localSource.disconnect();
      this.localSource = null;
    }
    if (this.audioContext) {
      void this.audioContext.close();
      this.audioContext = null;
    }
    useVoiceStore.getState().resetPeers();
  }
}
