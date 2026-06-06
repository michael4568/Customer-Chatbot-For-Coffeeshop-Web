import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client/dist/sockjs';

const API_BASE = '/api';

let stompClient = null;
let sessionId = null;
let onMessageCallback = null;
let reconnectAttempts = 0;
const MAX_RECONNECT_ATTEMPTS = 5;

/**
 * Generate a unique session ID for WebSocket tracking.
 */
function getSessionId() {
  if (!sessionId) {
    sessionId = 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }
  return sessionId;
}

/**
 * Connect to WebSocket for receiving chat responses.
 */
export function connectWebSocket(onMessage) {
  onMessageCallback = onMessage;
  const sid = getSessionId();

  stompClient = new Client({
    webSocketFactory: () => new SockJS('/ws'),
    reconnectDelay: 5000,
    heartbeatIncoming: 10000,
    heartbeatOutgoing: 10000,
    debug: (str) => {
      if (process.env.NODE_ENV === 'development') {
        console.log('[STOMP]', str);
      }
    },
    onConnect: () => {
      console.log('[Chat] WebSocket connected');
      reconnectAttempts = 0;

      // Subscribe to session-specific topic
      stompClient.subscribe(`/topic/chat/${sid}`, (message) => {
        try {
          const response = JSON.parse(message.body);
          if (onMessageCallback) {
            onMessageCallback(response);
          }
        } catch (e) {
          console.error('[Chat] Failed to parse WebSocket message:', e);
        }
      });
    },
    onDisconnect: () => {
      console.log('[Chat] WebSocket disconnected');
    },
    onStompError: (frame) => {
      console.error('[Chat] STOMP error:', frame.headers['message']);
      reconnectAttempts++;
      if (reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
        console.error('[Chat] Max reconnection attempts reached');
      }
    },
  });

  stompClient.activate();
}

/**
 * Disconnect WebSocket.
 */
export function disconnectWebSocket() {
  if (stompClient) {
    stompClient.deactivate();
    stompClient = null;
  }
  sessionId = null;
  reconnectAttempts = 0;
}

/**
 * Send a chat message via HTTP POST (response comes via WebSocket).
 */
export async function sendChatMessage(messages) {
  const sid = getSessionId();

  const response = await fetch(`${API_BASE}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: messages,
      sessionId: sid,
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || 'Failed to send chat message');
  }

  return response.json();
}

export { getSessionId };
