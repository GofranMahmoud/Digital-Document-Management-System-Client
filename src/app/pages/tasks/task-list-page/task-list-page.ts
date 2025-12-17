import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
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
import { finalize } from 'rxjs/operators';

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
  private cdr = inject(ChangeDetectorRef);
  toastService = inject(ToastService);
  router = inject(Router);

  taskTemplates: TaskTemplate[] = [];
  templateSearchTerm: string = '';
  activeTemplateSearchTerm: string = ''; 
  isLoadingTemplates = false;
  showTemplateDialog = false;
  selectedTemplate: TaskTemplate | null = null;
  
  showTaskDialog = false;
  selectedTask: EmployeeTask | null = null;

  tasks: EmployeeTask[] = [];
  searchFilter: EmployeeTaskSearchFilter = {
    pageNumber: 1,
    pageSize: 10
  };
  searchResult: SearchResult<EmployeeTask> | null = null;
  isLoading = false;
  error: string | null = null;

  selectedStatus: TaskStatus | null = null;
  selectedEmployeeId: number | null = null;
  searchTerm: string = '';
  activeSearchTerm: string = '';

  isHR = false;
  isAdmin = false;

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

      if (!this.isHR && !this.isAdmin && currentUser.userId) {
        this.selectedEmployeeId = currentUser.userId;
        console.log('Task List - Employee mode - selectedEmployeeId:', this.selectedEmployeeId);
      }
    }

    if (this.isHR || this.isAdmin) {
      this.loadTaskTemplates();
    }
    this.loadTasks();
  }

  loadTaskTemplates(): void {
    console.log('Task List - Loading task templates...');
    this.isLoadingTemplates = true;
    this.taskTemplates = [];
    this.cdr.detectChanges(); 
    
    this.taskTemplateService.getAll()
      .pipe(
        finalize(() => {
          this.isLoadingTemplates = false;
          this.cdr.detectChanges();
          console.log('Task List - Templates loading complete. Total:', this.taskTemplates.length);
        })
      )
      .subscribe({
        next: (templates: any) => {
          console.log('Task List - Templates response:', templates);
          console.log('Task List - Templates type:', typeof templates);
          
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
          this.cdr.detectChanges(); 
          console.log('Task List - Loaded templates:', this.taskTemplates.length);
        },
        error: (err: any) => {
          console.error('Task List - Failed to load templates:', err);
          console.error('Task List - Error details:', JSON.stringify(err, null, 2));
          this.taskTemplates = [];
          this.cdr.detectChanges(); 
        }
      });
  }

  get filteredTemplates(): TaskTemplate[] {
   
    if (!this.activeTemplateSearchTerm || this.activeTemplateSearchTerm.trim() === '') {
      return this.taskTemplates;
    }
    const term = this.activeTemplateSearchTerm.toLowerCase().trim();
    return this.taskTemplates.filter(template =>
      template.name.toLowerCase().includes(term) ||
      (template.description && template.description.toLowerCase().includes(term))
    );
  }

  onTemplateSearch(): void {
    this.activeTemplateSearchTerm = this.templateSearchTerm;
    this.cdr.detectChanges();
  }

  resetTemplateSearch(): void {
    this.templateSearchTerm = '';
    this.activeTemplateSearchTerm = ''; 
    this.cdr.detectChanges();
  }

  resetTaskSearch(): void {
    this.searchTerm = '';
    this.activeSearchTerm = ''; 
    this.searchFilter.pageNumber = 1;
    this.loadTasks();
  }

  showTemplateDetails(template: TaskTemplate): void {
    console.log('Task List - showTemplateDetails called with template:', template);
    this.selectedTemplate = { ...template };
    this.showTemplateDialog = true;
    this.cdr.detectChanges();
  }

  closeTemplateDialog(): void {
    this.showTemplateDialog = false;
    this.selectedTemplate = null;
    this.cdr.detectChanges();
  }

  showTaskDetails(task: EmployeeTask): void {
    if (!task) {
      this.toastService.error('Task data is missing');
      return;
    }
    console.log('Task List - Showing task details:', task);
    
    if (!this.isHR && !this.isAdmin) {
      this.router.navigate(['/tasks', task.id]);
      return;
    }
    
    this.selectedTask = { ...task };
    this.showTaskDialog = true;
    this.cdr.markForCheck();
    setTimeout(() => this.cdr.detectChanges(), 0);
  }

  closeTaskDialog(): void {
    this.showTaskDialog = false;
    this.selectedTask = null;
    this.cdr.detectChanges();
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
    console.log('Task List - loadTasks called');
    this.isLoading = true;
    this.error = null;
    this.tasks = []; 
    this.cdr.detectChanges(); 

    if (!this.isHR && !this.isAdmin && this.selectedEmployeeId) {
      console.log('Task List - Loading tasks for employee ID:', this.selectedEmployeeId);
      this.taskService.getByEmployee(this.selectedEmployeeId).subscribe({
        next: (tasks: any) => {
          console.log('Task List - Employee tasks raw response:', tasks);
          console.log('Task List - Response type:', typeof tasks);
          console.log('Task List - Is array?', Array.isArray(tasks));
          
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
          
          if (this.selectedStatus != null) {
            const beforeFilter = taskList.length;
            const statusValue = typeof this.selectedStatus === 'string' ? parseInt(this.selectedStatus, 10) : Number(this.selectedStatus);
            if (!isNaN(statusValue)) {
              taskList = taskList.filter(t => Number(t.status) === statusValue);
              console.log('Task List - Filtered by status:', beforeFilter, '->', taskList.length, 'Status:', statusValue);
            }
          }
          if (this.activeSearchTerm && this.activeSearchTerm.trim()) {
            const beforeFilter = taskList.length;
            const term = this.activeSearchTerm.toLowerCase().trim();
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
          this.cdr.detectChanges(); 
          console.log('Task List - Final loaded employee tasks:', this.tasks.length);
        },
        error: (err: any) => {
          console.error('Task List - getByEmployee error:', err);
          console.error('Task List - Error status:', err.status);
          console.error('Task List - Error message:', err.message);
          console.error('Task List - Error details:', JSON.stringify(err, null, 2));
          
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
                
                taskList = taskList.filter(t => t.employeeId === this.selectedEmployeeId);
                console.log('Task List - Filtered tasks for employee:', taskList.length);
                
                if (this.selectedStatus != null) {
                  const statusValue = typeof this.selectedStatus === 'string' ? parseInt(this.selectedStatus, 10) : Number(this.selectedStatus);
                  if (!isNaN(statusValue)) {
                    taskList = taskList.filter(t => Number(t.status) === statusValue);
                  }
                }
                if (this.activeSearchTerm && this.activeSearchTerm.trim()) {
                  const term = this.activeSearchTerm.toLowerCase().trim();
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
                this.cdr.detectChanges(); 
                console.log('Task List - Fallback loaded tasks:', this.tasks.length);
              },
              error: (fallbackErr: any) => {
                console.error('Task List - Fallback getAll also failed:', fallbackErr);
                this.error = fallbackErr.error?.message || fallbackErr.message || 'Failed to load tasks';
                this.isLoading = false;
                this.tasks = [];
                this.cdr.detectChanges(); 
              }
            });
          } else {
            this.error = err.error?.message || err.message || 'Failed to load tasks';
            this.isLoading = false;
            this.tasks = [];
            this.cdr.detectChanges(); 
          }
        }
      });
      return; 
    }
    else if (!this.activeSearchTerm && !this.selectedStatus && !this.selectedEmployeeId) {
      this.taskService.getAll().subscribe({
        next: (tasks: any) => {
          console.log('Task List - Raw getAll response:', tasks);
          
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
          this.cdr.detectChanges(); 
          console.log('Task List - Loaded tasks:', this.tasks.length);
        },
        error: (err: any) => {
          console.error('Task List - getAll error:', err);
          this.loadTasksWithSearch();
        }
      });
    } else {
      this.loadTasksWithSearch();
    }
  }

  loadTasksWithSearch(): void {
    console.log('Task List - loadTasksWithSearch called');
    this.isLoading = true;
    this.error = null;
    this.tasks = []; 
    this.cdr.detectChanges();
    
    let statusValue: TaskStatus | undefined = undefined;
    if (this.selectedStatus !== null && this.selectedStatus !== undefined) {
      if (typeof this.selectedStatus === 'string') {
        statusValue = parseInt(this.selectedStatus, 10) as TaskStatus;
      } else {
        statusValue = this.selectedStatus as TaskStatus;
      }
    }
    
    let employeeIdValue: number | undefined = undefined;
    if (this.selectedEmployeeId !== null && this.selectedEmployeeId !== undefined) {
      if (typeof this.selectedEmployeeId === 'string') {
        employeeIdValue = parseInt(this.selectedEmployeeId, 10);
      } else {
        employeeIdValue = this.selectedEmployeeId;
      }
    }
    
    this.searchFilter.pageNumber = this.searchFilter.pageNumber || 1;
    this.searchFilter.pageSize = this.searchFilter.pageSize || 10;
    this.searchFilter.searchTerm = this.activeSearchTerm?.trim() || undefined;
    this.searchFilter.status = statusValue;
    this.searchFilter.employeeId = employeeIdValue;
    
    const cleanFilter: any = {
      pageNumber: this.searchFilter.pageNumber,
      pageSize: this.searchFilter.pageSize
    };
    
    if (this.searchFilter.searchTerm) {
      cleanFilter.searchTerm = this.searchFilter.searchTerm;
    }
    if (this.searchFilter.status !== undefined && this.searchFilter.status !== null) {
      cleanFilter.status = Number(this.searchFilter.status); // Ensure it's a number
    }
    if (this.searchFilter.employeeId !== undefined && this.searchFilter.employeeId !== null) {
      cleanFilter.employeeId = Number(this.searchFilter.employeeId); // Ensure it's a number
    }

    console.log('Task List - Clean search filter:', cleanFilter);
    console.log('Task List - Status conversion:', {
      original: this.selectedStatus,
      originalType: typeof this.selectedStatus,
      converted: statusValue,
      finalValue: cleanFilter.status,
      finalType: typeof cleanFilter.status
    });

    this.taskService.search(cleanFilter)
      .pipe(
        finalize(() => {
          this.isLoading = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
      next: (result: any) => {
        console.log('Task List - Search response:', result);
        
        let taskList: EmployeeTask[] = [];
        if (result && typeof result === 'object') {
          if (Array.isArray(result.items)) {
            taskList = result.items;
            this.searchResult = result;
          } else if (Array.isArray(result.data)) {
            taskList = result.data;
            this.searchResult = {
              items: result.data,
              totalCount: result.totalCount || result.data.length,
              pageNumber: result.pageNumber || 1,
              pageSize: result.pageSize || 10,
              totalPages: result.totalPages || 1
            };
          } else if (Array.isArray(result)) {
            taskList = result;
            this.searchResult = {
              items: result,
              totalCount: result.length,
              pageNumber: 1,
              pageSize: result.length,
              totalPages: 1
            };
          }
        } else if (Array.isArray(result)) {
          taskList = result;
          this.searchResult = {
            items: result,
            totalCount: result.length,
            pageNumber: 1,
            pageSize: result.length,
            totalPages: 1
          };
        }
        
        this.tasks = [...taskList];
        this.error = null; 
        this.isLoading = false;
        this.cdr.markForCheck();
        this.cdr.detectChanges(); 
        console.log('Task List - Loaded tasks from search:', this.tasks.length);
      },
      error: (err: any) => {
        console.error('Task List - Search error:', err);
        console.error('Task List - Error status:', err.status);
        console.error('Task List - Error details:', JSON.stringify(err, null, 2));
        
        if (err.status === 405 || err.status === 404) {
          console.warn('Task List - Search endpoint not available, falling back to getAll with client-side filtering');
          this.error = null; 
          this.isLoading = true;
          this.cdr.detectChanges();
          
          this.taskService.getAll()
            .pipe(
              finalize(() => {
                this.isLoading = false;
                this.cdr.detectChanges();
              })
            )
            .subscribe({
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
                
                let filteredList = taskList;
                
                if (this.selectedEmployeeId) {
                  filteredList = filteredList.filter(t => t.employeeId === this.selectedEmployeeId);
                  console.log('Task List - Filtered by employee:', filteredList.length);
                }
                
                if (this.selectedStatus != null) {
                  const statusValue = typeof this.selectedStatus === 'string' ? parseInt(this.selectedStatus, 10) : Number(this.selectedStatus);
                  if (!isNaN(statusValue)) {
                    filteredList = filteredList.filter(t => Number(t.status) === statusValue);
                    console.log('Task List - Filtered by status:', filteredList.length);
                  }
                }
                
                if (this.activeSearchTerm && this.activeSearchTerm.trim()) {
                  const term = this.activeSearchTerm.toLowerCase().trim();
                  filteredList = filteredList.filter(t => 
                    t.title?.toLowerCase().includes(term) ||
                    t.description?.toLowerCase().includes(term)
                  );
                  console.log('Task List - Filtered by search term:', filteredList.length);
                }
                
                this.tasks = [...filteredList];
                this.searchResult = {
                  items: filteredList,
                  totalCount: filteredList.length,
                  pageNumber: 1,
                  pageSize: filteredList.length,
                  totalPages: 1
                };
                this.error = null;
                this.cdr.markForCheck();
                this.cdr.detectChanges();
                console.log('Task List - Fallback loaded and filtered:', this.tasks.length, 'tasks');
              },
              error: (fallbackErr: any) => {
                console.error('Task List - Fallback getAll also failed:', fallbackErr);
                let errorMsg = 'Failed to load tasks';
                if (fallbackErr?.status === 0) {
                  errorMsg = 'Cannot connect to server. Please check if the backend API is running.';
                } else if (fallbackErr?.status === 401) {
                  errorMsg = 'Unauthorized. Please log in again.';
                } else if (fallbackErr?.status === 403) {
                  errorMsg = 'Access denied. You do not have permission to view tasks.';
                } else if (fallbackErr?.error?.message) {
                  errorMsg = fallbackErr.error.message;
                } else if (fallbackErr?.message) {
                  errorMsg = fallbackErr.message;
                }
                this.error = errorMsg;
                this.tasks = [];
                this.searchResult = null;
                this.toastService.error(errorMsg);
                this.cdr.detectChanges();
              }
            });
        } else {
          let errorMsg = 'Failed to load tasks';
          if (err?.status === 0) {
            errorMsg = 'Cannot connect to server. Please check if the backend API is running.';
          } else if (err?.status === 401) {
            errorMsg = 'Unauthorized. Please log in again.';
          } else if (err?.status === 403) {
            errorMsg = 'Access denied. You do not have permission to view tasks.';
          } else if (err?.error?.message) {
            errorMsg = err.error.message;
          } else if (err?.message) {
            errorMsg = err.message;
          }
          this.error = errorMsg;
          this.tasks = [];
          this.searchResult = null;
          this.toastService.error(errorMsg);
          this.cdr.detectChanges();
        }
      }
    });
  }

  onSearch(): void {
    console.log('Task List - onSearch called');
    this.activeSearchTerm = this.searchTerm;
    this.searchFilter.pageNumber = 1;
    this.loadTasks();
  }

  onFilterChange(): void {
    console.log('Task List - onFilterChange called');
    console.log('Task List - Filter values:', {
      selectedStatus: this.selectedStatus,
      selectedStatusType: typeof this.selectedStatus,
      selectedEmployeeId: this.selectedEmployeeId,
      selectedEmployeeIdType: typeof this.selectedEmployeeId
    });
    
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
      this.error = null; 
      this.taskService.delete(id).subscribe({
        next: () => {
          this.error = null; 
          this.toastService.success('Task deleted successfully');
          this.loadTasks();
        },
        error: (err) => {
          console.error('Delete error:', err);
          const errorMessage = err.error?.message || err.message || 'Failed to delete task';
          
          setTimeout(() => {
            this.error = errorMessage;
            this.cdr.detectChanges();
          }, 0);
          
          this.toastService.error(errorMessage);
        }
      });
    }
  }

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
      this.error = null; 
      console.log('Task List - Completing task:', {
        taskId: this.completingTaskId,
        notes: this.completeNotes
      });
      
      this.taskService.markAsCompleted(this.completingTaskId, this.completeNotes || null).subscribe({
        next: () => {
          this.toastService.success('Task completed successfully');
          this.error = null; 
          this.loadTasks();
          this.closeCompleteDialog();
        },
        error: (err) => {
          console.error('Complete error - Full error object:', err);
          console.error('Complete error - Status:', err.status);
          console.error('Complete error - StatusText:', err.statusText);
          console.error('Complete error - Error body:', err.error);
          console.error('Complete error - URL:', err.url);
          
          let errorMessage = 'Failed to complete task';
          
          if (err.error) {
            if (typeof err.error === 'string') {
              errorMessage = err.error;
            } else if (err.error.message) {
              errorMessage = err.error.message;
            } else if (err.error.title) {
              errorMessage = err.error.title;
            } else if (err.error.error) {
              errorMessage = err.error.error;
            } else if (err.error.toString && err.error.toString() !== '[object Object]') {
              errorMessage = err.error.toString();
            }
          }
          
          if (errorMessage === 'Failed to complete task' && err.message) {
            errorMessage = err.message;
          }
          
          console.log('Complete error - Extracted message:', errorMessage);
          
          setTimeout(() => {
            this.error = errorMessage;
            this.cdr.detectChanges();
          }, 0);
          
          this.toastService.error(errorMessage);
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
      this.error = null;
      this.taskService.reopenTask(this.reopeningTaskId, this.reopenReason || null).subscribe({
        next: () => {
          this.toastService.success('Task reopened successfully');
          this.error = null; 
          this.loadTasks();
          this.closeReopenDialog();
        },
        error: (err) => {
          console.error('Reopen error:', err);
          const errorMessage = err.error?.message || err.message || 'Failed to reopen task';
          
          setTimeout(() => {
            this.error = errorMessage;
            this.cdr.detectChanges();
          }, 0);
          
          this.toastService.error(errorMessage);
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
