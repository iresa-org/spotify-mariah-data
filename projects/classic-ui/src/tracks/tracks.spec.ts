import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DailyDataApi } from 'ui-shared';

import { Tracks } from './tracks';

describe('Tracks', () => {
  let component: Tracks;
  let fixture: ComponentFixture<Tracks>;
  const categories = {
    total: { count: 300, change: 30 },
    lead: { count: 100, change: 10 },
    solo: { count: 80, change: 8 },
    featured: { count: 70, change: 7 },
    holiday: { count: 40, change: 4 },
    videos: { count: 50, change: 5 },
  };
  const tracks = [
    { uid: 'track-1', name: 'Slow', playcount: 100, change: 3, percent: 0.03 },
    { uid: 'track-2', name: 'Fast', playcount: 200, change: 9, percent: 0.045 },
  ];

  beforeEach(async () => {
    const dailyDataApi = {
      getAll: () => [...tracks],
      getLead: () => [tracks[0]],
      getSolo: () => [],
      getFeatured: () => [tracks[1]],
      getHoliday: () => [tracks[0]],
      getVideos: () => [],
      getPlayCountsByAllType: () => categories,
    };

    await TestBed.configureTestingModule({
      imports: [Tracks],
      providers: [{ provide: DailyDataApi, useValue: dailyDataApi }],
    }).compileComponents();

    fixture = TestBed.createComponent(Tracks);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('sorts the initial list by daily change in descending order', () => {
    expect(component.list().map(track => track.uid)).toEqual(['track-2', 'track-1']);
  });

  it('replaces the list when a category is selected', () => {
    component.changeList('L');
    expect(component.list().map(track => track.uid)).toEqual(['track-1']);
  });

  it('replaces the list when holiday is selected', () => {
    component.changeList('H');
    expect(component.list().map(track => track.uid)).toEqual(['track-1']);
  });
});
