/**
 * DTOs for Employee Task operations
 * These match the backend DTOs after the backend fixes
 */

export interface CompleteTaskDto {
  notes?: string | null;
}

export interface ReopenTaskDto {
  reason?: string | null;
}

