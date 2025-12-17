import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const AuthGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isAuthenticated()) {
    router.navigate(['/auth/login']);
    return false;
  }

  if (authService.mustChangePassword()) {
    if (state.url === '/auth/change-password' || state.url.startsWith('/auth/change-password')) {
      return true;
    }
    router.navigate(['/auth/change-password']);
    return false;
  }

  return true;
};

