import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { NewProjectForm } from "@/components/new-project-form";

export default async function NewProjectPage() {
  const session = await getSession();
  const clients = session?.user.agencyId
    ? await prisma.client.findMany({
        where: { agencyId: session.user.agencyId },
        orderBy: { name: "asc" },
      })
    : [];

  return (
    <div className="max-w-lg">
      <h1 className="text-xl font-semibold mb-6">New project</h1>
      <NewProjectForm clients={clients.map((c) => ({ id: c.id, name: c.name }))} />
    </div>
  );
}
