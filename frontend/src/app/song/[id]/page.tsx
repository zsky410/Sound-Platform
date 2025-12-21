"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ConnectButton, TransactionButton, useActiveAccount, useReadContract } from "thirdweb/react";
import { prepareContractCall, readContract } from "thirdweb";
import { client, chain } from "@/lib/thirdweb";
import { contract } from "@/lib/contract";
import Link from "next/link";

type Song = {
  id: bigint;
  creator: string;
  audioUrl: string;
  coverUrl: string;
  title: string;
  price: bigint;
  salesCount: bigint;
};

type Comment = {
  commenter: string;
  content: string;
  timestamp: bigint;
};

export default function SongPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const account = useActiveAccount();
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
  } = useReadContract({
    contract,
    method: "songs",
    params: [songId ?? 0n],
  });

  const {
    data: commentsData,
    refetch: refetchComments,
  } = useReadContract({
    contract,
    method: "getSongComments",
    params: [songId ?? 0n],
  });

  const { data: canComment } = useReadContract({
    contract,
    method: "hasUserPurchased",
    params: [songId ?? 0n, account?.address ?? "0x0000000000000000000000000000000000000000"],
  });

  const [song, setSong] = useState<Song | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [content, setContent] = useState("");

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

  useEffect(() => {
    if (!commentsData) return;
    try {
      const list = (commentsData as any[]).map((c) => ({
        commenter: (c.commenter ?? c[0]) as string,
        content: (c.content ?? c[1]) as string,
        timestamp: BigInt(c.timestamp ?? c[2] ?? 0n),
      })) as Comment[];
      setComments(list);
    } catch (e) {
      console.error("Parse comments error", e);
    }
  }, [commentsData]);

  const canPost =
    !!account?.address && !!content.trim() && Boolean(canComment as boolean | undefined);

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
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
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

                  <audio
                    controls
                    src={song.audioUrl}
                  className="w-full mt-4 rounded-xl"
                  />

                  <TransactionButton
                  className="mt-4 w-full rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 px-6 py-4 text-base font-bold text-white transition-all shadow-lg shadow-emerald-500/30 hover:shadow-emerald-500/50"
                    transaction={() =>
                      prepareContractCall({
                        contract,
                        method: "buySong",
                        params: [song.id],
                        value: song.price,
                      })
                    }
                    onTransactionConfirmed={async () => {
                      await refetchComments();
                    }}
                  >
                  🛒 Purchase Song
                  </TransactionButton>
                </div>
            </div>
          </div>

          {/* Comments Section */}
          <div className="rounded-3xl bg-[#2a2a2a] border border-slate-800/50 p-6 flex flex-col shadow-xl max-h-[800px]">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold">Comments</h2>
              <div className="px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/30">
                <span className="text-sm font-bold text-emerald-400">{comments.length}</span>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 mb-4 pr-2">
                {comments.length === 0 ? (
                <div className="text-center py-12">
                  <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-slate-800/50 mb-4">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                    </svg>
                  </div>
                  <p className="text-slate-500">No comments yet. Be the first!</p>
                </div>
                ) : (
                  comments.map((c, idx) => {
                    const shortAddr = `${c.commenter.slice(0, 6)}...${c.commenter.slice(-4)}`;
                    const date = new Date(Number(c.timestamp) * 1000);
                    return (
                      <div
                        key={`${c.commenter}-${idx}-${c.timestamp.toString()}`}
                      className="rounded-xl border border-slate-700/50 bg-[#1a1a1a] p-4 hover:bg-[#252525] transition-colors"
                    >
                      <div className="flex items-start gap-3">
                        <div className="h-10 w-10 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                          {c.commenter.slice(2, 4).toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs font-mono text-slate-400">{shortAddr}</span>
                            <span className="text-[10px] text-slate-500">
                            {date.toLocaleDateString()} {date.toLocaleTimeString()}
                          </span>
                        </div>
                          <p className="text-sm text-slate-200 whitespace-pre-wrap break-words">
                          {c.content}
                        </p>
                        </div>
                      </div>
                      </div>
                    );
                  })
                )}
              </div>

            <div className="border-t border-slate-700/50 pt-4 space-y-3">
                {!account?.address ? (
                <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 px-4 py-3">
                  <p className="text-xs text-amber-400 font-medium">
                    ⚠️ Connect your wallet to comment.
                  </p>
                </div>
                ) : !canComment ? (
                <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 px-4 py-3">
                  <p className="text-xs text-amber-400 font-medium">
                    🔒 Purchase this song to leave a comment.
                  </p>
                </div>
                ) : null}
              <div className="flex items-end gap-3">
                  <textarea
                  rows={3}
                  className="flex-1 rounded-xl bg-[#1a1a1a] border border-slate-700/50 px-4 py-3 text-sm text-white placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-emerald-500/50 resize-none transition-all"
                  placeholder="Write a comment..."
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                  />
                  <TransactionButton
                  className="rounded-xl bg-emerald-500 hover:bg-emerald-400 px-5 py-3 text-sm font-bold text-white transition-all shadow-lg shadow-emerald-500/30 disabled:opacity-50 disabled:cursor-not-allowed"
                    disabled={!canPost}
                    transaction={() =>
                      prepareContractCall({
                        contract,
                        method: "addComment",
                        params: [songId!, content],
                      })
                    }
                    onTransactionConfirmed={() => {
                      setContent("");
                      refetchComments();
                    }}
                  >
                  Send
                  </TransactionButton>
                </div>
              </div>
            </div>
          </div>
        )}
    </div>
  );
}


