"use client";

import { useEffect, useState, useRef } from "react";
import { Archive, Clapperboard, HardDrive, LayoutGrid, Plus, Sparkles } from "lucide-react";
import { loadWorkspace, parseWorkspace, persist, STORAGE_KEY } from "@/lib/storage";
import { seedWorkspace } from "@/lib/seed";
import { blankRelease } from "@/lib/releases";
import type { Idea, Release, Workspace as Data } from "@/lib/types";
import ReleaseEditor from "./ReleaseEditor";
import Releases from "./Releases";
import Overview, { IdeaList } from "./Overview";
import IdeaMachine from "./IdeaMachine";

const nav = [
  ["overview", "Overview", LayoutGrid],
  ["idea-machine", "Idea Machine", Sparkles],
  ["releases", "Releases", Clapperboard],
  ["archive", "Archive", Archive],
] as const;

type Editor = { release: Release; isNew: boolean; idea?: Idea };

function route() {
  const current = location.hash.slice(1);
  return [...nav.map(n => n[0]), "ideas", "upcoming"].includes(current) ? current : "overview";
}

function withIdea(data: Data, idea: Idea) {
  return { ...data, ideas: [idea, ...data.ideas.filter(i => i.id !== idea.id)] };
}

export default function Workspace() {
  const [data, setData] = useState<Data>();
  const [view, setView] = useState("overview");
  const [session, setSession] = useState<{initial?: Idea; key: number}>({key: 0});
  const [editor, setEditor] = useState<Editor>();
  const [createdId, setCreatedId] = useState("");
  const [unavailable, setUnavailable] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const main = useRef<HTMLElement>(null);

  useEffect(() => {
    function navigate() {
      setView(route());
      setEditor(undefined);
      window.scrollTo(0, 0);
      main.current?.focus({ preventScroll: true });
    }
    function sync(e: StorageEvent) {
      if (e.key !== STORAGE_KEY || !e.newValue) return;
      try { setData(parseWorkspace(e.newValue)); } catch { setUnavailable(true); }
    }
    const frame = requestAnimationFrame(() => {
      setView(route());
      try { setData(loadWorkspace()); }
      catch {
        setUnavailable(true);
        setData(seedWorkspace());
      }
    });
    window.addEventListener("hashchange", navigate);
    window.addEventListener("storage", sync);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", navigate);
      window.removeEventListener("storage", sync);
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  function notify(message: string) {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 3100);
  }

  function commit(next: Data, message: string) {
    if (!unavailable) {
      try { persist(next); } catch {
        const warning = "Browser storage is full or unavailable. Free up space or use a smaller cover and try again.";
        setError(warning);
        notify(warning);
        return false;
      }
    }
    setData(next);
    setError("");
    notify(message + (unavailable ? " for this session only" : ""));
    return true;
  }

  function openIdea(initial?: Idea) {
    setSession(prev => ({ initial, key: prev.key + 1 }));
    location.hash = "idea-machine";
    window.scrollTo(0, 0);
  }
  function edit(release?: Release, idea?: Idea) {
    setError("");
    setEditor({ isNew: !release, release: release ?? blankRelease(idea), idea });
  }
  function save(release: Release) {
    if (!data || !editor) return;
    const records = editor.idea ? withIdea(data, editor.idea) : data;
    const releases = [release, ...records.releases.filter(item => item.id !== release.id)];
    const published = release.status === "Published";
    const message = published ? "Release saved in Archive" : editor.isNew ? "Release created" : "Release updated";
    if (!commit({ ...records, releases }, message)) return;
    setEditor(undefined);
    if (editor.isNew) setCreatedId(release.id);
    if (editor.idea) setSession(prev => ({ initial: editor.idea, key: prev.key + 1 }));
    if (published && view !== "archive") location.hash = "archive";
    else if (!published && (editor.isNew || view === "archive")) location.hash = "releases";
  }
  const active = view === "ideas" ? "idea-machine" : view === "upcoming" ? "releases" : view;
  return (
    <>
      <a className="skip" href="#main" onClick={e => {e.preventDefault(); main.current?.focus();}}>Skip to content</a>
      <header className="masthead">
        <div className="wrap header-inner">
          <a href="#overview" className="wordmark" aria-label="FRAME overview">
            <svg viewBox="0 0 40 36" fill="currentColor" aria-hidden="true"><path d="M0 34 10 2h8L8 34zm11 0L21 2h8L19 34zm11 0L32 2h8L30 34z"/></svg>
            FRAME
          </a>
          <nav aria-label="Workspace" className="navigation">
            {nav.map(([id,label,Icon]) => <a href={"#" + id} key={id} aria-current={active === id ? "page" : undefined}
              onClick={event => {
                if (view !== id || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                window.scrollTo(0, 0);
                main.current?.focus({ preventScroll: true });
              }}>
              <Icon aria-hidden="true"/>{label}
            </a>)}
          </nav>
          <button type="button" className="btn btn-primary" onClick={() => openIdea()}><Plus/> New idea</button>
        </div>
      </header>
      <main ref={main} id="main" className="wrap page-content" tabIndex={-1}>
        {unavailable && <p className="workspace-warning" role="alert">Local data couldn’t be loaded. Changes will only last for this session. Your existing stored data has been left intact.</p>}
        {!data ? <p className="sr-only" role="status">Opening studio…</p> : <>
          {view === "overview" && <Overview data={data} edit={edit} openIdea={openIdea} />}
          {view === "ideas" && <IdeaList ideas={data.ideas} open={openIdea} />}
          <div hidden={view !== "idea-machine"} aria-hidden={view !== "idea-machine"}>
            <IdeaMachine key={session.key} initial={session.initial} notify={notify}
              onSave={idea => commit(withIdea(data, idea), "Idea saved")}
              onCreate={idea => edit(undefined, idea)} />
          </div>
          {["releases","archive","upcoming"].includes(view) && <Releases key={view+createdId}
            archive={view === "archive"} upcoming={view === "upcoming"} releases={data.releases} edit={edit}/>}
          {editor && <ReleaseEditor release={editor.release} isNew={editor.isNew}
            onSave={save} onClose={() => setEditor(undefined)} error={error} notify={notify}
            onDelete={id => {
              if (commit({...data, releases: data.releases.filter(r => r.id !== id)}, "Release deleted")) setEditor(undefined);
            }} />}
        </>}
      </main>
      <footer className="wrap site-foot">
        <span>FRAME &nbsp; From first idea to final release.</span>
        <span><HardDrive/> {unavailable ? "Session only" : "Saved in this browser"}</span>
      </footer>
      <div role="status" aria-live="polite">{toast && !editor && <div className="toast">{toast}</div>}</div>
    </>
  );
}
