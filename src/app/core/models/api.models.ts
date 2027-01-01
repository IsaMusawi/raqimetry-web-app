export interface ApiResponse<T> {
  data: T;
  message?: string;
  code: number;
}

export interface AuthUser {
  id: string;
  email: string;
  username: string;
  full_name: string;
  role: string;
}

export interface AuthTokenResponse {
  access_token: string;
  refresh_token?: string;
  token_type: string;
  expires_in_seconds: number;
  user: AuthUser;
  payload_key?: string;
}

export interface Profile {
  id: string;
  full_name: string;
  headline: string;
  location: string;
  email: string;
  phone: string;
  linkedin_url: string;
  summary: string;
  tech_stack: string[];
  architecture_summary: string;
  cv_pdf_media_id?: string | null;
  portfolio_pdf_media_id?: string | null;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  post_count?: number;
  created_at: string;
}

export interface Tag {
  id: string;
  name: string;
  slug: string;
  post_count?: number;
  created_at: string;
}

export interface Post {
  id?: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  cover_media_id?: string | null;
  category_id?: string | null;
  category?: Category | null;
  author_id?: string | null;
  status: 'draft' | 'published';
  published_at?: string | null;
  created_at?: string;
  updated_at?: string;
  tags?: Tag[];
  tag_ids?: string[];
}

export interface PortfolioSection {
  id: string;
  portfolio_id: string;
  heading: string;
  body: string;
  sort_order: number;
}

export interface Portfolio {
  id?: string;
  title: string;
  slug: string;
  role: string;
  project_type: string;
  tech_stack: string[];
  repo_url: string;
  summary: string;
  cover_media_id?: string | null;
  pdf_media_id?: string | null;
  sort_order: number;
  is_published: boolean;
  created_at?: string;
  updated_at?: string;
  sections?: PortfolioSection[];
}

export interface MediaFile {
  id: string;
  bucket: string;
  object_key: string;
  original_name: string;
  mime_type: string;
  file_type: string;
  size_bytes: number;
  is_public: boolean;
  created_at: string;
}