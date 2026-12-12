import { useEffect, useRef, useState } from 'react';
import { WS_BASE_URL } from '../config';
import { getToken } from '../api/client';

/**
 * Opens a live WebSocket connection to the backend's per-shop order
 * feed and calls `onNewOrder(orderId)` whenever a push arrives.
 * Auto-reconnects on disconnect (covers the phone briefly losing
 * signal, or the backend restarting) with a fixed retry delay — good
 * enough for a shop-counter app; a real exponential backoff isn't
 * worth the complexity here.
 *
 * Returns `true` while connected, so the UI can show a small live
 * indicator.
 */
export function useShopOrderSocket(shopId, onNewOrder) {
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef(null);
  const retryTimeoutRef = useRef(null);
  const onNewOrderRef = useRef(onNewOrder);
  onNewOrderRef.current = onNewOrder;

  useEffect(() => {
    if (!shopId) return;
    let cancelled = false;

    function connect() {
      const token = getToken();
      if (!token || cancelled) return;

      const socket = new WebSocket(`${WS_BASE_URL}/ws/shops/${shopId}/orders?token=${encodeURIComponent(token)}`);
      socketRef.current = socket;

      socket.onopen = () => setIsConnected(true);

      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          // order_cancelled: the buyer cancelled a pending order, so the
          // list needs refreshing just like for a new one.
          if (data.event === 'new_order' || data.event === 'order_cancelled') {
            onNewOrderRef.current?.(data.order_id);
          }
        } catch (err) {
          // ignore malformed messages
        }
      };

      socket.onclose = (event) => {
        setIsConnected(false);
        // 4401/4403 = the server rejected the token or shop: retrying
        // with the same token can never succeed.
        if (event.code === 4401 || event.code === 4403) return;
        if (!cancelled) {
          retryTimeoutRef.current = setTimeout(connect, 3000);
        }
      };

      socket.onerror = () => {
        socket.close();
      };
    }

    connect();

    return () => {
      cancelled = true;
      clearTimeout(retryTimeoutRef.current);
      socketRef.current?.close();
    };
  }, [shopId]);

  return isConnected;
}
