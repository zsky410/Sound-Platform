"use client";

import { createContext, useContext, useState, useRef, ReactNode, useEffect, useCallback } from "react";
import { DEMO_DURATION_SECONDS } from "@/hooks/useSongPermissions";

type Song = {
  id: bigint;
  title: string;
  creator: string;
  audioUrl: string;
  coverUrl: string;
};

type PlayerContextType = {
  currentSong: Song | null;
  isPlaying: boolean;
  playlist: Song[];
  currentIndex: number;
  volume: number;
  isDemoMode: boolean;
  demoDuration: number;
  demoEnded: boolean;
  playSong: (song: Song, playlist?: Song[], hasLicense?: boolean) => void;
  togglePlay: () => void;
  nextSong: () => void;
  previousSong: () => void;
  setVolume: (volume: number) => void;
  setHasLicense: (hasLicense: boolean) => void;
  audioRef: React.RefObject<HTMLAudioElement> | null;
};

const PlayerContext = createContext<PlayerContextType | undefined>(undefined);

export function PlayerProvider({ children }: { children: ReactNode }) {
  const [currentSong, setCurrentSong] = useState<Song | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playlist, setPlaylist] = useState<Song[]>([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [volume, setVolumeState] = useState(1); // 0 to 1
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [demoEnded, setDemoEnded] = useState(false);
  const demoDuration = DEMO_DURATION_SECONDS;
  const audioRef = useRef<HTMLAudioElement>(null);

  // Set license status (can be called from outside)
  const setHasLicense = useCallback((hasLicense: boolean) => {
    setIsDemoMode(!hasLicense);
    if (hasLicense) {
      setDemoEnded(false);
    }
  }, []);

  const playSong = (song: Song, newPlaylist?: Song[], hasLicense: boolean = false) => {
    const isSameSong = currentSong?.id === song.id;

    // Set demo mode based on license
    setIsDemoMode(!hasLicense);
    setDemoEnded(false);

    // Update playlist if provided
    if (newPlaylist) {
      setPlaylist(newPlaylist);
      const index = newPlaylist.findIndex(s => s.id === song.id);
      setCurrentIndex(index >= 0 ? index : -1);
    }

    if (isSameSong && audioRef.current) {
      // Same song, just toggle play/pause
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        // If demo ended and still in demo mode, restart from beginning
        if (demoEnded && !hasLicense) {
          audioRef.current.currentTime = 0;
          setDemoEnded(false);
        }
        audioRef.current.play().catch(err => console.error("Play error:", err));
        setIsPlaying(true);
      }
    } else {
      // New song
      setCurrentSong(song);
      setIsPlaying(true);

      // Update index if in playlist
      if (newPlaylist) {
        const index = newPlaylist.findIndex(s => s.id === song.id);
        setCurrentIndex(index >= 0 ? index : -1);
      } else if (playlist.length > 0) {
        const index = playlist.findIndex(s => s.id === song.id);
        setCurrentIndex(index >= 0 ? index : -1);
      }

      // Wait for audio element to update
      setTimeout(() => {
        if (audioRef.current) {
          audioRef.current.load(); // Force reload
          audioRef.current.play().catch(err => console.error("Play error:", err));
        }
      }, 100);
    }
  };

  const nextSong = () => {
    if (playlist.length === 0 || currentIndex < 0 || currentIndex >= playlist.length - 1) {
      return;
    }
    const nextIndex = currentIndex + 1;
    const next = playlist[nextIndex];
    if (next) {
      setCurrentIndex(nextIndex);
      setCurrentSong(next);
      setIsPlaying(true);
      setTimeout(() => {
        if (audioRef.current) {
          audioRef.current.load();
          audioRef.current.play().catch(err => console.error("Play error:", err));
        }
      }, 100);
    }
  };

  const previousSong = () => {
    if (playlist.length === 0 || currentIndex <= 0) {
      return;
    }
    const prevIndex = currentIndex - 1;
    const prev = playlist[prevIndex];
    if (prev) {
      setCurrentIndex(prevIndex);
      setCurrentSong(prev);
      setIsPlaying(true);
      setTimeout(() => {
        if (audioRef.current) {
          audioRef.current.load();
          audioRef.current.play().catch(err => console.error("Play error:", err));
        }
      }, 100);
    }
  };

  const setVolume = (newVolume: number) => {
    const clampedVolume = Math.max(0, Math.min(1, newVolume));
    setVolumeState(clampedVolume);
    if (audioRef.current) {
      audioRef.current.volume = clampedVolume;
    }
  };

  const togglePlay = () => {
    if (!audioRef.current || !currentSong) return;

    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().catch(err => console.error("Play error:", err));
      setIsPlaying(true);
    }
  };

  // Sync isPlaying state with audio element
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);
    const handleEnded = () => {
      setIsPlaying(false);
      // Auto play next song when current ends
      if (playlist.length > 0 && currentIndex >= 0 && currentIndex < playlist.length - 1) {
        const nextIndex = currentIndex + 1;
        const next = playlist[nextIndex];
        if (next) {
          setCurrentIndex(nextIndex);
          setCurrentSong(next);
          setIsPlaying(true);
          setTimeout(() => {
            if (audioRef.current) {
              audioRef.current.load();
              audioRef.current.play().catch(err => console.error("Play error:", err));
            }
          }, 100);
        }
      }
    };

    audio.addEventListener("play", handlePlay);
    audio.addEventListener("pause", handlePause);
    audio.addEventListener("ended", handleEnded);

    return () => {
      audio.removeEventListener("play", handlePlay);
      audio.removeEventListener("pause", handlePause);
      audio.removeEventListener("ended", handleEnded);
    };
  }, [playlist, currentIndex]);

  // Sync volume with audio element
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  // Demo mode: pause at demo duration limit
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !isDemoMode) return;

    const handleDemoTimeUpdate = () => {
      if (audio.currentTime >= demoDuration) {
        audio.pause();
        setIsPlaying(false);
        setDemoEnded(true);
      }
    };

    audio.addEventListener("timeupdate", handleDemoTimeUpdate);
    return () => {
      audio.removeEventListener("timeupdate", handleDemoTimeUpdate);
    };
  }, [isDemoMode, demoDuration]);

  return (
    <PlayerContext.Provider
      value={{
        currentSong,
        isPlaying,
        playlist,
        currentIndex,
        volume,
        isDemoMode,
        demoDuration,
        demoEnded,
        playSong,
        togglePlay,
        nextSong,
        previousSong,
        setVolume,
        setHasLicense,
        audioRef,
      }}
    >
      {children}
    </PlayerContext.Provider>
  );
}

export function usePlayer() {
  const context = useContext(PlayerContext);
  if (context === undefined) {
    throw new Error("usePlayer must be used within a PlayerProvider");
  }
  return context;
}

