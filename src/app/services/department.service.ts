import { Injectable, inject } from "@angular/core";
import { Observable } from "rxjs";
import { CreateDepartment, Department, UpdateDepartment } from "../interfaces/department.interface";
import { CallServerService } from "./call-server.service";

@Injectable({
  providedIn: 'root'
})
export class DepartmentService {
  private readonly callServer = inject(CallServerService);

  getAll(): Observable<Department[]> {
    return this.callServer.Get('Department');
  }

  getActive(): Observable<Department[]> {
    return this.callServer.Get('Department/active');
  }

  getById(id: number): Observable<Department> {
    return this.callServer.Get(`Department/${id}`);
  }

  getByName(name: string): Observable<Department> {
    return this.callServer.Get(`Department/name/${name}`);
  }

  create(dto: CreateDepartment): Observable<Department> {
    return this.callServer.Post('Department', [dto]);
  }

  update(id: number, dto: UpdateDepartment): Observable<Department> {
    return this.callServer.Put(`Department/${id}`, [dto]);
  }

  delete(id: number): Observable<void> {
    return this.callServer.Delete(`Department/${id}`);
  }

  checkNameExists(name: string): Observable<boolean> {
    return this.callServer.Get(`Department/check-name/${name}`);
  }
}