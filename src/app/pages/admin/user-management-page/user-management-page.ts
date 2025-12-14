import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { UserService } from '../../../services/user.service';
import { RoleService } from '../../../services/role.service';
import { User } from '../../../interfaces/user.interface';
import { Role } from '../../../interfaces/role.interface';
import { UserRole } from '../../../interfaces/user.interface';
import { LoadingSpinner } from '../../../shared/loading-spinner/loading-spinner';
import { BackButtonComponent } from '../../../shared/back-button/back-button.component';
import { ToastService } from '../../../services/toast.service';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { DepartmentService } from '../../../services/department.service';
import { AuthService } from '../../../services/auth.service';
import { CreateUser, UpdateUser } from '../../../interfaces/user.interface';
import { EmployeeStatus } from '../../../interfaces/employeestatus.interface';

@Component({
  selector: 'app-user-management-page',
  standalone: true,
  imports: [
    CommonModule, 
    FormsModule, 
    RouterModule, 
    LoadingSpinner, 
    BackButtonComponent, 
    DialogModule, 
    ButtonModule, 
    InputTextModule
  ],
  templateUrl: './user-management-page.html',
  styleUrl: './user-management-page.css'
})
export class UserManagementPage implements OnInit {
  private userService = inject(UserService);
  private roleService = inject(RoleService);
  private toastService = inject(ToastService);
  private departmentService = inject(DepartmentService);
  private authService = inject(AuthService);
  
  // Departments list for dropdown
  allDepartments: Array<{ name: string }> = [];

  users: User[] = [];
  filteredUsers: User[] = [];
  roles: Role[] = [];
  isLoading = false;
  error: string | null = null;

  // Filters
  searchTerm: string = '';
  selectedRole: string | null = null;
  selectedDepartment: string | null = null;

  // Modal state
  showUserModal = false;
  isEditUserMode = false;
  editingUser: User | null = null;
  
  // User form fields
  userFormEmail: string = '';
  userFormPassword: string = '';
  userFormDisplayName: string = '';
  userFormRoleId: number | null = null;
  userFormIsActive: boolean = true;

  ngOnInit(): void {
    this.loadDepartments();
    this.loadRoles();
    this.loadData();
  }

  loadRoles(): void {
    this.roleService.getAll().subscribe({
      next: (roles) => {
        this.roles = roles.filter(r => r.name === 'HR' || r.name === 'Admin');
      },
      error: (err) => {
        console.error('Error loading roles:', err);
      }
    });
  }

  loadDepartments(): void {
    this.departmentService.getAll().subscribe({
      next: (departments) => {
        this.allDepartments = departments.map(dept => ({ name: dept.name }));
      },
      error: (err) => {
        console.error('Error loading departments:', err);
      }
    });
  }

  loadData(): void {
    this.isLoading = true;
    this.error = null;

    // Load users and roles in parallel
    this.userService.getAll().subscribe({
      next: (users) => {
        this.users = users;
        this.filteredUsers = users;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Error loading users:', err);
        this.error = 'Failed to load users';
        this.isLoading = false;
      }
    });

    this.roleService.getAll().subscribe({
      next: (roles) => {
        this.roles = roles;
      },
      error: (err) => {
        console.error('Error loading roles:', err);
      }
    });
  }

  onSearch(): void {
    this.applyFilters();
  }

  onFilterChange(): void {
    this.applyFilters();
  }

  applyFilters(): void {
    this.filteredUsers = this.users.filter(user => {
      const matchesSearch = !this.searchTerm || 
        user.email.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        user.displayName?.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        `${user.firstName} ${user.lastName}`.toLowerCase().includes(this.searchTerm.toLowerCase());

      const matchesRole = !this.selectedRole || 
        user.roleName === this.selectedRole ||
        (user.roleId && this.roles.find(r => r.id === user.roleId)?.name === this.selectedRole);

      const matchesDepartment = !this.selectedDepartment || 
        user.departmentName === this.selectedDepartment;

      return matchesSearch && matchesRole && matchesDepartment;
    });
  }

  clearFilters(): void {
    this.searchTerm = '';
    this.selectedRole = null;
    this.selectedDepartment = null;
    this.applyFilters();
  }

  resetSearch(): void {
    this.searchTerm = '';
    this.selectedRole = null;
    this.selectedDepartment = null;
    this.applyFilters();
  }

  refresh(): void {
    this.loadData();
  }

  toggleUserStatus(user: User): void {
    if (!user.id) return;

    const updateData: UpdateUser = {
      firstName: user.firstName,
      secondName: user.secondName,
      thirdName: user.thirdName,
      lastName: user.lastName,
      email: user.email,
      phoneNumber: user.phoneNumber,
      displayName: user.displayName || `${user.firstName} ${user.lastName}`,
      hireDate: user.hireDate,
      isActive: !user.isActive,
      departmentId: user.departmentId || null,
      roleId: user.roleId || null,
      status: user.status
    };

    this.userService.update(user.id, updateData).subscribe({
      next: () => {
        user.isActive = !user.isActive;
        this.loadData();
      },
      error: (err) => {
        console.error('Error updating user:', err);
        this.toastService.error('Failed to update user status');
      }
    });
  }

  deleteUser(user: User): void {
    if (!user.id) return;
    
    if (confirm(`Are you sure you want to delete user ${user.email}?`)) {
      // Use UserService delete method (soft delete)
      this.userService.delete(user.id).subscribe({
        next: () => {
          this.toastService.success('User deleted successfully');
          this.loadData();
        },
        error: (err) => {
          console.error('Error deleting user:', err);
          // Fallback to update if delete doesn't work
          const updateData: UpdateUser = {
            firstName: user.firstName,
            secondName: user.secondName,
            thirdName: user.thirdName,
            lastName: user.lastName,
            email: user.email,
            phoneNumber: user.phoneNumber,
            displayName: user.displayName || `${user.firstName} ${user.lastName}`,
            hireDate: user.hireDate,
            isActive: false,
            departmentId: user.departmentId || null,
            roleId: user.roleId || null,
            status: user.status
          };

          this.userService.update(user.id, updateData).subscribe({
            next: () => {
              this.toastService.success('User deactivated successfully');
              this.loadData();
            },
            error: (updateErr) => {
              console.error('Error deactivating user:', updateErr);
              this.toastService.error('Failed to delete user');
            }
          });
        }
      });
    }
  }

  // Legacy method - kept for backward compatibility but now uses delete
  deactivateUser(user: User): void {
    if (!user.id) return;
    
    if (confirm(`Are you sure you want to deactivate user ${user.email}?`)) {
      const updateData: UpdateUser = {
        firstName: user.firstName,
        secondName: user.secondName,
        thirdName: user.thirdName,
        lastName: user.lastName,
        email: user.email,
        phoneNumber: user.phoneNumber,
        displayName: user.displayName || `${user.firstName} ${user.lastName}`,
        hireDate: user.hireDate,
        isActive: false,
        departmentId: user.departmentId || null,
        roleId: user.roleId || null,
        status: user.status
      };

      this.userService.update(user.id, updateData).subscribe({
        next: () => {
          this.toastService.success('User deactivated successfully');
          this.loadData();
        },
        error: (err: any) => {
          console.error('Error deactivating user:', err);
          this.toastService.error('Failed to deactivate user');
        }
      });
    }
  }

  getRoleLabel(role: string | null | undefined): string {
    return role || 'Unknown';
  }

  getDepartmentList(): string[] {
    // Load departments from department service
    // For now, extract from users, but ideally should load from department service
    const departments = new Set<string>();
    this.users.forEach(user => {
      if (user.departmentName) {
        departments.add(user.departmentName);
      }
    });
    // Also try to get from employee data if available
    return Array.from(departments).sort();
  }

  // Role constants for template
  readonly HR = 'HR';
  readonly Employee = 'Employee';
  readonly Admin = 'Admin';

  openAddUserModal(): void {
    this.isEditUserMode = false;
    this.editingUser = null;
    this.userFormEmail = '';
    this.userFormPassword = '';
    this.userFormDisplayName = '';
    this.userFormRoleId = null;
    this.userFormIsActive = true;
    this.showUserModal = true;
  }

  openEditUserModal(user: User): void {
    this.isEditUserMode = true;
    this.editingUser = user;
    this.userFormEmail = user.email;
    this.userFormDisplayName = user.displayName || `${user.firstName} ${user.lastName}`;
    this.userFormRoleId = user.roleId ?? null;
    this.userFormIsActive = user.isActive ?? true;
    this.userFormPassword = '';
    this.showUserModal = true;
  }

  closeUserModal(): void {
    this.showUserModal = false;
    this.isEditUserMode = false;
    this.editingUser = null;
  }

  generatePasswordForUser(): void {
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
      for (let i = 0; i < length; i++) {
        generated += charset[Math.floor(Math.random() * charset.length)];
      }
    }
    this.userFormPassword = generated;
    this.toastService.success('Password generated successfully');
  }

  copyPasswordForUser(): void {
    if (this.userFormPassword && typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(this.userFormPassword).then(() => {
        this.toastService.success('Password copied to clipboard');
      }).catch(() => {
        this.toastService.error('Failed to copy password');
      });
    }
  }

  isValidEmailForUser(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  saveUser(): void {
    // Validation
    if (!this.userFormEmail || !this.userFormDisplayName) {
      this.toastService.error('Please fill in all required fields');
      return;
    }

    if (!this.userFormPassword && !this.isEditUserMode) {
      this.toastService.error('Password is required. Please generate or enter a password.');
      return;
    }

    if (!this.isValidEmailForUser(this.userFormEmail)) {
      this.toastService.error('Please enter a valid email address');
      return;
    }

    const currentUser = this.authService.getCurrentUser();
    const createdBy = currentUser?.userId || null;

    if (this.isEditUserMode && this.editingUser?.id) {
      // Update existing user - preserve existing employee fields
      const updateDto: UpdateUser = {
        firstName: this.editingUser.firstName,
        secondName: this.editingUser.secondName,
        thirdName: this.editingUser.thirdName,
        lastName: this.editingUser.lastName,
        email: this.userFormEmail,
        password: this.userFormPassword || undefined,
        phoneNumber: this.editingUser.phoneNumber,
        displayName: this.userFormDisplayName,
        hireDate: this.editingUser.hireDate,
        isActive: this.userFormIsActive,
        departmentId: this.editingUser.departmentId || null,
        roleId: this.userFormRoleId || null,
        status: this.editingUser.status
      };

      this.userService.update(this.editingUser.id, updateDto).subscribe({
        next: () => {
          this.toastService.success('User updated successfully');
          this.closeUserModal();
          this.loadData();
        },
        error: (err) => {
          console.error('Error updating user:', err);
          this.toastService.error(err.error?.message || 'Failed to update user');
        }
      });
    } else {
      // Create new user (HR/Admin) - provide default values for required employee fields
      // Extract name from displayName or email for HR/Admin users
      const nameParts = this.userFormDisplayName.trim().split(' ');
      const firstName = nameParts[0] || 'User';
      const lastName = nameParts.length > 1 ? nameParts.slice(1).join(' ') : 'Name';
      
      const createDto: CreateUser = {
        firstName: firstName,
        secondName: '', // Not required for HR/Admin, but interface requires it
        thirdName: '', // Not required for HR/Admin, but interface requires it
        lastName: lastName,
        email: this.userFormEmail,
        password: this.userFormPassword,
        phoneNumber: '', // Not required for HR/Admin, but interface requires it
        displayName: this.userFormDisplayName,
        hireDate: new Date().toISOString().split('T')[0], // Use today's date as default
        departmentId: null, // HR/Admin might not have a department
        roleId: this.userFormRoleId || null,
        status: EmployeeStatus.Active,
        createdBy: createdBy
      };

      this.userService.create(createDto).subscribe({
        next: () => {
          this.toastService.success('HR user created successfully. Password sent via email.');
          this.closeUserModal();
          this.loadData();
        },
        error: (err) => {
          console.error('Error creating user:', err);
          this.toastService.error(err.error?.message || 'Failed to create user');
        }
      });
    }
  }
}

