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
        // Button nesting warnings from Thirdweb
        lowerMessage.includes("cannot be a descendant of <button>") ||
        lowerMessage.includes("cannot contain a nested <button>") ||
        (lowerMessage.includes("button") && lowerMessage.includes("descendant")) ||
        (lowerMessage.includes("button") && lowerMessage.includes("nested")) ||
        // Hydration warnings (often caused by browser extensions)
        lowerMessage.includes("hydration") ||
        lowerMessage.includes("didn't match") ||
        lowerMessage.includes("server rendered") ||
        lowerMessage.includes("__processed_") ||
        lowerMessage.includes("bis_register") ||
        // React hydration mismatch
        lowerMessage.includes("a tree hydrated but some attributes")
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

