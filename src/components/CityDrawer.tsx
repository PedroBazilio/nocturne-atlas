import {
  ArrowLeft,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Globe,
  Landmark,
  MapPin,
  Maximize2,
  X
} from 'lucide-react';
import type { ArtCity, ArtEra, MuseumLocation, Painting } from '../types';
import { ERA_LABELS, REGION_LABELS, UI_COPY, type Locale } from '../i18n';
import { getPaintingImageUrl } from '../utils/images';
import './CityDrawer.css';

export interface SavedPaintingEntry {
  city: ArtCity;
  painting: Painting;
}

interface CityDrawerProps {
  locale: Locale;
  open: boolean;
  mode: 'city' | 'bucket-list' | 'loading' | 'error';
  city: ArtCity | null;
  activeEra: ArtEra | 'All';
  selectedMuseumId: string | null;
  selectedPaintingId: string | null;
  savedIds: Set<string>;
  savedEntries: SavedPaintingEntry[];
  loadingLabel: string;
  errorMessage: string | null;
  isLoadingMore: boolean;
  loadMoreMessage: string | null;
  canLoadMore: boolean;
  onClose: () => void;
  onSelectMuseum: (museum: MuseumLocation | null) => void;
  onSelectPainting: (paintingId: string | null) => void;
  onOpenLoupe: (painting: Painting) => void;
  onToggleSave: (paintingId: string) => void;
  onJumpToSaved: (city: ArtCity, paintingId: string) => void;
  onClearEra: () => void;
  onLoadMore: (city: ArtCity) => void;
}

export function CityDrawer({
  locale,
  open,
  mode,
  city,
  activeEra,
  selectedMuseumId,
  selectedPaintingId,
  savedIds,
  savedEntries,
  loadingLabel,
  errorMessage,
  isLoadingMore,
  loadMoreMessage,
  canLoadMore,
  onClose,
  onSelectMuseum,
  onSelectPainting,
  onOpenLoupe,
  onToggleSave,
  onJumpToSaved,
  onClearEra,
  onLoadMore
}: CityDrawerProps) {
  const copy = UI_COPY[locale];
  const eraLabels = ERA_LABELS[locale];
  const regionLabels = REGION_LABELS[locale];

  const cityPaintings = city
    ? city.paintings.filter((p) => {
        const eraOk = activeEra === 'All' || p.era === activeEra;
        const museumOk = !selectedMuseumId || p.museumId === selectedMuseumId;
        return eraOk && museumOk;
      })
    : [];

  const selectedIndex =
    selectedPaintingId && cityPaintings.length > 0
      ? cityPaintings.findIndex((p) => p.id === selectedPaintingId)
      : -1;

  const activePainting =
    selectedIndex >= 0
      ? cityPaintings[selectedIndex]
      : city?.paintings.find((p) => p.id === selectedPaintingId) ?? null;

  const goPrevPainting = () => {
    if (selectedIndex > 0) {
      onSelectPainting(cityPaintings[selectedIndex - 1].id);
    }
  };

  const goNextPainting = () => {
    if (selectedIndex >= 0 && selectedIndex < cityPaintings.length - 1) {
      onSelectPainting(cityPaintings[selectedIndex + 1].id);
    }
  };

  return (
    <aside
      className={`drawer-panel ${open ? 'is-open' : ''}`}
      aria-label={copy.drawerAria}
      aria-hidden={!open}
    >
      {/* Drawer Header */}
      <div className="drawer-header">
        <div className="drawer-header-left">
          {mode === 'city' && activePainting ? (
            <button
              type="button"
              className="drawer-icon-btn"
              onClick={() => onSelectPainting(null)}
            >
              <ArrowLeft size={15} />
              <span>{city?.name}</span>
            </button>
          ) : mode === 'bucket-list' ? (
            <span className="drawer-eyebrow">
              {copy.savedBucketListHeader} · <span className="tabular-nums">{savedEntries.length}</span>
            </span>
          ) : mode === 'loading' ? (
            <span className="drawer-eyebrow">{copy.liveWikidataHeader}</span>
          ) : (
            <>
              <span className="drawer-eyebrow">
                {city
                  ? `${city.country} · ${regionLabels[city.region] ?? city.region}`
                  : copy.curatorialIndexHeader}
              </span>
              {city?.source === 'wikidata' && (
                <span className="drawer-source-badge">{copy.liveBadge}</span>
              )}
            </>
          )}
        </div>

        <div className="detail-nav-group">
          {mode === 'city' && activePainting && selectedIndex >= 0 && (
            <>
              <button
                type="button"
                className="drawer-icon-btn"
                onClick={goPrevPainting}
                disabled={selectedIndex <= 0}
                aria-label={copy.prevPainting}
              >
                <ChevronLeft size={15} />
              </button>
              <span className="detail-counter">
                {selectedIndex + 1}/{cityPaintings.length}
              </span>
              <button
                type="button"
                className="drawer-icon-btn"
                onClick={goNextPainting}
                disabled={selectedIndex >= cityPaintings.length - 1}
                aria-label={copy.nextPainting}
              >
                <ChevronRight size={15} />
              </button>
            </>
          )}
          <button
            type="button"
            className="drawer-icon-btn"
            onClick={onClose}
            aria-label={copy.closePanel}
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Drawer Body */}
      <div className="drawer-body">
        {mode === 'loading' && (
          <div className="skeleton-stack" aria-busy="true">
            <div className="section-label">{copy.queryingCollections(loadingLabel)}</div>
            <div className="skeleton skeleton-line" style={{ width: '58%', height: 28 }} />
            <div className="skeleton skeleton-line" style={{ width: '90%' }} />
            {[0, 1, 2, 3].map((i) => (
              <div className="skeleton-row" key={i}>
                <div className="skeleton skeleton-thumb" />
                <div className="skeleton-lines">
                  <div className="skeleton skeleton-line" style={{ width: '75%' }} />
                  <div className="skeleton skeleton-line" style={{ width: '50%' }} />
                  <div className="skeleton skeleton-line" style={{ width: '62%' }} />
                </div>
              </div>
            ))}
          </div>
        )}

        {mode === 'error' && (
          <div className="error-banner" role="alert">
            {errorMessage ?? copy.defaultError}
          </div>
        )}

        {mode === 'bucket-list' && (
          <>
            <h2 className="city-heading">{copy.bucketListHeading}</h2>
            <p className="city-summary">{copy.bucketListSummary}</p>

            {savedEntries.length === 0 ? (
              <div className="empty-state">
                <Bookmark size={28} strokeWidth={1.4} color="var(--text-muted)" />
                <div className="empty-state-title">{copy.emptySavedTitle}</div>
                <p className="empty-state-desc">{copy.emptySavedDesc}</p>
              </div>
            ) : (
              <div className="painting-list-section">
                <div className="painting-list">
                  {savedEntries.map(({ city: itemCity, painting }) => (
                    <div className="painting-row" key={painting.id}>
                      <button
                        type="button"
                        className="painting-row-main"
                        onClick={() => onJumpToSaved(itemCity, painting.id)}
                      >
                        <div className="painting-thumb-wrap">
                          <img
                            src={getPaintingImageUrl(painting, 200)}
                            alt={painting.title}
                            className="painting-thumb"
                            loading="lazy"
                          />
                        </div>
                        <div className="painting-row-info">
                          <h3 className="painting-row-title">{painting.title}</h3>
                          <div className="painting-row-artist">
                            {painting.artist} · <span className="tabular-nums">{painting.year}</span>
                          </div>
                          <div className="painting-row-museum">
                            <MapPin size={12} />
                            <span>
                              {itemCity.name} · {painting.museumName}
                            </span>
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        className="bookmark-btn is-saved"
                        onClick={() => onToggleSave(painting.id)}
                        aria-label={copy.removeFromSaved(painting.title)}
                        title={copy.removeFromSaved(painting.title)}
                      >
                        <Bookmark size={15} fill="currentColor" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {mode === 'city' && city && activePainting && (
          <div>
            <div className="detail-artwork-stage">
              <img
                src={getPaintingImageUrl(activePainting, 960)}
                alt={`${activePainting.title} — ${activePainting.artist}`}
                className="detail-artwork-img"
                onClick={() => onOpenLoupe(activePainting)}
              />
              <button
                type="button"
                className="loupe-trigger-btn"
                onClick={() => onOpenLoupe(activePainting)}
              >
                <Maximize2 size={13} />
                <span>{copy.inspectBrushwork}</span>
              </button>
            </div>

            <h2 className="detail-title">{activePainting.title}</h2>
            <div className="detail-artist-line">
              {activePainting.artist} · <span className="tabular-nums">{activePainting.year}</span>
            </div>

            <div className="detail-actions">
              <button
                type="button"
                className={`primary-action-btn ${savedIds.has(activePainting.id) ? 'is-accent' : ''}`}
                onClick={() => onToggleSave(activePainting.id)}
              >
                <Bookmark
                  size={14}
                  fill={savedIds.has(activePainting.id) ? 'currentColor' : 'none'}
                />
                <span>
                  {savedIds.has(activePainting.id) ? copy.savedInListBtn : copy.saveToListBtn}
                </span>
              </button>
              <button
                type="button"
                className="primary-action-btn"
                onClick={() => onOpenLoupe(activePainting)}
              >
                <Maximize2 size={14} />
                <span>{copy.zoomLoupeBtn}</span>
              </button>
            </div>

            <p className="detail-story">{activePainting.story}</p>

            <dl className="detail-specs">
              <div className="spec-item">
                <dt className="spec-label">{copy.specMuseum}</dt>
                <dd className="spec-value" style={{ margin: '3px 0 0' }}>
                  {activePainting.museumName}
                </dd>
              </div>
              <div className="spec-item">
                <dt className="spec-label">{copy.specMovement}</dt>
                <dd className="spec-value" style={{ margin: '3px 0 0' }}>
                  {activePainting.movement}
                </dd>
              </div>
              {activePainting.room && (
                <div className="spec-item">
                  <dt className="spec-label">{copy.specGallery}</dt>
                  <dd className="spec-value" style={{ margin: '3px 0 0' }}>
                    {activePainting.room}
                  </dd>
                </div>
              )}
              <div className="spec-item">
                <dt className="spec-label">{copy.specDimensions}</dt>
                <dd className="spec-value tabular-nums" style={{ margin: '3px 0 0' }}>
                  {activePainting.dimensions}
                </dd>
              </div>
              <div className="spec-item">
                <dt className="spec-label">{copy.specMedium}</dt>
                <dd className="spec-value" style={{ margin: '3px 0 0' }}>
                  {activePainting.medium}
                </dd>
              </div>
              <div className="spec-item">
                <dt className="spec-label">{copy.specEra}</dt>
                <dd className="spec-value" style={{ margin: '3px 0 0' }}>
                  {eraLabels[activePainting.era]}
                </dd>
              </div>
            </dl>
          </div>
        )}

        {mode === 'city' && city && !activePainting && (
          <div>
            <h2 className="city-heading">{city.name}</h2>
            <div className="city-meta-line">
              <span className="tabular-nums">{copy.masterpiecesCount(cityPaintings.length)}</span>
              <span>·</span>
              <span className="tabular-nums">{copy.museumsCount(city.museums.length)}</span>
            </div>
            <p className="city-summary">{city.summary}</p>

            {city.museums.length > 1 && (
              <div className="museum-filter-section">
                <div className="section-label">{copy.filterByMuseum}</div>
                <div className="museum-pills">
                  <button
                    type="button"
                    className={`museum-pill ${selectedMuseumId === null ? 'is-active' : ''}`}
                    onClick={() => onSelectMuseum(null)}
                  >
                    {copy.allMuseums}
                  </button>
                  {city.museums.map((museum) => (
                    <button
                      key={museum.id}
                      type="button"
                      className={`museum-pill ${selectedMuseumId === museum.id ? 'is-active' : ''}`}
                      onClick={() => onSelectMuseum(museum)}
                    >
                      <Landmark size={12} />
                      <span>{museum.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="painting-list-section">
              <div className="section-label">
                {copy.mostFamousPaintings}{' '}
                {activeEra !== 'All' ? `· ${eraLabels[activeEra]}` : ''}
              </div>

              {cityPaintings.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state-title">
                    {copy.noEraWorksTitle(eraLabels[activeEra])}
                  </div>
                  <p className="empty-state-desc">
                    {copy.noEraWorksDesc(city.paintings.length, city.name)}
                  </p>
                  <button
                    type="button"
                    className="primary-action-btn"
                    style={{ marginTop: 14, width: 'auto' }}
                    onClick={onClearEra}
                  >
                    {copy.showAllEras}
                  </button>
                </div>
              ) : (
                <div className="painting-list">
                  {cityPaintings.map((painting) => {
                    const isSaved = savedIds.has(painting.id);
                    return (
                      <div className="painting-row" key={painting.id}>
                        <button
                          type="button"
                          className="painting-row-main"
                          onClick={() => onSelectPainting(painting.id)}
                        >
                          <div className="painting-thumb-wrap">
                            <img
                              src={getPaintingImageUrl(painting, 220)}
                              alt={painting.title}
                              className="painting-thumb"
                              loading="lazy"
                              decoding="async"
                            />
                          </div>
                          <div className="painting-row-info">
                            <h3 className="painting-row-title">{painting.title}</h3>
                            <div className="painting-row-artist">
                              {painting.artist} ·{' '}
                              <span className="tabular-nums">{painting.year}</span>
                            </div>
                            <div className="painting-row-museum">
                              <Landmark size={12} />
                              <span>{painting.museumName}</span>
                            </div>
                          </div>
                        </button>

                        <button
                          type="button"
                          className={`bookmark-btn ${isSaved ? 'is-saved' : ''}`}
                          onClick={() => onToggleSave(painting.id)}
                          aria-label={
                            isSaved
                              ? copy.removeFromSaved(painting.title)
                              : copy.saveToList(painting.title)
                          }
                          title={isSaved ? copy.savedInListBtn : copy.saveToListBtn}
                        >
                          <Bookmark size={15} fill={isSaved ? 'currentColor' : 'none'} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="load-more-wrap">
                {isLoadingMore && (
                  <div className="skeleton-row" aria-busy="true">
                    <div className="skeleton skeleton-thumb" />
                    <div className="skeleton-lines">
                      <div className="skeleton skeleton-line" style={{ width: '72%' }} />
                      <div className="skeleton skeleton-line" style={{ width: '48%' }} />
                      <div className="skeleton skeleton-line" style={{ width: '60%' }} />
                    </div>
                  </div>
                )}

                {canLoadMore && (
                  <button
                    type="button"
                    className="load-more-btn"
                    disabled={isLoadingMore}
                    onClick={() => onLoadMore(city)}
                  >
                    <Globe size={15} />
                    <span>
                      {isLoadingMore
                        ? copy.loadingMoreCity(city.name)
                        : copy.loadMoreCity(city.name)}
                    </span>
                  </button>
                )}

                {loadMoreMessage && <div className="load-more-note">{loadMoreMessage}</div>}
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
