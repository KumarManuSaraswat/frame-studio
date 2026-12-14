import Image from "next/image";
import { Clapperboard, Film, Music2, Video } from "lucide-react";
import { countdown, effectiveDate, formatDate, readiness } from "@/lib/releases";
import type { Release } from "@/lib/types";
import "./cards.css";

export const typeIcons = { "Short Film": Clapperboard, "Music Video": Video, Song: Music2, Trailer: Film };

export function StatusBadge({ status }: Pick<Release, "status">) {
  return <span className="status-badge" data-state={status}><i/>{status}</span>;
}

export default function ReleaseCard({ release: r, edit, compact }: {
  release: Release; edit: (release: Release) => void; compact?: boolean;
}) {
  const Icon = typeIcons[r.type];
  const pct = readiness(r);
  const date = effectiveDate(r);
  return (
    <button className="release-card" onClick={() => edit(r)} aria-label={"Open " + r.title}>
      <span className="release-image">
        <Image src={r.artwork} unoptimized fill alt={r.title + " cover"} />
        <StatusBadge status={r.status} />
      </span>
      <span className="card-info">
        <strong>{r.title}</strong>
        <span className="card-meta"><Icon/>{r.type}<i/>{formatDate(date, !compact)}</span>
        {!compact && r.status !== "Published" && date && <span className="card-time">{countdown(date)}</span>}
        <span className="card-progress">
          <span aria-hidden="true"><span style={{width:pct+"%"}} /></span>
          {pct}%<span className="sr-only"> ready</span>
        </span>
      </span>
    </button>
  );
}
