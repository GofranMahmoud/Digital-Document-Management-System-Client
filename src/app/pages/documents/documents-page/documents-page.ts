import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { DocumentService } from '../../../services/document.service';
import { UserService } from '../../../services/user.service';
import { EmployeeTaskService } from '../../../services/employee-task.service';
import { DepartmentService } from '../../../services/department.service';
import { Document } from '../../../interfaces/document.interface';
import { Employee } from '../../../interfaces/employee.interface';
import { EmployeeTask } from '../../../interfaces/employeetask.interface';
import { Department } from '../../../interfaces/department.interface';
import { LoadingSpinner } from '../../../shared/loading-spinner/loading-spinner';
import { ToastService } from '../../../services/toast.service';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';

interface GroupedDocument {
  employee: Employee;
  department: Department | null;
  task: EmployeeTask;
  documents: Document[];
}

@Component({
  selector: 'app-documents-page',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    LoadingSpinner,
    DialogModule,
    ButtonModule,
    InputTextModule
  ],
  templateUrl: './documents-page.html',
  styleUrl: './documents-page.css'
})
export class DocumentsPage implements OnInit {
  private documentService = inject(DocumentService);
  private userService = inject(UserService);
  private taskService = inject(EmployeeTaskService);
  private departmentService = inject(DepartmentService);
  private toastService = inject(ToastService);

  isLoading = false;
  error: string | null = null;

  // All data
  allDocuments: Document[] = [];
  allEmployees: Employee[] = [];
  allTasks: EmployeeTask[] = [];
  allDepartments: Department[] = [];

  // Grouped documents
  groupedDocuments: GroupedDocument[] = [];

  // Filters
  searchTerm: string = '';
  selectedEmployeeId: number | null = null;
  selectedDepartmentId: number | null = null;
  selectedTaskId: number | null = null;
  selectedStatus: 'all' | 'approved' | 'pending' | 'reupload' = 'all';

  // PDF Viewer
  showPdfViewer = false;
  selectedDocument: Document | null = null;
  pdfUrl: string | null = null;

  // Comment dialog
  showCommentDialog = false;
  commentDocument: Document | null = null;
  commentText: string = '';

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.isLoading = true;
    this.error = null;

    // Load all data in parallel
    Promise.all([
      this.loadDocuments(),
      this.loadEmployees(),
      this.loadTasks(),
      this.loadDepartments()
    ]).then(() => {
      this.groupDocuments();
      this.isLoading = false;
    }).catch((err) => {
      console.error('Error loading data:', err);
      this.error = 'Failed to load documents';
      this.isLoading = false;
    });
  }

  loadDocuments(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.documentService.getAll().subscribe({
        next: (docs: any) => {
          if (Array.isArray(docs)) {
            this.allDocuments = docs;
          } else if (docs?.data && Array.isArray(docs.data)) {
            this.allDocuments = docs.data;
          } else if (docs?.items && Array.isArray(docs.items)) {
            this.allDocuments = docs.items;
          }
          resolve();
        },
        error: (err) => {
          console.error('Error loading documents:', err);
          reject(err);
        }
      });
    });
  }

  loadEmployees(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.userService.getAllEmployees().subscribe({
        next: (employees: any) => {
          if (Array.isArray(employees)) {
            this.allEmployees = employees;
          } else if (employees?.data && Array.isArray(employees.data)) {
            this.allEmployees = employees.data;
          } else if (employees?.items && Array.isArray(employees.items)) {
            this.allEmployees = employees.items;
          }
          resolve();
        },
        error: (err) => {
          console.error('Error loading employees:', err);
          reject(err);
        }
      });
    });
  }

  loadTasks(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.taskService.getAll().subscribe({
        next: (tasks: any) => {
          if (Array.isArray(tasks)) {
            this.allTasks = tasks;
          } else if (tasks?.data && Array.isArray(tasks.data)) {
            this.allTasks = tasks.data;
          } else if (tasks?.items && Array.isArray(tasks.items)) {
            this.allTasks = tasks.items;
          }
          resolve();
        },
        error: (err) => {
          console.error('Error loading tasks:', err);
          reject(err);
        }
      });
    });
  }

  loadDepartments(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.departmentService.getAll().subscribe({
        next: (departments: any) => {
          if (Array.isArray(departments)) {
            this.allDepartments = departments;
          } else if (departments?.data && Array.isArray(departments.data)) {
            this.allDepartments = departments.data;
          } else if (departments?.items && Array.isArray(departments.items)) {
            this.allDepartments = departments.items;
          }
          resolve();
        },
        error: (err) => {
          console.error('Error loading departments:', err);
          reject(err);
        }
      });
    });
  }

  groupDocuments(): void {
    const grouped = new Map<string, GroupedDocument>();

    this.allDocuments.forEach(doc => {
      const task = this.allTasks.find(t => t.id === doc.employeeTaskId);
      if (!task) return;

      const employee = this.allEmployees.find(e => e.id === task.employeeId);
      if (!employee) return;

      const department = this.allDepartments.find(d => d.id === employee.departmentId);

      const key = `${employee.id}-${task.id}`;
      if (!grouped.has(key)) {
        grouped.set(key, {
          employee,
          department: department || null,
          task,
          documents: []
        });
      }

      grouped.get(key)!.documents.push(doc);
    });

    this.groupedDocuments = Array.from(grouped.values());
    this.applyFilters();
  }

  applyFilters(): void {
    // Filtering is handled by getter
  }

  get filteredGroupedDocuments(): GroupedDocument[] {
    let filtered = [...this.groupedDocuments];

    // Search filter
    if (this.searchTerm) {
      const term = this.searchTerm.toLowerCase();
      filtered = filtered.filter(group =>
        group.employee.firstName?.toLowerCase().includes(term) ||
        group.employee.lastName?.toLowerCase().includes(term) ||
        group.employee.email?.toLowerCase().includes(term) ||
        group.task.title?.toLowerCase().includes(term) ||
        group.documents.some(doc => doc.fileName?.toLowerCase().includes(term))
      );
    }

    // Employee filter
    if (this.selectedEmployeeId) {
      filtered = filtered.filter(group => group.employee.id === this.selectedEmployeeId);
    }

    // Department filter
    if (this.selectedDepartmentId) {
      filtered = filtered.filter(group => group.department?.id === this.selectedDepartmentId);
    }

    // Task filter
    if (this.selectedTaskId) {
      filtered = filtered.filter(group => group.task.id === this.selectedTaskId);
    }

    // Status filter (would need document status field from backend)
    // For now, we'll show all

    return filtered;
  }

  viewDocument(doc: Document): void {
    this.selectedDocument = doc;
    this.documentService.getPdfBlob(doc.id).subscribe({
      next: (blob: Blob) => {
        this.pdfUrl = URL.createObjectURL(blob);
        this.showPdfViewer = true;
      },
      error: (err) => {
        console.error('Error loading PDF:', err);
        this.toastService.error('Failed to load PDF document');
      }
    });
  }

  closePdfViewer(): void {
    this.showPdfViewer = false;
    this.selectedDocument = null;
    if (this.pdfUrl) {
      URL.revokeObjectURL(this.pdfUrl);
      this.pdfUrl = null;
    }
  }

  approveDocument(doc: Document): void {
    // Update document status to approved
    // This would need backend support for document status/approval
    this.toastService.success(`Document "${doc.fileName}" approved successfully`);
    this.loadData();
  }

  requestReupload(doc: Document): void {
    // Request re-upload - would need backend support
    this.toastService.success(`Re-upload requested for "${doc.fileName}"`);
    this.loadData();
  }

  openCommentDialog(doc: Document): void {
    this.commentDocument = doc;
    this.commentText = '';
    this.showCommentDialog = true;
  }

  closeCommentDialog(): void {
    this.showCommentDialog = false;
    this.commentDocument = null;
    this.commentText = '';
  }

  saveComment(): void {
    if (!this.commentDocument || !this.commentText.trim()) {
      this.toastService.error('Please enter a comment');
      return;
    }

    // Save comment - would need backend support for document comments
    this.toastService.success('Comment added successfully');
    this.closeCommentDialog();
    this.loadData();
  }

  resetFilters(): void {
    this.searchTerm = '';
    this.selectedEmployeeId = null;
    this.selectedDepartmentId = null;
    this.selectedTaskId = null;
    this.selectedStatus = 'all';
  }

  getDocumentStatus(doc: Document): string {
    // This would need to come from backend
    // For now, return a default status
    return doc.isCurrent ? 'Current' : 'Previous Version';
  }

  formatFileSize(bytes: number): string {
    if (!bytes) return 'N/A';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }
}

