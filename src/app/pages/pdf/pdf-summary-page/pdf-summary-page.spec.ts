import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PdfSummaryPage } from './pdf-summary-page';

describe('PdfSummaryPage', () => {
  let component: PdfSummaryPage;
  let fixture: ComponentFixture<PdfSummaryPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PdfSummaryPage]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PdfSummaryPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
