import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowDown, ArrowRight, ArrowUpRight, Bookmark, Check, LoaderCircle, RefreshCw, Sparkles } from "lucide-react";
import Image from "next/image";
import { CONTENT_TYPES, TONES, type Brief, type Idea, type Metadata } from "@/lib/types";
import { EXAMPLE, SAMPLE } from "@/lib/seed";
import { typeIcons } from "./ReleaseCard";
import CopyEditor from "./CopyEditor";
import "./idea.css";

const blank: Brief = { concept: "", type: "Short Film", tones: ["Cinematic"], genre: "", name: "" };

type MachineProps = {
  initial?: Idea;
  notify: (message: string) => void;
  onSave: (idea: Idea) => boolean;
  onCreate: (idea: Idea) => void;
};

export default function IdeaMachine({initial, notify, onSave, onCreate}: MachineProps) {
  const [brief, setBrief] = useState<Brief>(initial ? {
    concept: initial.concept, type: initial.type, tones: initial.tones, genre: initial.genre, name: initial.name,
  } : blank);
  const [idea, setIdea] = useState(initial);
  const [saved, setSaved] = useState(!!initial);
  const [busy, setBusy] = useState(false);
  const [invalid, setInvalid] = useState("");
  const [error, setError] = useState("");
  const result = useRef<HTMLElement>(null);
  const concept = useRef<HTMLTextAreaElement>(null);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  function update(patch: Partial<Brief>) {
    setBrief(current => ({...current, ...patch}));
    setSaved(false);
    setError("");
    setInvalid("");
  }

  function focusCopy() {
    result.current?.focus({preventScroll: true});
    if (window.innerWidth < 901) result.current?.scrollIntoView({block:"start"});
  }

  function showCopy(input: Brief, copy: Metadata, source: Idea["source"]) {
    setIdea({ ...input, ...copy, selected: 0, id: crypto.randomUUID(), updatedAt: new Date().toISOString(), source });
    setSaved(false);
    requestAnimationFrame(focusCopy);
  }

  function sample() {
    update(EXAMPLE);
    showCopy(EXAMPLE, SAMPLE, "sample");
  }

  async function generate(event: FormEvent) {
    event.preventDefault();
    if (brief.concept.trim().length < 10) {
      setInvalid("Describe your concept in at least 10 characters.");
      concept.current?.focus();
      return;
    }
    setError("");
    setBusy(true);
    const controller = new AbortController();
    request.current = controller;
    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(brief),
        signal: controller.signal,
      });
      const payload = await response.json();
      if (!response.ok) {
        setError(payload.error || "Couldn’t generate release copy. Please retry.");
        return;
      }
      showCopy(brief, payload as Metadata, "ai");
    } catch {
      if (!controller.signal.aborted) setError("The connection was interrupted. Check your network and try again.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="machine">
    <div className="page-head">
      <div>
        <h1>Idea Machine</h1>
        <p>Turn a film or music concept into YouTube titles, a description and hashtags.</p>
      </div>
      <a className="text-link" href="#ideas"><Bookmark/> Saved ideas <ArrowUpRight/></a>
    </div>
    <div className="machine-grid">
      <form onSubmit={generate}>
        <fieldset className="brief" disabled={busy}>
          <div className="machine-head">
            <h2>Creative brief</h2>
            {idea && <button className="text-link view-copy" type="button" onClick={focusCopy}>View copy <ArrowDown/></button>}
            <button className="text-link" type="button" onClick={() => {update(EXAMPLE); concept.current?.focus();}}>Try example <ArrowRight/></button>
          </div>
          <div className="concept-box">
            <label htmlFor="concept" className="label max-[701px]:sr-only">Creative concept</label>
            <textarea id="concept" ref={concept} className="field" rows={3} placeholder="What’s your story, sound or starting point?"
              value={brief.concept} maxLength={1500} aria-invalid={!!invalid}
              aria-describedby={invalid ? "concept-error" : undefined}
              onChange={e => update({concept:e.target.value})}/>
            <span aria-hidden="true">{brief.concept.length}/1500</span>
            {invalid && <p role="alert" id="concept-error" className="error-text">{invalid}</p>}
          </div>
          <fieldset>
            <legend className="label">Content type</legend>
            <div className="type-choices">
              {CONTENT_TYPES.map(type => {
                const Icon = typeIcons[type];
                return <button key={type} type="button" aria-pressed={type === brief.type} onClick={() => update({type})}><Icon/>{type}</button>;
              })}
            </div>
          </fieldset>
          <div className="brief-extra">
            <label className="label">Project name <small>Optional</small>
              <input className="field" value={brief.name} maxLength={100} placeholder="Working title" onChange={e => update({name:e.target.value})}/>
            </label>
            <label className="label">Genre <small>Optional</small>
              <input className="field" value={brief.genre} maxLength={120} placeholder="e.g. Sci-fi" onChange={e => update({genre:e.target.value})}/>
            </label>
          </div>
          <fieldset>
            <legend className="label">Tone <small>Choose up to 3</small></legend>
            <div className="tone-choices">
              {TONES.map(tone => {
                const selected = brief.tones.includes(tone);
                return <button type="button" aria-pressed={selected} key={tone}
                  disabled={!selected && brief.tones.length === 3}
                  onClick={() => {
                    if (selected && brief.tones.length === 1) return notify("Keep at least one tone selected");
                    update({tones:selected ? brief.tones.filter(t => t !== tone) : [...brief.tones,tone]});
                  }}>{selected && <Check/>}{tone}</button>;
              })}
            </div>
          </fieldset>
          {error && <div className="generation-error" role="alert">
            <p>{error}</p>{!idea && <button type="button" className="text-link" onClick={sample}>Use the Dead Air sample <ArrowRight/></button>}
          </div>}
          <button className="btn btn-primary generate" type="submit">
            {busy ? <><LoaderCircle className="spin"/> Generating…</> :
              error ? <><RefreshCw/>Retry</> : idea ? <><RefreshCw/>Regenerate</> : <><Sparkles/>Generate copy</>}
          </button>
          <p className="provider-note">Generating sends this brief to Gemini. Saved ideas stay in this browser.</p>
        </fieldset>
      </form>
      <section className="output-sheet" ref={result} aria-label="Release copy" tabIndex={-1} aria-busy={busy}>
        {busy ? <div className="generating" role="status">
          <h2>Writing release copy…</h2><p>Exploring three different titles for your {brief.type.toLowerCase()}.</p>
          {Array.from({length: 6}, (_,i) => <span key={i}/>)}
        </div> : idea ?
          <CopyEditor key={idea.id} idea={idea} saved={saved} notify={notify}
            update={patch => {setSaved(false); setIdea({...idea,...patch});}}
            save={(copy, create) => {
              const next = {...copy, ...brief, updatedAt: new Date().toISOString()};
              if (create) onCreate(next);
              else if (onSave(next)) { setSaved(true); setIdea(next); }
            }}/> :
          <div className="sample-panel">
            <div className="machine-head"><h2>Release copy</h2><span className="eyebrow">Preview</span></div>
            <div className="sample-cover">
              <Image unoptimized src="/art/last-signal.webp" alt="" fill/>
              <span className="eyebrow">Sample · Short film</span>
              <h3>Dead Air</h3>
            </div>
            <h3>Start with a sample</h3>
            <p>Explore a science fiction short about an astronaut who hears her own voice from an abandoned planet.</p>
            <button type="button" className="btn btn-dark" onClick={sample}>Open sample <ArrowUpRight/></button>
            <small>Includes editable example copy. No API key needed.</small>
          </div>}
      </section>
    </div>
  </div>;
}
