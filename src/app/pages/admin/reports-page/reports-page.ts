import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ReportingService } from '../../../services/reporting.service';
import { DepartmentService } from '../../../services/department.service';
import { UserService } from '../../../services/user.service';
import { EmployeeTaskService } from '../../../services/employee-task.service';
import { DocumentService } from '../../../services/document.service';
import { DashboardStatistics, EmployeeOnboardingReport } from '../../../interfaces/dashboard.interface';
import { UserRole } from '../../../interfaces/user.interface';
import { Employee } from '../../../interfaces/employee.interface';
import { Department } from '../../../interfaces/department.interface';
import { EmployeeTask } from '../../../interfaces/employeetask.interface';
import { Document } from '../../../interfaces/document.interface';
import { LoadingSpinner } from '../../../shared/loading-spinner/loading-spinner';
import { PdfGenerationService } from '../../../services/pdf-generation.service';
import { CallServerService } from '../../../services/call-server.service';
import { ToastService } from '../../../services/toast.service';
import { forkJoin, of } from 'rxjs';
import { catchError, finalize } from 'rxjs/operators';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-reports-page',
  standalone: true,
  imports: [CommonModule, RouterModule, LoadingSpinner , FormsModule],
  templateUrl: './reports-page.html',
  styleUrl: './reports-page.css'
})
export class ReportsPage implements OnInit {
  private reportingService = inject(ReportingService);
  private userService = inject(UserService);
  private departmentService = inject(DepartmentService);
  private taskService = inject(EmployeeTaskService);
  private documentService = inject(DocumentService);
  private pdfGenerationService = inject(PdfGenerationService);
  private callServerService = inject(CallServerService);
  private toastService = inject(ToastService);
  private cdr = inject(ChangeDetectorRef);

  isLoading = false;
  error: string | null = null;

  statistics: DashboardStatistics | null = null;
  totalDepartments: number = 0;
  totalHR: number = 0;
  totalEmployees: number = 0;
  totalUsers: number = 0;

  departmentBreakdown: Array<{ name: string; count: number; completionPercentage: number }> = [];

  roleBreakdown: Array<{ role: string; count: number }> = [];

  employeeTaskProgress: Array<{
    employee: Employee;
    completed: number;
    pending: number;
    total: number;
    completionPercentage: number;
  }> = [];

  documentStatus: {
    approved: number;
    pending: number;
    reuploadRequested: number;
    missing: number;
    total: number;
  } = {
    approved: 0,
    pending: 0,
    reuploadRequested: 0,
    missing: 0,
    total: 0
  };

  allEmployees: Employee[] = [];
  allUsers: Employee[] = []; 
  allDepartments: Department[] = [];
  allTasks: EmployeeTask[] = [];
  allDocuments: Document[] = [];

  ngOnInit(): void {
    console.log('Reports Page - ngOnInit - Component initialized');
    this.loadReports();
  }

  loadReports(): void {
    console.log('Reports Page - Loading reports...');
    this.isLoading = true;
    this.error = null;
    
    this.statistics = null;
    this.totalDepartments = 0;
    this.totalHR = 0;
    this.totalEmployees = 0;
    this.totalUsers = 0;
    this.departmentBreakdown = [];
    this.roleBreakdown = [];
    this.employeeTaskProgress = [];
    this.documentStatus = { approved: 0, pending: 0, reuploadRequested: 0, missing: 0, total: 0 };
    this.allEmployees = [];
    this.allUsers = [];
    this.allDepartments = [];
    this.allTasks = [];
    this.allDocuments = [];
    this.cdr.detectChanges(); 

    this.loadAdditionalData();
  }

  loadAdditionalData(): void {
    console.log('Reports Page - Loading additional data...');
    forkJoin({
      departments: this.departmentService.getAll().pipe(
        catchError((err: any) => {
          console.error('Reports Page - Error loading departments:', err);
          return of([]);
        })
      ),
      users: this.userService.getAll().pipe(
        catchError((err: any) => {
          if (err.status === 403) {
            console.warn('Reports Page - 403 Forbidden: User does not have permission to access users list. This is normal for HR users. Will calculate from employees.');
          } else {
            console.error('Reports Page - Error loading users:', err);
          }
          return of([]); 
        })
      ),
      employees: this.userService.getAllEmployees().pipe(
        catchError((err: any) => {
          console.error('Reports Page - Error loading employees:', err);
          return of([]);
        })
      ),
      tasks: this.taskService.getAll().pipe(
        catchError((err: any) => {
          console.error('Reports Page - Error loading tasks:', err);
          return of([]);
        })
      ),
      documents: this.documentService.getAll().pipe(
        catchError((err: any) => {
          console.error('Reports Page - Error loading documents:', err);
          return of([]);
        })
      ),
      statistics: this.reportingService.getDashboardStatistics().pipe(
        catchError((err: any) => {
          console.error('Reports Page - Error loading statistics:', err);
          return of(null);
        })
      )
    })
      .pipe(
        finalize(() => {
          this.isLoading = false;
          this.cdr.detectChanges();
          console.log('Reports Page - Loading complete');
        })
      )
      .subscribe({
      next: ({ departments, users, employees, tasks, documents, statistics }: any) => {
        console.log('Reports Page - Loading data:', { departments, users, employees, tasks, documents, statistics });
        
        this.allDepartments = Array.isArray(departments) ? departments : ((departments as any)?.data || (departments as any)?.items || []);
        this.allEmployees = Array.isArray(employees) ? employees : ((employees as any)?.data || (employees as any)?.items || []);
        
        if (Array.isArray(users)) {
          this.allUsers = users;
        } else if (users && typeof users === 'object') {
          this.allUsers = (users as any).data || (users as any).items || (users as any).result || [];
        } else {
          this.allUsers = this.allEmployees;
        }
        
        this.allTasks = Array.isArray(tasks) ? tasks : ((tasks as any)?.data || (tasks as any)?.items || []);
        this.allDocuments = Array.isArray(documents) ? documents : ((documents as any)?.data || (documents as any)?.items || []);
        
        if (statistics) {
          this.statistics = Array.isArray(statistics) ? statistics[0] : statistics;
        }

        console.log('Reports Page - Processed data:', {
          departments: this.allDepartments.length,
          users: this.allUsers.length,
          employees: this.allEmployees.length,
          tasks: this.allTasks.length,
          documents: this.allDocuments.length
        });

        this.totalDepartments = this.allDepartments.length;
        this.departmentBreakdown = this.allDepartments.map((dept: any) => {
          const deptUsers = this.allUsers.filter((u: any) => u.departmentId === dept.id);
          const deptTasks = this.allTasks.filter((t: any) => 
            deptUsers.some((u: any) => u.id === t.employeeId)
          );
          const completed = deptTasks.filter((t: any) => t.status === 3).length;
          const total = deptTasks.length;
          const completionPercentage = total > 0 ? Math.round((completed / total) * 100) : 0;

          console.log(`Reports Page - Department ${dept.name}:`, {
            users: deptUsers.length,
            tasks: total,
            completed: completed,
            percentage: completionPercentage
          });

          return {
            name: dept.name,
            count: deptUsers.length,
            completionPercentage
          };
        });

        console.log('Reports Page - All Users array:', this.allUsers);
        console.log('Reports Page - Sample user:', this.allUsers[0]);
        
        if (this.allUsers.length === 0) {
          console.warn('Reports Page - No users data available (may be 403 Forbidden). Trying statistics...');
          
          if (this.statistics && typeof this.statistics === 'object') {
            const stats = this.statistics as any;
            this.totalUsers = stats.totalUsers || this.allEmployees.length;
            this.totalHR = stats.totalHR || 0;
            this.totalEmployees = stats.totalEmployees || this.allEmployees.length;
            
            console.log('Reports Page - Using statistics:', {
              totalUsers: this.totalUsers,
              totalHR: this.totalHR,
              totalEmployees: this.totalEmployees
            });
          } else {
            this.totalUsers = this.allEmployees.length;
            this.totalEmployees = this.allEmployees.length;
            this.totalHR = 0; 
          }
          
          this.roleBreakdown = [
            { role: 'Employee', count: this.totalEmployees },
            { role: 'HR', count: this.totalHR },
            { role: 'Admin', count: this.totalUsers - this.totalEmployees - this.totalHR }
          ];
          
          console.log('Reports Page - Calculated counts:', {
            totalUsers: this.totalUsers,
            totalHR: this.totalHR,
            totalEmployees: this.totalEmployees
          });
        } else {
          const getRoleString = (user: any): string | null => {
            if (!user) return null;
            if (user.roleName && typeof user.roleName === 'string') {
              return user.roleName.trim();
            }
            if (user.role && typeof user.role === 'string') {
              return user.role.trim();
            }
            if (user.role && typeof user.role === 'number') {
              
              return null;
            }
            return null;
          };
          
          this.totalUsers = this.allUsers.length;
          
          console.log('Reports Page - All users for HR filtering:', this.allUsers);
          console.log('Reports Page - Total users in array:', this.allUsers.length);
          
          if (this.allUsers.length > 0) {
            this.allUsers.forEach((u: any, index: number) => {
              if (index < 5) { 
                console.log(`Reports Page - User ${index}:`, {
                  id: u.id,
                  email: u.email,
                  role: u.role,
                  roleName: u.roleName,
                  roleId: u.roleId,
                  displayName: u.displayName,
                  firstName: u.firstName,
                  lastName: u.lastName,
                  allKeys: Object.keys(u),
                  roleType: typeof u.role,
                  roleNameType: typeof u.roleName
                });
              }
            });
          }
          
          this.totalHR = this.allUsers.filter((u: any) => {
            const role = u.role;
            const roleName = u.roleName;
            
            if (this.allUsers.indexOf(u) === 0) {
              console.log('Reports Page - First user role check:', {
                role: role,
                roleName: roleName,
                roleType: typeof role,
                roleNameType: typeof roleName,
                UserRoleHR: UserRole.HR,
                roleEqualsHR: role === UserRole.HR,
                roleNameEqualsHR: roleName === 'HR',
                roleUpperCase: role && typeof role === 'string' ? role.toUpperCase() : null,
                roleNameUpperCase: roleName && typeof roleName === 'string' ? roleName.toUpperCase() : null
              });
            }
            
            if (roleName && typeof roleName === 'string') {
              const roleNameUpper = roleName.toUpperCase().trim();
              if (roleNameUpper === 'HR' || roleNameUpper === 'HUMAN RESOURCES' || roleNameUpper === 'HUMANRESOURCES') {
                return true;
              }
            }
            
            if (role && typeof role === 'string') {
              const roleUpper = role.toUpperCase().trim();
              if (roleUpper === 'HR' || roleUpper === 'HUMAN RESOURCES' || roleUpper === 'HUMANRESOURCES') {
                return true;
              }
            }
            
            if (role === UserRole.HR || roleName === UserRole.HR) {
              return true;
            }
            
            if (role === 'HR' || roleName === 'HR') {
              return true;
            }
            
            return false;
          }).length;
          
          console.log('Reports Page - HR count calculation result:', {
            totalUsers: this.allUsers.length,
            totalHR: this.totalHR,
            hrUsers: this.allUsers.filter((u: any) => {
              const roleName = u.roleName || u.role;
              return roleName && (roleName.toUpperCase() === 'HR' || roleName === UserRole.HR);
            }).map((u: any) => ({ id: u.id, email: u.email, role: u.role, roleName: u.roleName }))
          });
          
          this.totalEmployees = this.allUsers.filter((u: any) => {
            const roleStr = getRoleString(u);
            if (roleStr) {
              const roleUpper = roleStr.toUpperCase();
              return roleUpper === 'EMPLOYEE' || roleUpper === 'EMPLOYEES';
            }
            return u.role === UserRole.Employee || 
                   u.role === 'Employee' ||
                   u.roleName === 'Employee' ||
                   u.roleName === 'Employees';
          }).length;
          
          const totalAdmin = this.allUsers.filter((u: any) => {
            const roleStr = getRoleString(u);
            if (roleStr) {
              const roleUpper = roleStr.toUpperCase();
              return roleUpper === 'ADMIN' || roleUpper === 'ADMINISTRATOR';
            }
            return u.role === UserRole.Admin || 
                   u.role === 'Admin' ||
                   u.roleName === 'Admin' ||
                   u.roleName === 'Administrator';
          }).length;

          console.log('Reports Page - Role counts:', {
            totalUsers: this.totalUsers,
            totalHR: this.totalHR,
            totalEmployees: this.totalEmployees,
            totalAdmin: totalAdmin
          });

          this.roleBreakdown = [
            { role: 'HR', count: this.totalHR },
            { role: 'Employee', count: this.totalEmployees },
            { role: 'Admin', count: totalAdmin }
          ];
        }

        this.calculateEmployeeTaskProgress();

        this.calculateDocumentStatus();

        console.log('Reports Page - Final stats:', {
          totalUsers: this.totalUsers,
          totalHR: this.totalHR,
          totalEmployees: this.totalEmployees,
          totalDepartments: this.totalDepartments,
          departmentBreakdown: this.departmentBreakdown.length,
          employeeTaskProgress: this.employeeTaskProgress.length
        });

        this.cdr.detectChanges(); 
      },
      error: (err: any) => {
        console.error('Reports Page - Error loading data:', err);
        console.error('Reports Page - Error details:', JSON.stringify(err, null, 2));
        this.error = 'Failed to load reports data. Please try again.';
        this.toastService.error('Failed to load reports data');
        this.cdr.detectChanges(); 
      }
    });
  }

  calculateEmployeeTaskProgress(): void {
    this.employeeTaskProgress = this.allEmployees.map((employee: any) => {
      const employeeTasks = this.allTasks.filter((t: any) => t.employeeId === employee.id);
      const completed = employeeTasks.filter((t: any) => t.status === 3).length;
      const pending = employeeTasks.filter((t: any) => t.status === 1 || t.status === 2).length;
      const total = employeeTasks.length;
      const completionPercentage = total > 0 ? Math.round((completed / total) * 100) : 0;

      return {
        employee,
        completed,
        pending,
        total,
        completionPercentage
      };
    }).filter((progress: any) => progress.total > 0); 
  }

  calculateDocumentStatus(): void {

    const total = this.allDocuments.length;
    const current = this.allDocuments.filter(d => d.isCurrent).length;
    
    this.documentStatus = {
      approved: total - current, 
      pending: current, 
      reuploadRequested: 0,
      missing: 0, 
      total
    };
  }

  exportToPDF(): void {
    this.isLoading = true;
    this.error = null;
    
    if (this.allEmployees.length === 0) {
      this.error = 'No employees available to generate PDF reports.';
      this.isLoading = false;
      this.toastService.error('No employees available for PDF generation');
      return;
    }
    
    const employeesToProcess = this.allEmployees;
    let processedCount = 0;
    let failedCount = 0;
    const errors: string[] = [];
    
    this.toastService.info(`Generating PDFs for ${employeesToProcess.length} employee(s)... This may take a moment.`);
    
    employeesToProcess.forEach((employee, index) => {
      setTimeout(() => {
        const generateDto = {
          employeeId: employee.id,
          includeCompletedTasks: true,
          includePendingTasks: true,
          includeDocuments: true
        };

        this.pdfGenerationService.generateOnboardingSummary(generateDto).subscribe({
          next: (response) => {
            processedCount++;
            if (response.pdfId) {
              const fileName = response.fileName || 
                `employee-${employee.id}-${employee.firstName}-${employee.lastName}-${new Date().getTime()}.pdf`;
              this.downloadPDF(response.pdfId, fileName);
            }
            
            if (processedCount + failedCount === employeesToProcess.length) {
              this.isLoading = false;
              if (failedCount === 0) {
                this.toastService.success(`Successfully generated and downloaded PDFs for ${processedCount} employee(s)`);
              } else {
                this.toastService.warning(`Generated PDFs for ${processedCount} employee(s), ${failedCount} failed. Check console for details.`);
                this.error = `Some PDFs failed to generate. Success: ${processedCount}, Failed: ${failedCount}.`;
              }
            }
          },
          error: (err) => {
            failedCount++;
            const employeeName = `${employee.firstName} ${employee.lastName}`;
            
            let errorMsg = 'Unknown error';
            if (err.status === 0 || err.message?.includes('Failed to fetch') || err.message?.includes('ERR_CONNECTION_REFUSED')) {
              errorMsg = 'Backend server is not running or not accessible. Please ensure the backend API is running on https://localhost:7175';
            } else if (err.status === 500) {
              if (err.error?.message) {
                errorMsg = err.error.message;
              } else if (typeof err.error === 'string') {
                errorMsg = err.error;
              } else if (err.error instanceof Blob) {
                err.error.text().then((text: string) => {
                  errorMsg = text || 'Internal server error occurred while generating PDF';
                  const fullErrorMsg = `Employee ${employeeName} (ID: ${employee.id}): ${errorMsg}`;
                  errors.push(fullErrorMsg);
                }).catch(() => {
                  errorMsg = 'Internal server error occurred while generating PDF. Check backend logs for details.';
                });
                errorMsg = 'Internal server error occurred while generating PDF. Check backend logs for details.';
              } else {
                errorMsg = 'Internal server error occurred while generating PDF. Check backend logs for details.';
              }
            } else if (err.error?.message) {
              errorMsg = err.error.message;
            } else if (err.message) {
              errorMsg = err.message;
            }
            
            const fullErrorMsg = `Employee ${employeeName} (ID: ${employee.id}): ${errorMsg}`;
            errors.push(fullErrorMsg);
            console.error(`Error generating PDF for employee ${employee.id} (${employeeName}):`, err);
            console.error(`Error status: ${err.status}, Error details:`, err.error);
            
            if (processedCount + failedCount === employeesToProcess.length) {
              this.isLoading = false;
              if (processedCount === 0) {
                if (err.status === 0 || err.message?.includes('Failed to fetch')) {
                  this.error = `Cannot connect to backend server. Please ensure the backend API is running on https://localhost:7175. Failed to generate PDFs for all ${failedCount} employee(s).`;
                  this.toastService.error('Backend server is not accessible. Please start the backend API server.');
                } else if (err.status === 500) {
                  this.error = `Backend server error (500) occurred while generating PDFs. This indicates an issue with the PDF generation service (PDFsharp). Check backend logs for details. Failed for all ${failedCount} employee(s).`;
                  this.toastService.error('Backend server error occurred. Check backend logs.');
                } else {
                  this.error = `Failed to generate PDFs for all ${failedCount} employee(s). Check console for details.`;
                  this.toastService.error('Failed to generate PDFs for all employees');
                }
              } else {
                this.toastService.warning(`Generated PDFs for ${processedCount} employee(s), ${failedCount} failed.`);
                this.error = `Some PDFs failed to generate. Success: ${processedCount}, Failed: ${failedCount}.`;
                if (errors.length > 0 && errors.length <= 3) {
                  this.error += ` Errors: ${errors.join('; ')}`;
                }
              }
            }
          }
        });
      }, index * 1000); 
    });
  }

  downloadPDF(pdfId: string, fileName: string): void {
    this.pdfGenerationService.downloadGeneratedPdf(pdfId).subscribe({
      next: (blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
        this.isLoading = false;
        this.toastService.success('PDF downloaded successfully');
      },
      error: (err: any) => {
        console.error('Error downloading PDF:', err);
        const errorMessage = err.error?.message || err.message || 'Failed to download PDF report';
        this.error = errorMessage;
        this.isLoading = false;
        this.toastService.error(errorMessage);
      }
    });
  }

  exportToExcel(): void {
    this.isLoading = true;
    this.error = null;
    
    this.callServerService.GetBlob('Reporting/export-excel').subscribe({
      next: (blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `system-report-${new Date().getTime()}.xlsx`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
        this.isLoading = false;
        this.toastService.success('Excel report downloaded successfully');
      },
      error: (err: any) => {
        console.error('Error exporting Excel:', err);
        console.error('Error status:', err.status);
        console.error('Error details:', err.error);
        console.error('Error message:', err.message);
        
        let errorMessage = 'Failed to export Excel report';
        
        if (err.status === 0 || err.message?.includes('Failed to fetch') || err.message?.includes('ERR_CONNECTION_REFUSED')) {
          errorMessage = 'Cannot connect to backend server. Please ensure the backend API is running on https://localhost:7175. The Excel export endpoint may not be accessible.';
        } else if (err.status === 404) {
          errorMessage = 'Excel export endpoint not found. The backend Excel export service may not be implemented yet.';
        } else if (err.status === 500) {
          if (err.error instanceof Blob) {
            err.error.text().then((text: string) => {
              let detailedError = `Server error (500) while exporting Excel: ${text || 'Internal server error. Check backend logs for details.'}`;
              if (text.includes('License') || text.includes('EPPlus') || text.includes('LicenseNotSetException')) {
                detailedError = 'Excel export failed due to EPPlus licensing issue. Please set ExcelPackage.LicenseContext in the backend Program.cs. Check BACKEND_LICENSING_FIX.md for details.';
              }
              this.error = detailedError;
              this.toastService.error(detailedError);
            }).catch(() => {
              errorMessage = 'Server error (500) while exporting Excel. The backend Excel export service encountered an error. Check backend logs for details.';
              this.error = errorMessage;
              this.toastService.error(errorMessage);
            });
            errorMessage = 'Server error (500) while exporting Excel. Reading error details...';
          } else if (err.error?.message) {
            const errorText = err.error.message;
            if (errorText.includes('License') || errorText.includes('EPPlus') || errorText.includes('LicenseNotSetException')) {
              errorMessage = 'Excel export failed due to EPPlus licensing issue. Please set ExcelPackage.LicenseContext in the backend Program.cs. Check BACKEND_LICENSING_FIX.md for details.';
            } else {
              errorMessage = `Server error (500): ${errorText}`;
            }
          } else if (typeof err.error === 'string') {
            if (err.error.includes('License') || err.error.includes('EPPlus')) {
              errorMessage = 'Excel export failed due to EPPlus licensing issue. Please set ExcelPackage.LicenseContext in the backend Program.cs.';
            } else {
              errorMessage = `Server error (500): ${err.error}`;
            }
          } else {
            errorMessage = 'Server error (500) while exporting Excel. Please check backend logs and ensure the Excel export service is properly configured.';
          }
        } else if (err.error?.message) {
          errorMessage = err.error.message;
        } else if (err.message) {
          errorMessage = err.message;
        } else {
          errorMessage = 'Failed to export Excel report. Backend endpoint may not be implemented yet.';
        }
        
        if (!(err.error instanceof Blob && err.status === 500)) {
          this.error = errorMessage;
          this.isLoading = false;
          this.toastService.error(errorMessage);
        } else {
          this.isLoading = false;
        }
      }
    });
  }

  refresh(): void {
    this.totalDepartments = 0;
    this.totalUsers = 0;
    this.totalHR = 0;
    this.totalEmployees = 0;
    this.departmentBreakdown = [];
    this.roleBreakdown = [];
    this.employeeTaskProgress = [];
    this.documentStatus = {
      approved: 0,
      pending: 0,
      reuploadRequested: 0,
      missing: 0,
      total: 0
    };
    this.allEmployees = [];
    this.allDepartments = [];
    this.allTasks = [];
    this.allDocuments = [];
    this.statistics = null;
    this.isLoading = true;
    this.error = null;
    this.loadReports();
  }
}

