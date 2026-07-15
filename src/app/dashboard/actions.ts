"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { notifyProjectClients } from "@/lib/notify";

async function requireAgencyUser() {
  const session = await getSession();
  if (!session || session.user.role === "CLIENT") {
    throw new Error("Not authorized");
  }
  return session;
}

export async function updateChangeRequestStatus(
  changeRequestId: string,
  status: "OPEN" | "DRAFTED" | "IN_REVIEW" | "APPROVED" | "REJECTED"
) {
  await requireAgencyUser();

  const cr = await prisma.changeRequest.update({
    where: { id: changeRequestId },
    data: { status },
    include: { project: true },
  });

  await notifyProjectClients(
    cr.projectId,
    `Update on your request: ${cr.project.name}`,
    `Your requested change ("${cr.comment.slice(0, 120)}") is now: ${status}.`
  );

  revalidatePath(`/dashboard/projects/${cr.projectId}`);
}

export async function createRevision(
  projectId: string,
  changeRequestIds: string[],
  linesChanged: number
) {
  await requireAgencyUser();

  const project = await prisma.project.findUniqueOrThrow({
    where: { id: projectId },
  });

  const isOverage = project.revisionsUsed >= project.revisionLimit;
  const costCents = isOverage
    ? Math.round(linesChanged * project.overageRatePerLine * 100)
    : 0;

  const revision = await prisma.revision.create({
    data: {
      projectId,
      linesChanged,
      isOverage,
      costCents,
      shippedAt: new Date(),
      changeRequests: {
        connect: changeRequestIds.map((id) => ({ id })),
      },
    },
  });

  await prisma.changeRequest.updateMany({
    where: { id: { in: changeRequestIds } },
    data: { status: "SHIPPED", revisionId: revision.id },
  });

  await prisma.project.update({
    where: { id: projectId },
    data: { revisionsUsed: { increment: 1 } },
  });

  const overageNote = isOverage
    ? ` This revision went beyond your included ${project.revisionLimit}, so it's billed as an overage (${linesChanged} lines changed).`
    : ` (${project.revisionsUsed + 1}/${project.revisionLimit} revisions used.)`;

  await notifyProjectClients(
    projectId,
    `Changes shipped on ${project.name}`,
    `The requested changes are now live.${overageNote}`
  );

  revalidatePath(`/dashboard/projects/${projectId}`);
  revalidatePath(`/portal/projects/${projectId}`);
}

function generateTempPassword() {
  return randomUUID().split("-")[0];
}

export type CreateProjectResult =
  | { ok: true; projectId: string; tempPassword: string | null }
  | { ok: false; error: string };

export async function createProjectWithClient(
  _prev: CreateProjectResult | null,
  formData: FormData
): Promise<CreateProjectResult> {
  const session = await requireAgencyUser();
  if (!session.user.agencyId) return { ok: false, error: "No agency on this account." };

  const projectName = String(formData.get("projectName") ?? "").trim();
  const revisionLimit = parseInt(String(formData.get("revisionLimit") ?? "3"), 10);
  const overageRatePerLine = parseFloat(String(formData.get("overageRatePerLine") ?? "0"));
  const existingClientId = String(formData.get("existingClientId") ?? "");
  const newClientName = String(formData.get("newClientName") ?? "").trim();
  const newContactName = String(formData.get("newContactName") ?? "").trim();
  const newContactEmail = String(formData.get("newContactEmail") ?? "").trim().toLowerCase();

  if (!projectName) return { ok: false, error: "Project name is required." };

  let clientId = existingClientId;
  let tempPassword: string | null = null;

  if (!clientId) {
    if (!newClientName || !newContactName || !newContactEmail) {
      return { ok: false, error: "Client name, contact name, and contact email are required." };
    }

    const client = await prisma.client.create({
      data: { name: newClientName, agencyId: session.user.agencyId },
    });
    clientId = client.id;

    tempPassword = generateTempPassword();
    await prisma.user.create({
      data: {
        email: newContactEmail,
        name: newContactName,
        role: "CLIENT",
        clientId,
        passwordHash: await bcrypt.hash(tempPassword, 10),
      },
    });
  }

  const project = await prisma.project.create({
    data: {
      name: projectName,
      agencyId: session.user.agencyId,
      clientId,
      widgetToken: randomUUID(),
      revisionLimit: Number.isFinite(revisionLimit) ? revisionLimit : 3,
      overageRatePerLine: Number.isFinite(overageRatePerLine) ? overageRatePerLine : 0,
    },
  });

  if (tempPassword) {
    await notifyProjectClients(
      project.id,
      "Your CodeReferee portal is ready",
      `You can now log in to track "${projectName}" at your portal.\n\nEmail: ${newContactEmail}\nTemporary password: ${tempPassword}\n\nPlease change it after your first login.`
    );
  }

  revalidatePath("/dashboard");
  return { ok: true, projectId: project.id, tempPassword };
}
