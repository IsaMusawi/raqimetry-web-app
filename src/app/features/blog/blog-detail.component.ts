import { Component, HostListener, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from '../../core/services/api.service';
import { Post } from '../../core/models/api.models';
import { MediaUrlPipe } from '../../shared/pipes/media-url.pipe';
import { MarkdownViewerComponent } from '../../shared/components/markdown-viewer.component';
import {
  estimateReadingMinutes,
  extractHeadings,
  parseMarkdownBlocks
} from '../../shared/utils/markdown.util';

@Component({
  selector: 'app-blog-detail',
  standalone: true,
  imports: [RouterLink, DatePipe, MediaUrlPipe, MarkdownViewerComponent],
  templateUrl: './blog-detail.component.html',
})
export class BlogDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(ApiService);

  readonly post = signal<Post | null>(null);
  readonly relatedPosts = signal<Post[]>([]);
  readonly loading = signal(true);
  readonly notFound = signal(false);
  readonly copiedLink = signal(false);
  readonly readingProgress = signal(0);

  readonly readingMinutes = computed(() => {
    const p = this.post();
    return p ? estimateReadingMinutes(p.content) : 1;
  });

  readonly toc = computed(() => {
    const p = this.post();
    if (!p) return [];
    const blocks = parseMarkdownBlocks(p.content, (id) => this.api.mediaUrl(id));
    return extractHeadings(blocks);
  });

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const slug = params.get('slug');
      if (!slug) {
        this.loading.set(false);
        this.notFound.set(true);
        return;
      }
      this.loadPost(slug);
    });
  }

  @HostListener('window:scroll')
  onScroll(): void {
    const doc = document.documentElement;
    const total = doc.scrollHeight - doc.clientHeight;
    if (total <= 0) {
      this.readingProgress.set(0);
      return;
    }
    const pct = Math.min(100, Math.max(0, (window.scrollY / total) * 100));
    this.readingProgress.set(pct);
  }

  scrollToSection(event: Event, id: string): void {
    event.preventDefault();
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  private loadPost(slug: string): void {
    this.loading.set(true);
    this.notFound.set(false);
    this.post.set(null);
    this.relatedPosts.set([]);
    this.readingProgress.set(0);
    window.scrollTo({ top: 0, behavior: 'auto' });

    this.api.getPostBySlug(slug).subscribe({
      next: (res) => {
        this.post.set(res.data);
        this.loading.set(false);
        this.loadRelated(res.data);
      },
      error: () => {
        this.loading.set(false);
        this.notFound.set(true);
      }
    });
  }

  private loadRelated(current: Post): void {
    this.api.getPublicPosts().subscribe({
      next: (res) => {
        const currentTags = new Set((current.tags ?? []).map((t) => t.id));
        const ranked = (res.data ?? [])
          .filter((item) => item.slug !== current.slug)
          .map((item) => {
            let score = 0;
            if (current.category_id && item.category_id === current.category_id) {
              score += 2;
            }
            for (const tag of item.tags ?? []) {
              if (currentTags.has(tag.id)) score += 1;
            }
            return { item, score };
          })
          .sort((a, b) => b.score - a.score)
          .slice(0, 2)
          .map((entry) => entry.item);

        this.relatedPosts.set(ranked);
      }
    });
  }

  copyLink(): void {
    navigator.clipboard?.writeText(window.location.href).then(() => {
      this.copiedLink.set(true);
      setTimeout(() => this.copiedLink.set(false), 2000);
    });
  }
}