import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";

/** Emails every portal user attached to a project's client whenever something changes. */
export async function notifyProjectClients(
  projectId: string,
  subject: string,
  body: string
) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: { client: { include: { users: true } } },
  });
  if (!project) return;

  await Promise.all(
    project.client.users.map((user) => sendEmail(user.email, subject, body))
  );
}

export async function notifyAgencyOfNewChangeRequest(
  projectId: string,
  comment: string,
  pageUrl: string
) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: { agency: { include: { users: true } } },
  });
  if (!project) return;

  const agencyUsers = project.agency.users.filter(
    (u) => u.role === "AGENCY_ADMIN" || u.role === "AGENCY_DEV"
  );

  await Promise.all(
    agencyUsers.map((user) =>
      sendEmail(
        user.email,
        `New change request on ${project.name}`,
        `A new change request came in on ${pageUrl}:\n\n"${comment}"\n\nReview it in your dashboard.`
      )
    )
  );
}
