import { TaskStatus } from "./taskstatus.interface";
import { EmployeeStatus } from "./employeestatus.interface";
import { EmployeeTask } from "./employeetask.interface";

export interface DashboardStatistics {
  totalEmployees: number;
  activeEmployees: number;
  onboardingEmployees: number;
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
  overdueTasks: number;
}

export interface OnboardingProgress {
  totalEmployees: number;
  completedOnboarding: number;
  inProgress: number;
  notStarted: number;
  completionRate: number;
}

export interface TaskProgress {
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
  inProgressTasks: number;
  canceledTasks: number;
  completionRate: number;
}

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

export interface CompletedVsPending {
  completedCount: number;
  pendingCount: number;
  totalCount: number;
  completionPercentage: number;
}

