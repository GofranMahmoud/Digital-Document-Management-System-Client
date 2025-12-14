import { Component, OnInit, inject } from '@angular/core';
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
import { catchError } from 'rxjs/operators';

@Component({
  selector: 'app-reports-page',
  standalone: true,
  imports: [CommonModule, RouterModule, LoadingSpinner],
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

  isLoading = false;
  error: string | null = null;

  // Statistics
  statistics: DashboardStatistics | null = null;
  totalDepartments: number = 0;
  totalHR: number = 0;
  totalEmployees: number = 0;
  totalUsers: number = 0;

  // Department breakdown
  departmentBreakdown: Array<{ name: string; count: number; completionPercentage: number }> = [];

  // Role breakdown
  roleBreakdown: Array<{ role: string; count: number }> = [];

  // Task progress per employee
  employeeTaskProgress: Array<{
    employee: Employee;
    completed: number;
    pending: number;
    total: number;
    completionPercentage: number;
  }> = [];

  // Document status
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

  // All data for calculations
  allEmployees: Employee[] = [];
  allDepartments: Department[] = [];
  allTasks: EmployeeTask[] = [];
  allDocuments: Document[] = [];

  ngOnInit(): void {
    this.loadReports();
  }

  checkLoadingComplete(): void {
    // This method is no longer needed as we use forkJoin
    // But keeping it for backward compatibility
  }

  loadReports(): void {
    this.isLoading = true;
    this.error = null;

    // Load all data directly using forkJoin for better reliability
    // Don't wait for statistics, load everything in parallel
    this.loadAdditionalData();
  }

  loadAdditionalData(): void {
    // Load all data in parallel with error handling for each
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
          return of([]); // Return empty array - we'll calculate from employees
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
    }).subscribe({
      next: ({ departments, users, employees, tasks, documents, statistics }: any) => {
        console.log('Reports Page - Loading data:', { departments, users, employees, tasks, documents, statistics });
        
        // Handle different response formats
        this.allDepartments = Array.isArray(departments) ? departments : ((departments as any)?.data || (departments as any)?.items || []);
        this.allEmployees = Array.isArray(employees) ? employees : ((employees as any)?.data || (employees as any)?.items || []);
        this.allTasks = Array.isArray(tasks) ? tasks : ((tasks as any)?.data || (tasks as any)?.items || []);
        this.allDocuments = Array.isArray(documents) ? documents : ((documents as any)?.data || (documents as any)?.items || []);
        
        // Set statistics
        if (statistics) {
          this.statistics = Array.isArray(statistics) ? statistics[0] : statistics;
        }

        console.log('Reports Page - Processed data:', {
          departments: this.allDepartments.length,
          employees: this.allEmployees.length,
          tasks: this.allTasks.length,
          documents: this.allDocuments.length
        });

        // Process departments
        this.totalDepartments = this.allDepartments.length;
        this.departmentBreakdown = this.allDepartments.map((dept: any) => {
          const deptEmployees = this.allEmployees.filter((e: any) => e.departmentId === dept.id);
          const deptTasks = this.allTasks.filter((t: any) => 
            deptEmployees.some((e: any) => e.id === t.employeeId)
          );
          const completed = deptTasks.filter((t: any) => t.status === 3).length;
          const total = deptTasks.length;
          const completionPercentage = total > 0 ? Math.round((completed / total) * 100) : 0;

          return {
            name: dept.name,
            count: deptEmployees.length,
            completionPercentage
          };
        });

        // Process users - handle different response formats
        let usersArray: any[] = [];
        if (Array.isArray(users)) {
          usersArray = users;
        } else if (users && typeof users === 'object') {
          usersArray = (users as any).data || (users as any).items || (users as any).result || [];
        }
        
        console.log('Reports Page - Users array:', usersArray);
        console.log('Reports Page - Sample user:', usersArray[0]);
        
        // If users array is empty (403 Forbidden or other error), try to get from statistics
        if (usersArray.length === 0) {
          console.warn('Reports Page - No users data available (may be 403 Forbidden). Trying statistics...');
          
          // Try to get counts from statistics if available
          if (this.statistics && typeof this.statistics === 'object') {
            // Check if statistics has user counts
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
            // Fallback: calculate from employees
            this.totalUsers = this.allEmployees.length;
            this.totalEmployees = this.allEmployees.length;
            this.totalHR = 0; // Can't determine from employees alone
          }
          
          // Role breakdown - use available data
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
          // Helper function to normalize role for comparison
          const getRoleString = (user: any): string | null => {
            if (!user) return null;
            // Try different possible role fields in order of preference
            if (user.roleName && typeof user.roleName === 'string') {
              return user.roleName.trim();
            }
            if (user.role && typeof user.role === 'string') {
              return user.role.trim();
            }
            if (user.role && typeof user.role === 'number') {
              // If role is a number, it might be an enum value
              // UserRole.HR = 'HR', UserRole.Employee = 'Employee', UserRole.Admin = 'Admin'
              // But if it's a number, we can't directly map it without knowing the enum values
              return null;
            }
            return null;
          };
          
          // Count users by role - more robust checking
          this.totalUsers = usersArray.length;
          
          // Filter HR users - check multiple possible formats
          // First, log all users to see their structure
          console.log('Reports Page - All users for HR filtering:', usersArray);
          console.log('Reports Page - Total users in array:', usersArray.length);
          
          if (usersArray.length > 0) {
            usersArray.forEach((u: any, index: number) => {
              if (index < 5) { // Log first 5 users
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
          
          // Count HR users - check all possible formats
          this.totalHR = usersArray.filter((u: any) => {
            // Check all possible role fields and formats
            const role = u.role;
            const roleName = u.roleName;
            
            // Log first user's role check for debugging
            if (usersArray.indexOf(u) === 0) {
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
            
            // Direct string comparisons (case-insensitive)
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
            
            // Enum comparison (exact match)
            if (role === UserRole.HR || roleName === UserRole.HR) {
              return true;
            }
            
            // Direct string match (case-sensitive)
            if (role === 'HR' || roleName === 'HR') {
              return true;
            }
            
            return false;
          }).length;
          
          console.log('Reports Page - HR count calculation result:', {
            totalUsers: usersArray.length,
            totalHR: this.totalHR,
            hrUsers: usersArray.filter((u: any) => {
              const roleName = u.roleName || u.role;
              return roleName && (roleName.toUpperCase() === 'HR' || roleName === UserRole.HR);
            }).map((u: any) => ({ id: u.id, email: u.email, role: u.role, roleName: u.roleName }))
          });
          
          // Filter Employee users - check multiple possible formats
          this.totalEmployees = usersArray.filter((u: any) => {
            const roleStr = getRoleString(u);
            if (roleStr) {
              const roleUpper = roleStr.toUpperCase();
              return roleUpper === 'EMPLOYEE' || roleUpper === 'EMPLOYEES';
            }
            // Fallback: check direct property matches
            return u.role === UserRole.Employee || 
                   u.role === 'Employee' ||
                   u.roleName === 'Employee' ||
                   u.roleName === 'Employees';
          }).length;
          
          // Count Admin users
          const totalAdmin = usersArray.filter((u: any) => {
            const roleStr = getRoleString(u);
            if (roleStr) {
              const roleUpper = roleStr.toUpperCase();
              return roleUpper === 'ADMIN' || roleUpper === 'ADMINISTRATOR';
            }
            // Fallback: check direct property matches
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

          // Role breakdown
          this.roleBreakdown = [
            { role: 'HR', count: this.totalHR },
            { role: 'Employee', count: this.totalEmployees },
            { role: 'Admin', count: totalAdmin }
          ];
        }

        // Calculate task progress per employee
        this.calculateEmployeeTaskProgress();

        // Calculate document status
        this.calculateDocumentStatus();

        console.log('Reports Page - Final stats:', {
          totalUsers: this.totalUsers,
          totalHR: this.totalHR,
          totalEmployees: this.totalEmployees,
          totalDepartments: this.totalDepartments,
          departmentBreakdown: this.departmentBreakdown.length,
          employeeTaskProgress: this.employeeTaskProgress.length
        });

        this.isLoading = false;
      },
      error: (err: any) => {
        console.error('Reports Page - Error loading data:', err);
        this.error = 'Failed to load reports data. Please try again.';
        this.isLoading = false;
        this.toastService.error('Failed to load reports data');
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
    }).filter((progress: any) => progress.total > 0); // Only show employees with tasks
  }

  calculateDocumentStatus(): void {
    // Note: This would need backend support for document status/approval
    // For now, we'll use a simplified calculation
    const total = this.allDocuments.length;
    const current = this.allDocuments.filter(d => d.isCurrent).length;
    
    // Approximate: if document is current, assume pending approval
    // If not current, assume it's a previous version (approved)
    this.documentStatus = {
      approved: total - current, // Previous versions are "approved"
      pending: current, // Current versions are "pending"
      reuploadRequested: 0, // Would need backend support
      missing: 0, // Would need to compare with required documents
      total
    };
  }

  exportToPDF(): void {
    this.isLoading = true;
    this.error = null;
    
    // PDF generation is for individual employees only, not system-wide reports
    // The backend PdfGenerationController requires a valid employeeId
    // Check if we have employees to generate reports for
    if (this.allEmployees.length === 0) {
      this.error = 'No employees available to generate PDF reports.';
      this.isLoading = false;
      this.toastService.error('No employees available for PDF generation');
      return;
    }
    
    // Generate PDFs for all employees (batch generation)
    // The backend requires a valid employeeId, so we'll generate one PDF per employee
    const employeesToProcess = this.allEmployees;
    let processedCount = 0;
    let failedCount = 0;
    const errors: string[] = [];
    
    this.toastService.info(`Generating PDFs for ${employeesToProcess.length} employee(s)... This may take a moment.`);
    
    // Generate PDF for each employee with a small delay between requests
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
              // Download the PDF immediately with employee name in filename
              const fileName = response.fileName || 
                `employee-${employee.id}-${employee.firstName}-${employee.lastName}-${new Date().getTime()}.pdf`;
              this.downloadPDF(response.pdfId, fileName);
            }
            
            // Check if all employees are processed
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
            
            // Check for connection errors
            let errorMsg = 'Unknown error';
            if (err.status === 0 || err.message?.includes('Failed to fetch') || err.message?.includes('ERR_CONNECTION_REFUSED')) {
              errorMsg = 'Backend server is not running or not accessible. Please ensure the backend API is running on https://localhost:7175';
            } else if (err.status === 500) {
              // Try to extract error message from response
              if (err.error?.message) {
                errorMsg = err.error.message;
              } else if (typeof err.error === 'string') {
                errorMsg = err.error;
              } else if (err.error instanceof Blob) {
                // For Blob errors, read asynchronously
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
            
            // Check if all employees are processed
            if (processedCount + failedCount === employeesToProcess.length) {
              this.isLoading = false;
              if (processedCount === 0) {
                // If all failed due to connection issues, show a clear message
                if (err.status === 0 || err.message?.includes('Failed to fetch')) {
                  this.error = `Cannot connect to backend server. Please ensure the backend API is running on https://localhost:7175. Failed to generate PDFs for all ${failedCount} employee(s).`;
                  this.toastService.error('Backend server is not accessible. Please start the backend API server.');
                } else if (err.status === 500) {
                  // Check if it's a licensing error
                  const errorText = err.error?.message || err.message || '';
                  if (errorText.includes('License') || errorText.includes('Syncfusion') || errorText.includes('MissingMethodException')) {
                    this.error = `PDF generation failed due to Syncfusion licensing issue. Please configure the Syncfusion license in the backend. Check BACKEND_LICENSING_FIX.md for details. Failed for all ${failedCount} employee(s).`;
                    this.toastService.error('PDF generation licensing error. Check backend configuration.');
                  } else {
                    this.error = `Backend server error (500) occurred while generating PDFs. This indicates an issue with the PDF generation service. Check backend logs for details. Failed for all ${failedCount} employee(s).`;
                    this.toastService.error('Backend server error occurred. Check backend logs.');
                  }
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
      }, index * 1000); // Stagger requests by 1 second to avoid overwhelming the server
    });
  }

  downloadPDF(pdfId: string, fileName: string): void {
    this.pdfGenerationService.downloadGeneratedPdf(pdfId).subscribe({
      next: (blob: Blob) => {
        // Create a download link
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
    
    // Call backend Excel export endpoint
    // Note: Backend endpoint needs to be created at Reporting/export-excel
    this.callServerService.GetBlob('Reporting/export-excel').subscribe({
      next: (blob: Blob) => {
        // Create a download link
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
        
        // Check for connection errors first
        if (err.status === 0 || err.message?.includes('Failed to fetch') || err.message?.includes('ERR_CONNECTION_REFUSED')) {
          errorMessage = 'Cannot connect to backend server. Please ensure the backend API is running on https://localhost:7175. The Excel export endpoint may not be accessible.';
        } else if (err.status === 404) {
          errorMessage = 'Excel export endpoint not found. The backend Excel export service may not be implemented yet.';
        } else if (err.status === 500) {
          // Try to extract error message from Blob response
          if (err.error instanceof Blob) {
            // Read Blob asynchronously
            err.error.text().then((text: string) => {
              let detailedError = `Server error (500) while exporting Excel: ${text || 'Internal server error. Check backend logs for details.'}`;
              // Check for licensing errors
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
            // Set initial error message while reading Blob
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
        
        // Only set error if not already set by Blob reading promise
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

