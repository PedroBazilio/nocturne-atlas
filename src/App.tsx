import { useCallback, useEffect, useMemo, useState } from 'react';
import { CURATED_CITIES } from './data/cities';
import type { ArtCity, ArtEra, MuseumLocation, Painting, SearchResultItem } from './types';
import {
  LOCALE_STORAGE_KEY,
  UI_COPY,
  loadInitialLocale,
  type Locale
} from './i18n';
import {
  loadMoreCityPaintingsFromWikimedia,
  lookupCityPaintingsFromWikidata
} from './services/wikidata';
import { ArtMap, BRAZIL_CENTER } from './components/ArtMap';
import { TopBar } from './components/TopBar';
import { CityDrawer, type SavedPaintingEntry } from './components/CityDrawer';
import { PaintingLoupe } from './components/PaintingLoupe';

const SAVED_STORAGE_KEY = 'nocturne-atlas:saved-v1';

function loadSavedIds(): Set<string> {
  try {
    const raw = window.localStorage.getItem(SAVED_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((item): item is string => typeof item === 'string'));
    }
  } catch {
    // Ignore storage read errors
  }
  return new Set();
}

export function App() {
  const [locale, setLocale] = useState<Locale>(() => loadInitialLocale());
  const [cities, setCities] = useState<ArtCity[]>(CURATED_CITIES);
  const [activeEra, setActiveEra] = useState<ArtEra | 'All'>('All');
  const [selectedCityId, setSelectedCityId] = useState<string | null>(null);
  const [selectedMuseumId, setSelectedMuseumId] = useState<string | null>(null);
  const [selectedPaintingId, setSelectedPaintingId] = useState<string | null>(null);
  const [drawerMode, setDrawerMode] = useState<'closed' | 'city' | 'bucket-list' | 'loading' | 'error'>('closed');
  const [loadingLabel, setLoadingLabel] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loadingMoreCityId, setLoadingMoreCityId] = useState<string | null>(null);
  const [cityOffsets, setCityOffsets] = useState<Record<string, number>>({});
  const [exhaustedCityIds, setExhaustedCityIds] = useState<Set<string>>(() => new Set());
  const [loadMoreMessages, setLoadMoreMessages] = useState<Record<string, string>>({});
  const [loupePainting, setLoupePainting] = useState<Painting | null>(null);
  const [savedIds, setSavedIds] = useState<Set<string>>(() => loadSavedIds());
  const [flyTarget, setFlyTarget] = useState<{
    lat: number;
    lng: number;
    zoom: number;
    nonce: number;
  } | null>(null);

  const copy = UI_COPY[locale];

  useEffect(() => {
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    } catch {
      // Ignore storage errors
    }
    document.documentElement.lang = locale === 'pt' ? 'pt-BR' : 'en';
    document.title = UI_COPY[locale].pageTitle;
  }, [locale]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(Array.from(savedIds)));
    } catch {
      // Ignore storage write errors
    }
  }, [savedIds]);

  const selectedCity = useMemo(
    () => cities.find((c) => c.id === selectedCityId) ?? null,
    [cities, selectedCityId]
  );

  const savedEntries = useMemo<SavedPaintingEntry[]>(() => {
    const entries: SavedPaintingEntry[] = [];
    for (const city of cities) {
      for (const painting of city.paintings) {
        if (savedIds.has(painting.id)) {
          entries.push({ city, painting });
        }
      }
    }
    return entries;
  }, [cities, savedIds]);

  const flyTo = useCallback((lat: number, lng: number, zoom: number) => {
    setFlyTarget({ lat, lng, zoom, nonce: Date.now() + Math.random() });
  }, []);

  const handleSelectCity = useCallback(
    (city: ArtCity) => {
      setSelectedCityId(city.id);
      setSelectedMuseumId(null);
      setSelectedPaintingId(null);
      setDrawerMode('city');
      flyTo(city.lat, city.lng, 11.6);
    },
    [flyTo]
  );

  const handleSelectMuseum = useCallback(
    (museum: MuseumLocation | null) => {
      if (!museum) {
        setSelectedMuseumId(null);
        if (selectedCity) {
          flyTo(selectedCity.lat, selectedCity.lng, 11.6);
        }
        return;
      }
      setSelectedMuseumId((prev) => (prev === museum.id ? null : museum.id));
      setSelectedPaintingId(null);
      flyTo(museum.lat, museum.lng, 13.5);
    },
    [flyTo, selectedCity]
  );

  const handleSelectSearchResult = useCallback(
    (item: SearchResultItem) => {
      const targetCity = cities.find((c) => c.id === item.cityId);
      if (!targetCity) return;

      setSelectedCityId(targetCity.id);
      setSelectedMuseumId(null);
      setSelectedPaintingId(item.paintingId ?? null);
      setDrawerMode('city');
      flyTo(targetCity.lat, targetCity.lng, 11.6);
    },
    [cities, flyTo]
  );

  const handleLookupLiveCity = useCallback(
    async (query: string) => {
      setLoadingLabel(query);
      setErrorMessage(null);
      setDrawerMode('loading');

      try {
        const discovered = await lookupCityPaintingsFromWikidata(query, locale);
        if (!discovered) {
          setErrorMessage(copy.wikidataNotFound(query));
          setDrawerMode('error');
          return;
        }

        setCities((prev) => {
          if (prev.some((c) => c.id === discovered.id)) return prev;
          return [...prev, discovered];
        });

        setActiveEra('All');
        setSelectedCityId(discovered.id);
        setSelectedMuseumId(null);
        setSelectedPaintingId(null);
        setDrawerMode('city');
        flyTo(discovered.lat, discovered.lng, 11.6);
      } catch {
        setErrorMessage(copy.wikidataNetworkErr(query));
        setDrawerMode('error');
      }
    },
    [flyTo, locale, copy]
  );

  const handleRandomMasterpiece = useCallback(() => {
    const pool: Array<{ city: ArtCity; painting: Painting }> = [];
    for (const city of cities) {
      for (const painting of city.paintings) {
        if (activeEra === 'All' || painting.era === activeEra) {
          pool.push({ city, painting });
        }
      }
    }
    if (pool.length === 0) return;

    const filteredPool =
      pool.length > 1 && selectedPaintingId
        ? pool.filter((entry) => entry.painting.id !== selectedPaintingId)
        : pool;

    const pick = filteredPool[Math.floor(Math.random() * filteredPool.length)];
    setSelectedCityId(pick.city.id);
    setSelectedMuseumId(null);
    setSelectedPaintingId(pick.painting.id);
    setDrawerMode('city');
    flyTo(pick.city.lat, pick.city.lng, 11.6);
  }, [cities, activeEra, selectedPaintingId, flyTo]);

  const handleToggleSave = useCallback((paintingId: string) => {
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (next.has(paintingId)) {
        next.delete(paintingId);
      } else {
        next.add(paintingId);
      }
      return next;
    });
  }, []);

  const handleToggleBucketList = useCallback(() => {
    setDrawerMode((prev) => (prev === 'bucket-list' ? 'closed' : 'bucket-list'));
  }, []);

  const handleJumpToSaved = useCallback(
    (city: ArtCity, paintingId: string) => {
      setSelectedCityId(city.id);
      setSelectedMuseumId(null);
      setSelectedPaintingId(paintingId);
      setDrawerMode('city');
      flyTo(city.lat, city.lng, 11.6);
    },
    [flyTo]
  );

  const handleCloseDrawer = useCallback(() => {
    setDrawerMode('closed');
    setSelectedPaintingId(null);
  }, []);

  const handleResetHome = useCallback(() => {
    setSelectedCityId(null);
    setSelectedMuseumId(null);
    setSelectedPaintingId(null);
    setDrawerMode('closed');
    flyTo(BRAZIL_CENTER.lat, BRAZIL_CENTER.lng, BRAZIL_CENTER.zoom);
  }, [flyTo]);

  const handleLoadMoreForCity = useCallback(
    async (city: ArtCity) => {
      if (loadingMoreCityId) return;
      setLoadingMoreCityId(city.id);
      setLoadMoreMessages((prev) => ({ ...prev, [city.id]: '' }));

      try {
        const currentOffset = cityOffsets[city.id] ?? 0;
        const result = await loadMoreCityPaintingsFromWikimedia(city, currentOffset, locale);

        setCityOffsets((prev) => ({ ...prev, [city.id]: result.nextOffset }));

        if (!result.hasMore) {
          setExhaustedCityIds((prev) => new Set(prev).add(city.id));
        }

        if (result.newPaintings.length > 0) {
          setCities((prev) =>
            prev.map((c) => {
              if (c.id !== city.id) return c;
              const existingMuseumIds = new Set(c.museums.map((m) => m.id));
              const mergedMuseums = [
                ...c.museums,
                ...result.newMuseums.filter((m) => !existingMuseumIds.has(m.id))
              ];
              return {
                ...c,
                museums: mergedMuseums,
                paintings: [...c.paintings, ...result.newPaintings]
              };
            })
          );
          setLoadMoreMessages((prev) => ({
            ...prev,
            [city.id]: copy.addedMoreMsg(result.newPaintings.length)
          }));
        } else {
          setLoadMoreMessages((prev) => ({
            ...prev,
            [city.id]: result.hasMore ? copy.batchDuplicateMsg : copy.allLoadedMsg
          }));
        }
      } catch {
        setLoadMoreMessages((prev) => ({
          ...prev,
          [city.id]: copy.loadMoreErrMsg
        }));
      } finally {
        setLoadingMoreCityId(null);
      }
    },
    [cityOffsets, loadingMoreCityId, locale, copy]
  );

  // Escape key steps cleanly backward
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (loupePainting) return;
      if (selectedPaintingId) {
        setSelectedPaintingId(null);
      } else if (drawerMode !== 'closed') {
        setDrawerMode('closed');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [loupePainting, selectedPaintingId, drawerMode]);

  const isDrawerOpen = drawerMode !== 'closed';

  return (
    <main style={{ position: 'relative', width: '100vw', height: '100dvh', overflow: 'hidden' }}>
      <TopBar
        locale={locale}
        cities={cities}
        activeEra={activeEra}
        savedCount={savedEntries.length}
        bucketListOpen={drawerMode === 'bucket-list'}
        drawerOpen={isDrawerOpen}
        isLookingUpWikidata={drawerMode === 'loading'}
        onChangeLocale={setLocale}
        onSelectEra={setActiveEra}
        onSelectSearchResult={handleSelectSearchResult}
        onLookupLiveCity={handleLookupLiveCity}
        onRandomMasterpiece={handleRandomMasterpiece}
        onToggleBucketList={handleToggleBucketList}
        onResetHome={handleResetHome}
      />

      <ArtMap
        locale={locale}
        cities={cities}
        selectedCityId={selectedCityId}
        selectedMuseumId={selectedMuseumId}
        activeEra={activeEra}
        drawerOpen={isDrawerOpen}
        flyTarget={flyTarget}
        onSelectCity={handleSelectCity}
        onSelectMuseum={handleSelectMuseum}
        onResetWorld={handleResetHome}
      />

      <CityDrawer
        locale={locale}
        open={isDrawerOpen}
        mode={drawerMode === 'closed' ? 'city' : drawerMode}
        city={selectedCity}
        activeEra={activeEra}
        selectedMuseumId={selectedMuseumId}
        selectedPaintingId={selectedPaintingId}
        savedIds={savedIds}
        savedEntries={savedEntries}
        loadingLabel={loadingLabel}
        errorMessage={errorMessage}
        isLoadingMore={Boolean(selectedCity && loadingMoreCityId === selectedCity.id)}
        loadMoreMessage={selectedCity ? loadMoreMessages[selectedCity.id] ?? null : null}
        canLoadMore={Boolean(selectedCity && !exhaustedCityIds.has(selectedCity.id))}
        onClose={handleCloseDrawer}
        onSelectMuseum={handleSelectMuseum}
        onSelectPainting={setSelectedPaintingId}
        onOpenLoupe={setLoupePainting}
        onToggleSave={handleToggleSave}
        onJumpToSaved={handleJumpToSaved}
        onClearEra={() => setActiveEra('All')}
        onLoadMore={handleLoadMoreForCity}
      />

      {loupePainting && (
        <PaintingLoupe
          locale={locale}
          painting={loupePainting}
          onClose={() => setLoupePainting(null)}
        />
      )}
    </main>
  );
}

export default App;
