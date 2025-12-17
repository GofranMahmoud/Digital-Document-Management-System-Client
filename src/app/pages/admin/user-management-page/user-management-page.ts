import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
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
import { forkJoin } from 'rxjs';

@Component({
  selector: 'app-user-management-page',
  standalone: true,
  imports: [
    CommonModule, 
    FormsModule, 
    RouterModule, 
    LoadingSpinner, 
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
  private cdr = inject(ChangeDetectorRef);
  
  allDepartments: Array<{ name: string }> = [];

  users: User[] = [];
  filteredUsers: User[] = [];
  roles: Role[] = [];
  isLoading = false;
  error: string | null = null;

  searchTerm: string = '';
  selectedRole: string | null = null;
  selectedDepartment: string | null = null;

 
  showUserModal = false;
  isEditUserMode = false;
  editingUser: User | null = null;
  
  userFormEmail: string = '';
  userFormPassword: string = '';
  userFormDisplayName: string = '';
  userFormRoleId: number | null = null;
  userFormIsActive: boolean = true;

  showDeleteConfirmDialog = false;
  userToDelete: User | null = null;

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.isLoading = true;
    this.error = null;
    this.cdr.detectChanges();

    forkJoin({
      users: this.userService.getAll(),
      roles: this.roleService.getAll(),
      departments: this.departmentService.getAll()
    }).subscribe({
      next: ({ users, roles, departments }) => {
        this.users = users;
        this.filteredUsers = users;
        this.roles = roles.filter(r => r.name === 'HR' || r.name === 'Admin');
        this.allDepartments = departments.map(dept => ({ name: dept.name }));
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error loading data:', err);
        this.error = 'Failed to load users';
        this.isLoading = false;
        this.cdr.detectChanges();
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
    
    this.userToDelete = user;
    this.showDeleteConfirmDialog = true;
    this.cdr.detectChanges();
  }

  confirmDelete(): void {
    if (!this.userToDelete || !this.userToDelete.id) return;

    this.userService.delete(this.userToDelete.id).subscribe({
      next: () => {
        this.toastService.success('User deleted successfully');
        this.loadData();
        setTimeout(() => {
          this.showDeleteConfirmDialog = false;
          this.userToDelete = null;
          this.cdr.detectChanges();
        }, 0);
      },
      error: (err) => {
        console.error('Error deleting user:', err);
        const updateData: UpdateUser = {
          firstName: this.userToDelete!.firstName,
          secondName: this.userToDelete!.secondName,
          thirdName: this.userToDelete!.thirdName,
          lastName: this.userToDelete!.lastName,
          email: this.userToDelete!.email,
          phoneNumber: this.userToDelete!.phoneNumber,
          displayName: this.userToDelete!.displayName || `${this.userToDelete!.firstName} ${this.userToDelete!.lastName}`,
          hireDate: this.userToDelete!.hireDate,
          isActive: false,
          departmentId: this.userToDelete!.departmentId || null,
          roleId: this.userToDelete!.roleId || null,
          status: this.userToDelete!.status
        };

        this.userService.update(this.userToDelete!.id, updateData).subscribe({
          next: () => {
            this.toastService.success('User deactivated successfully');
            this.loadData();
            setTimeout(() => {
              this.showDeleteConfirmDialog = false;
              this.userToDelete = null;
              this.cdr.detectChanges();
            }, 0);
          },
          error: (updateErr) => {
            console.error('Error deactivating user:', updateErr);
            this.toastService.error('Failed to delete user');
            setTimeout(() => {
              this.showDeleteConfirmDialog = false;
              this.userToDelete = null;
              this.cdr.detectChanges();
            }, 0);
          }
        });
      }
    });
  }

  cancelDelete(): void {
    setTimeout(() => {
      this.showDeleteConfirmDialog = false;
      this.userToDelete = null;
      this.cdr.detectChanges();
    }, 0);
  }

  deactivateUser(user: User): void {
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

  getRoleLabel(role: string | null | undefined): string {
    return role || 'Unknown';
  }

  getDepartmentList(): string[] {
    
    const departments = new Set<string>();
    this.users.forEach(user => {
      if (user.departmentName) {
        departments.add(user.departmentName);
      }
    });
    return Array.from(departments).sort();
  }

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
    this.cdr.detectChanges();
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
    this.cdr.detectChanges();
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
     
      const nameParts = this.userFormDisplayName.trim().split(' ');
      const firstName = nameParts[0] || 'User';
      const lastName = nameParts.length > 1 ? nameParts.slice(1).join(' ') : 'Name';
      
      const createDto: CreateUser = {
        firstName: firstName,
        secondName: '', 
        thirdName: '', 
        lastName: lastName,
        email: this.userFormEmail,
        password: this.userFormPassword,
        phoneNumber: '', 
        displayName: this.userFormDisplayName,
        hireDate: new Date().toISOString().split('T')[0],
        departmentId: null, 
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

