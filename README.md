# FRAME

**From first idea to final release.**

[Open FRAME](https://frame-studio-delta.vercel.app) · [Try Gemini](https://frame-studio-delta.vercel.app/#idea-machine) · [Walkthrough (1:51, MP4)](https://cdn.jsdelivr.net/gh/KumarManuSaraswat/frame-studio@cec543e4c5bc0b2ee2c6fcdbba14141c5df7ea88/docs/FRAME-walkthrough.mp4) · [Chapter guide](docs/walkthrough.md) · [Mobile preview](#mobile-preview)

FRAME helps film and music producers turn a rough concept into YouTube copy and carry it into a release plan without retyping it. **Gemini is live in the [Idea Machine](https://frame-studio-delta.vercel.app/#idea-machine).** Enter a concept and choose **Generate copy** to get three titles, a description and hashtags. The hosted app uses a server-side key, so visitors can try it without their own.

## [Watch the walkthrough](https://cdn.jsdelivr.net/gh/KumarManuSaraswat/frame-studio@cec543e4c5bc0b2ee2c6fcdbba14141c5df7ea88/docs/FRAME-walkthrough.mp4)

Both projects use live Gemini responses from the deployed app. The [recording on GitHub](docs/FRAME-walkthrough.mp4) includes on-screen captions and shortens the generation waits.

| Start | Project | What to watch for |
| --- | --- | --- |
| [0:00](https://cdn.jsdelivr.net/gh/KumarManuSaraswat/frame-studio@cec543e4c5bc0b2ee2c6fcdbba14141c5df7ea88/docs/FRAME-walkthrough.mp4#t=0) | *The Borrowed Bell* · Desktop | Generate and edit a short film’s copy, save the idea, schedule the film and resolve a missing checklist item before publishing. |
| [1:03](https://cdn.jsdelivr.net/gh/KumarManuSaraswat/frame-studio@cec543e4c5bc0b2ee2c6fcdbba14141c5df7ea88/docs/FRAME-walkthrough.mp4#t=63) | *Midnight Ferry* · Mobile (390px) | Generate fresh copy for a song, choose a title, schedule the release, finish the checklist and reopen the published song in Archive. |

![FRAME studio overview with Afterlight and its preparation checklist](docs/overview.jpg)

## Try the workflow

1. Open **Idea Machine**. Enter a brief or choose **Try example**. Select a content type and up to three tones. Choose **Generate copy**.
2. Compare the titles, revise the description and adjust the hashtags. Copy individual sections or the full set. **Save idea** keeps the alternatives for later.
3. Choose **Create release** to bring the selected copy and original brief into the editor. Pick a cover, date and platforms. Set the status to **Scheduled**, check off completed tasks and save.
4. Find the release by title or status. Finish the checklist and mark the release **Published** to move it into **Archive**. FRAME records the date and leaves posting to each platform to you.

![The Idea Machine showing a short film brief alongside Gemini’s three titles, description and hashtags for The Borrowed Bell](docs/idea-machine.jpg)

## Mobile preview

Use the bottom tabs to move between views. In the Idea Machine, **View copy** jumps to a saved draft’s results. **Save idea** and **Create release** stay within reach as you read. In Releases and Archive, switch from covers to a compact list to compare dates and readiness.

<p>
  <a href="docs/phone.jpg"><img src="docs/phone.jpg" width="24%" alt="Studio overview with the next release and its task count"></a>
  <a href="docs/phone-idea.jpg"><img src="docs/phone-idea.jpg" width="24%" alt="Idea Machine with a short film brief and tone choices"></a>
  <a href="docs/phone-list.jpg"><img src="docs/phone-list.jpg" width="24%" alt="Compact list of upcoming releases with cover art and progress"></a>
  <a href="docs/phone-editor.jpg"><img src="docs/phone-editor.jpg" width="24%" alt="Full-screen editor with the release schedule and checklist"></a>
</p>

## Local development

Use Node.js 24 and npm. To explore the workflow locally without a key, choose **Open sample** for the prewritten *Dead Air* example. FRAME keeps this separate from live results and shows an error if generation fails.

```sh
git clone https://github.com/KumarManuSaraswat/frame-studio.git
cd frame-studio
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). For live generation, copy [`.env.example`](.env.example) to `.env.local`, set `GEMINI_API_KEY` from [Google AI Studio](https://aistudio.google.com/apikey), then restart the server. The optional `GEMINI_MODEL` defaults to [gemini-3.5-flash-lite](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite). Keep these variables server-side.

`POST /api/generate` validates the brief, requests structured JSON and checks the three distinct titles, description and hashtags before returning them. Only the brief is sent to Gemini. The server limits request size and duration and returns actionable errors. Its burst limit is local to each server instance. Configure provider quotas before exposing a key on a public deployment.

| Command | Purpose |
| --- | --- |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript |
| `npm test` | Release rules and API tests with mocked provider responses |
| `npm run test:e2e` | Chrome workflow checks from 320px to 1440px, including touch and landscape |
| `npm run build` | Production build |
| `npm start` | Serve the production build |

The Playwright tests use local Chrome by default. Set `BROWSER_CHANNEL=msedge` to use Edge. The [recorded walkthrough](docs/walkthrough.md) also checks the live workflow by following the chosen copy from generation through Archive.

## Deploy on Vercel

Import the repository as a Next.js project and keep the default build settings. Add `GEMINI_API_KEY` in the project’s [environment variables](https://vercel.com/docs/environment-variables/managing-environment-variables) for Production, then deploy. Redeploy after changing the key. A linked checkout can also deploy with `npx vercel --prod`. The API route needs a server runtime.

## Design and implementation

The first design decision was to keep the creative brief attached to the release. The second was to separate **status** from **readiness**. A film can be scheduled while credits are still missing. Four of six tasks gives 67% readiness. Marking unfinished work Ready or Published lists the exact gaps and offers a choice to review or proceed.

Next.js App Router, React, TypeScript, Tailwind CSS, custom CSS and Lucide power the interface. Newsreader anchors editorial headings, Geist handles controls and Geist Mono marks dates. The warm canvas keeps attention on the artwork. On phones the brief and results stack, navigation moves to the bottom and the editor fills the screen.

Development used Codex for implementation and review, Imagegen for [seven original covers](docs/artwork.md), and Playwright for interaction tests and screenshots. The shared model and browser store came first, followed by generation, the release handoff and responsive testing.

## Limits and next steps

- Seven fictional releases and three example ideas are seeded relative to the first visit. Versioned localStorage keeps saved changes in this browser and origin. Clearing site data removes them. There is no account, cloud backup or device sync.
- Uploaded artwork is compressed in the browser and counts toward its storage quota. The editor warns if a save fails.
- A future version could add portable project backups and shared review links.
