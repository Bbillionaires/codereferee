import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { AutoRefresh } from "@/components/auto-refresh";

const STATUS_LABEL: Record<string, string> = {
  OPEN: "Received",
  DRAFTED: "Draft in progress",
  IN_REVIEW: "In review",
  APPROVED: "Approved, queued to ship",
  SHIPPED: "Live",
  REJECTED: "Not moving forward",
};

export default async function ClientProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getSession();
  if (!session?.user.clientId) return notFound();

  const project = await prisma.project.findFirst({
    where: { id, clientId: session.user.clientId },
    include: {
      changeRequests: { orderBy: { createdAt: "desc" } },
      revisions: { where: { isOverage: true } },
    },
  });

  if (!project) return notFound();

  return (
    <div className="space-y-8">
      <AutoRefresh />
      <div>
        <h1 className="text-xl font-semibold">{project.name}</h1>
      </div>

      <div className="rounded-lg border border-neutral-200 bg-white p-4">
        <p className="text-sm font-medium">
          Revisions: {project.revisionsUsed}/{project.revisionLimit} used
        </p>
        {project.revisions.length > 0 && (
          <p className="text-xs text-amber-600 mt-1">
            {project.revisions.length} revision
            {project.revisions.length === 1 ? "" : "s"} went beyond your included
            scope and were billed as overages.
          </p>
        )}
      </div>

      <div>
        <h2 className="font-medium mb-3">Your requests</h2>
        <div className="space-y-2">
          {project.changeRequests.map((cr) => (
            <div
              key={cr.id}
              className="rounded-lg border border-neutral-200 bg-white p-4"
            >
              <p className="text-sm">{cr.comment}</p>
              <p className="text-xs text-neutral-400 mt-1">
                {new Date(cr.createdAt).toLocaleDateString()} — {cr.pageUrl}
              </p>
              <span className="mt-2 inline-block rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-medium text-neutral-700">
                {STATUS_LABEL[cr.status] ?? cr.status}
              </span>
            </div>
          ))}
          {project.changeRequests.length === 0 && (
            <p className="text-sm text-neutral-500">
              No requests yet — use the feedback button on your site to leave
              one.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
