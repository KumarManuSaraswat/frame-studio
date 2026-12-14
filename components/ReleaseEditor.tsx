"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import { ImagePlus, TriangleAlert, Trash2, X } from "lucide-react";
import { dateKey, formatDate, tasksFor } from "@/lib/releases";
import type { Release } from "@/lib/types";
import { ArtworkPicker, EditorDialog, artworkDescription } from "./EditorDialog";
import { BriefFields, Distribution, MetadataFields, Readiness, ScheduleFields } from "./ReleaseFields";
import "./release-editor.css";

type EditorProps = {
  release: Release;
  isNew: boolean;
  onClose: () => void;
  onSave: (release: Release) => void;
  onDelete: (id: string) => void;
  notify: (message: string) => void;
  error?: string;
};

type Prompt = "artwork" | "delete" | "discard" | "incomplete";

export default function ReleaseEditor({ release, isNew, onClose, onSave, onDelete, error }: EditorProps) {
  const [draft, setDraft] = useState(release);
  const [prompt, setPrompt] = useState<Prompt | null>(null);
  const dirty = (Object.keys(draft) as (keyof Release)[]).some(key =>
    Array.isArray(draft[key])
      ? JSON.stringify(draft[key]) !== JSON.stringify(release[key])
      : draft[key] !== release[key]
  );
  const missing = tasksFor(draft.type).filter(task => !draft.completed.includes(task));
  const incomplete = missing.length > 0 && (draft.status === "Ready" || draft.status === "Published");

  function update(patch: Partial<Release>) {
    setDraft(current => ({ ...current, ...patch }));
  }
  function dismiss() {
    setPrompt(null);
  }
  function reviewTasks() {
    dismiss();
    requestAnimationFrame(() => {
      const checklist = document.getElementById("readiness-heading");
      checklist?.focus({ preventScroll: true });
      checklist?.scrollIntoView({ block: "start" });
    });
  }
  function close() {
    if (dirty) setPrompt("discard");
    else onClose();
  }
  function save() {
    dismiss();
    onSave({
      ...draft,
      title: draft.title.trim(),
      description: draft.description.trim(),
      concept: draft.concept.trim(),
      name: draft.name.trim(),
      genre: draft.genre.trim(),
      completed: tasksFor(draft.type).filter(task => draft.completed.includes(task)),
      publishedDate: draft.status === "Published" ? draft.publishedDate : "",
      updatedAt: new Date().toISOString(),
    });
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    if (incomplete) setPrompt("incomplete");
    else save();
  }

  return (
    <>
      <EditorDialog titleId="editor-heading" drawer onClose={close}>
        <form className="editor-form" onSubmit={submit}>
          <header className="editor-heading">
            <h2 id="editor-heading">{isNew ? "New release" : "Release details"}</h2>
            {draft.source === "sample" && <span className="eyebrow">Sample</span>}
            <button type="button" className="icon-btn" aria-label="Close release" onClick={close}><X /></button>
          </header>
          <div className="editor-body">
            <div className="editor-cover">
              <Image src={draft.artwork} unoptimized alt={artworkDescription(draft.artwork)} fill />
              <button type="button" className="btn" onClick={() => setPrompt("artwork")}>
                <ImagePlus /> Change artwork
              </button>
            </div>
            <label className="editor-title">
              <span className="label">Release title</span>
              <span className="editor-title-content" data-value={draft.title}>
                <textarea
                  rows={1} required maxLength={100} value={draft.title} placeholder="Untitled release"
                  data-initial-focus={isNew && !release.title ? "" : undefined}
                  onChange={event => {
                    const title = event.target.value.replace(/[\r\n]+/g, " ");
                    event.target.setCustomValidity(title.trim() ? "" : "Enter a release title.");
                    update({ title });
                  }}
                />
              </span>
            </label>
            <ScheduleFields release={draft} update={update} />
            {incomplete && (
              <p role="status" className="editor-warning">
                <TriangleAlert aria-hidden="true" />
                {missing.length} {missing.length === 1 ? "task is" : "tasks are"} unfinished. Review the checklist before marking this release {draft.status.toLowerCase()}.
              </p>
            )}
            <Readiness release={draft} update={update} />
            <Distribution release={draft} update={update} />
            <MetadataFields release={draft} update={update} />
            <BriefFields release={draft} update={update} />
            {!isNew && (
              <p className="editor-dates">
                <span>Created {formatDate(dateKey(new Date(draft.createdAt)))}</span>
                <span>Updated {formatDate(dateKey(new Date(draft.updatedAt)))}</span>
              </p>
            )}
          </div>
          <footer>
            {error && <p className="editor-error" role="alert">{error}</p>}
            <div className="editor-actions">
              {!isNew && (
                <button type="button" className="icon-btn editor-delete" aria-label="Delete release"
                  title="Delete release" onClick={() => setPrompt("delete")}><Trash2 /></button>
              )}
              <button type="button" className="btn btn-secondary" onClick={close}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={!dirty && !isNew}>
                {isNew ? "Create release" : "Save changes"}
              </button>
            </div>
          </footer>
        </form>
      </EditorDialog>
      {prompt === "artwork" && (
        <ArtworkPicker artwork={draft.artwork} onClose={dismiss}
          onPick={artwork => { update({ artwork }); dismiss(); }} />
      )}
      {prompt === "incomplete" && (
        <EditorDialog titleId="incomplete-heading" onClose={dismiss}>
          <h2 id="incomplete-heading">Mark as {draft.status.toLowerCase()}?</h2>
          <p>These preparation tasks are still open.</p>
          <ul>{missing.map(task => <li key={task}>{task}</li>)}</ul>
          {draft.status === "Published" && <p>This moves the release to your Archive without posting it online.</p>}
          <div className="editor-actions">
            <button type="button" className="btn btn-secondary" onClick={reviewTasks}>Review tasks</button>
            <button type="button" className="btn btn-dark" onClick={save}>Save anyway</button>
          </div>
        </EditorDialog>
      )}
      {(prompt === "delete" || prompt === "discard") && (
        <EditorDialog titleId="confirm-heading" onClose={dismiss}>
          <h2 id="confirm-heading">{prompt === "delete" ? "Delete release?" : "Discard changes?"}</h2>
          <p>{prompt === "delete"
            ? <>This permanently deletes “{release.title}” and its release checklist from this browser.</>
            : "Your unsaved changes to this release will be lost."}</p>
          <div className="editor-actions">
            <button type="button" className="btn btn-secondary" onClick={dismiss}>
              {prompt === "delete" ? "Cancel" : "Keep editing"}
            </button>
            {prompt === "delete"
              ? <button type="button" className="btn btn-primary" onClick={() => { dismiss(); onDelete(release.id); }}>Delete release</button>
              : <button type="button" className="btn btn-primary" onClick={onClose}>Discard</button>}
          </div>
        </EditorDialog>
      )}
    </>
  );
}
