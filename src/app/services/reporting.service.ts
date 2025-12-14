import { Injectable, inject } from "@angular/core";
import { Observable } from "rxjs";
import { CallServerService } from "./call-server.service";
import { DashboardStatistics, OnboardingProgress, TaskProgress, EmployeeOnboardingReport } from "../interfaces/dashboard.interface";
import { EmployeeStatus } from "../interfaces/employeestatus.interface";

@Injectable({
  providedIn: 'root'
})
export class ReportingService {
  private readonly callServer = inject(CallServerService);

  getDashboardStatistics(): Observable<DashboardStatistics> {
    return this.callServer.Get('Reporting/dashboard-statistics');
  }

  getOnboardingProgress(employeeId?: number): Observable<OnboardingProgress[]> {
    const url = employeeId 
      ? `Reporting/onboarding-progress/${employeeId}`
      : 'Reporting/onboarding-progress';
    return this.callServer.Get(url);
  }

  getTaskProgressReport(taskTemplateId?: number): Observable<TaskProgress[]> {
    const url = taskTemplateId
      ? `Reporting/task-progress/${taskTemplateId}`
      : 'Reporting/task-progress';
    return this.callServer.Get(url);
  }

  getEmployeeOnboardingReport(employeeId: number): Observable<EmployeeOnboardingReport> {
    return this.callServer.Get(`Reporting/employee-onboarding/${employeeId}`);
  }

  getCompletedVsPendingReport(): Observable<{ completed: number; pending: number; overdue: number }> {
    return this.callServer.Get('Reporting/completed-vs-pending');
  }
}

