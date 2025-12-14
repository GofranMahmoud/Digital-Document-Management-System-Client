export interface EmailRequest {
  to: string[];
  cc?: string[];
  bcc?: string[];
  subject: string;
  body: string;
  isHtml?: boolean;
  attachments?: EmailAttachment[];
}

export interface EmailAttachment {
  fileName: string;
  filePath: string;
  contentType?: string;
}

export interface DailySummaryEmailRequest {
  employeeId: number;
  includeTasks?: boolean;
  includeDocuments?: boolean;
  includeProgress?: boolean;
}

export interface TaskAlertEmailRequest {
  employeeTaskId: number;
  alertType: 'Overdue' | 'DueSoon' | 'MissingDocument';
}

export interface EmailResponse {
  success: boolean;
  messageId?: string;
  sentAt?: string;
  error?: string;
}

