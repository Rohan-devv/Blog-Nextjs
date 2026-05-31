# Next.js Rendering Strategies Blog

A focused CRUD blog application built to explore the Next.js App Router beyond the starter-template level. The project is intentionally small in product scope so the framework behavior stays visible: request-time rendering, static generation, incremental static regeneration, Server and Client Component boundaries, file-based routing, dynamic segments, and Route Handlers can all be traced through a compact codebase.

The goal was not only to build a working blog. It was to understand where code executes, when a page is generated, how cached content becomes fresh again, and how interactive client state fits into a server-first application.

## Core Learning Outcomes

- Applied **SSR**, **SSG**, and **ISR** to different routes based on freshness requirements.
- Used **React Server Components** for database-backed reads close to the data source.
- Introduced a narrow **Client Component** boundary only where state, effects, and event handlers are required.
- Built **file-based routing** and **dynamic routing** with the App Router.
- Implemented a complete **CRUD flow** through Next.js Route Handlers and Prisma.
- Connected **time-based revalidation** with **on-demand path invalidation** after mutations.

## Rendering Strategy Map

| Route | Strategy | Implementation | Why it matters |
| --- | --- | --- | --- |
| `/` | SSR / dynamic rendering | `app/page.tsx` exports `dynamic = "force-dynamic"` and queries Prisma during each request. | The dashboard always begins with a fresh server-rendered blog list. |
| `/about` | SSG / static prerendering | `app/about/page.tsx` has no request-time data dependency. | Static content can be generated ahead of time and served efficiently. |
| `/blog/[id]` | ISR | `app/blog/[id]/page.tsx` uses `generateStaticParams()` and `revalidate = 60`. | Known blog pages are generated ahead of time and refreshed incrementally without a full rebuild. |

### SSR: Fresh Data Per Request

The home route opts into request-time rendering:

```ts
export const dynamic = "force-dynamic";
```

Its Server Component queries the database and passes the initial result into the interactive dashboard. This makes the server-rendered HTML current at request time while preserving a responsive client-side CRUD experience after hydration.

### SSG: Static Content Where Runtime Work Is Unnecessary

The `/about` route is a simple Server Component without runtime data access. It demonstrates the natural static path in the App Router: content that does not need request-time work can be prerendered.

### ISR: Static Performance With Controlled Freshness

The dynamic blog detail route combines pre-generation and revalidation:

```ts
export const revalidate = 60;

export async function generateStaticParams() {
  const blogs = await prisma.blog.findMany({ select: { id: true } });
  return blogs.map((blog) => ({ id: String(blog.id) }));
}
```

At build time, `generateStaticParams()` supplies known blog IDs for static generation. After deployment, a cached detail page can be regenerated after its 60-second revalidation window. The mutation handlers also call `revalidatePath()` after updates and deletes so a changed detail path is invalidated on demand.

This project uses the App Router caching model available without the Next.js `cacheComponents` flag.

## Server and Client Component Boundaries

The component split is deliberate:

| Component | Type | Responsibility |
| --- | --- | --- |
| `app/page.tsx` | Server Component | Reads the initial blog list directly from Prisma and sends serializable data to the client boundary. |
| `app/blog/[id]/page.tsx` | Server Component | Reads and renders one blog post, returning `notFound()` when the record does not exist. |
| `components/header.tsx` | Server Component | Provides shared navigation without shipping unnecessary interactive JavaScript. |
| `components/blog/blog-dashboard.tsx` | Client Component | Owns local state, `useEffect`, form submission, delete actions, refreshes, and toast feedback. |
| `components/blog/blog-form.tsx` | Client module graph | Renders the controlled create/edit form. |
| `components/blog/blog-list.tsx` | Client module graph | Renders list actions and links to dynamic detail pages. |

`"use client"` appears at the dashboard boundary. Because its imported children become part of the client module graph, the form and list do not need to declare the directive independently.

## Routing Model

The application uses App Router file conventions:

| File | Public route | Purpose |
| --- | --- | --- |
| `app/page.tsx` | `/` | Blog dashboard |
| `app/about/page.tsx` | `/about` | Static informational page |
| `app/blog/[id]/page.tsx` | `/blog/:id` | Dynamic blog detail page |
| `app/api/blog/route.ts` | `/api/blog` | Collection-level API operations |
| `app/api/blog/[id]/route.ts` | `/api/blog/:id` | Item-level API operations |

The `[id]` folder is a dynamic segment. In Next.js 16, `params` is asynchronous, so both the page and item-level Route Handler await it before querying Prisma.

## CRUD Flow

The dashboard is server-initialized and client-interactive:

1. The `/` Server Component queries Prisma and passes `initialBlogs` into `BlogDashboard`.
2. `BlogDashboard` hydrates in the browser and manages form state and user interactions.
3. Client mutations call REST-style Route Handlers.
4. Prisma persists changes to PostgreSQL through the Neon adapter.
5. The dashboard fetches the latest collection after a mutation.
6. Update and delete handlers invalidate the affected ISR detail route with `revalidatePath()`.

| Operation | Method | Endpoint | Persistence action |
| --- | --- | --- | --- |
| List blogs | `GET` | `/api/blog` | `prisma.blog.findMany()` |
| Read one blog | `GET` | `/api/blog/:id` | `prisma.blog.findUnique()` |
| Create blog | `POST` | `/api/blog` | `prisma.blog.create()` |
| Update blog | `PATCH` | `/api/blog/:id` | `prisma.blog.update()` |
| Delete blog | `DELETE` | `/api/blog/:id` | `prisma.blog.delete()` |

## Project Structure

```text
app/
  api/blog/
    [id]/route.ts       # Read, update, and delete handlers
    route.ts            # List and create handlers
  blog/[id]/page.tsx    # Dynamic ISR detail route
  about/page.tsx        # Static route
  layout.tsx            # Shared root layout
  page.tsx              # Dynamic server-rendered dashboard
components/
  blog/
    blog-dashboard.tsx  # Client boundary and CRUD orchestration
    blog-form.tsx       # Controlled form
    blog-list.tsx       # Blog list and actions
    types.ts            # Shared Blog type
  header.tsx            # Shared navigation
lib/
  db.ts                 # Prisma client configured with Neon
prisma/
  schema.prisma         # PostgreSQL Blog model
```

## Tech Stack

- Next.js `16.2.6` with the App Router
- React `19.2.4`
- TypeScript
- Prisma `7.8.0`
- Neon PostgreSQL through `@prisma/adapter-neon`
- Tailwind CSS `4`
- `react-hot-toast` for mutation feedback

## Local Setup

Create a `.env` file with a PostgreSQL connection string:

```env
DATABASE_URL="postgresql://..."
```

Install dependencies, generate the Prisma client, apply the migration, and start the development server:

```bash
pnpm install
pnpm exec prisma generate
pnpm exec prisma migrate dev
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

## Production Verification

Use a production build to observe the rendering decisions:

```bash
pnpm build
pnpm start
```

The build output makes the contrast visible: the dashboard is dynamic, the about page is static, and known `/blog/[id]` paths are prerendered with ISR enabled.
