import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/services/api.service';
import { Post, Profile } from '../../core/models/api.models';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink, DatePipe],
  templateUrl: './home.component.html',
})
export class HomeComponent implements OnInit {
  private readonly api = inject(ApiService);
  readonly profile = signal<Profile | null>(null);
  readonly posts = signal<Post[]>([]);

  ngOnInit(): void {
    this.api.getProfile().subscribe({ next: (res) => this.profile.set(res.data) });
    this.api.getPublicPosts().subscribe({ next: (res) => this.posts.set(res.data ?? []) });
  }
}