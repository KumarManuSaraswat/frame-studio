import { useEffect, useState } from "react";
import { Check, ChevronDown, Copy } from "lucide-react";
import { copyText, hashtag } from "@/lib/clipboard";
import { countdown, readiness, tasksFor, today } from "@/lib/releases";
import { CONTENT_TYPES, STATUSES, TONES, type ContentType, type Release, type Status } from "@/lib/types";

type Props = {
  release: Release;
  update: (patch: Partial<Release>) => void;
};

function toggle<T>(items: T[], item: T) {
  return items.includes(item) ? items.filter(value => value !== item) : [...items, item];
}

export function ScheduleFields({ release, update }: Props) {
  const { type, status, publishedDate, plannedDate } = release;
  function changeStatus(next: Status) {
    update({
      status: next,
      publishedDate: next === "Published" ? publishedDate || today() : publishedDate,
    });
  }

  return (
    <>
      <div className="editor-schedule">
        <label className="label">Content type
          <span className="editor-select">
            <select className="field" value={type} onChange={e => update({ type: e.target.value as ContentType })}>
              {CONTENT_TYPES.map(value => <option key={value}>{value}</option>)}
            </select>
            <ChevronDown aria-hidden="true" />
          </span>
        </label>
        <label className="label">Status
          <span className="editor-select" data-status={status}>
            <select className="field" value={status} onChange={e => changeStatus(e.target.value as Status)}>
              {STATUSES.map(value => <option key={value}>{value}</option>)}
            </select>
            <ChevronDown aria-hidden="true" />
          </span>
        </label>
        <label className="label">Planned date
          <input className="field" type="date" required={status === "Scheduled"} value={plannedDate}
            onChange={e => update({ plannedDate: e.target.value })} />
        </label>
        {status === "Published" && (
          <>
            <label className="label">Published on
              <input className="field" type="date" required value={publishedDate} max={today()}
                onChange={e => update({ publishedDate: e.target.value })} />
            </label>
            <p className="editor-hint">Saving moves this release into the Archive. FRAME only tracks releases and never posts to platforms.</p>
          </>
        )}
      </div>
      {status !== "Published" && (plannedDate || status === "Scheduled") && (
        <p className="editor-hint">
          {plannedDate && <strong>{countdown(plannedDate)}</strong>}
          {status === "Scheduled" && (plannedDate ? " · " : "Choose a release date. ")}
          {status === "Scheduled" && "FRAME tracks the date. You’ll publish on each platform."}
        </p>
      )}
    </>
  );
}

export function Readiness({ release, update }: Props) {
  const tasks = tasksFor(release.type);
  const percent = readiness(release);
  const { completed } = release;

  return (
    <section className="editor-section" aria-labelledby="readiness-heading">
      <div className="editor-heading">
        <h3 id="readiness-heading" tabIndex={-1}>Release readiness</h3>
        <span className="editor-count" role="status">
          {tasks.filter(task => completed.includes(task)).length} of {tasks.length} <strong>{percent}%</strong>
        </span>
      </div>
      <div className="editor-track" role="progressbar" aria-labelledby="readiness-heading"
        aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
        <span style={{ width: percent + "%" }} />
      </div>
      <div className="editor-tasks">
        {tasks.map(task => (
          <label key={task}>
            <input type="checkbox" checked={completed.includes(task)}
              onChange={() => update({ completed: toggle(completed, task) })} />
            <Check aria-hidden="true" /> {task}
          </label>
        ))}
      </div>
    </section>
  );
}

const PLATFORMS = ["YouTube", "Spotify", "Apple Music", "Vimeo", "Instagram", "TikTok"];

export function Distribution({ release, update }: Props) {
  const { platforms } = release;
  return (
    <section className="editor-section" aria-labelledby="distribution-heading">
      <h3 id="distribution-heading">Distribution platforms</h3>
      <div className="editor-chips">
        {Array.from(new Set([...PLATFORMS, ...platforms])).map(platform => (
          <button key={platform} type="button" aria-pressed={platforms.includes(platform)}
            onClick={() => update({ platforms: toggle(platforms, platform) })}>
            {platforms.includes(platform) && <Check aria-hidden="true" />} {platform}
          </button>
        ))}
      </div>
    </section>
  );
}

export function MetadataFields({ release, update }: Props) {
  const [message, setMessage] = useState("");
  const [tags, setTags] = useState(release.hashtags.join(" "));
  const [tagError, setTagError] = useState("");
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 2400);
    return () => clearTimeout(timer);
  }, [message]);

  function changeTags(field: HTMLTextAreaElement) {
    const raw = field.value.split(/[\s,]+/).filter(Boolean);
    const hashtags = Array.from(new Set(raw.map(hashtag).filter(Boolean)));
    const error = hashtags.length > 20
      ? "Use up to 20 hashtags."
      : raw.some(tag => tag.replace(/^#+/, "").length > 59)
        ? "Keep each hashtag to 60 characters including #."
        : "";
    field.setCustomValidity(error);
    setTagError(error);
    setTags(field.value);
    update({ hashtags });
  }

  const metadata = [release.title.trim(), release.description.trim(), release.hashtags.join(" ")]
    .filter(Boolean).join("\n\n");
  return (
    <section className="editor-section" aria-labelledby="metadata-heading">
      <div className="editor-heading">
        <h3 id="metadata-heading">YouTube metadata</h3>
        <button type="button" className="editor-copy" disabled={!metadata || !!tagError}
          onClick={() => void copyText(metadata, setMessage)}>
          <Copy /> Copy all
        </button>
      </div>
      <p className="editor-hint" role="status">{message || "Your release title is also the YouTube title."}</p>
      <label className="label">Description
        <textarea className="field" rows={5} maxLength={5000} value={release.description}
          placeholder="Introduce the release, credit the team and add links."
          onChange={e => update({ description: e.target.value })} />
      </label>
      <label className="label">Hashtags
        <textarea className="field" rows={2} maxLength={1500} value={tags} placeholder="#Film #Music"
          onChange={e => changeTags(e.target)}
          onBlur={() => { if (!tagError) setTags(release.hashtags.join(" ")); }} />
      </label>
      {tagError && <p className="editor-error" role="alert">{tagError}</p>}
    </section>
  );
}

export function BriefFields({ release, update }: Props) {
  const { tones } = release;
  return (
    <section className="editor-section" aria-labelledby="brief-heading">
      <h3 id="brief-heading">Creative brief</h3>
      <div className="editor-context">
        <label className="label">Project name
          <input className="field" maxLength={100} value={release.name} placeholder="Working name"
            onChange={e => update({ name: e.target.value })} />
        </label>
        <label className="label">Genre
          <input className="field" maxLength={120} value={release.genre} placeholder="Genre or context"
            onChange={e => update({ genre: e.target.value })} />
        </label>
      </div>
      <label className="label">Concept
        <textarea className="field" rows={3} maxLength={1500} value={release.concept}
          placeholder="What inspired this release?"
          onChange={e => update({ concept: e.target.value })} />
      </label>
      <fieldset>
        <legend className="label">Tone <span className="editor-hint"> · Choose up to 3</span></legend>
        <div className="editor-chips">
          {TONES.map(tone => (
            <button key={tone} type="button" aria-pressed={tones.includes(tone)}
              disabled={tones.length >= 3 && !tones.includes(tone)}
              onClick={() => update({ tones: toggle(tones, tone) })}>
              {tones.includes(tone) && <Check aria-hidden="true" />} {tone}
            </button>
          ))}
        </div>
      </fieldset>
    </section>
  );
}
