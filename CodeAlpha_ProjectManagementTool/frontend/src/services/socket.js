import { WS_URL } from "./api";

const MAX_BACKOFF_MS = 15000;

class SocketService {
  constructor() {
    this.ws = null;
    this.userId = null;
    this.listeners = new Map(); // eventType -> Set(callback)
    this.statusListeners = new Set();
    this.reconnectAttempts = 0;
    this.reconnectTimer = null;
    this.manuallyClosed = false;
    this.status = "disconnected"; // disconnected | connecting | connected
  }

  connect(userId) {
    const token = localStorage.getItem("pf_access_token");
    if (!userId || !token) return;
    if (this.ws && this.userId === userId && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    this.userId = userId;
    this.manuallyClosed = false;
    this._setStatus("connecting");

    const url = `${WS_URL}/ws/${userId}?token=${encodeURIComponent(token)}`;
    this.ws = new WebSocket(url);

    this.ws.onopen = () => {
      this.reconnectAttempts = 0;
      this._setStatus("connected");
    };

    this.ws.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data);
        this._emit(parsed.type, parsed.data);
      } catch {
        // ignore malformed frames
      }
    };

    this.ws.onclose = () => {
      this._setStatus("disconnected");
      if (!this.manuallyClosed) this._scheduleReconnect();
    };

    this.ws.onerror = () => {
      this.ws?.close();
    };
  }

  _scheduleReconnect() {
    if (this.reconnectTimer) return;
    const delay = Math.min(1000 * 2 ** this.reconnectAttempts, MAX_BACKOFF_MS);
    this.reconnectAttempts += 1;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect(this.userId);
    }, delay);
  }

  disconnect() {
    this.manuallyClosed = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.ws?.close();
    this.ws = null;
    this._setStatus("disconnected");
  }

  _setStatus(status) {
    this.status = status;
    this.statusListeners.forEach((cb) => cb(status));
  }

  onStatusChange(cb) {
    this.statusListeners.add(cb);
    cb(this.status);
    return () => this.statusListeners.delete(cb);
  }

  on(eventType, callback) {
    if (!this.listeners.has(eventType)) this.listeners.set(eventType, new Set());
    this.listeners.get(eventType).add(callback);
    return () => this.listeners.get(eventType)?.delete(callback);
  }

  _emit(eventType, data) {
    this.listeners.get(eventType)?.forEach((cb) => cb(data));
    this.listeners.get("*")?.forEach((cb) => cb({ type: eventType, data }));
  }
}

export const socketService = new SocketService();
