import { Component, Input, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { PdfViewerService } from '../../../services/pdf-viewer.service';

@Component({
  selector: 'app-pdf-viewer',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './pdf-viewer.html',
  styleUrl: './pdf-viewer.css',
})
export class PdfViewer implements OnInit, OnDestroy {
  @Input() documentId: number | null = null;
  @Input() pdfUrl: string | null = null;
  @Input() width: string = '100%';
  @Input() height: string = '600px';

  safePdfUrl: SafeResourceUrl | null = null;
  isLoading = false;
  error: string | null = null;

  constructor(
    private pdfViewerService: PdfViewerService,
    private sanitizer: DomSanitizer
  ) {}

  ngOnInit(): void {
    if (this.documentId) {
      this.loadPdfFromService();
    } else if (this.pdfUrl) {
      this.safePdfUrl = this.sanitizer.bypassSecurityTrustResourceUrl(this.pdfUrl);
    }
  }

  ngOnDestroy(): void {
    if (this.pdfUrl && this.pdfUrl.startsWith('blob:')) {
      URL.revokeObjectURL(this.pdfUrl);
    }
  }

  private loadPdfFromService(): void {
    if (!this.documentId) return;

    this.isLoading = true;
    this.error = null;

    this.pdfViewerService.getPdf(this.documentId).subscribe({
      next: (blob: Blob) => {
        const url = URL.createObjectURL(blob);
        this.pdfUrl = url;
        this.safePdfUrl = this.sanitizer.bypassSecurityTrustResourceUrl(url);
        this.isLoading = false;
      },
      error: (err: any) => {
        console.error('Error loading PDF:', err);
        this.error = 'Failed to load PDF document';
        this.isLoading = false;
      }
    });
  }
}
