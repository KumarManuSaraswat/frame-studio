import { ArrowRight, ArrowUpRight, CalendarDays, ChevronRight, CircleAlert, Plus, Sparkles } from "lucide-react";
import Image from "next/image";
import { byDate, countdown, daysUntil, formatDate, isUpcoming, readiness, relativeTime, tasksFor, today } from "@/lib/releases";
import type { Idea, Release, Workspace } from "@/lib/types";
import ReleaseCard, { typeIcons } from "./ReleaseCard";
import "./overview.css";

type Props = {
  data: Workspace;
  edit: (release: Release) => void;
  openIdea: (idea?: Idea) => void;
};

function Feature({ release, edit }: { release: Release; edit: Props["edit"] }) {
  const r = release;
  const Icon = typeIcons[r.type];
  const tasks = tasksFor(r.type);
  return (
    <section className="feature" aria-label="Next release">
      <Image unoptimized fill priority alt={r.title + " artwork"} src={r.artwork}/>
      <div className="feature-body">
        <div className="eyebrow"><i/>Next release</div>
        <h2 title={r.title} className={r.title.length > 24 ? "long-title" : undefined}>{r.title}</h2>
        <div className="feature-meta">
          <span><Icon/>{r.type}</span>
          <span><CalendarDays/>{formatDate(r.plannedDate)}</span>
          <strong>{countdown(r.plannedDate)}</strong>
        </div>
        <button className="btn" onClick={() => edit(r)}>View release <ArrowUpRight/></button>
      </div>
      <button className="feature-progress" onClick={() => edit(r)} aria-label="Review release readiness">
        <span className="readiness-line">
          <span className="readiness-label">Release readiness</span>
          <span className="task-count">{r.completed.length} of {tasks.length} tasks</span>
          <b>{readiness(r)}%</b>
        </span>
        <span className="segments">{tasks.map((task,index) => <i key={task} data-filled={index < r.completed.length}/>)}</span>
        <span className="progress-caption">{r.completed.length} of {tasks.length} tasks complete <ChevronRight/></span>
      </button>
    </section>
  );
}

export function IdeaList({ideas, open, compact}: {ideas: Idea[]; open: Props["openIdea"]; compact?: boolean}) {
  return (
    <section className={compact ? "idea-list" : "idea-list library"}>
      <div className={compact ? "section-title" : "page-head"}>
        {compact ? <><h2>Recent ideas</h2><a href="#ideas" className="text-link">View all <ArrowRight/></a></> :
          <><h1>Saved ideas</h1><button className="btn btn-dark" onClick={() => open()}><Plus/> New idea</button></>}
      </div>
      <div className="idea-rows">
        {(compact ? ideas.slice(0,3) : ideas).map(idea => {
          const Icon = typeIcons[idea.type];
          return <button key={idea.id} className="idea-row" onClick={() => open(idea)}>
            <span className="idea-icon"><Icon/></span>
            <span className="min-w-0">
              <strong>{idea.name || idea.titles[idea.selected]}</strong>
              <span className="mini">{idea.type} <i/> {relativeTime(idea.updatedAt)}{!compact && idea.source === "sample" && <> <i/> Sample</>}</span>
            </span>
            <ArrowUpRight/>
          </button>;
        })}
        {!ideas.length && <p className="empty">Save your first idea in the Idea Machine.</p>}
      </div>
      {compact && <button className="idea-start" onClick={() => open()}><Sparkles/> Open Idea Machine <ArrowRight/></button>}
    </section>
  );
}

export default function Overview({data, edit, openIdea}: Props) {
  const [next, ...upcoming] = data.releases.filter(isUpcoming).sort(byDate);
  const attention = data.releases.filter(r => r.status !== "Published" && r.plannedDate &&
    (daysUntil(r.plannedDate) < 0 || (daysUntil(r.plannedDate) <= 10 && readiness(r) < 100))).sort(byDate);
  const date = new Date();
  return (
    <div className="overview">
      <div className="page-head">
        <h1>Studio overview</h1>
        <time className="eyebrow" dateTime={today()}><CalendarDays/>
          <span className="wide-date">{date.toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric",year:"numeric"})}</span>
          <span className="short-date">{formatDate(today(), false)}</span>
        </time>
      </div>
      {next ? <Feature release={next} edit={edit}/> :
        <section className="empty">
          <h2>No releases on the calendar</h2>
          <p>Set a planned date on a project or start with a creative brief.</p>
          <button className="btn btn-primary" onClick={() => openIdea()}>New idea <ArrowRight/></button>
        </section>}
      <div className="overview-grid">
        <section>
          <div className="section-title">
            <h2>Upcoming releases</h2><a href="#upcoming" className="text-link">View all <ArrowRight/></a>
          </div>
          <div className="release-grid compact-releases">
            {upcoming.slice(0,3).map(r => <ReleaseCard key={r.id} edit={edit} release={r} compact/>)}
          </div>
          {!upcoming.length && <div className="empty"><p>No other releases planned.</p><a href="#releases" className="btn btn-secondary">Manage releases</a></div>}
        </section>
        <IdeaList compact ideas={data.ideas} open={openIdea}/>
      </div>
      {!!attention.length && <section className="attention">
        <div className="section-title"><h2>Needs attention</h2></div>
        {attention.map(r => <button key={r.id} onClick={() => edit(r)}>
          <CircleAlert/>
          <strong>{r.title}</strong>
          <span>{tasksFor(r.type).filter(task => !r.completed.includes(task)).join(" · ") || "Update release status"}</span>
          <time>{countdown(r.plannedDate)}</time>
          <ArrowUpRight/>
        </button>)}
      </section>}
    </div>
  );
}
