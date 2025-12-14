import { ComponentFixture, TestBed } from '@angular/core/testing';

import { OverdueTasksWidget } from './overdue-tasks-widget';

describe('OverdueTasksWidget', () => {
  let component: OverdueTasksWidget;
  let fixture: ComponentFixture<OverdueTasksWidget>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OverdueTasksWidget]
    })
    .compileComponents();

    fixture = TestBed.createComponent(OverdueTasksWidget);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
