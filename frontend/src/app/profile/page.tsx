"use client";

import { useActiveAccount, useReadContract } from "thirdweb/react";
import { contract } from "@/lib/contract";
import { useEffect, useState } from "react";
import { readContract } from "thirdweb";

type Song = {
  id: bigint;
  creator: string;
  audioUrl: string;
  coverUrl: string;
  title: string;
  price: bigint;
  salesCount: bigint;
};

function SongGrid({
  title,
  songs,
}: {
  title: string;
  songs: Song[];
}) {
  return (
    <section className="mt-8">
      <h2 className="text-lg font-semibold mb-4">{title}</h2>
      {songs.length === 0 ? (
        <p className="text-sm text-slate-500">Không có bài hát nào.</p>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {songs.map((song) => {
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
                    <h3 className="text-sm font-semibold line-clamp-2">
                      {song.title || `Song #${song.id.toString()}`}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      {shortCreator}
                    </p>
                  </div>
                  <audio
                    controls
                    src={song.audioUrl}
                    className="w-full mt-1"
                  />
                  <div className="mt-auto flex items-center justify-between pt-2 text-xs text-slate-400">
                    <span className="text-emerald-400 font-medium">
                      {priceEth} ETH
                    </span>
                    <span>{song.salesCount.toString()} lượt mua</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default function ProfilePage() {
  const account = useActiveAccount();

  const { data: songs } = useReadContract({
    contract,
    method: "getAllSongs",
    params: [],
  });

  const [parsedSongs, setParsedSongs] = useState<Song[]>([]);
  const [createdSongs, setCreatedSongs] = useState<Song[]>([]);
  const [purchasedSongs, setPurchasedSongs] = useState<Song[]>([]);

  useEffect(() => {
    if (!songs) return;
    try {
      const list = (songs as any[]).map((s, idx) => ({
        id: BigInt(s.id ?? s[0] ?? idx),
        creator: (s.creator ?? s[1]) as string,
        audioUrl: (s.audioUrl ?? s[2]) as string,
        coverUrl: (s.coverUrl ?? s[3]) as string,
        title: (s.title ?? s[4]) as string,
        price: BigInt(s.price ?? s[5] ?? 0n),
        salesCount: BigInt(s.salesCount ?? s[6] ?? 0n),
      })) as Song[];
      setParsedSongs(list);
    } catch (e) {
      console.error("Parse songs error", e);
    }
  }, [songs]);

  useEffect(() => {
    if (!account?.address || parsedSongs.length === 0) {
      setCreatedSongs([]);
      setPurchasedSongs([]);
      return;
    }

    const addr = account.address.toLowerCase();
    setCreatedSongs(parsedSongs.filter((s) => s.creator.toLowerCase() === addr));

    let cancelled = false;

    (async () => {
      try {
        const checks = await Promise.all(
          parsedSongs.map((song) =>
            readContract({
              contract,
              method: "hasUserPurchased",
              params: [song.id, account.address as string],
            }) as Promise<boolean>,
          ),
        );

        if (cancelled) return;

        const purchased = parsedSongs.filter((_, i) => checks[i]);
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
    <div className="mx-auto max-w-6xl">
      {!account?.address ? (
        <p className="text-sm text-slate-500 mt-4">
          Hãy kết nối ví để xem profile của bạn.
        </p>
      ) : (
        <>
          <div className="mb-6">
            <h1 className="text-3xl font-semibold tracking-tight">
              Thư viện của bạn
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Đăng nhập:{" "}
              <span className="font-mono">
                {account.address}
              </span>
            </p>
          </div>
          <SongCollectorSummary
            createdCount={createdSongs.length}
            purchasedCount={purchasedSongs.length}
          />
          <SongGrid title="Bài hát bạn đã tạo" songs={createdSongs} />
          <SongGrid title="Bài hát bạn đã mua" songs={purchasedSongs} />
        </>
      )}
    </div>
  );
}

type SummaryProps = {
  createdCount: number;
  purchasedCount: number;
};

function SongCollectorSummary({ createdCount, purchasedCount }: SummaryProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
      <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-4 flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-wide text-slate-400">
            Đã tạo
          </p>
          <p className="text-2xl font-semibold mt-1">{createdCount}</p>
        </div>
        <span className="text-3xl">🎵</span>
      </div>
      <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-4 flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-wide text-slate-400">
            Đã mua
          </p>
          <p className="text-2xl font-semibold mt-1">{purchasedCount}</p>
        </div>
        <span className="text-3xl">🎧</span>
      </div>
    </div>
  );
}



