import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/services/api.service';
import { Portfolio } from '../../core/models/api.models';
import { MediaUrlPipe } from '../../shared/pipes/media-url.pipe';

@Component({
  selector: 'app-portfolio-list',
  standalone: true,
  imports: [RouterLink, MediaUrlPipe],
  templateUrl: './portfolio-list.component.html',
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