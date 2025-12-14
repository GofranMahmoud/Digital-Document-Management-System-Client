import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-system-settings-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './system-settings-page.html',
  styleUrl: './system-settings-page.css'
})
export class SystemSettingsPage implements OnInit {
  // Email Settings
  smtpServer: string = '';
  smtpPort: number = 587;
  smtpUsername: string = '';
  smtpPassword: string = '';
  fromEmail: string = '';
  enableNotifications: boolean = true;

  // Storage Settings
  storageType: string = 'local';
  maxFileSize: number = 10; // MB
  allowedFileTypes: string = 'pdf';

  // PDF Settings
  pdfTemplate: string = 'default';
  includeLogo: boolean = true;
  companyName: string = '';

  isLoading = false;
  error: string | null = null;
  success: string | null = null;

  ngOnInit(): void {
    this.loadSettings();
  }

  loadSettings(): void {
    // Load settings from localStorage or API
    const savedSettings = localStorage.getItem('systemSettings');
    if (savedSettings) {
      const settings = JSON.parse(savedSettings);
      Object.assign(this, settings);
    }
  }

  saveEmailSettings(): void {
    this.isLoading = true;
    this.error = null;
    this.success = null;

    // Simulate API call
    setTimeout(() => {
      const settings = {
        smtpServer: this.smtpServer,
        smtpPort: this.smtpPort,
        smtpUsername: this.smtpUsername,
        fromEmail: this.fromEmail,
        enableNotifications: this.enableNotifications
      };
      localStorage.setItem('emailSettings', JSON.stringify(settings));
      this.success = 'Email settings saved successfully';
      this.isLoading = false;
    }, 500);
  }

  saveStorageSettings(): void {
    this.isLoading = true;
    this.error = null;
    this.success = null;

    setTimeout(() => {
      const settings = {
        storageType: this.storageType,
        maxFileSize: this.maxFileSize,
        allowedFileTypes: this.allowedFileTypes
      };
      localStorage.setItem('storageSettings', JSON.stringify(settings));
      this.success = 'Storage settings saved successfully';
      this.isLoading = false;
    }, 500);
  }

  savePdfSettings(): void {
    this.isLoading = true;
    this.error = null;
    this.success = null;

    setTimeout(() => {
      const settings = {
        pdfTemplate: this.pdfTemplate,
        includeLogo: this.includeLogo,
        companyName: this.companyName
      };
      localStorage.setItem('pdfSettings', JSON.stringify(settings));
      this.success = 'PDF settings saved successfully';
      this.isLoading = false;
    }, 500);
  }

  saveAllSettings(): void {
    const allSettings = {
      email: {
        smtpServer: this.smtpServer,
        smtpPort: this.smtpPort,
        smtpUsername: this.smtpUsername,
        fromEmail: this.fromEmail,
        enableNotifications: this.enableNotifications
      },
      storage: {
        storageType: this.storageType,
        maxFileSize: this.maxFileSize,
        allowedFileTypes: this.allowedFileTypes
      },
      pdf: {
        pdfTemplate: this.pdfTemplate,
        includeLogo: this.includeLogo,
        companyName: this.companyName
      }
    };
    localStorage.setItem('systemSettings', JSON.stringify(allSettings));
    this.success = 'All settings saved successfully';
  }
}

