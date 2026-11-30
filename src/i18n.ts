import type { ArtEra } from './types';

export type Locale = 'pt' | 'en';

export const LOCALE_STORAGE_KEY = 'nocturne-atlas:locale-v1';

export function loadInitialLocale(): Locale {
  try {
    const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (saved === 'pt' || saved === 'en') return saved;
  } catch {
    // ignore
  }
  return 'pt';
}

export const ERA_LABELS: Record<Locale, Record<ArtEra | 'All', string>> = {
  pt: {
    All: 'Todas as eras',
    Renaissance: 'Renascimento',
    Baroque: 'Barroco',
    Romanticism: 'Romantismo',
    Impressionism: 'Impressionismo',
    'Post-Impressionism': 'Pós-Impressionismo',
    Modern: 'Moderno',
    'East Asian': 'Arte Asiática'
  },
  en: {
    All: 'All eras',
    Renaissance: 'Renaissance',
    Baroque: 'Baroque',
    Romanticism: 'Romanticism',
    Impressionism: 'Impressionism',
    'Post-Impressionism': 'Post-Impressionism',
    Modern: 'Modern',
    'East Asian': 'East Asian'
  }
};

export const REGION_LABELS: Record<Locale, Record<string, string>> = {
  pt: {
    Europe: 'Europa',
    'North America': 'América do Norte',
    'South America': 'América do Sul',
    Asia: 'Ásia',
    Oceania: 'Oceania',
    Africa: 'África',
    'Middle East': 'Oriente Médio',
    'Live Discovery': 'Descoberta ao Vivo'
  },
  en: {
    Europe: 'Europe',
    'North America': 'North America',
    'South America': 'South America',
    Asia: 'Asia',
    Oceania: 'Oceania',
    Africa: 'Africa',
    'Middle East': 'Middle East',
    'Live Discovery': 'Live Discovery'
  }
};

export const KIND_LABELS: Record<Locale, Record<'city' | 'painting' | 'museum' | 'artist', string>> = {
  pt: {
    city: 'cidade',
    painting: 'obra',
    museum: 'museu',
    artist: 'artista'
  },
  en: {
    city: 'city',
    painting: 'painting',
    museum: 'museum',
    artist: 'artist'
  }
};

export const UI_COPY = {
  pt: {
    pageTitle: 'Nocturne Atlas · Pinturas Famosas por Cidade',
    returnHomeTitle: 'Voltar para o centro no Brasil',
    searchPlaceholder: 'Buscar cidade, artista, museu ou pintura...',
    clearSearch: 'Limpar busca',
    searchSuggestions: 'Sugestões de busca',
    searchingWikidata: (q: string) => `Buscando "${q}" na Wikidata...`,
    lookupLiveWikidata: (q: string) => `Buscar museus de "${q}" ao vivo na Wikidata`,
    randomBtn: 'Aleatória',
    randomTitle: 'Ir para uma obra-prima aleatória',
    savedBtn: 'Salvas',
    savedTitle: 'Ver lista de pinturas salvas',
    filterByEraAria: 'Filtrar por era artística',
    zoomIn: 'Aproximar',
    zoomOut: 'Afastar',
    resetWorld: 'Centralizar no Brasil',
    mapAria: 'Mapa interativo mundial de pinturas',
    showingMuseums: (count: number, city: string) =>
      `Mostrando ${count} ${count === 1 ? 'museu' : 'museus'} em ${city}`,
    zoomForMuseums: (city: string) => `Aproxime o zoom para ver os museus em ${city}`,
    famousPaintingsCount: (count: number) =>
      `${count} ${count === 1 ? 'pintura famosa' : 'pinturas famosas'}`,
    masterpiecesCount: (count: number) =>
      `${count} ${count === 1 ? 'obra-prima' : 'obras-primas'}`,
    museumsCount: (count: number) =>
      `${count} ${count === 1 ? 'museu' : 'museus'}`,
    worksCount: (count: number) =>
      `${count} ${count === 1 ? 'obra' : 'obras'}`,
    drawerAria: 'Painel curatorial',
    savedBucketListHeader: 'Lista de Desejos',
    liveWikidataHeader: 'Busca ao Vivo na Wikidata',
    curatorialIndexHeader: 'Índice Curatorial',
    liveBadge: 'Ao vivo',
    prevPainting: 'Pintura anterior',
    nextPainting: 'Próxima pintura',
    closePanel: 'Fechar painel',
    queryingCollections: (label: string) => `Consultando museus em ${label}...`,
    defaultError: 'Não foi possível encontrar pinturas famosas para esse local.',
    bucketListHeading: 'Lista de Desejos',
    bucketListSummary:
      'Pinturas que você salvou para ver pessoalmente. Clique em qualquer obra para voar até a cidade e o museu.',
    emptySavedTitle: 'Nenhuma pintura salva ainda',
    emptySavedDesc:
      'Clique no ícone de marcador em qualquer pintura para montar seu roteiro pessoal de museus.',
    removeFromSaved: (title: string) => `Remover ${title} dos salvos`,
    saveToList: (title: string) => `Salvar ${title} na lista`,
    savedInListBtn: 'Salva na Lista',
    saveToListBtn: 'Salvar na Lista',
    inspectBrushwork: 'Ver pinceladas',
    zoomLoupeBtn: 'Lupa HD',
    specMuseum: 'Museu',
    specMovement: 'Movimento',
    specGallery: 'Galeria',
    specDimensions: 'Dimensões',
    specMedium: 'Técnica',
    specEra: 'Era',
    filterByMuseum: 'Filtrar por museu',
    allMuseums: 'Todos os museus',
    mostFamousPaintings: 'Pinturas Mais Famosas',
    noEraWorksTitle: (era: string) => `Nenhuma obra de ${era} neste filtro`,
    noEraWorksDesc: (count: number, city: string) =>
      `Limpe o filtro de era para ver todas as ${count} pinturas famosas em ${city}.`,
    showAllEras: 'Mostrar todas as eras',
    loadingMoreCity: (city: string) => `Carregando mais pinturas de ${city} da Wikimedia...`,
    loadMoreCity: (city: string) => `Carregar mais pinturas de ${city} da Wikimedia`,
    addedMoreMsg: (count: number) =>
      `${count} ${count === 1 ? 'nova pintura adicionada' : 'novas pinturas adicionadas'} da Wikimedia.`,
    batchDuplicateMsg:
      'Esse lote já estava listado. Clique novamente para buscar mais fundo no arquivo.',
    allLoadedMsg: 'Todas as pinturas notáveis da Wikimedia para esta cidade já foram carregadas.',
    loadMoreErrMsg: 'Não foi possível acessar a Wikimedia agora. Tente novamente em instantes.',
    wikidataNotFound: (q: string) =>
      `Nenhuma pintura com imagem pública foi encontrada na Wikidata para "${q}". Tente outra cidade como Ouro Preto, Recife, Salvador ou Porto.`,
    wikidataNetworkErr: (q: string) =>
      `Não foi possível consultar a Wikidata para "${q}". Verifique sua conexão ou explore as cidades no mapa.`,
    loupeLoading: 'Carregando tela em alta resolução...',
    loupeClose: 'Fechar',
    loupeReset: 'Resetar zoom',
    loupeHint: 'Arraste para explorar as pinceladas · Use o scroll para zoom · Esc para fechar',
    languageToggleAria: 'Alternar idioma entre Português e Inglês'
  },
  en: {
    pageTitle: 'Nocturne Atlas · Famous Paintings by City',
    returnHomeTitle: 'Return to map center (Brazil)',
    searchPlaceholder: 'Search any city, artist, museum, or painting...',
    clearSearch: 'Clear search',
    searchSuggestions: 'Search suggestions',
    searchingWikidata: (q: string) => `Searching Wikidata for "${q}"...`,
    lookupLiveWikidata: (q: string) => `Look up "${q}" museums live via Wikidata`,
    randomBtn: 'Random',
    randomTitle: 'Jump to a random masterpiece',
    savedBtn: 'Saved',
    savedTitle: 'View saved paintings',
    filterByEraAria: 'Filter by art era',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    resetWorld: 'Center on Brazil',
    mapAria: 'Interactive world art map',
    showingMuseums: (count: number, city: string) =>
      `Showing ${count} museum ${count === 1 ? 'location' : 'locations'} in ${city}`,
    zoomForMuseums: (city: string) => `Zoom in to view museum pins in ${city}`,
    famousPaintingsCount: (count: number) =>
      `${count} famous ${count === 1 ? 'painting' : 'paintings'}`,
    masterpiecesCount: (count: number) =>
      `${count} ${count === 1 ? 'masterpiece' : 'masterpieces'}`,
    museumsCount: (count: number) =>
      `${count} ${count === 1 ? 'museum' : 'museums'}`,
    worksCount: (count: number) =>
      `${count} ${count === 1 ? 'work' : 'works'}`,
    drawerAria: 'Curatorial panel',
    savedBucketListHeader: 'Saved Bucket List',
    liveWikidataHeader: 'Live Wikidata Lookup',
    curatorialIndexHeader: 'Curatorial Index',
    liveBadge: 'Live',
    prevPainting: 'Previous painting',
    nextPainting: 'Next painting',
    closePanel: 'Close panel',
    queryingCollections: (label: string) => `Querying museum collections in ${label}...`,
    defaultError: 'Could not find famous museum paintings for that location.',
    bucketListHeading: 'Bucket List',
    bucketListSummary:
      'Paintings you have bookmarked to see in person. Select any work to fly to its city and museum.',
    emptySavedTitle: 'No saved paintings yet',
    emptySavedDesc:
      'Click the bookmark icon on any painting in a city collection to build your personal museum itinerary.',
    removeFromSaved: (title: string) => `Remove ${title} from Bucket List`,
    saveToList: (title: string) => `Save ${title} to Bucket List`,
    savedInListBtn: 'Saved in Bucket List',
    saveToListBtn: 'Save to Bucket List',
    inspectBrushwork: 'Inspect brushwork',
    zoomLoupeBtn: 'Zoom Loupe',
    specMuseum: 'Museum',
    specMovement: 'Movement',
    specGallery: 'Gallery',
    specDimensions: 'Dimensions',
    specMedium: 'Medium',
    specEra: 'Era',
    filterByMuseum: 'Filter by museum',
    allMuseums: 'All museums',
    mostFamousPaintings: 'Most Famous Paintings',
    noEraWorksTitle: (era: string) => `No ${era} works in this filter`,
    noEraWorksDesc: (count: number, city: string) =>
      `Clear the active era filter to view all ${count} famous paintings in ${city}.`,
    showAllEras: 'Show all eras',
    loadingMoreCity: (city: string) => `Loading more ${city} paintings from Wikimedia...`,
    loadMoreCity: (city: string) => `Load more ${city} paintings from Wikimedia`,
    addedMoreMsg: (count: number) =>
      `Added ${count} more ${count === 1 ? 'painting' : 'paintings'} from Wikimedia.`,
    batchDuplicateMsg:
      'Batch matched works already listed. Click again to load deeper in the archive.',
    allLoadedMsg: 'All notable Wikimedia paintings for this city are now shown.',
    loadMoreErrMsg: 'Could not reach Wikimedia right now. Please try again in a moment.',
    wikidataNotFound: (q: string) =>
      `No museum paintings with public imagery were found on Wikidata for "${q}". Try a major city name such as Antwerp, Brussels, Stockholm, or Kyoto.`,
    wikidataNetworkErr: (q: string) =>
      `Could not reach Wikidata to look up "${q}". Check your network connection or browse the curated cities on the map.`,
    loupeLoading: 'Loading high-resolution canvas...',
    loupeClose: 'Close',
    loupeReset: 'Reset view',
    loupeHint: 'Drag to pan brushwork · Scroll to zoom · Press Esc to close',
    languageToggleAria: 'Switch language between Portuguese and English'
  }
} as const;
