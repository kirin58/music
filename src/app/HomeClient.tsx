"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { TrackCard, TrackRow } from "@/components/track/TrackCard";
import type { QueueTrack } from "@/store/player-store";
import { usePlayer } from "@/store/player-store";
import { useRecentTracks } from "@/store/recent-tracks";
import { Compass, Heart, History, Play, Radio } from "lucide-react";

const GENRES = ["ทั้งหมด", "Pop", "Rock", "Hip-Hop", "R&B", "Indie", "Electronic", "ลูกทุ่ง", "เพื่อชีวิต", "อื่นๆ"];

type CatalogTrack = QueueTrack & { genre?: string | null };

function relatedTracks(catalog: CatalogTrack[], seeds: CatalogTrack[]) {
  const seedIds = new Set(seeds.map(({ id }) => id));
  const artists = new Set(seeds.map(({ artist }) => artist.trim().toLowerCase()));
  const genres = new Set(seeds.flatMap(({ genre }) => genre ? [genre] : []));

  return catalog
    .filter(({ id }) => !seedIds.has(id))
    .map((track) => ({
      track,
      score: Number(artists.has(track.artist.trim().toLowerCase())) * 2 + Number(!!track.genre && genres.has(track.genre))
    }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || (b.track.plays ?? 0) - (a.track.plays ?? 0))
    .map(({ track }) => track);
}

export function HomeClient({ initial }: { initial: CatalogTrack[] }) {
  const [genre, setGenre] = useState("ทั้งหมด");
  const playQueue = usePlayer((state) => state.playQueue);
  const recent = useRecentTracks((state) => state.tracks);

  const list = useMemo(
    () => (genre === "ทั้งหมด" ? initial : initial.filter((track) => track.genre === genre)),
    [initial, genre]
  );
  const catalogById = useMemo(() => new Map(initial.map((track) => [track.id, track])), [initial]);
  const latest = recent[0] && (catalogById.get(recent[0].id) ?? recent[0]);
  const mix = useMemo(() => relatedTracks(
    initial,
    recent.slice(0, 8).map((track) => catalogById.get(track.id) ?? track)
  ).slice(0, 10), [initial, recent, catalogById]);
  const radio = useMemo(() => latest ? relatedTracks(initial, [latest]).slice(0, 15) : [], [initial, latest]);
  const trending = useMemo(() => [...initial]
    .sort((a, b) => (b.plays ?? 0) - (a.plays ?? 0)).slice(0, 5), [initial]);

  if (!initial.length) {
    return (
      <section className="card mt-4 p-10 text-center">
        <p className="text-5xl">🎧</p>
        <h1 className="mt-4 text-2xl font-bold">ยังไม่มีเพลงในระบบ</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
          ตั้งค่า <code className="text-zinc-200">TURSO_DATABASE_URL</code> +{" "}
          <code className="text-zinc-200">R2_*</code> ในไฟล์ .env แล้วอัปโหลดไฟล์ .mp3
          แรกของคุณ ระบบจะสตรีมได้จริงทันที
        </p>
        <a href="/upload" className="btn-brand mt-6 inline-block">
          อัปโหลดเพลงแรก
        </a>
      </section>
    );
  }

  return (
    <div className="mt-2">
      <section className="overflow-hidden rounded-2xl bg-gradient-to-br from-[#1a3a26] via-surface-raised to-surface-raised p-6 md:p-8">
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight md:text-4xl">
          {recent.length ? "กลับมาฟังเพลงกัน" : "ค้นพบเพลงจากคอมมูนิตี้"}
        </h1>
        <p className="mt-2 max-w-lg text-sm text-zinc-400">
          {latest ? `ล่าสุดคุณเปิด ${latest.title} · ${latest.artist}` : "เลือกจากเพลงยอดนิยม หรือสำรวจตามแนวเพลงที่ชอบ"}
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <button onClick={() => playQueue(mix.length ? mix : trending)} className="btn-brand inline-flex items-center gap-2">
            <Play size={16} fill="currentColor" /> {mix.length ? "เล่นมิกซ์ของคุณ" : "เล่นเพลงยอดนิยม"}
          </button>
          {latest && radio.length > 0 && (
            <button onClick={() => playQueue([latest, ...radio])} className="btn-ghost inline-flex max-w-full items-center gap-2">
              <Radio size={17} className="shrink-0" /> <span className="truncate">วิทยุจาก {latest.title}</span>
            </button>
          )}
        </div>
      </section>

      <nav aria-label="ทางลัดหน้าแรก" className="mt-4 flex flex-wrap gap-2">
        <Link href="/library#liked" className="btn-ghost inline-flex items-center gap-2"><Heart size={16} /> เพลงที่ถูกใจ</Link>
        <Link href="/library#recent" className="btn-ghost inline-flex items-center gap-2"><History size={16} /> ประวัติการฟัง</Link>
        <a href="#explore" className="btn-ghost inline-flex items-center gap-2"><Compass size={16} /> สำรวจเพลง</a>
      </nav>

      {mix.length > 0 && (
        <section className="mt-7" aria-labelledby="mix-heading">
          <h2 id="mix-heading" className="text-xl font-bold">มิกซ์สำหรับคุณ</h2>
          <p className="mb-3 mt-1 text-sm text-zinc-400">เลือกจากศิลปินและแนวเพลงที่คุณฟังล่าสุด</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {mix.slice(0, 5).map((track) => <TrackCard key={track.id} track={track} queue={mix} />)}
          </div>
        </section>
      )}

      <h2 className="mb-3 mt-7 text-xl font-bold">เพลงยอดนิยม</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {trending.map((track) => <TrackCard key={track.id} track={track} queue={trending} />)}
      </div>

      <section id="explore" className="mt-8 scroll-mt-20" aria-labelledby="explore-heading">
        <h2 id="explore-heading" className="mb-3 text-xl font-bold">สำรวจตามแนวเพลง</h2>
        <div className="flex flex-wrap gap-2">
        {GENRES.map((g) => (
          <button
            key={g}
            onClick={() => setGenre(g)}
            aria-pressed={genre === g}
            className={`rounded-full px-4 py-1.5 text-[13px] font-medium transition ${
              genre === g ? "bg-white text-black" : "bg-surface-raised text-zinc-300 hover:bg-surface-hover"
            }`}
          >
            {g}
          </button>
        ))}
        </div>
        {list.length ? <div className="mt-3">
          {list.map((t, i) => <TrackRow key={t.id} track={t} queue={list} index={i} />)}
        </div> : <p className="mt-3 text-sm text-zinc-400">ยังไม่มีเพลงในแนวนี้</p>}
      </section>
    </div>
  );
}
