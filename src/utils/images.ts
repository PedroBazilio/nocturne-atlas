import type { Painting } from '../types';
import { WIKIMEDIA_MANIFEST } from '../data/imageManifest';

export function getPaintingImageUrl(
  painting: Pick<Painting, 'wikimediaFile' | 'imageUrl' | 'fullImageUrl'>,
  width: number = 640
): string {
  if (painting.wikimediaFile) {
    const entry =
      WIKIMEDIA_MANIFEST[painting.wikimediaFile] ??
      WIKIMEDIA_MANIFEST[painting.wikimediaFile.replace(/ /g, '_')];
    if (entry) {
      return width >= 1200 ? entry.full : entry.thumb;
    }
    const encoded = encodeURIComponent(painting.wikimediaFile.replace(/ /g, '_'));
    return `https://commons.wikimedia.org/wiki/Special:FilePath/${encoded}?width=${width}`;
  }
  if (width >= 1200 && painting.fullImageUrl) {
    return painting.fullImageUrl;
  }
  if (painting.imageUrl) {
    if (painting.imageUrl.includes('Special:FilePath') && !painting.imageUrl.includes('width=')) {
      return `${painting.imageUrl}?width=${width}`;
    }
    return painting.imageUrl;
  }
  return '';
}

export function getSignaturePainting(paintings: Painting[]): Painting | undefined {
  return paintings.find((p) => p.isSignature) ?? paintings[0];
}
