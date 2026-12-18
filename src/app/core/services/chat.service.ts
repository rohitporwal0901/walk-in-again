import { Injectable, inject } from '@angular/core';
import {
  Firestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  writeBatch,
  increment,
  arrayUnion,
  arrayRemove
} from '@angular/fire/firestore';
import {
  Storage,
  ref,
  uploadBytesResumable,
  getDownloadURL
} from '@angular/fire/storage';
import { Observable } from 'rxjs';
import { ChatMessage, ChatThread } from '../models/chat.model';
import { User } from '../models/user.model';

@Injectable({ providedIn: 'root' })
export class ChatService {
  private firestore = inject(Firestore);
  private storage = inject(Storage);

  buildChatId(uidA: string, uidB: string): string {
    return [uidA, uidB].sort().join('_');
  }

  /** Real-time stream of all chat threads for the current user */
  watchMyChats(uid: string): Observable<ChatThread[]> {
    return new Observable<ChatThread[]>(observer => {
      const q = query(
        collection(this.firestore, 'chats'),
        where('participants', 'array-contains', uid)
      );
      const unsub = onSnapshot(
        q,
        snap => {
          const list = snap.docs
            .map(d => ({ id: d.id, ...d.data() } as ChatThread))
            .sort((a, b) => (b.lastMessageAt || b.updatedAt || '').localeCompare(a.lastMessageAt || a.updatedAt || ''));
          observer.next(list);
        },
        err => observer.error(err)
      );
      return () => unsub();
    });
  }

  /** Real-time stream of messages in a chat */
  watchMessages(chatId: string): Observable<ChatMessage[]> {
    return new Observable<ChatMessage[]>(observer => {
      const q = query(
        collection(this.firestore, 'chats', chatId, 'messages'),
        orderBy('createdAt', 'asc')
      );
      const unsub = onSnapshot(
        q,
        snap => {
          const msgs = snap.docs.map(d => ({ id: d.id, ...d.data() } as ChatMessage));
          observer.next(msgs);
        },
        err => observer.error(err)
      );
      return () => unsub();
    });
  }

  /** Fetch contacts based on role: patients see workers, workers see patients */
  async getAvailableContacts(currentUser: User): Promise<User[]> {
    const targetRole = currentUser.role === 'patient' ? 'worker' : 'patient';
    const q = query(
      collection(this.firestore, 'users'),
      where('role', '==', targetRole)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map(d => ({ uid: d.id, ...d.data() } as User))
      .filter(u => u.uid !== currentUser.uid && u.isActive !== false)
      .sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  }

  /** Get or create a 1-on-1 chat thread */
  async getOrCreateChat(me: User, other: User): Promise<ChatThread> {
    const chatId = this.buildChatId(me.uid, other.uid);
    const chatRef = doc(this.firestore, 'chats', chatId);
    const snap = await getDoc(chatRef);
    if (snap.exists()) {
      return { id: snap.id, ...snap.data() } as ChatThread;
    }

    const now = new Date().toISOString();
    const newThread: Omit<ChatThread, 'id'> = {
      participants: [me.uid, other.uid].sort(),
      participantInfo: {
        [me.uid]: {
          uid: me.uid,
          name: me.name || 'User',
          role: me.role,
          subtitle: me.role === 'worker' ? (me.specialization || 'Physiotherapist') : (me.condition || 'Patient'),
          avatarUrl: me.avatarUrl || ''
        },
        [other.uid]: {
          uid: other.uid,
          name: other.name || 'User',
          role: other.role,
          subtitle: other.role === 'worker' ? (other.specialization || 'Physiotherapist') : (other.condition || 'Patient'),
          avatarUrl: other.avatarUrl || ''
        }
      },
      lastMessage: '',
      lastMessageType: 'text',
      lastMessageAt: now,
      lastMessageSenderId: '',
      lastMessageStatus: 'sent',
      unreadCount: { [me.uid]: 0, [other.uid]: 0 },
      blockedBy: [],
      updatedAt: now
    };

    await setDoc(chatRef, newThread);
    return { id: chatId, ...newThread };
  }

  /** Send a text message */
  async sendTextMessage(chatId: string, senderId: string, receiverId: string, text: string): Promise<void> {
    const clean = text.trim();
    if (!clean) return;
    const now = new Date().toISOString();

    const msgData: Omit<ChatMessage, 'id'> = {
      chatId,
      senderId,
      text: clean,
      type: 'text',
      status: 'delivered',
      createdAt: now
    };

    await addDoc(collection(this.firestore, 'chats', chatId, 'messages'), msgData);

    await updateDoc(doc(this.firestore, 'chats', chatId), {
      lastMessage: clean,
      lastMessageType: 'text',
      lastMessageAt: now,
      lastMessageSenderId: senderId,
      lastMessageStatus: 'delivered',
      updatedAt: now,
      [`unreadCount.${receiverId}`]: increment(1)
    });
  }

  /** Upload a file (image/PDF/document) to Firebase Storage and send message */
  async sendFileMessage(
    chatId: string,
    senderId: string,
    receiverId: string,
    file: File,
    caption = '',
    onProgress?: (pct: number) => void
  ): Promise<void> {
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storageRef = ref(this.storage, `chat-files/${chatId}/${Date.now()}_${safeName}`);

    const fileUrl = await new Promise<string>((resolve, reject) => {
      const task = uploadBytesResumable(storageRef, file);
      task.on(
        'state_changed',
        snap => {
          if (onProgress && snap.totalBytes > 0) {
            onProgress(Math.round((snap.bytesTransferred / snap.totalBytes) * 100));
          }
        },
        err => reject(err),
        async () => {
          const url = await getDownloadURL(task.snapshot.ref);
          resolve(url);
        }
      );
    });

    const isImage = file.type.startsWith('image/');
    const type = isImage ? 'image' : 'file';
    const now = new Date().toISOString();
    const cleanCaption = caption.trim();

    const msgData: Omit<ChatMessage, 'id'> = {
      chatId,
      senderId,
      text: cleanCaption,
      type,
      fileUrl,
      fileName: file.name,
      fileSize: file.size,
      fileMimeType: file.type || 'application/octet-stream',
      status: 'delivered',
      createdAt: now
    };

    await addDoc(collection(this.firestore, 'chats', chatId, 'messages'), msgData);

    const preview = cleanCaption || (isImage ? '📷 Photo' : `📄 ${file.name}`);
    await updateDoc(doc(this.firestore, 'chats', chatId), {
      lastMessage: preview,
      lastMessageType: type,
      lastMessageAt: now,
      lastMessageSenderId: senderId,
      lastMessageStatus: 'delivered',
      updatedAt: now,
      [`unreadCount.${receiverId}`]: increment(1)
    });
  }

  /** Mark all incoming unseen messages in this chat as seen */
  async markMessagesAsSeen(chatId: string, currentUid: string, messages: ChatMessage[], thread?: ChatThread | null): Promise<void> {
    const unseen = messages.filter(m => m.senderId !== currentUid && m.status !== 'seen');
    const hasUnreadCount = (thread?.unreadCount?.[currentUid] ?? 0) > 0;
    if (unseen.length === 0 && !hasUnreadCount) return;

    const now = new Date().toISOString();
    const batch = writeBatch(this.firestore);

    for (const msg of unseen) {
      batch.update(doc(this.firestore, 'chats', chatId, 'messages', msg.id), {
        status: 'seen',
        seenAt: now
      });
    }

    const threadUpdate: Record<string, any> = {
      [`unreadCount.${currentUid}`]: 0
    };
    if (thread && thread.lastMessageSenderId && thread.lastMessageSenderId !== currentUid) {
      threadUpdate['lastMessageStatus'] = 'seen';
    }
    batch.update(doc(this.firestore, 'chats', chatId), threadUpdate);

    await batch.commit();
  }

  /** Block contact in this chat */
  async blockUser(chatId: string, currentUid: string): Promise<void> {
    await updateDoc(doc(this.firestore, 'chats', chatId), {
      blockedBy: arrayUnion(currentUid),
      updatedAt: new Date().toISOString()
    });
  }

  /** Unblock contact in this chat */
  async unblockUser(chatId: string, currentUid: string): Promise<void> {
    await updateDoc(doc(this.firestore, 'chats', chatId), {
      blockedBy: arrayRemove(currentUid),
      updatedAt: new Date().toISOString()
    });
  }
}
