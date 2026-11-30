import type { ArtCity, ArtEra, MuseumLocation, Painting } from '../types';

interface SparqlBinding {
  painting?: { value: string };
  paintingLabel?: { value: string };
  artistLabel?: { value: string };
  museum?: { value: string };
  museumLabel?: { value: string };
  museumCoord?: { value: string };
  image?: { value: string };
  inception?: { value: string };
  movementLabel?: { value: string };
  cityLabel?: { value: string };
  countryLabel?: { value: string };
  cityCoord?: { value: string };
}

const cityQidCache = new Map<string, string>();

function parseWktPoint(wkt?: string): { lat: number; lng: number } | null {
  if (!wkt) return null;
  const match = wkt.match(/Point\(([-\d.]+)\s+([-\d.]+)\)/i);
  if (!match) return null;
  const lng = Number(match[1]);
  const lat = Number(match[2]);
  if (Number.isNaN(lat) || Number.isNaN(lng)) return null;
  return { lat, lng };
}

function inferEra(yearStr: string, movementLabel?: string): ArtEra {
  const m = (movementLabel ?? '').toLowerCase();
  if (m.includes('ukiyo') || m.includes('edo') || m.includes('ink wash') || m.includes('shan shui')) return 'East Asian';
  if (m.includes('impressionis') && !m.includes('post')) return 'Impressionism';
  if (m.includes('post-impression') || m.includes('pointill')) return 'Post-Impressionism';
  if (m.includes('baroque') || m.includes('dutch golden') || m.includes('rococo')) return 'Baroque';
  if (m.includes('renaissance') || m.includes('manneris') || m.includes('gothic')) return 'Renaissance';
  if (m.includes('romantic') || m.includes('neoclassic') || m.includes('realism')) return 'Romanticism';
  if (m.includes('modern') || m.includes('cubis') || m.includes('surreal') || m.includes('abstract') || m.includes('expression')) {
    return 'Modern';
  }
  const year = parseInt(yearStr, 10);
  if (!Number.isNaN(year)) {
    if (year < 1600) return 'Renaissance';
    if (year < 1760) return 'Baroque';
    if (year < 1860) return 'Romanticism';
    if (year < 1888) return 'Impressionism';
    if (year < 1906) return 'Post-Impressionism';
  }
  return 'Modern';
}

function filenameFromCommonsUrl(rawUrl: string): string | null {
  const m = rawUrl.match(/Special:FilePath\/(.+)$/i);
  if (!m) return null;
  try {
    return decodeURIComponent(m[1]).replace(/ /g, '_');
  } catch {
    return m[1].replace(/ /g, '_');
  }
}

/**
 * Resolve direct upload.wikimedia.org CDN URLs in a single CORS-enabled batch API call
 * so dynamically loaded paintings never hit Special:FilePath 429 rate limits.
 */
async function resolveCommonsThumbnails(
  filenames: string[]
): Promise<Map<string, { thumb: string; full: string }>> {
  const result = new Map<string, { thumb: string; full: string }>();
  if (filenames.length === 0) return result;

  for (let i = 0; i < filenames.length; i += 35) {
    const batch = filenames.slice(i, i + 35);
    const u = new URL('https://commons.wikimedia.org/w/api.php');
    u.searchParams.set('action', 'query');
    u.searchParams.set('format', 'json');
    u.searchParams.set('origin', '*');
    u.searchParams.set('titles', batch.map((f) => `File:${f}`).join('|'));
    u.searchParams.set('prop', 'imageinfo');
    u.searchParams.set('iiprop', 'url');
    u.searchParams.set('iiurlwidth', '500');

    try {
      const res = await fetch(u.toString());
      if (!res.ok) continue;
      const data = (await res.json()) as {
        query?: {
          normalized?: Array<{ from: string; to: string }>;
          pages?: Record<string, { title: string; imageinfo?: Array<{ url: string; thumburl?: string }> }>;
        };
      };
      const norm = new Map<string, string>();
      for (const n of data.query?.normalized ?? []) {
        norm.set(n.to, n.from.replace(/^File:/, ''));
      }
      for (const page of Object.values(data.query?.pages ?? {})) {
        const info = page.imageinfo?.[0];
        if (!info) continue;
        const orig = norm.get(page.title) ?? page.title.replace(/^File:/, '').replace(/ /g, '_');
        const entry = { thumb: info.thumburl ?? info.url, full: info.url };
        result.set(orig, entry);
        result.set(orig.replace(/ /g, '_'), entry);
      }
    } catch {
      // Fallback gracefully if batch imageinfo fails
    }
  }

  return result;
}

async function resolveCityQid(cityQuery: string): Promise<{ qid: string; label: string } | null> {
  const key = cityQuery.trim().toLowerCase();
  if (cityQidCache.has(key)) {
    return { qid: cityQidCache.get(key)!, label: cityQuery.trim() };
  }

  const searchUrl = new URL('https://www.wikidata.org/w/api.php');
  searchUrl.searchParams.set('action', 'wbsearchentities');
  searchUrl.searchParams.set('search', cityQuery.trim());
  searchUrl.searchParams.set('language', 'en');
  searchUrl.searchParams.set('format', 'json');
  searchUrl.searchParams.set('type', 'item');
  searchUrl.searchParams.set('limit', '6');
  searchUrl.searchParams.set('origin', '*');

  const searchRes = await fetch(searchUrl.toString());
  if (!searchRes.ok) {
    throw new Error('Wikidata search request failed.');
  }
  const searchData = (await searchRes.json()) as {
    search?: Array<{ id: string; label: string; description?: string }>;
  };

  const candidates = searchData.search ?? [];
  if (candidates.length === 0) return null;

  const cityCandidate =
    candidates.find((c) =>
      /\b(city|capital|municipality|town|metropolis|commune|city-state)\b/i.test(c.description ?? '')
    ) ?? candidates[0];

  cityQidCache.set(key, cityCandidate.id);
  return { qid: cityCandidate.id, label: cityCandidate.label };
}

export async function lookupCityPaintingsFromWikidata(
  cityQuery: string,
  locale: 'pt' | 'en' = 'pt'
): Promise<ArtCity | null> {
  const trimmed = cityQuery.trim();
  if (trimmed.length < 2) return null;

  const resolved = await resolveCityQid(trimmed);
  if (!resolved) return null;

  const langParam = locale === 'pt' ? 'pt,en' : 'en';
  const sparql = `
SELECT DISTINCT ?painting ?paintingLabel ?artistLabel ?museum ?museumLabel ?museumCoord ?image ?inception ?movementLabel ?cityLabel ?countryLabel ?cityCoord WHERE {
  VALUES ?city { wd:${resolved.qid} }
  ?city wdt:P625 ?cityCoord .
  OPTIONAL { ?city wdt:P17 ?country . }
  ?museum wdt:P131* ?city .
  ?painting wdt:P31 wd:Q3305213 ;
            wdt:P195 ?museum ;
            wdt:P18 ?image ;
            wikibase:sitelinks ?sitelinks .
  OPTIONAL { ?painting wdt:P170 ?artist . }
  OPTIONAL { ?painting wdt:P571 ?inception . }
  OPTIONAL { ?painting wdt:P135 ?movement . }
  OPTIONAL { ?museum wdt:P625 ?museumCoord . }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "${langParam}". }
}
ORDER BY DESC(?sitelinks)
LIMIT 16
`.trim();

  const sparqlUrl = new URL('https://query.wikidata.org/sparql');
  sparqlUrl.searchParams.set('query', sparql);
  sparqlUrl.searchParams.set('format', 'json');

  const sparqlRes = await fetch(sparqlUrl.toString(), {
    headers: { Accept: 'application/sparql-results+json' }
  });
  if (!sparqlRes.ok) {
    throw new Error('Wikidata SPARQL query failed.');
  }
  const sparqlJson = (await sparqlRes.json()) as {
    results?: { bindings?: SparqlBinding[] };
  };

  const bindings = sparqlJson.results?.bindings ?? [];
  if (bindings.length === 0) return null;

  const first = bindings[0];
  const cityCoord = parseWktPoint(first.cityCoord?.value);
  if (!cityCoord) return null;

  const filenames: string[] = [];
  for (const row of bindings) {
    const f = row.image?.value ? filenameFromCommonsUrl(row.image.value) : null;
    if (f && !/\.(pdf|djvu|svg|tif|tiff)$/i.test(f)) filenames.push(f);
  }
  const cdnMap = await resolveCommonsThumbnails(Array.from(new Set(filenames)));

  const museumsMap = new Map<string, MuseumLocation>();
  const paintingsMap = new Map<string, Painting>();

  for (const row of bindings) {
    const pUri = row.painting?.value;
    const title = row.paintingLabel?.value;
    const rawImage = row.image?.value;
    if (!pUri || !title || !rawImage || /^Q\d+$/.test(title)) continue;

    const fname = filenameFromCommonsUrl(rawImage);
    if (!fname || /\.(pdf|djvu|svg|tif|tiff)$/i.test(fname)) continue;
    const cdn = cdnMap.get(fname);

    const paintingId = `wd-${pUri.split('/').pop()}`;
    if (paintingsMap.has(paintingId)) continue;

    const museumUri = row.museum?.value ?? 'unknown-museum';
    const museumId = `wd-m-${museumUri.split('/').pop()}`;
    const museumName = row.museumLabel?.value ?? 'Local Collection';
    const mCoord = parseWktPoint(row.museumCoord?.value) ?? cityCoord;

    if (!museumsMap.has(museumId)) {
      museumsMap.set(museumId, {
        id: museumId,
        name: museumName,
        lat: mCoord.lat,
        lng: mCoord.lng
      });
    }

    const inceptionRaw = row.inception?.value ?? '';
    const yearMatch = inceptionRaw.match(/^(-?\d{3,4})/);
    const year = yearMatch ? yearMatch[1] : 'Historical';
    const movement =
      row.movementLabel?.value && !/^Q\d+$/.test(row.movementLabel.value)
        ? row.movementLabel.value
        : 'Historical Painting';

    paintingsMap.set(paintingId, {
      id: paintingId,
      title,
      artist:
        row.artistLabel?.value && !/^Q\d+$/.test(row.artistLabel.value)
          ? row.artistLabel.value
          : 'Unknown Artist',
      year,
      era: inferEra(year, movement),
      movement,
      museumId,
      museumName,
      dimensions: 'See collection record',
      medium: 'Painting',
      imageUrl: cdn?.thumb ?? rawImage.replace(/^http:\/\//i, 'https://'),
      fullImageUrl: cdn?.full,
      story: `Cataloged in ${museumName} (${first.cityLabel?.value ?? resolved.label}). Loaded live from Wikimedia Commons and Wikidata.`,
      isSignature: paintingsMap.size === 0
    });

    if (paintingsMap.size >= 10) break;
  }

  const paintings = Array.from(paintingsMap.values());
  if (paintings.length === 0) return null;

  const cityName = first.cityLabel?.value ?? resolved.label;
  const countryName = first.countryLabel?.value ?? 'World';

  return {
    id: `wd-city-${resolved.qid}`,
    name: cityName,
    country: countryName,
    region: 'Live Discovery',
    lat: cityCoord.lat,
    lng: cityCoord.lng,
    summary: `Live museum collection lookup for ${cityName}, ranked by global art-historical prominence on Wikimedia.`,
    museums: Array.from(museumsMap.values()),
    paintings,
    source: 'wikidata'
  };
}

export interface LoadMoreResult {
  newPaintings: Painting[];
  newMuseums: MuseumLocation[];
  nextOffset: number;
  hasMore: boolean;
}

/**
 * Load additional famous paintings housed in any city (curated or live) from Wikimedia Commons / Wikidata.
 */
export async function loadMoreCityPaintingsFromWikimedia(
  city: ArtCity,
  offset: number = 0,
  locale: 'pt' | 'en' = 'pt'
): Promise<LoadMoreResult> {
  const qidMatch = city.id.match(/^wd-city-(Q\d+)$/);
  let cityQid = qidMatch ? qidMatch[1] : null;

  if (!cityQid) {
    const resolved = await resolveCityQid(`${city.name} ${city.country}`);
    const fallback = resolved ?? (await resolveCityQid(city.name));
    cityQid = fallback?.qid ?? null;
  }

  if (!cityQid) {
    return { newPaintings: [], newMuseums: [], nextOffset: offset, hasMore: false };
  }

  const pageSize = 18;
  const langParam = locale === 'pt' ? 'pt,en' : 'en';
  const sparql = `
SELECT DISTINCT ?painting ?paintingLabel ?artistLabel ?museum ?museumLabel ?museumCoord ?image ?inception ?movementLabel WHERE {
  ?museum wdt:P131* wd:${cityQid} .
  ?painting wdt:P31 wd:Q3305213 ;
            wdt:P195 ?museum ;
            wdt:P18 ?image ;
            wikibase:sitelinks ?sitelinks .
  OPTIONAL { ?painting wdt:P170 ?artist . }
  OPTIONAL { ?painting wdt:P571 ?inception . }
  OPTIONAL { ?painting wdt:P135 ?movement . }
  OPTIONAL { ?museum wdt:P625 ?museumCoord . }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "${langParam}". }
}
ORDER BY DESC(?sitelinks)
LIMIT ${pageSize}
OFFSET ${offset}
`.trim();

  const sparqlUrl = new URL('https://query.wikidata.org/sparql');
  sparqlUrl.searchParams.set('query', sparql);
  sparqlUrl.searchParams.set('format', 'json');

  const res = await fetch(sparqlUrl.toString(), {
    headers: { Accept: 'application/sparql-results+json' }
  });
  if (!res.ok) {
    throw new Error('Could not reach Wikidata for additional paintings.');
  }
  const json = (await res.json()) as {
    results?: { bindings?: SparqlBinding[] };
  };

  const bindings = json.results?.bindings ?? [];
  if (bindings.length === 0) {
    return { newPaintings: [], newMuseums: [], nextOffset: offset, hasMore: false };
  }

  const existingTitles = new Set(
    city.paintings.map((p) => p.title.trim().toLowerCase())
  );
  const existingIds = new Set(city.paintings.map((p) => p.id));
  const existingMuseumByName = new Map(
    city.museums.map((m) => [m.name.trim().toLowerCase(), m])
  );

  const filenames: string[] = [];
  for (const row of bindings) {
    const f = row.image?.value ? filenameFromCommonsUrl(row.image.value) : null;
    if (f && !/\.(pdf|djvu|svg|tif|tiff)$/i.test(f)) filenames.push(f);
  }
  const cdnMap = await resolveCommonsThumbnails(Array.from(new Set(filenames)));

  const newPaintings: Painting[] = [];
  const newMuseumsMap = new Map<string, MuseumLocation>();

  for (const row of bindings) {
    const pUri = row.painting?.value;
    const title = row.paintingLabel?.value;
    const rawImage = row.image?.value;
    if (!pUri || !title || !rawImage || /^Q\d+$/.test(title)) continue;

    const normTitle = title.trim().toLowerCase();
    const pQid = pUri.split('/').pop() ?? '';
    const paintingId = `wd-${pQid}`;
    if (existingTitles.has(normTitle) || existingIds.has(paintingId)) continue;

    const fname = filenameFromCommonsUrl(rawImage);
    if (!fname || /\.(pdf|djvu|svg|tif|tiff)$/i.test(fname)) continue;
    const cdn = cdnMap.get(fname);

    const museumName =
      row.museumLabel?.value && !/^Q\d+$/.test(row.museumLabel.value)
        ? row.museumLabel.value
        : `${city.name} Collection`;
    const existingMuseum = existingMuseumByName.get(museumName.trim().toLowerCase());
    const museumUri = row.museum?.value ?? museumName;
    const museumId = existingMuseum?.id ?? `wd-m-${museumUri.split('/').pop()}`;

    if (!existingMuseum && !newMuseumsMap.has(museumId)) {
      const mCoord = parseWktPoint(row.museumCoord?.value) ?? { lat: city.lat, lng: city.lng };
      newMuseumsMap.set(museumId, {
        id: museumId,
        name: museumName,
        lat: mCoord.lat,
        lng: mCoord.lng
      });
    }

    const yearMatch = (row.inception?.value ?? '').match(/^(-?\d{3,4})/);
    const year = yearMatch ? yearMatch[1] : 'Historical';
    const movement =
      row.movementLabel?.value && !/^Q\d+$/.test(row.movementLabel.value)
        ? row.movementLabel.value
        : 'Museum Collection';
    const artist =
      row.artistLabel?.value && !/^Q\d+$/.test(row.artistLabel.value)
        ? row.artistLabel.value
        : 'Master Artist';

    existingTitles.add(normTitle);
    existingIds.add(paintingId);

    newPaintings.push({
      id: paintingId,
      title,
      artist,
      year,
      era: inferEra(year, movement),
      movement,
      museumId,
      museumName,
      dimensions: 'Collection record',
      medium: 'Painting',
      imageUrl: cdn?.thumb ?? rawImage.replace(/^http:\/\//i, 'https://'),
      fullImageUrl: cdn?.full,
      story: `Housed in ${museumName} in ${city.name}, ${city.country}. Loaded live from Wikimedia Commons and Wikidata.`
    });

    if (newPaintings.length >= 8) break;
  }

  return {
    newPaintings,
    newMuseums: Array.from(newMuseumsMap.values()),
    nextOffset: offset + pageSize,
    hasMore: bindings.length >= pageSize
  };
}
