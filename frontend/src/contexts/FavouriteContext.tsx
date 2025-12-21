"use client";

import { createContext, useContext, useState, useEffect, ReactNode } from "react";

type FavouriteContextType = {
  favourites: Set<string>;
  toggleFavourite: (songId: string) => void;
  isFavourite: (songId: string) => boolean;
};

const FavouriteContext = createContext<FavouriteContextType | undefined>(undefined);

export function FavouriteProvider({ children }: { children: ReactNode }) {
  const [favourites, setFavourites] = useState<Set<string>>(new Set());

  // Load favourites from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem("favourites");
      if (stored) {
        const parsed = JSON.parse(stored) as string[];
        setFavourites(new Set(parsed));
      }
    } catch (e) {
      console.error("Failed to load favourites:", e);
    }
  }, []);

  // Save favourites to localStorage whenever it changes
  useEffect(() => {
    try {
      localStorage.setItem("favourites", JSON.stringify(Array.from(favourites)));
    } catch (e) {
      console.error("Failed to save favourites:", e);
    }
  }, [favourites]);

  const toggleFavourite = (songId: string) => {
    setFavourites((prev) => {
      const next = new Set(prev);
      if (next.has(songId)) {
        next.delete(songId);
      } else {
        next.add(songId);
      }
      return next;
    });
  };

  const isFavourite = (songId: string) => {
    return favourites.has(songId);
  };

  return (
    <FavouriteContext.Provider value={{ favourites, toggleFavourite, isFavourite }}>
      {children}
    </FavouriteContext.Provider>
  );
}

export function useFavourites() {
  const context = useContext(FavouriteContext);
  if (context === undefined) {
    throw new Error("useFavourites must be used within a FavouriteProvider");
  }
  return context;
}

