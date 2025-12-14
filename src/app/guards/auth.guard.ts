import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const AuthGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // Check if user is authenticated
  if (!authService.isAuthenticated()) {
    router.navigate(['/auth/login']);
    return false;
  }

  // Check if user must change password (first login)
  // Allow access to change-password page, block all other routes
  if (authService.mustChangePassword()) {
    // Allow access to change-password page
    if (state.url === '/auth/change-password' || state.url.startsWith('/auth/change-password')) {
      return true;
    }
    // Block all other routes and redirect to change password
    router.navigate(['/auth/change-password']);
    return false;
  }

  return true;
};

