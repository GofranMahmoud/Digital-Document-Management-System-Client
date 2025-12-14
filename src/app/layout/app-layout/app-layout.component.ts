import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router, NavigationEnd } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { UserRole } from '../../interfaces/user.interface';
import { filter } from 'rxjs/operators';
import { ToastComponent } from '../../components/toast/toast.component';

interface MenuItem {
  label: string;
  icon: string;
  route: string;
  roles?: UserRole[];
}

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [CommonModule, RouterModule, ToastComponent],
  templateUrl: './app-layout.component.html',
  styleUrl: './app-layout.component.css'
})
export class AppLayout implements OnInit {
  private authService = inject(AuthService);
  private router = inject(Router);

  currentUser: any = null;
  currentRoute: string = '';
  sidebarVisible = true;
  sidebarCollapsed = false;
  showUserMenu = false;
  isDarkMode = false;

  menuItems: MenuItem[] = [
    {
      label: 'Dashboard',
      icon: 'pi pi-home',
      route: '/dashboard',
      roles: [UserRole.HR]
    },
    {
      label: 'Dashboard',
      icon: 'pi pi-home',
      route: '/dashboard/employee',
      roles: [UserRole.Employee]
    },
    {
      label: 'Dashboard',
      icon: 'pi pi-home',
      route: '/dashboard/admin',
      roles: [UserRole.Admin]
    },
    {
      label: 'Employees',
      icon: 'pi pi-users',
      route: '/employees',
      roles: [UserRole.HR]
    },
    {
      label: 'Tasks',
      icon: 'pi pi-check-square',
      route: '/tasks',
      roles: [UserRole.HR, UserRole.Employee]
    },
    {
      label: 'Documents',
      icon: 'pi pi-file',
      route: '/documents',
      roles: [UserRole.HR]
    },
    {
      label: 'My Documents',
      icon: 'pi pi-file',
      route: '/my-documents',
      roles: [UserRole.Employee]
    },
    {
      label: 'User Management',
      icon: 'pi pi-user-edit',
      route: '/admin/users',
      roles: [UserRole.Admin]
    },
    {
      label: 'Department Management',
      icon: 'pi pi-building',
      route: '/admin/departments',
      roles: [UserRole.Admin]
    },
    {
      label: 'Reports',
      icon: 'pi pi-chart-bar',
      route: '/admin/reports',
      roles: [UserRole.Admin]
    },
    {
      label: 'Reports',
      icon: 'pi pi-chart-bar',
      route: '/reports',
      roles: [UserRole.HR]
    }
  ];

  filteredMenuItems: MenuItem[] = [];

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();
    this.filterMenuItems();
    this.updateCurrentRoute();

    // Load theme preference
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
      this.isDarkMode = true;
      document.documentElement.classList.add('dark-mode');
    }

    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe(() => {
        this.updateCurrentRoute();
        this.showUserMenu = false; // Close menu on navigation
      });

    // Close user menu when clicking outside
    document.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.user-menu-wrapper')) {
        this.showUserMenu = false;
      }
    });
  }

  filterMenuItems(): void {
    if (!this.currentUser) {
      this.filteredMenuItems = [];
      return;
    }

    const userRole = this.currentUser.roleName as UserRole;
    this.filteredMenuItems = this.menuItems.filter(item => {
      return !item.roles || item.roles.includes(userRole);
    });
  }

  updateCurrentRoute(): void {
    this.currentRoute = this.router.url;
  }

  isActive(route: string): boolean {
    return this.currentRoute.startsWith(route);
  }

  logout(): void {
    this.authService.logout().subscribe({
      next: () => {
        this.router.navigate(['/auth/login']);
      }
    });
  }

  toggleSidebar(): void {
    this.sidebarVisible = !this.sidebarVisible;
  }

  toggleUserMenu(): void {
    this.showUserMenu = !this.showUserMenu;
  }

  toggleTheme(): void {
    this.isDarkMode = !this.isDarkMode;
    const html = document.documentElement;
    if (this.isDarkMode) {
      html.classList.add('dark-mode');
      localStorage.setItem('theme', 'dark');
    } else {
      html.classList.remove('dark-mode');
      localStorage.setItem('theme', 'light');
    }
  }
}