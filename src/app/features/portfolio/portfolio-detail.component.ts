import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from '../../core/services/api.service';
import { Portfolio } from '../../core/models/api.models';
import { MediaUrlPipe } from '../../shared/pipes/media-url.pipe';

@Component({
  selector: 'app-portfolio-detail',
  standalone: true,
  imports: [RouterLink, MediaUrlPipe],
  template: `
    <section class="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <a routerLink="/portfolio" class="text-sm font-medium text-sky-400 hover:text-sky-300">← Kembali ke Portofolio</a>

      @if (item(); as p) {
        <div class="card-surface mt-6 p-8">
          <div class="flex flex-wrap items-center gap-2">
            <span class="rounded-md bg-sky-500/10 px-2.5 py-1 font-mono text-xs text-sky-400">{{ p.project_type }}</span>
            @if (p.role) {
              <span class="text-sm text-slate-400">· {{ p.role }}</span>
            }
          </div>

          <h1 class="mt-4 text-3xl font-extrabold text-white">{{ p.title }}</h1>
          <p class="mt-4 text-base leading-relaxed text-slate-300">{{ p.summary }}</p>

          @if (p.cover_media_id) {
            <img [src]="p.cover_media_id | mediaUrl" [alt]="p.title"
                 class="mt-6 w-full rounded-xl border border-slate-800 object-cover" />
          }

          <div class="mt-6 flex flex-wrap gap-2">
            @for (tech of p.tech_stack; track tech) {
              <span class="rounded-lg bg-slate-800 px-3 py-1 font-mono text-xs text-sky-300">{{ tech }}</span>
            }
          </div>

          <div class="mt-6 flex flex-wrap gap-3">
            @if (p.pdf_media_id) {
              <a [href]="p.pdf_media_id | mediaUrl" target="_blank" rel="noopener" class="btn-primary">
                Buka / Unduh Dokumen PDF
              </a>
            }
            @if (p.repo_url) {
              <a [href]="p.repo_url" target="_blank" rel="noopener" class="btn-secondary">
                Repository
              </a>
            }
          </div>

          @if (p.sections && p.sections.length > 0) {
            <div class="mt-10 space-y-6 border-t border-slate-800 pt-8">
              @for (sec of p.sections; track sec.id) {
                <div>
                  <h2 class="text-xl font-bold text-white">{{ sec.heading }}</h2>
                  <p class="mt-2 whitespace-pre-line leading-relaxed text-slate-300">{{ sec.body }}</p>
                </div>
              }
            </div>
          }
        </div>
      } @else {
        <p class="mt-6 text-slate-400">Memuat detail portofolio...</p>
      }
    </section>
  `
})
export class PortfolioDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(ApiService);
  readonly item = signal<Portfolio | null>(null);

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.api.getPortfolioById(id).subscribe({ next: (res) => this.item.set(res.data) });
    }
  }
}