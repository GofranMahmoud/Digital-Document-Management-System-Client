import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ReportingService } from '../../../services/reporting.service';
import { EmployeeTaskService } from '../../../services/employee-task.service';
import { UserService } from '../../../services/user.service';
import { AuthService } from '../../../services/auth.service';
import { EmployeeOnboardingReport } from '../../../interfaces/dashboard.interface';
import { EmployeeTask } from '../../../interfaces/employeetask.interface';
import { LoadingSpinner } from '../../../shared/loading-spinner/loading-spinner';

@Component({
  selector: 'app-employee-dashboard-page',
  standalone: true,
  imports: [CommonModule, RouterModule, LoadingSpinner],
  templateUrl: './employee-dashboard-page.html',
  styleUrl: './employee-dashboard-page.css'
})
export class EmployeeDashboardPage implements OnInit {
  private reportingService = inject(ReportingService);
  private taskService = inject(EmployeeTaskService);
  private userService = inject(UserService);
  private authService = inject(AuthService);

  onboardingReport: EmployeeOnboardingReport | null = null;
  upcomingTasks: EmployeeTask[] = [];
  isLoading = false;
  error: string | null = null;
  currentUserId: number | null = null;
  currentEmployeeId: number | null = null;

  ngOnInit(): void {
    const currentUser = this.authService.getCurrentUser();
    if (currentUser?.userId) {
      this.currentUserId = currentUser.userId;
      // Employees are now users, so use userId directly
      this.currentEmployeeId = this.currentUserId;
      this.loadDashboardData();
    } else if (currentUser?.email) {
      // Fallback: get user by email
      this.userService.getByEmail(currentUser.email).subscribe({
        next: (user: any) => {
          console.log('Employee Dashboard - User response:', user);
          
          // Handle different response formats
          let userData = user;
          if (user && typeof user === 'object' && user.data) {
            userData = user.data;
          } else if (Array.isArray(user) && user.length > 0) {
            userData = user[0];
          }
          
          if (userData?.id) {
            this.currentUserId = userData.id;
            this.currentEmployeeId = userData.id;
            this.loadDashboardData();
          } else {
            console.error('Employee Dashboard - No user ID found:', userData);
            this.error = 'User record not found. Please contact HR.';
            this.isLoading = false;
          }
        },
        error: (err: any) => {
          console.error('Employee Dashboard - Failed to load user:', err);
          this.error = 'Failed to load user information. Please try again later.';
          this.isLoading = false;
        }
      });
    } else {
      this.error = 'User not found';
      this.isLoading = false;
    }
  }

  loadDashboardData(): void {
    if (!this.currentEmployeeId) {
      this.isLoading = false;
      return;
    }

    this.isLoading = true;
    this.error = null;

    // Note: The backend endpoint /api/Reporting/employee-onboarding/{id} is not implemented yet
    // So we skip calling it and create the report directly from tasks
    // When the backend endpoint is available, we can uncomment the API call below
    
    // Load tasks - they will create the onboarding report
    this.loadUpcomingTasks(() => {
      // Set loading to false after tasks are loaded
      this.isLoading = false;
    });
  }

  loadUpcomingTasks(onComplete?: () => void): void {
    if (!this.currentEmployeeId) {
      if (onComplete) onComplete();
      return;
    }

    this.taskService.getByEmployee(this.currentEmployeeId).subscribe({
      next: (tasks: any) => {
        console.log('Employee Dashboard - Tasks response:', tasks);
        
        // Handle different response formats
        let taskList: EmployeeTask[] = [];
        if (Array.isArray(tasks)) {
          taskList = tasks;
        } else if (tasks && typeof tasks === 'object') {
          if (Array.isArray(tasks.data)) {
            taskList = tasks.data;
          } else if (Array.isArray(tasks.items)) {
            taskList = tasks.items;
          } else if (Array.isArray(tasks.tasks)) {
            taskList = tasks.tasks;
          }
        }

        // Filter upcoming tasks (not completed, due in next 7 days)
        const sevenDaysFromNow = new Date();
        sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);
        
        this.upcomingTasks = taskList
          .filter((task: EmployeeTask) => {
            if (task.status === 3) return false; // Completed
            if (!task.dueDate) return true;
            return new Date(task.dueDate) <= sevenDaysFromNow;
          })
          .slice(0, 5); // Show top 5

        // If we don't have a report but have tasks, create a default report
        // This handles the case where the report endpoint doesn't exist (404)
        if (!this.onboardingReport) {
          const completed = taskList.filter((t: EmployeeTask) => t.status === 3).length;
          const pending = taskList.filter((t: EmployeeTask) => t.status === 1 || t.status === 2).length;
          const overdue = taskList.filter((t: EmployeeTask) => {
            if (t.status === 3 || !t.dueDate) return false;
            return new Date(t.dueDate) < new Date();
          }).length;
          const total = taskList.length;
          
          // Get employee name if available
          const currentUser = this.authService.getCurrentUser();
          const employeeName = currentUser?.displayName || '';
          
          this.onboardingReport = {
            employeeId: this.currentEmployeeId!,
            employeeName: employeeName,
            hireDate: '',
            totalTasks: total,
            completedTasks: completed,
            pendingTasks: pending,
            overdueTasks: overdue,
            completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
            tasks: taskList
          };
          
          console.log('Employee Dashboard - Created default report from tasks:', this.onboardingReport);
        }
        
        if (onComplete) onComplete();
      },
      error: (err: any) => {
        console.error('Employee Dashboard - Tasks error:', err);
        // If we can't load tasks either, show error
        if (!this.onboardingReport) {
          this.error = 'Failed to load dashboard data. Please try again later.';
        }
        if (onComplete) onComplete();
      }
    });
  }

  get completionPercentage(): number {
    if (!this.onboardingReport) return 0;
    return this.onboardingReport.completionRate || 0;
  }
}
