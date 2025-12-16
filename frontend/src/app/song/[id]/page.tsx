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
        id: songId,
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
    <div className="flex-1 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 min-h-screen">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px  -4 border-b border-slate-800/60 backdrop-blur">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => router.push("/")}
            className="h-8 w-8 rounded-full bg-slate-800 flex items-center justify-center text-slate-200 hover:bg-slate-700"
          >
            ←
          </button>
          <div>
            <div className="text-sm font-semibold tracking-tight">
              Chi tiết bài hát
            </div>
            <div className="text-[11px] text-slate-400">
              <Link href="/">Quay lại danh sách</Link>
            </div>
          </div>
        </div>
        <ConnectButton client={client} chain={chain} />
      </div>
      <main className="mx-auto max-width max-w-4xl px  -4 py-8">
        {loadingSong && (
          <p className="text-slate-400 text-sm">Đang tải bài hát...</p>
        )}
        {!song && !loadingSong && (
          <p className="text-slate-400 text-sm">Không tìm thấy bài hát.</p>
        )}
        {song && (
          <div className="grid gap-8 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <div className="space-y-4">
              <div className="rounded-2xl overflow-hidden border border-slate-800 bg-slate-900/70">
                <div className="aspect-square bg-slate-800">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={song.coverUrl}
                    alt={song.title}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="p-4 space-y-2">
                  <h1 className="text-2rem font-semibold">
                    {song.title || `Song #${song.id.toString()}`}
                  </h1>
                  <p className="text-sm text-slate-400 break-all">
                    Creator: {song.creator}
                  </p>
                  <p className="text-sm text-slate-400">
                    Giá: <span className="text-emerald-400 font-semibold">{Number(song.price) / 1e18} ETH</span>
                    {" • "}
                    Đã bán: {song.salesCount.toString()}
                  </p>
                  <audio
                    controls
                    src={song.audioUrl}
                    className="w-full mt-2"
                  />
                  <TransactionButton
                    className="mt-3 w-full rounded-lg bg-emerald-500 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-400 transition"
                    transaction={() =>
                      prepareContractCall({
                        contract,
                        method: "buySong",
                        params: [song.id],
                        value: song.price,
                      })
                    }
                    onTransactionConfirmed={async () => {
                      // refetch song and comments after purchase
                      await readContract({
                        contract,
                        method: "buySong",
                        params: [song.id],
                      });
                      await refetchComments();
                    }}
                  >
                    Mua bài hát
                  </TransactionButton>
                </div>
              </div>
            </div>
            <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-4 flex flex-col">
              <h2 className="text-lg font-semibold mb-2">Bình luận</h2>
              <div className="flex-1 overflow-y-auto space-y-3 mb-3">
                {comments.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    Chưa có comment nào. Hãy là người đầu tiên!
                  </p>
                ) : (
                  comments.map((c, idx) => {
                    const shortAddr = `${c.commenter.slice(0, 6)}...${c.commenter.slice(-4)}`;
                    const date = new Date(Number(c.timestamp) * 1000);
                    return (
                      <div
                        key={`${c.commenter}-${idx}-${c.timestamp.toString()}`}
                        className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2"
                      >
                        <div className="flex items-center justify-between text-[11px] text-slate-400">
                          <span>{shortAddr}</span>
                          <span>
                            {date.toLocaleDateString()} {date.toLocaleTimeString()}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-100 whitespace-pre-wrap">
                          {c.content}
                        </p>
                      </div>
                    );
                  })
                )}
              </div>
              <div className="border-t border-slate-800 pt-3 space-y-2">
                {!account?.address ? (
                  <p className="text-xs text-slate-500">
                    Hãy kết nối ví để bình luận.
                  </p>
                ) : !canComment ? (
                  <p className="text-xs text-slate-500">
                    Bạn cần mua bài hát này trước khi có thể comment.
                  </p>
                ) : null}
                <div className="flex items-center gap-2">
                  <textarea
                    rows={2}
                    className="flex-1 rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-emerald-500"
                    placeholder="Viết bình luận..."
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                  />
                  <TransactionButton
                    className="h-full min-h-[40px] rounded-lg bg-emerald-500 px-3 py-2 text-xs font-medium text-white hover:bg-emerald-400 transition"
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
                    Gửi
                  </TransactionButton>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}


