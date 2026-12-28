import { Component, OnInit, inject, signal } from '@angular/core';
import { ApiService } from '../../core/services/api.service';
import { Profile } from '../../core/models/api.models';
import { MediaUrlPipe } from '../../shared/pipes/media-url.pipe';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [MediaUrlPipe],
  templateUrl: './profile.component.html',
})
export class ProfileComponent implements OnInit {
  private readonly api = inject(ApiService);
  readonly profile = signal<Profile | null>(null);

  ngOnInit(): void {
    this.api.getProfile().subscribe({
      next: (res) => this.profile.set(res.data),
    });
  }
}