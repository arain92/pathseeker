import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { CareerRoadmap, RoadmapStep } from '../../core/personalization/personalization.models';
import { PersonalizationService } from '../../core/personalization/personalization.service';
import { ToastService } from '../../shared/toast/toast.service';

@Component({
  selector: 'app-roadmap',
  imports: [RouterLink, FormsModule],
  template: `
    <section class="head">
      <div>
        <p class="eyebrow">Career roadmap</p>
        <h1>Turn career goals into checked milestones.</h1>
        <p class="sub">Track missing skills, education stages, and personal targets for your chosen careers.</p>
      </div>
      <a class="button button--primary" routerLink="/app/discover">+ Add career roadmap</a>
    </section>

    @if (feedback()) {
      <p class="banner" role="status">{{ feedback() }}</p>
    }

    @if (loading()) {
      <div class="skeleton"></div>
    } @else if (!roadmaps().length) {
      <section class="panel empty">
        <p class="eyebrow">No active roadmaps</p>
        <h2>Pick a career path to generate your first roadmap.</h2>
        <p>Open any career in Discover Careers and select <b>Start Career Roadmap</b> to auto-build a personalized step-by-step checklist from your missing skills and education pathway.</p>
        <a class="button button--primary" routerLink="/app/discover">Discover careers →</a>
      </section>
    } @else {
      <div class="tabs" role="tablist" aria-label="Your career roadmaps">
        @for (rm of roadmaps(); track rm.id) {
          <button
            type="button"
            class="tab"
            [class.active]="selectedId() === rm.id"
            (click)="selectRoadmap(rm)"
          >
            <span>{{ rm.career.title }}</span>
            <small>{{ rm.progress }}%</small>
          </button>
        }
      </div>

      @if (activeRoadmap(); as rm) {
        <section class="panel summary">
          <div class="summary-top">
            <div>
              <p class="eyebrow">{{ rm.career.domain.name }} · {{ rm.status }}</p>
              <h2>
                <a [routerLink]="['/careers', rm.career.slug]">{{ rm.career.title }}</a>
              </h2>
            </div>
            <div class="badges">
              <div class="stat">
                <small>Skill readiness</small>
                <strong>{{ rm.readiness_score }}%</strong>
              </div>
              <div class="stat">
                <small>Roadmap progress</small>
                <strong>{{ rm.progress }}%</strong>
              </div>
            </div>
          </div>

          <div class="progress-track" aria-label="Roadmap completion">
            <span class="progress-fill" [style.width.%]="rm.progress"></span>
          </div>
          <p class="progress-meta">{{ rm.completed_steps }} of {{ rm.total_steps }} milestones completed</p>

          <div class="controls">
            <label class="date-field">
              <span>Target date</span>
              <input type="date" [(ngModel)]="targetDateDraft" />
            </label>
            <button class="button" type="button" [disabled]="savingMeta()" (click)="saveTargetDate(rm)">
              {{ savingMeta() ? 'Saving…' : 'Save date' }}
            </button>
            <a class="button" [routerLink]="['/careers', rm.career.slug]">Skill-gap analyzer →</a>
            <button class="button danger" type="button" (click)="removeRoadmap(rm)">Remove roadmap</button>
          </div>
        </section>

        <section class="panel">
          <header class="list-head">
            <div>
              <p class="eyebrow">Action checklist</p>
              <h3>Your step-by-step milestones</h3>
            </div>
          </header>

          @if (rm.steps.length) {
            <ul class="steps">
              @for (step of rm.steps; track step.id) {
                <li [class.done]="step.is_completed">
                  <label class="step-check">
                    <input
                      type="checkbox"
                      [checked]="step.is_completed"
                      (change)="toggleStep(rm, step, $any($event.target).checked)"
                    />
                    <span>
                      <strong>{{ step.title }}</strong>
                      @if (step.description) {
                        <small>{{ step.description }}</small>
                      }
                    </span>
                  </label>
                  <div class="step-right">
                    <span class="cat" [attr.data-cat]="step.category">{{ step.category }}</span>
                    <button class="icon-btn" type="button" aria-label="Delete milestone" (click)="deleteStep(rm, step)">×</button>
                  </div>
                </li>
              }
            </ul>
          } @else {
            <p class="sub">No milestones left. Add a custom milestone below.</p>
          }

          <form class="add-form" (ngSubmit)="addStep(rm)">
            <h4>Add custom milestone</h4>
            <div class="form-row">
              <input
                type="text"
                name="stepTitle"
                required
                maxlength="180"
                placeholder="e.g., Complete SQL portfolio case study"
                [(ngModel)]="newStepTitle"
              />
              <select name="stepCategory" [(ngModel)]="newStepCategory">
                <option value="custom">Custom</option>
                <option value="skill">Skill</option>
                <option value="education">Education</option>
                <option value="milestone">Milestone</option>
              </select>
              <button class="button button--primary" type="submit" [disabled]="addingStep() || !newStepTitle.trim()">
                {{ addingStep() ? 'Adding…' : 'Add step' }}
              </button>
            </div>
            <input
              type="text"
              name="stepDesc"
              maxlength="500"
              placeholder="Optional notes or resource link"
              [(ngModel)]="newStepDescription"
            />
          </form>
        </section>
      }
    }
  `,
  styles: [`
    .head{display:flex;justify-content:space-between;align-items:flex-end;gap:1rem;flex-wrap:wrap;margin-bottom:1.25rem}
    h1{font-size:clamp(1.8rem,4vw,2.7rem);letter-spacing:-.04em;margin:.25rem 0}
    .sub{color:var(--text-secondary);margin:0}
    .banner{padding:.8rem 1rem;border-radius:.75rem;border:1px solid color-mix(in srgb,var(--brand-primary) 35%,var(--border));background:color-mix(in srgb,var(--brand-primary) 10%,var(--surface));margin-bottom:1rem;font-weight:600}
    .skeleton{height:240px;border-radius:1rem;background:var(--surface);border:1px solid var(--border)}
    .panel{padding:1.4rem;border:1px solid var(--border);border-radius:1rem;background:var(--surface);margin-bottom:1rem}
    .empty{text-align:left;padding:2.2rem}
    .empty p{max-width:60ch;color:var(--text-secondary)}
    .tabs{display:flex;flex-wrap:wrap;gap:.6rem;margin-bottom:1rem}
    .tab{display:inline-flex;align-items:center;gap:.6rem;padding:.6rem 1rem;border:1px solid var(--border);border-radius:999px;background:var(--surface);color:var(--text-primary);cursor:pointer;font-weight:600}
    .tab.active{border-color:var(--brand-primary);background:color-mix(in srgb,var(--brand-primary) 12%,var(--surface));color:var(--brand-primary)}
    .tab small{font-size:.75rem;opacity:.85}
    .summary-top{display:flex;justify-content:space-between;align-items:flex-start;gap:1rem;flex-wrap:wrap}
    .summary h2{margin:.2rem 0;font-size:1.6rem}
    .summary h2 a{text-decoration:none;color:inherit}
    .summary h2 a:hover{color:var(--brand-primary)}
    .badges{display:flex;gap:.8rem;flex-wrap:wrap}
    .stat{padding:.65rem 1rem;border:1px solid var(--border);border-radius:.85rem;background:var(--bg-secondary);min-width:125px}
    .stat small{display:block;color:var(--text-secondary);font-size:.72rem}
    .stat strong{font-size:1.45rem;color:var(--brand-primary)}
    .progress-track{height:10px;border-radius:999px;background:var(--bg-secondary);overflow:hidden;margin:1rem 0 .45rem}
    .progress-fill{display:block;height:100%;background:var(--brand-primary);transition:width .25s ease}
    .progress-meta{color:var(--text-secondary);font-size:.88rem;margin:0 0 1rem}
    .controls{display:flex;gap:.65rem;flex-wrap:wrap;align-items:flex-end}
    .date-field{display:flex;flex-direction:column;gap:.25rem;font-size:.78rem;color:var(--text-secondary)}
    .date-field input,.form-row input,.form-row select,.add-form>input{padding:.55rem .75rem;border:1px solid var(--border);border-radius:.65rem;background:var(--bg-secondary);color:var(--text-primary);font:inherit}
    .danger{color:var(--error,#dc2626)}
    .list-head h3{margin:.2rem 0 1rem}
    .steps{list-style:none;padding:0;margin:0;display:grid;gap:.6rem}
    .steps li{display:flex;justify-content:space-between;align-items:flex-start;gap:.75rem;padding:.85rem 1rem;border:1px solid var(--border);border-radius:.85rem;background:var(--bg-secondary)}
    .steps li.done{opacity:.72}
    .steps li.done strong{text-decoration:line-through}
    .step-check{display:flex;align-items:flex-start;gap:.75rem;cursor:pointer;flex:1}
    .step-check input{margin-top:.25rem;width:1.1rem;height:1.1rem;accent-color:var(--brand-primary)}
    .step-check strong{display:block;font-size:.98rem}
    .step-check small{display:block;color:var(--text-secondary);font-size:.82rem;margin-top:.2rem}
    .step-right{display:flex;align-items:center;gap:.45rem}
    .cat{padding:.22rem .55rem;border-radius:999px;font-size:.72rem;font-weight:700;text-transform:capitalize;border:1px solid var(--border);background:var(--surface)}
    .icon-btn{border:none;background:transparent;color:var(--text-secondary);font-size:1.2rem;line-height:1;cursor:pointer;padding:.2rem .4rem}
    .icon-btn:hover{color:var(--error,#dc2626)}
    .add-form{margin-top:1.4rem;padding-top:1.2rem;border-top:1px solid var(--border);display:grid;gap:.65rem}
    .add-form h4{margin:0;font-size:.95rem}
    .form-row{display:grid;grid-template-columns:1fr 140px auto;gap:.6rem}
    @media(max-width:720px){.form-row{grid-template-columns:1fr}}
  `],
})
export class Roadmap implements OnInit {
  private readonly service = inject(PersonalizationService);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);

  protected readonly roadmaps = signal<CareerRoadmap[]>([]);
  protected readonly selectedId = signal<number | null>(null);
  protected readonly loading = signal(true);
  protected readonly savingMeta = signal(false);
  protected readonly addingStep = signal(false);
  protected readonly feedback = signal('');

  protected targetDateDraft = '';
  protected newStepTitle = '';
  protected newStepCategory: 'skill' | 'education' | 'milestone' | 'custom' = 'custom';
  protected newStepDescription = '';

  protected readonly activeRoadmap = computed(() => {
    const list = this.roadmaps();
    const id = this.selectedId();
    return list.find((r) => r.id === id) ?? list[0] ?? null;
  });

  ngOnInit(): void {
    const targetSlug = this.route.snapshot.queryParamMap.get('career');
    this.service
      .roadmaps()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (items) => {
          this.roadmaps.set(items);
          const matched = targetSlug ? items.find((r) => r.career.slug === targetSlug) : items[0];
          if (matched) {
            this.selectRoadmap(matched);
          }
        },
        error: () => this.feedback.set('Unable to load your roadmaps right now.'),
      });
  }

  protected selectRoadmap(rm: CareerRoadmap): void {
    this.selectedId.set(rm.id);
    this.targetDateDraft = rm.target_date ?? '';
  }

  protected saveTargetDate(rm: CareerRoadmap): void {
    this.savingMeta.set(true);
    this.service
      .updateRoadmap(rm.id, this.targetDateDraft || null)
      .pipe(finalize(() => this.savingMeta.set(false)))
      .subscribe({
        next: (updated) => {
          this.replaceRoadmap(updated);
          this.feedback.set('Target date saved.');
          this.toast.show('Target date saved.');
        },
        error: () => this.feedback.set('Could not save target date.'),
      });
  }

  protected toggleStep(rm: CareerRoadmap, step: RoadmapStep, completed: boolean): void {
    this.service.toggleRoadmapStep(rm.id, step.id, completed).subscribe({
      next: (updated) => {
        this.replaceRoadmap(updated);
        this.toast.show(completed ? `Completed: ${step.title}` : `Reopened: ${step.title}`, 'info');
      },
      error: () => this.feedback.set('Could not update milestone status.'),
    });
  }

  protected addStep(rm: CareerRoadmap): void {
    const title = this.newStepTitle.trim();
    if (!title || this.addingStep()) return;

    this.addingStep.set(true);
    this.service
      .addRoadmapStep(rm.id, {
        title,
        category: this.newStepCategory,
        description: this.newStepDescription.trim() || undefined,
      })
      .pipe(finalize(() => this.addingStep.set(false)))
      .subscribe({
        next: (updated) => {
          this.replaceRoadmap(updated);
          this.newStepTitle = '';
          this.newStepDescription = '';
          this.feedback.set('Milestone added to your roadmap.');
          this.toast.show('Milestone added to your roadmap.');
        },
        error: () => this.feedback.set('Could not add milestone.'),
      });
  }

  protected deleteStep(rm: CareerRoadmap, step: RoadmapStep): void {
    this.service.deleteRoadmapStep(rm.id, step.id).subscribe({
      next: () => {
        const updatedSteps = rm.steps.filter((s) => s.id !== step.id);
        const total = updatedSteps.length;
        const completed = updatedSteps.filter((s) => s.is_completed).length;
        const progress = total ? Math.round((completed / total) * 100) : 0;
        this.replaceRoadmap({
          ...rm,
          steps: updatedSteps,
          total_steps: total,
          completed_steps: completed,
          progress,
          status: total > 0 && completed === total ? 'completed' : 'active',
        });
      },
      error: () => this.feedback.set('Could not remove milestone.'),
    });
  }

  protected removeRoadmap(rm: CareerRoadmap): void {
    this.service.deleteRoadmap(rm.id).subscribe({
      next: () => {
        const remaining = this.roadmaps().filter((item) => item.id !== rm.id);
        this.roadmaps.set(remaining);
        if (remaining[0]) {
          this.selectRoadmap(remaining[0]);
        } else {
          this.selectedId.set(null);
        }
        this.feedback.set('Roadmap removed.');
      },
      error: () => this.feedback.set('Could not remove roadmap.'),
    });
  }

  private replaceRoadmap(updated: CareerRoadmap): void {
    this.roadmaps.update((list) => list.map((item) => (item.id === updated.id ? updated : item)));
    this.targetDateDraft = updated.target_date ?? '';
  }
}
