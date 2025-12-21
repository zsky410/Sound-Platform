"use client";

import { useActiveAccount, useActiveWallet, useDisconnect, ConnectButton } from "thirdweb/react";
import { client, chain } from "@/lib/thirdweb";
import { useState } from "react";

export function CustomConnectButton() {
  const account = useActiveAccount();
  const wallet = useActiveWallet();
  const { disconnect } = useDisconnect();
  const [isOpen, setIsOpen] = useState(false);

  const handleDisconnect = async () => {
    try {
      if (wallet) {
        await disconnect();
      } else {
        // Fallback: just close the menu if no wallet
        setIsOpen(false);
      }
    } catch (error) {
      console.error("Failed to disconnect:", error);
    } finally {
      setIsOpen(false);
    }
  };

  const handleCopyAddress = () => {
    if (account) {
      navigator.clipboard.writeText(account.address);
      setIsOpen(false);
    }
  };

  if (account) {
    const shortAddress = `${account.address.slice(0, 6)}...${account.address.slice(-4)}`;

    return (
      <div className="relative">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-2 rounded-full bg-[#2a2a2a] hover:bg-slate-700 px-4 py-2 transition-colors border border-slate-700/50"
        >
          <div className="h-6 w-6 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center text-white text-xs font-bold">
            {account.address.slice(2, 4).toUpperCase()}
          </div>
          <span className="text-sm text-slate-200 font-medium">{shortAddress}</span>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className={`text-slate-400 transition-transform ${isOpen ? "rotate-180" : ""}`}
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </button>

        {isOpen && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={() => setIsOpen(false)}
            />
            <div className="absolute right-0 top-full mt-2 z-50 w-64 rounded-xl bg-[#2a2a2a] border border-slate-700/50 shadow-2xl overflow-hidden">
              <div className="p-4 border-b border-slate-700/50">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center text-white font-bold">
                    {account.address.slice(2, 4).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white truncate">
                      {shortAddress}
                    </p>
                    <p className="text-xs text-slate-400 font-mono truncate">
                      {account.address}
                    </p>
                  </div>
                </div>
              </div>
              <div className="p-2">
                <div
                  onClick={handleCopyAddress}
                  className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm text-slate-300 hover:bg-slate-700/50 hover:text-white transition-colors cursor-pointer"
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleCopyAddress();
                    }
                  }}
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                  </svg>
                  Copy Address
                </div>
                <button
                  onClick={handleDisconnect}
                  className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm text-red-400 hover:bg-red-500/10 transition-colors mt-1"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <polyline points="16 17 21 12 16 7" />
                    <line x1="21" y1="12" x2="9" y2="12" />
                  </svg>
                  Disconnect
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <>
      <ConnectButton
        client={client}
        chain={chain}
        connectButton={{
          label: "Connect Wallet",
          className: "rounded-full bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 px-6 py-2 text-sm font-bold text-white transition-all shadow-lg shadow-emerald-500/30 hover:shadow-emerald-500/50",
        }}
      />
    </>
  );
}

