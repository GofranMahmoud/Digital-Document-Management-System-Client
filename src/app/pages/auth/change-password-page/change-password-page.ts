import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import { ToastService } from '../../../services/toast.service';
import { ChangePasswordRequest } from '../../../interfaces/auth.interface';
import { UserRole } from '../../../interfaces/user.interface';

@Component({
  selector: 'app-change-password-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './change-password-page.html',
  styleUrl: './change-password-page.css'
})
export class ChangePasswordPage implements OnInit {
  private authService = inject(AuthService);
  private router = inject(Router);
  private toastService = inject(ToastService);

  currentPassword: string = '';
  newPassword: string = '';
  confirmPassword: string = '';
  isChanging = false;
  error: string = '';

  ngOnInit(): void {
    // Check if user must change password
    const currentUser = this.authService.getCurrentUser();
    if (!currentUser) {
      // Not authenticated, redirect to login
      this.router.navigate(['/auth/login']);
      return;
    }
    
    // If user doesn't need to change password, redirect to dashboard
    if (!this.authService.mustChangePassword()) {
      this.redirectToDashboard(currentUser.roleName);
    }
  }

  hasUpperCase(password: string): boolean {
    return /[A-Z]/.test(password);
  }

  hasLowerCase(password: string): boolean {
    return /[a-z]/.test(password);
  }

  hasNumber(password: string): boolean {
    return /[0-9]/.test(password);
  }

  hasSpecialChar(password: string): boolean {
    return /[^a-zA-Z0-9]/.test(password);
  }

  getPasswordStrength(): { strength: string; color: string; score: number } {
    if (!this.newPassword) {
      return { strength: '', color: '', score: 0 };
    }

    let score = 0;
    if (this.newPassword.length >= 8) score++;
    if (this.newPassword.length >= 12) score++;
    if (/[a-z]/.test(this.newPassword)) score++;
    if (/[A-Z]/.test(this.newPassword)) score++;
    if (/[0-9]/.test(this.newPassword)) score++;
    if (/[^a-zA-Z0-9]/.test(this.newPassword)) score++;

    if (score <= 2) {
      return { strength: 'Weak', color: '#dc2626', score };
    } else if (score <= 4) {
      return { strength: 'Medium', color: '#f59e0b', score };
    } else {
      return { strength: 'Strong', color: '#16a34a', score };
    }
  }

  onSubmit(): void {
    this.error = '';
    
    // Validation
    if (!this.currentPassword || !this.newPassword || !this.confirmPassword) {
      this.error = 'Please fill in all fields';
      this.toastService.error('Please fill in all fields');
      return;
    }

    if (this.newPassword.length < 8) {
      this.error = 'Password must be at least 8 characters long';
      this.toastService.error('Password must be at least 8 characters long');
      return;
    }

    if (this.newPassword !== this.confirmPassword) {
      this.error = 'New password and confirm password do not match';
      this.toastService.error('Passwords do not match');
      return;
    }

    const strength = this.getPasswordStrength();
    if (strength.score < 3) {
      this.error = 'Password is too weak. Please use a stronger password with uppercase, lowercase, numbers, and special characters.';
      this.toastService.error('Password is too weak. Please use a stronger password.');
      return;
    }

    // Check password policy: at least one uppercase, one lowercase, one number, one special char
    if (!this.hasUpperCase(this.newPassword) || !this.hasLowerCase(this.newPassword) || 
        !this.hasNumber(this.newPassword) || !this.hasSpecialChar(this.newPassword)) {
      this.error = 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character.';
      this.toastService.error('Password must meet complexity requirements.');
      return;
    }

    this.isChanging = true;

    // Send current password (temporary password for first login, or existing password for regular change)
    const changePasswordRequest: ChangePasswordRequest = {
      currentPassword: this.currentPassword,
      newPassword: this.newPassword,
      confirmPassword: this.confirmPassword
    };

    this.authService.changePassword(changePasswordRequest).subscribe({
      next: (response) => {
        this.isChanging = false;
        this.toastService.success('Password changed successfully. You can now access the system.');
        
        // Get current user to redirect based on role
        const currentUser = this.authService.getCurrentUser();
        setTimeout(() => {
          this.redirectToDashboard(currentUser?.roleName);
        }, 1000);
      },
      error: (err) => {
        this.isChanging = false;
        console.error('Error changing password:', err);
        
        let errorMessage = 'Failed to change password';
        
        // Handle different error status codes as per API documentation
        if (err.status === 0) {
          errorMessage = 'Cannot connect to server. Please check if the backend API is running.';
        } else if (err.status === 400) {
          // Bad Request - Invalid model state or password validation failed
          // API returns: { "message": "Current password is incorrect." } OR
          // { "message": "New password must be at least 8 characters long." } OR
          // { "message": "Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character." }
          errorMessage = err.error?.message || 'Invalid current password or password does not meet requirements';
        } else if (err.status === 401) {
          // Unauthorized - Invalid authentication token
          errorMessage = 'Invalid authentication token. Please log in again.';
        } else if (err.status === 500) {
          // Internal Server Error
          errorMessage = 'Server error. Please contact support if the problem persists.';
        } else if (err.error?.message) {
          // Use backend error message if available
          errorMessage = err.error.message;
        } else if (err.message) {
          errorMessage = err.message;
        }
        
        this.error = errorMessage;
        this.toastService.error(errorMessage);
      }
    });
  }

  private redirectToDashboard(roleName?: string | null): void {
    if (roleName === 'HR' || roleName === UserRole.HR) {
      this.router.navigate(['/dashboard']);
    } else if (roleName === 'Admin' || roleName === UserRole.Admin) {
      this.router.navigate(['/dashboard/admin']);
    } else {
      this.router.navigate(['/dashboard/employee']);
    }
  }
}

