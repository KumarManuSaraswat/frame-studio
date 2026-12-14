import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { Check, Upload, X } from "lucide-react";
import { ARTWORK } from "@/lib/releases";

const artworkDescriptions: Record<string, string> = {
  "/art/afterlight.webp": "Afterlight, an astronaut facing a setting sun",
  "/art/static-hearts.webp": "Static Hearts, a profile streaked with crimson light",
  "/art/blue-hour.webp": "Blue Hour, a silhouette on the coast at dusk",
  "/art/between-worlds.webp": "Between Worlds, a woman in a sunlit meadow",
  "/art/last-signal.webp": "The Last Signal, a red beacon above a forest",
  "/art/solstice.webp": "Solstice, a vintage car on a desert road",
  "/art/bloom.webp": "Bloom, a close-up of apricot poppies",
};

export function artworkDescription(src: string) {
  return artworkDescriptions[src] || "Uploaded release artwork";
}

export function EditorDialog({ titleId, drawer, onClose, children }: {
  titleId: string;
  drawer?: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    // Opening the editor on a phone should leave room to see the whole release.
    if (!window.matchMedia("(pointer: coarse)").matches) {
      dialog.querySelector<HTMLElement>("[data-initial-focus]")?.focus({ preventScroll: true });
    }
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className={drawer ? "editor-dialog editor-drawer" : "editor-dialog editor-popup"}
      aria-labelledby={titleId}
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => {
        if (event.target !== event.currentTarget) return;
        const box = event.currentTarget.getBoundingClientRect();
        const { clientX: x, clientY: y } = event;
        if (x < box.left || x > box.right || y < box.top || y > box.bottom) onClose();
      }}
    >
      {children}
    </dialog>
  );
}

// Bound the stored image size so one camera photo can't exhaust localStorage.
async function prepareArtwork(file: File) {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
    throw new Error("Choose a JPEG, PNG or WebP file.");
  }
  if (file.size > 12 * 1024 * 1024) throw new Error("Choose an image under 12 MB.");
  const source = document.createElement("img");
  const url = URL.createObjectURL(file);
  try {
    source.src = url;
    await source.decode();
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 1280 / source.naturalWidth, 900 / source.naturalHeight);
    canvas.width = Math.max(1, Math.round(source.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(source.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Image processing is unavailable.");
    context.fillStyle = "#1c1d1b";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(source, 0, 0, canvas.width, canvas.height);
    const output = canvas.toDataURL("image/jpeg", 0.78);
    if (output.length > 600_000) throw new Error("Choose a smaller or less detailed image.");
    return output;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function ArtworkPicker({ artwork, onPick, onClose }: {
  artwork: string;
  onPick: (src: string) => void;
  onClose: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function upload(file: File) {
    setBusy(true);
    setError("");
    try {
      const src = await prepareArtwork(file);
      if (input.current) onPick(src);
    } catch (err) {
      setError(err instanceof Error && !(err instanceof DOMException)
        ? err.message : "Couldn’t read that image. Try another file.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <EditorDialog titleId="artwork-heading" onClose={onClose}>
      <div className="editor-heading">
        <h2 id="artwork-heading">Cover artwork</h2>
        <button type="button" className="icon-btn" aria-label="Close artwork" onClick={onClose}><X /></button>
      </div>
      <div className="editor-gallery">
        {ARTWORK.map(src => (
          <button
            key={src}
            type="button"
            aria-pressed={artwork === src}
            aria-label={artworkDescription(src)}
            onClick={() => onPick(src)}
            disabled={busy}
          >
            <Image src={src} unoptimized alt="" fill />
            {artwork === src && <Check aria-hidden="true" />}
          </button>
        ))}
      </div>
      <input
        ref={input} hidden type="file" accept="image/png,image/jpeg,image/webp"
        onChange={event => {
          const file = event.target.files?.[0];
          if (file) void upload(file);
          event.target.value = "";
        }}
      />
      <button type="button" className="btn btn-dark" disabled={busy} onClick={() => input.current?.click()}>
        <Upload /> {busy ? "Preparing image…" : "Upload artwork"}
      </button>
      <p className="editor-hint">JPEG, PNG or WebP up to 12 MB. Saved in this browser.</p>
      {error && <p className="editor-error" role="alert">{error}</p>}
    </EditorDialog>
  );
}
