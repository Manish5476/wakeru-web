import { create } from 'zustand';

const WISHLIST_STORAGE_KEY = 'wakeru_wishlist_ids_v1';

function loadInitialWishlist(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(WISHLIST_STORAGE_KEY);
    if (!raw) return [];
    const saved: unknown = JSON.parse(raw);
    return Array.isArray(saved)
      ? saved.filter((id): id is string => typeof id === 'string')
      : [];
  } catch {
    return [];
  }
}

interface WishlistState {
  favoriteIds: string[];
  toggleFavorite: (id: string) => boolean;
  isFavorite: (id: string) => boolean;
  setFavorites: (ids: string[]) => void;
  clearFavorites: () => void;
}

export const useWishlistStore = create<WishlistState>((set, get) => ({
  favoriteIds: loadInitialWishlist(),
  toggleFavorite: (id) => {
    const current = get().favoriteIds;
    const exists = current.includes(id);
    const next = exists ? current.filter((x) => x !== id) : [...current, id];
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
    }
    set({ favoriteIds: next });
    return !exists;
  },
  isFavorite: (id) => get().favoriteIds.includes(id),
  setFavorites: (ids) => {
    const clean = ids.filter((x): x is string => typeof x === 'string');
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(clean));
      } catch {
        // ignore storage errors
      }
    }
    set({ favoriteIds: clean });
  },
  clearFavorites: () => {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(WISHLIST_STORAGE_KEY);
      } catch {
        // ignore storage errors
      }
    }
    set({ favoriteIds: [] });
  },
}));
