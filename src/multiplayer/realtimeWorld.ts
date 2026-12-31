/// <reference types="vite/client" />
import { createClient, RealtimeChannel } from '@supabase/supabase-js';
import { AvatarConfig } from '../types/avatar';
import { NigeriaZone } from '../types/game';
import { VoiceRoomManager } from './voiceRoom';

export interface RemotePlayerState {
  id: string;
  name: string;
  zone: NigeriaZone;
  avatar: AvatarConfig;
  x: number;
  z: number;
  rotY: number;
  moving: boolean;
  chat?: string;
  chatAt?: number;
}

const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://hvpeyjxlgfasjsbjrwcr.supabase.co';
const SUPABASE_PUBLISHABLE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_GuuPfQWYS26mEpW2oLKoOA_STodfnU4';

const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  realtime: { params: { eventsPerSecond: 12 } },
});

export class RealtimeWorldClient {
  public readonly myId: string;
  private channel: RealtimeChannel | null = null;
  private voice: VoiceRoomManager | null = null;
  private peers = new Map<string, RemotePlayerState>();
  private lastSendAt = 0;
  private onPeersChange: (peers: RemotePlayerState[]) => void;

  constructor(onPeersChange: (peers: RemotePlayerState[]) => void) {
    this.myId = `ng_${Math.random().toString(36).slice(2, 10)}`;
    this.onPeersChange = onPeersChange;
  }

  connect(initial: Omit<RemotePlayerState, 'id'>) {
    const channel = supabase.channel(`naija-mirror-zone-${initial.zone}`, {
      config: { presence: { key: this.myId } },
    });

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState<RemotePlayerState>();
        const activeIds = new Set<string>();
        Object.entries(state).forEach(([key, list]) => {
          if (key === this.myId || !list || list.length === 0) return;
          const latest = list[0];
          activeIds.add(key);
          const existing = this.peers.get(key);
          this.peers.set(key, {
            ...latest,
            id: key,
            // Preserve higher-frequency broadcast position if newer
            x: existing ? existing.x : latest.x,
            z: existing ? existing.z : latest.z,
            rotY: existing ? existing.rotY : latest.rotY,
            moving: existing ? existing.moving : latest.moving,
            chat: existing?.chat ?? latest.chat,
            chatAt: existing?.chatAt ?? latest.chatAt,
          });
        });
        for (const id of Array.from(this.peers.keys())) {
          if (!activeIds.has(id)) this.peers.delete(id);
        }
        this.emit();
      })
      .on('broadcast', { event: 'move' }, ({ payload }) => {
        const p = payload as RemotePlayerState;
        if (!p || p.id === this.myId) return;
        const prev = this.peers.get(p.id);
        this.peers.set(p.id, {
          ...(prev ?? p),
          ...p,
        });
        this.emit();
      })
      .on('broadcast', { event: 'chat' }, ({ payload }) => {
        const { id, text } = payload as { id: string; text: string };
        if (!id || id === this.myId) return;
        const prev = this.peers.get(id);
        if (prev) {
          this.peers.set(id, { ...prev, chat: text, chatAt: Date.now() });
          this.emit();
        }
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({ ...initial, id: this.myId });
        }
      });

    this.channel = channel;
    this.voice = new VoiceRoomManager(this.myId, channel);
  }

  async toggleVoice(): Promise<boolean> {
    if (!this.voice) return false;
    if (this.voice.active) {
      this.voice.stop();
      return false;
    }
    return this.voice.start();
  }

  broadcastMove(state: Omit<RemotePlayerState, 'id'>) {
    const now = Date.now();
    if (!this.channel || now - this.lastSendAt < 110) return;
    this.lastSendAt = now;
    void this.channel.send({
      type: 'broadcast',
      event: 'move',
      payload: { ...state, id: this.myId },
    });
  }

  broadcastChat(text: string) {
    if (!this.channel || !text.trim()) return;
    void this.channel.send({
      type: 'broadcast',
      event: 'chat',
      payload: { id: this.myId, text: text.trim().slice(0, 80) },
    });
  }

  private emit() {
    this.onPeersChange(Array.from(this.peers.values()));
  }

  disconnect() {
    this.voice?.stop();
    this.voice = null;
    if (this.channel) {
      void supabase.removeChannel(this.channel);
      this.channel = null;
    }
    this.peers.clear();
  }
}
