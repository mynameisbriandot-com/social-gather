# Social Gather 📸

**Your Instagram year, told as a story — and your data never leaves your browser.**

Social Gather is an Instagram "wrapped": you give it the data export that Instagram lets you download
(the JSON files), and it turns your year into a swipeable story — your top chats, topics, habits,
night-owl hours, a personality type, fun stats and a look ahead at next year.

🔗 **Live site:** (https://preview-onfl--social-gather.amplify.app/)

---

## 🔒 Privacy first

- **No server, no upload.** The export is opened and analysed with JavaScript right inside your browser
  (in a Web Worker). Nothing is sent to any server — there is no server.
- **Gone when you close the tab.** Your messages, likes and stats live only in the page's memory.
  Close or refresh the tab and they are wiped.
- **Tiny notes stay on your device only.** To power the "come back next year" features, the app keeps
  a few small notes in your own browser (`localStorage`): the time-capsule text you write, the
  challenges you pick and which years you've watched. They never leave your device; clear them any time
  with your browser's *Clear site data*.
- **Analytics are optional and off by default.** Only if a Google Analytics ID is configured *and* you
  accept the banner are anonymous event names (like "story started") counted — never your content.

## ✨ What it shows

- Top chats and the people you talk to most
- Topics you watch, like and save
- When you're online (early bird or night owl?)
- A personality type and character for your year
- Comparison with last year, fun facts, and predictions for next year
- Story cards you can save as images and share

## 🚀 How to use it

1. On Instagram, go to **Accounts Centre → Your information and permissions → Export your information** (some phones say *Download your information*).
2. Request your data in **JSON** format (not HTML) and download the `.zip` when Instagram emails you.
3. Open the Social Gather site and drop the zip (or its files) into the page.
4. Watch your story. Close the tab when you're done — everything is cleared.

## 🛠️ Built with

React 19 · TypeScript · Vite · Vitest · zip.js · Web Workers

## 💻 Run it on your computer

1. Install **Node.js 22 LTS or newer** from https://nodejs.org.
2. Open a terminal in this folder and run:
   ```bash
   npm install
   npm run dev
   ```
3. Open the address it prints (usually http://localhost:5173). Stop with `Ctrl + C`.

### Other commands

| Command | What it does |
| --- | --- |
| `npm test` | Runs all tests (15 fake personas, text repair, error messages) |
| `npm run build` | Builds the site into `dist/` |
| `npm run build:single` | Builds the whole app as one offline HTML file in `dist-single/` |
| `npm run preview` | Serves the build locally |
| `npm run fake -- list` | Lists the fake test personas |
| `npm run fake -- curator` | Writes a fake export zip for that persona, to try the app without real data |
| `npm run speed -- path/to/export.zip` | Times how long reading an export takes |
| `npm run population -- 200` | Shows which personality types 200 random fake people get |

Test with your own export without sharing it (prints only counts):
PowerShell `$env:SAMPLE_ZIP="C:\path\to\export.zip"; npm test`

### Optional analytics

Copy `.env.example` to `.env.local` and set `VITE_GA_ID` to your Google Analytics 4 ID.
Without it there is no analytics and no cookie banner.

## 📁 Project structure

```
src/
├── pages/        screens (home, guide)
├── components/   shared pieces (consent banner, feedback box, numbers screen)
├── ingest/       reads the Instagram export (runs in a Web Worker)
├── engine/       numbers, personality, insights, predictions
├── story/        story player, cards, saving a card as an image
├── art/          photos, fonts, torn-paper look, photo credits
├── theme/        colours and design tokens
├── analytics/    Google Analytics, only after consent
└── dev/          fake exports and personas for testing
scripts/          fake / speed / population commands
```

### Yearly update

`src/engine/events.ts` holds next year's events (cricket, F1, space launches, films…), matched to each
person's interests on their device. Once a year, replace the list, update `EVENTS_YEAR` and
`EVENTS_CHECKED`, and run `npm test`.

## 🙏 Credits

The export reader is adapted from [afterscroll](https://github.com/salmanfaraj06/afterscroll) (MIT).
Photos are CC BY 2.0 from Flickr; fonts are SIL Open Font License. Full list in
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Not affiliated with Instagram or Meta.

## 📄 License

[MIT](LICENSE) © 2026 Brian
