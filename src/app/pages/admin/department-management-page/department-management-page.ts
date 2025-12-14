import { Component, OnInit, inject } from '@angular/core';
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

  departments: Department[] = [];
  filteredDepartments: Department[] = [];
  isLoading = false;
  error: string | null = null;
  success: string | null = null;

  // Form state
  showForm = false;
  isEditMode = false;
  editingDepartment: Department | null = null;

  // Form fields
  departmentName: string = '';
  isActive: boolean = true;

  // Search
  searchTerm: string = '';

  ngOnInit(): void {
    // Load data immediately on init
    this.loadDepartments();
  }

  loadDepartments(): void {
    this.isLoading = true;
    this.error = null;

    this.departmentService.getAll().subscribe({
      next: (departments) => {
        this.departments = departments;
        this.filteredDepartments = departments;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Error loading departments:', err);
        this.error = 'Failed to load departments';
        this.isLoading = false;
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
      // Update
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
      // Create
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
    if (!confirm(`Are you sure you want to delete department "${department.name}"?`)) return;

    this.departmentService.delete(department.id).subscribe({
      next: () => {
        this.toastService.success('Department deleted successfully');
        this.loadDepartments();
      },
      error: (err) => {
        console.error('Error deleting department:', err);
        this.toastService.error(err.error?.message || 'Failed to delete department');
      }
    });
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

