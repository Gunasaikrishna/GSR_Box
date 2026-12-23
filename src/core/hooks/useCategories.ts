import { useMemo } from 'react';
import { CATEGORY_ICONS } from '../constants/AppData';
import { useAppSelector } from '../store';
import { Category, CategoryInfo } from '../types';

export type CategoryMeta = CategoryInfo & { icon: string; emoji: string; tint: string };

const ORDER: Category[] = ['food', 'grocery', 'fashion'];

/** hex colour -> light background of the same colour (#RRGGBB + alpha) */
const tintOf = (hex: string) => (/^#[0-9a-f]{6}$/i.test(hex) ? `${hex}1F` : hex);

/**
 * Tabs as the server sends them (GET /app-config, refreshed by /customer/home): name, tagline, colour and order.
 * Only the icon / emoji are local.
 */
export function useCategories() {
  const fromConfig = useAppSelector(s => s.remote.config?.categories);
  return useMemo(() => {
    const server = new Map((fromConfig ?? []).map(c => [c.key, c]));
    const keys = fromConfig?.length ? fromConfig.map(c => c.key) : ORDER;
    const meta = {} as Record<Category, CategoryMeta>;
    for (const key of ORDER) {
      const c = server.get(key);
      const color = c?.color ?? '#0D4F3C';
      meta[key] = {
        key,
        label: c?.label ?? CATEGORY_ICONS[key].fallbackLabel,
        subtitle: c?.subtitle ?? '',
        color,
        tint: tintOf(color),
        image: c?.image,
        icon: CATEGORY_ICONS[key].icon,
        emoji: CATEGORY_ICONS[key].emoji,
      };
    }
    return { meta, list: keys.map(k => meta[k]) };
  }, [fromConfig]);
}
