import { TestBed } from '@angular/core/testing';
import { YtdTopAlbums } from './top-albums';

describe('YtdTopAlbums', () => {
  it('uses the year-to-date title and metric label for the annual period', () => {
    const fixture = TestBed.createComponent(YtdTopAlbums);
    fixture.componentRef.setInput('albums', []);
    fixture.componentRef.setInput('isYtdPeriod', true);
    fixture.componentRef.setInput('periodLabel', 'YTD (entire year)');

    expect(fixture.componentInstance.title()).toBe('YTD Streams by Album');
    expect(fixture.componentInstance.metricLabel()).toBe('YTD Streams');
  });

  it('uses the selected month in the title and metric label', () => {
    const fixture = TestBed.createComponent(YtdTopAlbums);
    fixture.componentRef.setInput('albums', []);
    fixture.componentRef.setInput('isYtdPeriod', false);
    fixture.componentRef.setInput('periodLabel', 'January');

    expect(fixture.componentInstance.title()).toBe('January Streams by Album');
    expect(fixture.componentInstance.metricLabel()).toBe('Streams');
  });
});
