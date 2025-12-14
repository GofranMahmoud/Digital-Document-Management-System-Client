import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { EmployeeTaskService } from '../../../services/employee-task.service';
import { UserService } from '../../../services/user.service';
import { TaskTemplateService } from '../../../services/task-template.service';
import { CreateEmployeeTask, UpdateEmployeeTask } from '../../../interfaces/employeetask.interface';
import { Employee } from '../../../interfaces/employee.interface';
import { TaskTemplate } from '../../../interfaces/tasktemplate.interface';
import { TaskStatus } from '../../../interfaces/taskstatus.interface';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-task-form-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './task-form-page.html',
  styleUrl: './task-form-page.css'
})
export class TaskFormPage implements OnInit {
  private taskService = inject(EmployeeTaskService);
  private userService = inject(UserService);
  private templateService = inject(TaskTemplateService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private authService = inject(AuthService);

  taskId: number | null = null;
  isEditMode = false;
  isLoading = false;
  isSaving = false;
  error: string | null = null;
  success: string | null = null;

  // Form fields
  employeeId: number | null = null;
  taskTemplateId: number | null = null;
  title: string = '';
  description: string = '';
  dueDate: string = '';
  status: TaskStatus = TaskStatus.Pending;

  // Dropdowns
  employees: Employee[] = [];
  taskTemplates: TaskTemplate[] = [];
  statusOptions = [
    { value: TaskStatus.Pending, label: 'Pending' },
    { value: TaskStatus.InProgress, label: 'In Progress' },
    { value: TaskStatus.Completed, label: 'Completed' },
    { value: TaskStatus.Canceled, label: 'Canceled' }
  ];

  ngOnInit(): void {
    // Check if editing first
    this.route.params.subscribe(params => {
      if (params['id']) {
        this.taskId = +params['id'];
        this.isEditMode = true;
        this.loadTask();
      } else {
        // Only load data if not editing (or after task loads)
        this.loadEmployees();
        this.loadTaskTemplates();
      }
    });
  }

  loadEmployees(): void {
    this.userService.getAllEmployees().subscribe({
      next: (employees) => {
        this.employees = (employees || []).filter(emp => emp.isActive);
      },
      error: (err) => {
        console.error('Error loading employees:', err);
        this.employees = [];
        // Don't show error, just use empty array
      }
    });
  }

  loadTaskTemplates(): void {
    this.templateService.getActive().subscribe({
      next: (templates) => {
        this.taskTemplates = templates || [];
      },
      error: (err) => {
        console.error('Error loading task templates:', err);
        this.taskTemplates = [];
        // Don't show error, just use empty array
      }
    });
  }

  onTemplateChange(): void {
    if (this.taskTemplateId) {
      const template = this.taskTemplates.find(t => t.id === this.taskTemplateId);
      if (template) {
        this.title = template.name;
        this.description = template.description || '';
        
        // Set default due date if template has defaultDueDays
        if (template.defaultDueDays && !this.dueDate) {
          const dueDate = new Date();
          dueDate.setDate(dueDate.getDate() + template.defaultDueDays);
          this.dueDate = dueDate.toISOString().split('T')[0];
        }
      }
    }
  }

  loadTask(): void {
    if (!this.taskId) {
      this.isLoading = false;
      return;
    }

    this.isLoading = true;
    this.taskService.getById(this.taskId).subscribe({
      next: (task) => {
        this.employeeId = task.employeeId;
        this.taskTemplateId = task.taskTemplateId;
        this.title = task.title;
        this.description = task.description || '';
        this.dueDate = task.dueDate ? task.dueDate.split('T')[0] : '';
        this.status = task.status;
        this.isLoading = false;
        // Load employees and templates after task loads
        this.loadEmployees();
        this.loadTaskTemplates();
      },
      error: (err) => {
        console.error('Error loading task:', err);
        this.error = 'Failed to load task data';
        this.isLoading = false;
        // Still load employees and templates even if task fails
        this.loadEmployees();
        this.loadTaskTemplates();
      }
    });
  }

  onSubmit(): void {
    this.error = null;
    this.success = null;

    // Validation
    if (!this.employeeId || !this.taskTemplateId || !this.title) {
      this.error = 'Please fill in all required fields';
      return;
    }

    this.isSaving = true;

    if (this.isEditMode && this.taskId) {
      // Update existing task
      const updateDto: UpdateEmployeeTask = {
        title: this.title,
        description: this.description || null,
        status: this.status
      };

      this.taskService.update(this.taskId, updateDto).subscribe({
        next: () => {
          this.success = 'Task updated successfully';
          this.isSaving = false;
          setTimeout(() => {
            this.router.navigate(['/tasks']);
          }, 1500);
        },
        error: (err) => {
          console.error('Error updating task:', err);
          this.error = err.error?.message || 'Failed to update task';
          this.isSaving = false;
        }
      });
    } else {
      // Create new task
      const createDto: CreateEmployeeTask = {
        employeeId: this.employeeId!,
        taskTemplateId: this.taskTemplateId!,
        title: this.title,
        description: this.description || null,
        dueDate: this.dueDate || null
      };

      this.taskService.create(createDto).subscribe({
        next: () => {
          this.success = 'Task created successfully';
          this.isSaving = false;
          setTimeout(() => {
            this.router.navigate(['/tasks']);
          }, 1500);
        },
        error: (err) => {
          console.error('Error creating task:', err);
          this.error = err.error?.message || 'Failed to create task';
          this.isSaving = false;
        }
      });
    }
  }

  cancel(): void {
    this.router.navigate(['/tasks']);
  }
}
