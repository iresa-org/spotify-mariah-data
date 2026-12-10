import { Component, ElementRef, HostListener, inject, OnInit, Renderer2, signal, viewChild } from '@angular/core';
import { switchMap } from 'rxjs';
import { DAILY_DATA_BRANCH, DailyDataApi, WINDOW } from 'ui-shared';
import { RouterLink, RouterOutlet } from '@angular/router';

@Component({
  selector: 'lib-shell',
  imports: [RouterOutlet, RouterLink],
  providers: [
    DailyDataApi,
    { provide: DAILY_DATA_BRANCH, useValue: 'test_data' },
  ],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
})
export class Shell implements OnInit {

  scrollTopBtn = viewChild<ElementRef<HTMLButtonElement>>('scrollTop');

  host = inject(ElementRef<HTMLElement>);

  dailyDataApi = inject(DailyDataApi);

  loaded = signal<boolean>(false);

  loadError = signal(false);

  window = inject(WINDOW)

  renderer = inject(Renderer2);

  lastUpdated = signal<string>('');

  @HostListener('window:scroll')
  onScroll() {
    this.onWindowScroll();
  }

  @HostListener('scroll')
  onHostScroll() {
    this.onWindowScroll();
  }

  ngOnInit() {
    this.loadTracks();
  }

  loadTracks() {
    this.dailyDataApi.loadTracks().pipe(
      switchMap(() => this.dailyDataApi.loadAlbums()),
      switchMap(() => this.dailyDataApi.loadEps())
    ).subscribe({
      complete: () => {
        this.lastUpdated.set(this.dailyDataApi.getLastUpdated())
        this.loaded.set(true)
      },
      error: () => this.loadError.set(true),
    });
  }

  scrollToTop() {
    const hostElement = this.host.nativeElement;
    if (hostElement.scrollHeight > hostElement.clientHeight) {
      hostElement.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      this.window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  onWindowScroll() {
    if (this.scrollTopBtn()?.nativeElement) {
      const document = this.window.document;
      const scrollTop = this.host.nativeElement.scrollTop
        || document.body.scrollTop
        || document.documentElement.scrollTop;
      if (scrollTop > 100) {
        this.renderer.setStyle(this.scrollTopBtn()!.nativeElement, 'display', 'block');
      } else {
        this.renderer.setStyle(this.scrollTopBtn()?.nativeElement, 'display', 'none');
      }
    }
  }
}
