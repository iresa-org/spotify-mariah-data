import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { DailyDataApi, HistoricDataApi } from 'ui-shared';
import { of } from 'rxjs';
import { Overview } from './overview';

describe('Overview', () => {
  let component: Overview;

  beforeEach(() => {
    const dailyDataApi = {
      getHeaderImage: () => 'header.jpg',
      getPlayCountsByAllType: () => ({
        total: { count: '100', change: '5', percentChange: '0.05' },
        lead: { count: '40', change: '2', percentChange: '0.05' },
        solo: { count: '10' },
        featured: { count: '20' },
        holiday: { count: '15', change: '3', percentChange: '0.2' },
        videos: { count: '30' },
      }),
      getTopTracks: () => [{ name: 'Top song', playcount: 100, diff: '+5' }],
      getFollowers: () => ({ count: '200', change: '5' }),
      getMonthlyListeners: () => ({ count: '300', change: '10' }),
      getTopCities: () => [{ city: 'New York', country: 'US', region: 'NY', numberOfListeners: 50 }],
    };
    const historicDataApi = {
      loadMonthly: () => of({ months: [{ month: '1', total: '100' }, { month: '13', total: '5' }] }),
      loadMonthlyListeners: () => of({
        '2026-01-01': '10',
        '2026-01-02': '20',
      }),
    };
    TestBed.configureTestingModule({
      imports: [Overview],
      providers: [
        { provide: DailyDataApi, useValue: dailyDataApi },
        { provide: HistoricDataApi, useValue: historicDataApi },
        provideRouter([]),
      ],
    });
    component = TestBed.createComponent(Overview).componentInstance;
  });

  it('formats chart dates and resolves country flag imagery', () => {
    expect(component.xAxisTickFormat('2026-07-13')).toBe('Jul 13');
    expect(component.xAxisTickFormat('invalid')).toBe('invalid');
    expect(component.countryFlagUrl('United States')).toBe('/assets/flags/4x3/us.svg');
    expect(component.countryFlagUrl('global')).toBeNull();
    expect(component.countryNeedsGlobe('World')).toBe(true);
    expect(component.countryNeedsGlobe('Canada')).toBe(false);
  });

  it('returns null for unknown countries and accepts two-letter country codes', () => {
    expect(component.countryFlagUrl('not a country')).toBeNull();
    expect(component.countryFlagUrl('CA')).toBe('/assets/flags/4x3/ca.svg');
    expect(component.countryFlagUrl('  ')).toBeNull();
  });

  it('initializes overview metrics and historical chart series', () => {
    component.ngOnInit();

    expect(component.headerImage()).toBe('header.jpg');
    expect(component.playCounts()?.['holiday'].count).toBe('15');
    expect(component.categoryChart()).toEqual([
      { name: 'Solo', value: 10 },
      { name: 'Featured', value: 20 },
      { name: 'Videos', value: 30 },
    ]);
    expect(component.monthlyChart()).toEqual([
      { name: 'Jan', value: 100 },
      { name: '13', value: 5 },
    ]);
    expect(component.totalYtdStreams()).toBe(105);
    expect(component.listenersChart()).toEqual([{
      name: 'Monthly Listeners',
      series: [{ name: '1/1', value: 10 }, { name: '1/2', value: 20 }],
    }]);
    expect(component.topTracks()[0]?.name).toBe('Top song');
    expect(component.followers()?.count).toBe('200');
    expect(component.topCities()[0]?.numberOfListeners).toBe(50);
  });

  it('formats empty and valid chart ticks and disconnects resize tracking', () => {
    expect(component.xAxisTickFormat('')).toBe('');
    expect(component.xAxisTickFormat('2026-13-02')).toBe('13 02');
    expect(component.yAxisTickFormat(1234)).toBe('1.23K');

    component.ngOnDestroy();
  });
});
