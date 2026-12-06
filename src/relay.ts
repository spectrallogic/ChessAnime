import mqtt, { type MqttClient } from 'mqtt';
import type { NetMessage } from './protocol';

const BROKERS = [
  { url: 'wss://broker.hivemq.com:8884/mqtt', label: 'hivemq' },
  { url: 'wss://broker.emqx.io:8084/mqtt', label: 'emqx' },
];

type Envelope = { from: string; msg: NetMessage };

export type BrokerState = 'off' | 'connecting' | 'up' | 'reconnecting' | 'down';

export function freshClientId(): string {
  return `c${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
}

/** Public MQTT relay. The match stays playable when WebRTC cannot punch through. */
export class MqttRelay {
  label = '';
  state: BrokerState = 'off';
  lastError = '';
  private client: MqttClient | null = null;
  private from = '';
  private topic = '';
  private generation = 0;

  connect(roomId: string, onMessage: (msg: NetMessage) => void): Promise<void> {
    this.close();
    this.from = freshClientId();
    this.topic = `chessanime/${roomId}`;
    this.state = 'connecting';
    let last = 'Relay brokers did not answer.';
    const attempt = (index: number): Promise<void> => {
      if (index >= BROKERS.length) return Promise.reject(new Error(last));
      const broker = BROKERS[index]!;
      return this.one(broker.url, onMessage)
        .then(() => {
          this.label = broker.label;
        })
        .catch((err: unknown) => {
          last = err instanceof Error ? err.message : 'Relay failed.';
          this.lastError = last;
          return attempt(index + 1);
        });
    };
    return attempt(0);
  }

  private one(url: string, onMessage: (msg: NetMessage) => void): Promise<void> {
    this.generation++;
    const gen = this.generation;
    return new Promise((resolve, reject) => {
      const client = mqtt.connect(url, {
        clientId: this.from,
        clean: true,
        reconnectPeriod: 1500,
        connectTimeout: 8000,
        keepalive: 20,
        protocolVersion: 4,
        queueQoSZero: false,
      });
      this.client = client;
      let opened = false;
      let settled = false;
      const fail = (err: unknown) => {
        if (settled || opened || gen !== this.generation) return;
        settled = true;
        window.clearTimeout(timer);
        try { client.end(true); } catch { /* already closed */ }
        reject(err instanceof Error ? err : new Error('Relay failed.'));
      };
      const timer = window.setTimeout(() => fail(new Error('Relay timed out.')), 8000);
      const down = () => {
        if (gen !== this.generation || !opened) return;
        if (this.state !== 'off') this.state = 'reconnecting';
      };
      client.on('error', (err) => {
        this.lastError = err instanceof Error ? err.message : 'relay error';
        if (!opened) fail(err);
      });
      client.on('offline', down);
      client.on('close', down);
      client.on('connect', () => {
        if (gen !== this.generation) return;
        client.subscribe(this.topic, { qos: 1 }, (err) => {
          if (gen !== this.generation) return;
          if (err) {
            this.lastError = err instanceof Error ? err.message : 'subscribe failed';
            if (!opened) fail(err);
            return;
          }
          opened = true;
          window.clearTimeout(timer);
          this.state = 'up';
          this.lastError = '';
          if (!settled) {
            settled = true;
            resolve();
          }
        });
      });
      client.on('message', (topic, payload) => {
        if (gen !== this.generation || topic !== this.topic) return;
        try {
          const body = JSON.parse(payload.toString()) as Envelope;
          if (!body || body.from === this.from || !body.msg) return;
          onMessage(body.msg);
        } catch {
          /* ignore junk on a public topic */
        }
      });
    });
  }

  send(msg: NetMessage): void {
    if (!this.client || this.state === 'off') return;
    const body: Envelope = { from: this.from, msg };
    this.client.publish(this.topic, JSON.stringify(body), { qos: 1, retain: false });
  }

  close(): void {
    this.generation++;
    this.state = 'off';
    const client = this.client;
    this.client = null;
    try { client?.end(true); } catch { /* already closed */ }
  }
}
