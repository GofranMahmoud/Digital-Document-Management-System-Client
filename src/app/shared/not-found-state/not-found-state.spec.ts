import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NotFoundState } from './not-found-state';

describe('NotFoundState', () => {
  let component: NotFoundState;
  let fixture: ComponentFixture<NotFoundState>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NotFoundState]
    })
    .compileComponents();

    fixture = TestBed.createComponent(NotFoundState);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
