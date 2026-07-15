"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { createProjectWithClient, type CreateProjectResult } from "@/app/dashboard/actions";

export function NewProjectForm({ clients }: { clients: { id: string; name: string }[] }) {
  const [state, formAction, isPending] = useActionState<CreateProjectResult | null, FormData>(
    createProjectWithClient,
    null
  );
  const [clientMode, setClientMode] = useState<"existing" | "new">(
    clients.length > 0 ? "existing" : "new"
  );

  if (state?.ok) {
    return (
      <div className="rounded-lg border border-neutral-200 bg-white p-4 space-y-3">
        <p className="text-sm font-medium">Project created.</p>
        {state.tempPassword && (
          <p className="text-sm">
            Temporary client login password:{" "}
            <code className="rounded bg-neutral-100 px-1.5 py-0.5">
              {state.tempPassword}
            </code>{" "}
            — this is shown once, and was also emailed to the client.
          </p>
        )}
        <Link
          href={`/dashboard/projects/${state.projectId}`}
          className="inline-block text-sm font-medium underline"
        >
          Go to project →
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-5">
      <div>
        <label className="block text-sm font-medium mb-1">Project name</label>
        <input
          name="projectName"
          required
          className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
          placeholder="Acme Bakery Website"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Client</label>
        {clients.length > 0 && (
          <div className="flex gap-4 text-sm mb-3">
            <label className="flex items-center gap-1.5">
              <input
                type="radio"
                checked={clientMode === "existing"}
                onChange={() => setClientMode("existing")}
              />
              Existing client
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="radio"
                checked={clientMode === "new"}
                onChange={() => setClientMode("new")}
              />
              New client
            </label>
          </div>
        )}

        {clientMode === "existing" && clients.length > 0 ? (
          <select
            name="existingClientId"
            className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
          >
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        ) : (
          <div className="space-y-2">
            <input
              name="newClientName"
              placeholder="Client / company name"
              className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
            />
            <input
              name="newContactName"
              placeholder="Contact name"
              className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
            />
            <input
              name="newContactEmail"
              type="email"
              placeholder="Contact email (portal login)"
              className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
            />
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">Included revisions</label>
          <input
            name="revisionLimit"
            type="number"
            defaultValue={3}
            min={0}
            className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Overage rate ($/line)</label>
          <input
            name="overageRatePerLine"
            type="number"
            step="0.01"
            defaultValue={0.5}
            min={0}
            className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
          />
        </div>
      </div>

      {state && !state.ok && <p className="text-sm text-red-600">{state.error}</p>}

      <button
        type="submit"
        disabled={isPending}
        className="rounded-md bg-neutral-900 text-white px-4 py-2 text-sm font-medium disabled:opacity-50"
      >
        {isPending ? "Creating..." : "Create project"}
      </button>
    </form>
  );
}
