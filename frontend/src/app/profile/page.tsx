"use client";

import { useActiveAccount, useReadContract, TransactionButton } from "thirdweb/react";
import { contract } from "@/lib/contract";
import { useEffect, useMemo, useState } from "react";
import { readContract, prepareContractCall } from "thirdweb";
import { usePlayer } from "@/contexts/PlayerContext";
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

function SongGrid({
  title,
  songs,
  isCreatedSection = false,
  onDelete,
}: {
  title: string;
  songs: Song[];
  isCreatedSection?: boolean;
  onDelete?: () => void;
}) {
  const { playSong } = usePlayer();
  const { toggleFavourite, isFavourite } = useFavourites();
  const { showToast } = useToast();
  const account = useActiveAccount();

  // State for delete confirmation modal
  const [deleteSongId, setDeleteSongId] = useState<bigint | null>(null);
  const [deleteSongTitle, setDeleteSongTitle] = useState<string>("");

  return (
    <section className="mt-10">
      <h2 className="text-xl font-bold mb-6">{title}</h2>
      {songs.length === 0 ? (
        <div className="text-center py-16 rounded-2xl bg-[#2a2a2a] border border-slate-800/50">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-slate-800/50 mb-4">
            <svg
              width="28"
              height="28"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </div>
          <p className="text-slate-500">No songs found.</p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {songs.map((song) => {
            const priceEth = Number(song.price) / 1e18;
            const shortCreator = `${song.creator.slice(
              0,
              6
            )}...${song.creator.slice(-4)}`;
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

                  {/* Badge: CREATOR for created songs, LICENSED for purchased songs */}
                  {isCreatedSection ? (
                    <div className="absolute top-2 left-2 z-10 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/90 text-white">
                      CREATOR
                    </div>
                  ) : (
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
                            title: song.title || `Song #${song.id.toString()}`,
                            creator: song.creator,
                            audioUrl: song.audioUrl,
                            coverUrl: song.coverUrl,
                          },
                          songs.map((s) => ({
                            id: s.id,
                            title: s.title || `Song #${s.id.toString()}`,
                            creator: s.creator,
                            audioUrl: s.audioUrl,
                            coverUrl: s.coverUrl,
                          })),
                          true // hasLicense - profile songs are always owned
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
                    <h3 className="text-sm font-bold text-white line-clamp-1 hover:text-emerald-400 transition mb-1">
                      {song.title || `Song #${song.id.toString()}`}
                    </h3>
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

                  {/* Actions - all buttons in one row */}
                  <div className="flex items-stretch gap-2">
                    {/* Status badge */}
                    <div
                      className={`flex-1 rounded-lg px-3 py-2 flex items-center justify-center ${
                        isCreatedSection
                          ? "bg-emerald-500/20 border border-emerald-500/40"
                          : "bg-blue-500/20 border border-blue-500/40"
                      }`}
                    >
                      <span
                        className={`text-xs font-bold uppercase tracking-wider ${
                          isCreatedSection
                            ? "text-emerald-300"
                            : "text-blue-300"
                        }`}
                      >
                        {isCreatedSection ? "✓ Creator" : "✓ Licensed"}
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
                          a.download = `${song.title || `song-${song.id}`}.mp3`;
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
                    {/* Delete Button - only for creator section */}
                    {isCreatedSection &&
                      account?.address &&
                      song.creator.toLowerCase() ===
                        account.address.toLowerCase() && (
                        <>
                          {/* Delete button for songs with sales (shows error) */}
                          {song.salesCount > BigInt(0) && (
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
                          {/* Delete Button for songs without sales - shows confirmation */}
                          {song.salesCount === BigInt(0) && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeleteSongId(song.id);
                                setDeleteSongTitle(song.title || `Song #${song.id.toString()}`);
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
                        </>
                      )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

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
                <p className="text-sm text-slate-400">Hành động này không thể hoàn tác</p>
              </div>
            </div>

            <p className="text-slate-300 mb-6">
              Bạn có chắc chắn muốn xóa bài hát <span className="font-bold text-white">&quot;{deleteSongTitle}&quot;</span> không?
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
                  onDelete?.();
                }}
              >
                Xóa bài hát
              </TransactionButton>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default function ProfilePage() {
  const account = useActiveAccount();
  const { favourites } = useFavourites();

  const { data: songs, refetch: refetchSongs } = useReadContract({
    contract,
    method: "getAllSongs",
    params: [],
  });

  // Use useMemo for derived state instead of useEffect + setState
  const parsedSongs = useMemo(() => {
    if (!songs) return [];
    try {
      // Filter out deleted songs and invalid URLs
      const list = (songs as RawSongData[])
        .map((s, idx) => {
          // Handle both object and tuple formats
          const isObject =
            typeof s === "object" && s !== null && !Array.isArray(s);
          const songObj = isObject ? (s as Record<string, unknown>) : null;
          const songTuple = isObject ? null : (s as unknown[]);

          const isDeletedValue = songObj
            ? (songObj.isDeleted as boolean | undefined)
            : songTuple?.[7];
          const finalIsDeleted =
            isDeletedValue !== undefined
              ? isDeletedValue === true || isDeletedValue === "true"
              : false;

          return {
            id: BigInt(
              songObj
                ? (songObj.id as bigint | string | number | undefined) ?? idx
                : (songTuple?.[0] as bigint | string | number | undefined) ??
                    idx
            ),
            creator: (songObj
              ? (songObj.creator as string | undefined)
              : (songTuple?.[1] as string | undefined)) as string,
            audioUrl: (songObj
              ? (songObj.audioUrl as string | undefined)
              : (songTuple?.[2] as string | undefined)) as string,
            coverUrl: (songObj
              ? (songObj.coverUrl as string | undefined)
              : (songTuple?.[3] as string | undefined)) as string,
            title: (songObj
              ? (songObj.title as string | undefined)
              : (songTuple?.[4] as string | undefined)) as string,
            price: BigInt(
              songObj
                ? (songObj.price as bigint | string | number | undefined) ??
                    BigInt(0)
                : (songTuple?.[5] as bigint | string | number | undefined) ??
                    BigInt(0)
            ),
            salesCount: BigInt(
              songObj
                ? (songObj.salesCount as
                    | bigint
                    | string
                    | number
                    | undefined) ?? BigInt(0)
                : (songTuple?.[6] as bigint | string | number | undefined) ??
                    BigInt(0)
            ),
            isDeleted: finalIsDeleted,
          };
        })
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
        }) as Song[];
      return list;
    } catch (e) {
      console.error("Parse songs error", e);
      return [];
    }
  }, [songs]);

  const [purchasedSongs, setPurchasedSongs] = useState<Song[]>([]);

  // Use useMemo for derived state (createdSongs)
  const createdSongs = useMemo(() => {
    if (!account?.address || parsedSongs.length === 0) {
      return [];
    }
    const addr = account.address.toLowerCase();
    return parsedSongs.filter((s) => s.creator.toLowerCase() === addr);
  }, [account, parsedSongs]);

  // Favourite songs
  const favouriteSongs = useMemo(() => {
    if (favourites.size === 0 || parsedSongs.length === 0) {
      return [];
    }
    const favouriteIds = Array.from(favourites);
    return parsedSongs.filter((s) => favouriteIds.includes(s.id.toString()));
  }, [favourites, parsedSongs]);

  // Keep useEffect for async operations (purchasedSongs)
  useEffect(() => {
    if (!account?.address || parsedSongs.length === 0) {
      // Use setTimeout to avoid synchronous setState
      const timeoutId = setTimeout(() => {
        setPurchasedSongs([]);
      }, 0);
      return () => clearTimeout(timeoutId);
    }

    let cancelled = false;

    (async () => {
      try {
        const checks = await Promise.all(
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

        // Filter out created songs from purchased songs to avoid double counting
        const userAddr = account.address.toLowerCase();
        const purchased = parsedSongs.filter((song, i) => {
          // Exclude songs created by the user
          if (song.creator.toLowerCase() === userAddr) return false;
          // Only include songs that were actually purchased
          return checks[i];
        });
        setPurchasedSongs(purchased);
      } catch (e) {
        console.error("Profile hasUserPurchased failed", e);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [account?.address, parsedSongs]);

  return (
    <div className="mx-auto max-w-7xl">
      {!account?.address ? (
        <div className="text-center py-20">
          <div className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-purple-500 to-pink-500 mb-6">
            <svg
              width="32"
              height="32"
              viewBox="0 0 24 24"
              fill="none"
              stroke="white"
              strokeWidth="2"
            >
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold mb-2">Connect Your Wallet</h2>
          <p className="text-slate-400">
            Please connect your wallet to view your profile and library.
          </p>
        </div>
      ) : (
        <>
          {/* Profile Header */}
          <div className="mb-8 rounded-3xl bg-gradient-to-br from-[#2a2a2a] to-[#1a1a1a] border border-slate-800/50 p-8 shadow-2xl">
            <div className="flex items-center gap-6">
              <div className="h-24 w-24 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold text-3xl shadow-2xl shadow-purple-500/30">
                {account.address.slice(2, 4).toUpperCase()}
              </div>
              <div className="flex-1">
                <h1 className="text-4xl font-bold tracking-tight mb-2 bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
                  Your Library
                </h1>
                <p className="text-sm text-slate-400 font-mono bg-slate-800/50 rounded-lg px-3 py-1.5 inline-block">
                  {account.address}
                </p>
              </div>
            </div>
          </div>

          <SongCollectorSummary
            createdCount={createdSongs.length}
            purchasedCount={purchasedSongs.length}
            favouriteCount={favouriteSongs.length}
          />
          <SongGrid
            title="Songs You Created"
            songs={createdSongs}
            isCreatedSection={true}
            onDelete={refetchSongs}
          />
          <SongGrid
            title="Songs You Purchased"
            songs={purchasedSongs}
            isCreatedSection={false}
          />
          <SongGrid
            title="Favourite Songs"
            songs={favouriteSongs}
            isCreatedSection={false}
          />
        </>
      )}
    </div>
  );
}

type SummaryProps = {
  createdCount: number;
  purchasedCount: number;
  favouriteCount: number;
};

function SongCollectorSummary({
  createdCount,
  purchasedCount,
  favouriteCount,
}: SummaryProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
      <div className="rounded-2xl bg-gradient-to-br from-emerald-500/20 to-emerald-600/10 border border-emerald-500/30 p-6 shadow-lg shadow-emerald-500/10 hover:shadow-emerald-500/20 transition-all">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider text-emerald-400 font-bold mb-2">
              Created
            </p>
            <p className="text-4xl font-bold text-white">{createdCount}</p>
            <p className="text-xs text-slate-400 mt-1">Total tracks</p>
          </div>
          <div className="h-12 w-12 rounded-xl bg-emerald-500/20 flex items-center justify-center">
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="text-emerald-400"
            >
              <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z" />
            </svg>
          </div>
        </div>
      </div>

      <div className="rounded-2xl bg-gradient-to-br from-purple-500/20 to-purple-600/10 border border-purple-500/30 p-6 shadow-lg shadow-purple-500/10 hover:shadow-purple-500/20 transition-all">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider text-purple-400 font-bold mb-2">
              Purchased
            </p>
            <p className="text-4xl font-bold text-white">{purchasedCount}</p>
            <p className="text-xs text-slate-400 mt-1">In collection</p>
          </div>
          <div className="h-12 w-12 rounded-xl bg-purple-500/20 flex items-center justify-center">
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="text-purple-400"
            >
              <circle cx="9" cy="21" r="1" />
              <circle cx="20" cy="21" r="1" />
              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
            </svg>
          </div>
        </div>
      </div>

      <div className="rounded-2xl bg-gradient-to-br from-red-500/20 to-red-600/10 border border-red-500/30 p-6 shadow-lg shadow-red-500/10 hover:shadow-red-500/20 transition-all">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider text-red-400 font-bold mb-2">
              Favourites
            </p>
            <p className="text-4xl font-bold text-white">{favouriteCount}</p>
            <p className="text-xs text-slate-400 mt-1">Liked songs</p>
          </div>
          <div className="h-12 w-12 rounded-xl bg-red-500/20 flex items-center justify-center">
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="currentColor"
              className="text-red-400"
            >
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
          </div>
        </div>
      </div>

      <div className="rounded-2xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/10 border border-cyan-500/30 p-6 shadow-lg shadow-cyan-500/10 hover:shadow-cyan-500/20 transition-all">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider text-cyan-400 font-bold mb-2">
              Total
            </p>
            <p className="text-4xl font-bold text-white">
              {createdCount + purchasedCount}
            </p>
            <p className="text-xs text-slate-400 mt-1">All songs</p>
          </div>
          <div className="h-12 w-12 rounded-xl bg-cyan-500/20 flex items-center justify-center">
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="text-cyan-400"
            >
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
              <polyline points="9 22 9 12 15 12 15 22" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
