import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export default async function PortalPage() {
  const session = await getSession();
  if (!session?.user.clientId) {
    return <p className="text-sm text-neutral-500">No projects linked to this account.</p>;
  }

  const projects = await prisma.project.findMany({
    where: { clientId: session.user.clientId },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <h1 className="text-xl font-semibold mb-6">Your projects</h1>
      <div className="grid gap-3">
        {projects.map((project) => (
          <Link
            key={project.id}
            href={`/portal/projects/${project.id}`}
            className="block rounded-lg border border-neutral-200 bg-white p-4 hover:border-neutral-400 transition-colors"
          >
            <p className="font-medium">{project.name}</p>
            <p className="text-sm text-neutral-500">
              {project.revisionsUsed}/{project.revisionLimit} revisions used
            </p>
          </Link>
        ))}
        {projects.length === 0 && (
          <p className="text-sm text-neutral-500">No projects yet.</p>
        )}
      </div>
    </div>
  );
}
