import { useState } from "react";
import { ArrowDownWideNarrow, ChevronDown, LayoutGrid, List, Plus, Search, SlidersHorizontal } from "lucide-react";
import { byDate, daysUntil, effectiveDate, isUpcoming } from "@/lib/releases";
import { CONTENT_TYPES, STATUSES, type Release } from "@/lib/types";
import ReleaseCard from "./ReleaseCard";
import "./releases.css";

const sortOptions = ["Soonest first", "Latest first", "Recently updated", "Title A–Z"];
const dates = ["Any date", "Next 7 days", "Next 30 days", "Overdue", "No date"];
const pastDates = ["Any date", "Last 7 days", "Last 30 days"];

function Filter({value, options, label, change}: {value: string; options: readonly string[]; label: string; change:(value:string)=>void}) {
  return <label className="release-filter">
    {label === "Sort by" && <ArrowDownWideNarrow/>}
    <select className="field" value={value} onChange={e => change(e.target.value)} aria-label={label}>
      {options.map(opt => <option key={opt} value={opt}>{opt === "Recently updated" ? "Last updated" : opt}</option>)}
    </select>
    <ChevronDown/>
  </label>;
}

type Props = { archive: boolean; upcoming: boolean; releases: Release[]; edit: (r?: Release) => void };

export default function Releases({archive, upcoming, releases, edit}: Props) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState(upcoming ? "Upcoming" : "All statuses");
  const [type, setType] = useState("All types");
  const [date, setDate] = useState(dates[0]);
  const [sort, setSort] = useState(archive ? sortOptions[1] : upcoming ? sortOptions[0] : sortOptions[2]);
  const [expanded, setExpanded] = useState(false);
  const [list, setList] = useState(false);
  const applied = [status !== "All statuses" && !archive, type !== "All types", date !== dates[0]].filter(Boolean).length;

  function clear() {
    setSearch("");
    setStatus("All statuses");
    setDate(dates[0]);
    setType("All types");
  }

  const matches = releases.filter(r => {
    if (archive && r.status !== "Published") return false;
    if (type !== "All types" && type !== r.type) return false;
    if (status === "Upcoming" ? !isUpcoming(r) : status !== "All statuses" && status !== r.status) return false;
    if (!r.title.toLowerCase().includes(search.trim().toLowerCase())) return false;
    if (date === "No date") return !effectiveDate(r);
    if (date === "Overdue") return r.status !== "Published" && daysUntil(r.plannedDate) < 0;
    if (date.startsWith("Next ")) return isUpcoming(r) && daysUntil(r.plannedDate) <= Number(date.split(" ")[1]);
    if (date.startsWith("Last ")) return daysUntil(r.publishedDate) >= -Number(date.split(" ")[1]);
    return true;
  }).sort((a,b) => {
    if (sort === sortOptions[2]) return b.updatedAt.localeCompare(a.updatedAt);
    if (sort === sortOptions[3]) return a.title.localeCompare(b.title);
    if (!effectiveDate(a) || !effectiveDate(b)) return byDate(a,b);
    return sort === sortOptions[1] ? byDate(b,a) : byDate(a,b);
  });

  return <section>
    <div className="page-head">
      <h1>{archive ? "Archive" : "Releases"}</h1>
      {!archive && <button className="btn btn-dark" onClick={() => edit()}><Plus/>New release</button>}
    </div>
    <div className="release-tools">
      <label className="release-search">
        <Search/>
        <input type="search" className="field" aria-label="Search releases" placeholder="Search titles" value={search} onChange={e => setSearch(e.target.value)} />
      </label>
      <button className="btn btn-secondary filters-button" aria-controls="release-filters" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        <SlidersHorizontal/> Filters {applied > 0 && <span>{applied}</span>}
      </button>
      <button className="btn btn-secondary view-toggle" aria-label={list ? "Show gallery" : "Show compact list"} onClick={() => setList(!list)}>
        {list ? <LayoutGrid/> : <List/>}
      </button>
      <div id="release-filters" className="release-filters" data-open={expanded}>
        {!archive && <Filter label="Status" value={status} options={["All statuses", "Upcoming", ...STATUSES]} change={setStatus}/>}
        <Filter label="Content type" value={type} options={["All types", ...CONTENT_TYPES]} change={setType}/>
        <Filter label="Release date" value={date} options={archive ? pastDates : dates} change={setDate}/>
        <Filter label="Sort by" value={sort} options={sortOptions} change={setSort}/>
      </div>
    </div>
    {(applied > 0 || search) && <div className="filter-summary">
      {matches.length} {matches.length === 1 ? "release" : "releases"} {status !== "All statuses" && " · " + status}
      <button className="text-link" onClick={clear}>Clear filters</button>
    </div>}
    {matches.length ? <div className={list ? "release-grid compact-releases" : "release-grid"}>
      {matches.map(r => <ReleaseCard key={r.id} edit={edit} release={r}/>)}
    </div> : <div className="empty">
      <h2>{(applied || search) ? "No matching releases" : archive ? "Nothing published yet" : "Your first release starts here"}</h2>
      <p>{(applied || search) ? "Try a different title or remove a filter." : archive ? "Mark a release as published to add it here." : "Start with the Idea Machine or create a release above."}</p>
      {(applied || search) ? <button onClick={clear} className="btn btn-secondary">Show all</button> :
        <a className="btn btn-dark" href={archive ? "#releases" : "#idea-machine"}>{archive ? "View releases" : "Open Idea Machine"}</a>}
    </div>}
  </section>;
}
