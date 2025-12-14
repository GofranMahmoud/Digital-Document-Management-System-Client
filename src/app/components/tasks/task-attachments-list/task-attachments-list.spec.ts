import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TaskAttachmentsList } from './task-attachments-list';

describe('TaskAttachmentsList', () => {
  let component: TaskAttachmentsList;
  let fixture: ComponentFixture<TaskAttachmentsList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TaskAttachmentsList]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TaskAttachmentsList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
