import { TaskStatus } from "./taskstatus.interface";


export interface UpdateEmployeeTask {
  title: string;
  description?: string | null;
  status: TaskStatus;
  dueDate?: string | null;
  updatedBy?: number | null;
}

export interface EmployeeTask {
  id: number;
  employeeId: number;
  employeeName: string;
  taskTemplateId: number;
  taskTemplateName: string;
  title: string;
  description?: string | null;
  status: TaskStatus;
  dueDate?: string | null;
  completedAt?: string | null;
  documentCount: number;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface CreateEmployeeTask {
  employeeId: number;
  taskTemplateId: number;
  title: string;
  description?: string | null;
  dueDate?: string | null;
  createdBy?: number | null;
}
