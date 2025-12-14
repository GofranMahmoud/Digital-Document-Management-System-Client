import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PdfCommentBox } from './pdf-comment-box';

describe('PdfCommentBox', () => {
  let component: PdfCommentBox;
  let fixture: ComponentFixture<PdfCommentBox>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PdfCommentBox]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PdfCommentBox);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
