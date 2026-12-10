import { Component, inject } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { DailyDataApi, PercentWithSignPipe } from 'ui-shared';

@Component({
  selector: 'app-eps',
  imports: [DecimalPipe, PercentWithSignPipe],
  templateUrl: './eps.html',
  styleUrl: './eps.scss',
})
export class Eps {
  dailyDataApi = inject(DailyDataApi);

  eps = this.formatEpList(this.dailyDataApi.getEps());

  formatEpList(list: any[]): any[] {
    return list.map(ep => ({
      uri: ep.albumDetails.uri,
      name: ep.albumDetails.name,
      playcount: ep.dailyChanges.count,
      change: ep.dailyChanges.change,
      percent: ep.dailyChanges.percentChange
    })).sort((a, b) => b.change - a.change);
  }
}
