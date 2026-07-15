import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export default async function DashboardPage() {
  const session = await getSession();
  if (!session?.user.agencyId) {
    return <p className="text-sm text-neutral-500">No agency linked to this account.</p>;
  }

  const projects = await prisma.project.findMany({
    where: { agencyId: session.user.agencyId },
    include: {
      client: true,
      changeRequests: { where: { status: { not: "SHIPPED" } } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold">Projects</h1>
        <Link
          href="/dashboard/projects/new"
          className="rounded-md bg-neutral-900 text-white px-3 py-1.5 text-sm font-medium"
        >
          New project
        </Link>
      </div>
      <div className="grid gap-3">
        {projects.map((project) => (
          <Link
            key={project.id}
            href={`/dashboard/projects/${project.id}`}
            className="block rounded-lg border border-neutral-200 bg-white p-4 hover:border-neutral-400 transition-colors"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">{project.name}</p>
                <p className="text-sm text-neutral-500">{project.client.name}</p>
              </div>
              <div className="text-right text-sm">
                <p className="font-medium">
                  {project.revisionsUsed}/{project.revisionLimit} revisions used
                </p>
                {project.changeRequests.length > 0 && (
                  <p className="text-amber-600">
                    {project.changeRequests.length} open request
                    {project.changeRequests.length === 1 ? "" : "s"}
                  </p>
                )}
              </div>
            </div>
          </Link>
        ))}
        {projects.length === 0 && (
          <p className="text-sm text-neutral-500">No projects yet.</p>
        )}
      </div>
    </div>
  );
}
