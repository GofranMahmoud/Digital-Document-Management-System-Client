import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { EmployeeTaskService } from '../../../services/employee-task.service';
import { UserService } from '../../../services/user.service';
import { TaskTemplateService } from '../../../services/task-template.service';
import { EmployeeTask } from '../../../interfaces/employeetask.interface';
import { TaskTemplate } from '../../../interfaces/tasktemplate.interface';
import { TaskStatus } from '../../../interfaces/taskstatus.interface';
import { EmployeeTaskSearchFilter, SearchResult } from '../../../interfaces/search-filter.interface';
import { LoadingSpinner } from '../../../shared/loading-spinner/loading-spinner';
import { TaskStatusBadge } from '../../../components/tasks/task-status-badge/task-status-badge';
import { AuthService } from '../../../services/auth.service';
import { UserRole } from '../../../interfaces/user.interface';
import { ToastService } from '../../../services/toast.service';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';

@Component({
  selector: 'app-task-list-page',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    LoadingSpinner,
    TaskStatusBadge,
    DialogModule,
    ButtonModule
  ],
  templateUrl: './task-list-page.html',
  styleUrl: './task-list-page.css'
})
export class TaskListPage implements OnInit {
  private taskService = inject(EmployeeTaskService);
  private userService = inject(UserService);
  private taskTemplateService = inject(TaskTemplateService);
  private authService = inject(AuthService);
  toastService = inject(ToastService);

  // Task Templates
  taskTemplates: TaskTemplate[] = [];
  templateSearchTerm: string = '';
  isLoadingTemplates = false;

  // Tasks
  tasks: EmployeeTask[] = [];
  searchFilter: EmployeeTaskSearchFilter = {
    pageNumber: 1,
    pageSize: 10
  };
  searchResult: SearchResult<EmployeeTask> | null = null;
  isLoading = false;
  error: string | null = null;

  // Filter states
  selectedStatus: TaskStatus | null = null;
  selectedEmployeeId: number | null = null;
  searchTerm: string = '';

  // User role check
  isHR = false;
  isAdmin = false;
task: any;

  ngOnInit(): void {
    const currentUser = this.authService.getCurrentUser();
    console.log('Task List - Current user:', currentUser);
    
    if (currentUser) {
      this.isHR = currentUser.roleName === UserRole.HR;
      this.isAdmin = currentUser.roleName === UserRole.Admin;

      console.log('Task List - User role:', currentUser.roleName);
      console.log('Task List - Is HR:', this.isHR);
      console.log('Task List - Is Admin:', this.isAdmin);
      console.log('Task List - User ID:', currentUser.userId);

      // If employee, only show their tasks
      if (!this.isHR && !this.isAdmin && currentUser.userId) {
        this.selectedEmployeeId = currentUser.userId;
        console.log('Task List - Employee mode - selectedEmployeeId:', this.selectedEmployeeId);
      }
    }

    // Load task templates if HR or Admin
    if (this.isHR || this.isAdmin) {
      this.loadTaskTemplates();
    }
    this.loadTasks();
  }

  loadTaskTemplates(): void {
    this.isLoadingTemplates = true;
    this.taskTemplateService.getAll().subscribe({
      next: (templates: any) => {
        console.log('Task List - Templates response:', templates);
        
        // Handle different response formats
        let templateList: TaskTemplate[] = [];
        if (Array.isArray(templates)) {
          templateList = templates;
        } else if (templates && typeof templates === 'object') {
          if (Array.isArray(templates.data)) {
            templateList = templates.data;
          } else if (Array.isArray(templates.items)) {
            templateList = templates.items;
          } else if (Array.isArray(templates.result)) {
            templateList = templates.result;
          }
        }
        
        this.taskTemplates = templateList;
        this.isLoadingTemplates = false;
        console.log('Task List - Loaded templates:', this.taskTemplates.length);
      },
      error: (err: any) => {
        console.error('Task List - Failed to load templates:', err);
        this.isLoadingTemplates = false;
        this.taskTemplates = [];
      }
    });
  }

  get filteredTemplates(): TaskTemplate[] {
    if (!this.templateSearchTerm) {
      return this.taskTemplates;
    }
    const term = this.templateSearchTerm.toLowerCase();
    return this.taskTemplates.filter(template =>
      template.name.toLowerCase().includes(term) ||
      (template.description && template.description.toLowerCase().includes(term))
    );
  }

  deleteTemplate(id: number): void {
    if (window.confirm('Are you sure you want to delete this task template?')) {
      this.taskTemplateService.delete(id).subscribe({
        next: () => {
          this.toastService.success('Task template deleted successfully');
          this.loadTaskTemplates();
        },
        error: (err: any) => {
          console.error('Failed to delete template:', err);
          this.toastService.error('Failed to delete task template');
        }
      });
    }
  }

  loadTasks(): void {
    this.isLoading = true;
    this.error = null;

    // For employees, use getByEmployee() directly
    if (!this.isHR && !this.isAdmin && this.selectedEmployeeId) {
      console.log('Task List - Loading tasks for employee ID:', this.selectedEmployeeId);
      this.taskService.getByEmployee(this.selectedEmployeeId).subscribe({
        next: (tasks: any) => {
          console.log('Task List - Employee tasks raw response:', tasks);
          console.log('Task List - Response type:', typeof tasks);
          console.log('Task List - Is array?', Array.isArray(tasks));
          
          // Handle different response formats
          let taskList: EmployeeTask[] = [];
          if (Array.isArray(tasks)) {
            taskList = tasks;
            console.log('Task List - Using array directly, length:', taskList.length);
          } else if (tasks && typeof tasks === 'object') {
            if (Array.isArray(tasks.data)) {
              taskList = tasks.data;
              console.log('Task List - Using tasks.data, length:', taskList.length);
            } else if (Array.isArray(tasks.items)) {
              taskList = tasks.items;
              console.log('Task List - Using tasks.items, length:', taskList.length);
            } else if (Array.isArray(tasks.result)) {
              taskList = tasks.result;
              console.log('Task List - Using tasks.result, length:', taskList.length);
            } else if (Array.isArray(tasks.tasks)) {
              taskList = tasks.tasks;
              console.log('Task List - Using tasks.tasks, length:', taskList.length);
            } else {
              console.warn('Task List - Unexpected response structure:', Object.keys(tasks));
              // Try to find any array property
              for (const key in tasks) {
                if (Array.isArray(tasks[key])) {
                  taskList = tasks[key];
                  console.log('Task List - Found array in property:', key, 'length:', taskList.length);
                  break;
                }
              }
            }
          }
          
          console.log('Task List - Final taskList before filtering:', taskList.length);
          console.log('Task List - Sample task:', taskList.length > 0 ? taskList[0] : 'none');
          
          // Apply client-side filtering for employees
          if (this.selectedStatus) {
            const beforeFilter = taskList.length;
            taskList = taskList.filter(t => t.status === this.selectedStatus);
            console.log('Task List - Filtered by status:', beforeFilter, '->', taskList.length);
          }
          if (this.searchTerm) {
            const beforeFilter = taskList.length;
            const term = this.searchTerm.toLowerCase();
            taskList = taskList.filter(t => 
              t.title?.toLowerCase().includes(term) ||
              t.description?.toLowerCase().includes(term)
            );
            console.log('Task List - Filtered by search term:', beforeFilter, '->', taskList.length);
          }
          
          this.tasks = taskList;
          this.searchResult = {
            items: taskList,
            totalCount: taskList.length,
            pageNumber: 1,
            pageSize: taskList.length,
            totalPages: 1
          };
          this.isLoading = false;
          console.log('Task List - Final loaded employee tasks:', this.tasks.length);
        },
        error: (err: any) => {
          console.error('Task List - getByEmployee error:', err);
          console.error('Task List - Error status:', err.status);
          console.error('Task List - Error message:', err.message);
          console.error('Task List - Error details:', JSON.stringify(err, null, 2));
          
          // Fallback: Try getAll() and filter client-side
          if (err.status === 404 || err.status === 405) {
            console.warn('Task List - getByEmployee failed, trying getAll() with client-side filter');
            this.taskService.getAll().subscribe({
              next: (allTasks: any) => {
                console.log('Task List - Fallback getAll response:', allTasks);
                
                let taskList: EmployeeTask[] = [];
                if (Array.isArray(allTasks)) {
                  taskList = allTasks;
                } else if (allTasks && typeof allTasks === 'object') {
                  if (Array.isArray(allTasks.data)) {
                    taskList = allTasks.data;
                  } else if (Array.isArray(allTasks.items)) {
                    taskList = allTasks.items;
                  } else if (Array.isArray(allTasks.result)) {
                    taskList = allTasks.result;
                  }
                }
                
                // Filter to only this employee's tasks
                taskList = taskList.filter(t => t.employeeId === this.selectedEmployeeId);
                console.log('Task List - Filtered tasks for employee:', taskList.length);
                
                // Apply additional filters
                if (this.selectedStatus) {
                  taskList = taskList.filter(t => t.status === this.selectedStatus);
                }
                if (this.searchTerm) {
                  const term = this.searchTerm.toLowerCase();
                  taskList = taskList.filter(t => 
                    t.title?.toLowerCase().includes(term) ||
                    t.description?.toLowerCase().includes(term)
                  );
                }
                
                this.tasks = taskList;
                this.searchResult = {
                  items: taskList,
                  totalCount: taskList.length,
                  pageNumber: 1,
                  pageSize: taskList.length,
                  totalPages: 1
                };
                this.isLoading = false;
                console.log('Task List - Fallback loaded tasks:', this.tasks.length);
              },
              error: (fallbackErr: any) => {
                console.error('Task List - Fallback getAll also failed:', fallbackErr);
                this.error = fallbackErr.error?.message || fallbackErr.message || 'Failed to load tasks';
                this.isLoading = false;
                this.tasks = [];
              }
            });
          } else {
            this.error = err.error?.message || err.message || 'Failed to load tasks';
            this.isLoading = false;
            this.tasks = [];
          }
        }
      });
      return; // Exit early for employees
    }
    // For HR/Admin, if no filters are applied, use getAll() for better performance
    else if (!this.searchTerm && !this.selectedStatus && !this.selectedEmployeeId) {
      this.taskService.getAll().subscribe({
        next: (tasks: any) => {
          console.log('Task List - Raw getAll response:', tasks);
          
          // Handle different response formats
          let taskList: EmployeeTask[] = [];
          if (Array.isArray(tasks)) {
            taskList = tasks;
          } else if (tasks && typeof tasks === 'object') {
            if (Array.isArray(tasks.data)) {
              taskList = tasks.data;
            } else if (Array.isArray(tasks.items)) {
              taskList = tasks.items;
            } else if (Array.isArray(tasks.result)) {
              taskList = tasks.result;
            }
          }
          
          this.tasks = taskList;
          this.searchResult = {
            items: taskList,
            totalCount: taskList.length,
            pageNumber: 1,
            pageSize: taskList.length,
            totalPages: 1
          };
          this.isLoading = false;
          console.log('Task List - Loaded tasks:', this.tasks.length);
        },
        error: (err: any) => {
          console.error('Task List - getAll error:', err);
          // Fallback to search if getAll fails
          this.loadTasksWithSearch();
        }
      });
    } else {
      // Use search when filters are applied (HR/Admin only)
      this.loadTasksWithSearch();
    }
  }

  loadTasksWithSearch(): void {
    // Apply filters
    this.searchFilter.searchTerm = this.searchTerm || undefined;
    this.searchFilter.status = this.selectedStatus || undefined;
    this.searchFilter.employeeId = this.selectedEmployeeId || undefined;

    this.taskService.search(this.searchFilter).subscribe({
      next: (result: any) => {
        console.log('Task List - Search response:', result);
        
        // Handle different response formats
        if (result && typeof result === 'object') {
          if (Array.isArray(result.items)) {
            this.searchResult = result;
            this.tasks = result.items;
          } else if (Array.isArray(result.data)) {
            this.tasks = result.data;
            this.searchResult = {
              items: result.data,
              totalCount: result.totalCount || result.data.length,
              pageNumber: result.pageNumber || 1,
              pageSize: result.pageSize || 10,
              totalPages: result.totalPages || 1
            };
          } else if (Array.isArray(result)) {
            this.tasks = result;
            this.searchResult = {
              items: result,
              totalCount: result.length,
              pageNumber: 1,
              pageSize: result.length,
              totalPages: 1
            };
          } else {
            this.tasks = [];
          }
        } else if (Array.isArray(result)) {
          this.tasks = result;
          this.searchResult = {
            items: result,
            totalCount: result.length,
            pageNumber: 1,
            pageSize: result.length,
            totalPages: 1
          };
        } else {
          this.tasks = [];
        }
        
        this.isLoading = false;
        console.log('Task List - Loaded tasks from search:', this.tasks.length);
      },
      error: (err: any) => {
        this.error = 'Failed to load tasks';
        console.error('Task list error:', err);
        this.isLoading = false;
        this.tasks = [];
      }
    });
  }

  onSearch(): void {
    this.searchFilter.pageNumber = 1;
    this.loadTasks();
  }

  onFilterChange(): void {
    this.searchFilter.pageNumber = 1;
    this.loadTasks();
  }

  clearFilters(): void {
    this.searchTerm = '';
    this.selectedStatus = null;
    if (this.isHR || this.isAdmin) {
      this.selectedEmployeeId = null;
    }
    this.searchFilter.pageNumber = 1;
    this.loadTasks();
  }

  onPageChange(page: number): void {
    this.searchFilter.pageNumber = page;
    this.loadTasks();
  }

  deleteTask(id: number): void {
    if (confirm('Are you sure you want to delete this task?')) {
      this.taskService.delete(id).subscribe({
        next: () => this.loadTasks(),
        error: (err) => {
          this.error = 'Failed to delete task';
          console.error('Delete error:', err);
        }
      });
    }
  }

  // Complete Task Dialog
  showCompleteDialog = false;
  completingTaskId: number | null = null;
  completeNotes: string = '';

  markAsCompleted(id: number): void {
    this.completingTaskId = id;
    this.completeNotes = '';
    this.showCompleteDialog = true;
  }

  confirmCompleteTask(): void {
    if (this.completingTaskId) {
      this.taskService.markAsCompleted(this.completingTaskId, this.completeNotes || null).subscribe({
        next: () => {
          this.toastService.success('Task completed successfully');
          this.loadTasks();
          this.closeCompleteDialog();
        },
        error: (err) => {
          this.error = 'Failed to complete task';
          this.toastService.error('Failed to complete task');
          console.error('Complete error:', err);
          this.closeCompleteDialog();
        }
      });
    }
  }

  closeCompleteDialog(): void {
    this.showCompleteDialog = false;
    this.completingTaskId = null;
    this.completeNotes = '';
  }

  // Reopen Task Dialog
  showReopenDialog = false;
  reopeningTaskId: number | null = null;
  reopenReason: string = '';

  reopenTask(id: number): void {
    this.reopeningTaskId = id;
    this.reopenReason = '';
    this.showReopenDialog = true;
  }

  confirmReopenTask(): void {
    if (this.reopeningTaskId) {
      this.taskService.reopenTask(this.reopeningTaskId, this.reopenReason || null).subscribe({
        next: () => {
          this.toastService.success('Task reopened successfully');
          this.loadTasks();
          this.closeReopenDialog();
        },
        error: (err) => {
          this.error = 'Failed to reopen task';
          this.toastService.error('Failed to reopen task');
          console.error('Reopen error:', err);
          this.closeReopenDialog();
        }
      });
    }
  }

  closeReopenDialog(): void {
    this.showReopenDialog = false;
    this.reopeningTaskId = null;
    this.reopenReason = '';
  }

  isOverdue(task: EmployeeTask): boolean {
    if (!task.dueDate) return false;
    return new Date(task.dueDate) < new Date() && task.status !== TaskStatus.Completed;
  }

  get totalPages(): number {
    return this.searchResult?.totalPages || 0;
  }

  get currentPage(): number {
    return this.searchFilter.pageNumber || 1;
  }
}
