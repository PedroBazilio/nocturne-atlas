export type ArtEra =
  | 'Renaissance'
  | 'Baroque'
  | 'Romanticism'
  | 'Impressionism'
  | 'Post-Impressionism'
  | 'Modern'
  | 'East Asian';

export interface MuseumLocation {
  id: string;
  name: string;
  lat: number;
  lng: number;
  address?: string;
}

export interface Painting {
  id: string;
  title: string;
  artist: string;
  year: string;
  era: ArtEra;
  movement: string;
  museumId: string;
  museumName: string;
  dimensions: string;
  medium: string;
  /** Wikimedia Commons filename (resolved via Special:FilePath for reliable thumbnails & full-res) or direct HTTPS URL */
  wikimediaFile?: string;
  imageUrl?: string;
  fullImageUrl?: string;
  story: string;
  room?: string;
  isSignature?: boolean;
}

export interface ArtCity {
  id: string;
  name: string;
  country: string;
  region: string;
  lat: number;
  lng: number;
  summary: string;
  museums: MuseumLocation[];
  paintings: Painting[];
  source: 'curated' | 'wikidata';
}

export interface SearchResultItem {
  kind: 'city' | 'painting' | 'museum' | 'artist';
  cityId: string;
  paintingId?: string;
  label: string;
  sublabel: string;
  thumbnail?: string;
}
