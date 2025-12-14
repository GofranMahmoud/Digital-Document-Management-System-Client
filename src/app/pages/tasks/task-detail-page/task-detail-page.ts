import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { EmployeeTaskService } from '../../../services/employee-task.service';
import { DocumentService } from '../../../services/document.service';
import { AuthService } from '../../../services/auth.service';
import { ToastService } from '../../../services/toast.service';
import { LoadingSpinner } from '../../../shared/loading-spinner/loading-spinner';
import { TaskStatusBadge } from '../../../components/tasks/task-status-badge/task-status-badge';
import { EmployeeTask } from '../../../interfaces/employeetask.interface';
import { Document } from '../../../interfaces/document.interface';
import { TaskStatus } from '../../../interfaces/taskstatus.interface';
import { UserRole } from '../../../interfaces/user.interface';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';

@Component({
  selector: 'app-task-detail-page',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    LoadingSpinner,
    TaskStatusBadge,
    DialogModule,
    ButtonModule
  ],
  templateUrl: './task-detail-page.html',
  styleUrl: './task-detail-page.css'
})
export class TaskDetailPage implements OnInit {
  private taskService = inject(EmployeeTaskService);
  private documentService = inject(DocumentService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private authService = inject(AuthService);
  private toastService = inject(ToastService);

  taskId: number | null = null;
  task: EmployeeTask | null = null;
  documents: Document[] = [];
  isLoading = false;
  isLoadingDocuments = false;
  error: string | null = null;

  // User role check
  isHR = false;
  isAdmin = false;
  isEmployee = false;
  currentUserId: number | null = null;

  // Document upload
  selectedFile: File | null = null;
  isUploading = false;
  showUploadDialog = false;

  // Complete/Reopen dialogs
  showCompleteDialog = false;
  completeNotes: string = '';
  showReopenDialog = false;
  reopenReason: string = '';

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

    this.taskService.getById(this.taskId).subscribe({
      next: (task: any) => {
        console.log('Task Detail - Raw response:', task);
        console.log('Task Detail - Response type:', typeof task);
        console.log('Task Detail - Is array?', Array.isArray(task));
        
        try {
          // Handle different response formats
          let taskData: EmployeeTask | null = null;
          
          if (Array.isArray(task)) {
            if (task.length > 0) {
              taskData = task[0];
              console.log('Task Detail - Using first element of array');
            } else {
              throw new Error('Task not found');
            }
          } else if (task && typeof task === 'object') {
            // Check for nested data property
            if (task.data && typeof task.data === 'object') {
              taskData = task.data;
              console.log('Task Detail - Using task.data');
            } 
            // Check if it's already a task object (has id and title)
            else if (task.id !== undefined && task.title !== undefined) {
              taskData = task;
              console.log('Task Detail - Using task directly');
            }
            // Try using the object as-is
            else {
              console.warn('Task Detail - Unexpected object structure:', Object.keys(task));
              taskData = task; // Try using it anyway
            }
          } else {
            console.error('Task Detail - Unexpected response type:', typeof task);
            throw new Error('Invalid response format');
          }

          if (taskData && taskData.id) {
            this.task = taskData;
            console.log('Task Detail - Task loaded successfully:', this.task);
            this.isLoading = false;
            this.loadDocuments();
          } else {
            console.error('Task Detail - Invalid task data:', taskData);
            throw new Error('Task data is invalid');
          }
        } catch (parseError: any) {
          console.error('Task Detail - Error parsing response:', parseError);
          this.error = parseError.message || 'Failed to parse task data';
          this.isLoading = false;
          this.toastService.error(this.error);
        }
      },
      error: (err: any) => {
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
        } else if (err.error?.message) {
          errorMessage = err.error.message;
        } else if (err.message) {
          errorMessage = err.message;
        }
        
        this.error = errorMessage;
        this.isLoading = false;
        this.toastService.error(errorMessage);
      }
    });
  }

  loadDocuments(): void {
    if (!this.taskId) return;

    this.isLoadingDocuments = true;
    this.documentService.getByTask(this.taskId).subscribe({
      next: (docs: any) => {
        console.log('Task Detail - Documents response:', docs);
        
        // Handle different response formats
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
        this.isLoadingDocuments = false;
      },
      error: (err: any) => {
        console.error('Task Detail - Error loading documents:', err);
        this.isLoadingDocuments = false;
        this.documents = [];
      }
    });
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
        // Reset file input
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
    if (!confirm('Are you sure you want to delete this task? This action cannot be undone.')) {
      return;
    }

    this.taskService.delete(this.taskId).subscribe({
      next: () => {
        this.toastService.success('Task deleted successfully');
        this.router.navigate(['/tasks']);
      },
      error: (err: any) => {
        console.error('Task Detail - Error deleting task:', err);
        this.toastService.error(err.error?.message || 'Failed to delete task');
      }
    });
  }

  downloadDocument(document: Document): void {
    this.documentService.getPdfBlob(document.id).subscribe({
      next: (blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = document.fileName || 'document.pdf';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
      },
      error: (err: any) => {
        console.error('Task Detail - Error downloading document:', err);
        this.toastService.error('Failed to download document');
      }
    });
  }

  isOverdue(): boolean {
    if (!this.task?.dueDate) return false;
    return new Date(this.task.dueDate) < new Date() && this.task.status !== TaskStatus.Completed;
  }

  canMarkComplete(): boolean {
    if (!this.task) return false;
    return this.task.status !== TaskStatus.Completed && this.task.status !== TaskStatus.Canceled;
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
    // Employees can upload if task is not completed or canceled
    if (this.isEmployee) {
      return this.task.status !== TaskStatus.Completed && this.task.status !== TaskStatus.Canceled;
    }
    // HR/Admin can always upload
    return true;
  }

  goBack(): void {
    this.router.navigate(['/tasks']);
  }

  // Expose TaskStatus enum to template
  TaskStatus = TaskStatus;
}
