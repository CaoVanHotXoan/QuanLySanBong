import type { Server } from 'socket.io';

let ioInstance: Server | null = null;

export function setSocketIO(io: Server) {
    ioInstance = io;
}

export function emitCmsUpdate(
    entity: 'faq' | 'banner' | 'news' | 'about' | 'package' | 'voucher' | 'facility' | 'court' | 'config' | 'all',
    meta?: Record<string, any>
) {
    if (!ioInstance) return;
    ioInstance.emit('cms_updated', {
        entity,
        timestamp: Date.now(),
        ...(meta || {}),
    });
}
