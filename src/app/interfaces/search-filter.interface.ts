import { EmployeeStatus } from "./employeestatus.interface";
import { TaskStatus } from "./taskstatus.interface";

// User Search DTO - replaces EmployeeSearchFilter, matches backend UserSearchDto
export interface UserSearchFilter {
  searchTerm?: string;
  departmentId?: number;
  status?: EmployeeStatus;
  isActive?: boolean;
  hireDateFrom?: string; // DateOnly format (YYYY-MM-DD)
  hireDateTo?: string; // DateOnly format (YYYY-MM-DD)
  roleId?: number; // NEW - Can filter by role
  sortBy?: string; // Default: "LastName"
  sortOrder?: 'asc' | 'desc'; // Default: "asc"
  pageNumber: number; // Default: 1
  pageSize: number; // Default: 10
}

// Legacy Employee Search DTO - kept for backward compatibility, use UserSearchFilter instead
export interface EmployeeSearchFilter {
  searchTerm?: string;
  departmentId?: number;
  status?: EmployeeStatus;
  pageNumber?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

// Employee Task Search DTO - matches backend
export interface EmployeeTaskSearchFilter {
  searchTerm?: string;
  employeeId?: number;
  status?: TaskStatus;
  taskTemplateId?: number;
  dueDateFrom?: string;
  dueDateTo?: string;
  pageNumber?: number;
  pageSize?: number;
}

// Document Search DTO - matches backend
export interface DocumentSearchFilter {
  searchTerm?: string;
  employeeTaskId?: number;
  fileName?: string;
  pageNumber?: number;
  pageSize?: number;
}

// Generic Search Result - matches backend
export interface SearchResult<T> {
  items: T[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
}

