import { afterNextRender, Component, computed, ElementRef, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { Color, NgxChartsModule, ScaleType } from '@swimlane/ngx-charts';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { faArrowDown, faArrowUp, faMinus } from '@fortawesome/free-solid-svg-icons';
import { RouterLink } from '@angular/router';
import { DailyDataApi, formatCompact, FormatCompactPipe, FormatSignedCompactPipe, HistoricDataApi, NumberWithSignPipe, PercentWithSignPipe } from 'ui-shared';

interface ChartItem {
  name: string;
  value: number;
}

interface ChartSeries {
  name: string;
  series: ChartItem[];
}

const MONTH_NAMES: Record<string, string> = {
  '1': 'Jan', '2': 'Feb', '3': 'Mar', '4': 'Apr',
  '5': 'May', '6': 'Jun', '7': 'Jul', '8': 'Aug',
  '9': 'Sep', '10': 'Oct', '11': 'Nov', '12': 'Dec',
};

@Component({
  selector: 'lib-overview',
  imports: [NgxChartsModule, FormatCompactPipe, FormatSignedCompactPipe, PercentWithSignPipe, NumberWithSignPipe, FontAwesomeModule, RouterLink],
  templateUrl: './overview.html',
  styleUrl: './overview.scss',
})
export class Overview implements OnInit, OnDestroy {
  private dailyDataApi = inject(DailyDataApi);
  private historicDataApi = inject(HistoricDataApi);
  private elementRef = inject(ElementRef);

  readonly headerImage = signal<string | null>(null);
  readonly playCounts = signal<Record<string, { count: string; change: string; percentChange: string }> | null>(null);
  readonly monthlyChart = signal<ChartItem[]>([]);
  readonly totalYtdStreams = computed(() => this.monthlyChart().reduce((total, month) => total + month.value, 0));
  readonly categoryChart = signal<ChartItem[]>([]);
  readonly topTracks = signal<{ name: string; playcount: number; diff: string }[]>([]);
  readonly listenersChart = signal<ChartSeries[]>([]);
  readonly monthlyListeners = signal<{ count: string, change: string } | null>(null);
  readonly followers = signal<{ count: string, change: string } | null>(null);
  readonly topCities = signal<{ city: string; country: string; region: string; numberOfListeners: number }[]>([]);

  readonly barColorScheme: Color = { name: 'mariah-bar', selectable: true, group: ScaleType.Ordinal, domain: ['#d72652', '#ea4b74', '#f47da0', '#f9b0c6', '#fce0ea', '#be1842', '#a01236', '#fce0ea', '#ea4b74', '#d72652', '#be1842', '#a01236', '#fce0ea', '#ea4b74', '#d72652'] };

  readonly arrowUpIcon = faArrowUp;
  readonly arrowDownIcon = faArrowDown;
  readonly minusIcon = faMinus;

  readonly barChartView = signal<[number, number]>([600, 280]);
  readonly lineChartView = signal<[number, number]>([600, 300]);

  private resizeObserver!: ResizeObserver;

  constructor() {
    afterNextRender(() => {
      const container: HTMLElement | null = this.elementRef.nativeElement.querySelector('.charts-grid');
      if (!container) return;
      this.resizeObserver = new ResizeObserver(([entry]) => {
        const w = entry.contentRect.width;
        this.barChartView.set([w, 280]);
        this.lineChartView.set([Math.max(w - 26, 320), 300]);
      });
      this.resizeObserver.observe(container);
    });
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
  }

  ngOnInit(): void {
    this.headerImage.set(this.dailyDataApi.getHeaderImage());

    const counts = this.dailyDataApi.getPlayCountsByAllType();
    this.playCounts.set(counts);

    if (counts) {
      this.categoryChart.set([
        { name: 'Solo', value: +counts['solo'].count },
        { name: 'Featured', value: +counts['featured'].count },
        { name: 'Videos', value: +counts['videos'].count },
      ]);
    }

    this.topTracks.set(this.dailyDataApi.getTopTracks());
    this.followers.set(this.dailyDataApi.getFollowers());
    this.monthlyListeners.set(this.dailyDataApi.getMonthlyListeners());
    this.topCities.set(this.dailyDataApi.getTopCities());

    this.historicDataApi.loadMonthly().subscribe(data => {
      this.monthlyChart.set(
        data.months.map(m => ({ name: MONTH_NAMES[Number(m.month)] ?? m.month, value: +m.total }))
      );
    });

    this.historicDataApi.loadMonthlyListeners().subscribe(data => {
      const series = Object.entries(data)
        .sort(([a], [b]) => a.localeCompare(b))
        .slice(-28)
        .map(([date, count]) => {
          const [, month, day] = date.split('-');
          return { name: `${Number(month)}/${Number(day)}`, value: +count };
        });
      this.listenersChart.set([{ name: 'Monthly Listeners', series }]);
    });
  }

  yAxisTickFormat = (val: number) => formatCompact(val);

  countryFlagUrl(countryName: string): string | null {
    const countryCode = this.countryCodeFromName(countryName);
    if (!countryCode || countryCode === 'globe') return null;
    return `${this.appBasePath()}/assets/flags/4x3/${countryCode}.svg`;
  }

  countryNeedsGlobe(countryName: string): boolean {
    return this.countryCodeFromName(countryName) === 'globe';
  }

  xAxisTickFormat = (val: string) => {
    if (!val) return val;

    const parts = val.split('-');
    if (parts.length < 3) return val;

    const [, month, day] = parts;
    return `${MONTH_NAMES[String(Number(month))] ?? month} ${day}`;
  };

  private appBasePath(): string {
    const pathname = window.location.pathname.replace(/\/+$/, '');
    return pathname.startsWith('/spotify-mariah-data') ? '/spotify-mariah-data' : '';
  }

  private countryCodeFromName(countryName: string): string | null {
    const normalized = countryName.trim();
    if (!normalized) return null;

    const lower = normalized.toLowerCase();
    if (['global', 'world'].includes(lower)) {
      return 'globe';
    }

    if (/^[a-z]{2}$/i.test(normalized)) {
      return normalized.toLowerCase();
    }

    const nameMap: Record<string, string> = {
      'united states': 'us',
      'united states of america': 'us',
      'united kingdom': 'gb',
      'great britain': 'gb',
      'england': 'gb',
      'scotland': 'gb',
      'wales': 'gb',
      'canada': 'ca',
      'australia': 'au',
      'new zealand': 'nz',
      'switzerland': 'ch',
      'south africa': 'za',
      'germany': 'de',
      'france': 'fr',
      'spain': 'es',
      'italy': 'it',
      'netherlands': 'nl',
      'brazil': 'br',
      'mexico': 'mx',
      'argentina': 'ar',
      'japan': 'jp',
      'south korea': 'kr',
      'singapore': 'sg',
      'india': 'in',
      'sweden': 'se',
      'norway': 'no',
      'denmark': 'dk',
      'finland': 'fi',
      'ireland': 'ie',
      'belgium': 'be',
      'hong kong': 'hk',
      'philippines': 'ph',
      'united arab emirates': 'ae',
      'saudi arabia': 'sa',
      'turkey': 'tr',
      'portugal': 'pt',
      'greece': 'gr',
      'poland': 'pl',
      'czech republic': 'cz',
      'austria': 'at',
      'hungary': 'hu',
      'iceland': 'is',
      'romania': 'ro',
    };

    return nameMap[lower] ?? null;
  }
}
