"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Search, ChevronLeft, ChevronRight, LogOut } from "lucide-react";
import { useSession, signOut } from "next-auth/react";
import { searchHref, type SearchResults } from "@/lib/search";

export function Topbar() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [q, setQ] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestions, setSuggestions] = useState<{ query: string; results: SearchResults }>();
  const query = q.trim();

  useEffect(() => {
    if (!showSuggestions || query.length < 2) return;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => {
      const params = new URLSearchParams({ q: query, suggest: "1" });
      fetch(`/api/search?${params}`, { signal: controller.signal })
        .then((response) => response.ok ? response.json() as Promise<SearchResults> : null)
        .then((results) => {
          if (results && !controller.signal.aborted) setSuggestions({ query, results });
        })
        .catch(() => {});
    }, 200);
    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [query, showSuggestions]);

  const results = suggestions?.query === query ? suggestions.results : undefined;
  const links = results ? [
    ...results.tracks.map((track) => ({ key: `track-${track.id}`, label: track.title, type: "เพลง", href: searchHref(track.title) })),
    ...results.artists.map(({ name }) => ({ key: `artist-${name}`, label: name, type: "ศิลปิน", href: searchHref("", { artist: name }) })),
    ...results.albums.map(({ title, artist }) => ({ key: JSON.stringify([title, artist]), label: title, type: `อัลบั้ม · ${artist}`, href: searchHref("", { artist, album: title }) })),
    ...results.playlists.map(({ id, name }) => ({ key: `playlist-${id}`, label: name, type: "เพลย์ลิสต์", href: `/playlist/${encodeURIComponent(id)}` }))
  ] : [];

  return (
    <header className="sticky top-0 z-20 flex items-center gap-3 bg-black/80 py-3 backdrop-blur">
      <div className="hidden items-center gap-2 md:flex">
        <button
          onClick={() => router.back()}
          className="grid h-8 w-8 place-items-center rounded-full bg-surface-raised text-zinc-400 hover:text-white"
          aria-label="back"
        >
          <ChevronLeft size={18} />
        </button>
        <button
          onClick={() => router.forward()}
          className="grid h-8 w-8 place-items-center rounded-full bg-surface-raised text-zinc-400 hover:text-white"
          aria-label="forward"
        >
          <ChevronRight size={18} />
        </button>
      </div>

      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          setShowSuggestions(false);
          router.push(searchHref(query));
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setShowSuggestions(false);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape" && showSuggestions) {
            event.preventDefault();
            event.currentTarget.querySelector("input")?.focus();
            setShowSuggestions(false);
          }
        }}
        className="relative w-full max-w-md"
      >
        <Search
          size={17}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
        />
        <input
          type="search"
          enterKeyHint="search"
          value={q}
          onFocus={() => setShowSuggestions(true)}
          onChange={(e) => {
            setQ(e.target.value);
            setShowSuggestions(true);
          }}
          aria-label="ค้นหาเพลง ศิลปิน อัลบั้ม และเพลย์ลิสต์"
          autoComplete="off"
          maxLength={200}
          placeholder="ค้นหาเพลง ศิลปิน อัลบั้ม…"
          className="w-full rounded-full border border-transparent bg-surface-raised py-2.5 pl-10 pr-4 text-sm outline-none placeholder:text-zinc-500 focus:border-zinc-600"
        />
        {showSuggestions && links.length > 0 && (
          <ul aria-label="คำแนะนำการค้นหา" className="absolute inset-x-0 top-full mt-2 max-h-[55vh] overflow-y-auto rounded-xl border border-surface-border bg-surface-raised p-1.5 shadow-xl">
            {links.map(({ key, label, type, href }) => (
              <li key={key}>
                <Link href={href} onClick={() => setShowSuggestions(false)} className="block rounded-lg px-3 py-2 hover:bg-surface-hover focus-visible:bg-surface-hover">
                  <span className="block truncate text-sm text-white">{label}</span>
                  <span className="block truncate text-xs text-zinc-400">{type}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </form>

      <div className="ml-auto flex items-center gap-2">
        <Link href="/upload" className="btn-ghost hidden sm:inline-block">
          โพสต์เพลง
        </Link>
        {status === "loading" ? (
          <span className="h-9 w-9 animate-pulse rounded-full bg-surface-hover" />
        ) : session?.user ? (
          <div className="flex items-center gap-2">
            <span
              className="grid h-9 w-9 place-items-center rounded-full bg-brand text-sm font-bold text-black"
              title={session.user.email ?? ""}
            >
              {(session.user.name ?? session.user.email ?? "U")[0].toUpperCase()}
            </span>
            <button
              onClick={() => signOut({ callbackUrl: "/" })}
              className="grid h-9 w-9 place-items-center rounded-full bg-surface-raised text-zinc-400 hover:text-white"
              title="ออกจากระบบ"
              aria-label="sign-out"
            >
              <LogOut size={16} />
            </button>
          </div>
        ) : (
          <Link href="/login" className="btn-brand">
            เข้าสู่ระบบ
          </Link>
        )}
      </div>
    </header>
  );
}
