import { TaskStatus } from "./taskstatus.interface";
import { EmployeeStatus } from "./employeestatus.interface";
import { EmployeeTask } from "./employeetask.interface";

// Dashboard Statistics DTO - matches backend
export interface DashboardStatistics {
  totalEmployees: number;
  activeEmployees: number;
  onboardingEmployees: number;
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
  overdueTasks: number;
}

// Onboarding Progress DTO - matches backend
export interface OnboardingProgress {
  totalEmployees: number;
  completedOnboarding: number;
  inProgress: number;
  notStarted: number;
  completionRate: number;
}

// Task Progress DTO - matches backend
export interface TaskProgress {
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
  inProgressTasks: number;
  canceledTasks: number;
  completionRate: number;
}

// Employee Onboarding Report DTO - matches backend
export interface EmployeeOnboardingReport {
  employeeId: number;
  employeeName: string;
  hireDate: string;
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
  overdueTasks: number;
  completionRate: number;
  tasks: EmployeeTask[];
}

// Completed vs Pending DTO - matches backend
export interface CompletedVsPending {
  completedCount: number;
  pendingCount: number;
  totalCount: number;
  completionPercentage: number;
}

