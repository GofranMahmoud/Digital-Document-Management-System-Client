import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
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
import { finalize } from 'rxjs/operators';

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
  private cdr = inject(ChangeDetectorRef);

  userId: number | null = null; 
  isEditMode = false;
  isLoading = false;
  isSaving = false;
  error: string | null = null;
  success: string | null = null;

  firstName: string = '';
  secondName: string = '';
  thirdName: string = '';
  lastName: string = '';
  email: string = '';
  phoneNumber: string = '';
  password: string = ''; 
  displayName: string = '';
  hireDate: string = '';
  departmentId: number | null = null;
  status: EmployeeStatus = EmployeeStatus.Onboarding;
  isActive: boolean = true;

  departments: Department[] = [];
  statusOptions = [
    { value: EmployeeStatus.Onboarding, label: 'Onboarding' },
    { value: EmployeeStatus.Active, label: 'Active' },
    { value: EmployeeStatus.Inactive, label: 'Inactive' },
    { value: EmployeeStatus.Archived, label: 'Archived' }
  ];

  ngOnInit(): void {
    console.log('Employee Form - ngOnInit - Component initialized');
    this.loadDepartments();
    
    this.route.params.subscribe(params => {
      if (params['id']) {
        this.userId = +params['id'];
        this.isEditMode = true;
        console.log('Employee Form - Edit mode, loading user ID:', this.userId);
        this.loadUser();
      } else {
        console.log('Employee Form - Create mode');
      }
    });
  }

  loadUser(): void {
    if (!this.userId) {
      this.isLoading = false;
      return;
    }

    console.log('Employee Form - Loading user with ID:', this.userId);
    this.isLoading = true;
    this.error = null;
    
    this.firstName = '';
    this.secondName = '';
    this.thirdName = '';
    this.lastName = '';
    this.email = '';
    this.phoneNumber = '';
    this.displayName = '';
    this.hireDate = '';
    this.departmentId = null;
    this.status = EmployeeStatus.Onboarding;
    this.isActive = true;
    this.cdr.detectChanges(); 

    this.userService.getById(this.userId)
      .pipe(
        finalize(() => {
          this.isLoading = false;
          this.cdr.detectChanges();
          console.log('Employee Form - Loading complete');
        })
      )
      .subscribe({
        next: (user: any) => {
          console.log('Employee Form - Raw user response:', user);
          console.log('Employee Form - Response type:', typeof user);
          console.log('Employee Form - Is array?', Array.isArray(user));
          
          let userData = user;
          if (user && typeof user === 'object') {
            if (user.data && typeof user.data === 'object') {
              userData = user.data;
              console.log('Employee Form - Using user.data');
            } else if (Array.isArray(user) && user.length > 0) {
              userData = user[0];
              console.log('Employee Form - Using first element of array');
            } else if (user.id !== undefined) {
              userData = user;
              console.log('Employee Form - Using user directly');
            }
          } else if (Array.isArray(user) && user.length > 0) {
            userData = user[0];
            console.log('Employee Form - Using first element of array (2)');
          }

          console.log('Employee Form - Processed user data:', userData);
          console.log('Employee Form - User data keys:', userData ? Object.keys(userData) : 'null');

          if (!userData || !userData.id) {
            throw new Error('Invalid user data received');
          }

          this.firstName = userData.firstName || '';
          this.secondName = userData.secondName || '';
          this.thirdName = userData.thirdName || '';
          this.lastName = userData.lastName || '';
          this.email = userData.email || '';
          this.phoneNumber = userData.phoneNumber || '';
          this.displayName = userData.displayName || '';
          
          if (userData.hireDate) {
            let dateValue = '';
            if (typeof userData.hireDate === 'string') {
              dateValue = userData.hireDate.includes('T') 
                ? userData.hireDate.split('T')[0] 
                : userData.hireDate;
              if (!dateValue.match(/^\d{4}-\d{2}-\d{2}$/)) {
                const parsedDate = new Date(dateValue);
                if (!isNaN(parsedDate.getTime())) {
                  dateValue = parsedDate.toISOString().split('T')[0];
                }
              }
            } else {
              const date = new Date(userData.hireDate);
              if (!isNaN(date.getTime())) {
                dateValue = date.toISOString().split('T')[0];
              }
            }
            this.hireDate = dateValue;
            console.log('Employee Form - Loaded hireDate:', {
              original: userData.hireDate,
              formatted: this.hireDate,
              type: typeof userData.hireDate
            });
          } else {
            this.hireDate = '';
            console.log('Employee Form - No hireDate in user data');
          }
          
          this.departmentId = userData.departmentId ?? null;
          this.status = userData.status || EmployeeStatus.Onboarding;
          this.isActive = userData.isActive !== undefined ? userData.isActive : true;
          
          console.log('Employee Form - Form populated with:', {
            firstName: this.firstName,
            secondName: this.secondName,
            thirdName: this.thirdName,
            lastName: this.lastName,
            email: this.email,
            phoneNumber: this.phoneNumber,
            displayName: this.displayName,
            hireDate: this.hireDate,
            departmentId: this.departmentId,
            status: this.status,
            isActive: this.isActive
          });
          
          this.cdr.detectChanges(); 
        },
        error: (err: any) => {
          console.error('Employee Form - Error loading user:', err);
          console.error('Employee Form - Error status:', err.status);
          console.error('Employee Form - Error details:', JSON.stringify(err, null, 2));
          
          let errorMessage = 'Failed to load user data';
          if (err.status === 404) {
            errorMessage = 'User not found';
          } else if (err.status === 401) {
            errorMessage = 'Unauthorized. Please log in again.';
          } else if (err.status === 403) {
            errorMessage = 'Access denied. You do not have permission to view this user.';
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

  loadDepartments(): void {
    console.log('Employee Form - Starting to load departments...');
    this.departments = []; 
    this.cdr.detectChanges(); 
    
    this.departmentService.getAll().subscribe({
      next: (departments: any) => {
        console.log('Employee Form - Raw response from API:', departments);
        console.log('Employee Form - Response type:', typeof departments);
        console.log('Employee Form - Is array?', Array.isArray(departments));
        
        let deptList: Department[] = [];
        if (Array.isArray(departments)) {
          deptList = departments;
          console.log('Employee Form - Departments is direct array:', deptList.length, 'items');
        } else if (departments && typeof departments === 'object') {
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
        
        this.departments = deptList.filter(dept => {
         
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
        
        this.cdr.detectChanges(); 
      },
      error: (err: any) => {
        console.error('Employee Form - Error loading departments:', err);
        this.departments = [];
        this.cdr.detectChanges(); 
        console.error('Employee Form - Error loading departments:', err);
        console.error('Employee Form - Error status:', err.status);
        console.error('Employee Form - Error message:', err.message);
        console.error('Employee Form - Error details:', JSON.stringify(err, null, 2));
        
        if (err.status === 403) {
          console.error('Employee Form - 403 Forbidden: Token may be missing, expired, or user lacks permissions.');
          
          const token = localStorage.getItem('authToken');
          const currentUser = localStorage.getItem('currentUser');
          
          if (!token) {
            console.error('Employee Form - No authentication token found. User may need to log in again.');
            this.error = 'Authentication required. Please log in again.';
          } else {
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

    if (!this.firstName || !this.secondName || !this.thirdName || !this.lastName || 
        !this.email || !this.phoneNumber || !this.displayName || !this.hireDate) {
      this.error = 'Please fill in all required fields';
      return;
    }

    if (!this.isValidEmail(this.email)) {
      this.error = 'Please enter a valid email address';
      return;
    }

    if (!this.isEditMode && !this.password) {
      this.error = 'Password is required for new employees';
      return;
    }

    this.isSaving = true;

    const currentUser = this.authService.getCurrentUser();
    const createdBy = currentUser?.userId || null;

    if (this.isEditMode && this.userId) {
      let statusValue: EmployeeStatus;
      if (typeof this.status === 'string') {
        const parsed = parseInt(this.status, 10);
        statusValue = (isNaN(parsed) ? EmployeeStatus.Onboarding : parsed) as EmployeeStatus;
        console.log('Employee Form - Converted status from string:', this.status, 'to number:', statusValue);
      } else if (typeof this.status === 'number') {
        statusValue = this.status as EmployeeStatus;
        console.log('Employee Form - Status is already a number:', statusValue);
      } else {
        statusValue = EmployeeStatus.Onboarding;
        console.log('Employee Form - Status defaulting to Onboarding');
      }

      let formattedHireDate = this.hireDate;
      if (formattedHireDate) {
        if (formattedHireDate.includes('/')) {
          const parts = formattedHireDate.split('/');
          if (parts.length === 3) {
            if (parseInt(parts[0]) > 12) {
              formattedHireDate = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
            } else {
              formattedHireDate = `${parts[2]}-${parts[0].padStart(2, '0')}-${parts[1].padStart(2, '0')}`;
            }
          }
        } else if (!formattedHireDate.match(/^\d{4}-\d{2}-\d{2}$/)) {
          const date = new Date(formattedHireDate);
          if (!isNaN(date.getTime())) {
            formattedHireDate = date.toISOString().split('T')[0];
          }
        }
      }

      console.log('Employee Form - Original hireDate:', this.hireDate);
      console.log('Employee Form - Formatted hireDate:', formattedHireDate);

      const updateDto: any = {
        firstName: this.firstName.trim(),
        secondName: this.secondName.trim(),
        thirdName: this.thirdName.trim(),
        lastName: this.lastName.trim(),
        email: this.email.trim(),
        phoneNumber: this.phoneNumber.trim(),
        displayName: this.displayName.trim(),
        hireDate: formattedHireDate, 
        isActive: this.isActive,
        departmentId: this.departmentId || null,
        roleId: 2,
        status: statusValue, 
        updatedBy: createdBy || null
      };

      if (this.password && this.password.trim().length > 0) {
        updateDto.password = this.password.trim();
      }

      console.log('Employee Form - Updating employee with DTO:', updateDto);
      console.log('Employee Form - Status value (type):', statusValue, typeof statusValue);
      console.log('Employee Form - Status enum check:', {
        value: statusValue,
        type: typeof statusValue,
        isNumber: typeof statusValue === 'number',
        EmployeeStatusOnboarding: EmployeeStatus.Onboarding,
        EmployeeStatusActive: EmployeeStatus.Active
      });
      console.log('Employee Form - Update DTO JSON:', JSON.stringify(updateDto, null, 2));
      console.log('Employee Form - User ID:', this.userId);

      if (updateDto.departmentId !== null && updateDto.departmentId !== undefined) {
        updateDto.departmentId = Number(updateDto.departmentId);
      }
      if (updateDto.roleId !== null && updateDto.roleId !== undefined) {
        updateDto.roleId = Number(updateDto.roleId);
      }
      if (updateDto.updatedBy !== null && updateDto.updatedBy !== undefined) {
        updateDto.updatedBy = Number(updateDto.updatedBy);
      }
      
      console.log('Employee Form - Final DTO after number conversion:', JSON.stringify(updateDto, null, 2));
      console.log('Employee Form - HireDate in DTO:', updateDto.hireDate);
      console.log('Employee Form - HireDate type:', typeof updateDto.hireDate);
      console.log('Employee Form - HireDate format check:', updateDto.hireDate?.match(/^\d{4}-\d{2}-\d{2}$/) ? 'Valid YYYY-MM-DD' : 'Invalid format');

      this.userService.update(this.userId, updateDto as UpdateUser).subscribe({
        next: (response: any) => {
          console.log('Employee Form - Update successful:', response);
          console.log('Employee Form - Response data:', JSON.stringify(response, null, 2));
          
          let updatedEmployee = response;
          if (response && typeof response === 'object') {
            if (response.data) {
              updatedEmployee = response.data;
            } else if (Array.isArray(response) && response.length > 0) {
              updatedEmployee = response[0];
            }
          }
          
          console.log('Employee Form - Updated employee data:', updatedEmployee);
          console.log('Employee Form - Updated hireDate in response:', updatedEmployee?.hireDate);
          
          this.success = 'Employee updated successfully';
          this.isSaving = false;
          this.toastService.success('Employee updated successfully');
          this.cdr.detectChanges();
          
          setTimeout(() => {
            const refreshTimestamp = Date.now();
            console.log('Employee Form - Navigating to employees list with refresh:', refreshTimestamp);
            this.router.navigate(['/employees'], { 
              queryParams: { refresh: refreshTimestamp },
              queryParamsHandling: 'merge'
            }).then((success) => {
              console.log('Employee Form - Navigation result:', success);
              if (success) {
                console.log('Employee Form - Navigation successful, list should reload');
              } else {
                console.warn('Employee Form - Navigation may have failed');
              }
            }).catch((err) => {
              console.error('Employee Form - Navigation error:', err);
            });
          }, 1000); 
        },
        error: (err: any) => {
          console.error('Employee Form - Error updating employee:', err);
          console.error('Employee Form - Error status:', err.status);
          console.error('Employee Form - Error message:', err.message);
          console.error('Employee Form - Error details:', JSON.stringify(err, null, 2));
          console.error('Employee Form - Error error object:', err.error);
          
          let errorMessage = 'Failed to update employee';
          
          if (err.status === 400) {
            if (err.error?.message) {
              errorMessage = err.error.message;
            } else if (err.error?.errors) {
              const validationErrors = err.error.errors;
              const errorMessages = Object.keys(validationErrors).map(key => {
                return `${key}: ${Array.isArray(validationErrors[key]) ? validationErrors[key].join(', ') : validationErrors[key]}`;
              });
              errorMessage = `Validation errors: ${errorMessages.join('; ')}`;
            } else if (typeof err.error === 'string') {
              errorMessage = err.error;
            } else {
              errorMessage = 'Invalid data. Please check all fields and try again.';
            }
          } else if (err.status === 401) {
            errorMessage = 'Unauthorized. Please log in again.';
          } else if (err.status === 403) {
            errorMessage = 'Access denied. You do not have permission to update employees.';
          } else if (err.status === 404) {
            errorMessage = 'Employee not found.';
          } else if (err.error?.message) {
            errorMessage = err.error.message;
          } else if (err.message) {
            errorMessage = err.message;
          }
          
          this.error = errorMessage;
          this.isSaving = false;
          this.toastService.error(errorMessage);
          this.cdr.detectChanges();
        }
      });
    } else {
      const createDto: CreateUser = {
        firstName: this.firstName.trim(),
        secondName: this.secondName.trim(),
        thirdName: this.thirdName.trim(),
        lastName: this.lastName.trim(),
        email: this.email.trim(),
        password: this.password,
        phoneNumber: this.phoneNumber.trim(),
        displayName: this.displayName.trim(),
        hireDate: this.hireDate,
        departmentId: this.departmentId || null,
        roleId: 2,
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
          
          let errorMessage = 'Failed to create employee';
          if (err.error) {
            if (typeof err.error === 'string') {
              errorMessage = err.error;
            } else if (err.error.message) {
              errorMessage = err.error.message;
            } else if (err.error.title) {
              errorMessage = err.error.title;
            } else if (err.error.errors) {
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
