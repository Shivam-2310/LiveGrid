import { Client, type IFrame, type IMessage } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { API_BASE_URL, WS_PATH } from '@/config';
import type { CellDto, ConnectionStatus } from '@/types';

type CellListener = (cell: CellDto) => void;
type StatusListener = (status: ConnectionStatus) => void;

/**
 * Thin singleton wrapper around STOMP-over-SockJS.
 *
 * Why this shape:
 *   - One client instance per browser tab. Multiple subscriptions are cheap.
 *   - We expose .onCellUpdate / .onStatusChange so React stores can wire up
 *     without ever importing @stomp/stompjs directly.
 *   - Auto-reconnect is on (5s backoff). Missed updates are reconciled by
 *     fetching a fresh snapshot when 'connected' fires after a 'reconnecting'.
 */
class WebSocketService {
  private client: Client | null = null;
  private cellListeners = new Set<CellListener>();
  private statusListeners = new Set<StatusListener>();
  private status: ConnectionStatus = 'disconnected';
  private hasEverConnected = false;

  connect() {
    if (this.client?.active) return;

    const wsUrl = `${API_BASE_URL}${WS_PATH}`;
    this.setStatus(this.hasEverConnected ? 'reconnecting' : 'connecting');

    this.client = new Client({
      // SockJS gives us fallbacks (XHR streaming, long-polling) when raw WS
      // is blocked by intermediaries.
      webSocketFactory: () => new SockJS(wsUrl) as unknown as WebSocket,
      reconnectDelay: 5_000,
      heartbeatIncoming: 10_000,
      heartbeatOutgoing: 10_000,
      debug: () => {/* silence STOMP's own logs in production */},
      onConnect: () => {
        this.hasEverConnected = true;
        this.setStatus('connected');
        this.client?.subscribe('/topic/cell-updates', (msg: IMessage) => {
          try {
            const cell: CellDto = JSON.parse(msg.body);
            this.cellListeners.forEach((l) => l(cell));
          } catch (e) {
            console.error('[ws] failed to parse cell-update payload', e);
          }
        });
      },
      onStompError: (frame: IFrame) => {
        console.error('[ws] STOMP error', frame.headers['message'], frame.body);
      },
      onWebSocketClose: () => {
        if (this.status === 'connected') this.setStatus('reconnecting');
      },
      onDisconnect: () => {
        if (this.status === 'connected') this.setStatus('reconnecting');
      },
    });

    this.client.activate();
  }

  disconnect() {
    this.client?.deactivate();
    this.client = null;
    this.setStatus('disconnected');
  }

  onCellUpdate(listener: CellListener): () => void {
    this.cellListeners.add(listener);
    return () => this.cellListeners.delete(listener);
  }

  onStatusChange(listener: StatusListener): () => void {
    this.statusListeners.add(listener);
    listener(this.status);
    return () => this.statusListeners.delete(listener);
  }

  getStatus(): ConnectionStatus {
    return this.status;
  }

  private setStatus(s: ConnectionStatus) {
    if (this.status === s) return;
    this.status = s;
    this.statusListeners.forEach((l) => l(s));
  }
}

export const wsService = new WebSocketService();
