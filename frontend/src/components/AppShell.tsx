"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ConnectButton } from "thirdweb/react";
import { client, chain } from "@/lib/thirdweb";
import { useState, useEffect } from "react";
import { usePlayer } from "@/contexts/PlayerContext";
import { useSearch } from "@/contexts/SearchContext";

type AppShellProps = {
  children: ReactNode;
};

function NavItem({
  href,
  label,
  icon
}: {
  href: string;
  label: string;
  icon: ReactNode;
}) {
  const pathname = usePathname();
  const active =
    pathname === href || (href !== "/" && pathname?.startsWith(href));

  return (
    <Link
      href={href}
      className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all ${
        active
          ? "bg-slate-800 text-white shadow-lg shadow-slate-900/50"
          : "text-slate-400 hover:text-white hover:bg-slate-800/60"
      }`}
    >
      <span className={active ? "text-emerald-400" : ""}>{icon}</span>
      <span>{label}</span>
    </Link>
  );
}

// Icons as SVG components
const HomeIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
    <polyline points="9 22 9 12 15 12 15 22"/>
  </svg>
);

const UserIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
    <circle cx="12" cy="7" r="4"/>
  </svg>
);

const SearchIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="11" cy="11" r="8"/>
    <path d="m21 21-4.35-4.35"/>
  </svg>
);

const MusicIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/>
  </svg>
);

export function AppShell({ children }: AppShellProps) {
  const { searchQuery, setSearchQuery } = useSearch();
  const {
    currentSong,
    isPlaying,
    togglePlay,
    nextSong,
    previousSong,
    volume,
    setVolume,
    audioRef,
    isDemoMode,
    demoDuration,
    demoEnded,
  } = usePlayer();
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const audio = audioRef?.current;
    if (!audio) return;

    const updateTime = () => {
      setCurrentTime(audio.currentTime);
    };

    const updateDuration = () => {
      if (isFinite(audio.duration)) {
        setDuration(audio.duration);
      }
    };

    const handleLoadedMetadata = () => {
      if (isFinite(audio.duration)) {
        console.log("Loaded metadata, duration:", audio.duration);
        setDuration(audio.duration);
      }
    };

    const handleCanPlay = () => {
      if (isFinite(audio.duration)) {
        console.log("Can play, duration:", audio.duration);
        setDuration(audio.duration);
      }
    };

    audio.addEventListener("timeupdate", updateTime);
    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    audio.addEventListener("durationchange", updateDuration);
    audio.addEventListener("canplay", handleCanPlay);

    // Initialize if already loaded
    if (isFinite(audio.duration)) {
      setDuration(audio.duration);
    }

    return () => {
      audio.removeEventListener("timeupdate", updateTime);
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audio.removeEventListener("durationchange", updateDuration);
      audio.removeEventListener("canplay", handleCanPlay);
    };
  }, [audioRef, currentSong]);

  const formatTime = (time: number) => {
    if (!isFinite(time)) return "0:00";
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!audioRef?.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const percent = (e.clientX - rect.left) / rect.width;
    audioRef.current.currentTime = percent * duration;
  };

  return (
    <div className="h-screen w-full bg-[#0f0f0f] text-slate-100 flex overflow-hidden">
      {/* Sidebar */}
      <aside className="hidden md:flex w-64 flex-col bg-[#1a1a1a] border-r border-slate-800/50 p-5 space-y-8">
        {/* Logo */}
        <div className="flex items-center gap-3 px-2">
          <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center text-white shadow-lg shadow-emerald-500/30">
            <MusicIcon />
          </div>
          <div>
            <div className="text-lg font-bold tracking-tight text-emerald-400">
              RhythmoTune
            </div>
            <div className="text-[10px] text-slate-500 uppercase tracking-wider">
              Web3 Music
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="space-y-2 flex-1">
          <NavItem href="/" label="Home" icon={<HomeIcon />} />
          <NavItem href="/profile" label="Profile" icon={<UserIcon />} />
        </nav>

        {/* Footer */}
        <div className="pt-4 border-t border-slate-800/50">
          <div className="px-2 text-[10px] text-slate-600">
            <p>Sepolia Testnet</p>
            <p className="mt-1">© {new Date().getFullYear()} RhythmoTune</p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="flex items-center justify-between px-6 py-4 border-b border-slate-800/50 bg-[#1a1a1a]/80 backdrop-blur-xl">
          {/* Search Bar */}
          <div className="flex-1 max-w-md">
            <div className="relative">
              <input
                type="text"
                placeholder="Search for a song"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[#2a2a2a] border border-slate-700/50 text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all"
              />
              <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none">
                <SearchIcon />
              </div>
            </div>
          </div>

          {/* User Profile & Actions */}
          <div className="flex items-center gap-4">
            {/* Connect Button with Thirdweb popup */}
            <div suppressHydrationWarning>
              <ConnectButton client={client} chain={chain} />
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto px-6 py-6">
          {children}
        </main>

        {/* Bottom Player */}
        <footer className="h-24 border-t border-slate-800/50 bg-[#1a1a1a]/95 backdrop-blur-xl flex items-center justify-between px-8">
          {/* Hidden audio element */}
          <audio
            ref={audioRef}
            src={currentSong?.audioUrl || undefined}
            preload="metadata"
            onError={(e) => console.error("Audio error:", e)}
          />

          {/* Currently Playing */}
          <div className="flex items-center gap-4 min-w-0 flex-1">
            <div className="relative h-14 w-14 rounded-lg bg-gradient-to-br from-slate-700 to-slate-900 flex-shrink-0 shadow-lg overflow-hidden">
              {currentSong?.coverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={currentSong.coverUrl}
                  alt={currentSong.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="h-full w-full flex items-center justify-center text-slate-600 text-xs">
                  <MusicIcon />
                </div>
              )}
              {/* Demo badge on cover */}
              {isDemoMode && currentSong && (
                <div className="absolute inset-0 bg-yellow-500/20 flex items-center justify-center">
                  <span className="text-[8px] font-bold text-yellow-400 bg-black/50 px-1 rounded">
                    DEMO
                  </span>
                </div>
              )}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-white truncate">
                {currentSong?.title || "No song playing"}
              </div>
              <div className="text-xs text-slate-500 truncate">
                {currentSong ? `${currentSong.creator.slice(0, 6)}...${currentSong.creator.slice(-4)}` : "Select a song to start"}
              </div>
            </div>
          </div>

          {/* Playback Controls */}
          <div className="flex flex-col items-center gap-2 flex-1 max-w-2xl px-8">
            <div className="flex items-center gap-6">
              <button
                onClick={previousSong}
                disabled={!currentSong}
                className="h-8 w-8 flex items-center justify-center rounded-full hover:bg-slate-700/50 transition-colors text-slate-400 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                title="Previous song"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M6 6h2v12H6zm3.5 6l8.5 6V6z"/>
                </svg>
              </button>
              <button
                onClick={togglePlay}
                disabled={!currentSong}
                className="h-11 w-11 flex items-center justify-center rounded-full bg-white hover:bg-slate-100 transition-all shadow-lg hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
                title={isPlaying ? "Pause" : "Play"}
              >
                {isPlaying ? (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="black">
                    <path d="M6 4h4v16H6zM14 4h4v16h-4z"/>
                  </svg>
                ) : (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="black">
                    <path d="M8 5v14l11-7z"/>
                  </svg>
                )}
              </button>
              <button
                onClick={nextSong}
                disabled={!currentSong}
                className="h-8 w-8 flex items-center justify-center rounded-full hover:bg-slate-700/50 transition-colors text-slate-400 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                title="Next song"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M16 18h2V6h-2zM6 18l8.5-6L6 6z"/>
                </svg>
              </button>
            </div>
            {/* Progress Bar */}
            <div className="w-full flex items-center gap-3">
              <span className="text-xs text-slate-500 w-10 text-right">{formatTime(currentTime)}</span>
              <div
                className="flex-1 h-1.5 bg-slate-700 rounded-full overflow-hidden cursor-pointer hover:h-2 transition-all relative"
                onClick={handleSeek}
              >
                {/* Demo limit indicator */}
                {isDemoMode && duration > demoDuration && (
                  <div
                    className="absolute top-0 h-full w-0.5 bg-yellow-500 z-10"
                    style={{ left: `${(demoDuration / duration) * 100}%` }}
                    title={`Demo limit: ${formatTime(demoDuration)}`}
                  />
                )}
                <div
                  className={`h-full rounded-full ${isDemoMode ? 'bg-gradient-to-r from-yellow-500 to-yellow-400' : 'bg-gradient-to-r from-emerald-500 to-emerald-400'}`}
                  style={{ width: `${duration > 0 && isFinite(duration) ? (currentTime / duration) * 100 : 0}%` }}
                ></div>
              </div>
              <span className="text-xs text-slate-500 w-10">
                {isDemoMode && duration > demoDuration
                  ? formatTime(demoDuration)
                  : formatTime(duration)}
              </span>
            </div>
          </div>

          {/* Additional Controls */}
          <div className="flex items-center gap-3 flex-1 justify-end">
            {/* Volume Control */}
            <div className="flex items-center gap-2 group">
              <button
                onClick={() => setVolume(volume > 0 ? 0 : 1)}
                className="h-8 w-8 flex items-center justify-center rounded-full hover:bg-slate-700/50 transition-colors text-slate-400 hover:text-white"
                title={volume > 0 ? "Mute" : "Unmute"}
              >
                {volume === 0 ? (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M11 5L6 9H2v6h4l5 4V5zM23 9l-6 6M17 9l6 6"/>
                  </svg>
                ) : volume < 0.5 ? (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M11 5L6 9H2v6h4l5 4V5zM15.54 8.46a5 5 0 0 1 0 7.07"/>
                  </svg>
                ) : (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M11 5L6 9H2v6h4l5 4V5zM19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/>
                  </svg>
                )}
              </button>
              <div className="w-24 h-8 flex items-center opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={volume}
                  onChange={(e) => setVolume(parseFloat(e.target.value))}
                  className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer"
                  style={{
                    background: `linear-gradient(to right, rgb(16, 185, 129) 0%, rgb(16, 185, 129) ${volume * 100}%, rgb(51, 65, 85) ${volume * 100}%, rgb(51, 65, 85) 100%)`,
                  }}
                  title={`Volume: ${Math.round(volume * 100)}%`}
                />
              </div>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}


