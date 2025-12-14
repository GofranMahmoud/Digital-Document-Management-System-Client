import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HrDashboardPage } from './hr-dashboard-page';

describe('HrDashboardPage', () => {
  let component: HrDashboardPage;
  let fixture: ComponentFixture<HrDashboardPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HrDashboardPage]
    })
    .compileComponents();

    fixture = TestBed.createComponent(HrDashboardPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
