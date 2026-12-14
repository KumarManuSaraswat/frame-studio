import { useState } from "react";
import { ArrowRight, Bookmark, Check, Copy, Pencil, Plus, X } from "lucide-react";
import { copyText, hashtag } from "@/lib/clipboard";
import type { Idea } from "@/lib/types";

type Props = {
  idea: Idea;
  saved: boolean;
  update: (patch: Partial<Idea>) => void;
  notify: (message: string) => void;
  save: (idea: Idea, create: boolean) => void;
};

export default function CopyEditor({idea, saved, update, notify, save}: Props) {
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const {titles, selected, description, hashtags} = idea;
  const title = titles[selected];
  const pending = input.split(/[\s,]+/).map(hashtag).filter(Boolean);
  const tags = [...new Set([...hashtags, ...pending])];
  const copy = [title, description, tags.join(" ")].filter(Boolean).join("\n\n");

  function add() {
    if (tags.length > 20) return setError("Keep up to 20 hashtags.");
    if (!pending.length) return setError("Enter a hashtag using letters or numbers.");
    setError("");
    setInput("");
    update({ hashtags: tags });
  }

  function submit(create: boolean) {
    if (!title.trim()) return setError("Choose a title or enter your own.");
    if (tags.length > 20) return setError("Keep up to 20 hashtags.");
    setError("");
    setInput("");
    const edited = { ...idea, hashtags: tags };
    update(edited);
    save(edited, create);
  }

  function copyButton(text: string, section: string) {
    return <button type="button" className="icon-btn" aria-label={"Copy " + section}
      title={"Copy " + section} disabled={!text.trim()} onClick={() => copyText(text,notify)}><Copy/></button>;
  }

  return <div className="copy-editor">
    <div className="machine-head">
      <h2>{idea.source === "sample" ? "Sample copy" : "Release copy"}</h2>
      <button className="text-link" onClick={() => copyText(copy,notify)}><Copy/> Copy all</button>
    </div>
    <div className="copy-heading"><span className="label" id="titles-label">YouTube title</span>{copyButton(title,"title")}</div>
    <div className="titles" role="radiogroup" aria-labelledby="titles-label">
      {titles.map((option,i) => <div className="title-option" key={i} data-selected={selected === i}>
        <input type="radio" name="title" value={i} checked={selected === i} aria-label={"Choose title " + (i+1) + ", " + option}
          onChange={() => {setError(""); update({selected:i});}} />
        {i === selected ?
          <label>
            <textarea aria-label="Selected title" maxLength={100} rows={1} value={title}
              onChange={e => {
                const next = [...titles] as Idea["titles"];
                next[i] = e.target.value.replace(/[\r\n]+/g, " ");
                setError("");
                update({titles:next});
              }}/>
            <Pencil/>
          </label> :
          <button tabIndex={-1} onClick={() => {setError(""); update({selected:i});}}>{option || "Edit title"}</button>}
      </div>)}
    </div>
    <div className="copy-heading">
      <label className="label" htmlFor="description">Description</label>
      {copyButton(description,"description")}
    </div>
    <textarea id="description" className="field" value={description} rows={6}
      maxLength={5000} onChange={e => update({description:e.target.value})} />
    <div className="copy-heading">
      <label htmlFor="tag" className="label">Hashtags</label>
      {copyButton(tags.join(" "),"hashtags")}
    </div>
    <div className="tags">
      {hashtags.map(tag => <button type="button" key={tag} aria-label={"Remove " + tag}
        onClick={() => {setError(""); update({hashtags:hashtags.filter(t => t !== tag)});}}>{tag}<X/></button>)}
      <span>
        <input id="tag" placeholder="Add tag" maxLength={59} value={input} onChange={e => {setError(""); setInput(e.target.value);}}
          onKeyDown={e => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add(); } }}/>
        <button aria-label="Add hashtag" type="button" disabled={!input.trim()} onClick={add}><Plus/></button>
      </span>
    </div>
    <div className="copy-actions">
      {error && <p role="alert" className="error-text">{error}</p>}
      <button className="btn btn-secondary" type="button" disabled={saved && !input} onClick={() => submit(false)}>
        {saved && !input ? <><Check/>Saved</> : <><Bookmark/>Save idea</>}
      </button>
      <button className="btn btn-primary" type="button" onClick={() => submit(true)}>Create release <ArrowRight/></button>
    </div>
  </div>;
}
