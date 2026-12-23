import React, { useState } from 'react';
import { WardrobeItem } from '../types';

export function resolveCutoutImage(item: WardrobeItem): { src: string; isCutout: boolean } {
  if (item.bgRemoved || item.img.startsWith('data:image/png')) {
    return { src: item.img, isCutout: true };
  }
  const match = item.img.match(/^\/assets\/([^/.]+)\.(jpg|jpeg|png)$/i);
  if (match && match[1] !== 'splash-silk' && match[1] !== 'welcome-rail') {
    const ver = match[1] === 'steel-watch' ? '?v=2' : '';
    return { src: `/assets/cutouts/${match[1]}.png${ver}`, isCutout: true };
  }
  return { src: item.img, isCutout: false };
}

interface CutoutSpriteProps {
  item: WardrobeItem;
  style?: React.CSSProperties;
  objectPosition?: string;
  shadow?: string;
}

const CutoutSprite: React.FC<CutoutSpriteProps> = ({
  item,
  style,
  objectPosition = 'center center',
  shadow = 'drop-shadow(0 6px 12px rgba(32, 25, 21, 0.09))',
}) => {
  const resolved = resolveCutoutImage(item);
  const [fallbackSrc, setFallbackSrc] = useState<string | null>(null);
  const src = fallbackSrc ?? resolved.src;
  const isTransparentCutout = fallbackSrc ? Boolean(item.bgRemoved) : resolved.isCutout;

  return (
    <div style={style}>
      <img
        src={src}
        alt={item.name}
        onError={() => {
          if (src !== item.img) setFallbackSrc(item.img);
        }}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'contain',
          objectPosition,
          display: 'block',
          mixBlendMode: isTransparentCutout ? 'normal' : 'multiply',
          filter: isTransparentCutout ? shadow : undefined,
        }}
      />
    </div>
  );
};

interface OutfitFlatlayBoardProps {
  items: WardrobeItem[];
  compact?: boolean;
  onItemClick?: (item: WardrobeItem) => void;
}

/**
 * Editorial layered silhouette over the card's warm cream template background:
 * - Top drapes slightly over the Bottom's waistband along one aligned center line
 * - Shoes overlap cleanly at the bottom-left trouser cuff
 * - Accessories float neatly alongside the right hip/thigh
 */
export const OutfitFlatlayBoard: React.FC<OutfitFlatlayBoardProps> = ({
  items,
  compact = false,
  onItemClick,
}) => {
  const dressItem = items.find((i) => i.category === 'Dresses');
  const topItem = dressItem ? undefined : items.find((i) => i.category === 'Tops');
  const bottomItem = dressItem ? undefined : items.find((i) => i.category === 'Bottoms');
  const shoeItem = items.find((i) => i.category === 'Shoes');
  const accessories = items.filter((i) => i.category === 'Accessories').slice(0, 2);

  const hasAcc = accessories.length > 0;
  const height = compact ? 172 : 248;

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height,
        borderRadius: 16,
        background: 'transparent',
        overflow: 'hidden',
      }}
    >
      {/* Full-length traditional dress, lehenga, or saree silhouette */}
      {dressItem && (
        <div
          onClick={onItemClick ? () => onItemClick(dressItem) : undefined}
          title={dressItem.name}
          style={{
            position: 'absolute',
            left: hasAcc ? '6%' : '16%',
            width: '68%',
            top: '3%',
            height: '91%',
            zIndex: 2,
            cursor: onItemClick ? 'pointer' : 'default',
          }}
        >
          <CutoutSprite
            item={dressItem}
            style={{ width: '100%', height: '100%' }}
            objectPosition="center center"
            shadow="drop-shadow(0 8px 16px rgba(32, 25, 21, 0.12))"
          />
        </div>
      )}

      {/* Bottom garment anchored behind the top hem on right-center editorial axis */}
      {bottomItem && (
        <div
          onClick={onItemClick ? () => onItemClick(bottomItem) : undefined}
          title={bottomItem.name}
          style={{
            position: 'absolute',
            right: hasAcc ? '3%' : '18%',
            width: '62%',
            top: topItem ? '38%' : '8%',
            height: topItem ? '58%' : '84%',
            zIndex: 2,
            cursor: onItemClick ? 'pointer' : 'default',
          }}
        >
          <CutoutSprite
            item={bottomItem}
            style={{ width: '100%', height: '100%' }}
            objectPosition="center top"
            shadow="drop-shadow(0 6px 14px rgba(32, 25, 21, 0.1))"
          />
        </div>
      )}

      {/* Top garment draped slightly above & over trouser waistband */}
      {topItem && (
        <div
          onClick={onItemClick ? () => onItemClick(topItem) : undefined}
          title={topItem.name}
          style={{
            position: 'absolute',
            right: hasAcc ? '2%' : '16%',
            width: '66%',
            top: '2%',
            height: bottomItem ? '44%' : '86%',
            zIndex: 3,
            cursor: onItemClick ? 'pointer' : 'default',
          }}
        >
          <CutoutSprite
            item={topItem}
            style={{ width: '100%', height: '100%' }}
            objectPosition={bottomItem ? 'center bottom' : 'center center'}
            shadow="drop-shadow(0 8px 14px rgba(32, 25, 21, 0.12))"
          />
        </div>
      )}

      {/* Shoes neatly anchored bottom-left beside trousers (editorial flatlay style) */}
      {shoeItem && (
        <div
          onClick={onItemClick ? () => onItemClick(shoeItem) : undefined}
          title={shoeItem.name}
          style={{
            position: 'absolute',
            left: '3%',
            bottom: '2%',
            width: '36%',
            height: '28%',
            zIndex: 4,
            cursor: onItemClick ? 'pointer' : 'default',
          }}
        >
          <CutoutSprite
            item={shoeItem}
            style={{ width: '100%', height: '100%' }}
            objectPosition="center bottom"
            shadow="drop-shadow(0 8px 14px rgba(32, 25, 21, 0.18))"
          />
        </div>
      )}

      {/* Accessories stacked cleanly down left column (sunglasses, watch, belt) */}
      {hasAcc && (
        <div
          style={{
            position: 'absolute',
            left: '3%',
            top: accessories.length === 1 ? '36%' : '22%',
            width: '30%',
            height: accessories.length === 1 ? '26%' : '45%',
            zIndex: 4,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: compact ? 6 : 10,
          }}
        >
          {accessories.map((acc) => (
            <div
              key={acc.id}
              onClick={onItemClick ? () => onItemClick(acc) : undefined}
              title={acc.name}
              style={{
                width: '100%',
                flex: 1,
                minHeight: 0,
                cursor: onItemClick ? 'pointer' : 'default',
              }}
            >
              <CutoutSprite
                item={acc}
                style={{ width: '100%', height: '100%' }}
                objectPosition="center center"
                shadow="drop-shadow(0 6px 12px rgba(32, 25, 21, 0.14))"
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
