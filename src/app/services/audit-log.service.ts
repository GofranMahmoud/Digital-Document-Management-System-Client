
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { HttpParams } from '@angular/common/http';
import { AuditLog } from '../interfaces/auditLog.interface';
import { CallServerService } from './call-server.service';

@Injectable({
  providedIn: 'root'
})
export class AuditLogService {
   private readonly callServer = inject(CallServerService);

  getAll(): Observable<AuditLog[]> {
    return this.callServer.Get('AuditLog');
  }

  getById(id: number): Observable<AuditLog> {
    return this.callServer.Get(`AuditLog/${id}`);
  }

  getByUserId(userId: number): Observable<AuditLog[]> {
    return this.callServer.Get(`AuditLog/user/${userId}`);
  }

  getByResource(resource: string): Observable<AuditLog[]> {
    return this.callServer.Get(`AuditLog/resource/${resource}`);
  }

  getByAction(action: string): Observable<AuditLog[]> {
    return this.callServer.Get(`AuditLog/action/${action}`);
  }

  getByDateRange(startDate: string, endDate: string): Observable<AuditLog[]> {

    return this.callServer.Get(`AuditLog/date-range?startDate=${startDate}&endDate=${endDate}`);
  }
}
