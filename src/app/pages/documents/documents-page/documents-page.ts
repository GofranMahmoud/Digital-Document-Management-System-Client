import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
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
  private cdr = inject(ChangeDetectorRef);

  isLoading = false;
  error: string | null = null;

  allDocuments: Document[] = [];
  allEmployees: Employee[] = [];
  allTasks: EmployeeTask[] = [];
  allDepartments: Department[] = [];

  groupedDocuments: GroupedDocument[] = [];

  searchTerm: string = '';
  selectedEmployeeId: number | null = null;
  selectedDepartmentId: number | null = null;
  selectedTaskId: number | null = null;
  selectedStatus: 'all' | 'approved' | 'pending' | 'reupload' = 'all';

  showPdfViewer = false;
  selectedDocument: Document | null = null;
  pdfUrl: string | null = null;

  showCommentDialog = false;
  commentDocument: Document | null = null;
  commentText: string = '';

  ngOnInit(): void {
    console.log('Documents Page - ngOnInit - Component initialized');
    this.loadData();
  }

  loadData(): void {
    console.log('Documents Page - Loading data...');
    this.isLoading = true;
    this.error = null;
    
    this.allDocuments = [];
    this.allEmployees = [];
    this.allTasks = [];
    this.allDepartments = [];
    this.groupedDocuments = [];
    this.cdr.detectChanges(); 

    Promise.all([
      this.loadDocuments(),
      this.loadEmployees(),
      this.loadTasks(),
      this.loadDepartments()
    ]).then(() => {
      console.log('Documents Page - All data loaded, grouping documents...');
      this.groupDocuments();
      this.isLoading = false;
      this.cdr.detectChanges(); 
      console.log('Documents Page - Loading complete. Grouped documents:', this.groupedDocuments.length);
    }).catch((err) => {
      console.error('Documents Page - Error loading data:', err);
      console.error('Documents Page - Error details:', JSON.stringify(err, null, 2));
      this.error = 'Failed to load documents';
      this.isLoading = false;
      this.cdr.detectChanges(); 
    });
  }

  loadDocuments(): Promise<void> {
    console.log('Documents Page - Loading documents...');
    return new Promise((resolve, reject) => {
      this.documentService.getAll().subscribe({
        next: (docs: any) => {
          console.log('Documents Page - Documents response:', docs);
          console.log('Documents Page - Documents type:', typeof docs);
          
          if (Array.isArray(docs)) {
            this.allDocuments = docs;
            console.log('Documents Page - Loaded documents (direct array):', this.allDocuments.length);
          } else if (docs?.data && Array.isArray(docs.data)) {
            this.allDocuments = docs.data;
            console.log('Documents Page - Loaded documents (from .data):', this.allDocuments.length);
          } else if (docs?.items && Array.isArray(docs.items)) {
            this.allDocuments = docs.items;
            console.log('Documents Page - Loaded documents (from .items):', this.allDocuments.length);
          } else {
            console.warn('Documents Page - Unexpected documents format');
            this.allDocuments = [];
          }
          
          this.cdr.detectChanges(); 
          resolve();
        },
        error: (err) => {
          console.error('Documents Page - Error loading documents:', err);
          console.error('Documents Page - Error details:', JSON.stringify(err, null, 2));
          this.cdr.detectChanges(); 
          reject(err);
        }
      });
    });
  }

  loadEmployees(): Promise<void> {
    console.log('Documents Page - Loading employees...');
    return new Promise((resolve, reject) => {
      this.userService.getAllEmployees().subscribe({
        next: (employees: any) => {
          console.log('Documents Page - Employees response:', employees);
          
          if (Array.isArray(employees)) {
            this.allEmployees = employees;
            console.log('Documents Page - Loaded employees (direct array):', this.allEmployees.length);
          } else if (employees?.data && Array.isArray(employees.data)) {
            this.allEmployees = employees.data;
            console.log('Documents Page - Loaded employees (from .data):', this.allEmployees.length);
          } else if (employees?.items && Array.isArray(employees.items)) {
            this.allEmployees = employees.items;
            console.log('Documents Page - Loaded employees (from .items):', this.allEmployees.length);
          } else {
            console.warn('Documents Page - Unexpected employees format');
            this.allEmployees = [];
          }
          
          this.cdr.detectChanges(); 
          resolve();
        },
        error: (err) => {
          console.error('Documents Page - Error loading employees:', err);
          console.error('Documents Page - Error details:', JSON.stringify(err, null, 2));
          this.cdr.detectChanges(); 
          reject(err);
        }
      });
    });
  }

  loadTasks(): Promise<void> {
    console.log('Documents Page - Loading tasks...');
    return new Promise((resolve, reject) => {
      this.taskService.getAll().subscribe({
        next: (tasks: any) => {
          console.log('Documents Page - Tasks response:', tasks);
          
          if (Array.isArray(tasks)) {
            this.allTasks = tasks;
            console.log('Documents Page - Loaded tasks (direct array):', this.allTasks.length);
          } else if (tasks?.data && Array.isArray(tasks.data)) {
            this.allTasks = tasks.data;
            console.log('Documents Page - Loaded tasks (from .data):', this.allTasks.length);
          } else if (tasks?.items && Array.isArray(tasks.items)) {
            this.allTasks = tasks.items;
            console.log('Documents Page - Loaded tasks (from .items):', this.allTasks.length);
          } else {
            console.warn('Documents Page - Unexpected tasks format');
            this.allTasks = [];
          }
          
          this.cdr.detectChanges(); 
          resolve();
        },
        error: (err) => {
          console.error('Documents Page - Error loading tasks:', err);
          console.error('Documents Page - Error details:', JSON.stringify(err, null, 2));
          this.cdr.detectChanges(); 
          reject(err);
        }
      });
    });
  }

  loadDepartments(): Promise<void> {
    console.log('Documents Page - Loading departments...');
    return new Promise((resolve, reject) => {
      this.departmentService.getAll().subscribe({
        next: (departments: any) => {
          console.log('Documents Page - Departments response:', departments);
          
          if (Array.isArray(departments)) {
            this.allDepartments = departments;
            console.log('Documents Page - Loaded departments (direct array):', this.allDepartments.length);
          } else if (departments?.data && Array.isArray(departments.data)) {
            this.allDepartments = departments.data;
            console.log('Documents Page - Loaded departments (from .data):', this.allDepartments.length);
          } else if (departments?.items && Array.isArray(departments.items)) {
            this.allDepartments = departments.items;
            console.log('Documents Page - Loaded departments (from .items):', this.allDepartments.length);
          } else {
            console.warn('Documents Page - Unexpected departments format');
            this.allDepartments = [];
          }
          
          this.cdr.detectChanges(); 
          resolve();
        },
        error: (err) => {
          console.error('Documents Page - Error loading departments:', err);
          console.error('Documents Page - Error details:', JSON.stringify(err, null, 2));
          this.cdr.detectChanges(); 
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

    if (this.selectedEmployeeId) {
      filtered = filtered.filter(group => group.employee.id === this.selectedEmployeeId);
    }

    if (this.selectedDepartmentId) {
      filtered = filtered.filter(group => group.department?.id === this.selectedDepartmentId);
    }

    if (this.selectedTaskId) {
      filtered = filtered.filter(group => group.task.id === this.selectedTaskId);
    }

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
  
    this.toastService.success(`Document "${doc.fileName}" approved successfully`);
    this.loadData();
  }

  requestReupload(doc: Document): void {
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
   
    return doc.isCurrent ? 'Current' : 'Previous Version';
  }

  formatFileSize(bytes: number): string {
    if (!bytes) return 'N/A';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }
}

