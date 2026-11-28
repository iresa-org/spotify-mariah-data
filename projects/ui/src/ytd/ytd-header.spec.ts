import { TestBed } from '@angular/core/testing';
import { YtdHeader } from './ytd-header';

describe('YtdHeader', () => {
  it('emits the selected period value', () => {
    const component = TestBed.createComponent(YtdHeader).componentInstance;
    let selectedPeriod = '';
    component.periodChange.subscribe((period) => (selectedPeriod = period));

    component.onPeriodChange({ target: { value: '02' } } as unknown as Event);

    expect(selectedPeriod).toBe('02');
  });
});
