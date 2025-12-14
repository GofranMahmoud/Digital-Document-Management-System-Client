import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { DepartmentService } from '../../../services/department.service';
import { Department, CreateDepartment, UpdateDepartment } from '../../../interfaces/department.interface';
import { AuthService } from '../../../services/auth.service';
import { ToastService } from '../../../services/toast.service';
import { BackButtonComponent } from '../../../shared/back-button/back-button.component';

@Component({
  selector: 'app-department-form-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, BackButtonComponent],
  templateUrl: './department-form-page.html',
  styleUrl: './department-form-page.css'
})
export class DepartmentFormPage implements OnInit {
  private departmentService = inject(DepartmentService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private authService = inject(AuthService);
  private toastService = inject(ToastService);

  departmentId: number | null = null;
  isEditMode = false;
  isLoading = false;
  isSaving = false;
  error: string | null = null;

  // Form fields
  departmentName: string = '';
  isActive: boolean = true;

  ngOnInit(): void {
    // Check if editing
    this.route.params.subscribe(params => {
      if (params['id']) {
        this.departmentId = +params['id'];
        this.isEditMode = true;
        this.loadDepartment();
      }
    });
  }

  loadDepartment(): void {
    if (!this.departmentId) return;

    this.isLoading = true;
    this.departmentService.getById(this.departmentId).subscribe({
      next: (department) => {
        this.departmentName = department.name;
        this.isActive = department.isActive;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Error loading department:', err);
        this.toastService.error('Failed to load department data');
        this.isLoading = false;
      }
    });
  }

  onSubmit(): void {
    this.error = null;

    if (!this.departmentName.trim()) {
      this.toastService.error('Department name is required');
      return;
    }

    this.isSaving = true;

    const currentUser = this.authService.getCurrentUser();
    const createdBy = currentUser?.userId || null;

    if (this.isEditMode && this.departmentId) {
      // Update
      const updateDto: UpdateDepartment = {
        name: this.departmentName.trim(),
        isActive: this.isActive
      };

      this.departmentService.update(this.departmentId, updateDto).subscribe({
        next: () => {
          this.toastService.success('Department updated successfully');
          this.isSaving = false;
          setTimeout(() => {
            this.router.navigate(['/admin/departments']);
          }, 1500);
        },
        error: (err) => {
          console.error('Error updating department:', err);
          this.toastService.error(err.error?.message || 'Failed to update department');
          this.isSaving = false;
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
          this.isSaving = false;
          setTimeout(() => {
            this.router.navigate(['/admin/departments']);
          }, 1500);
        },
        error: (err) => {
          console.error('Error creating department:', err);
          this.toastService.error(err.error?.message || 'Failed to create department');
          this.isSaving = false;
        }
      });
    }
  }

  cancel(): void {
    this.router.navigate(['/admin/departments']);
  }
}

