import { Injectable, inject } from "@angular/core";
import { Observable } from "rxjs";
import { CallServerService } from "./call-server.service";


@Injectable({
  providedIn: 'root'
})
export class PdfViewerService {
  private readonly callServer = inject(CallServerService);

  getPdf(documentId: number): Observable<Blob> {
    return this.callServer.GetBlob(`PdfViewer/${documentId}`);
  }

  getPdfStream(documentId: number): Observable<Blob> {
    return this.callServer.GetBlob(`PdfViewer/${documentId}/stream`);
  }
}