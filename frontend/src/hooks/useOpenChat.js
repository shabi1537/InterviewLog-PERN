import { useNavigate } from 'react-router-dom';
import { useOpenConversationMutation } from '../services/chatApi';

export function useOpenChat() {
  const navigate = useNavigate();
  const [openConversation, { isLoading }] = useOpenConversationMutation();
  const openChat = async userId => {
    const response = await openConversation(userId).unwrap();
    navigate(`/inbox?conversation=${encodeURIComponent(response.data.id)}`);
  };
  return { openChat, openingChat: isLoading };
}
