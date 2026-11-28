import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { AlbumTrackDialog } from './album-track-dialog';

describe('AlbumTrackDialog', () => {
  it('closes the dialog through its dialog reference', () => {
    const close = vi.fn();
    TestBed.configureTestingModule({
      imports: [AlbumTrackDialog],
      providers: [
        { provide: DIALOG_DATA, useValue: { album: {}, recordStats: signal({}) } },
        { provide: DialogRef, useValue: { close } },
      ],
    });
    const component = TestBed.createComponent(AlbumTrackDialog).componentInstance;

    component.close();

    expect(close).toHaveBeenCalledOnce();
  });
});
