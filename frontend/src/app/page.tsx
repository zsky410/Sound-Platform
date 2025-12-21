"use client";
import {
  TransactionButton,
  useActiveAccount,
  useReadContract,
} from "thirdweb/react";
import { prepareContractCall } from "thirdweb";
import { contract } from "@/lib/contract";
import { useEffect, useState, useMemo } from "react";
import { readContract } from "thirdweb";
import Link from "next/link";
import { usePlayer } from "@/contexts/PlayerContext";
import { useSearch } from "@/contexts/SearchContext";
import { useFavourites } from "@/contexts/FavouriteContext";
import { useToast } from "@/contexts/ToastContext";

type Song = {
  id: bigint;
  creator: string;
  audioUrl: string;
  coverUrl: string;
  title: string;
  price: bigint;
  salesCount: bigint;
  isDeleted?: boolean;
};

// Raw song data from contract (can be object or tuple)
type RawSongData =
  | {
      id?: bigint | string | number;
      creator?: string;
      audioUrl?: string;
      coverUrl?: string;
      title?: string;
      price?: bigint | string | number;
      salesCount?: bigint | string | number;
      isDeleted?: boolean;
      [key: number]: unknown; // Allow tuple access
    }
  | (bigint | string | number | boolean | undefined)[]; // Tuple format

async function uploadToR2(file: File): Promise<string> {
  const fd = new FormData();
  fd.append("file", file);

  const res = await fetch("/api/upload", {
    method: "POST",
    body: fd,
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || "Upload failed");
  }

  const data = (await res.json()) as { url: string };
  return data.url;
}

function UploadForm({ onUploaded }: { onUploaded?: () => void }) {
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [priceEth, setPriceEth] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const priceInWei =
    priceEth && !Number.isNaN(Number(priceEth))
      ? BigInt(Math.floor(Number(priceEth) * 1e18))
      : BigInt(0);

  const canSubmit =
    !!title &&
    !!audioFile &&
    !!coverFile &&
    priceInWei !== BigInt(0) &&
    !isUploading;

  return (
    <div className="space-y-4">
      <input
        className="w-full rounded-xl bg-[#1a1a1a] border border-slate-700/50 px-4 py-3 text-sm text-white placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all"
        placeholder="Song title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <label className="text-xs font-medium text-slate-400 uppercase tracking-wider">
            Audio File
          </label>
          <div className="relative">
            <input
              type="file"
              accept="audio/*"
              className="hidden"
              id="audio-upload"
              onChange={(e) => {
                const f = e.target.files?.[0] || null;
                setAudioFile(f);
              }}
            />
            <label
              htmlFor="audio-upload"
              className="flex items-center justify-center gap-2 w-full rounded-xl border-2 border-dashed border-slate-700 hover:border-emerald-500/50 bg-[#1a1a1a] hover:bg-slate-800/50 px-4 py-6 cursor-pointer transition-all group"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="text-slate-500 group-hover:text-emerald-400 transition-colors"
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
              <span className="text-xs text-slate-400 group-hover:text-emerald-400 transition-colors">
                {audioFile ? audioFile.name : "Choose audio"}
              </span>
            </label>
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-medium text-slate-400 uppercase tracking-wider">
            Cover Image
          </label>
          <div className="relative">
            <input
              type="file"
              accept="image/*"
              className="hidden"
              id="cover-upload"
              onChange={(e) => {
                const f = e.target.files?.[0] || null;
                setCoverFile(f);
              }}
            />
            <label
              htmlFor="cover-upload"
              className="flex items-center justify-center gap-2 w-full rounded-xl border-2 border-dashed border-slate-700 hover:border-emerald-500/50 bg-[#1a1a1a] hover:bg-slate-800/50 px-4 py-6 cursor-pointer transition-all group"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="text-slate-500 group-hover:text-emerald-400 transition-colors"
              >
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <polyline points="21 15 16 10 5 21" />
              </svg>
              <span className="text-xs text-slate-400 group-hover:text-emerald-400 transition-colors">
                {coverFile ? coverFile.name : "Choose image"}
              </span>
            </label>
          </div>
        </div>
      </div>

      <div className="flex gap-3 items-center">
        <input
          className="flex-1 rounded-xl bg-[#1a1a1a] border border-slate-700/50 px-4 py-3 text-sm text-white placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all"
          placeholder="Price in ETH (e.g. 0.001)"
          value={priceEth}
          onChange={(e) => setPriceEth(e.target.value)}
        />
        <TransactionButton
          className="rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 px-6 py-3 text-sm font-bold text-white transition-all shadow-lg shadow-emerald-500/30 hover:shadow-emerald-500/50 disabled:opacity-50 disabled:cursor-not-allowed"
          disabled={!canSubmit}
          transaction={async () => {
            if (!audioFile || !coverFile) {
              throw new Error("Please select both audio and cover files");
            }
            setIsUploading(true);
            setError(null);
            try {
              // 1. Upload audio and cover to IPFS/R2
              const [audioUrl, coverUrl] = await Promise.all([
                uploadToR2(audioFile),
                uploadToR2(coverFile),
              ]);

              // 2. Create NFT metadata JSON (ERC721 standard)
              const metadata = {
                name: title,
                description: `Music NFT: ${title} - Minted on RhythmoTune`,
                image: coverUrl,
                animation_url: audioUrl, // For audio playback on OpenSea
                external_url: "https://rhythmotune.com",
                attributes: [
                  {
                    trait_type: "Type",
                    value: "Music",
                  },
                  {
                    trait_type: "Price (ETH)",
                    value: priceEth,
                  },
                  {
                    trait_type: "Audio Format",
                    value: audioFile.type || "audio/mpeg",
                  },
                ],
                properties: {
                  audio: audioUrl,
                  cover: coverUrl,
                  title: title,
                  price: priceEth,
                },
              };

              // 3. Upload metadata JSON to IPFS
              const metadataBlob = new Blob([JSON.stringify(metadata)], {
                type: "application/json",
              });
              const metadataFile = new File([metadataBlob], "metadata.json", {
                type: "application/json",
              });
              const tokenURI = await uploadToR2(metadataFile);

              // 4. Call createSong with tokenURI
              return prepareContractCall({
                contract,
                method: "createSong",
                params: [audioUrl, coverUrl, title, priceInWei, tokenURI],
              });
            } catch (e: unknown) {
              const errorMessage =
                e instanceof Error ? e.message : "Upload failed";
              setError(errorMessage);
              throw e;
            } finally {
              setIsUploading(false);
            }
          }}
          onTransactionConfirmed={(receipt) => {
            console.log("NFT minted successfully!", receipt);
            setTitle("");
            setAudioFile(null);
            setCoverFile(null);
            setPriceEth("");
            onUploaded?.();
          }}
        >
          {isUploading ? "⏳ Uploading to IPFS..." : "🎵 Mint NFT"}
        </TransactionButton>
      </div>
      {error && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3">
          <p className="text-xs text-red-400 font-medium">⚠️ {error}</p>
        </div>
      )}
    </div>
  );
}

export default function Home() {
  const account = useActiveAccount();
  const { playSong } = usePlayer();
  const { searchQuery } = useSearch();
  const { toggleFavourite, isFavourite } = useFavourites();
  const { showToast } = useToast();
  const { data: songs, refetch } = useReadContract({
    contract,
    method: "getAllSongs",
    params: [],
  });

  // State for delete confirmation modal
  const [deleteSongId, setDeleteSongId] = useState<bigint | null>(null);
  const [deleteSongTitle, setDeleteSongTitle] = useState<string>("");

  const parsedSongs = useMemo<Song[]>(() => {
    if (!songs) return [];

    try {
      return (
        (songs as RawSongData[])
          .map((s, idx) => {
            // tuple order: [id, creator, audioUrl, coverUrl, title, price, salesCount, isDeleted]
            // Handle both object and tuple formats
            const isObject = typeof s === "object" && !Array.isArray(s);
            const isDeletedValue = isObject
              ? (s as { isDeleted?: boolean }).isDeleted
              : Array.isArray(s) && s[7] !== undefined
              ? s[7]
              : false;

            const getId = () => {
              if (isObject) return (s as { id?: bigint | string | number }).id;
              return Array.isArray(s) ? s[0] : undefined;
            };

            const getCreator = () => {
              if (isObject) return (s as { creator?: string }).creator;
              return Array.isArray(s) ? s[1] : undefined;
            };

            const getAudioUrl = () => {
              if (isObject) return (s as { audioUrl?: string }).audioUrl;
              return Array.isArray(s) ? s[2] : undefined;
            };

            const getCoverUrl = () => {
              if (isObject) return (s as { coverUrl?: string }).coverUrl;
              return Array.isArray(s) ? s[3] : undefined;
            };

            const getTitle = () => {
              if (isObject) return (s as { title?: string }).title;
              return Array.isArray(s) ? s[4] : undefined;
            };

            const getPrice = () => {
              if (isObject)
                return (s as { price?: bigint | string | number }).price;
              return Array.isArray(s) ? s[5] : undefined;
            };

            const getSalesCount = () => {
              if (isObject)
                return (s as { salesCount?: bigint | string | number })
                  .salesCount;
              return Array.isArray(s) ? s[6] : undefined;
            };

            return {
              id: BigInt(getId() ?? idx),
              creator: (getCreator() ?? "") as string,
              audioUrl: (getAudioUrl() ?? "") as string,
              coverUrl: (getCoverUrl() ?? "") as string,
              title: (getTitle() ?? "") as string,
              price: BigInt(getPrice() ?? BigInt(0)),
              salesCount: BigInt(getSalesCount() ?? BigInt(0)),
              isDeleted: isDeletedValue === true || isDeletedValue === "true",
            } satisfies Song;
          })
          // Filter out deleted songs and invalid URLs
          .filter((song) => {
            // Filter out deleted songs
            if (song.isDeleted) return false;

            // Filter out invalid URLs
            const hasValidAudioUrl =
              song.audioUrl &&
              song.audioUrl.trim() !== "" &&
              (song.audioUrl.startsWith("http") ||
                song.audioUrl.startsWith("ipfs://"));
            const hasValidCoverUrl =
              song.coverUrl &&
              song.coverUrl.trim() !== "" &&
              (song.coverUrl.startsWith("http") ||
                song.coverUrl.startsWith("ipfs://"));
            return hasValidAudioUrl && hasValidCoverUrl;
          })
      );
    } catch (e) {
      console.error("Parse songs error", e);
      return [];
    }
  }, [songs]);

  const [purchasedSongIds, setPurchasedSongIds] = useState<Set<string>>(
    new Set()
  );

  const [sortBy, setSortBy] = useState<
    "newest" | "price-asc" | "price-desc" | "sales-desc"
  >("newest");
  const [filterBy, setFilterBy] = useState<"all" | "created" | "purchased">(
    "all"
  );

  useEffect(() => {
    if (!account?.address || parsedSongs.length === 0) return;

    let cancelled = false;

    (async () => {
      try {
        const results = await Promise.all(
          parsedSongs.map(
            (song) =>
              readContract({
                contract,
                method: "hasUserPurchased",
                params: [song.id, account.address as string],
              }) as Promise<boolean>
          )
        );

        if (cancelled) return;

        const next = new Set<string>();
        results.forEach((ok, i) => {
          if (ok) next.add(parsedSongs[i].id.toString());
        });
        setPurchasedSongIds(next);
      } catch (e) {
        console.error("hasUserPurchased checks failed", e);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [account?.address, parsedSongs]);

  const displaySongs = useMemo(() => {
    let list = [...parsedSongs];

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      list = list.filter((s) => {
        const title = (s.title || "").toLowerCase();
        const creator = s.creator.toLowerCase();
        return title.includes(query) || creator.includes(query);
      });
    }

    if (filterBy === "created" && account?.address) {
      const addr = account.address.toLowerCase();
      list = list.filter((s) => s.creator.toLowerCase() === addr);
    } else if (filterBy === "purchased" && account?.address) {
      list = list.filter((s) => purchasedSongIds.has(s.id.toString()));
    }

    list.sort((a, b) => {
      if (sortBy === "newest") return Number(b.id - a.id);
      if (sortBy === "price-asc") return Number(a.price - b.price);
      if (sortBy === "price-desc") return Number(b.price - a.price);
      if (sortBy === "sales-desc") return Number(b.salesCount - a.salesCount);
      return 0;
    });

    return list;
  }, [parsedSongs, searchQuery, filterBy, sortBy, account, purchasedSongIds]);

  const featuredSongs = displaySongs; // Show all songs in carousel
  const popularSongs = displaySongs.slice(0, 6);

  // Coverflow state
  const [currentIndex, setCurrentIndex] = useState(0);

  const goToPrev = () => {
    setCurrentIndex((prev) =>
      prev === 0 ? featuredSongs.length - 1 : prev - 1
    );
  };

  const goToNext = () => {
    setCurrentIndex((prev) =>
      prev === featuredSongs.length - 1 ? 0 : prev + 1
    );
  };

  return (
    <div className="space-y-8">
      {/* Coverflow Carousel - Full Width, break out of padding */}
      {featuredSongs.length > 0 && (
        <section className="relative h-[500px] -mx-6 px-6">
          {/* No background - blend with main */}

          {/* Navigation Arrows */}
          <button
            onClick={goToPrev}
            className="absolute left-4 top-1/2 -translate-y-1/2 z-20 h-12 w-12 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-sm flex items-center justify-center transition-all hover:scale-110"
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="white"
              strokeWidth="2"
            >
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
          <button
            onClick={goToNext}
            className="absolute right-4 top-1/2 -translate-y-1/2 z-20 h-12 w-12 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-sm flex items-center justify-center transition-all hover:scale-110"
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="white"
              strokeWidth="2"
            >
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>

          {/* Coverflow Container */}
          <div
            className="relative h-full flex items-center justify-center"
            style={{
              perspective: "1200px",
              perspectiveOrigin: "center center",
            }}
          >
            {featuredSongs.map((song, idx) => {
              const songIdStr = song.id.toString();
              const isFav = isFavourite(songIdStr);
              const isPurchasedFeatured = purchasedSongIds.has(songIdStr);
              const isCreatorFeatured =
                account?.address &&
                song.creator.toLowerCase() === account.address.toLowerCase();

              // Calculate circular offset for infinite loop
              let offset = idx - currentIndex;
              const totalSongs = featuredSongs.length;

              // Wrap around for circular effect - always take the shortest path
              if (totalSongs > 0) {
                if (offset > totalSongs / 2) {
                  offset = offset - totalSongs;
                } else if (offset < -totalSongs / 2) {
                  offset = offset + totalSongs;
                }
              }

              const absOffset = Math.abs(offset);

              // Calculate transform values
              const translateX = offset * 280; // Spacing between cards
              const translateZ = absOffset === 0 ? 0 : -150 * absOffset;
              const rotateY = offset * -35; // Rotation angle
              const scale =
                absOffset === 0 ? 1 : Math.max(0.6, 1 - absOffset * 0.15);
              const opacity =
                absOffset <= 2 ? Math.max(0.3, 1 - absOffset * 0.3) : 0;
              const zIndex = 10 - absOffset;

              return (
                <div
                  key={song.id.toString()}
                  className="absolute cursor-pointer transition-all duration-500 ease-out"
                  style={{
                    transform: `translateX(${translateX}px) translateZ(${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
                    opacity,
                    zIndex,
                  }}
                  onClick={() => setCurrentIndex(idx)}
                >
                  <div className="relative w-[400px] h-[300px] rounded-2xl overflow-hidden shadow-2xl shadow-black/50 group">
                    {/* Cover Image */}
                    {song.coverUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={song.coverUrl}
                        alt={song.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="h-full w-full bg-gradient-to-br from-emerald-600 to-cyan-600" />
                    )}

                    {/* Badge: CREATOR for created songs, LICENSED for purchased songs, DEMO for others */}
                    {!isPurchasedFeatured ? (
                      <div className="absolute top-3 left-3 z-10 px-2 py-0.5 rounded text-[10px] font-bold bg-yellow-500/90 text-black">
                        DEMO 20s
                      </div>
                    ) : isCreatorFeatured ? (
                      <div className="absolute top-3 left-3 z-10 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/90 text-white">
                        CREATOR
                      </div>
                    ) : (
                      <div className="absolute top-3 left-3 z-10 px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/90 text-white">
                        LICENSED
                      </div>
                    )}

                    {/* Favourite Button */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        const wasFavourite = isFavourite(songIdStr);
                        toggleFavourite(songIdStr);
                        if (!wasFavourite) {
                          showToast("Đã thêm vào yêu thích", "success");
                        } else {
                          showToast("Đã xóa khỏi yêu thích", "info");
                        }
                      }}
                      className="absolute top-3 right-3 z-10 h-9 w-9 flex items-center justify-center rounded-full bg-black/50 hover:bg-black/70 backdrop-blur-sm transition-all"
                    >
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill={isFav ? "currentColor" : "none"}
                        stroke="currentColor"
                        strokeWidth="2"
                        className={isFav ? "text-red-500" : "text-white"}
                      >
                        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                      </svg>
                    </button>

                    {/* Gradient Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />

                    {/* Content */}
                    <div className="absolute bottom-0 left-0 right-0 p-5">
                      <h3 className="text-xl font-bold text-white mb-1 line-clamp-1">
                        {song.title || `Song #${song.id.toString()}`}
                      </h3>
                      <p className="text-sm text-slate-300 line-clamp-2">
                        {song.creator.slice(0, 6)}...{song.creator.slice(-4)}
                      </p>
                    </div>

                    {/* Play button for active slide */}
                    {absOffset === 0 && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            playSong(
                              {
                                id: song.id,
                                title:
                                  song.title || `Song #${song.id.toString()}`,
                                creator: song.creator,
                                audioUrl: song.audioUrl,
                                coverUrl: song.coverUrl,
                              },
                              featuredSongs.map((s) => ({
                                id: s.id,
                                title: s.title || `Song #${s.id.toString()}`,
                                creator: s.creator,
                                audioUrl: s.audioUrl,
                                coverUrl: s.coverUrl,
                              })),
                              purchasedSongIds.has(songIdStr) // hasLicense
                            );
                          }}
                          className="h-16 w-16 rounded-full bg-white/90 hover:bg-white hover:scale-110 flex items-center justify-center transition-all shadow-2xl"
                        >
                          <svg
                            width="28"
                            height="28"
                            viewBox="0 0 24 24"
                            fill="black"
                          >
                            <path d="M8 5v14l11-7z" />
                          </svg>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Dots Indicator */}
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-2 z-20">
            {featuredSongs.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentIndex(idx)}
                className={`h-2 rounded-full transition-all ${
                  idx === currentIndex
                    ? "w-6 bg-white"
                    : "w-2 bg-white/40 hover:bg-white/60"
                }`}
              />
            ))}
          </div>
        </section>
      )}

      {/* Content Container */}
      <div className="mx-auto max-w-7xl space-y-8">
        {/* Upload Section */}
        <section className="rounded-3xl bg-gradient-to-br from-[#2a2a2a] to-[#1a1a1a] border border-slate-800/50 p-8 shadow-2xl">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-start">
            <div>
              <h1 className="text-3xl font-bold tracking-tight mb-3 bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
                Upload Your Music
              </h1>
              <p className="text-sm text-slate-400 leading-relaxed">
                Share your tracks on the blockchain. Upload to Cloudflare R2 and
                sell on
                <span className="font-semibold text-emerald-400">
                  {" "}
                  Sepolia
                </span>{" "}
                network.
              </p>
            </div>
            <UploadForm onUploaded={() => refetch()} />
          </div>
        </section>

        {/* Category Pills */}
        <section>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold">Select Categories</h2>
            <div className="flex gap-2">
              <button className="h-9 w-9 rounded-full bg-[#2a2a2a] hover:bg-slate-700 flex items-center justify-center transition-colors">
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </button>
              <button className="h-9 w-9 rounded-full bg-[#2a2a2a] hover:bg-slate-700 flex items-center justify-center transition-colors">
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </button>
            </div>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap gap-3 mb-8">
            <button
              onClick={() => setFilterBy("all")}
              className={`px-6 py-2.5 rounded-full text-sm font-medium transition-all ${
                filterBy === "all"
                  ? "bg-emerald-500 text-white shadow-lg shadow-emerald-500/30"
                  : "bg-[#2a2a2a] text-slate-400 hover:bg-slate-700 hover:text-white"
              }`}
            >
              All
            </button>
            <button
              onClick={() => setFilterBy("purchased")}
              className={`px-6 py-2.5 rounded-full text-sm font-medium transition-all ${
                filterBy === "purchased"
                  ? "bg-emerald-500 text-white shadow-lg shadow-emerald-500/30"
                  : "bg-[#2a2a2a] text-slate-400 hover:bg-slate-700 hover:text-white"
              }`}
            >
              Purchased
            </button>
            <button
              onClick={() => setFilterBy("created")}
              className={`px-6 py-2.5 rounded-full text-sm font-medium transition-all ${
                filterBy === "created"
                  ? "bg-emerald-500 text-white shadow-lg shadow-emerald-500/30"
                  : "bg-[#2a2a2a] text-slate-400 hover:bg-slate-700 hover:text-white"
              }`}
            >
              My Songs
            </button>

            {/* Sort Pills */}
            <div className="ml-auto flex gap-2 items-center">
              <span className="text-xs text-slate-500 mr-2">Sort by:</span>
              <button
                onClick={() => setSortBy("newest")}
                className={`px-4 py-2 rounded-full text-xs font-medium transition-all ${
                  sortBy === "newest"
                    ? "bg-slate-700 text-white"
                    : "bg-[#2a2a2a] text-slate-400 hover:bg-slate-700"
                }`}
              >
                Newest
              </button>
              <button
                onClick={() => setSortBy("price-asc")}
                className={`px-4 py-2 rounded-full text-xs font-medium transition-all ${
                  sortBy === "price-asc"
                    ? "bg-slate-700 text-white"
                    : "bg-[#2a2a2a] text-slate-400 hover:bg-slate-700"
                }`}
              >
                Price ↑
              </button>
              <button
                onClick={() => setSortBy("price-desc")}
                className={`px-4 py-2 rounded-full text-xs font-medium transition-all ${
                  sortBy === "price-desc"
                    ? "bg-slate-700 text-white"
                    : "bg-[#2a2a2a] text-slate-400 hover:bg-slate-700"
                }`}
              >
                Price ↓
              </button>
              <button
                onClick={() => setSortBy("sales-desc")}
                className={`px-4 py-2 rounded-full text-xs font-medium transition-all ${
                  sortBy === "sales-desc"
                    ? "bg-slate-700 text-white"
                    : "bg-[#2a2a2a] text-slate-400 hover:bg-slate-700"
                }`}
              >
                Best Selling
              </button>
            </div>
          </div>
        </section>

        {/* Popular Songs */}
        <section>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold">Popular songs</h2>
            <div className="flex gap-2">
              <button className="h-9 w-9 rounded-full bg-[#2a2a2a] hover:bg-slate-700 flex items-center justify-center transition-colors">
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </button>
              <button className="h-9 w-9 rounded-full bg-[#2a2a2a] hover:bg-slate-700 flex items-center justify-center transition-colors">
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </button>
            </div>
          </div>

          {displaySongs.length === 0 ? (
            <div className="text-center py-16">
              <div className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-slate-800/50 mb-4">
                <svg
                  width="32"
                  height="32"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.35-4.35" />
                </svg>
              </div>
              <p className="text-slate-500">
                No songs found matching your filters.
              </p>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {displaySongs.map((song) => {
                const priceEth = Number(song.price) / 1e18;
                const shortCreator = `${song.creator.slice(
                  0,
                  6
                )}...${song.creator.slice(-4)}`;
                const isPurchased = purchasedSongIds.has(song.id.toString());
                const isCreator =
                  account?.address &&
                  song.creator.toLowerCase() === account.address.toLowerCase();
                const songIdStr = song.id.toString();
                const isFav = isFavourite(songIdStr);

                return (
                  <div
                    key={song.id.toString()}
                    className="group rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700/50 shadow-xl overflow-hidden transition-all duration-300 hover:shadow-2xl hover:shadow-emerald-500/20 hover:border-emerald-500/30"
                  >
                    {/* Cover Image */}
                    <div className="relative aspect-square bg-slate-800 overflow-hidden">
                      {song.coverUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={song.coverUrl}
                          alt={song.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-700 to-slate-900">
                          <svg
                            width="64"
                            height="64"
                            viewBox="0 0 24 24"
                            fill="currentColor"
                            className="text-slate-600"
                          >
                            <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z" />
                          </svg>
                        </div>
                      )}

                      {/* Favourite Button */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          const wasFavourite = isFavourite(songIdStr);
                          toggleFavourite(songIdStr);
                          if (!wasFavourite) {
                            showToast("Đã thêm vào yêu thích", "success");
                          } else {
                            showToast("Đã xóa khỏi yêu thích", "info");
                          }
                        }}
                        className="absolute top-2 right-2 z-10 h-8 w-8 flex items-center justify-center rounded-full bg-black/50 hover:bg-black/70 backdrop-blur-sm transition-all"
                      >
                        <svg
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          fill={isFav ? "currentColor" : "none"}
                          stroke="currentColor"
                          strokeWidth="2"
                          className={isFav ? "text-red-500" : "text-white"}
                        >
                          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                        </svg>
                      </button>

                      {/* Demo badge when not purchased */}
                      {!isPurchased && (
                        <div className="absolute top-2 left-2 z-10 px-2 py-0.5 rounded text-[10px] font-bold bg-yellow-500/90 text-black">
                          DEMO 20s
                        </div>
                      )}

                      {/* Badge: CREATOR for created songs, LICENSED for purchased songs */}
                      {isPurchased && isCreator && (
                        <div className="absolute top-2 left-2 z-10 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/90 text-white">
                          CREATOR
                        </div>
                      )}
                      {isPurchased && !isCreator && (
                        <div className="absolute top-2 left-2 z-10 px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/90 text-white">
                          LICENSED
                        </div>
                      )}

                      {/* Play Button Overlay */}
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/50 transition-all flex items-center justify-center">
                        <button
                          onClick={() =>
                            playSong(
                              {
                                id: song.id,
                                title:
                                  song.title || `Song #${song.id.toString()}`,
                                creator: song.creator,
                                audioUrl: song.audioUrl,
                                coverUrl: song.coverUrl,
                              },
                              displaySongs.map((s) => ({
                                id: s.id,
                                title: s.title || `Song #${s.id.toString()}`,
                                creator: s.creator,
                                audioUrl: s.audioUrl,
                                coverUrl: s.coverUrl,
                              })),
                              isPurchased // hasLicense
                            )
                          }
                          className="h-16 w-16 flex items-center justify-center rounded-full bg-emerald-500 hover:bg-emerald-400 shadow-2xl opacity-0 group-hover:opacity-100 transform scale-75 group-hover:scale-100 transition-all"
                        >
                          <svg
                            width="24"
                            height="24"
                            viewBox="0 0 24 24"
                            fill="white"
                          >
                            <path d="M8 5v14l11-7z" />
                          </svg>
                        </button>
                      </div>
                    </div>

                    {/* Song Info */}
                    <div className="p-4 space-y-3 bg-gradient-to-br from-slate-800/80 to-slate-900/80">
                      {/* Title & Creator */}
                      <div>
                        <Link href={`/song/${song.id.toString()}`}>
                          <h3 className="text-sm font-bold text-white line-clamp-1 hover:text-emerald-400 transition mb-1">
                            {song.title || `Song #${song.id.toString()}`}
                          </h3>
                        </Link>
                        <p className="text-xs text-slate-400 font-mono">
                          {shortCreator}
                        </p>
                      </div>

                      {/* Price & Sales */}
                      <div className="flex items-center justify-between py-2 border-y border-slate-700/50">
                        <div>
                          <div className="text-xs text-slate-400">Price</div>
                          <div className="text-sm font-bold text-emerald-400">
                            {priceEth.toFixed(4)} ETH
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-xs text-slate-400">Sales</div>
                          <div className="text-sm font-bold text-white">
                            {song.salesCount.toString()}
                          </div>
                        </div>
                      </div>

                      {/* Actions */}
                      {isPurchased ? (
                        <div className="flex items-stretch gap-2">
                          {/* Status badge */}
                          <div
                            className={`flex-1 rounded-lg px-3 py-2 flex items-center justify-center ${
                              isCreator
                                ? "bg-emerald-500/20 border border-emerald-500/40"
                                : "bg-blue-500/20 border border-blue-500/40"
                            }`}
                          >
                            <span
                              className={`text-xs font-bold uppercase tracking-wider ${
                                isCreator ? "text-emerald-300" : "text-blue-300"
                              }`}
                            >
                              {isCreator ? "✓ Creator" : "✓ Licensed"}
                            </span>
                          </div>
                          {/* Download Button */}
                          <button
                            onClick={async (e) => {
                              e.stopPropagation();
                              try {
                                showToast("Đang tải xuống...", "info");
                                const response = await fetch(song.audioUrl);
                                const blob = await response.blob();
                                const url = window.URL.createObjectURL(blob);
                                const a = document.createElement("a");
                                a.href = url;
                                a.download = `${
                                  song.title || `song-${song.id}`
                                }.mp3`;
                                document.body.appendChild(a);
                                a.click();
                                window.URL.revokeObjectURL(url);
                                document.body.removeChild(a);
                                showToast("Tải xuống thành công!", "success");
                              } catch (error) {
                                console.error("Download error:", error);
                                showToast("Lỗi khi tải xuống", "error");
                              }
                            }}
                            className="rounded-lg bg-blue-500/20 border border-blue-500/40 px-3 py-2 hover:bg-blue-500/30 transition-all flex items-center justify-center"
                            title="Download"
                          >
                            <svg
                              width="16"
                              height="16"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              className="text-blue-300"
                            >
                              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                              <polyline points="7 10 12 15 17 10" />
                              <line x1="12" y1="15" x2="12" y2="3" />
                            </svg>
                          </button>
                          {/* Delete Button - only for creator */}
                          {isCreator && song.salesCount > BigInt(0) && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                showToast(
                                  "Không thể xóa bài hát đã có người mua!",
                                  "error"
                                );
                              }}
                              className="rounded-lg bg-red-500/20 border border-red-500/40 px-3 py-2 hover:bg-red-500/30 transition-all flex items-center justify-center"
                              title="Delete"
                            >
                              <svg
                                width="16"
                                height="16"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                className="text-red-300"
                              >
                                <polyline points="3 6 5 6 21 6" />
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                                <line x1="10" y1="11" x2="10" y2="17" />
                                <line x1="14" y1="11" x2="14" y2="17" />
                              </svg>
                            </button>
                          )}
                          {/* Delete Button - only for creator with no sales - shows confirmation */}
                          {isCreator && song.salesCount === BigInt(0) && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeleteSongId(song.id);
                                setDeleteSongTitle(
                                  song.title || `Song #${song.id.toString()}`
                                );
                              }}
                              className="rounded-lg bg-red-500/20 border border-red-500/40 px-3 py-2 hover:bg-red-500/30 transition-all flex items-center justify-center"
                              title="Delete"
                            >
                              <svg
                                width="16"
                                height="16"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                className="text-red-300"
                              >
                                <polyline points="3 6 5 6 21 6" />
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                                <line x1="10" y1="11" x2="10" y2="17" />
                                <line x1="14" y1="11" x2="14" y2="17" />
                              </svg>
                            </button>
                          )}
                        </div>
                      ) : (
                        <TransactionButton
                          unstyled
                          className="w-full rounded-lg bg-emerald-500/20 border border-emerald-500/40 px-3 py-2 hover:bg-emerald-500/30 transition-all flex items-center justify-center"
                          transaction={() =>
                            prepareContractCall({
                              contract,
                              method: "buySong",
                              params: [song.id],
                              value: song.price,
                            })
                          }
                          onTransactionConfirmed={() => {
                            refetch();
                          }}
                        >
                          <span className="text-xs font-bold text-emerald-300 uppercase tracking-wider">
                            Buy
                          </span>
                        </TransactionButton>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteSongId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 max-w-md w-full mx-4 shadow-2xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="h-12 w-12 rounded-full bg-red-500/20 flex items-center justify-center">
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="text-red-400"
                >
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                  <line x1="10" y1="11" x2="10" y2="17" />
                  <line x1="14" y1="11" x2="14" y2="17" />
                </svg>
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Xác nhận xóa</h3>
                <p className="text-sm text-slate-400">
                  Hành động này không thể hoàn tác
                </p>
              </div>
            </div>

            <p className="text-slate-300 mb-6">
              Bạn có chắc chắn muốn xóa bài hát{" "}
              <span className="font-bold text-white">
                &quot;{deleteSongTitle}&quot;
              </span>{" "}
              không?
            </p>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setDeleteSongId(null);
                  setDeleteSongTitle("");
                }}
                className="flex-1 rounded-lg border border-slate-600 bg-slate-800 px-4 py-2.5 text-sm font-bold text-slate-300 hover:bg-slate-700 transition-all"
              >
                Hủy
              </button>
              <TransactionButton
                unstyled
                className="flex-1 rounded-lg bg-red-600 hover:bg-red-500 px-4 py-2.5 text-sm font-bold text-white transition-all"
                transaction={() =>
                  prepareContractCall({
                    contract,
                    method: "deleteSong",
                    params: [deleteSongId],
                  })
                }
                onTransactionConfirmed={() => {
                  showToast("Đã xóa bài hát thành công!", "success");
                  setDeleteSongId(null);
                  setDeleteSongTitle("");
                  refetch();
                }}
              >
                Xóa bài hát
              </TransactionButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
