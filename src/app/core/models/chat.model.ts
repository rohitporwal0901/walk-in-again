export type ChatMessageType = 'text' | 'image' | 'file';
export type MessageStatus = 'sent' | 'delivered' | 'seen';

export interface ChatParticipantInfo {
  uid: string;
  name: string;
  role: 'patient' | 'worker' | 'admin';
  subtitle?: string;
  avatarUrl?: string;
}

export interface ChatThread {
  id: string;
  participants: string[];
  participantInfo: Record<string, ChatParticipantInfo>;
  lastMessage: string;
  lastMessageType: ChatMessageType;
  lastMessageAt: string;
  lastMessageSenderId: string;
  lastMessageStatus?: MessageStatus;
  unreadCount: Record<string, number>;
  blockedBy: string[];
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  chatId: string;
  senderId: string;
  text: string;
  type: ChatMessageType;
  fileUrl?: string;
  fileName?: string;
  fileSize?: number;
  fileMimeType?: string;
  status: MessageStatus;
  createdAt: string;
  seenAt?: string;
}
