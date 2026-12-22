import { Component, OnInit, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { DashboardData } from '../../core/personalization/personalization.models';
import { PersonalizationService } from '../../core/personalization/personalization.service';

@Component({
  selector: 'app-overview',
  imports: [RouterLink, DecimalPipe],
  template: `
    @if (loading()) {
      <div class="skeleton hero"></div>
      <div class="skeleton"></div>
    } @else if (data(); as view) {
      <section class="welcome">
        <div>
          <p class="eyebrow">Your overview</p>
          <h1>Good to see you, {{ auth.user()?.name?.split(' ')?.[0] }}.</h1>
          <p>Your next career move gets clearer with every signal you add.</p>
          <span class="stage-badge">{{ auth.user()?.role }} pathway</span>
        </div>
        <div class="passport">
          <div class="donut-wrap">
            <svg viewBox="0 0 96 96" aria-hidden="true">
              <circle class="donut-bg" cx="48" cy="48" r="38"/>
              <circle
                class="donut-val"
                cx="48"
                cy="48"
                r="38"
                [attr.stroke-dasharray]="ringCircumference"
                [style.strokeDashoffset]="ringOffset(view.passport.completion)"
              />
            </svg>
            <div class="donut-meta">
              <span>Career Passport</span>
              <strong>{{ view.passport.completion }}%</strong>
              <a routerLink="/app/profile">Improve passport →</a>
            </div>
          </div>
        </div>
      </section>

      <section class="panel focus">
        <p class="eyebrow">Your pathway</p>
        <h2>Personalized for your {{ auth.user()?.role }} journey.</h2>
        <a class="card-link" routerLink="/app/profile">Update your pathway profile →</a>
      </section>

      <div class="metrics">
        <article><small>Skills mapped</small><strong>{{ view.passport.skills_count }}</strong></article>
        <article><small>Interests mapped</small><strong>{{ view.passport.interests_count }}</strong></article>
        <article><small>Paths saved</small><strong>{{ view.saved.length }}</strong></article>
      </div>

      @if (view.latest_quiz) {
        <section class="panel">
          <header>
            <div>
              <p class="eyebrow">Top career matches</p>
              <h2>Your Interest Quiz is pointing somewhere.</h2>
            </div>
            <a [routerLink]="['/app/quiz/results', view.latest_quiz.attempt_id]">Full direction map →</a>
          </header>
          <div class="matches">
            @for (match of view.latest_quiz.recommendations.slice(0, 3); track match.career.id) {
              <a [routerLink]="['/careers', match.career.slug]">
                <strong>{{ match.score | number: '1.0-0' }}%</strong>
                <span>{{ match.career.title }}</span>
                <small>{{ match.career.domain.name }}</small>
              </a>
            }
          </div>
        </section>
      } @else {
        <section class="panel empty">
          <p class="eyebrow">Recommendations</p>
          <h2>Your matches begin with the Interest Quiz.</h2>
          <p>Complete the Career Quiz to generate transparent, evidence-based matches.</p>
          <a class="button button--primary" routerLink="/app/quiz">Take Career Quiz</a>
        </section>
      }

      @if (view.roadmaps?.length) {
        <section class="panel">
          <header>
            <div>
              <p class="eyebrow">Active career roadmaps</p>
              <h2>Track your milestone progress.</h2>
            </div>
            <a routerLink="/app/roadmap">Open Roadmap Tracker →</a>
          </header>
          <div class="roadmaps">
            @for (rm of view.roadmaps; track rm.id) {
              <a class="roadmap-card" routerLink="/app/roadmap" [queryParams]="{ career: rm.career.slug }">
                <div>
                  <b>{{ rm.career.title }}</b>
                  <small>{{ rm.career.domain }} · {{ rm.completed_steps }}/{{ rm.total_steps }} steps</small>
                </div>
                <strong>{{ rm.progress }}%</strong>
                <i><b [style.width.%]="rm.progress"></b></i>
                @if (rm.next_step) {
                  <small class="next-step">Next: {{ rm.next_step }}</small>
                }
              </a>
            }
          </div>
        </section>
      } @else {
        <section class="panel">
          <header>
            <div>
              <p class="eyebrow">Career roadmap</p>
              <h2>Turn a target career into an action checklist.</h2>
            </div>
            <a class="button" routerLink="/app/discover">Pick a career →</a>
          </header>
        </section>
      }

      @if (view.similar?.length) {
        <section class="panel">
          <header>
            <div>
              <p class="eyebrow">Because you saved a path</p>
              <h2>Similar careers to explore</h2>
            </div>
          </header>
          <div class="matches">
            @for (item of view.similar; track item.career.id) {
              <a [routerLink]="['/careers', item.career.slug]">
                <span>{{ item.career.title }}</span>
                <small>{{ item.career.domain.name }}</small>
              </a>
            }
          </div>
        </section>
      }

      <div class="columns">
        <section class="panel">
          <header>
            <div>
              <p class="eyebrow">Continue exploring</p>
              <h2>Pick up where you left off</h2>
            </div>
          </header>
          @if (view.recent.length) {
            @for (item of view.recent; track item.career.id) {
              <a class="row" [routerLink]="['/careers', item.career.slug]">
                <span><b>{{ item.career.title }}</b><small>{{ item.career.domain.name }}</small></span>
                <small>Viewed {{ item.view_count }}×</small>
              </a>
            }
          } @else {
            <p class="muted">Open a career profile and it will appear here.</p>
          }
        </section>
        <section class="panel">
          <header>
            <div>
              <p class="eyebrow">Trending on PathSeeker</p>
              <h2>Popular with explorers</h2>
            </div>
          </header>
          @if (view.trending.length) {
            @for (item of view.trending; track item.career.id) {
              <a class="row" [routerLink]="['/careers', item.career.slug]">
                <span><b>{{ item.career.title }}</b><small>{{ item.career.domain.name }}</small></span>
                <small>{{ item.engagement_count }} views</small>
              </a>
            }
          } @else {
            <p class="muted">Engagement trends will appear as careers are explored.</p>
          }
        </section>
      </div>
    } @else {
      <section class="panel empty">
        <h1>We couldn’t load your overview.</h1>
        <p>{{ error() }}</p>
        <button class="button" type="button" (click)="load()">Try again</button>
      </section>
    }
  `,
  styles: [`
    .welcome{display:grid;grid-template-columns:1fr minmax(240px,340px);gap:2rem;padding:clamp(1.5rem,5vw,3.5rem);border:1px solid var(--border);border-radius:1.4rem;background:radial-gradient(circle at 90% 0,rgba(37,99,235,.18),transparent 35%),var(--surface)}
    h1{font-size:clamp(2rem,5vw,3.4rem);letter-spacing:-.05em;margin:.3rem 0}
    .stage-badge{display:inline-flex;margin-top:1rem;padding:.45rem .75rem;border-radius:999px;background:color-mix(in srgb,var(--brand-primary) 12%,transparent);color:var(--brand-primary);font-weight:800;text-transform:capitalize}
    .focus{background:linear-gradient(120deg,color-mix(in srgb,var(--brand-primary) 10%,var(--surface)),var(--surface))}
    .welcome p,.muted,.empty p{color:var(--text-secondary)}
    .passport{align-self:center}
    .donut-wrap{display:flex;align-items:center;gap:1.1rem;padding:1rem 1.2rem;border:1px solid var(--border);border-radius:1.1rem;background:var(--surface-elevated)}
    .donut-wrap svg{width:84px;height:84px;transform:rotate(-90deg);flex:0 0 auto}
    .donut-bg{fill:none;stroke:var(--bg-secondary);stroke-width:9}
    .donut-val{fill:none;stroke:var(--brand-primary);stroke-width:9;stroke-linecap:round;transition:stroke-dashoffset .45s var(--ease-out)}
    .donut-meta span{display:block;font-size:.78rem;color:var(--text-secondary);font-weight:700}
    .donut-meta strong{display:block;font-size:2.2rem;line-height:1.1;margin:.15rem 0 .25rem}
    .donut-meta a{font-size:.82rem;font-weight:750;color:var(--brand-primary);text-decoration:none}
    .metrics{display:grid;grid-template-columns:repeat(3,1fr);gap:1rem;margin:1rem 0}
    .metrics article,.panel{padding:1.4rem;border:1px solid var(--border);border-radius:1rem;background:var(--surface)}
    .metrics strong{display:block;font-size:2rem}
    .panel{margin-top:1rem}
    .panel header{display:flex;justify-content:space-between;align-items:end;gap:1rem}
    .panel h2{margin:.3rem 0}
    .matches{display:grid;grid-template-columns:repeat(3,1fr);gap:.7rem;margin-top:1.2rem}
    .matches a,.row{border:1px solid var(--border);border-radius:.8rem;padding:1rem;color:inherit}
    .matches strong,.matches span,.matches small,.row span,.row small{display:block}
    .matches strong{color:var(--brand-primary);font-size:1.5rem}
    .matches small,.row small{color:var(--text-secondary)}
    .roadmaps{display:grid;grid-template-columns:repeat(3,1fr);gap:.7rem;margin-top:1.2rem}
    .roadmap-card{display:block;border:1px solid var(--border);border-radius:.8rem;padding:1rem;color:inherit}
    .roadmap-card strong{display:block;margin-top:.6rem;color:var(--brand-primary);font-size:1.25rem}
    .roadmap-card small{display:block;color:var(--text-secondary)}
    .roadmap-card i{display:block;height:6px;background:var(--bg-secondary);border-radius:1rem;overflow:hidden;margin:.45rem 0}
    .roadmap-card i b{display:block;height:100%;background:var(--brand-primary)}
    .next-step{font-size:.78rem;margin-top:.35rem}
    .columns{display:grid;grid-template-columns:1fr 1fr;gap:1rem}
    .row{display:flex;justify-content:space-between;align-items:center;margin-top:.65rem}
    .skeleton{height:250px;margin-bottom:1rem;border-radius:1rem;background:var(--surface)}
    @media(max-width:760px){.welcome,.columns{grid-template-columns:1fr}.metrics,.matches,.roadmaps{grid-template-columns:1fr}.panel header{align-items:start;flex-direction:column}}
  `],
})
export class Overview implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly service = inject(PersonalizationService);
  protected readonly ringCircumference = 238.76;
  protected readonly data = signal<DashboardData | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal('');

  ngOnInit(): void {
    this.load();
  }

  protected ringOffset(score: number): number {
    return this.ringCircumference * (1 - Math.max(0, Math.min(100, score)) / 100);
  }

  protected load(): void {
    this.loading.set(true);
    this.service
      .dashboard()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (data) => this.data.set(data),
        error: () => this.error.set('Check that the PathSeeker API is running, then try again.'),
      });
  }
}
