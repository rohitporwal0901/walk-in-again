import { Component, OnInit, OnDestroy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, NavigationEnd, RouterModule, RouterLink, RouterLinkActive } from '@angular/router';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';
import { AuthService } from '../../core/services/auth.service';
import { ChatService } from '../../core/services/chat.service';

@Component({
  selector: 'app-worker-shell',
  standalone: true,
  imports: [CommonModule, RouterModule, RouterLink, RouterLinkActive],
  template: `
    <div class="ac-app-shell">
      <!-- Desktop / Tablet Left Navigation Rail -->
      <aside class="ac-sidebar" aria-label="Clinician Navigation">
        <div class="ac-brand-block">
          <div class="ac-brand-mark" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
              <path d="M22 12h-4l-3 9L9 3l-3 9H2"></path>
            </svg>
          </div>
          <div class="ac-brand-text">
            <span class="ac-brand-name">Walk In Again</span>
            <span class="ac-brand-role">Clinician Portal</span>
          </div>
        </div>

        <nav class="ac-sidebar-nav">
          <a routerLink="dashboard" routerLinkActive="active" class="ac-nav-link">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="3" width="7" height="9" rx="1"></rect>
              <rect x="14" y="3" width="7" height="5" rx="1"></rect>
              <rect x="14" y="12" width="7" height="9" rx="1"></rect>
              <rect x="3" y="16" width="7" height="5" rx="1"></rect>
            </svg>
            <span>Practice Cockpit</span>
          </a>

          <a routerLink="search" routerLinkActive="active" class="ac-nav-link">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <span>Patient Intake</span>
          </a>

          <a routerLink="history" routerLinkActive="active" class="ac-nav-link">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="10"></circle>
              <polyline points="12 6 12 12 16 14"></polyline>
            </svg>
            <span>Session Log</span>
          </a>

          <a routerLink="chat" routerLinkActive="active" class="ac-nav-link">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
            </svg>
            <span>Messages</span>
            @if (unreadTotal() > 0) {
              <span class="nav-unread-pill">{{ unreadTotal() }}</span>
            }
          </a>
        </nav>

        <div class="ac-sidebar-footer">
          <button class="ac-logout-rail-btn" (click)="openLogoutConfirm()" type="button">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
              <polyline points="16 17 21 12 16 7"></polyline>
              <line x1="21" y1="12" x2="9" y2="12"></line>
            </svg>
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <!-- Main Content Viewport -->
      <main class="ac-main-viewport" [class.is-chat-view]="isChatRoute()">
        <router-outlet></router-outlet>
      </main>

      <!-- Mobile Floating Bottom Navigation (Hidden when Chat is open) -->
      @if (!isChatRoute()) {
      <nav class="ac-bottom-nav" aria-label="Mobile Navigation">
        <a routerLink="dashboard" routerLinkActive="active" class="ac-bottom-item" id="nav-dashboard">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
            <polyline points="9 22 9 12 15 12 15 22"></polyline>
          </svg>
          <span>Home</span>
        </a>

        <a routerLink="search" routerLinkActive="active" class="ac-bottom-item" id="nav-search">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          <span>Search</span>
        </a>

        <a routerLink="history" routerLinkActive="active" class="ac-bottom-item" id="nav-history">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10"></circle>
            <polyline points="12 6 12 12 16 14"></polyline>
          </svg>
          <span>Sessions</span>
        </a>

        <button class="ac-bottom-item ac-bottom-item--danger" (click)="openLogoutConfirm()" id="nav-logout" type="button" aria-label="Logout">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
            <polyline points="16 17 21 12 16 7"></polyline>
            <line x1="21" y1="12" x2="9" y2="12"></line>
          </svg>
          <span>Logout</span>
        </button>
      </nav>
      }

      <!-- Logout Confirmation Modal -->
      @if (showLogoutConfirm()) {
        <div class="ac-modal-backdrop" (click)="closeLogoutConfirm()">
          <div class="ac-modal-panel logout-modal-card" (click)="$event.stopPropagation()">
            <div class="modal-icon-bubble">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#DC2626" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                <polyline points="16 17 21 12 16 7"></polyline>
                <line x1="21" y1="12" x2="9" y2="12"></line>
              </svg>
            </div>

            <h3 class="modal-title">Sign Out</h3>
            <p class="modal-desc">Are you sure you want to sign out of your Physiotherapist portal?</p>

            <div class="modal-actions">
              <button type="button" class="btn-cancel" (click)="closeLogoutConfirm()" id="logout-cancel-btn">
                Stay Signed In
              </button>
              <button type="button" class="btn-confirm-logout" (click)="confirmLogout()" id="logout-confirm-btn">
                Yes, Sign Out
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .logout-modal-card {
      text-align: center;
    }

    @media (min-width: 640px) {
      .logout-modal-card {
        max-width: 380px;
      }
    }

    .modal-icon-bubble {
      width: 60px;
      height: 60px;
      border-radius: 18px;
      background: #FEE2E2;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 16px;
    }

    .modal-title {
      font-family: var(--ac-font-display);
      font-size: 20px;
      font-weight: 800;
      color: var(--ac-obsidian);
      margin: 0 0 6px;
    }

    .modal-desc {
      font-size: 14px;
      color: var(--ac-text-secondary);
      margin: 0 0 22px;
      line-height: 1.5;
    }

    .modal-actions {
      display: flex;
      gap: 10px;
    }

    .btn-cancel {
      flex: 1;
      padding: 13px 16px;
      border-radius: 14px;
      border: 1px solid var(--ac-border);
      background: var(--ac-surface-muted);
      color: var(--ac-obsidian);
      font-size: 14px;
      font-weight: 700;
      cursor: pointer;
      transition: background 0.15s ease;

      &:hover {
        background: var(--ac-border);
      }
    }

    .btn-confirm-logout {
      flex: 1;
      padding: 13px 16px;
      border-radius: 14px;
      border: none;
      background: #DC2626;
      color: #FFFFFF;
      font-size: 14px;
      font-weight: 700;
      cursor: pointer;
      box-shadow: 0 6px 16px rgba(220, 38, 38, 0.25);
      transition: background 0.15s ease, transform 0.15s ease;

      &:hover {
        background: #B91C1C;
        transform: translateY(-1px);
      }
    }

    .ac-main-viewport.is-chat-view {
      padding-bottom: 0;
    }

    .nav-unread-pill {
      margin-left: auto;
      min-width: 20px;
      height: 20px;
      padding: 0 6px;
      border-radius: 999px;
      background: var(--ac-primary, #0284C7);
      color: #FFFFFF;
      font-size: 11px;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }

    .nav-chat-item {
      position: relative;
    }

    .bottom-unread-dot {
      position: absolute;
      top: 3px;
      right: 10px;
      min-width: 16px;
      height: 16px;
      padding: 0 4px;
      border-radius: 999px;
      background: var(--ac-primary, #0284C7);
      color: #FFFFFF;
      font-size: 9.5px;
      font-weight: 800;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
  `]
})
export class WorkerShellComponent implements OnInit, OnDestroy {
  private auth = inject(AuthService);
  private chatService = inject(ChatService);
  private router = inject(Router);
  showLogoutConfirm = signal<boolean>(false);
  unreadTotal = signal<number>(0);
  isChatRoute = signal<boolean>(this.router.url.includes('/chat'));
  private chatSub?: Subscription;
  private navSub?: Subscription;

  ngOnInit() {
    this.navSub = this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe(e => this.isChatRoute.set(e.urlAfterRedirects.includes('/chat')));

    const uid = this.auth.currentUser()?.uid;
    if (uid) {
      this.chatSub = this.chatService.watchMyChats(uid).subscribe(list => {
        const total = list.reduce((sum, c) => sum + (c.unreadCount?.[uid] || 0), 0);
        this.unreadTotal.set(total);
      });
    }
  }

  ngOnDestroy() {
    this.chatSub?.unsubscribe();
    this.navSub?.unsubscribe();
  }

  openLogoutConfirm() {
    this.showLogoutConfirm.set(true);
  }

  closeLogoutConfirm() {
    this.showLogoutConfirm.set(false);
  }

  confirmLogout() {
    this.showLogoutConfirm.set(false);
    this.auth.logout();
  }
}
