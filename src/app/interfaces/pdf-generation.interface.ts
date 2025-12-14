export interface OnboardingSummaryRequest {
  employeeId: number;
  includeCompletedTasks?: boolean;
  includePendingTasks?: boolean;
  includeDocuments?: boolean;
}

export interface PdfGenerationResponse {
  pdfId: string;
  fileName: string;
  fileSize: number;
  generatedAt: string;
}

