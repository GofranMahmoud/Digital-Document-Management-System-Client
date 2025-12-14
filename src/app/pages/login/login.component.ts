import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { LoginRequest } from '../../interfaces/auth.interface';
import { UserRole } from '../../interfaces/user.interface';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent implements OnInit {
  email: string = '';
  password: string = '';
  errorMessage: string = '';
  isLoading: boolean = false;
  showPassword: boolean = false;

  constructor(
    private authService: AuthService,
    private router: Router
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
    this.isLoading = true;

    if (!this.email || !this.password) {
      this.errorMessage = 'Please enter both email and password';
      this.isLoading = false;
      return;
    }

    const loginRequest: LoginRequest = {
      email: this.email,
      password: this.password
    };

    this.authService.login(loginRequest).subscribe({
      next: (response) => {
        this.isLoading = false;
        console.log('Login successful:', response);
        
        // Verify authentication was set
        if (!this.authService.isAuthenticated()) {
          console.error('Authentication check failed after login');
          this.errorMessage = 'Login successful but authentication failed. Please try again.';
          return;
        }
        
        // Check if user must change password (first login)
        if (response.mustChangePassword === true) {
          console.log('User must change password on first login');
          // Redirect to change password page
          this.router.navigate(['/auth/change-password']).catch(err => {
            console.error('Navigation error:', err);
            this.errorMessage = 'Failed to navigate to change password page';
          });
          return;
        }
        
        // Small delay to ensure state is updated
        setTimeout(() => {
          // Redirect based on user role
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
            // Default to employee dashboard
            console.warn('Unknown role, defaulting to employee dashboard');
            this.router.navigate(['/dashboard/employee']).catch(err => {
              console.error('Navigation error:', err);
              this.errorMessage = 'Failed to navigate to dashboard';
            });
          }
        }, 100);
      },
      error: (error) => {
        this.isLoading = false;
        console.error('Login error:', error);
        console.error('Error details:', {
          status: error?.status,
          statusText: error?.statusText,
          error: error?.error,
          message: error?.message,
          url: error?.url
        });
        
        // Log the full error response for debugging
        if (error?.error) {
          console.error('Backend error response:', JSON.stringify(error.error, null, 2));
        }
        
        if (error?.status === 0) {
          this.errorMessage = 'Cannot connect to server. Please check if the backend API is running.';
        } else if (error?.status === 401) {
          // Try to get specific error message from backend
          // Backend may return error as string or object
          let backendMessage: string | null = null;
          
          if (typeof error?.error === 'string') {
            // Backend returned error as plain string
            backendMessage = error.error;
          } else if (error?.error) {
            // Backend returned error as object
            backendMessage = error.error.message 
              || error.error.error 
              || error.error.title
              || error.error.detail
              || null;
          }
          
          if (backendMessage && backendMessage.toLowerCase().includes('password must be changed')) {
            this.errorMessage = 'Password must be changed. Please contact HR for assistance.';
          } else if (backendMessage) {
            // Show the exact backend message
            this.errorMessage = backendMessage;
          } else {
            this.errorMessage = 'Invalid credentials. Please check your email and password and try again.';
          }
          
          // Additional helpful message
          console.warn('Login failed - 401 Unauthorized. Possible causes:');
          console.warn('1. Email does not exist in Users table');
          console.warn('2. Password is incorrect');
          console.warn('3. User account is inactive or locked');
          console.warn('Backend message:', backendMessage);
        } else if (error?.status === 404) {
          this.errorMessage = 'API endpoint not found. Please check the API URL configuration.';
        } else if (error?.status === 500) {
          this.errorMessage = 'Server error. Please contact support if the problem persists.';
        } else {
          const backendMessage = error?.error?.message 
            || error?.error?.error 
            || error?.error?.title
            || (typeof error?.error === 'string' ? error.error : null);
          this.errorMessage = backendMessage || error?.message || 'Login failed. Please try again.';
        }
      }
    });
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }
}
