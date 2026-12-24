# Sunny Tech website

2018 - 2024 websites are [here](https://github.com/Sunny-Tech/website/).

[![Open in StackBlitz](https://developer.stackblitz.com/img/open_in_stackblitz.svg)](https://stackblitz.com/github/Sunny-Tech/SunnyTechWebsite/)
[![Open with CodeSandbox](https://assets.codesandbox.io/github/button-edit-lime.svg)](https://codesandbox.io/p/sandbox/github/Sunny-Tech/SunnyTechWebsite/)
[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/Sunny-Tech/SunnyTechWebsite?devcontainer_path=.devcontainer/basics/devcontainer.json)

## Data

Data are coming from [OpenPlanner.fr](https://openplanner.fr)

## Talk explorer

`/explorer` and the session pages use generated data committed in `src/data/explorer/<year>/`, for the year of `PROGRAM_EDITION`
in `src/og/event.ts`. The site build only reads it, so it needs neither YouTube nor an LLM.

When `PROGRAM_EDITION` moves to a new edition, the explorer shows its talks with search and filters from their descriptions.
Themes, map, key moments and transcripts appear once the data below is generated, after the replays are online.

To regenerate it, install `yt-dlp`, fill the `LLM_*` variables in `.env` (any OpenAI-compatible endpoint that supports JSON
schemas), then run in order:

1. `npm run explorer:transcripts` downloads the French captions of the replays.
2. `npm run explorer:analyze` writes `talks.json`: summaries, key points and moments. A moment is kept only if its quote is in
   the transcript. Talks already in the file are skipped, because the file holds manual corrections, unless a transcript arrived since;
   pass session ids to redo them.
3. `npm run explorer:factcheck` compares the sheets with the transcripts and lists doubtful claims in
   `.explorer-cache/<year>/factcheck.json`, to review by hand.
4. `npm run explorer:themes` and `npm run explorer:links` overwrite `themes.json` and `links.json`, manual corrections included.

## Contributing

```sh
git clone git@github.com:Sunny-Tech/SunnyTechWebsite.git
cd SunnyTechWebsite
nvm use
npm install
npm run start
```

### 🚀 Project Structure

Inside of your Astro project, you'll see the following folders and files:

```text
/
├── public/
│   └── favicon.svg
├── src/
│   ├── components/
│   │   └── Card.astro
│   ├── layouts/
│   │   └── Layout.astro
│   └── pages/
│       └── index.astro
└── package.json
```

Astro looks for `.astro` or `.md` files in the `src/pages/` directory. Each page is exposed as a route based on its file name.

There's nothing special about `src/components/`, but that's where we like to put any Astro/React/Vue/Svelte/Preact components.

Any static assets, like images, can be placed in the `public/` directory.

### 🧞 Commands

All commands are run from the root of the project, from a terminal:

| Command                   | Action                                           |
| :------------------------ | :----------------------------------------------- |
| `npm install`             | Installs dependencies                            |
| `npm run dev`             | Starts local dev server at `localhost:4321`      |
| `npm run build`           | Build your production site to `./dist/`          |
| `npm run preview`         | Preview your build locally, before deploying     |
| `npm run astro ...`       | Run CLI commands like `astro add`, `astro check` |
| `npm run astro -- --help` | Get help using the Astro CLI                     |

### 👀 Want to learn more?

Feel free to check [our documentation](https://docs.astro.build) or jump into our [Discord server](https://astro.build/chat).
