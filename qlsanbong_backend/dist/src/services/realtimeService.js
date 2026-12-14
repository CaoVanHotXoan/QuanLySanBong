"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.setSocketIO = setSocketIO;
exports.emitCmsUpdate = emitCmsUpdate;
let ioInstance = null;
function setSocketIO(io) {
    ioInstance = io;
}
function emitCmsUpdate(entity, meta) {
    if (!ioInstance)
        return;
    ioInstance.emit('cms_updated', {
        entity,
        timestamp: Date.now(),
        ...(meta || {}),
    });
}
