import { inject } from '@angular/core';
import { Router, CanActivateFn, ActivatedRouteSnapshot } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { UserRole } from '../interfaces/user.interface';

export const RoleGuard: CanActivateFn = (route: ActivatedRouteSnapshot) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const allowedRoles = route.data['allowedRoles'] as UserRole[];
  
  if (!allowedRoles || allowedRoles.length === 0) {
    return true;
  }

  if (authService.hasAnyRole(allowedRoles)) {
    return true;
  }

  // Redirect to appropriate dashboard based on user role, or to login if not authenticated
  const currentUser = authService.getCurrentUser();
  if (currentUser) {
    // User is authenticated but doesn't have the right role
    if (currentUser.roleName === 'Employee') {
      router.navigate(['/dashboard/employee']);
    } else if (currentUser.roleName === 'HR') {
      router.navigate(['/dashboard']);
    } else if (currentUser.roleName === 'Admin') {
      router.navigate(['/dashboard/admin']);
    } else {
      router.navigate(['/auth/login']);
    }
  } else {
    router.navigate(['/auth/login']);
  }
  return false;
};

