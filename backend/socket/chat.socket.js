const { Server } = require('socket.io');
const { verifyAccessToken } = require('../utils/jwt.util');
const { User } = require('../models');
const chat = require('../services/chat.service');

let io;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const room = (userId) => `user:${userId}`;
const payloadOf = (message) => message.toJSON ? message.toJSON() : message;

function cookieValue(header, name) {
    const part = (header || '').split(';').map(value => value.trim()).find(value => value.startsWith(`${name}=`));
    if (!part) return null;
    try { return decodeURIComponent(part.slice(name.length + 1)); }
    catch { return null; }
}

async function activeSocketUser(socket) {
    if (!socket.data.userId || Date.now() >= socket.data.expiresAt) {
        socket.emit('session:expired');
        socket.disconnect(true);
        throw new Error('SESSION_EXPIRED');
    }
    const user = await User.findByPk(socket.data.userId);
    if (!user?.is_active) {
        socket.disconnect(true);
        throw new Error('SESSION_INVALID');
    }
    return user.id;
}

function respond(ack, response) {
    if (typeof ack === 'function') ack(response);
}

function safeError(error) {
    return { ok: false, code: error.message === 'SESSION_EXPIRED' ? 'SESSION_EXPIRED' :
        error.statusCode === 403 || error.statusCode === 404 ? 'CHAT_FORBIDDEN' :
        error.statusCode === 400 || error.statusCode === 409 ? 'INVALID_REQUEST' : 'CHAT_FAILED',
        message: error.statusCode >= 400 && error.statusCode < 500 ? error.message : 'Chat action failed' };
}

async function emitToAuthorized(conversationId, event, payload) {
    if (!io) return;
    const { conversation } = await chat.authorizedConversation(payload.sender_id || payload.actorId, conversationId);
    for (const userId of [conversation.user_one_id, conversation.user_two_id]) {
        for (const socketId of io.sockets.adapter.rooms.get(room(userId)) || []) {
            const client = io.sockets.sockets.get(socketId);
            if (!client) continue;
            try {
                await activeSocketUser(client);
                await chat.authorizedConversation(userId, conversationId);
                client.emit(event, payload);
            } catch {
                // A stale or blocked socket receives no private event.
            }
        }
    }
}

async function publishMessage(senderId, conversationId, message) {
    try { await emitToAuthorized(conversationId, 'message:new', payloadOf(message)); }
    catch { /* Persistence succeeded; clients recover from PostgreSQL history. */ }
}

async function publishRelationshipChange(userId, targetUserId) {
    if (!io) return;
    try {
        for (const participantId of [userId, targetUserId]) {
            for (const socketId of io.sockets.adapter.rooms.get(room(participantId)) || []) {
                const client = io.sockets.sockets.get(socketId);
                if (!client) continue;
                try {
                    await activeSocketUser(client);
                    client.emit('relationship:changed');
                } catch { /* Inactive or expired sockets receive no update. */ }
            }
        }
    } catch { /* Relationship write already committed; clients refresh on next request. */ }
}

function attachChatSocket(httpServer, allowedOrigins) {
    if (io) throw new Error('Chat socket server already attached');
    io = new Server(httpServer, {
        cors: { origin: allowedOrigins, credentials: true },
        allowRequest: (request, callback) => callback(null,
            !request.headers.origin || allowedOrigins.includes(request.headers.origin)),
    });
    io.use(async (socket, next) => {
        try {
            const token = cookieValue(socket.request.headers.cookie, 'access_token');
            if (!token) throw new Error('UNAUTHORIZED');
            const decoded = verifyAccessToken(token);
            if (!decoded?.id || !decoded.exp) throw new Error('UNAUTHORIZED');
            const user = await User.findByPk(decoded.id);
            if (!user?.is_active) throw new Error('UNAUTHORIZED');
            socket.data.userId = user.id;
            socket.data.expiresAt = decoded.exp * 1000;
            next();
        } catch { next(new Error('UNAUTHORIZED')); }
    });
    io.on('connection', (socket) => {
        socket.join(room(socket.data.userId));
        const expiryTimer = setTimeout(() => {
            socket.emit('session:expired');
            socket.disconnect(true);
        }, Math.max(0, socket.data.expiresAt - Date.now()));
        expiryTimer.unref?.();
        socket.on('disconnect', () => clearTimeout(expiryTimer));
        socket.on('message:send', async (payload, ack) => {
            try {
                const senderId = await activeSocketUser(socket);
                if (!uuid.test(payload?.conversationId) || !uuid.test(payload?.clientMessageId)) {
                    throw Object.assign(new Error('Invalid conversation or retry ID'), { statusCode: 400 });
                }
                const result = await chat.sendMessageWithResultService(senderId,
                    payload.conversationId, payload.content, payload.clientMessageId);
                if (result.created) await publishMessage(senderId, payload.conversationId, result.message);
                respond(ack, { ok: true, message: payloadOf(result.message), created: result.created });
            } catch (error) { respond(ack, safeError(error)); }
        });
        socket.on('message:delivered', async (payload, ack) => {
            try {
                const userId = await activeSocketUser(socket);
                if (!uuid.test(payload?.messageId)) throw Object.assign(new Error('Invalid message ID'), { statusCode: 400 });
                const changed = await chat.markDeliveredService(userId, payload.messageId);
                if (changed) {
                    const message = await chat.getMessageForAcknowledgmentService(userId, payload.messageId);
                    await emitToAuthorized(message.conversation_id, 'message:status', {
                        conversationId: message.conversation_id, messageId: message.id,
                        status: 'DELIVERED', actorId: userId,
                    });
                }
                respond(ack, { ok: true, changed });
            } catch (error) { respond(ack, safeError(error)); }
        });
        socket.on('message:seen', async (payload, ack) => {
            try {
                const userId = await activeSocketUser(socket);
                if (!uuid.test(payload?.conversationId) || !uuid.test(payload?.upToMessageId)) {
                    throw Object.assign(new Error('Invalid conversation or observed message ID'), { statusCode: 400 });
                }
                await chat.markSeenService(userId, payload.conversationId, payload.upToMessageId);
                await emitToAuthorized(payload.conversationId, 'conversation:seen', {
                    conversationId: payload.conversationId, upToMessageId: payload.upToMessageId,
                    actorId: userId,
                });
                respond(ack, { ok: true });
            } catch (error) { respond(ack, safeError(error)); }
        });
    });
    return io;
}

module.exports = { attachChatSocket, publishMessage, publishRelationshipChange };
