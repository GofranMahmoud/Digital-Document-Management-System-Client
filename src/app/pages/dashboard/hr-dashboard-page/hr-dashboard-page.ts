import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ReportingService } from '../../../services/reporting.service';
import { UserService } from '../../../services/user.service';
import { EmployeeTaskService } from '../../../services/employee-task.service';
import { DashboardStatistics } from '../../../interfaces/dashboard.interface';
import { LoadingSpinner } from '../../../shared/loading-spinner/loading-spinner';

@Component({
  selector: 'app-hr-dashboard-page',
  standalone: true,
  imports: [CommonModule, RouterModule, LoadingSpinner],
  templateUrl: './hr-dashboard-page.html',
  styleUrl: './hr-dashboard-page.css'
})
export class HrDashboardPage implements OnInit {
  private reportingService = inject(ReportingService);
  private userService = inject(UserService);
  private taskService = inject(EmployeeTaskService);

  statistics: DashboardStatistics | null = null;
  isLoading = false;
  error: string | null = null;

  ngOnInit(): void {
    this.loadDashboardData();
  }

  loadDashboardData(): void {
    this.isLoading = true;
    this.error = null;

    this.reportingService.getDashboardStatistics().subscribe({
      next: (data) => {
        this.statistics = data;
        this.isLoading = false;
      },
      error: (err) => {
        this.error = 'Failed to load dashboard data';
        console.error('Dashboard error:', err);
        this.isLoading = false;
      }
    });
  }

  refresh(): void {
    this.loadDashboardData();
  }
}
