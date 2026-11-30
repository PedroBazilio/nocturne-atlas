import { useCallback, useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Compass, Minus, Plus } from 'lucide-react';
import type { ArtCity, ArtEra, MuseumLocation } from '../types';
import { UI_COPY, type Locale } from '../i18n';
import { getPaintingImageUrl, getSignaturePainting } from '../utils/images';
import './ArtMap.css';

export const BRAZIL_CENTER: { lat: number; lng: number; zoom: number } = {
  lat: -14.235,
  lng: -51.9253,
  zoom: 2.6
};

interface ArtMapProps {
  locale: Locale;
  cities: ArtCity[];
  selectedCityId: string | null;
  selectedMuseumId: string | null;
  activeEra: ArtEra | 'All';
  drawerOpen: boolean;
  flyTarget: { lat: number; lng: number; zoom: number; nonce: number } | null;
  onSelectCity: (city: ArtCity) => void;
  onSelectMuseum: (museum: MuseumLocation) => void;
  onResetWorld: () => void;
}

const OPENFREEMAP_DARK_STYLE = 'https://tiles.openfreemap.org/styles/dark';
const MUSEUM_ZOOM_THRESHOLD = 10.5;

export function ArtMap({
  locale,
  cities,
  selectedCityId,
  selectedMuseumId,
  activeEra,
  drawerOpen,
  flyTarget,
  onSelectCity,
  onSelectMuseum,
  onResetWorld
}: ArtMapProps) {
  const copy = UI_COPY[locale];
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const cityMarkersRef = useRef<maplibregl.Marker[]>([]);
  const museumMarkersRef = useRef<maplibregl.Marker[]>([]);
  const [zoom, setZoom] = useState(BRAZIL_CENTER.zoom);
  const [viewportTick, setViewportTick] = useState(0);

  // Initialize MapLibre once centered on Brazil with OpenFreeMap Dark vector style
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: OPENFREEMAP_DARK_STYLE,
      center: [BRAZIL_CENTER.lng, BRAZIL_CENTER.lat],
      zoom: BRAZIL_CENTER.zoom,
      minZoom: 1.5,
      maxZoom: 17,
      attributionControl: { compact: true }
    });

    map.on('zoomend', () => {
      setZoom(map.getZoom());
      setViewportTick((t) => t + 1);
    });

    map.on('moveend', () => {
      setViewportTick((t) => t + 1);
    });

    map.on('load', () => {
      setViewportTick((t) => t + 1);
    });

    mapRef.current = map;

    return () => {
      cityMarkersRef.current.forEach((m) => m.remove());
      museumMarkersRef.current.forEach((m) => m.remove());
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Fly to target when requested
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !flyTarget) return;

    const isDesktop = window.innerWidth > 768;
    map.flyTo({
      center: [flyTarget.lng, flyTarget.lat],
      zoom: flyTarget.zoom,
      duration: 850,
      essential: true,
      padding:
        drawerOpen && isDesktop
          ? { top: 96, bottom: 40, left: 40, right: 460 }
          : { top: 96, bottom: 40, left: 20, right: 20 }
    });
  }, [flyTarget, drawerOpen]);

  // Render city miniature-framed-artwork pins with screen-space decluttering
  const renderCityMarkers = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;

    cityMarkersRef.current.forEach((m) => m.remove());
    cityMarkersRef.current = [];

    const currentZoom = map.getZoom();
    const showMuseumLayer = Boolean(selectedCityId) && currentZoom >= MUSEUM_ZOOM_THRESHOLD;

    // Sort so selected city renders first, then cities with more matching paintings
    const visibleCities = cities
      .map((city) => ({
        city,
        matchingPaintings:
          activeEra === 'All'
            ? city.paintings
            : city.paintings.filter((p) => p.era === activeEra)
      }))
      .filter((entry) => entry.matchingPaintings.length > 0)
      .sort((a, b) => {
        if (a.city.id === selectedCityId) return -1;
        if (b.city.id === selectedCityId) return 1;
        return b.matchingPaintings.length - a.matchingPaintings.length;
      });

    const placedFrames: Array<{ x: number; y: number }> = [];
    const MIN_FRAME_DX = 64;
    const MIN_FRAME_DY = 82;

    for (const { city, matchingPaintings } of visibleCities) {
      if (showMuseumLayer && city.id === selectedCityId) {
        continue;
      }

      const pt = map.project([city.lng, city.lat]);
      const isSelected = city.id === selectedCityId;
      const collides =
        !isSelected &&
        placedFrames.some(
          (p) => Math.abs(p.x - pt.x) < MIN_FRAME_DX && Math.abs(p.y - pt.y) < MIN_FRAME_DY
        );

      if (collides) {
        // Render sleek brass node dot with hover tooltip instead of stacking overlapping frames
        const dotBtn = document.createElement('button');
        dotBtn.type = 'button';
        dotBtn.className = 'city-node-pin';
        const paintingWord = matchingPaintings.length === 1 ? 'painting' : 'paintings';
        dotBtn.setAttribute(
          'aria-label',
          `${city.name}, ${matchingPaintings.length} famous ${paintingWord}`
        );

        const tip = document.createElement('span');
        tip.className = 'city-node-tooltip';
        tip.textContent = `${city.name} · ${matchingPaintings.length}`;
        dotBtn.appendChild(tip);

        dotBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          onSelectCity(city);
        });

        const marker = new maplibregl.Marker({ element: dotBtn, anchor: 'center' })
          .setLngLat([city.lng, city.lat])
          .addTo(map);
        cityMarkersRef.current.push(marker);
        continue;
      }

      placedFrames.push({ x: pt.x, y: pt.y });

      const signature = getSignaturePainting(matchingPaintings);
      const thumbUrl = signature ? getPaintingImageUrl(signature, 160) : '';
      const paintingWord = matchingPaintings.length === 1 ? 'painting' : 'paintings';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'city-pin';
      if (isSelected) btn.classList.add('is-selected');
      if (selectedCityId && !isSelected) btn.classList.add('is-dimmed');
      btn.setAttribute(
        'aria-label',
        `${city.name}, ${matchingPaintings.length} famous ${paintingWord}`
      );

      const frame = document.createElement('div');
      frame.className = 'city-pin-frame';

      const img = document.createElement('img');
      img.className = 'city-pin-img';
      img.src = thumbUrl;
      img.alt = signature ? `${signature.title} by ${signature.artist}` : city.name;
      img.loading = 'lazy';
      img.decoding = 'async';

      const countBadge = document.createElement('span');
      countBadge.className = 'city-pin-count';
      countBadge.textContent = String(matchingPaintings.length);

      frame.appendChild(img);
      frame.appendChild(countBadge);

      const label = document.createElement('span');
      label.className = 'city-pin-label';
      label.textContent = city.name;

      btn.appendChild(frame);
      btn.appendChild(label);

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        onSelectCity(city);
      });

      const marker = new maplibregl.Marker({ element: btn, anchor: 'bottom' })
        .setLngLat([city.lng, city.lat])
        .addTo(map);

      cityMarkersRef.current.push(marker);
    }
  }, [cities, selectedCityId, activeEra, onSelectCity]);

  useEffect(() => {
    renderCityMarkers();
  }, [renderCityMarkers, viewportTick]);

  // Render individual museum pins when zoomed into a selected city
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    museumMarkersRef.current.forEach((m) => m.remove());
    museumMarkersRef.current = [];

    if (!selectedCityId || zoom < MUSEUM_ZOOM_THRESHOLD) return;

    const selectedCity = cities.find((c) => c.id === selectedCityId);
    if (!selectedCity) return;

    for (const museum of selectedCity.museums) {
      const paintingsInMuseum = selectedCity.paintings.filter(
        (p) => p.museumId === museum.id && (activeEra === 'All' || p.era === activeEra)
      );
      if (paintingsInMuseum.length === 0) continue;

      const workWord = paintingsInMuseum.length === 1 ? 'work' : 'works';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'museum-pin';
      if (selectedMuseumId === museum.id) btn.classList.add('is-active');
      btn.setAttribute('aria-label', `${museum.name} (${paintingsInMuseum.length} ${workWord})`);

      const dot = document.createElement('span');
      dot.className = 'museum-pin-dot';

      const nameSpan = document.createElement('span');
      nameSpan.textContent = museum.name;

      const countSpan = document.createElement('span');
      countSpan.className = 'museum-pin-count';
      countSpan.textContent = `${paintingsInMuseum.length}`;

      btn.appendChild(dot);
      btn.appendChild(nameSpan);
      btn.appendChild(countSpan);

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        onSelectMuseum(museum);
      });

      const marker = new maplibregl.Marker({ element: btn, anchor: 'center' })
        .setLngLat([museum.lng, museum.lat])
        .addTo(map);

      museumMarkersRef.current.push(marker);
    }
  }, [cities, selectedCityId, selectedMuseumId, activeEra, zoom, onSelectMuseum]);

  const handleZoomIn = () => mapRef.current?.zoomIn({ duration: 220 });
  const handleZoomOut = () => mapRef.current?.zoomOut({ duration: 220 });
  const handleWorldReset = () => {
    onResetWorld();
    mapRef.current?.flyTo({
      center: [BRAZIL_CENTER.lng, BRAZIL_CENTER.lat],
      zoom: BRAZIL_CENTER.zoom,
      duration: 750,
      padding: { top: 96, bottom: 40, left: 20, right: 20 }
    });
  };

  const selectedCity = cities.find((c) => c.id === selectedCityId);
  const showingMuseums = Boolean(selectedCity) && zoom >= MUSEUM_ZOOM_THRESHOLD;

  return (
    <div className="map-stage">
      <div ref={containerRef} className="map-canvas" aria-label={copy.mapAria} />

      <div className="map-controls" role="group" aria-label={copy.mapAria}>
        <div className="map-control-group">
          <button
            type="button"
            className="map-ctrl-btn"
            onClick={handleZoomIn}
            aria-label={copy.zoomIn}
            title={copy.zoomIn}
          >
            <Plus size={16} strokeWidth={1.75} />
          </button>
          <button
            type="button"
            className="map-ctrl-btn"
            onClick={handleZoomOut}
            aria-label={copy.zoomOut}
            title={copy.zoomOut}
          >
            <Minus size={16} strokeWidth={1.75} />
          </button>
          <button
            type="button"
            className="map-ctrl-btn"
            onClick={handleWorldReset}
            aria-label={copy.resetWorld}
            title={copy.resetWorld}
          >
            <Compass size={16} strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {selectedCity && (
        <div className="map-zoom-hint" aria-live="polite">
          {showingMuseums
            ? copy.showingMuseums(selectedCity.museums.length, selectedCity.name)
            : copy.zoomForMuseums(selectedCity.name)}
        </div>
      )}
    </div>
  );
}
