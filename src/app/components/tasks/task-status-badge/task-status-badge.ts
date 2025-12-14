import { Component, Input } from '@angular/core';
import { TaskStatus } from '../../../interfaces/taskstatus.interface';

@Component({
  selector: 'app-task-status-badge',
  standalone: true,
  imports: [],
  templateUrl: './task-status-badge.html',
  styleUrl: './task-status-badge.css',
})
export class TaskStatusBadge {
  @Input() status!: TaskStatus;
}
