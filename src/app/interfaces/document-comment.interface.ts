export interface DocumentComment {
  id: number;
  documentId: number;
  comment: string;
  commentedBy: number;
  commentedByName: string;
  isResolved: boolean;
  createdAt?: string | null;
  resolvedAt?: string | null;
}

export interface CreateDocumentComment {
  documentId: number;
  comment: string;
  createdBy?: number | null;
}

export interface UpdateDocumentComment {
  comment: string;
  isResolved: boolean;
  updatedBy?: number | null;
}

