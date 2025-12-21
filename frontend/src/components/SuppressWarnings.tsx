"use client";

import { useEffect } from "react";

export function SuppressWarnings() {
  useEffect(() => {
    // Suppress button nesting warnings from thirdweb ConnectButton
    const originalError = console.error;
    const originalWarn = console.warn;

    const shouldSuppress = (message: string): boolean => {
      const lowerMessage = message.toLowerCase();
      return (
        lowerMessage.includes("cannot be a descendant of <button>") ||
        lowerMessage.includes("cannot contain a nested <button>") ||
        (lowerMessage.includes("button") && lowerMessage.includes("descendant")) ||
        (lowerMessage.includes("hydration") && lowerMessage.includes("button"))
      );
    };

    console.error = (...args: any[]) => {
      const message = args[0]?.toString() || "";
      if (shouldSuppress(message)) {
        return;
      }
      originalError.apply(console, args);
    };

    console.warn = (...args: any[]) => {
      const message = args[0]?.toString() || "";
      if (shouldSuppress(message)) {
        return;
      }
      originalWarn.apply(console, args);
    };

    // Also suppress React hydration warnings in console.log
    const originalLog = console.log;
    console.log = (...args: any[]) => {
      const message = args[0]?.toString() || "";
      if (shouldSuppress(message)) {
        return;
      }
      originalLog.apply(console, args);
    };

    return () => {
      console.error = originalError;
      console.warn = originalWarn;
      console.log = originalLog;
    };
  }, []);

  return null;
}

