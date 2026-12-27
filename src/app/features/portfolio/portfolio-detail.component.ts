import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from '../../core/services/api.service';
import { Portfolio } from '../../core/models/api.models';
import { MediaUrlPipe } from '../../shared/pipes/media-url.pipe';

@Component({
  selector: 'app-portfolio-detail',
  standalone: true,
  imports: [RouterLink, MediaUrlPipe],
  templateUrl: './portfolio-detail.component.html',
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