import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { baseApi } from '../services/baseApi';
import { authApi } from '../services/authApi';
import { disconnectChatSocket, getChatSocket } from '../services/chatSocket';

export function ChatConnectionManager() {
  const userId = useSelector(state => state.auth.user?.id);
  const dispatch = useDispatch();
  useEffect(() => {
    if (!userId) { disconnectChatSocket(); return; }
    const socket = getChatSocket();
    let cancelled = false;
    let refreshing = false;
    let refreshAttempted = false;
    const invalidate = () => dispatch(baseApi.util.invalidateTags(['ChatConversations', 'ChatMessages']));
    const onNewMessage = message => {
      invalidate();
      if (message.sender_id !== userId) socket.emit('message:delivered', { messageId: message.id });
    };
    const refreshAndReconnect = async () => {
      if (refreshing || cancelled || refreshAttempted) return;
      refreshing = true;
      refreshAttempted = true;
      try {
        await dispatch(authApi.endpoints.getMe.initiate(undefined,
          { forceRefetch: true, subscribe: false })).unwrap();
        if (!cancelled) socket.connect();
      } catch {
        // The Inbox reports a disconnected state; there is no socket token fallback.
      } finally { refreshing = false; }
    };
    const onConnect = () => { refreshAttempted = false; };
    const onConnectError = error => {
      if (error.message === 'UNAUTHORIZED') refreshAndReconnect();
    };
    socket.on('message:new', onNewMessage);
    socket.on('message:status', invalidate);
    socket.on('conversation:seen', invalidate);
    socket.on('relationship:changed', invalidate);
    socket.on('session:expired', refreshAndReconnect);
    socket.on('connect_error', onConnectError);
    socket.on('connect', onConnect);
    socket.connect();
    return () => {
      cancelled = true;
      socket.off('message:new', onNewMessage);
      socket.off('message:status', invalidate);
      socket.off('conversation:seen', invalidate);
      socket.off('relationship:changed', invalidate);
      socket.off('session:expired', refreshAndReconnect);
      socket.off('connect_error', onConnectError);
      socket.off('connect', onConnect);
      disconnectChatSocket();
    };
  }, [userId, dispatch]);
  return null;
}
