import { useEffect, useMemo, useRef, useState } from 'react';
import { Bookmark, Globe, Search, Shuffle, X } from 'lucide-react';
import type { ArtCity, ArtEra, SearchResultItem } from '../types';
import { ALL_ERAS } from '../data/cities';
import { ERA_LABELS, KIND_LABELS, UI_COPY, type Locale } from '../i18n';
import { getPaintingImageUrl, getSignaturePainting } from '../utils/images';
import './TopBar.css';

interface TopBarProps {
  locale: Locale;
  cities: ArtCity[];
  activeEra: ArtEra | 'All';
  savedCount: number;
  bucketListOpen: boolean;
  drawerOpen: boolean;
  isLookingUpWikidata: boolean;
  onChangeLocale: (locale: Locale) => void;
  onSelectEra: (era: ArtEra | 'All') => void;
  onSelectSearchResult: (item: SearchResultItem) => void;
  onLookupLiveCity: (query: string) => void;
  onRandomMasterpiece: () => void;
  onToggleBucketList: () => void;
  onResetHome: () => void;
}

export function TopBar({
  locale,
  cities,
  activeEra,
  savedCount,
  bucketListOpen,
  drawerOpen,
  isLookingUpWikidata,
  onChangeLocale,
  onSelectEra,
  onSelectSearchResult,
  onLookupLiveCity,
  onRandomMasterpiece,
  onToggleBucketList,
  onResetHome
}: TopBarProps) {
  const copy = UI_COPY[locale];
  const eraLabels = ERA_LABELS[locale];
  const kindLabels = KIND_LABELS[locale];

  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const results = useMemo<SearchResultItem[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    const matches: SearchResultItem[] = [];
    const seenArtists = new Set<string>();

    for (const city of cities) {
      if (
        city.name.toLowerCase().includes(q) ||
        city.country.toLowerCase().includes(q)
      ) {
        const sig = getSignaturePainting(city.paintings);
        matches.push({
          kind: 'city',
          cityId: city.id,
          label: city.name,
          sublabel: `${city.country} · ${copy.masterpiecesCount(city.paintings.length)}`,
          thumbnail: sig ? getPaintingImageUrl(sig, 96) : undefined
        });
      }

      for (const museum of city.museums) {
        if (museum.name.toLowerCase().includes(q)) {
          matches.push({
            kind: 'museum',
            cityId: city.id,
            label: museum.name,
            sublabel: `${city.name}, ${city.country}`
          });
        }
      }

      for (const painting of city.paintings) {
        if (painting.title.toLowerCase().includes(q)) {
          matches.push({
            kind: 'painting',
            cityId: city.id,
            paintingId: painting.id,
            label: painting.title,
            sublabel: `${painting.artist} (${painting.year}) · ${city.name}`,
            thumbnail: getPaintingImageUrl(painting, 96)
          });
        } else if (
          painting.artist.toLowerCase().includes(q) &&
          !seenArtists.has(`${painting.artist}-${city.id}`)
        ) {
          seenArtists.add(`${painting.artist}-${city.id}`);
          matches.push({
            kind: 'artist',
            cityId: city.id,
            paintingId: painting.id,
            label: painting.artist,
            sublabel: `${painting.title} · ${city.name}`,
            thumbnail: getPaintingImageUrl(painting, 96)
          });
        }
      }
    }

    return matches.slice(0, 8);
  }, [cities, query, copy]);

  const hasExactCityMatch = useMemo(() => {
    const q = query.trim().toLowerCase();
    return cities.some((c) => c.name.toLowerCase() === q);
  }, [cities, query]);

  const showDropdown = focused && query.trim().length >= 2;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (results.length > 0) {
      onSelectSearchResult(results[0]);
      setFocused(false);
      setQuery('');
    } else if (query.trim().length >= 2) {
      onLookupLiveCity(query.trim());
      setFocused(false);
    }
  };

  return (
    <header className={`topbar-wrap ${drawerOpen ? 'drawer-open' : ''}`} ref={containerRef}>
      <div className="topbar-main">
        <button
          type="button"
          className="brand-mark"
          onClick={onResetHome}
          title={copy.returnHomeTitle}
        >
          <span className="brand-dot" aria-hidden="true" />
          <span className="brand-name">Nocturne Atlas</span>
        </button>

        <span className="topbar-divider" aria-hidden="true" />

        <form className="search-box" onSubmit={handleSubmit} role="search">
          <Search size={14} className="search-icon" aria-hidden="true" />
          <input
            type="text"
            className="search-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setFocused(true)}
            placeholder={copy.searchPlaceholder}
            aria-label={copy.searchPlaceholder}
          />
          {query && (
            <button
              type="button"
              className="search-clear"
              onClick={() => setQuery('')}
              aria-label={copy.clearSearch}
            >
              <X size={14} />
            </button>
          )}

          {showDropdown && (
            <div className="search-dropdown" role="listbox" aria-label={copy.searchSuggestions}>
              {results.map((item, idx) => (
                <button
                  key={`${item.kind}-${item.cityId}-${item.paintingId ?? idx}`}
                  type="button"
                  className="search-result-btn"
                  onClick={() => {
                    onSelectSearchResult(item);
                    setFocused(false);
                    setQuery('');
                  }}
                >
                  {item.thumbnail ? (
                    <img
                      src={item.thumbnail}
                      alt=""
                      className="search-result-thumb"
                      loading="lazy"
                    />
                  ) : (
                    <span className="search-result-icon" aria-hidden="true">
                      <Globe size={15} />
                    </span>
                  )}
                  <span className="search-result-text">
                    <div className="search-result-title">{item.label}</div>
                    <div className="search-result-sub">{item.sublabel}</div>
                  </span>
                  <span className="search-kind-tag">{kindLabels[item.kind]}</span>
                </button>
              ))}

              {!hasExactCityMatch && (
                <div className={results.length > 0 ? 'search-live-row' : ''}>
                  <button
                    type="button"
                    className="search-live-btn"
                    disabled={isLookingUpWikidata}
                    onClick={() => {
                      onLookupLiveCity(query.trim());
                      setFocused(false);
                    }}
                  >
                    <Globe size={15} />
                    <span>
                      {isLookingUpWikidata
                        ? copy.searchingWikidata(query.trim())
                        : copy.lookupLiveWikidata(query.trim())}
                    </span>
                  </button>
                </div>
              )}
            </div>
          )}
        </form>

        <div className="topbar-actions">
          <button
            type="button"
            className="topbar-btn"
            onClick={onRandomMasterpiece}
            title={copy.randomTitle}
          >
            <Shuffle size={14} />
            <span className="topbar-btn-label">{copy.randomBtn}</span>
          </button>

          <button
            type="button"
            className={`topbar-btn ${bucketListOpen ? 'is-active' : ''}`}
            onClick={onToggleBucketList}
            title={copy.savedTitle}
            aria-pressed={bucketListOpen}
          >
            <Bookmark size={14} fill={bucketListOpen ? 'currentColor' : 'none'} />
            <span className="topbar-btn-label">{copy.savedBtn}</span>
            {savedCount > 0 && <span className="topbar-count">{savedCount}</span>}
          </button>

          <div className="lang-toggle" role="group" aria-label={copy.languageToggleAria}>
            <button
              type="button"
              className={`lang-btn ${locale === 'pt' ? 'is-active' : ''}`}
              onClick={() => onChangeLocale('pt')}
              aria-pressed={locale === 'pt'}
            >
              PT
            </button>
            <button
              type="button"
              className={`lang-btn ${locale === 'en' ? 'is-active' : ''}`}
              onClick={() => onChangeLocale('en')}
              aria-pressed={locale === 'en'}
            >
              EN
            </button>
          </div>
        </div>
      </div>

      <nav className="era-strip" aria-label={copy.filterByEraAria}>
        <button
          type="button"
          className={`era-pill ${activeEra === 'All' ? 'is-active' : ''}`}
          onClick={() => onSelectEra('All')}
          aria-pressed={activeEra === 'All'}
        >
          {eraLabels.All}
        </button>
        {ALL_ERAS.map((era) => (
          <button
            key={era}
            type="button"
            className={`era-pill ${activeEra === era ? 'is-active' : ''}`}
            onClick={() => onSelectEra(era)}
            aria-pressed={activeEra === era}
          >
            {eraLabels[era]}
          </button>
        ))}
      </nav>
    </header>
  );
}
