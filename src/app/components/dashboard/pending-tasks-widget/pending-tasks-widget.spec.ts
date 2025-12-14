import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PendingTasksWidget } from './pending-tasks-widget';

describe('PendingTasksWidget', () => {
  let component: PendingTasksWidget;
  let fixture: ComponentFixture<PendingTasksWidget>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PendingTasksWidget]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PendingTasksWidget);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
