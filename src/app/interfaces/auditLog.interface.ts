
export interface AuditLog {
  id: number;
  userId?: number | null;
  userName?: string | null;
  action: string;
  resource: string;
  actionOnUserId?: number | null;
  fieldName?: string | null;
  oldValue?: string | null;
  newValue?: string | null;
  timestamp: string; 
  ipAddress?: string | null;
  details?: string | null;
}

