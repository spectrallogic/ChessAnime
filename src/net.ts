import Peer, { type DataConnection } from 'peerjs';
import type { NetMessage } from './protocol';
import { MqttRelay } from './relay';

const TURN_SECRET = 'openrelayprojectsecret';
const TURN_HOST = 'staticauth.openrelay.metered.ca';
const TURN_URLS = [
  `turn:${TURN_HOST}:80`,
  `turn:${TURN_HOST}:80?transport=tcp`,
  `turn:${TURN_HOST}:443`,
  `turn:${TURN_HOST}:443?transport=tcp`,
  `turns:${TURN_HOST}:443?transport=tcp`,
];

async function iceConfig(): Promise<RTCConfiguration> {
  const username = `${Math.floor(Date.now() / 1000) + 24 * 60 * 60}:chessanime`;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(TURN_SECRET), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(username)));
  let binary = '';
  for (const byte of sig) binary += String.fromCharCode(byte);
  const credential = btoa(binary);
  return {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: TURN_URLS, username, credential },
      { urls: TURN_URLS, username: 'openrelayproject', credential: 'openrelayproject' },
    ],
  };
}

/**
 * Game messages ride a public MQTT socket immediately.
 * WebRTC upgrades the same room when the networks allow it.
 */
export class ChessLink {
  transport: 'relay' | 'webrtc' | 'none' = 'none';
  relayLabel = '';
  status = 'Idle';
  private relay = new MqttRelay();
  private peer: Peer | null = null;
  private conn: DataConnection | null = null;
  private webrtcLive = false;
  private seen = new Set<string>();
  onMessage: (msg: NetMessage) => void = () => {};

  debugLine(): string {
    const pipe = this.webrtcLive ? `webrtc+${this.relayLabel || 'relay'}` : (this.relayLabel || 'relay');
    return `${pipe} / ${this.relay.state}${this.relay.lastError ? ` / ${this.relay.lastError}` : ''}`;
  }

  async host(id: string): Promise<void> {
    await this.relay.connect(id, (msg) => this.deliver(msg));
    this.relayLabel = this.relay.label;
    this.transport = 'relay';
    this.status = 'Room open. Waiting for a friend.';
    void this.openPeer(id).catch(() => {
      this.status = 'Room open on the relay.';
    });
  }

  async join(id: string): Promise<void> {
    this.status = 'Joining on the relay…';
    await this.relay.connect(id, (msg) => this.deliver(msg));
    this.relayLabel = this.relay.label;
    this.transport = 'relay';
    this.status = 'Connected. WebRTC joins if it can.';
    void this.tryWebRtc(id);
  }

  send(msg: NetMessage): void {
    this.relay.send(msg);
    if (this.webrtcLive && this.conn?.open) {
      try { this.conn.send(msg); } catch { this.webrtcLive = false; }
    }
  }

  destroy(): void {
    this.relay.close();
    try { this.peer?.destroy(); } catch { /* gone */ }
    this.peer = null;
    this.conn = null;
    this.webrtcLive = false;
    this.transport = 'none';
  }

  private deliver(msg: NetMessage): void {
    const key = JSON.stringify(msg);
    if (this.seen.has(key)) return;
    this.seen.add(key);
    if (this.seen.size > 200) {
      const oldest = this.seen.values().next().value;
      if (oldest) this.seen.delete(oldest);
    }
    if (msg.t === 'ping') {
      this.webrtcLive = true;
      return;
    }
    this.onMessage(msg);
  }

  private async openPeer(id: string): Promise<void> {
    const config = await iceConfig();
    const peer = new Peer(id, { debug: 0, config });
    this.peer = peer;
    peer.on('connection', (conn) => this.accept(conn));
    await new Promise<void>((resolve, reject) => {
      const timer = window.setTimeout(() => reject(new Error('peer timeout')), 8000);
      peer.on('open', () => {
        window.clearTimeout(timer);
        resolve();
      });
      peer.on('error', (err) => {
        window.clearTimeout(timer);
        reject(err instanceof Error ? err : new Error('peer error'));
      });
    });
  }

  private async tryWebRtc(id: string): Promise<void> {
    try {
      const config = await iceConfig();
      const peer = new Peer({ debug: 0, config });
      this.peer = peer;
      peer.on('open', () => {
        const conn = peer.connect(id, { reliable: true });
        this.watch(conn);
      });
      peer.on('error', () => {
        this.status = 'Relay is carrying the match.';
      });
    } catch {
      this.status = 'Relay is carrying the match.';
    }
  }

  private watch(conn: DataConnection): void {
    this.conn = conn;
    conn.on('open', () => {
      try { conn.send({ t: 'ping' }); } catch { /* relay remains */ }
    });
    conn.on('data', (data) => {
      if (data && typeof data === 'object') this.deliver(data as NetMessage);
    });
    conn.on('close', () => {
      this.webrtcLive = false;
    });
  }

  private accept(conn: DataConnection): void {
    if (this.conn?.open) {
      conn.close();
      return;
    }
    this.conn = conn;
    conn.on('data', (data) => {
      if (data && typeof data === 'object') this.deliver(data as NetMessage);
    });
    conn.on('open', () => {
      try { conn.send({ t: 'ping' }); } catch { /* relay remains */ }
      this.webrtcLive = true;
    });
  }
}
