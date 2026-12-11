# Lexa — 15 words a day

A simple web app for learning the **2,833 most common English words**, 15 words a day, with **Azerbaijani translations**.

🔗 **Live demo:** https://proglinear.github.io/lexa-ngsl/

## Why Lexa?

The word list is based on the [NGSL (New General Service List)](https://www.newgeneralservicelist.com/). Its ~2,800 words cover about **92% of everyday English text**. The words are ordered by frequency, so you learn the most useful ones first.

The idea is simple: **one small step every day**. 15 words take about 15–20 minutes, and at that pace you finish the whole list in roughly 6 months.

> Of course, nobody requires you to learn only 15 words a day. The "day" here is just a target: you can complete as many lessons as you like, whenever you like.

## Features

- **Learning path.** A timeline of 189 lessons ("days"). Finished lessons turn green and the next one unlocks right away, with no waiting until tomorrow.
- **Flashcards.** Each card shows the word, plays its pronunciation (🔊) and reveals the translation. Fully keyboard-friendly.
- **Word explanations.** One click on ✦ shows a word's main meanings, example sentences and a usage tip in Azerbaijani (prepared in advance; currently the first 150 words).
- **Dictionary.** Every word in one searchable, filterable list.
  - Double-click a word to mark it as **read**.
  - Right-click it (or use the bookmark on a lesson card) to add it to your **to-learn** list.
- **Study Friend.** Chat in English with the words you know. Grammar mistakes that matter are marked in red, with the correct version in green and a short explanation in Azerbaijani. Uses your own Claude API key.
- **Settings.** Add your Anthropic API key and choose the model and effort level for Study Friend.
- **Progress is saved in your browser.** No account or server needed.
- Light and dark themes (follows your system setting) and a mobile layout.

## Quick start (Docker)

The only requirement is [Docker](https://docs.docker.com/get-docker/).

```bash
git clone https://github.com/ProgLinear/lexa-ngsl.git
cd lexa-ngsl
docker build -t lexa .
docker run -d -p 8080:80 --name lexa lexa
```

Then open **http://localhost:8080** in your browser.

To stop and remove the container:

```bash
docker stop lexa && docker rm lexa
```

## Local development (Node.js)

Requirements: Node.js 20+ and npm.

```bash
npm install
npm run dev        # http://localhost:5173 (hot reload)
npm run build      # production build → dist/
npm run preview    # preview the production build locally
```

## Keyboard shortcuts (lesson screen)

| Key | Action |
|---|---|
| `Space` / `Enter` / `→` | Reveal translation, then go to the next word |
| `←` | Previous word |
| `Esc` | Close the lesson |

## Tech stack

| Technology | Used for |
|---|---|
| [React 19](https://react.dev/) | UI components |
| [Vite 7](https://vite.dev/) | Dev server and build |
| [canvas-confetti](https://github.com/catdad/canvas-confetti) | Confetti when a lesson is finished |
| Web Speech API | Pronunciation (the browser's built-in voices) |
| localStorage | Saving progress, word marks, chat and settings |
| Docker + nginx | Serving the static build in a container |
| GitHub Actions + Pages | Automatic deployment |
| [Claude API](https://platform.claude.com/) via [`@anthropic-ai/sdk`](https://github.com/anthropics/anthropic-sdk-typescript) | Study Friend conversations and grammar corrections |

No UI library or CSS framework: just plain CSS.

## Project structure

```
src/
  App.jsx                 # Pages and app state
  components/
    Sidebar.jsx           # Left panel: logo, navigation, progress
    Path.jsx              # Learning path (timeline)
    Lesson.jsx            # Flashcards and the completion screen
    Dictionary.jsx        # Dictionary, filters, right-click menu
    StudyFriend.jsx       # Study Friend chat with grammar corrections
    Settings.jsx          # API key, model and effort settings
    Explain.jsx           # ✦ word explanation panel on lesson cards
  lib/
    lessons.js            # Splits words into 15-word lessons and chapters
    progress.js           # Read/write localStorage
    speak.js              # Pronunciation
    friend.js             # Study Friend prompt and Claude API call
    settings.js           # Settings stored in the browser
    explain.js            # Loads word explanations
  data/words.json         # 2,833 words: { en, az, level }
  data/explain/*.txt      # Word explanations, one line per word
```

## Deployment (GitHub Pages)

Every push to `main` runs `.github/workflows/deploy.yml`, which builds the app and publishes it to GitHub Pages. The base path is taken from the repository name automatically, so renaming the repo needs no code changes.

## Study Friend (AI chat)

**Study Friend** is a chat partner that talks with you in simple English, built from the words you have already learned, at a level that grows with your progress. When your message has a grammar mistake that matters in spoken English, the wrong part is highlighted in red and the corrected sentence appears below it in green, with a short explanation in Azerbaijani. Small things like capitalization, punctuation or typos are ignored on purpose.

It runs on the [Claude API](https://platform.claude.com/) with **your own API key** ("bring your own key"):

1. Create an API key at [platform.claude.com](https://platform.claude.com/settings/keys) (a Claude Console account, separate from claude.ai) and add credit to it.
2. Open **Tənzimləmələr** (Settings) in the app, paste the key and press **Yoxla və saxla**. The key is checked with a tiny request before it is saved.
3. Optionally pick the model (default: Claude Haiku 5.5, the cheapest) and effort level (default: low).

How it works and what it costs:

- The browser talks **directly** to `api.anthropic.com`; Lexa has no server, so the key never passes through anyone else.
- The key is stored only in your browser (`localStorage`). Don't save it on a shared computer, and use **Sil** (Remove) when you're done.
- Usage is billed to your Anthropic account. With Haiku 5.5 at low effort a message costs a small fraction of a cent.
- Your messages, the number of words you've learned and your 60 most recent words are sent to Anthropic with each request. Nothing else is.

## Good to know

- **Study Friend corrections come from AI** and can occasionally be wrong; switch to a stronger model or medium effort in Settings if you notice that.
- **Progress lives only in this browser.** Clearing browser data or opening the app on another device starts from zero; there is no sync.
- **Translations and word explanations were generated with AI** and have not been fully reviewed by hand. Words with many meanings (like `right` or `set`) only list the main 1–3 meanings, and grammar words such as `the` or `of` get an approximate explanation rather than a translation. If you spot a mistake, please open an issue or a pull request.
- **Pronunciation depends on your system.** If no English voice is installed (common on Linux), the 🔊 button may stay silent. It works best in Chrome and Edge.
- **Fonts** are loaded from Google Fonts; without internet the app falls back to system fonts.
- The list contains the 2,809 NGSL words plus 24 number words from the NGSL-S (spoken) list. All other NGSL-S words are already part of the NGSL.

## Contributing

Translation fixes go in `src/data/words.json`. Pull requests are welcome.

## License

- **Code:** [MIT](LICENSE)
- **Word lists:** NGSL and NGSL-S by Browne, C., Culligan, B. & Phillips, J., licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). `words.json` (including the translations) is shared under the same license.
