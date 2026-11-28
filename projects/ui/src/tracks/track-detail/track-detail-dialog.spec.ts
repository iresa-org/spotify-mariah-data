import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { DailyDataApi, HistoricDataApi } from 'ui-shared';
import { of } from 'rxjs';
import { TrackDetailDialog } from './track-detail-dialog';

describe('TrackDetailDialog', () => {
  it('closes the dialog through its dialog reference', () => {
    const close = vi.fn();
    TestBed.configureTestingModule({
      imports: [TrackDetailDialog],
      providers: [
        { provide: DIALOG_DATA, useValue: { uid: 'track-1' } },
        { provide: DialogRef, useValue: { close } },
        { provide: DailyDataApi, useValue: { getTrackByUid: () => null } },
        {
          provide: HistoricDataApi,
          useValue: {
            loadAllTimeRecords: () => of({ tracks: {} }),
            loadYtdRecords: () => of({ tracks: {} }),
            loadYtd: () => of({ ytd: { tracks: {} } }),
            loadHistorical: () => of({}),
          },
        },
        provideRouter([]),
      ],
    });
    const component = TestBed.createComponent(TrackDetailDialog).componentInstance;

    component.close();

    expect(close).toHaveBeenCalledOnce();
  });
});
