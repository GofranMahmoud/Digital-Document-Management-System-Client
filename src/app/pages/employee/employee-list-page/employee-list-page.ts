import { Component, OnInit, OnDestroy, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router, NavigationEnd, ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { UserService } from '../../../services/user.service';
import { DepartmentService } from '../../../services/department.service';
import { User, UpdateUser } from '../../../interfaces/user.interface';
import { EmployeeStatus } from '../../../interfaces/employeestatus.interface';
import { Department } from '../../../interfaces/department.interface';
import { UserSearchFilter, SearchResult } from '../../../interfaces/search-filter.interface';
import { LoadingSpinner } from '../../../shared/loading-spinner/loading-spinner';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { ToastService } from '../../../services/toast.service';
import { finalize, filter } from 'rxjs/operators';
import { Subscription } from 'rxjs';
import { EmployeeStatusBadge } from '../../../components/employee/employee-status-badge/employee-status-badge';

@Component({
  selector: 'app-employee-list-page',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    LoadingSpinner,
    DialogModule,
    ButtonModule,
    EmployeeStatusBadge
],
  templateUrl: './employee-list-page.html',
  styleUrl: './employee-list-page.css'
})
export class EmployeeListPage implements OnInit, OnDestroy {
  private userService = inject(UserService);
  private departmentService = inject(DepartmentService);
  private toastService = inject(ToastService);
  private cdr = inject(ChangeDetectorRef);
  router = inject(Router);
  private route = inject(ActivatedRoute);
  private routerSubscription?: Subscription;

  employees: User[] = [];
  departments: Department[] = [];
  searchFilter: UserSearchFilter = {
    pageNumber: 1,
    pageSize: 10,
    sortBy: 'lastName',
    sortOrder: 'asc',
    roleId: 2 // Filter to employees only (RoleId == 2)
  };
  searchResult: SearchResult<User> | null = null;
  isLoading = false;
  error: string | null = null;

  selectedDepartmentId: number | null = null;
  selectedStatus: EmployeeStatus | null = null;
  searchTerm: string = '';

  showEmployeeDialog = false;
  selectedEmployee: User | null = null;

  ngOnInit(): void {
    console.log('Employee List - ngOnInit - Component initialized');
    console.log('Employee List - Loading departments and employees...');
    this.loadDepartments();
    this.loadEmployees();

    this.routerSubscription = this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe((event: any) => {
        const url = event.urlAfterRedirects || event.url || '';
        console.log('Employee List - Navigation event detected:', url);
        console.log('Employee List - Current route:', this.router.url);
        
        if (url === '/employees' || url.startsWith('/employees?') || 
            (url.startsWith('/employees') && !url.includes('/edit') && !url.includes('/create') && !url.match(/\/employees\/\d+$/))) {
          console.log('Employee List - Navigating to employees list, reloading data...');
          this.employees = [];
          this.cdr.detectChanges();
          setTimeout(() => {
            console.log('Employee List - Executing delayed reload...');
            this.loadEmployees();
          }, 200);
        }
      });

    this.route.queryParams.subscribe(params => {
      console.log('Employee List - Query params changed:', params);
      if (params['refresh']) {
        console.log('Employee List - Refresh parameter detected:', params['refresh']);
        console.log('Employee List - Reloading employees...');
        this.employees = [];
        this.searchResult = null;
        this.cdr.detectChanges();
        this.loadEmployees();
        setTimeout(() => {
          this.router.navigate([], {
            relativeTo: this.route,
            queryParams: {},
            replaceUrl: true
          }).then(() => {
            console.log('Employee List - Refresh parameter removed from URL');
          });
        }, 1000);
      }
    });
  }

  ngOnDestroy(): void {
    if (this.routerSubscription) {
      this.routerSubscription.unsubscribe();
    }
  }

  loadDepartments(): void {
    console.log('Employee List - Starting to load departments...');
    this.departmentService.getAll()
      .pipe(
        finalize(() => {
          this.cdr.detectChanges();
          console.log('Employee List - Departments loading complete. Total:', this.departments.length);
        })
      )
      .subscribe({
        next: (departments: any) => {
          console.log('Employee List - Raw response from API:', departments);
          console.log('Employee List - Response type:', typeof departments);
          console.log('Employee List - Is array?', Array.isArray(departments));
          
          let deptList: Department[] = [];
          if (Array.isArray(departments)) {
            deptList = departments;
            console.log('Employee List - Departments is direct array:', deptList.length, 'items');
          } else if (departments && typeof departments === 'object') {
            if (Array.isArray((departments as any).data)) {
              deptList = (departments as any).data;
              console.log('Employee List - Found departments in .data property:', deptList.length, 'items');
            } else if (Array.isArray((departments as any).result)) {
              deptList = (departments as any).result;
              console.log('Employee List - Found departments in .result property:', deptList.length, 'items');
            } else if (Array.isArray((departments as any).items)) {
              deptList = (departments as any).items;
              console.log('Employee List - Found departments in .items property:', deptList.length, 'items');
            } else {
              const keys = Object.keys(departments);
              console.log('Employee List - Response object keys:', keys);
              for (const key of keys) {
                if (Array.isArray((departments as any)[key])) {
                  deptList = (departments as any)[key];
                  console.log('Employee List - Found departments in .' + key + ' property:', deptList.length, 'items');
                  break;
                }
              }
            }
          }
          
          this.departments = deptList || [];
          this.cdr.detectChanges(); 
          console.log('Employee List - Final departments array:', this.departments);
          console.log('Employee List - Total departments:', this.departments.length);
          
          if (this.departments.length === 0) {
            console.warn('Employee List - No departments found in response.');
            console.warn('Employee List - Raw response was:', JSON.stringify(departments, null, 2));
          }
        },
        error: (err: any) => {
          console.error('Employee List - Failed to load departments:', err);
          console.error('Employee List - Error status:', err.status);
          console.error('Employee List - Error message:', err.message);
          console.error('Employee List - Error details:', JSON.stringify(err, null, 2));
          this.departments = [];
          this.cdr.detectChanges(); 
        }
      });
  }

  loadEmployees(): void {
    console.log('Employee List - loadEmployees called');
    console.log('Employee List - Current employees count before reload:', this.employees.length);
    this.isLoading = true;
    this.error = null;
    const previousCount = this.employees.length;
    this.employees = []; 
    this.searchResult = null; 
    this.cdr.detectChanges(); 
    console.log('Employee List - Cleared employees array, previous count:', previousCount);

    if (!this.searchTerm && !this.selectedDepartmentId && !this.selectedStatus) {
      console.log('Employee List - Loading all employees...');
      this.userService.getAllEmployees()
        .pipe(
          finalize(() => {
            this.isLoading = false;
            this.cdr.detectChanges();
            console.log('Employee List - Loading complete. Total:', this.employees.length);
          })
        )
        .subscribe({
          next: (employees: any) => {
            console.log('Employee List - Raw getAllEmployees response:', employees);
            console.log('Employee List - Response type:', typeof employees);
            console.log('Employee List - Is array?', Array.isArray(employees));
            
            let employeeList: User[] = [];
            if (Array.isArray(employees)) {
              employeeList = employees;
              console.log('Employee List - Direct array:', employeeList.length);
            } else if (employees && typeof employees === 'object') {
              if (Array.isArray(employees.data)) {
                employeeList = employees.data;
                console.log('Employee List - From .data:', employeeList.length);
              } else if (Array.isArray(employees.items)) {
                employeeList = employees.items;
                console.log('Employee List - From .items:', employeeList.length);
              } else if (Array.isArray(employees.result)) {
                employeeList = employees.result;
                console.log('Employee List - From .result:', employeeList.length);
              }
            }
            
            console.log('Employee List - Setting employees array with', employeeList.length, 'items');
            this.employees = [...employeeList]; 
            this.cdr.markForCheck(); 
            this.cdr.detectChanges();
            console.log('Employee List - Loaded employees:', this.employees.length);
            console.log('Employee List - Sample employee:', this.employees.length > 0 ? {
              id: this.employees[0].id,
              name: `${this.employees[0].firstName} ${this.employees[0].lastName}`,
              email: this.employees[0].email,
              status: this.employees[0].status
            } : 'No employees');
          },
          error: (err: any) => {
            console.error('Employee List - getAllEmployees error:', err);
            console.error('Employee List - Error details:', JSON.stringify(err, null, 2));
            this.loadEmployeesWithSearch();
          }
        });
    } else {
      this.loadEmployeesWithSearch();
    }
  }

  loadEmployeesWithSearch(): void {
    console.log('Employee List - loadEmployeesWithSearch called');
    console.log('Employee List - Search filter:', {
      searchTerm: this.searchTerm,
      departmentId: this.selectedDepartmentId,
      status: this.selectedStatus
    });
    
    this.isLoading = true;
    this.error = null;
    this.cdr.detectChanges();
    
    let statusValue: EmployeeStatus | undefined = undefined;
    if (this.selectedStatus !== null && this.selectedStatus !== undefined) {
      if (typeof this.selectedStatus === 'string') {
        statusValue = parseInt(this.selectedStatus, 10) as EmployeeStatus;
      } else {
        statusValue = this.selectedStatus as EmployeeStatus;
      }
    }
    
    let departmentIdValue: number | undefined = undefined;
    if (this.selectedDepartmentId !== null && this.selectedDepartmentId !== undefined) {
      if (typeof this.selectedDepartmentId === 'string') {
        departmentIdValue = parseInt(this.selectedDepartmentId, 10);
      } else {
        departmentIdValue = this.selectedDepartmentId;
      }
    }
    
    this.searchFilter.searchTerm = this.searchTerm?.trim() || undefined;
    this.searchFilter.departmentId = departmentIdValue;
    this.searchFilter.status = statusValue;
    this.searchFilter.roleId = 2; 

    console.log('Employee List - Final searchFilter being sent:', this.searchFilter);

    this.userService.search(this.searchFilter)
      .pipe(
        finalize(() => {
    
        })
      )
      .subscribe({
        next: (result: any) => {
          console.log('Employee List - Search response:', result);
          console.log('Employee List - Search response type:', typeof result);
          
          let employeeList: User[] = [];
          
          if (result && typeof result === 'object') {
            if (Array.isArray(result.items)) {
              employeeList = result.items;
              this.searchResult = result;
              console.log('Employee List - Search result from .items:', employeeList.length);
            } else if (Array.isArray(result.data)) {
              employeeList = result.data;
              console.log('Employee List - Search result from .data:', employeeList.length);
              this.searchResult = {
                items: result.data,
                totalCount: result.totalCount || result.data.length,
                pageNumber: result.pageNumber || 1,
                pageSize: result.pageSize || 10,
                totalPages: result.totalPages || 1
              };
            } else if (Array.isArray(result)) {
              employeeList = result;
              console.log('Employee List - Search result direct array:', employeeList.length);
              this.searchResult = {
                items: result,
                totalCount: result.length,
                pageNumber: 1,
                pageSize: result.length,
                totalPages: 1
              };
            } else {
              console.warn('Employee List - Unknown search result format');
              employeeList = [];
            }
          } else if (Array.isArray(result)) {
            employeeList = result;
            console.log('Employee List - Search result direct array (2):', employeeList.length);
            this.searchResult = {
              items: result,
              totalCount: result.length,
              pageNumber: 1,
              pageSize: result.length,
              totalPages: 1
            };
          } else {
            console.warn('Employee List - Invalid search result');
            employeeList = [];
          }
          
          this.employees = [...employeeList];
          this.error = null; 
          this.isLoading = false; 
          console.log('Employee List - Setting employees from search with', this.employees.length, 'items');
          this.cdr.markForCheck(); 
          this.cdr.detectChanges(); 
          console.log('Employee List - Loaded employees from search:', this.employees.length);
          console.log('Employee List - Sample employee:', this.employees.length > 0 ? {
            id: this.employees[0].id,
            name: `${this.employees[0].firstName} ${this.employees[0].lastName}`,
            email: this.employees[0].email,
            status: this.employees[0].status
          } : 'No employees');
        },
        error: (err: any) => {
          console.error('Employee List - Search error:', err);
          console.error('Employee List - Error status:', err.status);
          console.error('Employee List - Error details:', JSON.stringify(err, null, 2));
          
          if (err.status === 405 || err.status === 404) {
            console.warn('Employee List - Search endpoint not available (405/404), falling back to client-side filtering');
          } else {
            console.warn('Employee List - Search failed, falling back to client-side filtering');
          }
          
          this.isLoading = true;
          this.error = null;
          this.cdr.detectChanges();
          
          this.userService.getAllEmployees()
            .pipe(
              finalize(() => {
                this.isLoading = false;
                this.cdr.detectChanges();
                console.log('Employee List - Fallback complete. Total:', this.employees.length);
              })
            )
            .subscribe({
              next: (employees: any) => {
                console.log('Employee List - Fallback getAllEmployees response:', employees);
                
                let employeeList: User[] = [];
                if (Array.isArray(employees)) {
                  employeeList = employees;
                } else if (employees && typeof employees === 'object') {
                  if (Array.isArray(employees.data)) {
                    employeeList = employees.data;
                  } else if (Array.isArray(employees.items)) {
                    employeeList = employees.items;
                  } else if (Array.isArray(employees.result)) {
                    employeeList = employees.result;
                  }
                }
                
                let filteredList = employeeList;
                
                console.log('Employee List - Starting with', filteredList.length, 'employees for filtering');
                console.log('Employee List - Filter criteria:', {
                  searchTerm: this.searchTerm,
                  selectedDepartmentId: this.selectedDepartmentId,
                  selectedStatus: this.selectedStatus,
                  selectedStatusType: typeof this.selectedStatus,
                  selectedDepartmentIdType: typeof this.selectedDepartmentId
                });
                
                if (this.searchTerm && this.searchTerm.trim()) {
                  const term = this.searchTerm.toLowerCase().trim();
                  const beforeCount = filteredList.length;
                  filteredList = filteredList.filter(emp => 
                    emp.firstName?.toLowerCase().includes(term) ||
                    emp.lastName?.toLowerCase().includes(term) ||
                    emp.email?.toLowerCase().includes(term) ||
                    emp.displayName?.toLowerCase().includes(term) ||
                    `${emp.firstName} ${emp.lastName}`.toLowerCase().includes(term)
                  );
                  console.log('Employee List - Filtered by search term:', beforeCount, '->', filteredList.length);
                }
                
                if (this.selectedDepartmentId !== null && this.selectedDepartmentId !== undefined) {
                  const beforeCount = filteredList.length;
                  const deptId = typeof this.selectedDepartmentId === 'string' 
                    ? parseInt(this.selectedDepartmentId, 10) 
                    : this.selectedDepartmentId;
                  filteredList = filteredList.filter(emp => {
                    const empDeptId = emp.departmentId;
                    const matches = empDeptId === deptId;
                    if (!matches && empDeptId && deptId) {
                      return Number(empDeptId) === Number(deptId);
                    }
                    return matches;
                  });
                  console.log('Employee List - Filtered by department:', beforeCount, '->', filteredList.length, '(looking for deptId:', deptId, ')');
                }
                
                if (this.selectedStatus !== null && this.selectedStatus !== undefined) {
                  const beforeCount = filteredList.length;
                  const statusValue = typeof this.selectedStatus === 'string' 
                    ? parseInt(this.selectedStatus, 10) 
                    : this.selectedStatus;
                  filteredList = filteredList.filter(emp => {
                    const empStatus = emp.status;
                    return Number(empStatus) === Number(statusValue);
                  });
                  console.log('Employee List - Filtered by status:', beforeCount, '->', filteredList.length, '(looking for status:', statusValue, ')');
                }
                
                console.log('Employee List - Final filtered count:', filteredList.length);
                
                this.employees = [...filteredList];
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
                console.log('Employee List - Fallback loaded and filtered:', this.employees.length, 'employees');
              },
              error: (fallbackErr: any) => {
                console.error('Employee List - Fallback also failed:', fallbackErr);
                console.error('Employee List - Fallback error status:', fallbackErr?.status);
                console.error('Employee List - Fallback error details:', JSON.stringify(fallbackErr, null, 2));
                
                let errorMsg = 'Failed to load employees';
                
                if (fallbackErr?.status === 0) {
                  errorMsg = 'Cannot connect to server. Please check if the backend API is running.';
                } else if (fallbackErr?.status === 401) {
                  errorMsg = 'Unauthorized. Please log in again.';
                } else if (fallbackErr?.status === 403) {
                  errorMsg = 'Access denied. You do not have permission to view employees.';
                } else if (fallbackErr?.error?.message) {
                  errorMsg = fallbackErr.error.message;
                } else if (fallbackErr?.message) {
                  errorMsg = fallbackErr.message;
                } else {
                  errorMsg = 'Failed to load employees. Please check your connection and try again.';
                }
                
                this.error = errorMsg;
                this.employees = [];
                this.searchResult = null;
                this.toastService.error(errorMsg);
                this.cdr.detectChanges();
              }
            });
        }
      });
  }

  onSearch(): void {
    console.log('Employee List - onSearch called');
    console.log('Employee List - Search parameters:', {
      searchTerm: this.searchTerm,
      selectedDepartmentId: this.selectedDepartmentId,
      selectedStatus: this.selectedStatus,
      selectedStatusType: typeof this.selectedStatus
    });
    
    let statusValue: EmployeeStatus | undefined = undefined;
    if (this.selectedStatus !== null && this.selectedStatus !== undefined) {
      if (typeof this.selectedStatus === 'string') {
        statusValue = parseInt(this.selectedStatus, 10) as EmployeeStatus;
      } else {
        statusValue = this.selectedStatus as EmployeeStatus;
      }
    }
    
    let departmentIdValue: number | undefined = undefined;
    if (this.selectedDepartmentId !== null && this.selectedDepartmentId !== undefined) {
      if (typeof this.selectedDepartmentId === 'string') {
        departmentIdValue = parseInt(this.selectedDepartmentId, 10);
      } else {
        departmentIdValue = this.selectedDepartmentId;
      }
    }
    
    this.searchFilter.searchTerm = this.searchTerm?.trim() || undefined;
    this.searchFilter.departmentId = departmentIdValue;
    this.searchFilter.status = statusValue;
    this.searchFilter.pageNumber = 1;
    this.error = null; 
    
    console.log('Employee List - Updated searchFilter:', this.searchFilter);
    this.loadEmployees();
  }

  resetSearch(): void {
    console.log('Employee List - resetSearch called');
    this.searchTerm = '';
    
    this.searchFilter.searchTerm = undefined;
    this.searchFilter.departmentId = this.selectedDepartmentId || undefined;
    this.searchFilter.status = this.selectedStatus || undefined;
    this.searchFilter.pageNumber = 1;
    this.error = null;
    
    console.log('Employee List - Reset search term, keeping filters');
    this.loadEmployees();
  }

  onFilterChange(): void {
    console.log('Employee List - onFilterChange called');
    console.log('Employee List - Filter values:', {
      selectedDepartmentId: this.selectedDepartmentId,
      selectedStatus: this.selectedStatus,
      selectedStatusType: typeof this.selectedStatus
    });
    
    let statusValue: EmployeeStatus | undefined = undefined;
    if (this.selectedStatus !== null && this.selectedStatus !== undefined) {
      if (typeof this.selectedStatus === 'string') {
        statusValue = parseInt(this.selectedStatus, 10) as EmployeeStatus;
      } else {
        statusValue = this.selectedStatus as EmployeeStatus;
      }
    }
    
    let departmentIdValue: number | undefined = undefined;
    if (this.selectedDepartmentId !== null && this.selectedDepartmentId !== undefined) {
      if (typeof this.selectedDepartmentId === 'string') {
        departmentIdValue = parseInt(this.selectedDepartmentId, 10);
      } else {
        departmentIdValue = this.selectedDepartmentId;
      }
    }
    
    this.searchFilter.departmentId = departmentIdValue;
    this.searchFilter.status = statusValue;
    this.searchFilter.searchTerm = this.searchTerm?.trim() || undefined;
    this.searchFilter.pageNumber = 1;
    this.error = null;
    
    console.log('Employee List - Updated searchFilter after filter change:', this.searchFilter);
    this.loadEmployees();
  }

  clearFilters(): void {
    console.log('Employee List - clearFilters called');
    this.searchTerm = '';
    this.selectedDepartmentId = null;
    this.selectedStatus = null;
    
    this.searchFilter.searchTerm = undefined;
    this.searchFilter.departmentId = undefined;
    this.searchFilter.status = undefined;
    this.searchFilter.pageNumber = 1;
    this.error = null;
    
    console.log('Employee List - Cleared all filters');
    this.loadEmployees();
  }

  onPageChange(page: number): void {
    this.searchFilter.pageNumber = page;
    this.loadEmployees();
  }

  toggleEmployeeStatus(employee: User): void {
    const isCurrentlyActive = employee.isActive;
    const updateDto: UpdateUser = {
      firstName: employee.firstName,
      secondName: employee.secondName,
      thirdName: employee.thirdName,
      lastName: employee.lastName,
      email: employee.email,
      hireDate: employee.hireDate,
      isActive: !isCurrentlyActive,
      departmentId: employee.departmentId,
      phoneNumber: employee.phoneNumber,
      displayName: employee.displayName,
      status: employee.status,
      roleId: employee.roleId
    };

    this.userService.update(employee.id, updateDto).subscribe({
      next: () => {
        employee.isActive = !isCurrentlyActive;
        this.loadEmployees();
      },
      error: (err: any) => {
        this.error = `Failed to ${isCurrentlyActive ? 'deactivate' : 'activate'} employee`;
        console.error('Toggle status error:', err);
      }
    });
  }

  showEmployeeDetails(employee: User): void {
    console.log('Employee List - showEmployeeDetails called with employee:', employee);
    if (!employee) {
      console.error('Employee List - No employee provided to showEmployeeDetails');
      this.toastService.error('Employee data is missing');
      return;
    }
    
    this.selectedEmployee = { ...employee };
    this.showEmployeeDialog = true;
    
    console.log('Employee List - Selected employee:', this.selectedEmployee);
    console.log('Employee List - showEmployeeDialog set to:', this.showEmployeeDialog);
    
    this.cdr.markForCheck();
    setTimeout(() => {
      this.cdr.detectChanges();
      console.log('Employee List - Change detection triggered after timeout');
    }, 0);
  }

  closeEmployeeDialog(): void {
    console.log('Employee List - closeEmployeeDialog called');
    this.showEmployeeDialog = false;
    this.selectedEmployee = null;
    this.cdr.detectChanges();
  }

  getStatusLabel(status: EmployeeStatus): string {
    const labels: Record<EmployeeStatus, string> = {
      [EmployeeStatus.Onboarding]: 'Onboarding',
      [EmployeeStatus.Active]: 'Active',
      [EmployeeStatus.Inactive]: 'Inactive',
      [EmployeeStatus.Archived]: 'Archived'
    };
    return labels[status] || 'Unknown';
  }

  get totalPages(): number {
    return this.searchResult?.totalPages || 0;
  }

  get currentPage(): number {
    return this.searchFilter.pageNumber || 1;
  }
}
