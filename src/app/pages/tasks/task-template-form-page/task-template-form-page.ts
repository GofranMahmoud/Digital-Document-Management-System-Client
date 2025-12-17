import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { TaskTemplateService } from '../../../services/task-template.service';
import { CreateTaskTemplate, UpdateTaskTemplate } from '../../../interfaces/tasktemplate.interface';
import { AuthService } from '../../../services/auth.service';
import { ToastService } from '../../../services/toast.service';
import { LoadingSpinner } from '../../../shared/loading-spinner/loading-spinner';
import { timeout, catchError, finalize } from 'rxjs/operators';
import { throwError } from 'rxjs';

@Component({
  selector: 'app-task-template-form-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, LoadingSpinner],
  templateUrl: './task-template-form-page.html',
  styleUrl: './task-template-form-page.css'
})
export class TaskTemplateFormPage implements OnInit {
  private templateService = inject(TaskTemplateService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private authService = inject(AuthService);
  private toastService = inject(ToastService);
  private cdr = inject(ChangeDetectorRef);

  templateId: number | null = null;
  isEditMode = false;
  isLoading = false;
  isSaving = false;
  error: string | null = null;

  name: string = '';
  description: string = '';
  requiresDocument: boolean = false;
  requiredDocumentCount: number | null = null;
  isActive: boolean = true;
  defaultDueDays: number | null = null;

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      if (params['id']) {
        this.templateId = +params['id'];
        this.isEditMode = true;
        this.loadTemplate();
      }
    });
  }

  loadTemplate(): void {
    if (!this.templateId) {
      console.error('Task Template Form - No template ID provided');
      this.error = 'No template ID provided';
      this.isLoading = false;
      return;
    }

    this.isLoading = true;
    this.error = null;
    console.log('Task Template Form - Loading template with ID:', this.templateId);
    
    const loadingTimeout = setTimeout(() => {
      if (this.isLoading) {
        console.error('Task Template Form - Loading timeout exceeded, forcing isLoading to false');
        this.isLoading = false;
        this.error = 'Request timed out. Please try again.';
        this.toastService.error('Request timed out. Please try again.');
      }
    }, 15000); 
    
    this.templateService.getById(this.templateId)
      .pipe(
        timeout(10000), 
        catchError((err: any) => {
          clearTimeout(loadingTimeout);
          console.error('Task Template Form - Request error:', err);
          if (err.name === 'TimeoutError' || err.error?.name === 'TimeoutError') {
            console.error('Task Template Form - Request timed out');
            return throwError(() => ({ status: 408, message: 'Request timed out. Please try again.' }));
          }
          return throwError(() => err);
        }),
        finalize(() => {
          clearTimeout(loadingTimeout);
          this.isLoading = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: (template: any) => {
          console.log('Task Template Form - Raw response:', template);
          console.log('Task Template Form - Response type:', typeof template);
          console.log('Task Template Form - Is array?', Array.isArray(template));
          
          try {
            let templateData: any = null;
            
            if (Array.isArray(template)) {
              if (template.length > 0) {
                templateData = template[0];
                console.log('Task Template Form - Using first element of array:', templateData);
              } else {
                console.error('Task Template Form - Empty array received');
                throw new Error('Template not found');
              }
            }
            else if (template && typeof template === 'object') {
              if (template.data && typeof template.data === 'object') {
                templateData = template.data;
                console.log('Task Template Form - Using template.data');
              } 
              else if (template.id !== undefined && template.name !== undefined) {
                templateData = template;
                console.log('Task Template Form - Using template directly');
              }
              else {
                console.warn('Task Template Form - Using object as-is:', template);
                templateData = template;
              }
            }
            else {
              console.error('Task Template Form - Unexpected response type:', typeof template, template);
              throw new Error('Invalid response format');
            }

            console.log('Task Template Form - Final templateData:', templateData);
            console.log('Task Template Form - templateData keys:', templateData ? Object.keys(templateData) : 'null');

            if (templateData && typeof templateData === 'object') {
              this.name = templateData.name || '';
              this.description = templateData.description ?? '';
              this.requiresDocument = templateData.requiresDocument === true;
              this.requiredDocumentCount = templateData.requiredDocumentCount !== undefined && templateData.requiredDocumentCount !== null
                ? Number(templateData.requiredDocumentCount)
                : null;
              this.isActive = templateData.isActive !== undefined ? templateData.isActive === true : true;
              this.defaultDueDays = templateData.defaultDueDays !== undefined && templateData.defaultDueDays !== null 
                ? Number(templateData.defaultDueDays) 
                : null;
              
              console.log('Task Template Form - Form fields populated:');
              console.log('  - name:', this.name);
              console.log('  - description:', this.description);
              console.log('  - requiresDocument:', this.requiresDocument);
              console.log('  - requiredDocumentCount:', this.requiredDocumentCount);
              console.log('  - isActive:', this.isActive);
              console.log('  - defaultDueDays:', this.defaultDueDays);
              
              this.error = null; 
              this.cdr.detectChanges(); 
            } else {
              console.error('Task Template Form - No valid template data found in response');
              const errorMsg = 'Template data not found';
              this.error = errorMsg;
              this.toastService.error(errorMsg);
            }
          } catch (parseError: any) {
            console.error('Task Template Form - Error parsing response:', parseError);
            const errorMsg = parseError.message || 'Failed to parse template data';
            this.error = errorMsg;
            this.toastService.error(errorMsg);
          }
        },
        error: (err: any) => {
          console.error('Task Template Form - Error loading template:', err);
          console.error('Task Template Form - Error status:', err.status);
          console.error('Task Template Form - Error message:', err.message);
          console.error('Task Template Form - Error details:', JSON.stringify(err, null, 2));
          
          let errorMessage = 'Failed to load task template';
          if (err.status === 404) {
            errorMessage = 'Task template not found';
          } else if (err.status === 401) {
            errorMessage = 'Unauthorized. Please log in again.';
          } else if (err.status === 403) {
            errorMessage = 'Access denied. You do not have permission to view this template.';
          } else if (err.status === 408) {
            errorMessage = err.message || 'Request timed out. Please try again.';
          } else if (err.error?.message) {
            errorMessage = err.error.message;
          } else if (err.message) {
            errorMessage = err.message;
          }
          
          this.error = errorMessage;
          this.toastService.error(errorMessage);
          this.cdr.detectChanges();
        }
      });
  }

  onSubmit(): void {
    this.error = null;

    if (!this.name || this.name.trim() === '') {
      this.error = 'Template name is required';
      this.toastService.error('Template name is required');
      return;
    }

    if (this.defaultDueDays !== null && (this.defaultDueDays < 0 || this.defaultDueDays > 365)) {
      this.error = 'Default due days must be between 0 and 365';
      this.toastService.error('Default due days must be between 0 and 365');
      return;
    }

    if (this.requiredDocumentCount !== null && this.requiredDocumentCount !== undefined) {
      if (this.requiredDocumentCount < 0) {
        this.error = 'Required number of documents cannot be negative';
        this.toastService.error(this.error);
        return;
      }
      this.requiredDocumentCount = Math.floor(this.requiredDocumentCount);
    }

    if (this.requiredDocumentCount && this.requiredDocumentCount > 0) {
      this.requiresDocument = true;
    }

    this.isSaving = true;

    const currentUser = this.authService.getCurrentUser();
    const userId = currentUser?.userId || null;

    if (this.isEditMode && this.templateId) {
      const updateDto: UpdateTaskTemplate = {
        name: this.name.trim(),
        description: this.description.trim() || null,
        requiresDocument: this.requiresDocument,
        requiredDocumentCount: this.requiredDocumentCount,
        isActive: this.isActive,
        defaultDueDays: this.defaultDueDays,
        updatedBy: userId
      };

      this.templateService.update(this.templateId, updateDto).subscribe({
        next: () => {
          this.toastService.success('Task template updated successfully');
          this.isSaving = false;
          setTimeout(() => {
            this.router.navigate(['/tasks']);
          }, 1000);
        },
        error: (err: any) => {
          console.error('Error updating task template:', err);
          this.error = err.error?.message || 'Failed to update task template';
          this.toastService.error(this.error || 'Failed to update task template');
          this.isSaving = false;
        }
      });
    } else {
      const createDto: CreateTaskTemplate = {
        name: this.name.trim(),
        description: this.description.trim() || null,
        requiresDocument: this.requiresDocument,
        requiredDocumentCount: this.requiredDocumentCount,
        defaultDueDays: this.defaultDueDays,
        createdBy: userId
      };

      this.templateService.create(createDto).subscribe({
        next: () => {
          this.toastService.success('Task template created successfully');
          this.isSaving = false;
          setTimeout(() => {
            this.router.navigate(['/tasks']);
          }, 1000);
        },
        error: (err: any) => {
          console.error('Error creating task template:', err);
          this.error = err.error?.message || 'Failed to create task template';
          this.toastService.error(this.error || 'Failed to create task template');
          this.isSaving = false;
        }
      });
    }
  }

  cancel(): void {
    this.router.navigate(['/tasks']);
  }
}

