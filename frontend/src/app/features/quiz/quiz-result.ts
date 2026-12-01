import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { QuizAttempt } from '../../core/quiz/quiz.models';
import { QuizService } from '../../core/quiz/quiz.service';

interface RadarVertex {
  key: string;
  shortLabel: string;
  scorePct: number;
  x: number;
  y: number;
  axisX: number;
  axisY: number;
  labelX: number;
  labelY: number;
  anchor: 'start' | 'middle' | 'end';
}

@Component({
  selector: 'app-quiz-result',
  imports: [RouterLink, DatePipe],
  templateUrl: './quiz-result.html',
  styleUrl: './quiz-result.scss',
})
export class QuizResultReport {
  private readonly service = inject(QuizService);
  private readonly route = inject(ActivatedRoute);
  protected readonly attempt = signal<QuizAttempt | null>(null);
  protected readonly history = signal<QuizAttempt[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');

  protected readonly radarVertices = computed<RadarVertex[]>(() => {
    const entries = this.dimensions();
    if (entries.length < 3) return [];
    const cx = 160;
    const cy = 140;
    const maxR = 82;
    const labelR = 102;
    const count = entries.length;

    return entries.map(([key, value], index) => {
      const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const r = Math.max(0.08, Math.min(1, value)) * maxR;
      const anchor: 'start' | 'middle' | 'end' = Math.abs(cos) < 0.2 ? 'middle' : cos > 0 ? 'start' : 'end';
      const words = this.label(key).split(' ');
      const shortLabel = words.length > 1 ? words[0] : this.label(key);

      return {
        key,
        shortLabel,
        scorePct: Math.round(value * 100),
        x: +(cx + r * cos).toFixed(1),
        y: +(cy + r * sin).toFixed(1),
        axisX: +(cx + maxR * cos).toFixed(1),
        axisY: +(cy + maxR * sin).toFixed(1),
        labelX: +(cx + labelR * cos).toFixed(1),
        labelY: +(cy + labelR * sin + 3).toFixed(1),
        anchor,
      };
    });
  });

  protected readonly radarDataPolygon = computed(() =>
    this.radarVertices()
      .map((v) => `${v.x},${v.y}`)
      .join(' ')
  );

  constructor() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    forkJoin({ attempt: this.service.result(id), history: this.service.history() })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (data) => {
          this.attempt.set(data.attempt);
          this.history.set(data.history.data.filter((item) => item.id !== id));
        },
        error: () => this.error.set('This assessment report could not be loaded.'),
      });
  }

  protected ringPolygon(scale: number): string {
    const count = this.radarVertices().length;
    if (count < 3) return '';
    const cx = 160;
    const cy = 140;
    const r = 82 * scale;
    return Array.from({ length: count }, (_, i) => {
      const angle = (Math.PI * 2 * i) / count - Math.PI / 2;
      return `${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`;
    }).join(' ');
  }

  protected dimensions(): [string, number][] {
    return Object.entries(this.attempt()?.result?.dimension_scores ?? {}).sort((a, b) => b[1] - a[1]);
  }

  protected priorScore(prior: QuizAttempt, key: string): number {
    return prior.result?.dimension_scores?.[key] ?? 0;
  }

  protected delta(prior: QuizAttempt, key: string, current: number): string {
    const difference = Math.round((current - this.priorScore(prior, key)) * 100);
    return `${difference >= 0 ? '+' : ''}${difference}%`;
  }

  protected label(value: string): string {
    return value.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
  }
}
