import { Injectable, inject, PLATFORM_ID, signal } from "@angular/core";
import { isPlatformBrowser } from "@angular/common";
import { Observable, tap } from "rxjs";
import { CallServerService } from "./call-server.service";
import { RegisterRequest, AuthResponse, LoginRequest, ChangePasswordRequest } from "../interfaces/auth.interface";
import { UserRole } from "../interfaces/user.interface";

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly callServer = inject(CallServerService);
  private readonly platformId = inject(PLATFORM_ID);
  private currentUser = signal<AuthResponse | null>(null);

  constructor() {
    // Load user from localStorage on initialization
    if (isPlatformBrowser(this.platformId)) {
      const savedUser = localStorage.getItem('currentUser');
      if (savedUser) {
        try {
          this.currentUser.set(JSON.parse(savedUser));
        } catch (e) {
          console.error('Error parsing saved user:', e);
        }
      }
    }
  }

  register(registerDto: RegisterRequest): Observable<AuthResponse> {
    return this.callServer.Post('Auth/register', [registerDto]);
  }

  login(loginDto: LoginRequest): Observable<AuthResponse> {
    return this.callServer.Post('Auth/login', [loginDto]).pipe(
      tap((response: AuthResponse) => {
        this.currentUser.set(response);
        if (isPlatformBrowser(this.platformId)) {
          localStorage.setItem('currentUser', JSON.stringify(response));
          if (response.token) {
            localStorage.setItem('authToken', response.token);
          }
        }
      })
    );
  }

  logout(): Observable<any> {
    return this.callServer.Post('Auth/logout', []).pipe(
      tap(() => {
        this.currentUser.set(null);
        if (isPlatformBrowser(this.platformId)) {
          localStorage.removeItem('currentUser');
          localStorage.removeItem('authToken');
        }
      })
    );
  }

  isAuthenticated(): boolean {
    const user = this.currentUser();
    if (!user) {
      // Also check localStorage as fallback
      if (isPlatformBrowser(this.platformId)) {
        const savedUser = localStorage.getItem('currentUser');
        if (savedUser) {
          try {
            const parsedUser = JSON.parse(savedUser);
            this.currentUser.set(parsedUser);
            return !!parsedUser.token;
          } catch (e) {
            return false;
          }
        }
      }
      return false;
    }
    
    // Check if token exists
    if (!user.token) return false;
    
    // Check if token is expired
    if (user.expiresAt) {
      try {
        const expiresAt = new Date(user.expiresAt);
        const isValid = expiresAt > new Date();
        if (!isValid) {
          // Token expired, clear it
          this.currentUser.set(null);
          if (isPlatformBrowser(this.platformId)) {
            localStorage.removeItem('currentUser');
            localStorage.removeItem('authToken');
          }
        }
        return isValid;
      } catch (e) {
        // If date parsing fails, assume valid if token exists
        return true;
      }
    }
    
    return true;
  }

  getCurrentUser(): AuthResponse | null {
    return this.currentUser();
  }

  getToken(): string | null {
    const user = this.currentUser();
    return user?.token || null;
  }

  hasRole(role: UserRole): boolean {
    const user = this.currentUser();
    return user?.roleName === role;
  }

  hasAnyRole(roles: UserRole[]): boolean {
    const user = this.currentUser();
    if (!user?.roleName) return false;
    return roles.includes(user.roleName as UserRole);
  }

  mustChangePassword(): boolean {
    const user = this.currentUser();
    return user?.mustChangePassword === true;
  }

  changePassword(changePasswordDto: ChangePasswordRequest): Observable<any> {
    return this.callServer.Post('Auth/change-password', [changePasswordDto]).pipe(
      tap((response) => {
        // Update user in local storage to remove mustChangePassword flag
        const currentUser = this.currentUser();
        if (currentUser) {
          const updatedUser = { ...currentUser, mustChangePassword: false };
          this.currentUser.set(updatedUser);
          if (isPlatformBrowser(this.platformId)) {
            localStorage.setItem('currentUser', JSON.stringify(updatedUser));
          }
        }
      })
    );
  }
}