"use client";

import { useState } from "react";
import { Share2, Check } from "lucide-react";

export function ShareButton() {
  const [isCopied, setIsCopied] = useState(false);

  const handleShare = async () => {
    const shareData = {
      title: "Bilal Ahamad | Systems Validation Architect",
      text: "Check out Bilal Ahamad's professional technical roadmap and career timeline.",
      url: window.location.href,
    };

    if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
      try {
        await navigator.share(shareData);
      } catch {
        // user cancelled or error — no action needed
      }
    } else {
      try {
        await navigator.clipboard.writeText(window.location.href);
        setIsCopied(true);
        setTimeout(() => setIsCopied(false), 2000);
      } catch {
        // clipboard unavailable — no action needed
      }
    }
  };

  return (
    <button
      onClick={handleShare}
      aria-label={isCopied ? "Copied! Page link copied" : "Share Profile — share or copy page link"}
      className={`flex items-center gap-2 px-6 py-3 rounded-full t-small font-semibold ui-transition cursor-pointer ${
        isCopied
          ? "bg-emerald-500/20 border border-emerald-500/50 text-emerald-800 dark:text-emerald-400"
          : "glass text-ink hover:border-line/25"
      }`}
    >
      {isCopied ? (
        <>
          <Check className="w-5 h-5" aria-hidden="true" /> Copied!
        </>
      ) : (
        <>
          <Share2 className="w-5 h-5" aria-hidden="true" /> Share Profile
        </>
      )}
    </button>
  );
}
