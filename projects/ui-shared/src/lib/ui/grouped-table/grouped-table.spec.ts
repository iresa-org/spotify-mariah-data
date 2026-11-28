import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GroupedTableComponent } from './grouped-table';

describe('GroupedTableComponent', () => {
  let fixture: ComponentFixture<GroupedTableComponent<{ name: string }>>;
  let component: GroupedTableComponent<{ name: string }>;

  const groups = [
    {
      id: 'album',
      label: 'Album',
      rows: [{ name: 'Track 1' }, { name: 'Track 2' }],
      collapsedSummaryRows: [{ name: 'Album total' }],
    },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GroupedTableComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(GroupedTableComponent<{ name: string }>);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('columns', [
      { id: 'name', header: 'Name', value: (row: { name: string }) => row.name },
    ]);
    fixture.componentRef.setInput('groups', groups);
    fixture.detectChanges();
  });

  it('includes group and data rows while the group is expanded', () => {
    expect(component.flattenedRows().map((row) => row.kind)).toEqual([
      'group',
      'data',
      'data',
    ]);
  });

  it('shows only summary rows while collapsed and restores rows when expanded', () => {
    component.toggleGroup('album');
    expect(component.flattenedRows().map((row) => row.kind)).toEqual(['group', 'data']);
    expect(component.isGroupCollapsed('album')).toBe(true);

    component.toggleGroup('album');
    expect(component.flattenedRows().map((row) => row.kind)).toEqual([
      'group',
      'data',
      'data',
    ]);
  });

  it('returns a column value or an empty string when no value function exists', () => {
    expect(component.getCellValue({ id: 'name', header: 'Name', value: (row) => row.name }, { name: 'One' }))
      .toBe('One');
    expect(component.getCellValue({ id: 'empty', header: 'Empty' }, { name: 'One' })).toBe('');
  });

  it('returns no cell template when a matching template is not defined', () => {
    expect(component.getCellTemplate('name')).toBeNull();
  });

  it('supports collapsed groups without summary rows', () => {
    fixture.componentRef.setInput('groups', [{ id: 'empty', label: 'Empty', rows: [{ name: 'Hidden' }] }]);
    component.toggleGroup('empty');

    expect(component.flattenedRows().map((row) => row.kind)).toEqual(['group']);
  });
});
