import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ReportingService } from '../../../services/reporting.service';
import { DepartmentService } from '../../../services/department.service';
import { UserService } from '../../../services/user.service';
import { DashboardStatistics } from '../../../interfaces/dashboard.interface';
import { LoadingSpinner } from '../../../shared/loading-spinner/loading-spinner';
import { UserRole } from '../../../interfaces/user.interface';
import { finalize } from 'rxjs/operators';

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
  private cdr = inject(ChangeDetectorRef);

  statistics: DashboardStatistics | null = null;
  totalDepartments: number = 0;
  totalHR: number = 0;
  isLoading = false;
  error: string | null = null;

  ngOnInit(): void {
    console.log('Admin Dashboard - ngOnInit - Component initialized');
    this.loadDashboardData();
  }

  loadDashboardData(): void {
    console.log('Admin Dashboard - Loading dashboard data...');
    this.isLoading = true;
    this.error = null;
    this.statistics = null; 
    this.totalDepartments = 0;
    this.totalHR = 0;
    this.cdr.detectChanges(); 

    forkJoin({
      statistics: this.reportingService.getDashboardStatistics(),
      departments: this.departmentService.getAll(),
      users: this.userService.getAll()
    })
      .pipe(
        finalize(() => {
          this.isLoading = false;
          this.cdr.detectChanges();
          console.log('Admin Dashboard - Loading complete');
        })
      )
      .subscribe({
        next: ({ statistics, departments, users }) => {
          console.log('Admin Dashboard - Data loaded:', { statistics, departments: departments.length, users: users.length });
          this.statistics = statistics;
          this.totalDepartments = departments.length;
          const totalUsers = users.length;
          this.statistics = { ...statistics, totalEmployees: totalUsers };
          this.totalHR = users.filter(u => u.roleName === 'HR').length;
          this.cdr.detectChanges(); 
        },
        error: (err) => {
          console.error('Admin Dashboard - Error loading data:', err);
          console.error('Admin Dashboard - Error details:', JSON.stringify(err, null, 2));
          this.error = 'Failed to load dashboard data';
          this.cdr.detectChanges(); 
        }
      });
  }

  refresh(): void {
    this.loadDashboardData();
  }
}

