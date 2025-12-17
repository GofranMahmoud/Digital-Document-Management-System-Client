import { EmployeeStatus } from "./employeestatus.interface";
import { TaskStatus } from "./taskstatus.interface";

export interface UserSearchFilter {
  searchTerm?: string;
  departmentId?: number;
  status?: EmployeeStatus;
  isActive?: boolean;
  hireDateFrom?: string; 
  hireDateTo?: string;
  roleId?: number; 
  sortBy?: string; 
  sortOrder?: 'asc' | 'desc'; 
  pageNumber: number; // Default: 1
  pageSize: number; // Default: 10
}

export interface EmployeeSearchFilter {
  searchTerm?: string;
  departmentId?: number;
  status?: EmployeeStatus;
  pageNumber?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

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

export interface DocumentSearchFilter {
  searchTerm?: string;
  employeeTaskId?: number;
  fileName?: string;
  pageNumber?: number;
  pageSize?: number;
}

export interface SearchResult<T> {
  items: T[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
}

