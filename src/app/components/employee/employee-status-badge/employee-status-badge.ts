import { Component, Input } from '@angular/core';
import { EmployeeStatus } from '../../../interfaces/employeestatus.interface';

@Component({
  selector: 'app-employee-status-badge',
  standalone: true,
  imports: [],
  templateUrl: './employee-status-badge.html',
  styleUrl: './employee-status-badge.css',
})
export class EmployeeStatusBadge {
  @Input() status!: EmployeeStatus;
}
