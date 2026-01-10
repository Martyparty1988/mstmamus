/**
 * MST useRealtimeChat Hook
 * 
 * Hook pro real-time chat přes Firebase.
 * Kombinuje lokální data (seed/Dexie) s Firebase real-time updates.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  realtimeChatService, // Consolidated service
  isFirebaseConfigured,
} from '../../firebase';
import { CURRENT_USER } from '../../data/seed';
import type {
  ConversationListItemVM,
  ConversationDetailVM,
  MessageVM,
  TypingIndicatorVM,
} from '../view-models/chat-vm';
import type { Conversation, Message } from '../../domain/types/chat';

// ============ HELPERS ============

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

function getAvatarColor(id: string): string {
  const colors = [
    'bg-ios-blue',
    'bg-ios-green',
    'bg-ios-orange',
    'bg-ios-purple',
    'bg-ios-red',
    'bg-ios-teal',
  ];
  const hash = id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return colors[hash % colors.length];
}

function formatTime(date: Date): string {
  if (!date) return '';
  return date.toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' });
}

function formatRelativeTime(date: Date): string {
  if (!date) return '';

  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const days = Math.floor(diff / 86400000);

  if (days === 0) return formatTime(date);
  if (days === 1) return 'včera';
  if (days < 7) return ['Ne', 'Po', 'Út', 'St', 'Čt', 'Pá', 'So'][date.getDay()];
  return date.toLocaleDateString('cs-CZ');
}

function formatDate(date: Date): string {
  if (!date) return '';

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today.getTime() - 86400000);
  const msgDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());

  if (msgDate.getTime() === today.getTime()) return 'Dnes';
  if (msgDate.getTime() === yesterday.getTime()) return 'Včera';
  return date.toLocaleDateString('cs-CZ', { day: 'numeric', month: 'long' });
}

function getStatusIcon(isMine: boolean, readBy: readonly string[], participantCount: number): MessageVM['statusIcon'] {
  if (!isMine) return 'check';
  // readBy includes sender? Usually yes.
  if (readBy.length >= participantCount) return 'check-double-blue';
  if (readBy.length > 1) return 'check-double';
  return 'check';
}

// ============ HOOKS ============

/**
 * useRealtimeConversations - seznam konverzací s real-time updates
 */
export function useRealtimeConversations() {
  const userId = CURRENT_USER.id;
  const [conversations, setConversations] = useState<ConversationListItemVM[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId || !isFirebaseConfigured()) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);

    const unsubscribe = realtimeChatService.subscribeToConversations(
      userId,
      (domainConversations) => {
        const mapped: ConversationListItemVM[] = domainConversations.map((conv) => {
          const isGroup = conv.type !== 'direct';
          // Fallback title generation
          const title = conv.name || conv.participantIds.filter(id => id !== userId).join(', ');

          // Unread count from Record
          const unreadCount = conv.unreadCount?.[userId] || 0;

          return {
            id: conv.id,
            type: conv.type,
            title,
            initials: getInitials(title),
            avatarColor: conv.type === 'project' ? 'bg-ios-blue' :
              conv.type === 'group' ? 'bg-ios-orange' :
                getAvatarColor(conv.id),
            lastMessagePreview: conv.lastMessage?.text,
            lastMessageSender: isGroup && conv.lastMessage?.senderId !== userId
              ? conv.lastMessage?.senderId.slice(0, 8)
              : undefined,
            lastMessageTime: conv.lastMessage?.sentAt
              ? formatRelativeTime(conv.lastMessage.sentAt)
              : undefined,
            unreadCount,
            isOnline: false, // Presence not implemented yet
            isMuted: conv.isMuted,
            isPinned: conv.isPinned,
          };
        });

        setConversations(mapped);
        setIsLoading(false);
        setError(null);
      },
      (err) => {
        setError(err.message);
        setIsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [userId]);

  const createDirectConversation = useCallback(async (otherUserId: string): Promise<string | null> => {
    if (!userId) return null;

    try {
      // Use createConversation with type 'direct'
      return await realtimeChatService.createConversation('direct', [userId, otherUserId]);
    } catch (err) {
      console.error('[useRealtimeConversations] Create error:', err);
      return null;
    }
  }, [userId]);

  return {
    conversations,
    isLoading,
    error,
    createDirectConversation,
  };
}

/**
 * useRealtimeMessages - zprávy v konverzaci s real-time updates
 */
export function useRealtimeMessages(conversationId: string) {
  const userId = CURRENT_USER.id;
  const [messages, setMessages] = useState<MessageVM[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);

  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Subscribe to messages
  useEffect(() => {
    if (!conversationId || !userId || !isFirebaseConfigured()) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);

    const unsubscribe = realtimeChatService.subscribeToMessages(
      conversationId,
      (domainMessages) => {
        let lastDate = '';

        const mapped: MessageVM[] = domainMessages.map((msg, index) => {
          const isMine = msg.senderId === userId;
          const msgDate = msg.sentAt.toLocaleDateString('cs-CZ');
          const showDate = msgDate !== lastDate;
          lastDate = msgDate;

          const prevMsg = domainMessages[index - 1];
          const showAvatar = !isMine && prevMsg?.senderId !== msg.senderId;

          return {
            id: msg.id,
            isMine,
            sender: {
              id: msg.senderId,
              name: msg.senderId === userId ? 'Já' : msg.senderId.slice(0, 8),
              initials: getInitials(msg.senderId),
              avatarColor: getAvatarColor(msg.senderId),
            },
            text: msg.text,
            time: formatTime(msg.sentAt),
            status: isMine ? 'delivered' : 'read', // Simplified status mapping
            // Note: msg.readBy is readonly string[] in domain
            statusIcon: getStatusIcon(isMine, msg.readBy, 2),
            isDeleted: msg.isDeleted,
            isEdited: msg.isEdited,
            showAvatar,
            showName: showAvatar,
            showDate,
            date: showDate ? formatDate(msg.sentAt) : undefined,
          };
        });

        setMessages(mapped);
        setIsLoading(false);
        setError(null);
      },
      (err) => {
        setError(err.message);
        setIsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [conversationId, userId]);

  // Subscribe to typing indicators
  useEffect(() => {
    if (!conversationId || !userId || !isFirebaseConfigured()) {
      return;
    }

    const unsubscribe = realtimeChatService.subscribeToTyping(
      conversationId,
      userId,
      setTypingUsers
    );

    return () => unsubscribe();
  }, [conversationId, userId]);

  // Send message
  const sendMessage = useCallback(async (text: string, replyToId?: string): Promise<boolean> => {
    if (!conversationId || !userId || !text.trim()) {
      return false;
    }

    try {
      await realtimeChatService.sendMessage(conversationId, userId, text, replyToId);
      return true;
    } catch (err) {
      console.error('[useRealtimeMessages] Send error:', err);
      return false;
    }
  }, [conversationId, userId]);

  // Set typing
  const setTyping = useCallback(() => {
    if (!conversationId || !userId) return;

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Set typing: true
    realtimeChatService.setTyping(conversationId, userId, true);

    // Clear after 3 seconds
    typingTimeoutRef.current = setTimeout(() => {
      realtimeChatService.setTyping(conversationId, userId, false);
    }, 3000);
  }, [conversationId, userId]);

  // Cleanup typing timeout
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  // Typing indicator VM
  const typingIndicator: TypingIndicatorVM = {
    isTyping: typingUsers.length > 0,
    text: typingUsers.length === 1
      ? `${typingUsers[0].slice(0, 8)} píše...`
      : typingUsers.length > 1
        ? `${typingUsers.length} lidí píše...`
        : '',
  };

  // Mark conversation as read
  const markAsRead = useCallback(async () => {
    if (!conversationId || !userId) return;
    await realtimeChatService.markAsRead(conversationId, userId);
  }, [conversationId, userId]);

  return {
    messages,
    isLoading,
    error,
    typingIndicator,
    sendMessage,
    setTyping,
    markAsRead,
  };
}
