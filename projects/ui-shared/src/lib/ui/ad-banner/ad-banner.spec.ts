import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, vi } from 'vitest';

import { AdBannerComponent } from './ad-banner';

describe('AdBannerComponent', () => {
  let component: AdBannerComponent;
  let fixture: ComponentFixture<AdBannerComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdBannerComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(AdBannerComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('ads', [
      { title: 'First ad', url: 'https://example.com/first', actionText: 'Shop now' },
      { title: 'Second ad', url: 'https://example.com/second', actionText: 'Learn more' },
      { title: 'Third ad', url: 'https://example.com/third', actionText: 'Watch now' },
    ]);
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('should pick a random ad on each interval', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.75);
    component['showOnce']();
    expect(component.selectedAd()).toEqual(component.ads()[2]);
    expect(component.visible()).toBe(true);
  });

  it('shows no selected ad for an empty list', () => {
    fixture.componentRef.setInput('ads', []);
    component['showOnce']();

    expect(component.selectedAd()).toBeNull();
    expect(component.visible()).toBe(true);
  });

  it('replaces the visibility timer when an ad is shown again', () => {
    component['showOnce']();
    const firstTimer = component['visibleSub'];

    component['showOnce']();

    expect(firstTimer?.closed).toBe(true);
    expect(component['visibleSub']).not.toBeNull();
  });

  it('hides an ad after its visible duration', async () => {
    fixture.destroy();
    vi.useFakeTimers();
    fixture = TestBed.createComponent(AdBannerComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('ads', [{ title: 'Ad' }]);
    fixture.detectChanges();

    component['showOnce']();
    await vi.advanceTimersByTimeAsync(20_000);

    expect(component.visible()).toBe(false);
    expect(component['visibleSub']).toBeNull();
  });
});
