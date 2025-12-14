import { Injectable, inject } from "@angular/core";
import { Observable } from "rxjs";
import { CreateRole, Role, UpdateRole } from "../interfaces/role.interface";
import { CallServerService } from "./call-server.service";

@Injectable({
  providedIn: 'root'
})
export class RoleService {
  private readonly callServer = inject(CallServerService);

  getAll(): Observable<Role[]> {
    return this.callServer.Get('Role');
  }

  getById(id: number): Observable<Role> {
    return this.callServer.Get(`Role/${id}`);
  }

  getByName(name: string): Observable<Role> {
    return this.callServer.Get(`Role/name/${name}`);
  }

  create(role: CreateRole): Observable<Role> {
    return this.callServer.Post('Role', [role]);
  }

  update(id: number, role: UpdateRole): Observable<Role> {
    return this.callServer.Put(`Role/${id}`, [role]);
  }

  delete(id: number): Observable<void> {
    return this.callServer.Delete(`Role/${id}`);
  }

  checkNameExists(name: string): Observable<boolean> {
    return this.callServer.Get(`Role/check-name/${name}`);
  }
}