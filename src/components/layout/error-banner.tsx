"use client";

import { AlertCircle, Check, Copy } from "lucide-react";
import { useState } from "react";
import { ApiError } from "@/lib/api-client";

interface ErrorBannerProps {
  error: unknown;
  fallbackMessage?: string;
}

export function ErrorBanner({
  error,
  fallbackMessage = "An unexpected error occurred.",
}: ErrorBannerProps) {
  const [copied, setCopied] = useState(false);

  if (!error) return null;

  const isApiErr = error instanceof ApiError;
  const message = isApiErr
    ? error.message
    : error instanceof Error
      ? error.message
      : fallbackMessage;
  const requestId = isApiErr ? error.requestId : undefined;

  async function handleCopyRequestId() {
    if (!requestId || !navigator.clipboard) return;
    await navigator.clipboard.writeText(requestId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div
      role="alert"
      className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-medium">{message}</p>
          {requestId && (
            <p className="text-xs text-red-600/90 font-mono">
              Request ID: {requestId}
            </p>
          )}
        </div>
      </div>

      {requestId && (
        <button
          type="button"
          onClick={() => void handleCopyRequestId()}
          className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-white px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-100/50 transition-colors"
        >
          {copied ? (
            <>
              <Check className="size-3" />
              Copied
            </>
          ) : (
            <>
              <Copy className="size-3" />
              Copy Request ID
            </>
          )}
        </button>
      )}
    </div>
  );
}
