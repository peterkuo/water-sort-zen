# Water Sort

A calm, ad-free color-sorting liquid puzzle for iPhone, iPad, Android phones and tablets, and desktop browsers. Sort every glass tube into a single color—no forced ads between levels, no paywalled extra tubes.

- Planned live URL: `https://peterkuo.github.io/water-sort-zen/` (pending GH publisher deployment)
- Shared directory: `https://peterkuo.github.io/webApps/`

## Features

- **Progressive solvable levels**: 6 handcrafted onboarding levels plus deterministic, solver-verified procedural levels with gentle pacing.
- **Infinite undo**: Undo any move—even an accidental reset.
- **Free extra tubes**: Add up to 2 empty tubes per level without watching an ad.
- **Smart hints**: Built-in A* / best-first hint solver highlights a useful next pour (or alerts you on a dead end).
- **Colorblind-friendly symbols**: Each mineral liquid color carries a distinct geometric symbol (on by default, toggle anytime).
- **Smooth liquid animations & reduced-motion support**: Subtle arc pouring animation with cork-seal completion feedback; respects `prefers-reduced-motion`.
- **Muted-by-default sound**: Optional soft Web Audio feedback, off until you enable it.
- **18 languages**: Automatically follows the browser's primary language (English fallback), or pick a language manually.
- **Keyboard shortcuts**: `1`–`9` select tube · `Z` undo · `H` hint · `R` reset · `Ctrl+S` / `⌘S` save offline HTML.

## Privacy and page views

All progress, best scores, and preferences stay strictly in your browser's `localStorage`. Zero accounts, zero ads, zero external runtime dependencies.

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/water-sort-zen/`. The request uses a fixed title and a random cache buster, excluding URL parameters, fragments, user input, and game actions. Local previews, offline launches, and downloaded HTML files skip counting.

## Updates and offline use

Browser tabs check for a new release when opened or reloaded. An installed home-screen app keeps a separate cached copy and updates only via **? → Check for updates and install**.

With the page focused, use `Ctrl+S`, `⌘S`, or **? → Download offline HTML** to save a standalone fixed-version HTML file that works offline even without a server.

For iPhone and iPad, use Safari's **Share → Add to Home Screen**. For Android phones and tablets, use Chrome's menu **Install** or **Add to Home screen**. Launch once online to cache the app.

## Version history

Open **Help (?) → Version history** while online to open or download earlier published releases in isolated tabs.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

Preview at `http://127.0.0.1:4173/`. All 18 localized directory names are defined in `tools/directory-names.json`.

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
