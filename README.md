# UNKEPT

An original anime-style action adventure that runs in the browser. A promise is a red thread, and a broken one becomes a monster. You are Iori Hasami, and you cut the promises that nobody can keep.

**Early build.** The prologue and Chapters 1 and 2 are playable, plus free roaming and practice duels. The chapters are being added one at a time.

**Play it:** https://the-last-lamplighter-snowy.vercel.app

![Iori looking down on the town of Lowhem](vale/art/wide.webp)

## What's inside

- **`vale/`**: the main game, with the story, combat, gliding, and physics for cloth, hair and objects.
- **`highmere/`**: the practice duel, a one-on-one fight between Iori and Sayo Kurogane.

The characters, world, story, music and sound are original. Shapes, textures and audio are made in code; there are no imported models.

## Run it on your computer

You need [Node.js](https://nodejs.org) and Python.

```
npm install
npm run build
python -m http.server 8767 --bind 127.0.0.1 --directory dist
```

Then open http://localhost:8767. A reasonably good graphics chip helps. If your laptop has two, set your browser to High performance in Windows under Settings, System, Display, Graphics.

## Controls

| Key | Action |
|---|---|
| W A S D, mouse | Move, look |
| Shift | Run, then sprint |
| Space | Jump, hold to glide |
| Click or J, right click or K | Attack, slam |
| Q, C, E | Dodge, block, throw the cord |
| R | Matsu's lantern |
| V | Swear a Vow (from Chapter 2) |
| F | Talk or use |
| M | Map and graphics settings |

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
