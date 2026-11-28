import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { HistoricDataApi } from './historic-data-api';

const BASE_URL =
  'https://raw.githubusercontent.com/iresa-org/spotify-mariah-data/refs/heads/data';

describe('HistoricDataApi', () => {
  let service: HistoricDataApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [HistoricDataApi, provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(HistoricDataApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads and caches monthly stream totals', () => {
    const monthly = { months: [{ month: '1', total: '1200' }] };
    let result: typeof monthly | undefined;

    service.loadMonthly().subscribe((data) => (result = data));
    const request = http.expectOne((req) => req.url === `${BASE_URL}/ytd/monthly.json`);
    request.flush(monthly);

    expect(result).toEqual(monthly);
    expect(service.getMonthly()).toEqual(monthly);

    service.loadMonthly().subscribe((cached) => expect(cached).toBe(monthly));
    http.expectNone((req) => req.url === `${BASE_URL}/ytd/monthly.json`);
  });

  it('loads all-time and year record maps', () => {
    const records = {
      tracks: { track: { date: '2026-01-01', change: '12' } },
      albums: {},
      eps: {},
    };

    service.loadAllTimeRecords().subscribe((data) => expect(data).toEqual(records));
    http.expectOne((req) => req.url === `${BASE_URL}/records/allTime.json`).flush(records);
    service.loadAllTimeRecords().subscribe((data) => expect(data).toBe(records));
    http.expectNone((req) => req.url === `${BASE_URL}/records/allTime.json`);

    service.loadYtdRecords().subscribe((data) => expect(data).toEqual(records));
    http.expectOne((req) => req.url === `${BASE_URL}/records/year.json`).flush(records);
    service.loadYtdRecords().subscribe((data) => expect(data).toBe(records));
    http.expectNone((req) => req.url === `${BASE_URL}/records/year.json`);
  });

  it('loads YTD totals, track history, and monthly listeners', () => {
    const ytd = {
      ytd: { tracks: { track: '10' }, albums: {} },
      monthly: {},
    };
    const history = { track: { '2026-01-01': '10' } };
    const listeners = { '2026-01-01': '20' };

    service.loadYtd().subscribe((data) => expect(data).toEqual(ytd));
    http.expectOne((req) => req.url === `${BASE_URL}/ytd/ytd.json`).flush(ytd);

    service.loadHistorical().subscribe((data) => expect(data).toEqual(history));
    http.expectOne((req) => req.url === `${BASE_URL}/historical/tracks.json`).flush(history);

    service.loadMonthlyListeners().subscribe((data) => expect(data).toEqual(listeners));
    http.expectOne((req) => req.url === `${BASE_URL}/historical/monthlyListeners.json`).flush(listeners);

    service.loadYtd().subscribe((data) => expect(data).toBe(ytd));
    http.expectNone((req) => req.url === `${BASE_URL}/ytd/ytd.json`);
    service.loadHistorical().subscribe((data) => expect(data).toBe(history));
    http.expectNone((req) => req.url === `${BASE_URL}/historical/tracks.json`);
    service.loadMonthlyListeners().subscribe((data) => expect(data).toBe(listeners));
    http.expectNone((req) => req.url === `${BASE_URL}/historical/monthlyListeners.json`);
  });
});
