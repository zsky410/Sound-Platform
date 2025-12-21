"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useRef } from "react";
import { TransactionButton, useActiveAccount, useReadContract } from "thirdweb/react";
import { prepareContractCall } from "thirdweb";
import { contract } from "@/lib/contract";
import Link from "next/link";
import { useToast } from "@/contexts/ToastContext";
import { DEMO_DURATION_SECONDS } from "@/hooks/useSongPermissions";

type Song = {
  id: bigint;
  creator: string;
  audioUrl: string;
  coverUrl: string;
  title: string;
  price: bigint;
  salesCount: bigint;
};

export default function SongPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const account = useActiveAccount();
  const { showToast } = useToast();
  const audioRef = useRef<HTMLAudioElement>(null);
  const [demoEnded, setDemoEnded] = useState(false);

  const songId = useMemo(() => {
    try {
      return BigInt(params.id);
    } catch {
      return null;
    }
  }, [params.id]);

  const {
    data: songData,
    isLoading: loadingSong,
    refetch: refetchSong,
  } = useReadContract({
    contract,
    method: "songs",
    params: [songId ?? 0n],
  });

  // Check if user has purchased
  const { data: hasPurchased, refetch: refetchPurchased } = useReadContract({
    contract,
    method: "hasUserPurchased",
    params: songId && account?.address
      ? [songId, account.address]
      : undefined,
  });

  const [song, setSong] = useState<Song | null>(null);
  const isPurchased = Boolean(hasPurchased);
  const isCreator = account?.address && song?.creator.toLowerCase() === account.address.toLowerCase();

  // Handle demo mode - pause at 20 seconds
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || isPurchased) return;

    const handleTimeUpdate = () => {
      if (audio.currentTime >= DEMO_DURATION_SECONDS) {
        audio.pause();
        setDemoEnded(true);
        showToast("Demo đã hết. Mua bài hát để nghe đầy đủ!", "info");
      }
    };

    audio.addEventListener("timeupdate", handleTimeUpdate);
    return () => {
      audio.removeEventListener("timeupdate", handleTimeUpdate);
    };
  }, [isPurchased, showToast]);

  useEffect(() => {
    if (!songData || songId === null) return;
    try {
      const s: any = songData;
      setSong({
        id: BigInt(s.id ?? s[0] ?? songId),
        creator: (s.creator ?? s[1]) as string,
        audioUrl: (s.audioUrl ?? s[2]) as string,
        coverUrl: (s.coverUrl ?? s[3]) as string,
        title: (s.title ?? s[4]) as string,
        price: BigInt(s.price ?? s[5] ?? 0n),
        salesCount: BigInt(s.salesCount ?? s[6] ?? 0n),
      });
    } catch (e) {
      console.error("Parse song error", e);
    }
  }, [songData, songId]);


  if (!songId) {
    return (
      <div className="flex-1 flex items-center justify-center text-slate-200">
        ID bài hát không hợp lệ.
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-6 flex items-center gap-4">
          <button
            type="button"
            onClick={() => router.push("/")}
          className="h-10 w-10 rounded-full bg-[#2a2a2a] hover:bg-slate-700 flex items-center justify-center text-slate-200 transition-colors"
          >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 12H5M12 19l-7-7 7-7"/>
          </svg>
          </button>
          <div>
          <h1 className="text-2xl font-bold">Song Details</h1>
          <p className="text-xs text-slate-400">
            <Link href="/" className="hover:text-emerald-400 transition">← Back to library</Link>
          </p>
        </div>
      </div>

        {loadingSong && (
        <div className="text-center py-20">
          <div className="inline-block h-12 w-12 animate-spin rounded-full border-4 border-slate-700 border-t-emerald-500 mb-4"></div>
          <p className="text-slate-400">Loading song...</p>
        </div>
        )}

        {!song && !loadingSong && (
        <div className="text-center py-20 rounded-2xl bg-[#2a2a2a] border border-slate-800/50">
          <div className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-slate-800/50 mb-4">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="8" x2="12" y2="12"/>
              <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
          </div>
          <p className="text-slate-400">Song not found.</p>
        </div>
      )}

        {song && (
        <div className="max-w-2xl mx-auto">
          {/* Song Info Card */}
          <div className="space-y-6">
            <div className="rounded-3xl overflow-hidden border border-slate-800/50 bg-[#2a2a2a] shadow-2xl">
              <div className="relative aspect-square bg-slate-800">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={song.coverUrl}
                    alt={song.title}
                    className="h-full w-full object-cover"
                  />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                {/* Badge: CREATOR for created songs, LICENSED for purchased songs, DEMO for others */}
                {!isPurchased ? (
                  <div className="absolute top-4 left-4 z-10 px-3 py-1 rounded-lg text-sm font-bold bg-yellow-500/90 text-black">
                    DEMO 20s
                  </div>
                ) : isCreator ? (
                  <div className="absolute top-4 left-4 z-10 px-3 py-1 rounded-lg text-sm font-bold bg-emerald-500/90 text-white">
                    CREATOR
                  </div>
                ) : (
                  <div className="absolute top-4 left-4 z-10 px-3 py-1 rounded-lg text-sm font-bold bg-blue-500/90 text-white">
                    LICENSED
                  </div>
                )}
                </div>
              <div className="p-6 space-y-4">
                <div>
                  <h1 className="text-3xl font-bold mb-2 bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
                    {song.title || `Song #${song.id.toString()}`}
                  </h1>
                  <p className="text-sm text-slate-400 break-all font-mono bg-slate-800/50 rounded-lg px-3 py-2">
                    {song.creator}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-4">
                    <p className="text-xs text-emerald-400 font-bold uppercase tracking-wider mb-1">Price</p>
                    <p className="text-2xl font-bold text-white">{Number(song.price) / 1e18}</p>
                    <p className="text-xs text-slate-400">ETH</p>
                  </div>
                  <div className="rounded-xl bg-purple-500/10 border border-purple-500/30 p-4">
                    <p className="text-xs text-purple-400 font-bold uppercase tracking-wider mb-1">Sales</p>
                    <p className="text-2xl font-bold text-white">{song.salesCount.toString()}</p>
                    <p className="text-xs text-slate-400">Total</p>
                  </div>
                </div>

                {/* Audio Player with Demo Warning */}
                <div className="space-y-2">
                  <audio
                    ref={audioRef}
                    controls
                    src={song.audioUrl}
                    className="w-full rounded-xl"
                  />
                  {!isPurchased && (
                    <div className="flex items-center gap-2 text-yellow-400 text-xs">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
                      </svg>
                      <span>Bạn chỉ có thể nghe {DEMO_DURATION_SECONDS} giây demo. Mua để nghe đầy đủ.</span>
                    </div>
                  )}
                  {demoEnded && !isPurchased && (
                    <div className="rounded-lg bg-yellow-500/20 border border-yellow-500/50 px-3 py-2 text-center">
                      <span className="text-yellow-400 text-sm font-medium">Demo đã hết! Mua bài hát để nghe đầy đủ.</span>
                    </div>
                  )}
                </div>

                {/* Actions */}
                {isPurchased ? (
                  <div className="space-y-3">
                    <div className={`rounded-lg px-4 py-3 text-center ${
                      isCreator
                        ? 'bg-emerald-500/20 border border-emerald-500/40'
                        : 'bg-blue-500/20 border border-blue-500/40'
                    }`}>
                      <span className={`font-bold ${
                        isCreator ? 'text-emerald-400' : 'text-blue-400'
                      }`}>
                        {isCreator ? '✓ Creator' : '✓ Licensed'}
                      </span>
                    </div>
                    {/* Download Button */}
                    <button
                      onClick={async () => {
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
                      className="w-full rounded-xl bg-blue-500/20 border border-blue-500/40 px-6 py-4 text-base font-bold text-blue-300 hover:bg-blue-500/30 transition-all flex items-center justify-center gap-2"
                    >
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                        <polyline points="7 10 12 15 17 10"/>
                        <line x1="12" y1="15" x2="12" y2="3"/>
                      </svg>
                      Download
                    </button>
                  </div>
                ) : (
                  <TransactionButton
                    className="w-full rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 px-6 py-4 text-base font-bold text-white transition-all shadow-lg shadow-emerald-500/30 hover:shadow-emerald-500/50"
                    transaction={() =>
                      prepareContractCall({
                        contract,
                        method: "buySong",
                        params: [song.id],
                        value: song.price,
                      })
                    }
                    onTransactionConfirmed={() => {
                      refetchSong();
                      refetchPurchased();
                      showToast("Mua thành công! Bạn có thể nghe đầy đủ và tải xuống.", "success");
                    }}
                  >
                    🛒 Purchase Song
                  </TransactionButton>
                )}
                </div>
            </div>
          </div>
        )}
    </div>
  );
}


