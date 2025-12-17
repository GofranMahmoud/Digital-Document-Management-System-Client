import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ReportingService } from '../../../services/reporting.service';
import { EmployeeTaskService } from '../../../services/employee-task.service';
import { UserService } from '../../../services/user.service';
import { AuthService } from '../../../services/auth.service';
import { EmployeeOnboardingReport } from '../../../interfaces/dashboard.interface';
import { EmployeeTask } from '../../../interfaces/employeetask.interface';
import { LoadingSpinner } from '../../../shared/loading-spinner/loading-spinner';
import { finalize } from 'rxjs/operators';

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
  private cdr = inject(ChangeDetectorRef);

  onboardingReport: EmployeeOnboardingReport | null = null;
  upcomingTasks: EmployeeTask[] = [];
  isLoading = false;
  error: string | null = null;
  currentUserId: number | null = null;
  currentEmployeeId: number | null = null;

  ngOnInit(): void {
    console.log('Employee Dashboard - ngOnInit - Component initialized');
    const currentUser = this.authService.getCurrentUser();
    if (currentUser?.userId) {
      this.currentUserId = currentUser.userId;
      this.currentEmployeeId = this.currentUserId;
      console.log('Employee Dashboard - Current employee ID:', this.currentEmployeeId);
      this.loadDashboardData();
    } else if (currentUser?.email) {
      this.userService.getByEmail(currentUser.email).subscribe({
        next: (user: any) => {
          console.log('Employee Dashboard - User response:', user);
          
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
    console.log('Employee Dashboard - Loading dashboard data...');
    if (!this.currentEmployeeId) {
      this.isLoading = false;
      return;
    }

    this.isLoading = true;
    this.error = null;
    this.onboardingReport = null; 
    this.upcomingTasks = []; 
    this.cdr.detectChanges(); 

    this.loadUpcomingTasks(() => {
      this.isLoading = false;
      this.cdr.detectChanges();
      console.log('Employee Dashboard - Loading complete');
    });
  }

  loadUpcomingTasks(onComplete?: () => void): void {
    console.log('Employee Dashboard - Loading upcoming tasks...');
    if (!this.currentEmployeeId) {
      if (onComplete) onComplete();
      return;
    }

    this.taskService.getByEmployee(this.currentEmployeeId)
      .pipe(
        finalize(() => {
          console.log('Employee Dashboard - Tasks loading finalized');
          this.cdr.detectChanges();
        })
      )
      .subscribe({
      next: (tasks: any) => {
        console.log('Employee Dashboard - Tasks response:', tasks);
        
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

        const sevenDaysFromNow = new Date();
        sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);
        
        this.upcomingTasks = taskList
          .filter((task: EmployeeTask) => {
            if (task.status === 3) return false; 
            if (!task.dueDate) return true;
            return new Date(task.dueDate) <= sevenDaysFromNow;
          })
          .slice(0, 5);

        if (!this.onboardingReport) {
          const completed = taskList.filter((t: EmployeeTask) => t.status === 3).length;
          const pending = taskList.filter((t: EmployeeTask) => t.status === 1 || t.status === 2).length;
          const overdue = taskList.filter((t: EmployeeTask) => {
            if (t.status === 3 || !t.dueDate) return false;
            return new Date(t.dueDate) < new Date();
          }).length;
          const total = taskList.length;
          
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
        
        this.cdr.detectChanges(); 
        if (onComplete) onComplete();
      },
      error: (err: any) => {
        console.error('Employee Dashboard - Tasks error:', err);
        console.error('Employee Dashboard - Error details:', JSON.stringify(err, null, 2));
        if (!this.onboardingReport) {
          this.error = 'Failed to load dashboard data. Please try again later.';
        }
        this.cdr.detectChanges(); 
        if (onComplete) onComplete();
      }
    });
  }

  get completionPercentage(): number {
    if (!this.onboardingReport) return 0;
    return this.onboardingReport.completionRate || 0;
  }
}
