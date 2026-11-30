# Nocturne Atlas

An interactive global art atlas that maps the world's most famous paintings to the cities and museums where they hang.

## Features
- **Interactive Dark Architectural Map**: Built with MapLibre GL JS and OpenFreeMap dark vector tiles (no API key required), centered on Brazil with miniature framed-artwork pins and screen-space decluttering.
- **83 Pre-Loaded Cities & 317 Paintings**: Spanning Europe, the Americas, Asia, Oceania, Africa, and the Middle East, with exact museum coordinates that appear when zooming into a city.
- **Live Wikimedia / Wikidata Expansion**: Click **Load more from Wikimedia** inside any city drawer to fetch additional famous paintings in paginated batches, or search any unlisted city worldwide.
- **Curatorial Drawer & Brushwork Loupe**: Filter a city's collection by museum, inspect full curatorial metadata, and zoom up to 450% into high-resolution artwork canvases.
- **Bilingual (`PT | EN`) & Personal Bucket List**: Switch between Portuguese and English anytime, filter by art era, jump to a random masterpiece, and save paintings locally.

## Getting Started

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```
