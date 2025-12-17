import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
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
import { ToastService } from '../../../services/toast.service';
import { tap, finalize } from 'rxjs/operators';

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
  private toastService = inject(ToastService);
  private cdr = inject(ChangeDetectorRef);

  taskId: number | null = null;
  isEditMode = false;
  isLoading = false;
  isSaving = false;
  error: string | null = null;
  success: string | null = null;

  employeeId: number | null = null;
  taskTemplateId: number | null = null;
  title: string = '';
  description: string = '';
  dueDate: string = '';
  status: TaskStatus = TaskStatus.Pending;

  employees: Employee[] = [];
  taskTemplates: TaskTemplate[] = [];
  isLoadingEmployees = true;
  isLoadingTemplates = true;
  statusOptions = [
    { value: TaskStatus.Pending, label: 'Pending' },
    { value: TaskStatus.InProgress, label: 'In Progress' },
    { value: TaskStatus.Completed, label: 'Completed' },
    { value: TaskStatus.Canceled, label: 'Canceled' }
  ];

  ngOnInit(): void {
    console.log('TaskFormPage - ngOnInit - Loading employees and templates');
    this.loadEmployees();
    this.loadTaskTemplates();

    this.route.params.subscribe(params => {
      if (params['id']) {
        this.taskId = +params['id'];
        this.isEditMode = true;
        console.log('TaskFormPage - Edit mode, loading task:', this.taskId);
        this.loadTask();
      } else {
        console.log('TaskFormPage - Create mode');
      }
    });
  }

  loadEmployees(): void {
    console.log('TaskFormPage - Loading employees...');
    this.isLoadingEmployees = true;
    this.employees = []; 
    this.cdr.detectChanges(); 
    
    this.userService.getAllEmployees()
      .pipe(
        tap(employees => console.log('TaskFormPage - Raw employees response:', employees)),
        finalize(() => {
          this.isLoadingEmployees = false;
          this.cdr.detectChanges(); 
          console.log('TaskFormPage - Employees loading complete. Count:', this.employees.length);
        })
      )
      .subscribe({
        next: (employees) => {
          console.log('TaskFormPage - Employees loaded:', employees?.length || 0);
          console.log('TaskFormPage - Employees data:', employees);
          
          if (Array.isArray(employees)) {
            this.employees = employees.filter(emp => emp.isActive !== false);
            console.log('TaskFormPage - Active employees after filter:', this.employees.length);
          } else {
            console.error('TaskFormPage - Employees response is not an array:', typeof employees);
            this.employees = [];
          }
          
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error('TaskFormPage - Error loading employees:', err);
          console.error('TaskFormPage - Error details:', JSON.stringify(err, null, 2));
          this.employees = [];
          this.toastService.error('Failed to load employees. Please refresh the page.');
          this.cdr.detectChanges();
        }
      });
  }

  loadTaskTemplates(): void {
    console.log('TaskFormPage - Loading task templates...');
    this.isLoadingTemplates = true;
    this.taskTemplates = []; 
    this.cdr.detectChanges(); 
    
    this.templateService.getActive()
      .pipe(
        tap(templates => console.log('TaskFormPage - Raw templates response:', templates)),
        finalize(() => {
          this.isLoadingTemplates = false;
          this.cdr.detectChanges(); 
          console.log('TaskFormPage - Templates loading complete. Count:', this.taskTemplates.length);
        })
      )
      .subscribe({
        next: (templates) => {
          console.log('TaskFormPage - Task templates loaded:', templates?.length || 0);
          console.log('TaskFormPage - Templates data:', templates);
          
          if (Array.isArray(templates)) {
            this.taskTemplates = templates;
          } else {
            console.error('TaskFormPage - Templates response is not an array:', typeof templates);
            this.taskTemplates = [];
          }
          
          this.cdr.detectChanges(); 
        },
        error: (err) => {
          console.error('TaskFormPage - Error loading task templates:', err);
          console.error('TaskFormPage - Error details:', JSON.stringify(err, null, 2));
          this.taskTemplates = [];
          this.toastService.error('Failed to load task templates. Please refresh the page.');
          this.cdr.detectChanges(); 
        }
      });
  }

  onTemplateChange(): void {
    if (this.taskTemplateId) {
      const template = this.taskTemplates.find(t => t.id === this.taskTemplateId);
      if (template) {
        this.title = template.name;
        this.description = template.description || '';
        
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
        console.log('TaskFormPage - Task loaded:', task);
        this.employeeId = task.employeeId;
        this.taskTemplateId = task.taskTemplateId;
        this.title = task.title;
        this.description = task.description || '';
        this.dueDate = task.dueDate ? task.dueDate.split('T')[0] : '';
        this.status = task.status;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('TaskFormPage - Error loading task:', err);
        this.error = 'Failed to load task data';
        this.isLoading = false;
      }
    });
  }

  onSubmit(): void {
    this.error = null;
    this.success = null;

    if (!this.employeeId || !this.taskTemplateId || !this.title) {
      this.error = 'Please fill in all required fields';
      return;
    }

    this.isSaving = true;

    if (this.isEditMode && this.taskId) {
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
