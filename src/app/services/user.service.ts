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

  getAll(): Observable<User[]> {
    return this.callServer.Get('User');
  }

  getAllEmployees(): Observable<User[]> {
    return this.getAll().pipe(
      map((users: User[]) => {
        return users.filter(u => u.roleId === 2);
      }),
      catchError((err) => {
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
            return of([]); 
          })
        );
      })
    );
  }

  getById(id: number): Observable<User> {
    return this.callServer.Get(`User/${id}`);
  }

  getByEmail(email: string): Observable<User> {
    return this.callServer.Get(`User/email/${email}`);
  }

  getByDepartment(departmentId: number): Observable<User[]> {
    return this.callServer.Get(`User/department/${departmentId}`);
  }

  getByStatus(status: EmployeeStatus): Observable<User[]> {
    return this.callServer.Get(`User/status/${status}`);
  }

  create(createDto: CreateUser): Observable<User> {
    return this.callServer.Post('User', [createDto]);
  }

  update(id: number, updateDto: UpdateUser): Observable<User> {
    return this.callServer.Put(`User/${id}`, [updateDto]);
  }

  delete(id: number): Observable<void> {
    return this.callServer.Delete(`User/${id}`);
  }

  checkEmailExists(email: string): Observable<boolean> {
    return this.callServer.Get(`User/check-email/${email}`);
  }

  search(filter: UserSearchFilter): Observable<SearchResult<User>> {
    return this.callServer.Post('User/search', [filter]);
  }
}