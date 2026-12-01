import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Career } from '../../core/careers/career.models';
import { CareerService } from '../../core/careers/career.service';
import { AuthService } from '../../core/auth/auth.service';
import { SkillGapAnalysis } from '../../core/personalization/personalization.models';
import { PersonalizationService } from '../../core/personalization/personalization.service';
import { PublicShell } from '../../layout/public-shell/public-shell';
import { ToastService } from '../../shared/toast/toast.service';

@Component({
  selector: 'app-career-detail',
  imports: [PublicShell, RouterLink],
  templateUrl: './career-detail.html',
  styleUrl: './career-detail.scss',
})
export class CareerDetail {
  private readonly service = inject(CareerService);
  private readonly personalization = inject(PersonalizationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  protected readonly auth = inject(AuthService);

  protected readonly ringCircumference = 238.76;
  protected readonly career = signal<Career | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly saved = signal(false);
  protected readonly action = signal('');
  protected readonly skillGap = signal<SkillGapAnalysis | null>(null);
  protected readonly gapLoading = signal(false);
  protected readonly claimingSkillId = signal<number | null>(null);
  protected readonly startingRoadmap = signal(false);

  constructor() {
    const slug = this.route.snapshot.paramMap.get('slug') ?? '';
    this.service
      .get(slug)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (data) => {
          this.career.set(data);
          if (this.auth.authenticated()) {
            this.personalization.recordCareerView(data.id).subscribe({ error: () => undefined });
            this.loadSkillGap(data.slug);
          }
        },
        error: () => this.error.set('This career could not be found or is not published.'),
      });
  }

  protected save(item: Career): void {
    if (!this.auth.authenticated()) return;
    this.personalization.saveCareer(item.id).subscribe({
      next: () => {
        this.saved.set(true);
        this.action.set('Saved to your Career Passport.');
        this.toast.show(`${item.title} saved to your Career Passport.`);
      },
      error: () => {
        this.action.set('We couldn’t save this path. Please try again.');
        this.toast.show('Could not save this career.', 'error');
      },
    });
  }

  protected readinessLabel(score: number): string {
    if (score >= 75) return 'Strong fit';
    if (score >= 45) return 'Building momentum';
    return 'Early stage';
  }

  protected ringOffset(score: number): number {
    return this.ringCircumference * (1 - Math.max(0, Math.min(100, score)) / 100);
  }

  protected claimSkill(skillId: number): void {
    const current = this.career();
    if (!current || this.claimingSkillId() !== null) return;
    this.claimingSkillId.set(skillId);
    this.personalization
      .claimSkill(skillId, 2, current.slug)
      .pipe(finalize(() => this.claimingSkillId.set(null)))
      .subscribe({
        next: (analysis) => {
          if (analysis) {
            this.skillGap.set(analysis);
            this.action.set('Added skill to your Career Passport and updated readiness.');
            this.toast.show(`Skill added! Readiness is now ${analysis.readiness_score}%.`);
          }
        },
        error: () => {
          this.action.set('Could not add that skill right now.');
          this.toast.show('Could not add skill right now.', 'error');
        },
      });
  }

  protected startRoadmap(item: Career): void {
    if (!this.auth.authenticated() || this.startingRoadmap()) return;
    const gap = this.skillGap();
    if (gap?.roadmap_id) {
      this.router.navigate(['/app/roadmap'], { queryParams: { career: item.slug } });
      return;
    }

    this.startingRoadmap.set(true);
    this.personalization
      .createRoadmap(item.id)
      .pipe(finalize(() => this.startingRoadmap.set(false)))
      .subscribe({
        next: (roadmap) => {
          if (gap) {
            this.skillGap.set({ ...gap, roadmap_id: roadmap.id });
          }
          this.toast.show(`Roadmap created for ${item.title}.`);
          this.router.navigate(['/app/roadmap'], { queryParams: { career: item.slug } });
        },
        error: () => {
          this.action.set('Could not start the roadmap. Please try again.');
          this.toast.show('Could not start roadmap.', 'error');
        },
      });
  }

  private loadSkillGap(slug: string): void {
    this.gapLoading.set(true);
    this.personalization
      .skillGap(slug)
      .pipe(finalize(() => this.gapLoading.set(false)))
      .subscribe({
        next: (analysis) => this.skillGap.set(analysis),
        error: () => undefined,
      });
  }
}
