import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { EmployeeTaskService } from '../../../services/employee-task.service';
import { DocumentService } from '../../../services/document.service';
import { TaskTemplateService } from '../../../services/task-template.service';
import { AuthService } from '../../../services/auth.service';
import { ToastService } from '../../../services/toast.service';
import { LoadingSpinner } from '../../../shared/loading-spinner/loading-spinner';
import { EmployeeTask, UpdateEmployeeTask } from '../../../interfaces/employeetask.interface';
import { Document } from '../../../interfaces/document.interface';
import { TaskStatus } from '../../../interfaces/taskstatus.interface';
import { TaskTemplate } from '../../../interfaces/tasktemplate.interface';
import { UserRole } from '../../../interfaces/user.interface';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { timeout, catchError, throwError, finalize } from 'rxjs';

@Component({
  selector: 'app-task-detail-page',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    LoadingSpinner,
    DialogModule,
    ButtonModule
  ],
  templateUrl: './task-detail-page.html',
  styleUrl: './task-detail-page.css'
})
export class TaskDetailPage implements OnInit {
  private taskService = inject(EmployeeTaskService);
  private documentService = inject(DocumentService);
  private templateService = inject(TaskTemplateService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private authService = inject(AuthService);
  private toastService = inject(ToastService);
  private cdr = inject(ChangeDetectorRef);

  taskId: number | null = null;
  task: EmployeeTask | null = null;
  originalTask: EmployeeTask | null = null; 
  documents: Document[] = [];
  isLoading = false;
  isLoadingDocuments = false;
  error: string | null = null;
  isSaving = false;

  requiredDocumentCount: number | null = null;
  
  editTitle: string = '';
  editDescription: string = '';
  editDueDate: string = '';
  editStatus: TaskStatus = TaskStatus.Pending;
  
  statusOptions = [
    { label: 'Pending', value: TaskStatus.Pending },
    { label: 'In Progress', value: TaskStatus.InProgress },
    { label: 'Completed', value: TaskStatus.Completed },
    { label: 'Canceled', value: TaskStatus.Canceled },
    { label: 'Reopened', value: TaskStatus.Reopened }
  ];

  isHR = false;
  isAdmin = false;
  isEmployee = false;
  currentUserId: number | null = null;

  selectedFile: File | null = null;
  isUploading = false;
  showUploadDialog = false;

  showCompleteDialog = false;
  completeNotes: string = '';
  showReopenDialog = false;
  reopenReason: string = '';
  showDeleteConfirmDialog = false;
  documentToDelete: Document | null = null;
  taskToDelete: boolean = false;

  ngOnInit(): void {
    console.log('Task Detail - Component initialized');
    
    const currentUser = this.authService.getCurrentUser();
    console.log('Task Detail - Current user:', currentUser);
    
    if (currentUser) {
      this.isHR = currentUser.roleName === UserRole.HR;
      this.isAdmin = currentUser.roleName === UserRole.Admin;
      this.isEmployee = !this.isHR && !this.isAdmin;
      this.currentUserId = currentUser.userId || null;
      console.log('Task Detail - User role:', currentUser.roleName, 'isHR:', this.isHR, 'isAdmin:', this.isAdmin);
    }

    this.route.params.subscribe(params => {
      console.log('Task Detail - Route params:', params);
      if (params['id']) {
        this.taskId = +params['id'];
        console.log('Task Detail - Task ID from route:', this.taskId);
        this.loadTask();
      } else {
        console.error('Task Detail - No task ID in route params');
        this.error = 'No task ID provided';
        this.isLoading = false;
      }
    });
  }

  loadTask(): void {
    if (!this.taskId) {
      this.error = 'Invalid task ID';
      this.isLoading = false;
      return;
    }

    this.isLoading = true;
    this.error = null;
    console.log('Task Detail - Loading task with ID:', this.taskId);

    const safetyTimeout = setTimeout(() => {
      if (this.isLoading) {
        console.warn('Task Detail - Safety timeout triggered, clearing loading state');
        this.isLoading = false;
        if (!this.error) {
          this.error = 'Request timed out. Please try again.';
          this.toastService.error('Request timed out. Please try again.');
        }
      }
    }, 15000);

    this.taskService.getById(this.taskId)
      .pipe(
        timeout(50000), // 
        catchError((err: any) => {
          clearTimeout(safetyTimeout);
          if (err.name === 'TimeoutError' || err.message?.includes('timeout')) {
            console.error('Task Detail - Request timeout');
            return throwError(() => ({ 
              status: 408, 
              message: 'Request timed out. Please check your connection and try again.',
              error: { message: 'Request timed out' }
            }));
          }
          return throwError(() => err);
        }),
        finalize(() => {
          this.isLoading = false;
          this.cdr.detectChanges();
          console.log('Task Detail - Loading process finalized.');
        })
      )
      .subscribe({
        next: (task: any) => {
          clearTimeout(safetyTimeout);
          
          if (!task) {
            console.error('Task Detail - Empty or null response');
            this.error = 'Task not found or empty response';
            this.isLoading = false;
            this.toastService.error('Task not found');
            return;
          }
          
          console.log('Task Detail - Raw response:', task);
          console.log('Task Detail - Response type:', typeof task);
          console.log('Task Detail - Is array?', Array.isArray(task));
          
          try {
            let taskData: EmployeeTask | null = null;
            
            if (Array.isArray(task)) {
              if (task.length > 0) {
                taskData = task[0];
                console.log('Task Detail - Using first element of array');
              } else {
                throw new Error('Task not found');
              }
            } else if (task && typeof task === 'object') {
              if (task.data && typeof task.data === 'object') {
                taskData = task.data;
                console.log('Task Detail - Using task.data');
              } 
              else if (task.id !== undefined && task.title !== undefined) {
                taskData = task;
                console.log('Task Detail - Using task directly');
              }
              else {
                console.warn('Task Detail - Unexpected object structure:', Object.keys(task));
                taskData = task; 
              }
            } else {
              console.error('Task Detail - Unexpected response type:', typeof task);
              throw new Error('Invalid response format');
            }

            if (taskData && taskData.id) {
              this.task = taskData;
              if (this.task.taskTemplateId) {
                this.loadTemplateRules(this.task.taskTemplateId);
              }
              this.originalTask = { ...taskData };
              this.editTitle = taskData.title || '';
              this.editDescription = taskData.description || '';
              this.editDueDate = taskData.dueDate ? (taskData.dueDate.includes('T') ? taskData.dueDate.split('T')[0] : taskData.dueDate) : '';
              this.editStatus = taskData.status;
              console.log('Task Detail - Task loaded successfully:', this.task);
              this.isLoading = false;
              this.cdr.detectChanges();
              this.loadDocuments();
            } else {
              console.error('Task Detail - Invalid task data:', taskData);
              this.error = 'Task data is invalid or missing required fields';
              this.isLoading = false;
              this.cdr.detectChanges();
              this.toastService.error('Task data is invalid');
            }
          } catch (parseError: any) {
            console.error('Task Detail - Error parsing response:', parseError);
            const errorMsg = parseError.message || 'Failed to parse task data';
            this.error = errorMsg;
            this.isLoading = false;
            this.cdr.detectChanges();
            this.toastService.error(errorMsg);
          }
        },
        error: (err: any) => {
          clearTimeout(safetyTimeout);
          console.error('Task Detail - Error loading task:', err);
          console.error('Task Detail - Error status:', err.status);
          console.error('Task Detail - Error message:', err.message);
          console.error('Task Detail - Error details:', JSON.stringify(err, null, 2));
          
          let errorMessage = 'Failed to load task';
          if (err.status === 404) {
            errorMessage = 'Task not found';
          } else if (err.status === 401) {
            errorMessage = 'Unauthorized. Please log in again.';
          } else if (err.status === 403) {
            errorMessage = 'Access denied. You do not have permission to view this task.';
          } else if (err.status === 408) {
            errorMessage = 'Request timed out. Please check your connection and try again.';
          } else if (err.error?.message) {
            errorMessage = err.error.message;
          } else if (err.message) {
            errorMessage = err.message;
          }
          
          this.error = errorMessage;
          this.isLoading = false;
          this.cdr.detectChanges();
          this.toastService.error(errorMessage);
        }
      });
  }

  private loadTemplateRules(templateId: number): void {
    console.log('Task Detail - Loading template rules for template ID:', templateId);
    this.templateService.getById(templateId).subscribe({
      next: (template: any) => {
        try {
          let templateData: TaskTemplate | any = null;

          if (Array.isArray(template) && template.length > 0) {
            templateData = template[0];
          } else if (template && typeof template === 'object') {
            templateData = template.data && typeof template.data === 'object'
              ? template.data
              : template;
          }

          if (templateData) {
            const countRaw = (templateData as any).requiredDocumentCount;
            this.requiredDocumentCount = (countRaw !== undefined && countRaw !== null)
              ? Number(countRaw)
              : null;
            if (this.requiredDocumentCount !== null && this.requiredDocumentCount < 0) {
              this.requiredDocumentCount = 0;
            }
            console.log('Task Detail - requiredDocumentCount =', this.requiredDocumentCount);
          } else {
            console.warn('Task Detail - Template rules: no valid data found');
            this.requiredDocumentCount = null;
          }
        } catch (err) {
          console.error('Task Detail - Error parsing template rules:', err);
          this.requiredDocumentCount = null;
        } finally {
          this.cdr.detectChanges();
        }
      },
      error: (err: any) => {
        console.error('Task Detail - Error loading template rules:', err);
        this.requiredDocumentCount = null;
        this.cdr.detectChanges();
      }
    });
  }

  loadDocuments(): void {
    if (!this.taskId) return;

    this.isLoadingDocuments = true;
    this.documentService.getByTask(this.taskId)
      .pipe(
        finalize(() => {
          this.isLoadingDocuments = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: (docs: any) => {
          console.log('Task Detail - Documents response:', docs);
          
          let docList: Document[] = [];
          if (Array.isArray(docs)) {
            docList = docs;
          } else if (docs && typeof docs === 'object') {
            if (Array.isArray(docs.data)) {
              docList = docs.data;
            } else if (Array.isArray(docs.items)) {
              docList = docs.items;
            } else if (Array.isArray(docs.documents)) {
              docList = docs.documents;
            }
          }

          this.documents = docList;
          this.cdr.detectChanges();
        },
        error: (err: any) => {
          console.error('Task Detail - Error loading documents:', err);
          this.documents = [];
          this.cdr.detectChanges();
        }
      });
  }

  private getCurrentDocumentCount(): number {
    return this.documents ? this.documents.length : 0;
  }

  onFileSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      if (file.type !== 'application/pdf') {
        this.toastService.error('Only PDF files are allowed');
        return;
      }
      if (file.size > 10 * 1024 * 1024) { // 10MB limit
        this.toastService.error('File size must be less than 10MB');
        return;
      }
      this.selectedFile = file;
    }
  }

  uploadDocument(): void {
    if (!this.selectedFile || !this.taskId) {
      this.toastService.error('Please select a file');
      return;
    }

    this.isUploading = true;
    
    this.documentService.uploadPdf(this.taskId, this.selectedFile).subscribe({
      next: () => {
        this.toastService.success('Document uploaded successfully');
        this.isUploading = false;
        this.selectedFile = null;
        this.showUploadDialog = false;
        this.loadDocuments();
        const fileInput = document.getElementById('fileInput') as HTMLInputElement;
        if (fileInput) fileInput.value = '';
      },
      error: (err: any) => {
        console.error('Task Detail - Error uploading document:', err);
        this.toastService.error(err.error?.message || 'Failed to upload document');
        this.isUploading = false;
      }
    });
  }

  markAsCompleted(): void {
    if (!this.taskId) return;

    const docCount = this.getCurrentDocumentCount();
    if (this.requiredDocumentCount && this.requiredDocumentCount > 0) {
      if (docCount !== this.requiredDocumentCount) {
        this.toastService.error(
          `This task requires exactly ${this.requiredDocumentCount} document(s) to be uploaded before it can be completed. Currently uploaded: ${docCount}.`
        );
        return;
      }
    }

    this.taskService.markAsCompleted(this.taskId, this.completeNotes || null).subscribe({
      next: () => {
        this.toastService.success('Task marked as completed');
        this.showCompleteDialog = false;
        this.completeNotes = '';
        this.loadTask();
      },
      error: (err: any) => {
        console.error('Task Detail - Error completing task:', err);
        this.toastService.error(err.error?.message || 'Failed to complete task');
      }
    });
  }

  reopenTask(): void {
    if (!this.taskId) return;

    this.taskService.reopenTask(this.taskId, this.reopenReason || null).subscribe({
      next: () => {
        this.toastService.success('Task reopened successfully');
        this.showReopenDialog = false;
        this.reopenReason = '';
        this.loadTask();
      },
      error: (err: any) => {
        console.error('Task Detail - Error reopening task:', err);
        this.toastService.error(err.error?.message || 'Failed to reopen task');
      }
    });
  }

  deleteTask(): void {
    if (!this.taskId) return;
    this.taskToDelete = true;
    this.documentToDelete = null;
    this.showDeleteConfirmDialog = true;
  }

  viewDocument(doc: Document): void {
    this.documentService.getPdfBlob(doc.id).subscribe({
      next: (blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        window.open(url, '_blank');
        setTimeout(() => window.URL.revokeObjectURL(url), 100);
      },
      error: (err: any) => {
        console.error('Task Detail - Error viewing document:', err);
        this.toastService.error('Failed to open document');
      }
    });
  }

  downloadDocument(doc: Document): void {
    this.documentService.getPdfBlob(doc.id).subscribe({
      next: (blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        const link = window.document.createElement('a');
        link.href = url;
        link.download = doc.fileName || 'document.pdf';
        window.document.body.appendChild(link);
        link.click();
        window.document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
      },
      error: (err: any) => {
        console.error('Task Detail - Error downloading document:', err);
        this.toastService.error('Failed to download document');
      }
    });
  }

  deleteDocument(doc: Document): void {
    this.documentToDelete = doc;
    this.taskToDelete = false;
    this.showDeleteConfirmDialog = true;
  }

  confirmDelete(): void {
    if (this.taskToDelete && this.taskId) {
      this.taskService.delete(this.taskId).subscribe({
        next: () => {
          this.toastService.success('Task deleted successfully');
          this.router.navigate(['/tasks']);
        },
        error: (err: any) => {
          console.error('Task Detail - Error deleting task:', err);
          this.toastService.error(err.error?.message || 'Failed to delete task');
          setTimeout(() => {
            this.showDeleteConfirmDialog = false;
            this.taskToDelete = false;
            this.cdr.detectChanges();
          }, 0);
        }
      });
    } else if (this.documentToDelete) {
      this.documentService.delete(this.documentToDelete.id).subscribe({
        next: () => {
          this.toastService.success('Document deleted successfully');
          this.loadDocuments();
          setTimeout(() => {
            this.showDeleteConfirmDialog = false;
            this.documentToDelete = null;
            this.cdr.detectChanges();
          }, 0);
        },
        error: (err: any) => {
          console.error('Task Detail - Error deleting document:', err);
          if (err.status === 403) {
            this.toastService.error('You do not have permission to delete this document. Please ensure you own this document or contact HR/Admin.');
          } else {
            this.toastService.error(err.error?.message || 'Failed to delete document');
          }
          setTimeout(() => {
            this.showDeleteConfirmDialog = false;
            this.documentToDelete = null;
            this.cdr.detectChanges();
          }, 0);
        }
      });
    }
  }

  cancelDelete(): void {
    setTimeout(() => {
      this.showDeleteConfirmDialog = false;
      this.documentToDelete = null;
      this.taskToDelete = false;
      this.cdr.detectChanges();
    }, 0);
  }

  reuploadDocument(doc: Document): void {
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = '.pdf';
    fileInput.onchange = (event: any) => {
      const file = event.target.files[0];
      if (file) {
        this.isUploading = true;
        
        this.documentService.delete(doc.id).subscribe({
          next: () => {
            this.documentService.uploadPdf(this.taskId!, file).subscribe({
              next: () => {
                this.toastService.success('Document reuploaded successfully');
                this.isUploading = false;
                this.loadDocuments();
              },
              error: (uploadErr: any) => {
                console.error('Task Detail - Error uploading document after delete:', uploadErr);
                this.toastService.error(uploadErr.error?.message || 'Failed to upload new document');
                this.isUploading = false;
                this.loadDocuments(); 
              }
            });
          },
          error: (deleteErr: any) => {
            console.error('Task Detail - Error deleting old document:', deleteErr);
            if (deleteErr.status === 403) {
              this.toastService.error('You do not have permission to delete this document. Please ensure you own this document or contact HR/Admin.');
            } else {
              this.toastService.error(deleteErr.error?.message || 'Failed to delete old document');
            }
            this.isUploading = false;
          }
        });
      }
    };
    fileInput.click();
  }

  done(): void {
    console.log('Task Detail - Done button clicked (Employee)');
    this.router.navigate(['/tasks']);
  }

  isOverdue(): boolean {
    if (!this.task?.dueDate) return false;
    return new Date(this.task.dueDate) < new Date() && this.task.status !== TaskStatus.Completed;
  }

  canMarkComplete(): boolean {
    if (!this.task) return false;

    if (!(this.isHR || this.isAdmin)) return false;

    const docCount = this.getCurrentDocumentCount();

    if (this.requiredDocumentCount && this.requiredDocumentCount > 0) {
      if (docCount !== this.requiredDocumentCount) {
        return false;
      }
    }

    return this.task.status !== TaskStatus.Completed && this.task.status !== TaskStatus.Canceled;
  }

  canEmployeeDone(): boolean {
    if (!this.isEmployee) return true;

    const docCount = this.getCurrentDocumentCount();

    if (this.requiredDocumentCount && this.requiredDocumentCount > 0) {
      return docCount === this.requiredDocumentCount;
    }

    return true;
  }

  canReopen(): boolean {
    if (!this.task) return false;
    return (this.task.status === TaskStatus.Completed || this.task.status === TaskStatus.Reopened) && (this.isHR || this.isAdmin);
  }

  canEdit(): boolean {
    return this.isHR || this.isAdmin;
  }

  canDelete(): boolean {
    return this.isHR || this.isAdmin;
  }

  canUploadDocument(): boolean {
    if (!this.task) return false;
  
    if (this.isEmployee) {
      return this.task.status !== TaskStatus.Completed && this.task.status !== TaskStatus.Canceled;
    }
    return false;
  }

  goBack(): void {
    this.router.navigate(['/tasks']);
  }

  cancel(): void {
    console.log('Task Detail - Cancel button clicked');
    this.router.navigate(['/tasks']);
  }

  updateTask(): void {
    console.log('Task Detail - Update button clicked');
    console.log('Task Detail - Current form values:', {
      editTitle: this.editTitle,
      editDescription: this.editDescription,
      editDueDate: this.editDueDate,
      editStatus: this.editStatus
    });
    
    if (!this.taskId || !this.task) {
      console.error('Task Detail - Invalid task data:', { taskId: this.taskId, task: this.task });
      this.toastService.error('Invalid task data');
      return;
    }

    if (!this.editTitle || this.editTitle.trim() === '') {
      console.error('Task Detail - Task title is required');
      this.toastService.error('Task title is required');
      return;
    }

    this.isSaving = true;
    this.error = null;
    console.log('Task Detail - Starting task update...');

    const currentUser = this.authService.getCurrentUser();
    const userId = currentUser?.userId || null;

    let formattedDueDate: string | null = null;
    if (this.editDueDate && this.editDueDate.trim()) {
      formattedDueDate = this.editDueDate;
      if (formattedDueDate.includes('/')) {
        const parts = formattedDueDate.split('/');
        if (parts.length === 3) {
          if (parseInt(parts[0]) > 12) { // DD/MM/YYYY
            formattedDueDate = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
          } else { // MM/DD/YYYY
            formattedDueDate = `${parts[2]}-${parts[0].padStart(2, '0')}-${parts[1].padStart(2, '0')}`;
          }
        }
      } else if (!formattedDueDate.match(/^\d{4}-\d{2}-\d{2}$/)) {
        const date = new Date(formattedDueDate);
        if (!isNaN(date.getTime())) {
          formattedDueDate = date.toISOString().split('T')[0];
        }
      }
    }

    const updateDto: UpdateEmployeeTask = {
      title: this.editTitle.trim(),
      description: this.editDescription?.trim() || null,
      status: this.editStatus,
      dueDate: formattedDueDate,
      updatedBy: userId
    };

    this.taskService.update(this.taskId, updateDto).subscribe({
      next: (updatedTask: any) => {
        console.log('Task Detail - Task updated successfully:', updatedTask);
        
        let taskData: EmployeeTask | null = null;
        if (Array.isArray(updatedTask)) {
          taskData = updatedTask[0];
        } else if (updatedTask && typeof updatedTask === 'object') {
          if (updatedTask.data && typeof updatedTask.data === 'object') {
            taskData = updatedTask.data;
          } else if (updatedTask.id !== undefined) {
            taskData = updatedTask;
          }
        }

        if (taskData) {
          this.task = taskData;
          this.originalTask = { ...taskData };
          this.toastService.success('Task updated successfully');
        } else {
          this.loadTask();
          this.toastService.success('Task updated successfully');
        }
        
        this.isSaving = false;
        this.cdr.detectChanges();
        
        setTimeout(() => {
          this.router.navigate(['/tasks']);
        }, 1500);
      },
      error: (err: any) => {
        console.error('Task Detail - Error updating task:', err);
        const errorMsg = err.error?.message || 'Failed to update task';
        this.error = errorMsg;
        this.toastService.error(errorMsg);
        this.isSaving = false;
        this.cdr.detectChanges();
      }
    });
  }

  // Expose TaskStatus enum to template
  TaskStatus = TaskStatus;
}
