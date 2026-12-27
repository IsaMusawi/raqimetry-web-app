import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { Portfolio, Post } from '../../core/models/api.models';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink, DatePipe],
  templateUrl: './home.component.html',
})
export class HomeComponent implements OnInit {
  private readonly api = inject(ApiService);
  readonly auth = inject(AuthService);

  readonly posts = signal<Post[]>([]);
  readonly portfolios = signal<Portfolio[]>([]);
  readonly loading = signal(true);

  ngOnInit(): void {
    this.api.getPublicPosts().subscribe({
      next: (res) => {
        this.posts.set(res.data ?? []);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });

    this.api.getPublicPortfolios().subscribe({
      next: (res) => this.portfolios.set(res.data ?? []),
    });
  }
}