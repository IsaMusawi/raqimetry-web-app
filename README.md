# raqimetry-web (`web/app`)

Frontend web application for **raqimetry** — an engineering blog, technical portfolio, and CV/profile platform built with **Angular 18 (Standalone Components)** and **Tailwind CSS**, served via **Nginx Alpine** inside Docker[cite: 2, 5].

It follows a **Single Entry Point / BFF** architecture: the browser communicates exclusively with `api/app` (`http://localhost:8080/raqimetry-app/v1`) and never accesses internal microservices (`api/auth`, `api/image`, or `versitygw`) directly[cite: 2, 8].

---

## Architecture & Communication Flow

```text
[ Browser / web/app (Angular :4200) ]
                 │
           REST API (:8080)
                 ▼
          ┌──────────────┐
          │   api/app    │  ◀── Single Public Entry Point (/raqimetry-app/v1)
          └──┬────────┬──┘
             │        │
      gRPC (:50051)  gRPC (:50052)
             ▼        ▼
     ┌──────────┐  ┌──────────┐
     │ api/auth │  │api/image │  ◀── Internal Only (not exposed to browser)
     └──────────┘  └──────────┘
```

* **Single Base URL:** Only interacts with `http://localhost:8080/raqimetry-app/v1` (configured in `src/environments/environment*.ts`)[cite: 2, 5].
* **Media Proxy:** All images and portfolio/CV PDFs are rendered and downloaded via `GET /raqimetry-app/v1/media/:id` using the `mediaUrl` pipe[cite: 2].
* **Automatic Token Refresh:** `authInterceptor` attaches `Authorization: Bearer <access_token>` to outgoing requests and automatically retries with `POST /auth/refresh` upon receiving HTTP `401`[cite: 2].

---

## Tech Stack

* **Framework:** Angular 18 (Standalone Components, Lazy-Loaded Routes, Signals)
* **Styling:** Tailwind CSS 3, PostCSS, Autoprefixer, Inter & JetBrains Mono fonts
* **Web Server:** Nginx 1.27 Alpine (multi-stage Docker build with SPA fallback)
* **Runtime & Build:** Node 20 Alpine, TypeScript 5.5, RxJS 7.8[cite: 2]

---

## Directory Structure

```text
web/app/
├── src/
│   ├── environments/
│   │   ├── environment.ts             # Development API URL
│   │   └── environment.prod.ts        # Production API URL
│   ├── app/
│   │   ├── core/                      # Singleton layer
│   │   │   ├── models/api.models.ts   # DTO interfaces (Profile, Post, Portfolio, MediaFile, AuthUser, etc.)
│   │   │   ├── services/
│   │   │   │   ├── api.service.ts     # Centralized HTTP wrapper for api/app (incl. updateProfile)
│   │   │   │   └── auth.service.ts    # Login, refresh, logout, me & signal-based session state
│   │   │   ├── guards/auth.guard.ts   # Route guard protecting /admin/*
│   │   │   └── interceptors/auth.interceptor.ts # Bearer header & 401 auto-refresh
│   │   ├── shared/                    # Reusable UI layer
│   │   │   ├── components/            # navbar.component.ts (Home | Blog | Portfolio | Profile), footer.component.ts
│   │   │   └── pipes/media-url.pipe.ts # Maps media UUID -> /media/:id URL
│   │   ├── features/                  # Lazy-loaded feature modules
│   │   │   ├── home/                  # Engineering blog spotlight, topics, latest posts & featured portfolios
│   │   │   ├── blog/                  # Article list & detail reading view
│   │   │   ├── portfolio/             # Project list & detail view with PDF links
│   │   │   ├── profile/               # Public Profile & CV page (bio, contact, tech stack, architecture, PDFs)
│   │   │   └── admin/                 # Admin login + dashboard (CRUD Posts, Portfolios, Profile & Media)
│   │   ├── app.config.ts              # HttpClient + interceptor + router providers
│   │   ├── app.routes.ts              # Lazy-loaded routes definition
│   │   └── app.component.ts           # Root shell (navbar + router-outlet + footer)
│   ├── index.html
│   ├── main.ts
│   └── styles.css
├── angular.json
├── tailwind.config.js
├── postcss.config.js
├── tsconfig.json
├── tsconfig.app.json
├── package.json
├── nginx.conf                         # SPA fallback (try_files) & static asset caching
├── Dockerfile                         # Multi-stage Node -> Nginx Alpine build
├── .dockerignore
└── docker-compose.yml                 # raqimetry-web container (network: raqimetry-net, port 4200:80)
```
[cite: 1, 2, 4]

---

## Features & Routes

Top navigation bar: **Home | Blog | Portfolio | Profile** (+ **Sign In** / **Admin** & **Logout**).

### Public Routes
| Route | Component | Description |
| :--- | :--- | :--- |
| `/` | `HomeComponent` | Engineering blog spotlight, featured topics, latest posts, and portfolio highlights. |
| `/blog` | `BlogListComponent` | Published technical articles list with cover images and excerpts. |
| `/blog/:slug` | `BlogDetailComponent` | Full article reading view. |
| `/portfolio` | `PortfolioListComponent` | Published projects grid with tech stack badges, detail links, and PDF links. |
| `/portfolio/:id` | `PortfolioDetailComponent` | Project detail view. |
| `/profile` | `ProfileComponent` | Public profile & CV page displaying bio, contact info, LinkedIn link, tech stack badges, architecture summary, and CV/Portfolio PDF downloads. |

### Admin Routes (Protected by `authGuard`)
| Route | Component | Description |
| :--- | :--- | :--- |
| `/admin/login` | `AdminLoginComponent` | Sign in using email/username and password (`POST /auth/login`). |
| `/admin` | `AdminDashboardComponent` | Tabbed management panel for **Blog Posts** (CRUD + cover upload), **Portfolios** (CRUD + cover/PDF upload), and **Profile** (edit bio, contact, tech stack, architecture summary, and upload CV/Portfolio PDF via `PUT /admin/profile`). |
[cite: 1, 2, 4]

---

## Prerequisites & Setup

1. **Docker Network & Backend:** Ensure the external Docker network `raqimetry-net` and `api/app` (`http://localhost:8080/raqimetry-app/v1`) are running[cite: 2].
2. **Environment File:** Reference metadata is stored in the separate private `env` repository (`../../env/web-app.env`). Angular itself reads runtime API URLs directly from `src/environments/environment.ts` and `src/environments/environment.prod.ts`[cite: 5].

---

## How to Run

### 1. Local Development (WSL2 / VS Code)
```bash
npm install
npm start
```
Open `http://localhost:4200` in your browser[cite: 2].

> **Tip for `ETIMEDOUT` in WSL2:** If `npm install` times out due to network instability, retry with:
> ```bash
> npm install --fetch-retries=5 --fetch-retry-mintimeout=20000 --fetch-retry-maxtimeout=120000 --maxsockets=5
> ```

### 2. Build & Run with Docker Compose
```bash
docker compose up -d --build
```
The production build is served by Nginx on `http://localhost:4200` with SPA routing fallback and 30-day caching for static assets[cite: 2].

---

## Verification

* **Public Home:** `http://localhost:4200`
* **Blog:** `http://localhost:4200/blog`
* **Portfolio:** `http://localhost:4200/portfolio`
* **Profile:** `http://localhost:4200/profile`
* **Admin Login:** `http://localhost:4200/admin/login`[cite: 1, 2]

## Related Repositories
* **BFF Gateway (`api/app`):** `raqimetry-api-app`
* **Auth Service (`api/auth`):** `raqimetry-api-auth`
* **Media Service (`api/image`):** `raqimetry-api-image`
