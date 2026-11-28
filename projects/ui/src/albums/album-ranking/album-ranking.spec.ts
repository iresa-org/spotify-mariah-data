import { Dialog } from '@angular/cdk/dialog';
import { BreakpointObserver } from '@angular/cdk/layout';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DailyDataApi, HistoricDataApi } from 'ui-shared';
import { BehaviorSubject, of, Subject } from 'rxjs';
import { vi } from 'vitest';

import { AlbumRanking } from './album-ranking';

describe('AlbumRanking', () => {
  let component: AlbumRanking;
  let fixture: ComponentFixture<AlbumRanking>;
  let breakpointState: BehaviorSubject<{ matches: boolean }>;
  let dialogRef: { closed: Subject<unknown>; close: ReturnType<typeof vi.fn> };
  let dialogOpen: ReturnType<typeof vi.fn>;
  let scrollContainer: HTMLDivElement;
  const album = {
    albumDetails: { name: 'Selected album', uri: 'album:one', tracks: [] },
    dailyChanges: { count: 0, change: 0, percentChange: 0 },
  };

  beforeEach(async () => {
    breakpointState = new BehaviorSubject<{ matches: boolean }>({ matches: false });
    dialogRef = { closed: new Subject<unknown>(), close: vi.fn() };
    dialogOpen = vi.fn(() => dialogRef);
    await TestBed.configureTestingModule({
      imports: [AlbumRanking],
      providers: [
        { provide: Dialog, useValue: { open: dialogOpen } },
        { provide: BreakpointObserver, useValue: { observe: () => breakpointState.asObservable() } },
        { provide: DailyDataApi, useValue: { getLastUpdated: () => '2026-08-07' } },
        {
          provide: HistoricDataApi,
          useValue: {
            loadAllTimeRecords: () => of({ albums: {}, eps: {}, tracks: {} }),
            loadYtdRecords: () => of({ albums: {}, eps: {}, tracks: {} }),
            loadHistorical: () => of({}),
          },
        },
      ],
    }).compileComponents();

  });

  async function createFixture(isMobile = false) {
    breakpointState.next({ matches: isMobile });
    fixture = TestBed.createComponent(AlbumRanking);
    component = fixture.componentInstance;
    fixture.detectChanges();

    scrollContainer = document.createElement('div');
    scrollContainer.style.overflowY = 'auto';
    Object.defineProperty(scrollContainer, 'scrollHeight', { value: 1000 });
    Object.defineProperty(scrollContainer, 'clientHeight', { value: 100 });
    scrollContainer.scrollTo = vi.fn();
    scrollContainer.append(fixture.nativeElement);
    document.body.append(scrollContainer);
    const masterDetail = fixture.nativeElement.querySelector('lib-master-detail') as HTMLElement;
    masterDetail.scrollIntoView = vi.fn();
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      callback(0);
      return 0;
    });
  }

  afterEach(() => {
    fixture.destroy();
    scrollContainer.remove();
    vi.unstubAllGlobals();
  });

  it('should create', async () => {
    await createFixture();

    expect(component).toBeTruthy();
  });

  it('clears the selected album when the detail view is closed', async () => {
    await createFixture();
    component.selectedAlbum.set(album);

    component.closeAlbum();

    expect(component.selectedAlbum()).toBeNull();
  });

  it('selects a desktop album and scrolls the master detail to the top', async () => {
    await createFixture();
    component.onAlbumSelected(album);

    expect(component.selectedAlbum()).toBe(album);
    expect(fixture.nativeElement.querySelector('lib-master-detail').scrollIntoView)
      .toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
    expect(scrollContainer.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
  });

  it('opens the mobile album dialog and clears selection when it closes', async () => {
    await createFixture(true);
    component.onAlbumSelected(album);

    expect(dialogOpen).toHaveBeenCalledOnce();
    expect(dialogOpen.mock.calls[0]?.[1]).toMatchObject({
      ariaLabel: 'Selected album tracks',
      data: { album },
      width: 'min(960px, 96vw)',
    });
    expect(component.selectedAlbum()).toBe(album);

    dialogRef.closed.next(undefined);

    expect(component.selectedAlbum()).toBeNull();
  });

  it('closes the mobile dialog when the album is deselected or the detail view is closed', async () => {
    await createFixture(true);
    component.onAlbumSelected(album);
    component.onAlbumSelected(null);
    expect(dialogRef.close).toHaveBeenCalledOnce();
    expect(component.selectedAlbum()).toBeNull();

    component.onAlbumSelected(album);
    component.closeClicked();
    expect(dialogRef.close).toHaveBeenCalledTimes(2);
    expect(component.selectedAlbum()).toBeNull();
  });
});
