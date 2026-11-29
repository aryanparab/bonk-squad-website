# Bonk Squad

Game website and playable Unity WebGL build.

Live: https://aryanparab.github.io/bonk-squad-website/

## Develop

```sh
npm ci
npm run dev
```

## Build for GitHub Pages

```sh
npm run build -- --base=/bonk-squad-website/
```

Source lives on `main`; GitHub Pages serves the compiled output from `gh-pages`. Publish the contents of `dist/` to `gh-pages` after rebuilding.
