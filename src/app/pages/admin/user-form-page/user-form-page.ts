import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { UserService } from '../../../services/user.service';
import { RoleService } from '../../../services/role.service';
import { CreateUser, UpdateUser, User } from '../../../interfaces/user.interface';
import { Role } from '../../../interfaces/role.interface';
import { EmployeeStatus } from '../../../interfaces/employeestatus.interface';
import { AuthService } from '../../../services/auth.service';
import { ToastService } from '../../../services/toast.service';
import { BackButtonComponent } from '../../../shared/back-button/back-button.component';

@Component({
  selector: 'app-user-form-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './user-form-page.html',
  styleUrl: './user-form-page.css'
})
export class UserFormPage implements OnInit {
  private userService = inject(UserService);
  private roleService = inject(RoleService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private authService = inject(AuthService);
  private toastService = inject(ToastService);

  userId: number | null = null;
  isEditMode = false;
  isLoading = false;
  isSaving = false;
  error: string | null = null;
  success: string | null = null;
  existingUser: User | null = null; // Store existing user data for updates

  // Form fields
  email: string = '';
  password: string = '';
  displayName: string = '';
  roleId: number | null = null;
  isActive: boolean = true;
  isManualPassword = false;

  // Dropdowns
  roles: Role[] = [];

  ngOnInit(): void {
    this.loadRoles();
    
    // Check if editing
    this.route.params.subscribe(params => {
      if (params['id']) {
        this.userId = +params['id'];
        this.isEditMode = true;
        this.loadUser();
      }
    });
  }

  loadRoles(): void {
    this.roleService.getAll().subscribe({
      next: (roles) => {
        // Filter to show HR role for creating HR users
        this.roles = roles.filter(r => r.name === 'HR' || r.name === 'Admin');
      },
      error: (err) => {
        console.error('Error loading roles:', err);
      }
    });
  }

  loadUser(): void {
    if (!this.userId) return;

    this.isLoading = true;
    this.userService.getById(this.userId).subscribe({
      next: (user: User) => {
        this.existingUser = user; // Store for later use in update
        this.email = user.email;
        this.displayName = user.displayName || `${user.firstName} ${user.lastName}`;
        this.roleId = user.roleId ?? null;
        this.isActive = user.isActive ?? true;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Error loading user:', err);
        this.error = 'Failed to load user data';
        this.isLoading = false;
      }
    });
  }

  generatePassword(): void {
    const length = 16;
    const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
    let generated = '';
    const array = new Uint8Array(length);
    if (typeof window !== 'undefined' && window.crypto) {
      window.crypto.getRandomValues(array);
      for (let i = 0; i < length; i++) {
        generated += charset[array[i] % charset.length];
      }
    } else {
      // Fallback for non-crypto environments
      for (let i = 0; i < length; i++) {
        generated += charset[Math.floor(Math.random() * charset.length)];
      }
    }
    this.password = generated;
    this.isManualPassword = false;
    this.toastService.success('Password generated successfully');
  }

  onSubmit(): void {
    this.error = null;
    this.success = null;

    // Validation
    if (!this.email || !this.displayName) {
      this.toastService.error('Please fill in all required fields');
      return;
    }

    if (!this.password && !this.isEditMode) {
      this.toastService.error('Password is required. Please generate or enter a password.');
      return;
    }

    if (!this.isValidEmail(this.email)) {
      this.toastService.error('Please enter a valid email address');
      return;
    }

    this.isSaving = true;

    const currentUser = this.authService.getCurrentUser();
    const createdBy = currentUser?.userId || null;

    if (this.isEditMode && this.userId && this.existingUser) {
      // Update existing user - preserve all employee fields
      const updateDto: UpdateUser = {
        firstName: this.existingUser.firstName,
        secondName: this.existingUser.secondName,
        thirdName: this.existingUser.thirdName,
        lastName: this.existingUser.lastName,
        email: this.email,
        password: this.password || undefined,
        phoneNumber: this.existingUser.phoneNumber,
        displayName: this.displayName,
        hireDate: this.existingUser.hireDate,
        isActive: this.isActive,
        departmentId: this.existingUser.departmentId || null,
        roleId: this.roleId || null,
        status: this.existingUser.status
      };

      this.userService.update(this.userId, updateDto).subscribe({
        next: () => {
          this.toastService.success('User updated successfully');
          this.isSaving = false;
          setTimeout(() => {
            this.router.navigate(['/admin/users']);
          }, 1500);
        },
        error: (err) => {
          console.error('Error updating user:', err);
          this.toastService.error(err.error?.message || 'Failed to update user');
          this.isSaving = false;
        }
      });
      return;
    }

    // Create new user (HR/Admin) - provide default values for required employee fields
    // Extract name from displayName for HR/Admin users
    const nameParts = this.displayName.trim().split(' ');
    const firstName = nameParts[0] || 'User';
    const lastName = nameParts.length > 1 ? nameParts.slice(1).join(' ') : 'Name';
    
    const createDto: CreateUser = {
      firstName: firstName,
      secondName: '', // Not required for HR/Admin, but interface requires it
      thirdName: '', // Not required for HR/Admin, but interface requires it
      lastName: lastName,
      email: this.email,
      password: this.password,
      phoneNumber: '', // Not required for HR/Admin, but interface requires it
      displayName: this.displayName,
      hireDate: new Date().toISOString().split('T')[0], // Use today's date as default
      departmentId: null, // HR/Admin might not have a department
      roleId: this.roleId || null,
      status: EmployeeStatus.Active,
      createdBy: createdBy
    };

    this.userService.create(createDto).subscribe({
      next: (response) => {
        this.toastService.success('HR user created successfully. Password sent via email.');
        this.isSaving = false;
        setTimeout(() => {
          this.router.navigate(['/admin/users']);
        }, 1500);
        // Note: Backend should send email with credentials
      },
      error: (err) => {
        console.error('Error creating user:', err);
        this.toastService.error(err.error?.message || 'Failed to create user');
        this.isSaving = false;
      }
    });
  }

  copyPassword(): void {
    if (this.password && typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(this.password).then(() => {
        this.toastService.success('Password copied to clipboard');
      }).catch(() => {
        this.toastService.error('Failed to copy password');
      });
    }
  }

  onPasswordInput(): void {
    // If user types manually, mark as manual entry
    this.isManualPassword = true;
  }

  isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  cancel(): void {
    this.router.navigate(['/admin/users']);
  }
}

