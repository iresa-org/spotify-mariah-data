import { BreakpointObserver } from '@angular/cdk/layout';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { YtdTopTracks } from './top-tracks';

describe('YtdTopTracks', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [YtdTopTracks],
      providers: [{ provide: BreakpointObserver, useValue: { observe: () => of({ matches: false }) } }],
    });
  });

  it('uses the annual title and metric label', () => {
    const fixture = TestBed.createComponent(YtdTopTracks);
    fixture.componentRef.setInput('tracks', []);
    fixture.componentRef.setInput('isYtdPeriod', true);
    fixture.componentRef.setInput('periodLabel', 'YTD (entire year)');

    expect(fixture.componentInstance.title()).toBe('Top 200 Tracks of the Year');
    expect(fixture.componentInstance.metricLabel()).toBe('YTD Streams');
  });

  it('uses the selected month in the title and metric label', () => {
    const fixture = TestBed.createComponent(YtdTopTracks);
    fixture.componentRef.setInput('tracks', []);
    fixture.componentRef.setInput('isYtdPeriod', false);
    fixture.componentRef.setInput('periodLabel', 'January');

    expect(fixture.componentInstance.title()).toBe('Top 200 Tracks in January');
    expect(fixture.componentInstance.metricLabel()).toBe('Streams');
  });
});
