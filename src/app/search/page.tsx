"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { TrackRow } from "@/components/track/TrackCard";
import { searchHref, type SearchResults } from "@/lib/search";

export const dynamic = "force-dynamic";

type SearchState = { key: string; results: SearchResults | null };

function SearchInner() {
  const params = useSearchParams();
  const q = (params.get("q") ?? "").trim();
  const artist = params.get("artist") ?? "";
  const album = params.get("album") ?? "";
  const request = new URLSearchParams({ q, artist, album }).toString();
  const [state, setState] = useState<SearchState>();

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/search?${request}`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Search failed");
        return response.json() as Promise<SearchResults>;
      })
      .then((results) => setState({ key: request, results }))
      .catch(() => {
        if (!controller.signal.aborted) setState({ key: request, results: null });
      });
    return () => controller.abort();
  }, [request]);

  const active = state?.key === request ? state : undefined;
  const results = active?.results;
  const label = album ? `${album} · ${artist}` : artist || q;
  const navigationGroups = results ? [
    { title: "ศิลปิน", links: results.artists.map(({ name }) => ({
      key: name, title: name, href: searchHref("", { artist: name })
    })) },
    { title: "อัลบั้ม", links: results.albums.map(({ title, artist }) => ({
      key: JSON.stringify([title, artist]), title, detail: artist, href: searchHref("", { artist, album: title })
    })) },
    { title: "เพลย์ลิสต์", links: results.playlists.map(({ id, name, description }) => ({
      key: id, title: name, detail: description, href: `/playlist/${encodeURIComponent(id)}`
    })) }
  ] : [];

  return (
    <div className="mt-2">
      <h1 className="text-2xl font-bold">{label ? `ผลลัพธ์สำหรับ “${label}”` : "ค้นหาเพลง"}</h1>
      {!label && <p className="mt-1 text-sm text-zinc-400">ค้นหาเพลง ศิลปิน อัลบั้ม หรือเพลย์ลิสต์จากช่องด้านบน</p>}
      {!active && <p role="status" className="mt-5 text-sm text-zinc-400">กำลังค้นหา…</p>}
      {active && !results && <p role="alert" className="mt-5 text-sm text-zinc-400">ค้นหาไม่สำเร็จ ลองใหม่อีกครั้ง</p>}
      {results && results.tracks.length === 0 && navigationGroups.every(({ links }) => !links.length) && (
        <p className="mt-5 text-sm text-zinc-400">ไม่พบผลลัพธ์ ลองใช้คำค้นอื่น</p>
      )}
      {navigationGroups.filter(({ links }) => links.length > 0).map(({ title, links }) => (
        <section key={title} className="mt-6" aria-label={title}>
          <h2 className="mb-2 text-lg font-bold">{title}</h2>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {links.map((link) => (
              <li key={link.key} className="min-w-0">
                <Link href={link.href} className="block rounded-xl bg-surface-raised p-3 hover:bg-surface-hover">
                  <p className="truncate text-sm font-semibold">{link.title}</p>
                  {"detail" in link && typeof link.detail === "string" && link.detail && (
                    <p className="mt-0.5 truncate text-xs text-zinc-400">{link.detail}</p>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {results && results.tracks.length > 0 && (
        <section className="mt-6" aria-label="เพลง">
          <h2 className="mb-2 text-lg font-bold">เพลง</h2>
          {results.tracks.map((track, index) => (
            <TrackRow key={track.id} track={track} queue={results.tracks} index={index} />
          ))}
        </section>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<p className="mt-6 text-sm text-zinc-500">กำลังโหลด…</p>}>
      <SearchInner />
    </Suspense>
  );
}
