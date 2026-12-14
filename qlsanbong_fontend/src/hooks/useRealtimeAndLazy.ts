import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
const SOCKET_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL || API_URL.replace(/\/api\/?$/, '');

let sharedCmsSocket: Socket | null = null;

function getSharedCmsSocket(): Socket {
  if (!sharedCmsSocket) {
    sharedCmsSocket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
    });
  }
  return sharedCmsSocket;
}

/**
 * Lazy-load theo vùng nhìn (lướt tới khối nào mới tải dữ liệu khối đó).
 */
export function useInViewport<T extends HTMLElement = HTMLElement>(rootMargin = '180px') {
  const ref = useRef<T | null>(null);
  const [hasEntered, setHasEntered] = useState<boolean>(false);

  useEffect(() => {
    if (hasEntered) return;
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) {
      setHasEntered(true);
      return;
    }

    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setHasEntered(true);
          observer.disconnect();
        }
      },
      { rootMargin }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [hasEntered, rootMargin]);

  return { ref, hasEntered };
}

/**
 * Lắng nghe sự kiện cập nhật Real-time từ Dashboard Admin qua Socket.IO.
 */
export function useRealtimeCms(
  entities: string[],
  onUpdate: () => void,
  enabled = true
) {
  const callbackRef = useRef(onUpdate);
  callbackRef.current = onUpdate;
  const entitiesKey = entities.join(',');

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;
    const socket = getSharedCmsSocket();
    const targetList = entitiesKey.split(',').filter(Boolean);

    const handleCmsUpdated = (payload: { entity?: string } | undefined) => {
      const entity = payload?.entity || 'all';
      if (entity === 'all' || targetList.includes(entity)) {
        callbackRef.current();
      }
    };

    const handleDataUpdated = () => {
      if (targetList.includes('facility') || targetList.includes('court')) {
        callbackRef.current();
      }
    };

    socket.on('cms_updated', handleCmsUpdated);
    socket.on('data_updated', handleDataUpdated);

    return () => {
      socket.off('cms_updated', handleCmsUpdated);
      socket.off('data_updated', handleDataUpdated);
    };
  }, [entitiesKey, enabled]);
}
