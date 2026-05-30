"use client";

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";

type Blog = {
  id: number;
  title: string;
  description: string | null;
};

type EditorMode = "preview" | "edit";
type Toast = { message: string; tone: "success" | "error" };

const EMPTY_FORM = { title: "", description: "" };

function Icon({
  name,
  size = 18,
  className = "",
}: {
  name:
    | "arrow"
    | "book"
    | "check"
    | "edit"
    | "file"
    | "plus"
    | "refresh"
    | "search"
    | "spark"
    | "trash"
    | "x";
  size?: number;
  className?: string;
}) {
  const paths = {
    arrow: <path d="m9 18 6-6-6-6m6 6H3" />,
    book: (
      <>
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    edit: (
      <>
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" />
      </>
    ),
    file: (
      <>
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
        <path d="M14 2v6h6M8 13h8M8 17h5" />
      </>
    ),
    plus: <path d="M12 5v14m-7-7h14" />,
    refresh: (
      <>
        <path d="M20 11a8.1 8.1 0 0 0-15.5-2M4 4v5h5" />
        <path d="M4 13a8.1 8.1 0 0 0 15.5 2m.5 5v-5h-5" />
      </>
    ),
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </>
    ),
    spark: <path d="m12 3-1.8 5.2L5 10l5.2 1.8L12 17l1.8-5.2L19 10l-5.2-1.8ZM5 18l-.7 2.3L2 21l2.3.7L5 24l.7-2.3L8 21l-2.3-.7Z" />,
    trash: (
      <>
        <path d="M3 6h18M8 6V4h8v2m3 0-1 15H6L5 6m4 4v7m6-7v7" />
      </>
    ),
    x: <path d="M18 6 6 18M6 6l12 12" />,
  };

  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      height={size}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
      width={size}
    >
      {paths[name]}
    </svg>
  );
}

function getErrorMessage(payload: unknown, fallback: string) {
  if (!payload || typeof payload !== "object") return fallback;

  const response = payload as Record<string, unknown>;
  const message = response.error ?? response.erros ?? response.data;
  return typeof message === "string" ? message : fallback;
}

function didSucceed(payload: unknown) {
  if (!payload || typeof payload !== "object") return true;
  const success = (payload as Record<string, unknown>).success;
  return success !== false && success !== "false";
}

function countWords(value: string | null) {
  return value?.trim() ? value.trim().split(/\s+/).length : 0;
}

function readTime(value: string | null) {
  return Math.max(1, Math.ceil(countWords(value) / 180));
}

function sortBlogs(blogs: Blog[]) {
  return [...blogs].sort((a, b) => b.id - a.id);
}

export default function BlogDashboard() {
  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [activeBlog, setActiveBlog] = useState<Blog | null>(null);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<EditorMode>("preview");
  const [isCreating, setIsCreating] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Blog | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState<Toast | null>(null);
  const requestNumber = useRef(0);

  const showToast = useCallback((message: string, tone: Toast["tone"]) => {
    setToast({ message, tone });
  }, []);

  const openBlog = useCallback(
    async (id: number, nextMode: EditorMode = "preview") => {
      const currentRequest = ++requestNumber.current;
      setActiveId(id);
      setIsCreating(false);
      setMode(nextMode);
      setIsDetailLoading(true);
      setError("");

      try {
        const response = await fetch(`/api/blog/${id}`, { cache: "no-store" });
        const payload = await response.json();

        if (!response.ok || !didSucceed(payload)) {
          throw new Error(getErrorMessage(payload, "Could not load that post."));
        }

        if (currentRequest !== requestNumber.current) return;

        const blog = payload.data as Blog;
        setActiveBlog(blog);
        setForm({
          title: blog.title,
          description: blog.description ?? "",
        });
      } catch (requestError) {
        if (currentRequest !== requestNumber.current) return;
        const message =
          requestError instanceof Error ? requestError.message : "Could not load that post.";
        setError(message);
        showToast(message, "error");
      } finally {
        if (currentRequest === requestNumber.current) setIsDetailLoading(false);
      }
    },
    [showToast],
  );

  const fetchBlogs = useCallback(async () => {
    const response = await fetch("/api/blog", { cache: "no-store" });
    const payload = await response.json();

    if (!response.ok || !didSucceed(payload)) {
      throw new Error(getErrorMessage(payload, "Could not load your posts."));
    }

    const nextBlogs = sortBlogs(payload.data as Blog[]);
    setBlogs(nextBlogs);
    return nextBlogs;
  }, []);

  useEffect(() => {
    async function loadInitialBlogs() {
      try {
        const nextBlogs = await fetchBlogs();
        if (nextBlogs.length > 0) {
          await openBlog(nextBlogs[0].id);
        }
      } catch (requestError) {
        const message =
          requestError instanceof Error ? requestError.message : "Could not load your posts.";
        setError(message);
      } finally {
        setIsLoading(false);
      }
    }

    void loadInitialBlogs();
  }, [fetchBlogs, openBlog]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const filteredBlogs = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return blogs;

    return blogs.filter((blog) =>
      `${blog.title} ${blog.description ?? ""}`.toLowerCase().includes(normalizedQuery),
    );
  }, [blogs, query]);

  const totalWords = useMemo(
    () => blogs.reduce((total, blog) => total + countWords(blog.description), 0),
    [blogs],
  );

  async function handleRefresh() {
    setIsRefreshing(true);
    setError("");

    try {
      const nextBlogs = await fetchBlogs();
      if (activeId && nextBlogs.some((blog) => blog.id === activeId)) {
        await openBlog(activeId, mode);
      } else if (nextBlogs.length > 0) {
        await openBlog(nextBlogs[0].id);
      } else {
        startCreating();
      }
      showToast("Library synced.", "success");
    } catch (requestError) {
      const message =
        requestError instanceof Error ? requestError.message : "Could not refresh your posts.";
      setError(message);
      showToast(message, "error");
    } finally {
      setIsRefreshing(false);
    }
  }

  function startCreating() {
    requestNumber.current += 1;
    setActiveId(null);
    setActiveBlog(null);
    setForm(EMPTY_FORM);
    setIsCreating(true);
    setMode("edit");
    setError("");
    setIsDetailLoading(false);
  }

  function cancelEditing() {
    if (isCreating) {
      if (blogs.length > 0) {
        void openBlog(blogs[0].id);
      } else {
        setIsCreating(false);
        setMode("preview");
      }
      return;
    }

    if (activeBlog) {
      setForm({
        title: activeBlog.title,
        description: activeBlog.description ?? "",
      });
    }
    setMode("preview");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = form.title.trim();
    const description = form.description.trim();

    if (!title || !description) {
      showToast("Add a title and a story before saving.", "error");
      return;
    }

    setIsSaving(true);
    setError("");

    try {
      const endpoint = isCreating ? "/api/blog" : `/api/blog/${activeId}`;
      const response = await fetch(endpoint, {
        body: JSON.stringify({ title, description }),
        headers: { "Content-Type": "application/json" },
        method: isCreating ? "POST" : "PATCH",
      });
      const payload = await response.json();

      if (!response.ok || !didSucceed(payload)) {
        throw new Error(getErrorMessage(payload, "Could not save this post."));
      }

      const savedBlog = payload.data as Blog;
      setBlogs((currentBlogs) => {
        const withoutSavedBlog = currentBlogs.filter((blog) => blog.id !== savedBlog.id);
        return sortBlogs([savedBlog, ...withoutSavedBlog]);
      });
      setActiveBlog(savedBlog);
      setActiveId(savedBlog.id);
      setForm({
        title: savedBlog.title,
        description: savedBlog.description ?? "",
      });
      setIsCreating(false);
      setMode("preview");
      showToast(isCreating ? "Post published." : "Changes saved.", "success");
    } catch (requestError) {
      const message =
        requestError instanceof Error ? requestError.message : "Could not save this post.";
      setError(message);
      showToast(message, "error");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setIsDeleting(true);

    try {
      const response = await fetch(`/api/blog/${deleteTarget.id}`, { method: "DELETE" });
      const payload = await response.json();

      if (!response.ok || !didSucceed(payload)) {
        throw new Error(getErrorMessage(payload, "Could not delete this post."));
      }

      const remainingBlogs = blogs.filter((blog) => blog.id !== deleteTarget.id);
      setBlogs(remainingBlogs);
      setDeleteTarget(null);
      showToast("Post removed from the library.", "success");

      if (activeId === deleteTarget.id) {
        if (remainingBlogs.length > 0) {
          await openBlog(remainingBlogs[0].id);
        } else {
          startCreating();
        }
      }
    } catch (requestError) {
      const message =
        requestError instanceof Error ? requestError.message : "Could not delete this post.";
      setDeleteTarget(null);
      showToast(message, "error");
    } finally {
      setIsDeleting(false);
    }
  }

  const selectedWords = countWords(activeBlog?.description ?? null);
  const isEditorVisible = mode === "edit" || isCreating;

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#090806] text-stone-100">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_82%_8%,rgba(249,115,22,0.14),transparent_26%),radial-gradient(circle_at_12%_52%,rgba(154,52,18,0.12),transparent_24%)]" />
      <div className="pointer-events-none absolute -right-28 top-24 h-72 w-72 rounded-full border border-orange-500/10" />
      <div className="pointer-events-none absolute -right-12 top-40 h-72 w-72 rounded-full border border-orange-500/5" />

      <header className="relative z-10 border-b border-white/8 bg-[#090806]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 md:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500 text-sm font-black tracking-tighter text-[#190b04] shadow-[0_0_30px_rgba(249,115,22,0.28)]">
              EM
            </div>
            <div>
              <p className="font-mono text-[10px] tracking-[0.28em] text-orange-400">CONTENT STUDIO</p>
              <p className="text-base font-bold tracking-tight text-stone-100">Emberline</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-full border border-white/8 bg-white/[0.03] px-3 py-2 sm:flex">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-orange-400" />
              <span className="font-mono text-[10px] tracking-[0.18em] text-stone-400">API CONNECTED</span>
            </div>
            <button
              className="inline-flex items-center gap-2 rounded-full bg-orange-500 px-4 py-2.5 text-xs font-bold uppercase tracking-[0.15em] text-[#1b0d05] transition hover:bg-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-400/70"
              onClick={startCreating}
              type="button"
            >
              <Icon name="plus" size={15} />
              <span className="hidden sm:inline">New story</span>
              <span className="sm:hidden">New</span>
            </button>
          </div>
        </div>
      </header>

      <section className="relative z-10 mx-auto max-w-7xl px-5 pb-8 pt-14 md:px-8 md:pb-12 md:pt-20">
        <div className="grid gap-10 lg:grid-cols-[1fr_360px] lg:items-end">
          <div>
            <div className="mb-4 flex items-center gap-2 text-orange-400">
              <Icon name="spark" size={16} />
              <span className="font-mono text-[10px] tracking-[0.28em]">YOUR WRITING ROOM</span>
            </div>
            <h1 className="max-w-3xl text-5xl font-black leading-[0.98] tracking-[-0.07em] text-stone-100 md:text-7xl">
              Stories worth
              <span className="block bg-gradient-to-r from-orange-400 via-orange-500 to-amber-600 bg-clip-text text-transparent">
                keeping close.
              </span>
            </h1>
            <p className="mt-6 max-w-xl text-sm leading-7 text-stone-400 md:text-base">
              A focused place to draft, refine, and manage the ideas that deserve a little more
              room to breathe.
            </p>
          </div>

          <div className="grid grid-cols-3 border-y border-white/10 py-4">
            <div className="border-r border-white/10 px-3 md:px-5">
              <p className="font-mono text-[9px] tracking-[0.18em] text-stone-500">POSTS</p>
              <p className="mt-2 text-2xl font-bold tracking-tight text-stone-100">{blogs.length}</p>
            </div>
            <div className="border-r border-white/10 px-3 md:px-5">
              <p className="font-mono text-[9px] tracking-[0.18em] text-stone-500">WORDS</p>
              <p className="mt-2 text-2xl font-bold tracking-tight text-stone-100">{totalWords}</p>
            </div>
            <div className="px-3 md:px-5">
              <p className="font-mono text-[9px] tracking-[0.18em] text-stone-500">STATUS</p>
              <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.14em] text-orange-400">
                Live
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="relative z-10 mx-auto max-w-7xl px-5 pb-16 md:px-8">
        <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#100e0b]/90 shadow-2xl shadow-black/30">
          <div className="grid min-h-[680px] lg:grid-cols-[360px_1fr]">
            <aside className="border-b border-white/8 bg-[#0d0b09] lg:border-b-0 lg:border-r">
              <div className="border-b border-white/8 p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-mono text-[10px] tracking-[0.22em] text-orange-400">
                      LIBRARY
                    </p>
                    <h2 className="mt-1 text-xl font-bold tracking-tight">All stories</h2>
                  </div>
                  <button
                    aria-label="Refresh posts"
                    className="rounded-xl border border-white/8 bg-white/[0.03] p-2.5 text-stone-400 transition hover:border-orange-500/40 hover:text-orange-400 disabled:cursor-wait disabled:opacity-50"
                    disabled={isRefreshing}
                    onClick={() => void handleRefresh()}
                    type="button"
                  >
                    <Icon className={isRefreshing ? "animate-spin" : ""} name="refresh" size={16} />
                  </button>
                </div>

                <label className="mt-5 flex items-center gap-2 rounded-xl border border-white/8 bg-black/20 px-3 py-2.5 focus-within:border-orange-500/60">
                  <Icon className="text-stone-600" name="search" size={16} />
                  <span className="sr-only">Search stories</span>
                  <input
                    className="w-full bg-transparent text-sm text-stone-200 outline-none placeholder:text-stone-600"
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search your library..."
                    type="search"
                    value={query}
                  />
                </label>
              </div>

              <div className="max-h-[552px] space-y-2 overflow-y-auto p-3 lg:max-h-[610px]">
                {isLoading
                  ? Array.from({ length: 4 }).map((_, index) => (
                      <div
                        className="animate-pulse rounded-2xl border border-white/5 bg-white/[0.025] p-4"
                        key={index}
                      >
                        <div className="h-3 w-16 rounded bg-white/8" />
                        <div className="mt-4 h-4 w-4/5 rounded bg-white/8" />
                        <div className="mt-3 h-3 w-full rounded bg-white/5" />
                        <div className="mt-2 h-3 w-2/3 rounded bg-white/5" />
                      </div>
                    ))
                  : null}

                {!isLoading && filteredBlogs.length === 0 ? (
                  <div className="px-4 py-14 text-center">
                    <Icon className="mx-auto text-stone-700" name="book" size={26} />
                    <p className="mt-4 text-sm font-semibold text-stone-300">
                      {blogs.length === 0 ? "Your library is empty." : "No matching stories."}
                    </p>
                    <p className="mt-2 text-xs leading-5 text-stone-600">
                      {blogs.length === 0
                        ? "Start with one idea. The rest can follow."
                        : "Try a different search phrase."}
                    </p>
                  </div>
                ) : null}

                {!isLoading &&
                  filteredBlogs.map((blog) => {
                    const isActive = blog.id === activeId && !isCreating;
                    return (
                      <button
                        className={`group w-full rounded-2xl border p-4 text-left transition ${
                          isActive
                            ? "border-orange-500/50 bg-orange-500/[0.09]"
                            : "border-transparent bg-white/[0.018] hover:border-white/10 hover:bg-white/[0.04]"
                        }`}
                        key={blog.id}
                        onClick={() => void openBlog(blog.id)}
                        type="button"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span
                            className={`font-mono text-[9px] tracking-[0.18em] ${
                              isActive ? "text-orange-400" : "text-stone-600"
                            }`}
                          >
                            ENTRY {String(blog.id).padStart(3, "0")}
                          </span>
                          <Icon
                            className={`transition ${
                              isActive
                                ? "translate-x-0 text-orange-400"
                                : "-translate-x-1 text-stone-700 opacity-0 group-hover:translate-x-0 group-hover:opacity-100"
                            }`}
                            name="arrow"
                            size={14}
                          />
                        </div>
                        <h3 className="mt-3 line-clamp-1 text-sm font-bold tracking-tight text-stone-200">
                          {blog.title}
                        </h3>
                        <p className="mt-2 line-clamp-2 text-xs leading-5 text-stone-600">
                          {blog.description || "No description yet."}
                        </p>
                      </button>
                    );
                  })}
              </div>
            </aside>

            <div className="relative min-w-0">
              {error && !activeBlog && !isCreating ? (
                <div className="flex min-h-[680px] items-center justify-center p-8 text-center">
                  <div>
                    <Icon className="mx-auto text-orange-500" name="file" size={32} />
                    <p className="mt-5 text-lg font-bold text-stone-200">The library stayed closed.</p>
                    <p className="mt-2 max-w-sm text-sm leading-6 text-stone-500">{error}</p>
                    <button
                      className="mt-6 rounded-full bg-orange-500 px-5 py-2.5 text-xs font-bold uppercase tracking-[0.16em] text-[#1b0d05]"
                      onClick={() => void handleRefresh()}
                      type="button"
                    >
                      Try again
                    </button>
                  </div>
                </div>
              ) : null}

              {!error && !activeBlog && !isCreating && !isLoading ? (
                <div className="flex min-h-[680px] items-center justify-center p-8 text-center">
                  <div>
                    <Icon className="mx-auto text-orange-500" name="spark" size={34} />
                    <p className="mt-5 text-2xl font-bold tracking-tight text-stone-100">
                      Begin with a blank page.
                    </p>
                    <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-stone-500">
                      Your first story does not need to be perfect. It only needs a place to start.
                    </p>
                    <button
                      className="mt-7 inline-flex items-center gap-2 rounded-full bg-orange-500 px-5 py-3 text-xs font-bold uppercase tracking-[0.16em] text-[#1b0d05]"
                      onClick={startCreating}
                      type="button"
                    >
                      <Icon name="plus" size={15} />
                      Create a story
                    </button>
                  </div>
                </div>
              ) : null}

              {isDetailLoading && !isCreating ? (
                <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#100e0b]/80 backdrop-blur-sm">
                  <div className="h-8 w-8 animate-spin rounded-full border-2 border-orange-500/20 border-t-orange-500" />
                </div>
              ) : null}

              {activeBlog || isCreating ? (
                <>
                  <div className="flex flex-col gap-4 border-b border-white/8 px-5 py-5 sm:flex-row sm:items-center sm:justify-between md:px-8">
                    <div>
                      <p className="font-mono text-[10px] tracking-[0.2em] text-orange-400">
                        {isCreating ? "NEW ENTRY" : `ENTRY ${String(activeId).padStart(3, "0")}`}
                      </p>
                      <p className="mt-1 text-xs text-stone-600">
                        {isCreating ? "Shape the next idea." : "Stored in your Prisma library."}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {!isCreating ? (
                        <div className="mr-1 flex rounded-xl border border-white/8 bg-black/20 p-1">
                          <button
                            className={`rounded-lg px-3 py-2 text-[10px] font-bold uppercase tracking-[0.14em] transition ${
                              mode === "preview"
                                ? "bg-white/8 text-stone-200"
                                : "text-stone-600 hover:text-stone-300"
                            }`}
                            onClick={() => setMode("preview")}
                            type="button"
                          >
                            Preview
                          </button>
                          <button
                            className={`rounded-lg px-3 py-2 text-[10px] font-bold uppercase tracking-[0.14em] transition ${
                              mode === "edit"
                                ? "bg-white/8 text-stone-200"
                                : "text-stone-600 hover:text-stone-300"
                            }`}
                            onClick={() => setMode("edit")}
                            type="button"
                          >
                            Edit
                          </button>
                        </div>
                      ) : null}

                      {!isCreating ? (
                        <button
                          aria-label="Delete post"
                          className="rounded-xl border border-red-500/15 p-2.5 text-red-400/70 transition hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-300"
                          onClick={() => setDeleteTarget(activeBlog)}
                          type="button"
                        >
                          <Icon name="trash" size={16} />
                        </button>
                      ) : null}
                    </div>
                  </div>

                  {isEditorVisible ? (
                    <form className="p-5 md:p-8" onSubmit={handleSubmit}>
                      <div className="mx-auto max-w-3xl">
                        <div className="mb-8 flex items-center gap-3">
                          <span className="h-px w-8 bg-orange-500" />
                          <span className="font-mono text-[10px] tracking-[0.22em] text-orange-400">
                            {isCreating ? "COMPOSE" : "REFINE"}
                          </span>
                        </div>

                        <label className="block">
                          <span className="font-mono text-[10px] tracking-[0.18em] text-stone-500">
                            STORY TITLE
                          </span>
                          <input
                            autoFocus={isCreating}
                            className="mt-3 w-full border-b border-white/10 bg-transparent pb-4 text-3xl font-bold tracking-[-0.05em] text-stone-100 outline-none transition placeholder:text-stone-700 focus:border-orange-500 md:text-5xl"
                            maxLength={120}
                            onChange={(event) =>
                              setForm((currentForm) => ({
                                ...currentForm,
                                title: event.target.value,
                              }))
                            }
                            placeholder="Give the idea a name"
                            value={form.title}
                          />
                        </label>

                        <label className="mt-10 block">
                          <span className="font-mono text-[10px] tracking-[0.18em] text-stone-500">
                            YOUR STORY
                          </span>
                          <textarea
                            className="mt-4 min-h-64 w-full resize-y rounded-2xl border border-white/8 bg-black/20 p-5 text-sm leading-7 text-stone-300 outline-none transition placeholder:text-stone-700 focus:border-orange-500/70 md:text-base"
                            maxLength={5000}
                            onChange={(event) =>
                              setForm((currentForm) => ({
                                ...currentForm,
                                description: event.target.value,
                              }))
                            }
                            placeholder="Start writing. Keep it clear, or let it wander for a while..."
                            value={form.description}
                          />
                        </label>

                        <div className="mt-4 flex items-center justify-between">
                          <p className="font-mono text-[10px] tracking-[0.14em] text-stone-600">
                            {countWords(form.description)} WORDS
                          </p>
                          <p className="font-mono text-[10px] tracking-[0.14em] text-stone-600">
                            {form.description.length} / 5000
                          </p>
                        </div>

                        <div className="mt-8 flex flex-wrap items-center gap-3">
                          <button
                            className="inline-flex items-center gap-2 rounded-full bg-orange-500 px-5 py-3 text-xs font-bold uppercase tracking-[0.14em] text-[#1b0d05] transition hover:bg-orange-400 disabled:cursor-wait disabled:opacity-60"
                            disabled={isSaving}
                            type="submit"
                          >
                            <Icon name="check" size={15} />
                            {isSaving ? "Saving..." : isCreating ? "Publish story" : "Save changes"}
                          </button>
                          <button
                            className="rounded-full border border-white/10 px-5 py-3 text-xs font-bold uppercase tracking-[0.14em] text-stone-400 transition hover:border-white/20 hover:text-stone-200"
                            onClick={cancelEditing}
                            type="button"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    </form>
                  ) : null}

                  {!isEditorVisible && activeBlog ? (
                    <article className="p-5 md:p-8">
                      <div className="mx-auto max-w-3xl">
                        <div className="flex items-center gap-3">
                          <span className="h-px w-8 bg-orange-500" />
                          <span className="font-mono text-[10px] tracking-[0.22em] text-orange-400">
                            PUBLISHED NOTE
                          </span>
                        </div>

                        <h2 className="mt-8 text-4xl font-black leading-[1.02] tracking-[-0.06em] text-stone-100 md:text-6xl">
                          {activeBlog.title}
                        </h2>

                        <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 border-y border-white/8 py-4 font-mono text-[10px] tracking-[0.15em] text-stone-600">
                          <span>ENTRY {String(activeBlog.id).padStart(3, "0")}</span>
                          <span>{selectedWords} WORDS</span>
                          <span>{readTime(activeBlog.description)} MIN READ</span>
                        </div>

                        <p className="mt-9 whitespace-pre-wrap text-base leading-8 text-stone-300 md:text-lg md:leading-9">
                          {activeBlog.description || "This post is waiting for its story."}
                        </p>

                        <div className="mt-12 flex items-center justify-between border-t border-white/8 pt-6">
                          <p className="max-w-sm text-xs leading-5 text-stone-600">
                            Keep shaping this note whenever the next line arrives.
                          </p>
                          <button
                            className="ml-5 inline-flex shrink-0 items-center gap-2 rounded-full border border-orange-500/30 px-4 py-2.5 text-xs font-bold uppercase tracking-[0.14em] text-orange-400 transition hover:bg-orange-500/10"
                            onClick={() => setMode("edit")}
                            type="button"
                          >
                            <Icon name="edit" size={14} />
                            Edit
                          </button>
                        </div>
                      </div>
                    </article>
                  ) : null}
                </>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      {deleteTarget ? (
        <div
          aria-labelledby="delete-title"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-5 backdrop-blur-sm"
          role="dialog"
        >
          <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#16120e] p-6 shadow-2xl shadow-black/50">
            <div className="flex items-start justify-between gap-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-red-500/10 text-red-400">
                <Icon name="trash" size={19} />
              </div>
              <button
                aria-label="Close confirmation"
                className="rounded-lg p-1.5 text-stone-600 transition hover:bg-white/5 hover:text-stone-300"
                disabled={isDeleting}
                onClick={() => setDeleteTarget(null)}
                type="button"
              >
                <Icon name="x" size={18} />
              </button>
            </div>
            <h2 className="mt-6 text-xl font-bold tracking-tight text-stone-100" id="delete-title">
              Remove this story?
            </h2>
            <p className="mt-3 text-sm leading-6 text-stone-500">
              &ldquo;{deleteTarget.title}&rdquo; will be permanently deleted from your library.
            </p>
            <div className="mt-7 flex items-center gap-3">
              <button
                className="rounded-full bg-red-500 px-5 py-2.5 text-xs font-bold uppercase tracking-[0.14em] text-white transition hover:bg-red-400 disabled:cursor-wait disabled:opacity-60"
                disabled={isDeleting}
                onClick={() => void handleDelete()}
                type="button"
              >
                {isDeleting ? "Removing..." : "Delete story"}
              </button>
              <button
                className="rounded-full border border-white/10 px-5 py-2.5 text-xs font-bold uppercase tracking-[0.14em] text-stone-400 transition hover:border-white/20 hover:text-stone-200"
                disabled={isDeleting}
                onClick={() => setDeleteTarget(null)}
                type="button"
              >
                Keep it
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {toast ? (
        <div
          className={`fixed bottom-5 right-5 z-[60] flex max-w-sm items-center gap-3 rounded-2xl border px-4 py-3 text-sm shadow-xl backdrop-blur-xl ${
            toast.tone === "success"
              ? "border-orange-500/30 bg-[#1a120c]/95 text-orange-100"
              : "border-red-500/30 bg-[#1a0d0d]/95 text-red-100"
          }`}
          role="status"
        >
          <span
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
              toast.tone === "success"
                ? "bg-orange-500/15 text-orange-400"
                : "bg-red-500/15 text-red-400"
            }`}
          >
            <Icon name={toast.tone === "success" ? "check" : "x"} size={13} />
          </span>
          {toast.message}
        </div>
      ) : null}
    </main>
  );
}
