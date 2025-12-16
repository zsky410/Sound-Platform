"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ConnectButton } from "thirdweb/react";
import { client, chain } from "@/lib/thirdweb";

type AppShellProps = {
  children: ReactNode;
};

function NavItem({ href, label }: { href: string; label: string }) {
  const pathname = usePathname();
  const active =
    pathname === href || (href !== "/" && pathname?.startsWith(href));

  return (
    <Link
      href={href}
      className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm transition ${
        active
          ? "bg-slate-800 text-slate-50"
          : "text-slate-400 hover:text-slate-100 hover:bg-slate-800/60"
      }`}
    >
      <span
        className={`h-5 w-5 rounded-sm border flex items-center justify-center text-[10px] ${
          active ? "border-emerald-400 text-emerald-300" : "border-slate-600"
        }`}
      >
        {label[0]}
      </span>
      <span>{label}</span>
    </Link>
  );
}

export function AppShell({ children }: AppShellProps) {
  return (
    <div className="h-screen w-full bg-gradient-to-br from-black via-slate-950 to-slate-900 text-slate-100 flex">
      <aside className="hidden md:flex w-64 flex-col bg-black/70 border-r border-slate-800 p-4 space-y-6">
        <div className="flex items-center gap-3 px-1">
          <div className="h-9 w-9 rounded-full bg-emerald-400 flex items-center justify-center text-black font-bold">
            SP
          </div>
          <div>
            <div className="text-sm font-semibold tracking-tight">
              Sound Platform
            </div>
            <div className="text-[11px] text-slate-500">
              Web3 Music Marketplace
            </div>
          </div>
        </div>
        <nav className="space-y-1">
          <NavItem href="/" label="Home" />
          <NavItem href="/profile" label="Profile" />
        </nav>
        <div className="mt-auto pt-4 text-[11px] text-slate-500 border-t border-slate-800">
          <p>Sepolia • Ethereum</p>
          <p className="mt-1">© {new Date().getFullYear()} Sound Platform</p>
        </div>
      </aside>
      <div className="flex-1 flex flex-col">
        <header className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-black/60 backdrop-blur">
          <div className="flex items-center gap-3">
            <div className="md:hidden">
              <div className="h-8 w-8 rounded-full bg-emerald-400 flex items-center justify-center text-black font-bold text-xs">
                SP
              </div>
            </div>
            <div>
              <h1 className="text-sm font-semibold tracking-tight">
                Sound Platform
              </h1>
              <p className="text-[11px] text-slate-500">
                Upload, bán và nghe nhạc on-chain
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <ConnectButton client={client} chain={chain} />
          </div>
        </header>
        <main className="flex-1 overflow-y-auto px-4 pt-4 pb-24">
          {children}
        </main>
        <footer className="h-20 border-t border-slate-800 bg-black/80 backdrop-blur flex items-center justify-between px-6">
          <div className="flex items-center gap-3 text-xs text-slate-400">
            <div className="h-10 w-10 rounded-md bg-slate-800" />
            <div>
              <div className="text-[13px] font-medium text-slate-100">
                Đang phát (demo)
              </div>
              <div className="text-[11px] text-slate-500">
                Chọn một bài hát để nghe
              </div>
            </div>
          </div>
          <div className="flex items-center gap-4 text-slate-300">
            <button className="h-8 w-8 flex items-center justify-center rounded-full hover:bg-slate-800 transition">
              ◀
            </button>
            <button className="h-9 w-9 flex items-center justify-center rounded-full bg-slate-100 text-black text-xs font-semibold hover:bg-white transition">
              ▶
            </button>
            <button className="h-8 w-8 flex items-center justify-center rounded-full hover:bg-slate-800 transition">
              ▶|
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}


