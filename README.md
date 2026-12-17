# Lexa — 15 words a day

A simple web app for learning the **2,833 most common English words**, 15 words a day, with **Azerbaijani translations**.

🔗 **Live demo:** https://proglinear.github.io/lexa/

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
- **Sözlərim (My words).** A built-in English → Azerbaijani translator and your own personal dictionary.
  - Type a word or phrase and press `Enter`; the result appears on a card with pronunciation (🔊), **Copy** and **Add to My words**. `Right Shift` + `Enter` saves the last translation straight away.
  - Two engines, switchable next to the language pills: **Google** (free) and **✦ AI** (uses the same API key as Study Friend). Words you have saved are looked up first; MyMemory is the fallback when Google is unavailable.
  - Google shows every meaning grouped by part of speech (with English hints for each sense) and alternative translations for phrases. For NGSL words, Lexa's own hand-picked translation is used as the main one.
  - AI gives a context-aware, natural translation, the main senses by part of speech, two example sentences and a usage tip when it helps.
  - Click meanings to add or remove them, or edit the translation by hand before saving.
  - Search, sort (newest, oldest, A–Z, favourites, longest), star favourites, add words by hand, and group them with date or title **separators** you can drag into place.
  - Export / import your words as a `.json` file in **Settings**. Backups from the old Lexa translator (`dictionary.json` or its export files) can be imported too.
- **Study Friend.** Chat in English with the words you know. Grammar mistakes that matter are marked in red, with the correct version in green and a short explanation in Azerbaijani. Uses your own API key from Claude, OpenAI, Gemini or OpenRouter.
- **Settings.** One field for your API key (provider detected automatically) and an automatic or manual model / effort choice.
- **Progress is saved in your browser.** No account or server needed.
- Light and dark themes (follows your system setting) and a mobile layout.

## Quick start (Docker)

The only requirement is [Docker](https://docs.docker.com/get-docker/).

```bash
git clone https://github.com/ProgLinear/lexa.git
cd lexa
docker build -t lexa .
docker run -d -p 8080:8080 --name lexa lexa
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
| Google Translate (`translate.googleapis.com`), [MyMemory](https://mymemory.translated.net/), or your AI provider | Translations in Sözlərim, called directly from the browser |
| localStorage | Saving progress, word marks, My words, chat and settings |
| Docker + nginx | Serving the static build in a container |
| GitHub Actions + Pages | Automatic deployment |
| [Claude API](https://platform.claude.com/) via [`@anthropic-ai/sdk`](https://github.com/anthropics/anthropic-sdk-typescript); OpenAI, Gemini and OpenRouter via their OpenAI-compatible APIs | Study Friend conversations and grammar corrections |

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
    MyWords.jsx           # Sözlərim: translator and personal dictionary
    Modal.jsx             # Dialog window
    Toast.jsx             # Short notifications
    StudyFriend.jsx       # Study Friend chat with grammar corrections
    Settings.jsx          # API key, model / effort, My words backup
    Explain.jsx           # ✦ word explanation panel on lesson cards
  lib/
    lessons.js            # Splits words into 15-word lessons and chapters
    progress.js           # Read/write localStorage
    mywords.js            # My words: storage, import / export, editing
    translate.js          # Translation: My words → Google → MyMemory
    speak.js              # Pronunciation
    friend.js             # Study Friend prompt
    ai.js                 # AI providers: Claude, OpenAI, Gemini, OpenRouter
    settings.js           # Settings stored in the browser
    explain.js            # Loads word explanations
  data/words.json         # 2,833 words: { en, az, level }
  data/explain/*.txt      # Word explanations, one line per word
```

## Deployment (GitHub Pages)

Every push to `main` runs `.github/workflows/deploy.yml`, which builds the app and publishes it to GitHub Pages. The base path is taken from the repository name automatically, so renaming the repo needs no code changes.

## Study Friend (AI chat)

**Study Friend** is a chat partner that talks with you in simple English, built from the words you have already learned, at a level that grows with your progress. When your message has a grammar mistake that matters in spoken English, the wrong part is highlighted in red and the corrected sentence appears below it in green, with a short explanation in Azerbaijani. Small things like capitalization, punctuation or typos are ignored on purpose.

It works with **your own API key** ("bring your own key") from any of these providers. The provider is detected automatically from the key:

| Provider | Key looks like | Get a key |
|---|---|---|
| Anthropic (Claude) | `sk-ant-…` | [platform.claude.com](https://platform.claude.com/settings/keys) |
| OpenAI (ChatGPT) | `sk-…` / `sk-proj-…` | [platform.openai.com](https://platform.openai.com/api-keys) |
| Google Gemini | `AIza…` | [aistudio.google.com](https://aistudio.google.com/apikey) |
| OpenRouter | `sk-or-…` | [openrouter.ai](https://openrouter.ai/keys) |

1. Open **Tənzimləmələr** (Settings), paste the key into the single field and press **Saxla**. The key is checked first (free: only the model list is requested).
2. **Model / Effort**: by default Lexa picks a fast, inexpensive model for your provider (Claude Haiku 5.5, the newest GPT mini, the newest Gemini Flash, or Claude Haiku via OpenRouter) at low effort. Turn on the switch for **manual mode** to type any model your account offers and choose low / medium / high effort.

How it works and what it costs:

- The browser talks **directly** to the provider's API; Lexa has no server, so the key never passes through anyone else.
- The key is stored only in your browser (`localStorage`). Don't save it on a shared computer, and use **Sil** (Remove) when you're done.
- Usage is billed to your account with that provider. With the automatic choice a message usually costs a small fraction of a cent.
- Your messages, the number of words you've learned and your 60 most recent words are sent to the provider with each request. Nothing else is.

## Good to know

- **Study Friend corrections come from AI** and can occasionally be wrong; switch to manual mode in Settings and pick a stronger model or higher effort if you notice that.
- **Translations in Sözlərim are sent to Google Translate** (or MyMemory if Google fails), or to your AI provider when the ✦ AI engine is on (billed to your key, usually a fraction of a cent). Only the text you type in the translator is sent; nothing else. Saved words stay in your browser.
- **Progress lives only in this browser.** Clearing browser data or opening the app on another device starts from zero; there is no sync.
- **Translations and word explanations were generated with AI** and have not been fully reviewed by hand. Words with many meanings (like `right` or `set`) only list the main 1–3 meanings, and grammar words such as `the` or `of` get an approximate explanation rather than a translation. If you spot a mistake, please open an issue or a pull request.
- **Pronunciation depends on your system.** If no English voice is installed (common on Linux), the 🔊 button may stay silent. It works best in Chrome and Edge.
- **Fonts** are loaded from Google Fonts; without internet the app falls back to system fonts.
- The list contains the 2,809 NGSL words plus 24 number words from the NGSL-S (spoken) list. All other NGSL-S words are already part of the NGSL.

## Security

- **No server, no stored secrets.** The app is static; API keys are typed by each user and kept only in their own browser.
- **Content Security Policy** (added to the production build): scripts load only from the site itself, and network requests may go only to the four AI providers. This limits what any injected script could do with a stored key.
- **No HTML injection.** All text, including AI replies, is rendered by React as plain text (`dangerouslySetInnerHTML` is not used).
- **Docker image** runs nginx as a non-root user, hides the nginx version and sends `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` and `Permissions-Policy` headers.
- **CI** pins GitHub Actions to commit SHAs and doesn't keep the checkout token around.
- Don't save your API key on a shared computer; remove it in Settings when you're done.

## Contributing

Translation fixes go in `src/data/words.json`. Pull requests are welcome.

## License

- **Code:** [MIT](LICENSE)
- **Word lists:** NGSL and NGSL-S by Browne, C., Culligan, B. & Phillips, J., licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). `words.json` (including the translations) is shared under the same license.
