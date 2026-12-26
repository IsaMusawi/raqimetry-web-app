import { Pipe, PipeTransform } from '@angular/core';
import { environment } from '../../../environments/environment';

@Pipe({ name: 'mediaUrl', standalone: true })
export class MediaUrlPipe implements PipeTransform {
  transform(mediaId?: string | null): string {
    return mediaId ? `${environment.apiUrl}/media/${mediaId}` : '';
  }
}