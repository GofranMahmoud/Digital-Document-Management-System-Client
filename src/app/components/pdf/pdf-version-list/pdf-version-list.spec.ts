import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PdfVersionList } from './pdf-version-list';

describe('PdfVersionList', () => {
  let component: PdfVersionList;
  let fixture: ComponentFixture<PdfVersionList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PdfVersionList]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PdfVersionList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
