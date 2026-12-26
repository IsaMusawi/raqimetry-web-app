import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/services/api.service';
import { Post } from '../../core/models/api.models';
import { MediaUrlPipe } from '../../shared/pipes/media-url.pipe';

@Component({
  selector: 'app-blog-list',
  standalone: true,
  imports: [RouterLink, DatePipe, MediaUrlPipe],
  templateUrl: './blog-list.component.html',
})
export class BlogListComponent implements OnInit {
  private readonly api = inject(ApiService);
  readonly posts = signal<Post[]>([]);
  readonly loading = signal(true);

  ngOnInit(): void {
    this.api.getPublicPosts().subscribe({
      next: (res) => {
        this.posts.set(res.data ?? []);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }
}