import { Injectable, inject } from "@angular/core";
import { Observable } from "rxjs";
import { CallServerService } from "./call-server.service";
import { CreateDocument, UpdateDocument } from "../interfaces/document.interface";

@Injectable({
  providedIn: 'root'
})
export class DocumentService {
  private readonly callServer = inject(CallServerService);

  getAll(): Observable<Document[]> {
    return this.callServer.Get('Document');
  }

  getById(id: number): Observable<Document> {
    return this.callServer.Get(`Document/${id}`);
  }

  getByTask(employeeTaskId: number): Observable<Document[]> {
    return this.callServer.Get(`Document/task/${employeeTaskId}`);
  }

  getCurrentByTask(employeeTaskId: number): Observable<Document[]> {
    return this.callServer.Get(`Document/task/${employeeTaskId}/current`);
  }

  create(dto: CreateDocument): Observable<Document> {
    return this.callServer.Post('Document', [dto]);
  }

  update(id: number, dto: UpdateDocument): Observable<Document> {
    return this.callServer.Put(`Document/${id}`, [dto]);
  }

  delete(id: number): Observable<void> {
    return this.callServer.Delete(`Document/${id}`);
  }

  uploadPdf(employeeTaskId: number, file: File): Observable<Document> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('employeeTaskId', employeeTaskId.toString());
    return this.callServer.PostWithFormData(`Document/upload`, formData);
  }

  reuploadPdf(documentId: number, file: File): Observable<Document> {
    const formData = new FormData();
    formData.append('file', file);
    return this.callServer.PostWithFormData(`Document/${documentId}/reupload`, formData);
  }

  getPdfBlob(documentId: number): Observable<Blob> {
    return this.callServer.GetBlob(`Document/${documentId}/download`);
  }

  search(filter: any): Observable<any> {
    return this.callServer.Post('Document/search', [filter]);
  }
}