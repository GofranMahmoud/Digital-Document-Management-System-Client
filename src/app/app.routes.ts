import { Routes } from '@angular/router';
import { AppLayout } from './layout/app-layout/app-layout.component';
import { AuthGuard } from './guards/auth.guard';
import { RoleGuard } from './guards/role.guard';
import { UserRole } from './interfaces/user.interface';

// Import all page components
import { HrDashboardPage } from './pages/dashboard/hr-dashboard-page/hr-dashboard-page';
import { EmployeeDashboardPage } from './pages/dashboard/employee-dashboard-page/employee-dashboard-page';
import { AdminDashboardPage } from './pages/dashboard/admin-dashboard-page/admin-dashboard-page';
import { EmployeeListPage } from './pages/employee/employee-list-page/employee-list-page';
import { EmployeeFormPage } from './pages/employee/employee-form-page/employee-form-page';
import { EmployeeDetailPage } from './pages/employee/employee-detail-page/employee-detail-page';
import { TaskListPage } from './pages/tasks/task-list-page/task-list-page';
import { TaskFormPage } from './pages/tasks/task-form-page/task-form-page';
import { TaskDetailPage } from './pages/tasks/task-detail-page/task-detail-page';
import { PdfSummaryPage } from './pages/pdf/pdf-summary-page/pdf-summary-page';
import { UserManagementPage } from './pages/admin/user-management-page/user-management-page';
import { UserFormPage } from './pages/admin/user-form-page/user-form-page';
import { DepartmentManagementPage } from './pages/admin/department-management-page/department-management-page';
import { ReportsPage } from './pages/admin/reports-page/reports-page';
import { DepartmentFormPage } from './pages/admin/department-form-page/department-form-page';

export const routes: Routes = [
  // Root redirect to login if not authenticated
  {
    path: '',
    redirectTo: '/auth/login',
    pathMatch: 'full'
  },

  // Auth routes (outside layout)
  {
    path: 'auth/login',
    loadComponent: () => import('./pages/login/login.component').then(m => m.LoginComponent),
  },
  {
    path: 'auth/change-password',
    loadComponent: () => import('./pages/auth/change-password-page/change-password-page').then(m => m.ChangePasswordPage),
    canActivate: [AuthGuard], // Allow access even if mustChangePassword is true
  },

  // Protected routes with layout
  {
    path: '',
    component: AppLayout,
    canActivate: [AuthGuard],
    children: [
      // Dashboard - route based on role
      {
        path: 'dashboard',
        loadComponent: () => import('./pages/dashboard/hr-dashboard-page/hr-dashboard-page').then(m => m.HrDashboardPage),
        canActivate: [RoleGuard],
        data: { allowedRoles: [UserRole.HR] }
      },
      {
        path: 'dashboard/employee',
        component: EmployeeDashboardPage,
        canActivate: [RoleGuard],
        data: { allowedRoles: [UserRole.Employee] }
      },
      {
        path: 'dashboard/admin',
        component: AdminDashboardPage,
        canActivate: [RoleGuard],
        data: { allowedRoles: [UserRole.Admin] }
      },

      // Employees
      {
        path: 'employees',
        component: EmployeeListPage,
        canActivate: [RoleGuard],
        data: { allowedRoles: [UserRole.HR, UserRole.Admin] },
      },
      {
        path: 'employees/create',
        component: EmployeeFormPage,
        canActivate: [RoleGuard],
        data: { allowedRoles: [UserRole.HR, UserRole.Admin] },
      },
      {
        path: 'employees/:id',
        component: EmployeeDetailPage,
        canActivate: [RoleGuard],
        data: { allowedRoles: [UserRole.HR, UserRole.Admin] },
      },
      {
        path: 'employees/:id/edit',
        component: EmployeeFormPage,
        canActivate: [RoleGuard],
        data: { allowedRoles: [UserRole.HR, UserRole.Admin] },
      },

      // Tasks (Employee Tasks)
      {
        path: 'tasks',
        component: TaskListPage,
      },
      {
        path: 'tasks/create',
        component: TaskFormPage,
        canActivate: [RoleGuard],
        data: { allowedRoles: [UserRole.HR, UserRole.Admin] },
      },
      {
        path: 'tasks/:id',
        component: TaskDetailPage,
      },
      {
        path: 'tasks/:id/edit',
        component: TaskFormPage,
        canActivate: [RoleGuard],
        data: { allowedRoles: [UserRole.HR, UserRole.Admin] },
      },

      // Task Templates
      {
        path: 'task-templates/create',
        loadComponent: () => import('./pages/tasks/task-template-form-page/task-template-form-page').then(m => m.TaskTemplateFormPage),
        canActivate: [RoleGuard],
        data: { allowedRoles: [UserRole.HR, UserRole.Admin] },
      },
      {
        path: 'task-templates/:id/edit',
        loadComponent: () => import('./pages/tasks/task-template-form-page/task-template-form-page').then(m => m.TaskTemplateFormPage),
        canActivate: [RoleGuard],
        data: { allowedRoles: [UserRole.HR, UserRole.Admin] },
      },

      // PDF Summary
      {
        path: 'pdf-summary',
        component: PdfSummaryPage,
      },

      // Documents (HR)
      {
        path: 'documents',
        loadComponent: () => import('./pages/documents/documents-page/documents-page').then(m => m.DocumentsPage),
        canActivate: [RoleGuard],
        data: { allowedRoles: [UserRole.HR] },
      },

      // Employee Documents
      {
        path: 'my-documents',
        loadComponent: () => import('./pages/employee/my-documents-page/my-documents-page').then(m => m.MyDocumentsPage),
        canActivate: [RoleGuard],
        data: { allowedRoles: [UserRole.Employee] },
      },

      // Admin Routes
      {
        path: 'admin/users',
        component: UserManagementPage,
        canActivate: [RoleGuard],
        data: { allowedRoles: [UserRole.Admin] },
      },
      {
        path: 'admin/users/create',
        component: UserFormPage,
        canActivate: [RoleGuard],
        data: { allowedRoles: [UserRole.Admin] },
      },
      {
        path: 'admin/users/:id/edit',
        component: UserFormPage,
        canActivate: [RoleGuard],
        data: { allowedRoles: [UserRole.Admin] },
      },
      {
        path: 'admin/departments',
        component: DepartmentManagementPage,
        canActivate: [RoleGuard],
        data: { allowedRoles: [UserRole.Admin] },
      },
      {
        path: 'admin/departments/create',
        component: DepartmentFormPage,
        canActivate: [RoleGuard],
        data: { allowedRoles: [UserRole.Admin] },
      },
      {
        path: 'admin/departments/:id/edit',
        component: DepartmentFormPage,
        canActivate: [RoleGuard],
        data: { allowedRoles: [UserRole.Admin] },
      },
      {
        path: 'reports',
        component: ReportsPage,
        canActivate: [RoleGuard],
        data: { allowedRoles: [UserRole.HR, UserRole.Admin] },
      },
      {
        path: 'admin/reports',
        component: ReportsPage,
        canActivate: [RoleGuard],
        data: { allowedRoles: [UserRole.Admin] },
      },
    ],
  },

  // Catch all - redirect to login
  {
    path: '**',
    redirectTo: '/auth/login',
  },
];
