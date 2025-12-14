import { Injectable, inject } from "@angular/core";
import { Observable } from "rxjs";
import { TaskTemplate, CreateTaskTemplate, UpdateTaskTemplate } from "../interfaces/tasktemplate.interface";
import { CallServerService } from "./call-server.service";


@Injectable({
  providedIn: 'root'
})
export class TaskTemplateService {
  private readonly callServer = inject(CallServerService);

  getAll(): Observable<TaskTemplate[]> {
    return this.callServer.Get('TaskTemplate');
  }

  getActive(): Observable<TaskTemplate[]> {
    return this.callServer.Get('TaskTemplate/active');
  }

  getById(id: number): Observable<TaskTemplate> {
    return this.callServer.Get(`TaskTemplate/${id}`);
  }

  getByName(name: string): Observable<TaskTemplate> {
    return this.callServer.Get(`TaskTemplate/name/${name}`);
  }

  create(createDto: CreateTaskTemplate): Observable<TaskTemplate> {
    return this.callServer.Post('TaskTemplate', [createDto]);
  }

  update(id: number, updateDto: UpdateTaskTemplate): Observable<TaskTemplate> {
    return this.callServer.Put(`TaskTemplate/${id}`, [updateDto]);
  }

  delete(id: number): Observable<void> {
    return this.callServer.Delete(`TaskTemplate/${id}`);
  }

  checkNameExists(name: string): Observable<boolean> {
    return this.callServer.Get(`TaskTemplate/check-name/${name}`);
  }
}