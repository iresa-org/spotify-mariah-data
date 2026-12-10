import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DailyDataApi } from 'ui-shared';

import { Eps } from './eps';

describe('Eps', () => {
  let component: Eps;
  let fixture: ComponentFixture<Eps>;

  beforeEach(async () => {
    const records = [
      {
        albumDetails: { name: 'Lower EP', uri: 'album:lower', tracks: [] },
        dailyChanges: { count: 10, change: 2, percentChange: 0.2 },
      },
      {
        albumDetails: { name: 'Higher EP', uri: 'album:higher', tracks: [] },
        dailyChanges: { count: 100, change: 20, percentChange: 0.2 },
      },
    ];
    await TestBed.configureTestingModule({
      imports: [Eps],
      providers: [{ provide: DailyDataApi, useValue: { getEps: () => records } }],
    }).compileComponents();

    fixture = TestBed.createComponent(Eps);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('formats EP details and sorts by daily change', () => {
    expect(component.eps).toEqual([
      { uri: 'album:higher', name: 'Higher EP', playcount: 100, change: 20, percent: 0.2 },
      { uri: 'album:lower', name: 'Lower EP', playcount: 10, change: 2, percent: 0.2 },
    ]);
  });
});
