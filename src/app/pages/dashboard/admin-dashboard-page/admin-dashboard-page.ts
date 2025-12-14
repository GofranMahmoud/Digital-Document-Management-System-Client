import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ReportingService } from '../../../services/reporting.service';
import { DepartmentService } from '../../../services/department.service';
import { UserService } from '../../../services/user.service';
import { DashboardStatistics } from '../../../interfaces/dashboard.interface';
import { LoadingSpinner } from '../../../shared/loading-spinner/loading-spinner';
import { UserRole } from '../../../interfaces/user.interface';

@Component({
  selector: 'app-admin-dashboard-page',
  standalone: true,
  imports: [CommonModule, RouterModule, LoadingSpinner],
  templateUrl: './admin-dashboard-page.html',
  styleUrl: './admin-dashboard-page.css'
})
export class AdminDashboardPage implements OnInit {
  private reportingService = inject(ReportingService);
  private departmentService = inject(DepartmentService);
  private userService = inject(UserService);

  statistics: DashboardStatistics | null = null;
  totalDepartments: number = 0;
  totalHR: number = 0;
  isLoading = false;
  error: string | null = null;

  ngOnInit(): void {
    this.loadDashboardData();
  }

  loadDashboardData(): void {
    this.isLoading = true;
    this.error = null;

    // Load all data in parallel using forkJoin for better performance
    forkJoin({
      statistics: this.reportingService.getDashboardStatistics(),
      departments: this.departmentService.getAll(),
      users: this.userService.getAll()
    }).subscribe({
      next: ({ statistics, departments, users }) => {
        this.statistics = statistics;
        this.totalDepartments = departments.length;
        // Count total users (all users in system)
        const totalUsers = users.length;
        this.statistics = { ...statistics, totalEmployees: totalUsers };
        this.totalHR = users.filter(u => u.roleName === 'HR').length;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Dashboard error:', err);
        this.error = 'Failed to load dashboard data';
        this.isLoading = false;
      }
    });
  }

  refresh(): void {
    this.loadDashboardData();
  }
}

