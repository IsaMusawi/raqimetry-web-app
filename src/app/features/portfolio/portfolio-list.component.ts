import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/services/api.service';
import { Portfolio } from '../../core/models/api.models';
import { MediaUrlPipe } from '../../shared/pipes/media-url.pipe';

@Component({
  selector: 'app-portfolio-list',
  standalone: true,
  imports: [RouterLink, MediaUrlPipe],
  template: `
    <section class="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div class="mb-10">
        <h1 class="text-3xl font-extrabold tracking-tight text-white">Portofolio</h1>
        <p class="mt-2 text-slate-400">Kumpulan proyek enterprise, backend microservices, dan eksperimen teknis.</p>
      </div>

      @if (loading()) {
        <p class="text-sm text-slate-400">Memuat portofolio...</p>
      } @else if (items().length === 0) {
        <div class="card-surface p-8 text-center text-slate-400">Belum ada portofolio yang dipublikasikan.</div>
      } @else {
        <div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          @for (item of items(); track item.id) {
            <article class="card-surface flex flex-col justify-between p-6 transition hover:border-sky-500/50">
              <div>
                @if (item.cover_media_id) {
                  <img [src]="item.cover_media_id | mediaUrl" [alt]="item.title"
                       class="mb-4 h-44 w-full rounded-xl object-cover border border-slate-800" />
                }
                <div class="flex items-center justify-between gap-2">
                  <span class="rounded-md bg-sky-500/10 px-2 py-0.5 font-mono text-xs text-sky-400">{{ item.project_type }}</span>
                  @if (item.role) {
                    <span class="text-xs text-slate-500">{{ item.role }}</span>
                  }
                </div>
                <h2 class="mt-3 text-xl font-bold text-white">{{ item.title }}</h2>
                <p class="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-400">{{ item.summary }}</p>

                <div class="mt-4 flex flex-wrap gap-1.5">
                  @for (tech of item.tech_stack; track tech) {
                    <span class="rounded-md bg-slate-800 px-2 py-0.5 font-mono text-xs text-slate-300">{{ tech }}</span>
                  }
                </div>
              </div>

              <div class="mt-6 flex flex-wrap gap-2">
                <a [routerLink]="['/portfolio', item.id]" class="btn-primary flex-1 text-center">Detail</a>
                @if (item.pdf_media_id) {
                  <a [href]="item.pdf_media_id | mediaUrl" target="_blank" rel="noopener" class="btn-secondary">PDF</a>
                }
              </div>
            </article>
          }
        </div>
      }
    </section>
  `
})
export class PortfolioListComponent implements OnInit {
  private readonly api = inject(ApiService);
  readonly items = signal<Portfolio[]>([]);
  readonly loading = signal(true);

  ngOnInit(): void {
    this.api.getPublicPortfolios().subscribe({
      next: (res) => {
        this.items.set(res.data ?? []);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }
}