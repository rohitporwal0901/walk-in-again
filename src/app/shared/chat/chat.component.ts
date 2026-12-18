import {
  Component,
  OnInit,
  OnDestroy,
  inject,
  signal,
  computed,
  ViewChild,
  ElementRef
} from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { ChatService } from '../../core/services/chat.service';
import { AvatarService } from '../../core/services/avatar.service';
import { ChatMessage, ChatThread } from '../../core/models/chat.model';
import { User } from '../../core/models/user.model';

interface EmojiCategory {
  label: string;
  emojis: string[];
}

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './chat.component.html',
  styleUrl: './chat.component.scss'
})
export class ChatComponent implements OnInit, OnDestroy {
  private authService = inject(AuthService);
  private chatService = inject(ChatService);
  private location = inject(Location);
  private router = inject(Router);
  public avatarService = inject(AvatarService);

  @ViewChild('messagesEnd') private messagesEnd?: ElementRef<HTMLDivElement>;
  @ViewChild('fileInput') private fileInput?: ElementRef<HTMLInputElement>;

  currentUser = this.authService.currentUser;

  chats = signal<ChatThread[]>([]);
  activeChat = signal<ChatThread | null>(null);
  messages = signal<ChatMessage[]>([]);
  contacts = signal<User[]>([]);

  searchQuery = signal<string>('');
  messageText = signal<string>('');
  showEmojiPicker = signal<boolean>(false);
  activeEmojiTab = signal<number>(0);
  showMenu = signal<boolean>(false);
  showNewChatModal = signal<boolean>(false);
  loadingContacts = signal<boolean>(false);
  isSending = signal<boolean>(false);
  uploadProgress = signal<number | null>(null);
  errorBanner = signal<string | null>(null);
  lightboxUrl = signal<string | null>(null);

  private chatsSub?: Subscription;
  private msgsSub?: Subscription;

  readonly emojiCategories: EmojiCategory[] = [
    {
      label: 'Smileys',
      emojis: ['😊', '😂', '🥹', '😍', '🙏', '👍', '👏', '🤝', '💪', '✨', '🎉', '❤️', '😅', '😇', '🤗', '😌', '👌', '🙌']
    },
    {
      label: 'Health',
      emojis: ['🩺', '💊', '🩹', '🏥', '🦴', '🦵', '🦾', '🧘', '🏃', '💧', '⏱️', '📋', '✅', '📅', '🔔', '💯', '🌟', '⚡']
    },
    {
      label: 'Gestures',
      emojis: ['👋', '✌️', '🤞', '🫶', '🫡', '🙏', '👆', '👇', '👉', '👈', '💪', '👏', '🫂', '❤️‍🩹', '💙', '🩵', '🧡', '💚']
    }
  ];

  filteredChats = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const list = this.chats();
    if (!q) return list;
    return list.filter(c => {
      const other = this.getOtherInfo(c);
      return (
        (other?.name || '').toLowerCase().includes(q) ||
        (other?.subtitle || '').toLowerCase().includes(q) ||
        (c.lastMessage || '').toLowerCase().includes(q)
      );
    });
  });

  isBlockedByMe = computed(() => {
    const chat = this.activeChat();
    const uid = this.currentUser()?.uid;
    if (!chat || !uid) return false;
    return (chat.blockedBy || []).includes(uid);
  });

  isBlockedByOther = computed(() => {
    const chat = this.activeChat();
    const uid = this.currentUser()?.uid;
    if (!chat || !uid) return false;
    return (chat.blockedBy || []).some(id => id !== uid);
  });

  isAnyBlocked = computed(() => this.isBlockedByMe() || this.isBlockedByOther());

  ngOnInit() {
    const user = this.currentUser();
    if (!user) return;

    this.chatsSub = this.chatService.watchMyChats(user.uid).subscribe({
      next: list => {
        this.chats.set(list);
        const currentActive = this.activeChat();
        if (currentActive) {
          const updated = list.find(c => c.id === currentActive.id);
          if (updated) {
            this.activeChat.set(updated);
          }
        }
      }
    });
  }

  ngOnDestroy() {
    this.chatsSub?.unsubscribe();
    this.msgsSub?.unsubscribe();
  }

  getOtherUid(chat: ChatThread): string {
    const myUid = this.currentUser()?.uid || '';
    return chat.participants.find(p => p !== myUid) || myUid;
  }

  getOtherInfo(chat: ChatThread) {
    const otherUid = this.getOtherUid(chat);
    return chat.participantInfo?.[otherUid] || {
      uid: otherUid,
      name: 'User',
      role: 'patient' as const,
      subtitle: ''
    };
  }

  getUnreadCount(chat: ChatThread): number {
    const myUid = this.currentUser()?.uid || '';
    return chat.unreadCount?.[myUid] || 0;
  }

  getAvatarUrl(name: string, role: string, avatarUrl?: string): string {
    if (avatarUrl) return avatarUrl;
    return role === 'worker'
      ? this.avatarService.getWorkerAvatar(name)
      : this.avatarService.getPatientAvatar(name);
  }

  selectChat(chat: ChatThread) {
    this.activeChat.set(chat);
    this.showEmojiPicker.set(false);
    this.showMenu.set(false);
    this.errorBanner.set(null);

    this.msgsSub?.unsubscribe();
    this.msgsSub = this.chatService.watchMessages(chat.id).subscribe({
      next: msgs => {
        this.messages.set(msgs);
        const myUid = this.currentUser()?.uid;
        if (myUid) {
          this.chatService.markMessagesAsSeen(chat.id, myUid, msgs, this.activeChat());
        }
        setTimeout(() => this.scrollToBottom(), 60);
      }
    });
  }

  closeActiveChat() {
    this.activeChat.set(null);
    this.msgsSub?.unsubscribe();
    this.messages.set([]);
    this.showEmojiPicker.set(false);
    this.showMenu.set(false);
  }

  goBackToDashboard() {
    if (window.history.length > 1) {
      this.location.back();
    } else {
      const role = this.currentUser()?.role;
      this.router.navigate([role === 'worker' ? '/worker/dashboard' : '/patient/home']);
    }
  }

  async openNewChat() {
    const user = this.currentUser();
    if (!user) return;
    this.showNewChatModal.set(true);
    this.loadingContacts.set(true);
    try {
      const list = await this.chatService.getAvailableContacts(user);
      this.contacts.set(list);
    } catch {
      this.errorBanner.set('Could not load contacts.');
    } finally {
      this.loadingContacts.set(false);
    }
  }

  closeNewChat() {
    this.showNewChatModal.set(false);
  }

  async startChatWithContact(contact: User) {
    const me = this.currentUser();
    if (!me) return;
    this.showNewChatModal.set(false);
    try {
      const thread = await this.chatService.getOrCreateChat(me, contact);
      this.selectChat(thread);
    } catch {
      this.errorBanner.set('Failed to open conversation.');
    }
  }

  async sendMessage() {
    const chat = this.activeChat();
    const me = this.currentUser();
    const text = this.messageText().trim();
    if (!chat || !me || !text || this.isAnyBlocked() || this.isSending()) return;

    const receiverId = this.getOtherUid(chat);
    this.messageText.set('');
    this.showEmojiPicker.set(false);
    this.isSending.set(true);

    try {
      await this.chatService.sendTextMessage(chat.id, me.uid, receiverId, text);
      setTimeout(() => this.scrollToBottom(), 50);
    } catch {
      this.errorBanner.set('Message failed to send.');
      this.messageText.set(text);
    } finally {
      this.isSending.set(false);
    }
  }

  onKeyDown(event: KeyboardEvent) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendMessage();
    }
  }

  toggleEmojiPicker() {
    this.showEmojiPicker.update(v => !v);
    this.showMenu.set(false);
  }

  appendEmoji(emoji: string) {
    this.messageText.update(t => t + emoji);
  }

  triggerFilePicker() {
    if (this.isAnyBlocked()) return;
    this.showEmojiPicker.set(false);
    this.fileInput?.nativeElement.click();
  }

  async onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      this.errorBanner.set('File size must be under 10 MB.');
      return;
    }

    const chat = this.activeChat();
    const me = this.currentUser();
    if (!chat || !me || this.isAnyBlocked()) return;

    const receiverId = this.getOtherUid(chat);
    const caption = this.messageText().trim();
    this.messageText.set('');
    this.uploadProgress.set(0);
    this.errorBanner.set(null);

    try {
      await this.chatService.sendFileMessage(
        chat.id,
        me.uid,
        receiverId,
        file,
        caption,
        pct => this.uploadProgress.set(pct)
      );
      setTimeout(() => this.scrollToBottom(), 80);
    } catch {
      this.errorBanner.set('File upload failed. Check connection or storage rules.');
    } finally {
      this.uploadProgress.set(null);
    }
  }

  toggleMenu() {
    this.showMenu.update(v => !v);
    this.showEmojiPicker.set(false);
  }

  async toggleBlock() {
    const chat = this.activeChat();
    const uid = this.currentUser()?.uid;
    if (!chat || !uid) return;
    this.showMenu.set(false);
    try {
      if (this.isBlockedByMe()) {
        await this.chatService.unblockUser(chat.id, uid);
      } else {
        await this.chatService.blockUser(chat.id, uid);
      }
    } catch {
      this.errorBanner.set('Could not update block status.');
    }
  }

  openLightbox(url?: string) {
    if (url) this.lightboxUrl.set(url);
  }

  closeLightbox() {
    this.lightboxUrl.set(null);
  }

  shouldShowDateDivider(index: number): boolean {
    const list = this.messages();
    if (index === 0) return true;
    const prev = list[index - 1].createdAt?.slice(0, 10);
    const curr = list[index].createdAt?.slice(0, 10);
    return prev !== curr;
  }

  formatDateLabel(iso: string): string {
    if (!iso) return '';
    const d = new Date(iso);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    const key = d.toDateString();
    if (key === today.toDateString()) return 'Today';
    if (key === yesterday.toDateString()) return 'Yesterday';
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  formatTime(iso: string): string {
    if (!iso) return '';
    return new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  }

  formatFileSize(bytes?: number): string {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  private scrollToBottom() {
    this.messagesEnd?.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }
}
