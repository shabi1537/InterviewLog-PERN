import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { UserNavbar } from '../../../components/UserNavbar/UserNavbar';
import { useGetMyFriendsQuery } from '../../../services/friendshipApi';
import { useGetConversationsQuery, useGetConversationQuery,
  useLazyGetMessagesQuery, useOpenConversationMutation } from '../../../services/chatApi';
import { getChatSocket } from '../../../services/chatSocket';

function mergeMessages(current, incoming) {
  const byId = new Map(current.map(message => [message.id, message]));
  for (const message of incoming) byId.set(message.id, { ...byId.get(message.id), ...message });
  return [...byId.values()].sort((a, b) =>
    (Date.parse(a.createdAt || a.created_at) - Date.parse(b.createdAt || b.created_at)) || a.id.localeCompare(b.id));
}

export const Inbox = () => {
  const me = useSelector(state => state.auth.user);
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: listData, isLoading: listLoading, error: listError, refetch: refetchList } = useGetConversationsQuery();
  const { data: friendsData } = useGetMyFriendsQuery();
  const [openConversation, { isLoading: opening }] = useOpenConversationMutation();
  const conversations = listData?.data || [];
  const selectedId = searchParams.get('conversation') || conversations[0]?.id;
  const { data: detailData, error: detailError, refetch: refetchDetail } = useGetConversationQuery(selectedId, { skip: !selectedId });
  const [loadMessages] = useLazyGetMessagesQuery();
  const [messages, setMessages] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [connected, setConnected] = useState(getChatSocket().connected);
  const socket = getChatSocket();

  useEffect(() => {
    if (!selectedId) return;
    let cancelled = false;
    setMessages([]);
    setPage(1);
    setLoadingHistory(true);
    loadMessages({ id: selectedId, page: 1 }, false).unwrap()
      .then(result => {
        if (cancelled) return;
        setMessages(current => mergeMessages(current, result.data.messages));
        setHasMore(result.data.pagination.hasMore);
      })
      .catch(() => { if (!cancelled) setError('Could not load messages.'); })
      .finally(() => { if (!cancelled) setLoadingHistory(false); });
    return () => { cancelled = true; };
  }, [selectedId, loadMessages]);

  useEffect(() => {
    const refresh = () => {
      setConnected(true);
      refetchList();
      if (selectedId) {
        refetchDetail();
        loadMessages({ id: selectedId, page: 1 }, false).unwrap()
          .then(result => setMessages(current => mergeMessages(current, result.data.messages)))
          .catch(() => setError('Could not synchronize messages.'));
      }
    };
    const onNew = message => {
      if (message.conversation_id === selectedId) setMessages(current => mergeMessages(current, [message]));
    };
    const onDisconnect = () => setConnected(false);
    const onStatus = event => {
      if (event.conversationId === selectedId) setMessages(current => current.map(message =>
        message.id === event.messageId && message.status !== 'SEEN' ? { ...message, status: event.status } : message));
    };
    const onSeen = event => {
      if (event.conversationId === selectedId) loadMessages({ id: selectedId, page: 1 }, false).unwrap()
        .then(result => setMessages(current => mergeMessages(current, result.data.messages))).catch(() => {});
    };
    socket.on('connect', refresh);
    socket.on('disconnect', onDisconnect);
    socket.on('message:new', onNew);
    socket.on('message:status', onStatus);
    socket.on('conversation:seen', onSeen);
    if (socket.connected) refresh();
    return () => {
      socket.off('connect', refresh);
      socket.off('disconnect', onDisconnect);
      socket.off('message:new', onNew);
      socket.off('message:status', onStatus);
      socket.off('conversation:seen', onSeen);
    };
  }, [socket, selectedId, me?.id, refetchList, refetchDetail, loadMessages]);

  const select = id => { setError(''); setSearchParams({ conversation: id }); };
  const startWith = async userId => {
    setError('');
    try {
      const result = await openConversation(userId).unwrap();
      select(result.data.id);
    } catch (failure) { setError(failure?.data?.message || 'Could not open conversation.'); }
  };
  const loadOlder = async () => {
    if (!selectedId || !hasMore || loadingHistory) return;
    setLoadingHistory(true);
    try {
      const result = await loadMessages({ id: selectedId, page: page + 1 }, false).unwrap();
      setMessages(current => mergeMessages(current, result.data.messages));
      setHasMore(result.data.pagination.hasMore);
      setPage(page + 1);
    } catch { setError('Could not load older messages.'); }
    finally { setLoadingHistory(false); }
  };
  const send = event => {
    event.preventDefault();
    const content = draft.trim();
    if (!selectedId || !content || sending || detailError) return;
    if (content.length > 2000) { setError('Messages must be 2,000 characters or less.'); return; }
    if (!socket.connected) { setError('Disconnected. Reconnect before sending.'); return; }
    const attempt = pending?.content === content ? pending : { content, id: crypto.randomUUID() };
    setPending(attempt);
    setSending(true);
    setError('');
    socket.timeout(8000).emit('message:send', {
      conversationId: selectedId, content, clientMessageId: attempt.id,
    }, (timeout, reply) => {
      setSending(false);
      if (timeout) { setError('Delivery unconfirmed. Press Retry to check without duplicating.'); return; }
      if (!reply?.ok) { setError(reply?.message || 'Could not send message.'); return; }
      setMessages(current => mergeMessages(current, [reply.message]));
      setDraft('');
      setPending(null);
      refetchList();
    });
  };
  const markRead = () => {
    const lastIncoming = [...messages].reverse().find(message => message.sender_id !== me?.id);
    if (!lastIncoming || !socket.connected) return;
    socket.timeout(8000).emit('message:seen', {
      conversationId: selectedId, upToMessageId: lastIncoming.id,
    }, (timeout, reply) => {
      if (timeout || !reply?.ok) setError('Could not mark messages as read.');
      else { refetchList(); setError(''); }
    });
  };

  return <>
    <UserNavbar />
    <main className="min-h-screen bg-gray-50 pt-24 px-4">
      <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-[18rem_1fr] gap-4">
        <aside className="bg-white rounded-xl shadow p-4">
          <h1 className="text-xl font-semibold mb-3">Inbox</h1>
          <p className={connected ? 'text-green-700 text-sm' : 'text-amber-700 text-sm'}>
            {connected ? 'Connected' : 'Connecting or offline'}
          </p>
          {listLoading && <p>Loading conversations...</p>}
          {listError && <p role="alert">Could not load conversations.</p>}
          {!listLoading && !listError && conversations.length === 0 && <p>No conversations yet. Choose a friend below.</p>}
          <div className="mt-3 space-y-2">
            {conversations.map(item => <button key={item.id} type="button" onClick={() => select(item.id)}
              className={`w-full text-left p-3 rounded-lg ${selectedId === item.id ? 'bg-blue-100' : 'hover:bg-gray-100'}`}>
              <span className="font-medium">{item.other_user?.full_name || 'Friend'}</span>
              {item.unread_count > 0 && <span className="ml-2 bg-blue-600 text-white rounded-full px-2 text-xs">{item.unread_count}</span>}
              <span className="block text-sm text-gray-500 truncate">{item.last_message_text || 'Start a conversation'}</span>
            </button>)}
          </div>
          <h2 className="font-medium mt-6 mb-2">Start with a friend</h2>
          <div className="space-y-1">
            {friendsData?.data?.map(friend => <button key={friend.id} type="button" disabled={opening}
              onClick={() => startWith(friend.id)} className="block w-full text-left p-2 rounded hover:bg-gray-100 disabled:opacity-50">
              {friend.full_name}
            </button>)}
          </div>
        </aside>
        <section className="bg-white rounded-xl shadow flex flex-col min-h-[65vh] min-w-0" aria-label="Conversation">
          {!selectedId ? <p className="m-auto text-gray-500">Select a friend to start chatting.</p> : <>
            <header className="border-b p-4 flex justify-between items-center">
              <h2 className="font-semibold">{detailData?.data?.other_user?.full_name || 'Conversation'}</h2>
              {detailData?.data?.unread_count > 0 && <button type="button" onClick={markRead} className="text-blue-700">Mark as read</button>}
            </header>
            {detailError && <p role="alert" className="p-4 text-red-600">Chat unavailable. Friendship may have changed.</p>}
            {!detailError && <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {hasMore && <button type="button" disabled={loadingHistory} onClick={loadOlder} className="text-blue-700">Load older messages</button>}
              {loadingHistory && <p>Loading messages...</p>}
              {!loadingHistory && messages.length === 0 && <p className="text-gray-500">No messages yet.</p>}
              {messages.map(message => <div key={message.id} className={`max-w-[80%] rounded-xl p-3 ${message.sender_id === me?.id ? 'ml-auto bg-blue-100' : 'bg-gray-100'}`}>
                <p className="whitespace-pre-wrap break-words">{message.content}</p>
                <span className="text-xs text-gray-500">{new Date(message.createdAt || message.created_at).toLocaleString()} · {message.sender_id === me?.id ? message.status : ''}</span>
              </div>)}
            </div>}
            {error && <p role="alert" className="px-4 text-red-600">{error}</p>}
            <form onSubmit={send} className="border-t p-4 flex gap-2">
              <input aria-label="Message" value={draft} onChange={event => { setDraft(event.target.value); setPending(null); }}
                disabled={!!detailError} maxLength={2000} placeholder="Write a message" className="flex-1 min-w-0 border rounded-lg px-3 py-2" />
              <button disabled={sending || !draft.trim() || !connected || !!detailError} type="submit" className="bg-blue-600 text-white px-4 rounded-lg disabled:opacity-50">
                {sending ? 'Sending...' : pending ? 'Retry' : 'Send'}
              </button>
            </form>
          </>}
        </section>
      </div>
    </main>
  </>;
};
