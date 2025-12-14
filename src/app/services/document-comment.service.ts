import { Injectable, inject } from "@angular/core";
import { Observable } from "rxjs";
import { CallServerService } from "./call-server.service";
import { DocumentComment, CreateDocumentComment, UpdateDocumentComment } from "../interfaces/document-comment.interface";

@Injectable({
  providedIn: 'root'
})
export class DocumentCommentService {
  private readonly callServer = inject(CallServerService);

  getByDocument(documentId: number): Observable<DocumentComment[]> {
    return this.callServer.Get(`DocumentComment/document/${documentId}`);
  }

  getUnresolvedByDocument(documentId: number): Observable<DocumentComment[]> {
    return this.callServer.Get(`DocumentComment/document/${documentId}/unresolved`);
  }

  create(dto: CreateDocumentComment): Observable<DocumentComment> {
    return this.callServer.Post('DocumentComment', [dto]);
  }

  update(id: number, dto: UpdateDocumentComment): Observable<DocumentComment> {
    return this.callServer.Put(`DocumentComment/${id}`, [dto]);
  }

  resolve(id: number): Observable<DocumentComment> {
    return this.callServer.Patch(`DocumentComment/${id}/resolve`, []);
  }

  delete(id: number): Observable<void> {
    return this.callServer.Delete(`DocumentComment/${id}`);
  }
}

