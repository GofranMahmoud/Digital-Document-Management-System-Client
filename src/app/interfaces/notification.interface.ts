import { NotificationType } from "./notificationtype.interface";

export interface UpdateNotification {
  isRead: boolean;
  updatedBy?: number | null;
}

export interface Notification {
  id: number;
  recipientUserId: number;
  recipientUserName: string;
  type: NotificationType;
  title: string;
  message: string;
  sentAt?: string | null;
  isRead: boolean;
  readAt?: string | null;
  createdAt?: string | null;
  metadataJson?: string | null;
}

export interface CreateNotification {
  recipientUserId: number;
  type: NotificationType;
  title: string;
  message: string;
  metadataJson?: string | null;
  employeeTaskId?: number | null;
  createdBy?: number | null;
}