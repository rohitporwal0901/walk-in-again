import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';
import { guestGuard } from './core/guards/guest.guard';

export const routes: Routes = [
  // Default redirect
  { path: '', redirectTo: '/welcome', pathMatch: 'full' },

  // Welcome / Startup (Protected by guestGuard)
  {
    path: 'welcome',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./auth/welcome/welcome.component').then(m => m.WelcomeComponent)
  },

  // Auth (Protected by guestGuard: logged-in users won't see login/register)
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./auth/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./auth/register/register.component').then(m => m.RegisterComponent)
  },

  // Worker Shell (lazy-loaded)
  {
    path: 'worker',
    canActivate: [authGuard, roleGuard(['worker'])],
    loadChildren: () =>
      import('./worker/worker.routes').then(m => m.WORKER_ROUTES)
  },

  // Patient Shell (lazy-loaded)
  {
    path: 'patient',
    canActivate: [authGuard, roleGuard(['patient'])],
    loadChildren: () =>
      import('./patient/patient.routes').then(m => m.PATIENT_ROUTES)
  },

  // Admin Shell (lazy-loaded)
  {
    path: 'admin',
    canActivate: [authGuard, roleGuard(['admin'])],
    loadChildren: () =>
      import('./admin/admin.routes').then(m => m.ADMIN_ROUTES)
  },

  // Wildcard
  { path: '**', redirectTo: '/welcome' }
];
