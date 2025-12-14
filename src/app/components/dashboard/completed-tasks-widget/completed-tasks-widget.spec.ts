import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CompletedTasksWidget } from './completed-tasks-widget';

describe('CompletedTasksWidget', () => {
  let component: CompletedTasksWidget;
  let fixture: ComponentFixture<CompletedTasksWidget>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CompletedTasksWidget]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CompletedTasksWidget);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
