import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ReportingService } from '../../../services/reporting.service';
import { UserService } from '../../../services/user.service';
import { EmployeeTaskService } from '../../../services/employee-task.service';
import { DashboardStatistics } from '../../../interfaces/dashboard.interface';
import { LoadingSpinner } from '../../../shared/loading-spinner/loading-spinner';
import { finalize } from 'rxjs/operators';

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
  private cdr = inject(ChangeDetectorRef);

  statistics: DashboardStatistics | null = null;
  isLoading = false;
  error: string | null = null;

  ngOnInit(): void {
    console.log('HR Dashboard - ngOnInit - Component initialized');
    this.loadDashboardData();
  }

  loadDashboardData(): void {
    console.log('HR Dashboard - Loading dashboard data...');
    this.isLoading = true;
    this.error = null;
    this.statistics = null; 
    this.cdr.detectChanges(); 

    this.reportingService.getDashboardStatistics()
      .pipe(
        finalize(() => {
          this.isLoading = false;
          this.cdr.detectChanges();
          console.log('HR Dashboard - Loading complete');
        })
      )
      .subscribe({
        next: (data) => {
          console.log('HR Dashboard - Statistics loaded:', data);
          this.statistics = data;
          this.cdr.detectChanges(); 
        },
        error: (err) => {
          this.error = 'Failed to load dashboard data';
          console.error('HR Dashboard - Error loading data:', err);
          console.error('HR Dashboard - Error details:', JSON.stringify(err, null, 2));
          this.cdr.detectChanges(); 
        }
      });
  }

  refresh(): void {
    this.loadDashboardData();
  }
}
