import { Injectable, inject } from "@angular/core";
import { Observable } from "rxjs";
import { TaskStatus } from "../interfaces/taskstatus.interface";
import { CallServerService } from "./call-server.service";
import { EmployeeTask, CreateEmployeeTask, UpdateEmployeeTask } from "../interfaces/employeetask.interface";
import { CompleteTaskDto, ReopenTaskDto } from "../interfaces/employee-task-dtos.interface";

@Injectable({
  providedIn: 'root'
})
export class EmployeeTaskService {
  private readonly callServer = inject(CallServerService);

  getAll(): Observable<EmployeeTask[]> {
    return this.callServer.Get('EmployeeTask');
  }

  getById(id: number): Observable<EmployeeTask> {
    return this.callServer.Get(`EmployeeTask/${id}`);
  }

  getByEmployee(employeeId: number): Observable<EmployeeTask[]> {
    return this.callServer.Get(`EmployeeTask/employee/${employeeId}`);
  }

  getByStatus(status: TaskStatus): Observable<EmployeeTask[]> {
    return this.callServer.Get(`EmployeeTask/status/${status}`);
  }

  getByTemplate(taskTemplateId: number): Observable<EmployeeTask[]> {
    return this.callServer.Get(`EmployeeTask/template/${taskTemplateId}`);
  }

  getOverdue(): Observable<EmployeeTask[]> {
    return this.callServer.Get('EmployeeTask/overdue');
  }

  create(dto: CreateEmployeeTask): Observable<EmployeeTask> {
    return this.callServer.Post('EmployeeTask', [dto]);
  }

  update(id: number, dto: UpdateEmployeeTask): Observable<EmployeeTask> {
    return this.callServer.Put(`EmployeeTask/${id}`, [dto]);
  }

  delete(id: number): Observable<void> {
    return this.callServer.Delete(`EmployeeTask/${id}`);
  }

  reopenTask(id: number, reason?: string | null): Observable<EmployeeTask> {
    const dto: ReopenTaskDto = {
      Reason: (reason && reason.trim()) ? reason.trim() : ''
    };
    console.log('ReopenTask - Sending DTO:', dto);
    return this.callServer.Patch(`EmployeeTask/${id}/reopen`, [dto]);
  }

  markAsCompleted(id: number, notes?: string | null): Observable<EmployeeTask> {

    const dto: CompleteTaskDto = {
      Notes: (notes && notes.trim()) ? notes.trim() : ''
    };
    console.log('MarkAsCompleted - Sending DTO:', dto);
    return this.callServer.Patch(`EmployeeTask/${id}/complete`, [dto]);
  }

  search(filter: any): Observable<any> {
    return this.callServer.Post('EmployeeTask/search', [filter]);
  }
}