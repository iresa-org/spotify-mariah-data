import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DailyDataApi } from 'ui-shared';

import { Albums } from './albums';

describe('Albums', () => {
  let component: Albums;
  let fixture: ComponentFixture<Albums>;

  beforeEach(async () => {
    const records = [
      {
        albumDetails: { name: 'Lower', uri: 'album:lower', tracks: [] },
        dailyChanges: { count: 10, change: 2, percentChange: 0.2 },
      },
      {
        albumDetails: { name: 'Higher', uri: 'album:higher', tracks: [] },
        dailyChanges: { count: 100, change: 20, percentChange: 0.2 },
      },
    ];
    await TestBed.configureTestingModule({
      imports: [Albums],
      providers: [{ provide: DailyDataApi, useValue: { getAlbums: () => records } }],
    }).compileComponents();

    fixture = TestBed.createComponent(Albums);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('formats album details and sorts by daily change', () => {
    expect(component.albums).toEqual([
      { uri: 'album:higher', name: 'Higher', playcount: 100, change: 20, percent: 0.2 },
      { uri: 'album:lower', name: 'Lower', playcount: 10, change: 2, percent: 0.2 },
    ]);
  });
});
