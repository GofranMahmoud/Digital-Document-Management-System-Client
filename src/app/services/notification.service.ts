import { Injectable, inject } from "@angular/core";
import { Observable } from "rxjs";
import { Notification, CreateNotification, UpdateNotification } from "../interfaces/notification.interface";
import { NotificationType } from "../interfaces/notificationtype.interface";
import { CallServerService } from "./call-server.service";


@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private readonly callServer = inject(CallServerService);

  getAll(): Observable<Notification[]> {
    return this.callServer.Get('Notification');
  }

  getById(id: number): Observable<Notification> {
    return this.callServer.Get(`Notification/${id}`);
  }

  getByRecipient(recipientUserId: number): Observable<Notification[]> {
    return this.callServer.Get(`Notification/recipient/${recipientUserId}`);
  }

  getUnreadByRecipient(recipientUserId: number): Observable<Notification[]> {
    return this.callServer.Get(`Notification/recipient/${recipientUserId}/unread`);
  }

  getByType(type: NotificationType): Observable<Notification[]> {
    return this.callServer.Get(`Notification/type/${type}`);
  }

  create(dto: CreateNotification): Observable<Notification> {
    return this.callServer.Post('Notification', [dto]);
  }

  update(id: number, dto: UpdateNotification): Observable<Notification> {
    return this.callServer.Put(`Notification/${id}`, [dto]);
  }

  markAsRead(id: number): Observable<void> {
    return this.callServer.Put(`Notification/${id}/mark-read`, []);
  }

  delete(id: number): Observable<void> {
    return this.callServer.Delete(`Notification/${id}`);
  }
}