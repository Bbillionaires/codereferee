"use client";

import { useState, useTransition } from "react";
import { updateChangeRequestStatus, createRevision } from "@/app/dashboard/actions";

type ChangeRequestStatus =
  | "OPEN"
  | "DRAFTED"
  | "IN_REVIEW"
  | "APPROVED"
  | "SHIPPED"
  | "REJECTED";

type ChangeRequest = {
  id: string;
  pageUrl: string;
  selector: string | null;
  comment: string;
  status: ChangeRequestStatus;
  submitterName: string | null;
  submitterEmail: string | null;
  createdAt: Date;
};

type EditableStatus = Exclude<ChangeRequestStatus, "SHIPPED">;

const STATUS_OPTIONS: EditableStatus[] = [
  "OPEN",
  "DRAFTED",
  "IN_REVIEW",
  "APPROVED",
  "REJECTED",
];

const STATUS_STYLES: Record<ChangeRequestStatus, string> = {
  OPEN: "bg-neutral-100 text-neutral-700",
  DRAFTED: "bg-blue-100 text-blue-700",
  IN_REVIEW: "bg-purple-100 text-purple-700",
  APPROVED: "bg-emerald-100 text-emerald-700",
  SHIPPED: "bg-neutral-900 text-white",
  REJECTED: "bg-red-100 text-red-700",
};

export function ChangeRequestBoard({
  projectId,
  changeRequests,
}: {
  projectId: string;
  changeRequests: ChangeRequest[];
}) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [lines, setLines] = useState("");
  const [isPending, startTransition] = useTransition();

  const eligibleForShipping = changeRequests.filter(
    (cr) => cr.status === "APPROVED"
  );

  function toggleSelected(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function handleShip() {
    const linesChanged = parseInt(lines, 10);
    if (!linesChanged || selected.size === 0) return;
    startTransition(async () => {
      await createRevision(projectId, Array.from(selected), linesChanged);
      setSelected(new Set());
      setLines("");
    });
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-medium">Change requests</h2>
        {eligibleForShipping.length > 0 && (
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={1}
              placeholder="Lines changed"
              value={lines}
              onChange={(e) => setLines(e.target.value)}
              className="w-32 rounded border border-neutral-300 px-2 py-1 text-sm"
            />
            <button
              disabled={selected.size === 0 || !lines || isPending}
              onClick={handleShip}
              className="rounded bg-neutral-900 text-white px-3 py-1.5 text-sm font-medium disabled:opacity-40"
            >
              Ship {selected.size > 0 ? `(${selected.size})` : ""} as revision
            </button>
          </div>
        )}
      </div>

      <div className="space-y-2">
        {changeRequests.map((cr) => (
          <div
            key={cr.id}
            className="rounded-lg border border-neutral-200 bg-white p-4"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                {cr.status === "APPROVED" && (
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={selected.has(cr.id)}
                    onChange={() => toggleSelected(cr.id)}
                  />
                )}
                <div>
                  <p className="text-sm">{cr.comment}</p>
                  <p className="text-xs text-neutral-400 mt-1">
                    {cr.pageUrl}
                    {cr.selector ? ` — ${cr.selector}` : ""}
                  </p>
                  {(cr.submitterName || cr.submitterEmail) && (
                    <p className="text-xs text-neutral-400">
                      From: {cr.submitterName ?? cr.submitterEmail}
                    </p>
                  )}
                </div>
              </div>
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[cr.status]}`}
              >
                {cr.status}
              </span>
            </div>

            {cr.status !== "SHIPPED" && (
              <div className="mt-3 flex gap-1.5 flex-wrap">
                {STATUS_OPTIONS.filter((s) => s !== cr.status).map((s) => (
                  <button
                    key={s}
                    disabled={isPending}
                    onClick={() =>
                      startTransition(() => updateChangeRequestStatus(cr.id, s))
                    }
                    className="rounded border border-neutral-300 px-2 py-1 text-xs hover:bg-neutral-50 disabled:opacity-40"
                  >
                    Mark {s}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
        {changeRequests.length === 0 && (
          <p className="text-sm text-neutral-500">
            No feedback submitted yet — install the widget snippet above on the
            client&apos;s site.
          </p>
        )}
      </div>
    </div>
  );
}
