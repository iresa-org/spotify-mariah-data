import { TestBed } from '@angular/core/testing';
import { FileUpload } from './file-upload';

describe('FileUpload', () => {
  it('emits the first selected file', () => {
    const component = TestBed.createComponent(FileUpload).componentInstance;
    const file = new File(['contents'], 'tracks.csv', { type: 'text/csv' });
    const files = { item: (index: number) => index === 0 ? file : null } as FileList;
    let selected: File | undefined;
    component.fileSelected.subscribe((value) => (selected = value));

    component.onFileSelected({ target: { files } } as unknown as Event);

    expect(selected).toBe(file);
  });

  it('does not emit when the file input is empty', () => {
    const component = TestBed.createComponent(FileUpload).componentInstance;
    let emitted = false;
    component.fileSelected.subscribe(() => (emitted = true));

    component.onFileSelected({ target: { files: null } } as unknown as Event);

    expect(emitted).toBe(false);
  });
});
