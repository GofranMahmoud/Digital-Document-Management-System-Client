import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { LoginRequest } from '../../interfaces/auth.interface';
import { UserRole } from '../../interfaces/user.interface';
import { ButtonModule } from 'primeng/button';
import { finalize } from 'rxjs/operators';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, ButtonModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent implements OnInit {
  email: string = '';
  password: string = '';
  errorMessage: string = '';
  loading: boolean = false;
  showPassword: boolean = false;

  constructor(
    private authService: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {
    if (this.authService.isAuthenticated()) {
      this.router.navigate(['/dashboard']);
    }
  }

  ngOnInit(): void {
    // Component initialization
  }

  login(): void {
    this.errorMessage = '';
    this.loading = true;

    if (!this.email || !this.password) {
      this.errorMessage = 'Please enter both email and password';
      this.loading = false;
      return;
    }

    const loginRequest: LoginRequest = {
      email: this.email,
      password: this.password
    };

    this.authService.login(loginRequest).pipe(
      finalize(() => {
        this.loading = false;
      })
    ).subscribe({
      next: (response) => {
        console.log('Login successful:', response);
        
        if (!this.authService.isAuthenticated()) {
          console.error('Authentication check failed after login');
          this.errorMessage = 'Login successful but authentication failed. Please try again.';
          return;
        }
        
        if (response.mustChangePassword === true) {
          console.log('User must change password on first login');
          this.router.navigate(['/auth/change-password']).catch(err => {
            console.error('Navigation error:', err);
            this.errorMessage = 'Failed to navigate to change password page';
          });
          return;
        }
        
        setTimeout(() => {
          const roleName = response.roleName;
          console.log('Redirecting based on role:', roleName);
          
          if (roleName === 'HR' || roleName === UserRole.HR) {
            this.router.navigate(['/dashboard']).catch(err => {
              console.error('Navigation error:', err);
              this.errorMessage = 'Failed to navigate to dashboard';
            });
          } else if (roleName === 'Employee' || roleName === UserRole.Employee) {
            this.router.navigate(['/dashboard/employee']).catch(err => {
              console.error('Navigation error:', err);
              this.errorMessage = 'Failed to navigate to dashboard';
            });
          } else if (roleName === 'Admin' || roleName === UserRole.Admin) {
            this.router.navigate(['/dashboard/admin']).catch(err => {
              console.error('Navigation error:', err);
              this.errorMessage = 'Failed to navigate to dashboard';
            });
          } else {
            console.warn('Unknown role, defaulting to employee dashboard');
            this.router.navigate(['/dashboard/employee']).catch(err => {
              console.error('Navigation error:', err);
              this.errorMessage = 'Failed to navigate to dashboard';
            });
          }
        }, 100);
      },
      error: (error) => {
        this.loading = false;
        console.error('Login error:', error);
        console.error('Error details:', {
          status: error?.status,
          statusText: error?.statusText,
          error: error?.error,
          message: error?.message,
          url: error?.url
        });
        
        if (error?.error) {
          console.error('Backend error response:', JSON.stringify(error.error, null, 2));
        }
        
        let errorMsg: string = '';
        
        if (error?.status === 0) {
          errorMsg = 'Invalid email or password. Please try again.';
        } else if (error?.status === 401) {
          let backendMessage: string | null = null;
          
          if (typeof error?.error === 'string') {
            backendMessage = error.error;
          } else if (error?.error) {
            backendMessage = error.error.message 
              || error.error.error 
              || error.error.title
              || error.error.detail
              || null;
          }
          
          if (backendMessage && backendMessage.toLowerCase().includes('password must be changed')) {
            errorMsg = 'Password must be changed. Please contact HR for assistance.';
          } else if (backendMessage && (
            backendMessage.toLowerCase().includes('one or more validation errors occurred') ||
            backendMessage.toLowerCase().includes('validation errors')
          )) {
            errorMsg = 'Invalid password or email. Please try again.';
          } else {
            errorMsg = 'Invalid password or email. Please try again.';
          }
          
          console.warn('Login failed - 401 Unauthorized. Possible causes:');
          console.warn('1. Email does not exist in Users table');
          console.warn('2. Password is incorrect');
          console.warn('3. User account is inactive or locked');
          console.warn('Backend message:', backendMessage);
        } else if (error?.status === 404) {
          errorMsg = 'API endpoint not found. Please check the API URL configuration.';
        } else if (error?.status === 500) {
          errorMsg = 'Server error. Please contact support if the problem persists.';
        } else {
          const backendMessage = error?.error?.message 
            || error?.error?.error 
            || error?.error?.title
            || (typeof error?.error === 'string' ? error.error : null);
          
          if (backendMessage && (
            backendMessage.toLowerCase().includes('one or more validation errors occurred') ||
            backendMessage.toLowerCase().includes('validation errors')
          )) {
            errorMsg = 'Invalid password or email. Please try again.';
          } else {
            errorMsg = backendMessage || error?.message || 'Login failed. Please try again.';
          }
        }
        
        this.errorMessage = errorMsg;
        console.log('Error message set:', this.errorMessage);
        this.cdr.detectChanges();
      }
    });
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  onEmailChange(): void {
    if (this.errorMessage) {
      this.errorMessage = '';
    }
  }

  onPasswordChange(): void {
    if (this.errorMessage) {
      this.errorMessage = '';
    }
  }
}
