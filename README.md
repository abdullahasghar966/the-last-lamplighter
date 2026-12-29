# The Last Lamplighter

An original open-world fantasy adventure that runs in the browser. You are Toren Vale, the last lamplighter. Roam a living valley, fight the Gloam, help the townsfolk and relight three lost beacons.

**Play it:** https://the-last-lamplighter-snowy.vercel.app

![Toren Vale looking down on the town of Lanternrest](vale/art/wide.webp)

## What's inside

- **`vale/`**: the open world, with a five-chapter story, eight side quests, combat, gliding, and physics for cloth, hair and objects.
- **`highmere/`**: Duel at Highmere, a one-on-one fight between Toren and his rival, Ilva Corrin.

The characters, world, story, music and sound are original. Shapes, textures and audio are made in code; there are no imported models.

## Run it on your computer

You need [Node.js](https://nodejs.org) and Python.

```
npm install
npm run build
python -m http.server 8767 --bind 127.0.0.1 --directory dist
```

Then open http://localhost:8767. A reasonably good graphics chip helps.

## Controls

| Key | Action |
|---|---|
| W A S D, mouse | Move, look |
| Shift | Run, then surf on light |
| Space | Jump, hold to glide |
| Click or J, right click or K | Attack, slam |
| Q, C, E | Dodge, block, light spell |
| F | Talk or use |
| M | Map, journal and graphics settings |

## Going live

Vercel builds and publishes every push to `main`. To make each commit push itself, turn on the hooks once after cloning:

```
git config core.hooksPath .githooks
```

Each commit is also scanned for secrets first if [gitleaks](https://github.com/gitleaks/gitleaks) is installed.

## Changing shapes or textures

The build ships ready-made shapes in `art/shapes.pak`. After editing the sculpting or texture code, record them again with `tools/record.mjs` (it needs `puppeteer-core` and Chrome).

## Credits

Built with [three.js](https://threejs.org) (MIT License). Fonts: Alegreya, Alegreya Sans and Grenze (SIL Open Font License).
