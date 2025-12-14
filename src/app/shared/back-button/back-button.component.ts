import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Location } from '@angular/common';

@Component({
  selector: 'app-back-button',
  standalone: true,
  imports: [CommonModule],
  template: `
    <button (click)="goBack()" class="btn-back" [title]="tooltip || 'Go back'">
      <span>←</span>
      <span *ngIf="showText">{{ text || 'Back' }}</span>
    </button>
  `,
  styles: [`
    .btn-back {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 8px 16px;
      background: transparent;
      border: 1px solid #d1d5db;
      border-radius: 8px;
      color: #111827;
      cursor: pointer;
      font-size: 14px;
      font-weight: 500;
      transition: all 0.2s;
      font-family: inherit;
    }

    .btn-back:hover {
      background: #f3f4f6;
      border-color: #9ca3af;
    }
  `]
})
export class BackButtonComponent {
  @Input() text: string = 'Back';
  @Input() showText: boolean = true;
  @Input() tooltip?: string;
  @Input() route?: string;

  constructor(private location: Location) {}

  goBack(): void {
    if (this.route) {
      // Use injected Router if route is provided
      window.location.href = this.route;
    } else {
      this.location.back();
    }
  }
}

