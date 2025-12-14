import { EmployeeStatus } from "./employeestatus.interface";

export interface CreateEmployee {
  firstName: string;
  secondName: string;
  thirdName: string;
  lastName: string;
  email: string;
  hireDate: string; 
  departmentId?: number | null;
  phoneNumber: string;
  userId: number; // Required: UserId of ready User (Role=Employee, IsActive=true, not linked to any Employee)
  createdBy?: number | null;
}

export interface Employee {
  id: number;
  firstName: string;
  secondName: string;
  thirdName: string;
  lastName: string;
  email: string;
  hireDate: string; 
  isActive: boolean;
  departmentId?: number | null;
  departmentName?: string | null;
  userId?: number | null;
  phoneNumber: string;
  phoneNumberConfirmed: boolean;
  emailConfirmed: boolean;
  status: EmployeeStatus;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface UpdateEmployee {
  firstName: string;
  secondName: string;
  thirdName: string;
  lastName: string;
  email: string;
  hireDate: string; // DateOnly → string
  isActive: boolean;
  departmentId?: number | null;
  phoneNumber: string;
  password?: string | null; // Optional: new password for user account
  status: EmployeeStatus;
  updatedBy?: number | null;
}

export { EmployeeStatus };
