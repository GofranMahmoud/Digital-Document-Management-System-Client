import { Injectable, inject } from "@angular/core";
import { Observable } from "rxjs";
import { CallServerService } from "./call-server.service";
import { OnboardingSummaryRequest, PdfGenerationResponse } from "../interfaces/pdf-generation.interface";

@Injectable({
  providedIn: 'root'
})
export class PdfGenerationService {
  private readonly callServer = inject(CallServerService);

  generateOnboardingSummary(request: OnboardingSummaryRequest): Observable<PdfGenerationResponse> {
    // Post method expects an array, but sends single object if array has one element
    return this.callServer.Post('PdfGeneration/onboarding-summary', [request]);
  }

  downloadGeneratedPdf(pdfId: string): Observable<Blob> {
    return this.callServer.GetBlob(`PdfGeneration/download?pdfId=${encodeURIComponent(pdfId)}`);
  }
}

