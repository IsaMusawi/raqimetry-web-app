import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/services/api.service';
import { Category, Post, Tag } from '../../core/models/api.models';
import { MediaUrlPipe } from '../../shared/pipes/media-url.pipe';
import { estimateReadingMinutes } from '../../shared/utils/markdown.util';

@Component({
  selector: 'app-blog-list',
  standalone: true,
  imports: [RouterLink, DatePipe, MediaUrlPipe],
  templateUrl: './blog-list.component.html'
})
export class BlogListComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly posts = signal<Post[]>([]);
  readonly categories = signal<Category[]>([]);
  readonly tags = signal<Tag[]>([]);
  readonly loading = signal(true);

  readonly selectedCategory = signal<string>('');
  readonly selectedTag = signal<string>('');

  ngOnInit(): void {
    this.api.getCategories().subscribe({
      next: (res) => this.categories.set(res.data ?? [])
    });
    this.api.getTags().subscribe({
      next: (res) => this.tags.set(res.data ?? [])
    });

    this.route.queryParamMap.subscribe((params) => {
      const cat = params.get('category') ?? '';
      const tag = params.get('tag') ?? '';
      this.selectedCategory.set(cat);
      this.selectedTag.set(tag);
      this.fetchPosts(cat, tag);
    });
  }

  private fetchPosts(category: string, tag: string): void {
    this.loading.set(true);
    this.api
      .getPublicPosts({
        category: category || undefined,
        tag: tag || undefined
      })
      .subscribe({
        next: (res) => {
          this.posts.set(res.data ?? []);
          this.loading.set(false);
        },
        error: () => this.loading.set(false)
      });
  }

  filterByCategory(slug: string): void {
    const next = this.selectedCategory() === slug ? '' : slug;
    this.router.navigate(['/blog'], {
      queryParams: {
        category: next || null,
        tag: this.selectedTag() || null
      }
    });
  }

  filterByTag(slug: string): void {
    const next = this.selectedTag() === slug ? '' : slug;
    this.router.navigate(['/blog'], {
      queryParams: {
        category: this.selectedCategory() || null,
        tag: next || null
      }
    });
  }

  clearFilters(): void {
    this.router.navigate(['/blog']);
  }

  readingTime(content: string): number {
    return estimateReadingMinutes(content);
  }
}