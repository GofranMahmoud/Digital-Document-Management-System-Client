export interface Document {
  id: number;
  employeeTaskId: number;
  employeeTaskTitle?: string;
  fileName: string;
  filePath: string;
  isCurrent: boolean;
  versionNumber: number;
  createdAt?: string | null;
  updatedAt?: string | null;
  uploadedBy?: number | null;
  status?: 'pending' | 'approved' | 'reupload_requested' | 'missing';
  fileSize?: number;
}

export interface CreateDocument {
  employeeTaskId: number;
  fileName: string;
  filePath: string;
  createdBy?: number | null;
}


export interface UpdateDocument {
  fileName: string;
  filePath: string;
  isCurrent: boolean;
  updatedBy?: number | null;
}