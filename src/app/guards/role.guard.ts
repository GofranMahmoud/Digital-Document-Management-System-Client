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

  const currentUser = authService.getCurrentUser();
  if (currentUser) {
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

