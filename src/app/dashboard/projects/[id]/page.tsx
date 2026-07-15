import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { getSiteUrl } from "@/lib/site-url";
import { ChangeRequestBoard } from "@/components/change-request-board";
import { EmbedSnippet } from "@/components/embed-snippet";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getSession();
  if (!session?.user.agencyId) return notFound();

  const project = await prisma.project.findFirst({
    where: { id, agencyId: session.user.agencyId },
    include: {
      client: true,
      changeRequests: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!project) return notFound();

  const siteUrl = await getSiteUrl();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-semibold">{project.name}</h1>
        <p className="text-sm text-neutral-500">{project.client.name}</p>
      </div>

      <div className="rounded-lg border border-neutral-200 bg-white p-4">
        <p className="text-sm font-medium mb-2">
          Revisions: {project.revisionsUsed}/{project.revisionLimit} used
          {project.revisionsUsed >= project.revisionLimit && (
            <span className="text-amber-600">
              {" "}
              — further work bills at ${project.overageRatePerLine.toFixed(2)}/line
            </span>
          )}
        </p>
        <EmbedSnippet siteUrl={siteUrl} widgetToken={project.widgetToken} />
      </div>

      <ChangeRequestBoard projectId={project.id} changeRequests={project.changeRequests} />
    </div>
  );
}
