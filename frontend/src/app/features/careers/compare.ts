import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Career } from '../../core/careers/career.models';
import { CareerService } from '../../core/careers/career.service';
import { PublicShell } from '../../layout/public-shell/public-shell';

@Component({
  selector: 'app-compare',
  imports: [PublicShell, RouterLink],
  template: `
    <app-public-shell>
      <main id="main-content" class="container compare">
        <div class="compare-head">
          <div>
            <p class="eyebrow">Career comparison</p>
            <h1>Put your options side by side.</h1>
            <p class="lead">Compare up to three careers side by side. Compensation figures are illustrative planning estimates.</p>
          </div>
          @if (catalog().length) {
            <label class="picker">
              <span>Add career to compare ({{ careers().length }}/3)</span>
              <select [disabled]="careers().length >= 3" (change)="addCareer($any($event.target).value); $any($event.target).value = ''">
                <option value="">Select a career…</option>
                @for (item of availableToAdd(); track item.slug) {
                  <option [value]="item.slug">{{ item.title }} ({{ item.domain.name }})</option>
                }
              </select>
            </label>
          }
        </div>

        @if (loading()) {
          <div class="state">Loading comparison…</div>
        } @else if (careers().length) {
          <div class="table">
            <div class="row heading">
              <b>Career</b>
              @for (item of careers(); track item.id) {
                <div class="col-head">
                  <div>
                    <h2>{{ item.title }}</h2>
                    <small>{{ item.domain.name }}</small>
                  </div>
                  <button type="button" class="remove-btn" aria-label="Remove {{ item.title }} from comparison" (click)="removeCareer(item.slug)">×</button>
                </div>
              }
            </div>
            <div class="row">
              <b>Education</b>
              @for (item of careers(); track item.id) {
                <span>{{ item.education_level }}</span>
              }
            </div>
            <div class="row">
              <b>Experience</b>
              @for (item of careers(); track item.id) {
                <span>{{ item.experience_level }}</span>
              }
            </div>
            <div class="row">
              <b>Demand label</b>
              @for (item of careers(); track item.id) {
                <span>
                  <em class="demand-pill" [attr.data-level]="item.demand_level">{{ item.demand_level.replace('_', ' ') }}</em>
                </span>
              }
            </div>
            <div class="row">
              <b>Illustrative salary</b>
              @for (item of careers(); track item.id) {
                <span>
                  {{ item.salary.currency }} {{ item.salary.minimum?.toLocaleString() }}–{{ item.salary.maximum?.toLocaleString() }}
                  @if (highestMaxSalary() > 0 && item.salary.maximum === highestMaxSalary() && careers().length > 1) {
                    <strong class="winner">Highest range</strong>
                  }
                </span>
              }
            </div>
            <div class="row">
              <b>Core skills</b>
              @for (item of careers(); track item.id) {
                <div class="skill-chips">
                  @for (skill of item.skills; track skill.id) {
                    <span>{{ skill.name }}</span>
                  }
                </div>
              }
            </div>
            <div class="row">
              <b>Open pathway</b>
              @for (item of careers(); track item.id) {
                <a [routerLink]="['/careers', item.slug]">View {{ item.title }} →</a>
              }
            </div>
          </div>
        } @else {
          <div class="state">
            <h2>No careers selected.</h2>
            <p>Pick a career from the dropdown above or select up to three paths in the Career Bank.</p>
            <a class="button button--primary" routerLink="/careers">Explore careers</a>
          </div>
        }
      </main>
    </app-public-shell>
  `,
  styles: [`
    .compare{padding-block:5rem 8rem}
    .compare-head{display:flex;justify-content:space-between;align-items:flex-end;gap:1.5rem;flex-wrap:wrap}
    .compare h1{margin:.4rem 0;font-size:clamp(2.8rem,7vw,5.4rem);line-height:1;letter-spacing:-.06em}
    .lead{max-width:680px;color:var(--text-secondary)}
    .picker{display:grid;gap:.35rem;min-width:260px;font-size:.78rem;font-weight:750;color:var(--text-secondary)}
    .picker select{min-height:44px;padding:.5rem .75rem;border:1px solid var(--border);border-radius:.7rem;background:var(--surface);color:var(--text-primary)}
    .table{margin-top:2.5rem;border:1px solid var(--border);border-radius:1rem;overflow:auto;background:var(--surface)}
    .row{min-width:850px;display:grid;grid-template-columns:150px repeat(3,minmax(220px,1fr));border-top:1px solid var(--border)}
    .row:first-child{border-top:0}
    .row>*{margin:0;padding:1rem;border-left:1px solid var(--border)}
    .row>*:first-child{border-left:0;background:var(--bg-secondary)}
    .col-head{display:flex;justify-content:space-between;align-items:flex-start;gap:.5rem}
    .col-head h2{font-size:1.15rem;margin:0}
    .col-head small{display:block;color:var(--text-secondary);font-size:.72rem;margin-top:.2rem}
    .remove-btn{border:1px solid var(--border);border-radius:.45rem;background:var(--bg-secondary);color:var(--text-secondary);width:28px;height:28px;font-size:1rem;line-height:1;cursor:pointer;flex:0 0 auto}
    .remove-btn:hover{color:var(--danger);border-color:var(--danger)}
    .row span{color:var(--text-secondary);font-size:.85rem}
    .demand-pill{display:inline-block;padding:.24rem .6rem;border-radius:999px;font-style:normal;font-size:.72rem;font-weight:800;text-transform:capitalize;background:color-mix(in srgb,var(--brand-primary) 12%,var(--surface));color:var(--brand-primary)}
    .demand-pill[data-level='very_high']{background:color-mix(in srgb,var(--success) 14%,var(--surface));color:var(--success)}
    .demand-pill[data-level='moderate']{background:color-mix(in srgb,var(--warning) 14%,var(--surface));color:var(--warning)}
    .winner{display:inline-block;margin-left:.45rem;padding:.15rem .45rem;border-radius:999px;background:color-mix(in srgb,var(--success) 15%,transparent);color:var(--success);font-size:.68rem;font-weight:800}
    .skill-chips{display:flex;flex-wrap:wrap;gap:.35rem;align-content:flex-start}
    .skill-chips span{padding:.22rem .5rem;border-radius:.4rem;background:var(--bg-secondary);color:var(--text-primary);font-size:.72rem;font-weight:650}
    .row a{color:var(--brand-primary);font-size:.82rem;font-weight:800;text-decoration:none}
    .state{margin-top:3rem;padding:4rem 2rem;text-align:center;border:1px dashed var(--border);border-radius:1rem}
    .state p{color:var(--text-secondary)}
  `],
})
export class Compare {
  private readonly service = inject(CareerService);
  private readonly route = inject(ActivatedRoute);

  protected readonly careers = signal<Career[]>([]);
  protected readonly catalog = signal<Career[]>([]);
  protected readonly loading = signal(true);

  protected readonly availableToAdd = computed(() => {
    const active = new Set(this.careers().map((c) => c.slug));
    return this.catalog().filter((c) => !active.has(c.slug));
  });

  protected readonly highestMaxSalary = computed(() =>
    Math.max(0, ...this.careers().map((c) => c.salary.maximum ?? 0))
  );

  constructor() {
    const stored = JSON.parse(localStorage.getItem('pathseeker_compare') ?? '[]') as string[];
    const paramSlugs = (this.route.snapshot.queryParamMap.get('careers') ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const merged = Array.from(new Set([...paramSlugs, ...stored])).slice(0, 3);
    if (merged.length) {
      localStorage.setItem('pathseeker_compare', JSON.stringify(merged));
    }

    this.service.list({ per_page: 24, sort: 'title' }).subscribe({
      next: (page) => this.catalog.set(page.data),
      error: () => undefined,
    });

    this.loadSlugs(merged);
  }

  protected addCareer(slug: string): void {
    if (!slug) return;
    const next = Array.from(new Set([...this.careers().map((c) => c.slug), slug])).slice(0, 3);
    localStorage.setItem('pathseeker_compare', JSON.stringify(next));
    this.loadSlugs(next);
  }

  protected removeCareer(slug: string): void {
    const next = this.careers()
      .map((c) => c.slug)
      .filter((item) => item !== slug);
    localStorage.setItem('pathseeker_compare', JSON.stringify(next));
    this.careers.update((list) => list.filter((c) => c.slug !== slug));
  }

  private loadSlugs(slugs: string[]): void {
    if (!slugs.length) {
      this.careers.set([]);
      this.loading.set(false);
      return;
    }
    this.loading.set(true);
    this.service
      .compare(slugs)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (data) => this.careers.set(data),
        error: () => undefined,
      });
  }
}
