import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { TaskTemplateService } from '../../../services/task-template.service';
import { CreateTaskTemplate, UpdateTaskTemplate } from '../../../interfaces/tasktemplate.interface';
import { AuthService } from '../../../services/auth.service';
import { ToastService } from '../../../services/toast.service';
import { LoadingSpinner } from '../../../shared/loading-spinner/loading-spinner';
import { timeout, catchError } from 'rxjs/operators';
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

  templateId: number | null = null;
  isEditMode = false;
  isLoading = false;
  isSaving = false;
  error: string | null = null;

  // Form fields
  name: string = '';
  description: string = '';
  requiresDocument: boolean = false;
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
    
    // Add a safety timeout to ensure isLoading is always set to false
    const loadingTimeout = setTimeout(() => {
      if (this.isLoading) {
        console.error('Task Template Form - Loading timeout exceeded, forcing isLoading to false');
        this.isLoading = false;
        this.error = 'Request timed out. Please try again.';
        this.toastService.error('Request timed out. Please try again.');
      }
    }, 15000); // 15 second safety timeout
    
    this.templateService.getById(this.templateId)
      .pipe(
        timeout(10000), // 10 second timeout
        catchError((err: any) => {
          clearTimeout(loadingTimeout);
          console.error('Task Template Form - Request error:', err);
          if (err.name === 'TimeoutError' || err.error?.name === 'TimeoutError') {
            console.error('Task Template Form - Request timed out');
            return throwError(() => ({ status: 408, message: 'Request timed out. Please try again.' }));
          }
          return throwError(() => err);
        })
      )
      .subscribe({
        next: (template: any) => {
          clearTimeout(loadingTimeout);
          console.log('Task Template Form - Raw response:', template);
          console.log('Task Template Form - Response type:', typeof template);
          console.log('Task Template Form - Is array?', Array.isArray(template));
          
          try {
            // Handle different response formats
            let templateData: any = null;
            
            // If response is an array, take the first element
            if (Array.isArray(template)) {
              if (template.length > 0) {
                templateData = template[0];
                console.log('Task Template Form - Using first element of array:', templateData);
              } else {
                console.error('Task Template Form - Empty array received');
                throw new Error('Template not found');
              }
            }
            // If response is an object
            else if (template && typeof template === 'object') {
              // Check for nested data property
              if (template.data && typeof template.data === 'object') {
                templateData = template.data;
                console.log('Task Template Form - Using template.data');
              } 
              // Check if it's already a template object (has id and name)
              else if (template.id !== undefined && template.name !== undefined) {
                templateData = template;
                console.log('Task Template Form - Using template directly');
              }
              // Try using the object as-is
              else {
                console.warn('Task Template Form - Using object as-is:', template);
                templateData = template;
              }
            }
            // If response is not an object or array
            else {
              console.error('Task Template Form - Unexpected response type:', typeof template, template);
              throw new Error('Invalid response format');
            }

            console.log('Task Template Form - Final templateData:', templateData);
            console.log('Task Template Form - templateData keys:', templateData ? Object.keys(templateData) : 'null');

            // Populate form fields
            if (templateData && typeof templateData === 'object') {
              this.name = templateData.name || '';
              this.description = templateData.description ?? '';
              this.requiresDocument = templateData.requiresDocument === true;
              this.isActive = templateData.isActive !== undefined ? templateData.isActive === true : true;
              this.defaultDueDays = templateData.defaultDueDays !== undefined && templateData.defaultDueDays !== null 
                ? Number(templateData.defaultDueDays) 
                : null;
              
              console.log('Task Template Form - Form fields populated:');
              console.log('  - name:', this.name);
              console.log('  - description:', this.description);
              console.log('  - requiresDocument:', this.requiresDocument);
              console.log('  - isActive:', this.isActive);
              console.log('  - defaultDueDays:', this.defaultDueDays);
              
              this.isLoading = false;
            } else {
              console.error('Task Template Form - No valid template data found in response');
              this.error = 'Template data not found';
              this.isLoading = false;
              this.toastService.error('Template data not found');
            }
          } catch (parseError: any) {
            console.error('Task Template Form - Error parsing response:', parseError);
            const errorMsg = parseError.message || 'Failed to parse template data';
            this.error = errorMsg;
            this.isLoading = false;
            this.toastService.error(errorMsg);
          }
        },
        error: (err: any) => {
          clearTimeout(loadingTimeout);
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
          this.isLoading = false;
          this.toastService.error(errorMessage);
        }
      });
  }

  onSubmit(): void {
    this.error = null;

    // Validation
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

    this.isSaving = true;

    const currentUser = this.authService.getCurrentUser();
    const userId = currentUser?.userId || null;

    if (this.isEditMode && this.templateId) {
      // Update existing template
      const updateDto: UpdateTaskTemplate = {
        name: this.name.trim(),
        description: this.description.trim() || null,
        requiresDocument: this.requiresDocument,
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
      // Create new template
      const createDto: CreateTaskTemplate = {
        name: this.name.trim(),
        description: this.description.trim() || null,
        requiresDocument: this.requiresDocument,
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

