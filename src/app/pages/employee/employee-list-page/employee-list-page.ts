import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { UserService } from '../../../services/user.service';
import { DepartmentService } from '../../../services/department.service';
import { User, UpdateUser } from '../../../interfaces/user.interface';
import { EmployeeStatus } from '../../../interfaces/employeestatus.interface';
import { Department } from '../../../interfaces/department.interface';
import { UserSearchFilter, SearchResult } from '../../../interfaces/search-filter.interface';
import { LoadingSpinner } from '../../../shared/loading-spinner/loading-spinner';
import { EmployeeStatusBadge } from '../../../components/employee/employee-status-badge/employee-status-badge';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';

@Component({
  selector: 'app-employee-list-page',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    LoadingSpinner,
    EmployeeStatusBadge,
    DialogModule,
    ButtonModule
  ],
  templateUrl: './employee-list-page.html',
  styleUrl: './employee-list-page.css'
})
export class EmployeeListPage implements OnInit {
  private userService = inject(UserService);
  private departmentService = inject(DepartmentService);
  router = inject(Router);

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

  // Filter states
  selectedDepartmentId: number | null = null;
  selectedStatus: EmployeeStatus | null = null;
  searchTerm: string = '';

  // Employee detail dialog
  showEmployeeDialog = false;
  selectedEmployee: User | null = null;

  ngOnInit(): void {
    this.loadDepartments();
    this.loadEmployees();
  }

  loadDepartments(): void {
    console.log('Employee List - Starting to load departments...');
    this.departmentService.getAll().subscribe({
      next: (departments: any) => {
        console.log('Employee List - Raw response from API:', departments);
        console.log('Employee List - Response type:', typeof departments);
        console.log('Employee List - Is array?', Array.isArray(departments));
        
        // Handle different response formats
        let deptList: Department[] = [];
        if (Array.isArray(departments)) {
          deptList = departments;
          console.log('Employee List - Departments is direct array:', deptList.length, 'items');
        } else if (departments && typeof departments === 'object') {
          // Check for common response wrapper formats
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
            // Try to extract array from any property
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
        
        // For filtering, show all departments (not just active)
        this.departments = deptList || [];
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
        // Don't show error to user, just log it
      }
    });
  }

  loadEmployees(): void {
    this.isLoading = true;
    this.error = null;

    // If no filters are applied, use getAllEmployees() for better performance
    if (!this.searchTerm && !this.selectedDepartmentId && !this.selectedStatus) {
      this.userService.getAllEmployees().subscribe({
        next: (employees: any) => {
          console.log('Employee List - Raw getAllEmployees response:', employees);
          
          // Handle different response formats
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
          
          this.employees = employeeList;
          this.isLoading = false;
          console.log('Employee List - Loaded employees:', this.employees.length);
        },
        error: (err: any) => {
          console.error('Employee List - getAllEmployees error:', err);
          // Fallback to search if getAllEmployees fails
          this.loadEmployeesWithSearch();
        }
      });
    } else {
      // Use search when filters are applied
      this.loadEmployeesWithSearch();
    }
  }

  loadEmployeesWithSearch(): void {
    // Apply filters - ensure roleId is set to 2 (employees)
    this.searchFilter.searchTerm = this.searchTerm || undefined;
    this.searchFilter.departmentId = this.selectedDepartmentId || undefined;
    this.searchFilter.status = this.selectedStatus || undefined;
    this.searchFilter.roleId = 2; // Always filter to employees only

    this.userService.search(this.searchFilter).subscribe({
      next: (result: any) => {
        console.log('Employee List - Search response:', result);
        
        // Handle different response formats
        if (result && typeof result === 'object') {
          if (Array.isArray(result.items)) {
            this.searchResult = result;
            this.employees = result.items;
          } else if (Array.isArray(result.data)) {
            this.employees = result.data;
            this.searchResult = {
              items: result.data,
              totalCount: result.totalCount || result.data.length,
              pageNumber: result.pageNumber || 1,
              pageSize: result.pageSize || 10,
              totalPages: result.totalPages || 1
            };
          } else if (Array.isArray(result)) {
            this.employees = result;
            this.searchResult = {
              items: result,
              totalCount: result.length,
              pageNumber: 1,
              pageSize: result.length,
              totalPages: 1
            };
          } else {
            this.employees = [];
          }
        } else if (Array.isArray(result)) {
          this.employees = result;
          this.searchResult = {
            items: result,
            totalCount: result.length,
            pageNumber: 1,
            pageSize: result.length,
            totalPages: 1
          };
        } else {
          this.employees = [];
        }
        
        this.isLoading = false;
        console.log('Employee List - Loaded employees from search:', this.employees.length);
      },
      error: (err: any) => {
        this.error = 'Failed to load employees';
        console.error('Employee list error:', err);
        this.isLoading = false;
        this.employees = [];
      }
    });
  }

  onSearch(): void {
    this.searchFilter.pageNumber = 1;
    this.loadEmployees();
  }

  resetSearch(): void {
    this.searchTerm = '';
    this.searchFilter.pageNumber = 1;
    this.loadEmployees();
  }

  onFilterChange(): void {
    this.searchFilter.pageNumber = 1;
    this.loadEmployees();
  }

  clearFilters(): void {
    this.searchTerm = '';
    this.selectedDepartmentId = null;
    this.selectedStatus = null;
    this.searchFilter.pageNumber = 1;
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
        // Update local state immediately for better UX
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
    console.log('showEmployeeDetails called with employee:', employee);
    this.selectedEmployee = employee;
    this.showEmployeeDialog = true;
    console.log('showEmployeeDialog set to:', this.showEmployeeDialog);
  }

  closeEmployeeDialog(): void {
    this.showEmployeeDialog = false;
    this.selectedEmployee = null;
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
