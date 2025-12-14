import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { DepartmentService } from '../../../services/department.service';
import { UserService } from '../../../services/user.service';
import { CreateUser, UpdateUser } from '../../../interfaces/user.interface';
import { Department } from '../../../interfaces/department.interface';
import { User } from '../../../interfaces/user.interface';
import { EmployeeStatus } from '../../../interfaces/employeestatus.interface';
import { AuthService } from '../../../services/auth.service';
import { ToastService } from '../../../services/toast.service';

@Component({
  selector: 'app-employee-form-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './employee-form-page.html',
  styleUrl: './employee-form-page.css'
})
export class EmployeeFormPage implements OnInit {
  private departmentService = inject(DepartmentService);
  private userService = inject(UserService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private authService = inject(AuthService);
  private toastService = inject(ToastService);

  userId: number | null = null; // User ID (for edit mode)
  isEditMode = false;
  isLoading = false;
  isSaving = false;
  error: string | null = null;
  success: string | null = null;

  // Form fields
  firstName: string = '';
  secondName: string = '';
  thirdName: string = '';
  lastName: string = '';
  email: string = '';
  phoneNumber: string = '';
  password: string = ''; // Required for new users
  displayName: string = '';
  hireDate: string = '';
  departmentId: number | null = null;
  status: EmployeeStatus = EmployeeStatus.Onboarding;
  isActive: boolean = true;

  // Dropdowns
  departments: Department[] = [];
  statusOptions = [
    { value: EmployeeStatus.Onboarding, label: 'Onboarding' },
    { value: EmployeeStatus.Active, label: 'Active' },
    { value: EmployeeStatus.Inactive, label: 'Inactive' },
    { value: EmployeeStatus.Archived, label: 'Archived' }
  ];

  ngOnInit(): void {
    // Load departments first (always needed)
    this.loadDepartments();
    
    // Check if editing
    this.route.params.subscribe(params => {
      if (params['id']) {
        this.userId = +params['id'];
        this.isEditMode = true;
        this.loadUser();
      }
    });
  }

  loadUser(): void {
    if (!this.userId) {
      this.isLoading = false;
      return;
    }

    this.isLoading = true;
    this.userService.getById(this.userId).subscribe({
      next: (user: any) => {
        console.log('Employee Form - Raw user response:', user);
        
        // Handle different response formats
        let userData = user;
        if (user && typeof user === 'object' && user.data) {
          userData = user.data;
        } else if (Array.isArray(user) && user.length > 0) {
          userData = user[0];
        }

        console.log('Employee Form - Processed user data:', userData);

        // Populate form fields
        this.firstName = userData.firstName || '';
        this.secondName = userData.secondName || '';
        this.thirdName = userData.thirdName || '';
        this.lastName = userData.lastName || '';
        this.email = userData.email || '';
        this.phoneNumber = userData.phoneNumber || '';
        this.displayName = userData.displayName || '';
        
        // Handle hireDate - could be string or Date
        if (userData.hireDate) {
          if (typeof userData.hireDate === 'string') {
            // If it contains 'T', split it; otherwise use as is
            this.hireDate = userData.hireDate.includes('T') 
              ? userData.hireDate.split('T')[0] 
              : userData.hireDate;
          } else {
            // If it's a Date object, format it
            const date = new Date(userData.hireDate);
            this.hireDate = date.toISOString().split('T')[0];
          }
        }
        
        this.departmentId = userData.departmentId ?? null;
        this.status = userData.status || EmployeeStatus.Onboarding;
        this.isActive = userData.isActive !== undefined ? userData.isActive : true;
        
        console.log('Employee Form - Form populated with:', {
          firstName: this.firstName,
          lastName: this.lastName,
          email: this.email,
          departmentId: this.departmentId,
          status: this.status,
          isActive: this.isActive
        });
        
        this.isLoading = false;
      },
      error: (err: any) => {
        console.error('Employee Form - Error loading user:', err);
        console.error('Employee Form - Error details:', JSON.stringify(err, null, 2));
        this.error = 'Failed to load user data. Please check console for details.';
        this.isLoading = false;
      }
    });
  }

  loadDepartments(): void {
    console.log('Employee Form - Starting to load departments...');
    this.departmentService.getAll().subscribe({
      next: (departments: any) => {
        console.log('Employee Form - Raw response from API:', departments);
        console.log('Employee Form - Response type:', typeof departments);
        console.log('Employee Form - Is array?', Array.isArray(departments));
        
        // Handle different response formats
        let deptList: Department[] = [];
        if (Array.isArray(departments)) {
          deptList = departments;
          console.log('Employee Form - Departments is direct array:', deptList.length, 'items');
        } else if (departments && typeof departments === 'object') {
          // Check for common response wrapper formats
          if (Array.isArray((departments as any).data)) {
            deptList = (departments as any).data;
            console.log('Employee Form - Found departments in .data property:', deptList.length, 'items');
          } else if (Array.isArray((departments as any).result)) {
            deptList = (departments as any).result;
            console.log('Employee Form - Found departments in .result property:', deptList.length, 'items');
          } else if (Array.isArray((departments as any).items)) {
            deptList = (departments as any).items;
            console.log('Employee Form - Found departments in .items property:', deptList.length, 'items');
          } else {
            // Try to extract array from any property
            const keys = Object.keys(departments);
            console.log('Employee Form - Response object keys:', keys);
            for (const key of keys) {
              if (Array.isArray((departments as any)[key])) {
                deptList = (departments as any)[key];
                console.log('Employee Form - Found departments in .' + key + ' property:', deptList.length, 'items');
                break;
              }
            }
          }
        }
        
        console.log('Employee Form - Processed department list before filtering:', deptList);
        
        // Show all departments, filter only if isActive is explicitly false
        // Handle cases where isActive might not be set
        this.departments = deptList.filter(dept => {
          // Include department if isActive is true, undefined, or null
          // Only exclude if explicitly false
          const isActive = (dept as any).isActive;
          const include = isActive !== false;
          if (!include) {
            console.log('Employee Form - Filtered out department:', dept.name, 'isActive:', isActive);
          }
          return include;
        });
        
        console.log('Employee Form - Final departments array:', this.departments);
        console.log('Employee Form - Total departments after filtering:', this.departments.length);
        
        if (this.departments.length === 0) {
          console.warn('Employee Form - No departments available after filtering. Raw count:', deptList.length);
          console.warn('Employee Form - Raw response was:', JSON.stringify(departments, null, 2));
        }
      },
      error: (err: any) => {
        console.error('Employee Form - Error loading departments:', err);
        console.error('Employee Form - Error status:', err.status);
        console.error('Employee Form - Error message:', err.message);
        console.error('Employee Form - Error details:', JSON.stringify(err, null, 2));
        
        // Check if it's a 403 Forbidden error
        if (err.status === 403) {
          console.error('Employee Form - 403 Forbidden: Token may be missing, expired, or user lacks permissions.');
          
          // Check if token exists
          const token = localStorage.getItem('authToken');
          const currentUser = localStorage.getItem('currentUser');
          
          if (!token) {
            console.error('Employee Form - No authentication token found. User may need to log in again.');
            this.error = 'Authentication required. Please log in again.';
          } else {
            // Decode token to check role (basic check)
            try {
              const tokenParts = token.split('.');
              if (tokenParts.length === 3) {
                const payload = JSON.parse(atob(tokenParts[1]));
                console.error('Employee Form - Token payload:', payload);
                console.error('Employee Form - Token roles/claims:', {
                  role: payload.role || payload.Role || payload['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'],
                  exp: payload.exp ? new Date(payload.exp * 1000) : 'No expiration',
                  userId: payload.userId || payload.sub
                });
              }
            } catch (e) {
              console.error('Employee Form - Could not decode token:', e);
            }
            
            if (currentUser) {
              try {
                const user = JSON.parse(currentUser);
                console.error('Employee Form - Current user from localStorage:', {
                  roleName: user.roleName,
                  userId: user.userId,
                  email: user.email
                });
              } catch (e) {
                console.error('Employee Form - Could not parse currentUser:', e);
              }
            }
            
            this.error = 'Access denied. Your account may not have permission to view departments. Please contact an administrator or check BACKEND_403_DEPARTMENT_FIX.md for troubleshooting steps.';
            console.error('Employee Form - Token exists but access denied. This is likely a backend authorization issue. Check backend DepartmentController authorization attributes.');
          }
        } else {
          this.error = 'Failed to load departments. Please check console for details.';
        }
        
        this.departments = [];
      }
    });
  }


  onSubmit(): void {
    this.error = null;
    this.success = null;

    // Validation - all required fields
    if (!this.firstName || !this.secondName || !this.thirdName || !this.lastName || 
        !this.email || !this.phoneNumber || !this.displayName || !this.hireDate) {
      this.error = 'Please fill in all required fields';
      return;
    }

    if (!this.isValidEmail(this.email)) {
      this.error = 'Please enter a valid email address';
      return;
    }

    // For new users: password is required
    if (!this.isEditMode && !this.password) {
      this.error = 'Password is required for new employees';
      return;
    }

    this.isSaving = true;

    const currentUser = this.authService.getCurrentUser();
    const createdBy = currentUser?.userId || null;

    if (this.isEditMode && this.userId) {
      // Update existing user (employee)
      const updateDto: UpdateUser = {
        firstName: this.firstName.trim(),
        secondName: this.secondName.trim(),
        thirdName: this.thirdName.trim(),
        lastName: this.lastName.trim(),
        email: this.email.trim(),
        password: this.password || undefined, // Optional for updates
        phoneNumber: this.phoneNumber.trim(),
        displayName: this.displayName.trim(),
        hireDate: this.hireDate,
        isActive: this.isActive,
        departmentId: this.departmentId || null,
        roleId: 2, // Employee role
        status: this.status,
        updatedBy: createdBy || null
      };

      this.userService.update(this.userId, updateDto).subscribe({
        next: () => {
          this.success = 'Employee updated successfully';
          this.isSaving = false;
          setTimeout(() => {
            this.router.navigate(['/employees']);
          }, 1500);
        },
        error: (err: any) => {
          console.error('Error updating employee:', err);
          this.error = err.error?.message || 'Failed to update employee';
          this.isSaving = false;
        }
      });
    } else {
      // Create new user (employee) - employees are users with roleId=2
      const createDto: CreateUser = {
        firstName: this.firstName.trim(),
        secondName: this.secondName.trim(),
        thirdName: this.thirdName.trim(),
        lastName: this.lastName.trim(),
        email: this.email.trim(),
        password: this.password, // Required for new users
        phoneNumber: this.phoneNumber.trim(),
        displayName: this.displayName.trim(),
        hireDate: this.hireDate,
        departmentId: this.departmentId || null,
        roleId: 2, // Employee role
        status: this.status || EmployeeStatus.Onboarding,
        createdBy: createdBy || null
      };

      console.log('Employee Form - Creating employee (user) with DTO:', createDto);
      console.log('Employee Form - DTO JSON:', JSON.stringify(createDto, null, 2));

      this.userService.create(createDto).subscribe({
        next: (response: any) => {
          console.log('Employee Form - Employee (user) created successfully:', response);
          this.success = 'Employee created successfully';
          this.isSaving = false;
          setTimeout(() => {
            this.router.navigate(['/employees']);
          }, 1500);
        },
        error: (err: any) => {
          console.error('Employee Form - Error creating employee:', err);
          console.error('Employee Form - Error status:', err.status);
          console.error('Employee Form - Error message:', err.message);
          console.error('Employee Form - Error error:', err.error);
          console.error('Employee Form - Full error object:', JSON.stringify(err, null, 2));
          
          // Extract detailed error message from backend response
          let errorMessage = 'Failed to create employee';
          if (err.error) {
            if (typeof err.error === 'string') {
              errorMessage = err.error;
            } else if (err.error.message) {
              errorMessage = err.error.message;
            } else if (err.error.title) {
              errorMessage = err.error.title;
            } else if (err.error.errors) {
              // Model validation errors
              const validationErrors = Object.values(err.error.errors).flat();
              errorMessage = validationErrors.join(', ');
            }
          }
          
          this.error = errorMessage;
          this.isSaving = false;
        }
      });
    }
  }

  isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  cancel(): void {
    this.router.navigate(['/employees']);
  }

}
