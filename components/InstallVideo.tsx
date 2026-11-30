"use client";

import { useRef, type MouseEvent } from "react";
import { INSTALL_VIDEO_URL } from "@/lib/links";

const BASE = INSTALL_VIDEO_URL.replace(/\.mp4$/, "");

// Where each chapter of the install video starts, in seconds.
const CHAPTERS = [
  { label: "Sign up", start: 25 },
  { label: "Cloudflare", start: 80 },
  { label: "WordPress", start: 150 },
  { label: "Next.js / Node", start: 205 },
  { label: "Python", start: 275 },
  { label: "Site builder", start: 330 },
  { label: "Verify and set rules", start: 375 },
] as const;

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

// The install video with its chapters. Without script a chapter link opens the video at that point.
export default function InstallVideo() {
  const ref = useRef<HTMLVideoElement>(null);

  const jump = (e: MouseEvent, start: number) => {
    const video = ref.current;
    if (!video || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const seek = () => {
      video.currentTime = start;
    };
    if (video.readyState) seek();
    else video.addEventListener("loadedmetadata", seek, { once: true });
    video.play().catch(() => {});
    video.scrollIntoView({ block: "nearest" });
  };

  return (
    <section id="video" aria-labelledby="video-title" className="scroll-mt-28">
      <h2 id="video-title" className="text-lg font-semibold tracking-tight text-ink">
        Watch: how to install ELAH on your website
      </h2>
      <p className="mt-1.5 max-w-3xl text-[15px] leading-relaxed text-muted">
        Seven minutes, with a chapter for each way your site may be hosted.
      </p>
      {/* The subtitles are burned in, so the captions track stays off until someone turns it on. */}
      <video
        ref={ref}
        controls
        playsInline
        preload="metadata"
        crossOrigin="anonymous"
        aria-label="How to install ELAH on your website"
        poster={`${BASE}-poster.jpg`}
        src={INSTALL_VIDEO_URL}
        className="mt-5 aspect-video w-full scroll-mt-28 rounded-2xl border border-line bg-panel"
      >
        <track kind="captions" srcLang="en" label="English" src={`${BASE}.en.vtt`} />
      </video>
      <ul className="mt-4 flex flex-wrap gap-2" aria-label="Chapters">
        {CHAPTERS.map((c) => (
          <li key={c.start}>
            <a
              href={`${INSTALL_VIDEO_URL}#t=${c.start}`}
              onClick={(e) => jump(e, c.start)}
              className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm text-ink-2 hover:border-brand/60 hover:text-ink"
            >
              {c.label} <span className="mono text-[11px] text-dim">{clock(c.start)}</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-5 max-w-3xl text-[15px] leading-relaxed text-muted">
        The steps on your website&apos;s page in your dashboard are newer than the video. Where they differ, follow
        those, above all for Python and Next.js.
      </p>
    </section>
  );
}
