import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { DocumentService } from '../../../services/document.service';
import { EmployeeTaskService } from '../../../services/employee-task.service';
import { AuthService } from '../../../services/auth.service';
import { Document } from '../../../interfaces/document.interface';
import { EmployeeTask } from '../../../interfaces/employeetask.interface';
import { LoadingSpinner } from '../../../shared/loading-spinner/loading-spinner';
import { BackButtonComponent } from '../../../shared/back-button/back-button.component';
import { ToastService } from '../../../services/toast.service';
import { finalize } from 'rxjs/operators';

@Component({
  selector: 'app-my-documents-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './my-documents-page.html',
  styleUrl: './my-documents-page.css'
})
export class MyDocumentsPage implements OnInit {
  private documentService = inject(DocumentService);
  private taskService = inject(EmployeeTaskService);
  private authService = inject(AuthService);
  private toastService = inject(ToastService);
  private cdr = inject(ChangeDetectorRef);

  documents: Document[] = [];
  tasks: EmployeeTask[] = [];
  isLoading = false;
  error: string | null = null;
  currentUserId: number | null = null;
  searchTerm: string = '';
  activeSearchTerm: string = '';
  selectedTaskId: number | null = null;

  ngOnInit(): void {
    const currentUser = this.authService.getCurrentUser();
    if (currentUser?.userId) {
      this.currentUserId = currentUser.userId;
      this.loadData();
    } else {
      this.error = 'User not found';
      this.isLoading = false;
    }
  }

  loadData(): void {
    if (!this.currentUserId) {
      this.isLoading = false;
      setTimeout(() => this.cdr.detectChanges(), 0);
      return;
    }

    this.isLoading = true;
    this.error = null;
    this.documents = []; 
    this.tasks = []; 
    setTimeout(() => this.cdr.detectChanges(), 0);

    this.taskService.getByEmployee(this.currentUserId)
      .pipe(
        finalize(() => {
          setTimeout(() => {
            this.isLoading = false;
            this.cdr.detectChanges();
          }, 0);
        })
      )
      .subscribe({
        next: (tasks: any) => {
          console.log('My Documents - Tasks response:', tasks);
          
          if (Array.isArray(tasks)) {
            this.tasks = tasks;
          } else if (tasks && typeof tasks === 'object') {
            if (Array.isArray(tasks.data)) {
              this.tasks = tasks.data;
            } else if (Array.isArray(tasks.items)) {
              this.tasks = tasks.items;
            } else if (Array.isArray(tasks.tasks)) {
              this.tasks = tasks.tasks;
            }
          }

          setTimeout(() => {
            this.cdr.detectChanges();
            this.loadDocuments();
          }, 0);
        },
        error: (err: any) => {
          console.error('My Documents - Failed to load tasks:', err);
          this.error = 'Failed to load tasks';
          this.isLoading = false;
          setTimeout(() => this.cdr.detectChanges(), 0);
        }
      });
  }

  loadDocuments(): void {
    if (this.tasks.length === 0) {
      this.isLoading = false;
      setTimeout(() => this.cdr.detectChanges(), 0);
      return;
    }

    this.documents = []; 
    let completedRequests = 0;
    const totalRequests = this.tasks.length;

    if (totalRequests === 0) {
      this.isLoading = false;
      setTimeout(() => this.cdr.detectChanges(), 0);
      return;
    }

    this.tasks.forEach((task: EmployeeTask) => {
      this.documentService.getByTask(task.id).subscribe({
        next: (docs: any) => {
          console.log(`My Documents - Documents for task ${task.id}:`, docs);
          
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

          docList.forEach(doc => {
            doc.employeeTaskTitle = task.title || 'Untitled Task';
          });

          this.documents = [...this.documents, ...docList];
          
          completedRequests++;
          if (completedRequests === totalRequests) {
            this.isLoading = false;
            setTimeout(() => {
              this.cdr.markForCheck();
              this.cdr.detectChanges();
            }, 0);
          }
        },
        error: (err: any) => {
          console.error(`My Documents - Failed to load documents for task ${task.id}:`, err);
          completedRequests++;
          if (completedRequests === totalRequests) {
            this.isLoading = false;
            setTimeout(() => this.cdr.detectChanges(), 0);
          }
        }
      });
    });
  }

  onSearch(): void {
    this.activeSearchTerm = this.searchTerm;
  }

  get filteredDocuments(): Document[] {
    let filtered = this.documents;

    if (this.activeSearchTerm) {
      const term = this.activeSearchTerm.toLowerCase();
      filtered = filtered.filter(doc =>
        doc.fileName.toLowerCase().includes(term) ||
        (doc.employeeTaskTitle?.toLowerCase() || '').includes(term)
      );
    }

    if (this.selectedTaskId) {
      filtered = filtered.filter(doc => doc.employeeTaskId === this.selectedTaskId);
    }

    return filtered;
  }

  get groupedDocuments(): { [taskId: number]: Document[] } {
    const grouped: { [taskId: number]: Document[] } = {};
    this.filteredDocuments.forEach(doc => {
      if (!grouped[doc.employeeTaskId]) {
        grouped[doc.employeeTaskId] = [];
      }
      grouped[doc.employeeTaskId].push(doc);
    });
    return grouped;
  }

  getTaskTitle(taskId: number): string {
    const task = this.tasks.find(t => t.id === taskId);
    return task?.title || 'Unknown Task';
  }

  getTaskKeys(): number[] {
    return Object.keys(this.groupedDocuments).map(key => Number(key));
  }

  async downloadDocument(doc: Document): Promise<void> {
    try {
      this.documentService.getPdfBlob(doc.id).subscribe({
        next: (blob: Blob) => {
          const url = window.URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = doc.fileName;
          document.body.appendChild(link);
          link.click();
          window.URL.revokeObjectURL(url);
          document.body.removeChild(link);
          this.toastService.success('Document downloaded successfully');
        },
        error: (err: any) => {
          console.error('Failed to download document:', err);
          this.toastService.error('Failed to download document');
        }
      });
    } catch (error) {
      console.error('Error downloading document:', error);
      this.toastService.error('Failed to download document');
    }
  }

  viewDocument(doc: Document): void {
    this.documentService.getPdfBlob(doc.id).subscribe({
      next: (blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        window.open(url, '_blank');
      },
      error: (err: any) => {
        console.error('Failed to view document:', err);
        this.toastService.error('Failed to open document');
      }
    });
  }

  clearFilters(): void {
    this.searchTerm = '';
    this.activeSearchTerm = '';
    this.selectedTaskId = null;
  }

  resetTaskSearch(): void {
    this.searchTerm = '';
    this.activeSearchTerm = '';
    this.selectedTaskId = null;
    this.loadData();
  }

}

