import { Injectable, inject } from "@angular/core";
import { Observable } from "rxjs";
import { CallServerService } from "./call-server.service";
import { EmailRequest, EmailResponse, DailySummaryEmailRequest, TaskAlertEmailRequest } from "../interfaces/email.interface";

@Injectable({
  providedIn: 'root'
})
export class EmailService {
  private readonly callServer = inject(CallServerService);

  sendEmail(request: EmailRequest): Observable<EmailResponse> {
    return this.callServer.Post('Email/send', [request]);
  }

  sendDailySummary(request: DailySummaryEmailRequest): Observable<EmailResponse> {
    return this.callServer.Post('Email/daily-summary', [request]);
  }

  sendTaskAlert(request: TaskAlertEmailRequest): Observable<EmailResponse> {
    return this.callServer.Post('Email/task-alert', [request]);
  }

  sendBulkDailySummaries(employeeIds: number[]): Observable<EmailResponse[]> {
    return this.callServer.Post('Email/bulk-daily-summaries', [{ employeeIds }]);
  }
}

