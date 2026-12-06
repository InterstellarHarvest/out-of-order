# Storyboard viewer (docs/97)

The storyboard viewer and its QA live only in the canonical public repository:

- Site: https://interstellarharvest.github.io/CYOA-storyboard/tools/storyboard/
- Source: https://github.com/InterstellarHarvest/CYOA-storyboard/tree/main/tools/storyboard

## Run it locally

```
node tools/storyboard/serve.js            # clones the public repo into tools/storyboard/local/ on first run
node tools/storyboard/serve.js --update   # fast-forward that clone to origin/main first
node tools/storyboard/serve.js --from <existing CYOA-storyboard checkout> [--port 8766]
```

Then open http://127.0.0.1:8765/tools/storyboard/ (Artwork Lab: `/tools/prologue-art-lab/`). It is the same static site GitHub Pages serves; a server is required because the viewer fetches the story JSON (file:// cannot). Needs only Node and git.

`tools/storyboard/local/` is git-ignored: a viewing copy, **not** a second source of canon. This repository once kept an editable copy (2026-11-14, docs/85) that could export story JSON, and it broke on every canonical pull, so it was removed on 2026-11-16. Do not commit the clone or edit canon through it.

`story/` here is a generated projection of a pinned public revision. Never edit it in this repository: `node tools/story-sync/sync.js verify` fails on any hand edit. To change the story or art records, edit the public storyboard, then pull a new pinned revision.

The retired copy is still available: `git show 0f42e50:tools/storyboard/index.html`.
