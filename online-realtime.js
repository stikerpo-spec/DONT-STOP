(() => {
  'use strict';

  class DontStopRealtimeRoom {
    constructor(options) {
      this.roomId = String(options.roomId || '');
      this.userId = String(options.userId || '');
      this.username = String(options.username || 'Runner');
      this.onState = typeof options.onState === 'function' ? options.onState : () => {};
      this.onStatus = typeof options.onStatus === 'function' ? options.onStatus : () => {};
      this.socket = null;
      this.joinRef = '1';
      this.ref = 1;
      this.heartbeat = 0;
      this.stateTimer = 0;
      this.retryTimer = 0;
      this.retryDelay = 1000;
      this.closed = false;
      this.connected = false;
      this.remote = new Map();
      this.lastSentAt = 0;
      this.latest = null;
    }
    topic() { return 'realtime:race:' + this.roomId; }
    nextRef() { this.ref += 1; return String(this.ref); }
    send(event, payload, topic = this.topic(), joinRef = this.joinRef) {
      if (!this.socket || this.socket.readyState !== WebSocket.OPEN) return false;
      const message = {
        topic,
        event,
        payload: payload || {},
        ref: this.nextRef(),
        join_ref: joinRef,
      };
      this.socket.send(JSON.stringify(message));
      return true;
    }
    async connect() {
      if (this.closed || !this.roomId || !window.DontStopGlobal) return;
      const token = await window.DontStopGlobal.getAccessToken();
      if (!token) { this.onStatus('LOGIN_REQUIRED'); return; }
      const config = window.DontStopGlobal.getRealtimeConfig();
      const base = String(config.projectUrl || '').replace(/^https:/, 'wss:');
      const url = base + '/realtime/v1/websocket?apikey=' + encodeURIComponent(config.publishableKey) + '&vsn=1.0.0';
      this.onStatus('CONNECTING');
      try {
        this.socket = new WebSocket(url);
      } catch {
        this.scheduleReconnect();
        return;
      }
      this.socket.onopen = () => {
        if (this.closed) return;
        this.joinRef = this.nextRef();
        this.send('phx_join', {
          access_token: token,
          config: {
            private: true,
            broadcast: { ack: false, self: false },
            presence: { enabled: false }
          }
        });
        this.startHeartbeat();
      };
      this.socket.onmessage = event => this.handleMessage(event.data);
      this.socket.onerror = () => this.onStatus('CONNECTION_WARNING');
      this.socket.onclose = () => {
        this.connected = false;
        this.stopHeartbeat();
        if (!this.closed) this.scheduleReconnect();
      };
    }
    handleMessage(raw) {
      let message;
      try { message = JSON.parse(raw); } catch { return; }
      if (!message || typeof message !== 'object') return;
      if (message.event === 'phx_reply') {
        const status = message.payload?.status;
        if (status === 'ok' && !this.connected) {
          this.connected = true;
          this.retryDelay = 1000;
          this.onStatus('CONNECTED');
        } else if (status === 'error') {
          this.onStatus('CHANNEL_DENIED');
          this.disconnectSocket();
        }
        return;
      }
      if (message.event === 'phx_error' || message.event === 'phx_close') {
        this.onStatus('CONNECTION_WARNING');
        return;
      }
      if (message.event !== 'broadcast') return;
      const eventName = message.payload?.event;
      const payload = message.payload?.payload || {};
      if (eventName === 'player_state') {
        if (!payload.user_id || payload.user_id === this.userId) return;
        this.remote.set(payload.user_id, {
          user_id: payload.user_id,
          username: String(payload.username || 'Runner').slice(0, 20),
          lane: Math.max(0, Math.min(2, Number(payload.lane) || 0)),
          jump: Math.max(0, Math.min(2, Number(payload.jump) || 0)),
          score: Math.max(0, Number(payload.score) || 0),
          elapsed: Math.max(0, Number(payload.elapsed) || 0),
          color: Array.isArray(payload.color) ? payload.color.slice(0,3) : [0.48,0.36,1],
          receivedAt: Date.now()
        });
        this.onState(this.players());
      } else if (eventName === 'player_left') {
        this.remote.delete(payload.user_id);
        this.onState(this.players());
      } else if (eventName === 'race_signal') {
        this.onState(this.players(), payload);
      }
    }
    players() {
      const now = Date.now();
      for (const [id, player] of this.remote) if (now - player.receivedAt > 4500) this.remote.delete(id);
      return [...this.remote.values()];
    }
    startHeartbeat() {
      this.stopHeartbeat();
      this.heartbeat = window.setInterval(() => {
        if (!this.socket || this.socket.readyState !== WebSocket.OPEN) return;
        this.send('heartbeat', {}, 'phoenix', null);
      }, 24000);
    }
    stopHeartbeat() {
      if (this.heartbeat) window.clearInterval(this.heartbeat);
      this.heartbeat = 0;
    }
    sendState(state) {
      this.latest = state;
      const now = Date.now();
      if (!this.connected || now - this.lastSentAt < 90) return;
      this.lastSentAt = now;
      this.send('broadcast', {
        type: 'broadcast',
        event: 'player_state',
        payload: {
          user_id: this.userId,
          username: this.username,
          lane: state.lane,
          jump: state.jump,
          score: Math.floor(state.score),
          elapsed: Math.floor(state.elapsed),
          color: state.color
        }
      });
    }
    async refreshToken() {
      if (!this.connected) return;
      const token = await window.DontStopGlobal.getAccessToken();
      if (token) this.send('access_token', { access_token: token });
    }
    scheduleReconnect() {
      if (this.closed || this.retryTimer) return;
      this.onStatus('RECONNECTING');
      const delay = this.retryDelay;
      this.retryDelay = Math.min(10000, Math.round(this.retryDelay * 1.8));
      this.retryTimer = window.setTimeout(() => {
        this.retryTimer = 0;
        this.disconnectSocket();
        this.connect();
      }, delay);
    }
    disconnectSocket() {
      this.connected = false;
      this.stopHeartbeat();
      if (this.socket) {
        this.socket.onopen = null;
        this.socket.onmessage = null;
        this.socket.onerror = null;
        this.socket.onclose = null;
        try { this.socket.close(); } catch {}
        this.socket = null;
      }
    }
    close() {
      this.closed = true;
      if (this.retryTimer) window.clearTimeout(this.retryTimer);
      this.retryTimer = 0;
      if (this.connected) this.send('phx_leave', {});
      this.disconnectSocket();
      this.remote.clear();
      this.onStatus('DISCONNECTED');
    }
  }

  window.DontStopRealtimeRoom = DontStopRealtimeRoom;
})();