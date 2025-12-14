import { Injectable, inject } from "@angular/core";
import { Observable, of } from "rxjs";
import { map, catchError } from "rxjs/operators";
import { User, CreateUser, UpdateUser } from "../interfaces/user.interface";
import { EmployeeStatus } from "../interfaces/employeestatus.interface";
import { UserSearchFilter, SearchResult } from "../interfaces/search-filter.interface";
import { CallServerService } from "./call-server.service";


@Injectable({
  providedIn: 'root'
})
export class UserService {
  private readonly callServer = inject(CallServerService);

  // Get all users (HR, Admin)
  getAll(): Observable<User[]> {
    return this.callServer.Get('User');
  }

  // Get all employees (users with RoleId == 2)
  // Uses getAll() and filters client-side since backend doesn't have /employees endpoint
  getAllEmployees(): Observable<User[]> {
    return this.getAll().pipe(
      map((users: User[]) => {
        // Filter to only employees (RoleId == 2)
        return users.filter(u => u.roleId === 2);
      }),
      catchError((err) => {
        // If getAll fails, try search endpoint as fallback
        console.warn('getAll() failed, trying search endpoint:', err);
        const filter: UserSearchFilter = {
          roleId: 2,
          pageNumber: 1,
          pageSize: 1000,
          sortBy: 'lastName',
          sortOrder: 'asc'
        };
        
        return this.search(filter).pipe(
          map((result: SearchResult<User>) => {
            return result.items || [];
          }),
          catchError((searchErr) => {
            console.error('Both getAll() and search() failed:', searchErr);
            return of([]); // Return empty array if both fail
          })
        );
      })
    );
  }

  // Get user by ID (Employees can only access their own data)
  getById(id: number): Observable<User> {
    return this.callServer.Get(`User/${id}`);
  }

  // Get user by email
  getByEmail(email: string): Observable<User> {
    return this.callServer.Get(`User/email/${email}`);
  }

  // Get users by department (NEW)
  getByDepartment(departmentId: number): Observable<User[]> {
    return this.callServer.Get(`User/department/${departmentId}`);
  }

  // Get users by status (NEW)
  getByStatus(status: EmployeeStatus): Observable<User[]> {
    return this.callServer.Get(`User/status/${status}`);
  }

  // Create user (Admin, HR)
  create(createDto: CreateUser): Observable<User> {
    return this.callServer.Post('User', [createDto]);
  }

  // Update user (Admin, HR)
  update(id: number, updateDto: UpdateUser): Observable<User> {
    return this.callServer.Put(`User/${id}`, [updateDto]);
  }

  // Delete user - soft delete (Admin, HR) - NEW
  delete(id: number): Observable<void> {
    return this.callServer.Delete(`User/${id}`);
  }

  // Check if email exists
  checkEmailExists(email: string): Observable<boolean> {
    return this.callServer.Get(`User/check-email/${email}`);
  }

  // Search users (NEW - replaces Employee search)
  search(filter: UserSearchFilter): Observable<SearchResult<User>> {
    return this.callServer.Post('User/search', [filter]);
  }
}