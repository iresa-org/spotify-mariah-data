import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { DAILY_DATA_BRANCH, DailyDataApi, WINDOW } from 'ui-shared';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { Shell } from './shell';

describe('Shell', () => {
  let component: Shell;
  let fixture: ComponentFixture<Shell>;
  let dailyDataApi: {
    loadTracks: () => ReturnType<DailyDataApi['loadTracks']>;
    loadAlbums: () => ReturnType<DailyDataApi['loadAlbums']>;
    loadEps: () => ReturnType<DailyDataApi['loadEps']>;
    getLastUpdated: () => string;
  };

  beforeEach(async () => {
    dailyDataApi = {
      loadTracks: () => of(true),
      loadAlbums: () => of([]),
      loadEps: vi.fn(() => of([])),
      getLastUpdated: () => '2026-08-07',
    };
    await TestBed.configureTestingModule({
      imports: [Shell],
      providers: [provideRouter([]), { provide: WINDOW, useValue: window }],
    });
    TestBed.overrideComponent(Shell, {
      set: {
        providers: [
          { provide: DailyDataApi, useValue: dailyDataApi },
          { provide: DAILY_DATA_BRANCH, useValue: 'test_data' },
        ],
      },
    });
    await TestBed.compileComponents();

    fixture = TestBed.createComponent(Shell);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('loads tracks, albums, and EPs before marking the shell ready', () => {
    expect(component.loaded()).toBe(true);
    expect(component.loadError()).toBe(false);
    expect(component.lastUpdated()).toBe('2026-08-07');
    expect(dailyDataApi.loadEps).toHaveBeenCalled();
  });

  it('shows or hides the scroll button based on the document scroll position', () => {
    const scrollButton = fixture.nativeElement.querySelector('.scroll-top-btn') as HTMLButtonElement;
    document.body.scrollTop = 150;
    component.onWindowScroll();
    expect(scrollButton.style.display).toBe('block');

    document.body.scrollTop = 0;
    document.documentElement.scrollTop = 0;
    component.onScroll();
    expect(scrollButton.style.display).toBe('none');
  });

  it('scrolls the injected window to the top', () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);

    component.scrollToTop();

    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
  });

  it('marks the shell as failed when track loading errors', () => {
    vi.spyOn(component.dailyDataApi, 'loadTracks').mockReturnValue(
      throwError(() => new Error('request failed'))
    );

    component.loadTracks();

    expect(component.loadError()).toBe(true);
  });
});
