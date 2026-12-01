import { useEffect, useState } from 'react';
import { LinkFavicon } from '@/components/LinkFavicon';
import { getPreviewEntry } from '@/lib/previews/cache';

interface CoverCardBannerProps {
  url: string;
  title: string;
  faviconUrl?: string;
  collectionTint?: string;
}

/**
 * Fixed-height (~100px) top banner strip for Cover View cards.
 * Lazily reads cached screenshotBlob (with strict URL.revokeObjectURL cleanup)
 * or ogImageUrl from the v1.4 IndexedDB preview cache, falling back to a sleek
 * tint/accent gradient strip with centered favicon so card grids stay aligned.
 */
export function CoverCardBanner({
  url,
  faviconUrl,
  collectionTint,
}: CoverCardBannerProps) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [ogImageUrl, setOgImageUrl] = useState<string | null>(null);
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let createdObjectUrl: string | null = null;

    setImageFailed(false);
    setBlobUrl(null);
    setOgImageUrl(null);

    void getPreviewEntry(url).then((entry) => {
      if (!active || !entry) return;
      if (entry.screenshotBlob) {
        createdObjectUrl = URL.createObjectURL(entry.screenshotBlob);
        setBlobUrl(createdObjectUrl);
      } else if (entry.ogImageUrl) {
        setOgImageUrl(entry.ogImageUrl);
      }
    });

    return () => {
      active = false;
      if (createdObjectUrl) {
        URL.revokeObjectURL(createdObjectUrl);
      }
    };
  }, [url]);

  const activeImageSrc = !imageFailed ? (blobUrl ?? ogImageUrl) : null;
  // Neutral by default; a collection tint adds only a faint wash.
  const tintBase = collectionTint || 'var(--stash-text)';

  return (
    <div
      className="relative h-[100px] w-full shrink-0 overflow-hidden border-b border-hairline"
      style={{
        backgroundImage: `linear-gradient(135deg, color-mix(in srgb, ${tintBase} 7%, var(--stash-panel)) 0%, var(--stash-canvas) 100%)`,
      }}
    >
      {activeImageSrc ? (
        <img
          src={activeImageSrc}
          alt=""
          loading="lazy"
          draggable={false}
          onError={() => setImageFailed(true)}
          className="h-full w-full object-cover object-top"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center">
          <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-card bg-panel shadow-sm">
            <LinkFavicon url={url} faviconUrl={faviconUrl} size="lg" />
          </div>
        </div>
      )}
    </div>
  );
}
