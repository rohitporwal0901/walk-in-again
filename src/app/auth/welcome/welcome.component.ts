import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-welcome',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="med-welcome-page">
      <div class="med-welcome-shell">
        <!-- 2-Person 3D Physiotherapist Illustration -->
        <div class="med-welcome-hero">
          <img
            src="assets/images/auth-welcome-pair.jpg"
            alt="Walk In Again Physiotherapy Specialists"
            class="med-welcome-img"
          />
        </div>

        <!-- Title & Tagline -->
        <div class="med-welcome-copy">
          <h1 class="med-welcome-title">Welcome to Walk In Again</h1>
          <p class="med-welcome-sub">
            Walk-in consultations, certified BPT &amp; MPT specialists, and seamless recovery tracking.
          </p>
        </div>

        <!-- Actions (Matches Reference Startup Screen) -->
        <div class="med-welcome-actions">
          <a routerLink="/register" class="med-btn-solid" id="welcome-create-account">
            Create an Account
          </a>
          <a routerLink="/login" class="med-btn-outline" id="welcome-login">
            Login
          </a>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .med-welcome-page {
      min-height: 100vh;
      min-height: 100dvh;
      background: var(--ac-bg-gradient, #EBF4F6);
      display: flex;
      justify-content: center;
      align-items: stretch;
    }

    @media (min-width: 640px) {
      .med-welcome-page {
        background: var(--ac-bg-gradient, #EBF4F6);
        align-items: center;
        padding: 28px 16px;
      }
    }

    .med-welcome-shell {
      width: 100%;
      max-width: 430px;
      background: var(--ios-glass-bg, rgba(255, 255, 255, 0.56));
      backdrop-filter: var(--ios-glass-blur, blur(24px) saturate(180%));
      -webkit-backdrop-filter: var(--ios-glass-blur, blur(24px) saturate(180%));
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      overflow: hidden;
      padding: max(18px, env(safe-area-inset-top, 18px)) 24px max(32px, env(safe-area-inset-bottom, 32px));
    }

    @media (min-width: 640px) {
      .med-welcome-shell {
        border-radius: 32px;
        box-shadow: var(--ios-glass-shadow, 0 24px 60px rgba(15, 23, 42, 0.1));
        border: var(--ios-glass-border, 1px solid rgba(255, 255, 255, 0.72));
        min-height: 680px;
        padding: 28px 28px 34px;
      }
    }

    .med-welcome-hero {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 320px;
      padding: 8px 0 0;
    }

    .med-welcome-img {
      width: 100%;
      max-width: 360px;
      max-height: 380px;
      object-fit: cover;
      border-radius: 32px;
      mask-image: radial-gradient(ellipse 94% 94% at 50% 50%, #000 70%, transparent 100%);
      -webkit-mask-image: radial-gradient(ellipse 94% 94% at 50% 50%, #000 70%, transparent 100%);
      user-select: none;
      pointer-events: none;
    }

    .med-welcome-copy {
      text-align: center;
      margin: 4px 0 22px;
      position: relative;
      z-index: 2;
    }

    .med-welcome-title {
      margin: 0 0 8px;
      font-family: var(--ac-font-display, 'Plus Jakarta Sans', sans-serif);
      font-size: 24px;
      font-weight: 800;
      color: #1E293B;
      letter-spacing: -0.02em;
    }

    .med-welcome-sub {
      margin: 0 auto;
      max-width: 310px;
      font-size: 13px;
      line-height: 1.55;
      color: #64748B;
    }

    .med-welcome-actions {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .med-btn-solid,
    .med-btn-outline {
      width: 100%;
      height: 50px;
      border-radius: 12px;
      font-size: 15px;
      font-weight: 700;
      display: flex;
      align-items: center;
      justify-content: center;
      text-decoration: none;
      transition: background 0.18s ease, transform 0.15s ease, border-color 0.18s ease;
    }

    .med-btn-solid {
      background: linear-gradient(135deg, var(--ac-primary, #0F766E) 0%, var(--ac-primary-dark, #115E59) 100%);
      color: #FFFFFF;
      box-shadow: 0 8px 20px rgba(15, 118, 110, 0.25);
    }

    .med-btn-solid:hover {
      filter: brightness(1.04);
    }

    .med-btn-outline {
      background: #FFFFFF;
      color: var(--ac-primary-dark, #115E59);
      border: 1.5px solid var(--ac-primary, #0F766E);
    }

    .med-btn-outline:hover {
      background: var(--ac-primary-soft, #F0FDFA);
    }

    .med-btn-solid:active,
    .med-btn-outline:active {
      transform: scale(0.99);
    }
  `]
})
export class WelcomeComponent {}
