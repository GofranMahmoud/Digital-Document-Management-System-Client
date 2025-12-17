import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Router } from '@angular/router';
import { DepartmentService } from '../../../services/department.service';
import { Department, CreateDepartment, UpdateDepartment } from '../../../interfaces/department.interface';
import { LoadingSpinner } from '../../../shared/loading-spinner/loading-spinner';
import { AuthService } from '../../../services/auth.service';
import { ToastService } from '../../../services/toast.service';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { UserService } from '../../../services/user.service';
import { forkJoin } from 'rxjs';

@Component({
  selector: 'app-department-management-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, LoadingSpinner, DialogModule, ButtonModule, InputTextModule],
  templateUrl: './department-management-page.html',
  styleUrl: './department-management-page.css'
})
export class DepartmentManagementPage implements OnInit {
  private departmentService = inject(DepartmentService);
  private authService = inject(AuthService);
  private router = inject(Router);
  private toastService = inject(ToastService);
  private cdr = inject(ChangeDetectorRef);
  private userService = inject(UserService);

  departments: Department[] = [];
  filteredDepartments: Department[] = [];
  isLoading = false;
  error: string | null = null;
  success: string | null = null;

  showForm = false;
  isEditMode = false;
  editingDepartment: Department | null = null;

  departmentName: string = '';
  isActive: boolean = true;

  searchTerm: string = '';

  showDeleteConfirmDialog = false;
  departmentToDelete: Department | null = null;

  ngOnInit(): void {
    this.loadDepartments();
  }

  loadDepartments(): void {
    this.isLoading = true;
    this.error = null;
    this.cdr.detectChanges();

    forkJoin({
      departments: this.departmentService.getAll(),
      users: this.userService.getAll()
    }).subscribe({
      next: ({ departments, users }) => {
        const employees = users.filter(user => {
          if (user.roleId === 2) {
            return true;
          }
          if (user.roleName && (user.roleName === 'Employee' || user.roleName === 'EMPLOYEE')) {
            return true;
          }
          return false;
        });
        
        console.log('Department Management - Total users:', users.length);
        console.log('Department Management - Employees found:', employees.length);
        console.log('Department Management - Departments:', departments.map(d => ({ id: d.id, name: d.name })));
        console.log('Department Management - Employees:', employees.map(e => ({
          id: e.id,
          email: e.email,
          roleId: e.roleId,
          roleName: e.roleName,
          departmentId: e.departmentId,
          departmentName: e.departmentName
        })));
        
        this.departments = departments.map(dept => {
         
          const matchingEmployees = employees.filter(employee => {
            if (employee.departmentId !== null && employee.departmentId !== undefined && employee.departmentId !== 0) {
              return Number(employee.departmentId) === Number(dept.id);
            }
            
            if (employee.departmentName && dept.name) {
              return employee.departmentName.trim().toLowerCase() === dept.name.trim().toLowerCase();
            }
            
            return false;
          });
          
          const count = matchingEmployees.length;
          console.log(`Department "${dept.name}" (ID: ${dept.id}): ${count} employees`);
          if (matchingEmployees.length > 0) {
            console.log(`  Matched employees:`, matchingEmployees.map(e => e.email));
          }
          
          return {
            ...dept,
            employeeCount: count
          };
        });
        this.filteredDepartments = this.departments;
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error loading departments:', err);
        this.error = 'Failed to load departments';
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  onSearch(): void {
    if (!this.searchTerm.trim()) {
      this.filteredDepartments = this.departments;
      return;
    }

    const term = this.searchTerm.toLowerCase();
    this.filteredDepartments = this.departments.filter(dept =>
      dept.name.toLowerCase().includes(term)
    );
  }

  resetSearch(): void {
    this.searchTerm = '';
    this.filteredDepartments = this.departments;
  }

  openAddForm(): void {
    this.isEditMode = false;
    this.editingDepartment = null;
    this.departmentName = '';
    this.isActive = true;
    this.showForm = true;
    this.cdr.detectChanges();
  }

  refresh(): void {
    this.loadDepartments();
  }

  openEditForm(department: Department): void {
    this.isEditMode = true;
    this.editingDepartment = department;
    this.departmentName = department.name;
    this.isActive = department.isActive;
    this.showForm = true;
    this.cdr.detectChanges();
  }

  closeForm(): void {
    this.showForm = false;
    this.isEditMode = false;
    this.editingDepartment = null;
    this.departmentName = '';
    this.isActive = true;
  }

  onSubmit(): void {
    this.error = null;
    this.success = null;

    if (!this.departmentName.trim()) {
      this.error = 'Department name is required';
      return;
    }

    const currentUser = this.authService.getCurrentUser();
    const createdBy = currentUser?.userId || null;

    if (this.isEditMode && this.editingDepartment) {
      const updateDto: UpdateDepartment = {
        name: this.departmentName.trim(),
        isActive: this.isActive
      };

      this.departmentService.update(this.editingDepartment.id, updateDto).subscribe({
        next: () => {
          this.toastService.success('Department updated successfully');
          this.closeForm();
          this.loadDepartments();
        },
      error: (err) => {
        console.error('Error updating department:', err);
        this.toastService.error(err.error?.message || 'Failed to update department');
      }
      });
    } else {
      const createDto: CreateDepartment = {
        name: this.departmentName.trim(),
        createdBy: createdBy
      };

      this.departmentService.create(createDto).subscribe({
        next: () => {
          this.toastService.success('Department created successfully');
          this.closeForm();
          this.loadDepartments();
        },
      error: (err) => {
        console.error('Error creating department:', err);
        this.toastService.error(err.error?.message || 'Failed to create department');
      }
      });
    }
  }

  deleteDepartment(department: Department): void {
    this.departmentToDelete = department;
    this.showDeleteConfirmDialog = true;
    this.cdr.detectChanges();
  }

  confirmDelete(): void {
    if (!this.departmentToDelete || !this.departmentToDelete.id) return;

    this.departmentService.delete(this.departmentToDelete.id).subscribe({
      next: () => {
        this.toastService.success('Department deleted successfully');
        this.loadDepartments();
        setTimeout(() => {
          this.showDeleteConfirmDialog = false;
          this.departmentToDelete = null;
          this.cdr.detectChanges();
        }, 0);
      },
      error: (err) => {
        console.error('Error deleting department:', err);
        this.toastService.error(err.error?.message || 'Failed to delete department');
        setTimeout(() => {
          this.showDeleteConfirmDialog = false;
          this.departmentToDelete = null;
          this.cdr.detectChanges();
        }, 0);
      }
    });
  }

  cancelDelete(): void {
    setTimeout(() => {
      this.showDeleteConfirmDialog = false;
      this.departmentToDelete = null;
      this.cdr.detectChanges();
    }, 0);
  }

  toggleDepartmentStatus(department: Department): void {
    const updateDto: UpdateDepartment = {
      name: department.name,
      isActive: !department.isActive
    };

    this.departmentService.update(department.id, updateDto).subscribe({
      next: () => {
        department.isActive = !department.isActive;
        this.loadDepartments();
      },
      error: (err) => {
        console.error('Error updating department:', err);
        this.toastService.error('Failed to update department status');
      }
    });
  }
}

