
export interface TaskTemplate {
  id: number;
  name: string;
  description?: string | null;
  requiresDocument: boolean;
  requiredDocumentCount?: number | null;
  isActive: boolean;
  defaultDueDays?: number | null;
  taskCount: number;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface UpdateTaskTemplate {
  name: string;
  description?: string | null;
  requiresDocument: boolean;
  requiredDocumentCount?: number | null;
  isActive: boolean;
  defaultDueDays?: number | null;
  updatedBy?: number | null;
}

export interface CreateTaskTemplate {
  name: string;
  description?: string | null;
  requiresDocument: boolean;
  requiredDocumentCount?: number | null;
  defaultDueDays?: number | null;
  createdBy?: number | null;
}
