"use client";

import { useState } from "react";

export function EmbedSnippet({
  siteUrl,
  widgetToken,
}: {
  siteUrl: string;
  widgetToken: string;
}) {
  const [copied, setCopied] = useState(false);
  const snippet = `<script src="${siteUrl}/widget.js" data-token="${widgetToken}" async></script>`;

  return (
    <div>
      <p className="text-xs text-neutral-500 mb-1">
        Install on the client&apos;s site so they can comment directly on live pages:
      </p>
      <div className="flex gap-2">
        <code className="flex-1 rounded bg-neutral-100 px-3 py-2 text-xs overflow-x-auto">
          {snippet}
        </code>
        <button
          onClick={() => {
            navigator.clipboard.writeText(snippet);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          className="shrink-0 rounded border border-neutral-300 px-3 text-xs font-medium hover:bg-neutral-50"
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
    </div>
  );
}
