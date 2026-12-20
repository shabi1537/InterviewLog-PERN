import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Inbox } from './Inbox';

const trigger = vi.fn(() => ({ unwrap: () => Promise.resolve({ data: {
  messages: [{ id: 'message-1', conversation_id: 'conversation-1', sender_id: 'friend-1',
    content: 'Hello', status: 'SENT', createdAt: '2026-01-01T00:00:00.000Z' }],
  pagination: { hasMore: false },
} }) }));
const emit = vi.fn((name, payload, callback) => {
  if (name === 'message:send') callback(null, { ok: true, created: true, message: {
    id: 'message-2', conversation_id: payload.conversationId, sender_id: 'me',
    content: payload.content, status: 'SENT', createdAt: '2026-01-01T00:00:01.000Z',
  } });
});
const socket = { connected: true, on: vi.fn(), off: vi.fn(), timeout: () => ({ emit }) };

vi.mock('react-redux', () => ({ useSelector: selector => selector({ auth: { user: { id: 'me' } } }) }));
vi.mock('react-router-dom', () => ({ useSearchParams: () => [new URLSearchParams('conversation=conversation-1'), vi.fn()] }));
vi.mock('../../../components/UserNavbar/UserNavbar', () => ({ UserNavbar: () => null }));
vi.mock('../../../services/chatSocket', () => ({ getChatSocket: () => socket }));
vi.mock('../../../services/friendshipApi', () => ({ useGetMyFriendsQuery: () => ({ data: { data: [{ id: 'friend-1', full_name: 'Friend' }] } }) }));
vi.mock('../../../services/chatApi', () => ({
  useGetConversationsQuery: () => ({ data: { data: [{ id: 'conversation-1', other_user: { full_name: 'Friend' }, unread_count: 1 }] }, refetch: vi.fn() }),
  useGetConversationQuery: () => ({ data: { data: { other_user: { full_name: 'Friend' }, unread_count: 1 } }, refetch: vi.fn() }),
  useLazyGetMessagesQuery: () => [trigger],
  useOpenConversationMutation: () => [vi.fn(), { isLoading: false }],
}));

describe('Inbox', () => {
  it('shows durable history and sends with a stable client message identifier', async () => {
    Object.defineProperty(globalThis.crypto, 'randomUUID', { configurable: true, value: () => '11111111-1111-4111-8111-111111111111' });
    render(<Inbox />);
    expect(await screen.findByText('Hello')).toBeTruthy();
    fireEvent.change(screen.getByRole('textbox', { name: 'Message' }), { target: { value: 'Hi' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(emit).toHaveBeenCalledWith('message:send', expect.objectContaining({
      conversationId: 'conversation-1', content: 'Hi', clientMessageId: '11111111-1111-4111-8111-111111111111',
    }), expect.any(Function)));
    expect(await screen.findByText('Hi')).toBeTruthy();
  });
});
