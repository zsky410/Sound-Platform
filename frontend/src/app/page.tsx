 "use client";
import { TransactionButton, useActiveAccount, useReadContract } from "thirdweb/react";
import { prepareContractCall } from "thirdweb";
import { contract } from "@/lib/contract";
import { useEffect, useState } from "react";
import { readContract } from "thirdweb";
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

function CommentsModal({
  song,
  onClose,
}: {
  song: Song;
  onClose: () => void;
}) {
  const account = useActiveAccount();

  const { data: commentsData, refetch } = useReadContract({
    contract,
    method: "getSongComments",
    params: [song.id],
  });

  const { data: canComment } = useReadContract({
    contract,
    method: "hasUserPurchased",
    params: [song.id, account?.address ?? "0x0000000000000000000000000000000000000000"],
  });

  const [parsedComments, setParsedComments] = useState<Comment[]>([]);
  const [content, setContent] = useState("");

  useEffect(() => {
    if (!commentsData) return;
    try {
      const list = (commentsData as any[]).map((c) => ({
        commenter: (c.commenter ?? c[0]) as string,
        content: (c.content ?? c[1]) as string,
        timestamp: BigInt(c.timestamp ?? c[2] ?? 0n),
      })) as Comment[];
      setParsedComments(list);
    } catch (e) {
      console.error("Parse comments error", e);
    }
  }, [commentsData]);

  const canPost =
    !!account?.address && !!content.trim() && Boolean(canComment as boolean | undefined);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl bg-slate-950 border border-slate-800 shadow-2xl shadow-black/70">
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
          <div>
            <h2 className="text-sm font-semibold">Comments</h2>
            <p className="text-xs text-slate-500 line-clamp-1">
              {song.title || `Song #${song.id.toString()}`}
            </p>
          </div>
          <button
            type="button"
            className="rounded-full px-2 py-1 text-xs text-slate-400 hover:bg-slate-800"
            onClick={onClose}
          >
            Đóng
          </button>
        </div>
        <div className="max-h-[420px] overflow-y-auto px-4 py-3 space-y-3">
          {parsedComments.length === 0 ? (
            <p className="text-xs text-slate-500">
              Chưa có comment nào. Hãy là người đầu tiên!
            </p>
          ) : (
            parsedComments.map((c, idx) => {
              const shortAddr = `${c.commenter.slice(0, 6)}...${c.commenter.slice(-4)}`;
              const date = new Date(Number(c.timestamp) * 1000);
              return (
                <div
                  key={`${c.commenter}-${idx}-${c.timestamp.toString()}`}
                  className="rounded-xl border border-slate-800 bg-slate-900/60 px-3 py-2"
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
        <div className="border-t border-slate-800 px-4 py-3 space-y-2">
          {!account?.address ? (
            <p className="text-xs text-slate-500">
              Hãy kết nối ví để có thể comment.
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
                  params: [song.id, content],
                })
              }
              onTransactionConfirmed={() => {
                setContent("");
                refetch();
              }}
            >
              Gửi
            </TransactionButton>
          </div>
        </div>
      </div>
    </div>
  );
}

async function uploadToPinata(file: File): Promise<string> {
  const fd = new FormData();
  fd.append("file", file);

  const res = await fetch("/api/pinata-upload", {
    method: "POST",
    body: fd,
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || "Upload to Pinata failed");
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
    !!title && !!audioFile && !!coverFile && priceInWei !== BigInt(0) && !isUploading;

  return (
    <div className="mt-8 rounded-2xl bg-slate-900/60 border border-slate-800 p-6 shadow-xl shadow-slate-900/60 backdrop-blur">
      <h2 className="text-lg font-semibold mb-4">Upload bài hát mới</h2>
      <p className="text-sm text-slate-400 mb-4">
        Chọn file audio và ảnh cover, hệ thống sẽ tự upload lên Pinata (IPFS) rồi
        lưu metadata vào smart contract.
      </p>
      <div className="space-y-4">
        <input
          className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
          placeholder="Tiêu đề bài hát"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <div className="space-y-1">
          <label className="text-xs font-medium text-slate-400">
            File audio (mp3, wav, ...)
          </label>
          <input
            type="file"
            accept="audio/*"
            className="block w-full text-sm text-slate-300
              file:mr-4 file:rounded-lg file:border-0
              file:bg-emerald-600 file:px-3 file:py-1.5
              file:text-sm file:font-medium file:text-white
              hover:file:bg-emerald-500"
            onChange={(e) => {
              const f = e.target.files?.[0] || null;
              setAudioFile(f);
            }}
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-slate-400">
            Ảnh cover (jpg, png, ...)
          </label>
          <input
            type="file"
            accept="image/*"
            className="block w-full text-sm text-slate-300
              file:mr-4 file:rounded-lg file:border-0
              file:bg-emerald-600 file:px-3 file:py-1.5
              file:text-sm file:font-medium file:text-white
              hover:file:bg-emerald-500"
            onChange={(e) => {
              const f = e.target.files?.[0] || null;
              setCoverFile(f);
            }}
          />
        </div>
        <div className="flex gap-3 items-center">
          <input
            className="flex-1 rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
            placeholder="Giá (ETH)"
            value={priceEth}
            onChange={(e) => setPriceEth(e.target.value)}
          />
          <TransactionButton
            className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-400 transition"
            disabled={!canSubmit}
            transaction={async () => {
              if (!audioFile || !coverFile) {
                throw new Error("Vui lòng chọn đủ file audio và cover");
              }
              setIsUploading(true);
              setError(null);
              try {
                const [audioUrl, coverUrl] = await Promise.all([
                  uploadToPinata(audioFile),
                  uploadToPinata(coverFile),
                ]);

                return prepareContractCall({
                  contract,
                  method: "createSong",
                  params: [audioUrl, coverUrl, title, priceInWei],
                });
              } catch (e: any) {
                setError(e.message || "Upload thất bại");
                throw e;
              } finally {
                setIsUploading(false);
              }
            }}
            onTransactionConfirmed={(receipt) => {
              console.log("Upload thành công", receipt);
              setTitle("");
              setAudioFile(null);
              setCoverFile(null);
              setPriceEth("");
              onUploaded?.();
            }}
          >
            {isUploading ? "Đang upload..." : "Upload & Mint"}
          </TransactionButton>
        </div>
        {error && (
          <p className="mt-2 text-xs text-red-400">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}

export default function Home() {
  const account = useActiveAccount();
  const { data: songs, refetch } = useReadContract({
    contract,
    method: "getAllSongs",
    params: [],
  });

  const [parsedSongs, setParsedSongs] = useState<Song[]>([]);

  useEffect(() => {
    if (!songs) return;
    try {
      const list = (songs as any[]).map((s, idx) => {
        // tuple order: [id, creator, audioUrl, coverUrl, title, price, salesCount]
        return {
          id: BigInt(s.id ?? s[0] ?? idx),
          creator: (s.creator ?? s[1]) as string,
          audioUrl: (s.audioUrl ?? s[2]) as string,
          coverUrl: (s.coverUrl ?? s[3]) as string,
          title: (s.title ?? s[4]) as string,
          price: BigInt(s.price ?? s[5] ?? 0n),
          salesCount: BigInt(s.salesCount ?? s[6] ?? 0n),
        } satisfies Song;
      });
      setParsedSongs(list);
    } catch (e) {
      console.error("Parse songs error", e);
    }
  }, [songs]);

  const [commentsOpenFor, setCommentsOpenFor] = useState<Song | null>(null);

  const [purchasedSongIds, setPurchasedSongIds] = useState<Set<string>>(new Set());

  const [sortBy, setSortBy] = useState<"newest" | "price-asc" | "price-desc" | "sales-desc">("newest");
  const [filterBy, setFilterBy] = useState<"all" | "created" | "purchased">("all");

  useEffect(() => {
    if (!account?.address || parsedSongs.length === 0) return;

    let cancelled = false;

    (async () => {
      try {
        const results = await Promise.all(
          parsedSongs.map((song) =>
            readContract({
              contract,
              method: "hasUserPurchased",
              params: [song.id, account.address as string],
            }) as Promise<boolean>,
          ),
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

  const displaySongs = (() => {
    let list = [...parsedSongs];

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
  })();

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <section className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-start">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight mb-2">
            Khám phá & bán nhạc của bạn
          </h1>
          <p className="text-sm text-slate-400 max-w-xl">
            Upload track, lưu trữ trên IPFS (Pinata) và bán quyền nghe trên mạng
            <span className="font-semibold text-emerald-400"> Sepolia</span>. Kết
            nối ví để bắt đầu.
          </p>
        </div>
        <UploadForm onUploaded={() => refetch()} />
      </section>

      <section className="mt-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <h2 className="text-lg font-semibold">Marketplace</h2>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="flex items-center gap-1">
              <span className="text-slate-400">Sort:</span>
              <select
                className="rounded-lg bg-slate-900 border border-slate-700 px-2 py-1 text-xs outline-none"
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value as typeof sortBy)
                }
              >
                <option value="newest">Mới nhất</option>
                <option value="price-asc">Giá tăng dần</option>
                <option value="price-desc">Giá giảm dần</option>
                <option value="sales-desc">Bán chạy</option>
              </select>
            </div>
            <div className="flex items-center gap-1">
              <span className="text-slate-400">Filter:</span>
              <select
                className="rounded-lg bg-slate-900 border border-slate-700 px-2 py-1 text-xs outline-none"
                value={filterBy}
                onChange={(e) =>
                  setFilterBy(e.target.value as typeof filterBy)
                }
              >
                <option value="all">Tất cả</option>
                <option value="created">Của tôi</option>
                <option value="purchased">Đã mua</option>
              </select>
            </div>
          </div>
        </div>

        {displaySongs.length === 0 ? (
          <p className="text-sm text-slate-500">
            Không có bài hát nào phù hợp bộ lọc hiện tại.
          </p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {displaySongs.map((song) => {
              const priceEth = Number(song.price) / 1e18;
              const shortCreator = `${song.creator.slice(0, 6)}...${song.creator.slice(-4)}`;
              return (
                <div
                  key={song.id.toString()}
                  className="rounded-2xl bg-slate-900/70 border border-slate-800 shadow-lg shadow-slate-900/50 overflow-hidden flex flex-col"
                >
                  <div className="relative aspect-square bg-slate-800">
                    {song.coverUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={song.coverUrl}
                        alt={song.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-slate-600 text-sm">
                        No cover
                      </div>
                    )}
                  </div>
                  <div className="p-4 flex flex-col gap-3 flex-1">
                    <div>
                      <Link href={`/song/${song.id.toString()}`}>
                        <h3 className="text-sm font-semibold line-clamp-2 hover:text-emerald-400 transition">
                          {song.title || `Song #${song.id.toString()}`}
                        </h3>
                      </Link>
                      <p className="mt-1 text-xs text-slate-500 flex items-center gap-1">
                        <span>{shortCreator}</span>
                        {purchasedSongIds.has(song.id.toString()) && (
                          <span className="ml-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] uppercase tracking-wide text-emerald-300">
                            Đã mua
                          </span>
                        )}
                      </p>
                    </div>
                    <audio
                      controls
                      src={song.audioUrl}
                      className="w-full mt-2 rounded-md"
                    />
                    <div className="mt-auto flex items-center justify-between pt-2">
                      <div className="text-xs text-slate-400">
                        <div className="font-medium text-emerald-400">
                          {priceEth} ETH
                        </div>
                        <div>{song.salesCount.toString()} lượt mua</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <TransactionButton
                          className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-400 transition"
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
                          Mua
                        </TransactionButton>
                        <button
                          type="button"
                          className="rounded-full border border-slate-600 px-3 py-1 text-xs font-medium text-slate-200 hover:bg-slate-800 transition"
                          onClick={() => setCommentsOpenFor(song)}
                        >
                          Comments
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {commentsOpenFor && (
        <CommentsModal
          song={commentsOpenFor}
          onClose={() => setCommentsOpenFor(null)}
        />
      )}
    </div>
  );
}
