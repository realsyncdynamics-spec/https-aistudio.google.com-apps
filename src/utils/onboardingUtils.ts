export interface RectBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface PopoverPlacement {
  top: number;
  left: number;
}

/**
 * Computes a union bounding rectangle around one or more target rectangles,
 * padded slightly for a clean spotlight frame.
 */
export function computeUnionRect(rects: RectBox[], pad = 6): RectBox | null {
  const valid = rects.filter((r) => r.width > 0 && r.height > 0);
  if (valid.length === 0) return null;

  const minLeft = Math.min(...valid.map((r) => r.left));
  const minTop = Math.min(...valid.map((r) => r.top));
  const maxRight = Math.max(...valid.map((r) => r.left + r.width));
  const maxBottom = Math.max(...valid.map((r) => r.top + r.height));

  return {
    left: Math.max(0, minLeft - pad),
    top: Math.max(0, minTop - pad),
    width: maxRight - minLeft + pad * 2,
    height: maxBottom - minTop + pad * 2,
  };
}

/**
 * Positions the onboarding popover card beside or below the spotlight target
 * while clamping strictly inside the visible viewport.
 */
export function computeSpotlightPopoverPosition(
  target: RectBox | null,
  viewportWidth: number,
  viewportHeight: number,
  cardWidth: number,
  cardHeight: number,
  preferredSide: 'bottom' | 'right' | 'left' = 'bottom',
): PopoverPlacement {
  const margin = 16;
  const gap = 16;

  if (!target) {
    return {
      left: Math.max(margin, Math.round((viewportWidth - cardWidth) / 2)),
      top: Math.max(margin, Math.round((viewportHeight - cardHeight) / 2)),
    };
  }

  let left = target.left;
  let top = target.top + target.height + gap;

  if (preferredSide === 'right') {
    left = target.left + target.width + gap;
    top = target.top + 32;
    if (left + cardWidth + margin > viewportWidth) {
      left = target.left - cardWidth - gap;
    }
  } else if (preferredSide === 'left') {
    left = target.left - cardWidth - gap;
    top = target.top + 32;
    if (left < margin) {
      left = target.left + target.width + gap;
    }
  } else {
    // 'bottom'
    left = target.left + target.width / 2 - cardWidth / 2;
    top = target.top + target.height + gap;
    if (top + cardHeight + margin > viewportHeight) {
      top = target.top - cardHeight - gap;
    }
  }

  const clampedLeft = Math.max(
    margin,
    Math.min(viewportWidth - cardWidth - margin, Math.round(left)),
  );
  const clampedTop = Math.max(
    margin,
    Math.min(viewportHeight - cardHeight - margin, Math.round(top)),
  );

  return { left: clampedLeft, top: clampedTop };
}
