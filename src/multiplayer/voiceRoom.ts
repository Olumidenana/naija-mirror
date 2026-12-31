import { RealtimeChannel } from '@supabase/supabase-js';

interface SignalPayload {
  from: string;
  to: string;
  kind: 'offer' | 'answer' | 'ice' | 'join-voice';
  data?: RTCSessionDescriptionInit | RTCIceCandidateInit;
}

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
};

/**
 * Lightweight Peer-to-Peer WebRTC Voice Chat signaled directly over Supabase Realtime!
 * Lets real players standing in the same Nigerian city talk and hear each other clearly.
 */
export class VoiceRoomManager {
  private myId: string;
  private channel: RealtimeChannel;
  private localStream: MediaStream | null = null;
  private peers = new Map<string, RTCPeerConnection>();
  private audioEls = new Map<string, HTMLAudioElement>();
  public active = false;

  constructor(myId: string, channel: RealtimeChannel) {
    this.myId = myId;
    this.channel = channel;

    this.channel.on('broadcast', { event: 'voice-signal' }, ({ payload }) => {
      void this.handleSignal(payload as SignalPayload);
    });
  }

  async start(): Promise<boolean> {
    if (this.active) return true;
    try {
      this.localStream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: false,
      });
      this.active = true;
      void this.sendSignal({ from: this.myId, to: '*', kind: 'join-voice' });
      return true;
    } catch {
      return false;
    }
  }

  stop() {
    this.active = false;
    this.localStream?.getTracks().forEach((t) => t.stop());
    this.localStream = null;
    for (const pc of this.peers.values()) pc.close();
    this.peers.clear();
    for (const el of this.audioEls.values()) {
      el.srcObject = null;
      el.remove();
    }
    this.audioEls.clear();
  }

  private sendSignal(sig: SignalPayload) {
    return this.channel.send({
      type: 'broadcast',
      event: 'voice-signal',
      payload: sig,
    });
  }

  private getOrCreatePeer(peerId: string): RTCPeerConnection {
    const existing = this.peers.get(peerId);
    if (existing) return existing;

    const pc = new RTCPeerConnection(RTC_CONFIG);
    if (this.localStream) {
      this.localStream.getTracks().forEach((track) => pc.addTrack(track, this.localStream!));
    }

    pc.onicecandidate = (e) => {
      if (e.candidate) {
        void this.sendSignal({
          from: this.myId,
          to: peerId,
          kind: 'ice',
          data: e.candidate.toJSON(),
        });
      }
    };

    pc.ontrack = (e) => {
      let audio = this.audioEls.get(peerId);
      if (!audio) {
        audio = document.createElement('audio');
        audio.autoplay = true;
        audio.setAttribute('playsinline', 'true');
        document.body.appendChild(audio);
        this.audioEls.set(peerId, audio);
      }
      audio.srcObject = e.streams[0];
    };

    this.peers.set(peerId, pc);
    return pc;
  }

  private async handleSignal(sig: SignalPayload) {
    if (!this.active || !sig || sig.from === this.myId) return;
    if (sig.to !== '*' && sig.to !== this.myId) return;

    if (sig.kind === 'join-voice') {
      const pc = this.getOrCreatePeer(sig.from);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await this.sendSignal({ from: this.myId, to: sig.from, kind: 'offer', data: offer });
    } else if (sig.kind === 'offer' && sig.data) {
      const pc = this.getOrCreatePeer(sig.from);
      await pc.setRemoteDescription(new RTCSessionDescription(sig.data as RTCSessionDescriptionInit));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      await this.sendSignal({ from: this.myId, to: sig.from, kind: 'answer', data: answer });
    } else if (sig.kind === 'answer' && sig.data) {
      const pc = this.peers.get(sig.from);
      if (pc) {
        await pc.setRemoteDescription(
          new RTCSessionDescription(sig.data as RTCSessionDescriptionInit)
        );
      }
    } else if (sig.kind === 'ice' && sig.data) {
      const pc = this.peers.get(sig.from);
      if (pc) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(sig.data as RTCIceCandidateInit));
        } catch {
          // Ignore stale ICE candidate
        }
      }
    }
  }
}
