import { Component, OnInit, inject, signal } from '@angular/core';
import { ApiService } from '../../core/services/api.service';
import { Profile } from '../../core/models/api.models';
import { MediaUrlPipe } from '../../shared/pipes/media-url.pipe';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [MediaUrlPipe],
  template: `
    <section class="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      @if (profile(); as p) {
        <!-- Header Identitas -->
        <div class="card-surface p-8 sm:p-10">
          <div class="flex flex-col justify-between gap-6 sm:flex-row sm:items-start">
            <div>
              <span class="font-mono text-xs uppercase tracking-wider text-sky-400">Profile &amp; CV</span>
              <h1 class="mt-2 text-3xl font-extrabold text-white sm:text-4xl">{{ p.full_name }}</h1>
              <p class="mt-2 text-base font-medium text-sky-400">{{ p.headline }}</p>
              <p class="mt-1 text-sm text-slate-400">{{ p.location }}</p>
            </div>

            <div class="flex flex-wrap gap-2">
              @if (p.cv_pdf_media_id) {
                <a [href]="p.cv_pdf_media_id | mediaUrl" target="_blank" rel="noopener" class="btn-primary">
                  Unduh CV (PDF)
                </a>
              }
              @if (p.portfolio_pdf_media_id) {
                <a [href]="p.portfolio_pdf_media_id | mediaUrl" target="_blank" rel="noopener" class="btn-secondary">
                  Portofolio (PDF)
                </a>
              }
            </div>
          </div>

          <p class="mt-6 whitespace-pre-line text-base leading-relaxed text-slate-300">{{ p.summary }}</p>

          <!-- Kontak -->
          <div class="mt-8 grid gap-3 border-t border-slate-800 pt-6 text-sm sm:grid-cols-3">
            @if (p.email) {
              <div>
                <span class="block font-mono text-xs text-slate-500">Email</span>
                <a [href]="'mailto:' + p.email" class="text-slate-200 hover:text-sky-400">{{ p.email }}</a>
              </div>
            }
            @if (p.phone) {
              <div>
                <span class="block font-mono text-xs text-slate-500">Phone</span>
                <span class="text-slate-200">{{ p.phone }}</span>
              </div>
            }
            @if (p.linkedin_url) {
              <div>
                <span class="block font-mono text-xs text-slate-500">LinkedIn</span>
                <a [href]="p.linkedin_url" target="_blank" rel="noopener" class="text-sky-400 hover:underline">
                  Lihat Profil LinkedIn →
                </a>
              </div>
            }
          </div>
        </div>

        <!-- Tech Stack -->
        @if (p.tech_stack && p.tech_stack.length > 0) {
          <div class="card-surface mt-8 p-8">
            <h2 class="text-xl font-bold text-white">Tech Stack</h2>
            <div class="mt-4 flex flex-wrap gap-2">
              @for (tech of p.tech_stack; track tech) {
                <span class="rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 font-mono text-sm text-sky-300">
                  {{ tech }}
                </span>
              }
            </div>
          </div>
        }

        <!-- Ringkasan Arsitektur -->
        @if (p.architecture_summary) {
          <div class="card-surface mt-8 p-8">
            <h2 class="text-xl font-bold text-white">Arsitektur &amp; Fokus Teknis</h2>
            <p class="mt-4 whitespace-pre-line leading-relaxed text-slate-300">{{ p.architecture_summary }}</p>
          </div>
        }
      } @else {
        <p class="text-sm text-slate-400">Memuat profil...</p>
      }
    </section>
  `
})
export class ProfileComponent implements OnInit {
  private readonly api = inject(ApiService);
  readonly profile = signal<Profile | null>(null);

  ngOnInit(): void {
    this.api.getProfile().subscribe({
      next: (res) => this.profile.set(res.data)
    });
  }
}