import "dotenv/config";
import { randomUUID } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import bcrypt from "bcryptjs";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  const passwordHash = await bcrypt.hash("password123", 10);

  const agency = await prisma.agency.create({
    data: { name: "Greenwood Web Studio" },
  });

  await prisma.user.create({
    data: {
      email: "admin@greenwood100inc.com",
      passwordHash,
      name: "Henry (Agency Admin)",
      role: "AGENCY_ADMIN",
      agencyId: agency.id,
    },
  });

  const client = await prisma.client.create({
    data: { name: "Acme Bakery", agencyId: agency.id },
  });

  await prisma.user.create({
    data: {
      email: "client@acmebakery.test",
      passwordHash,
      name: "Jamie at Acme Bakery",
      role: "CLIENT",
      clientId: client.id,
    },
  });

  const project = await prisma.project.create({
    data: {
      name: "Acme Bakery Website",
      siteUrl: "https://acmebakery.test",
      agencyId: agency.id,
      clientId: client.id,
      widgetToken: randomUUID(),
      revisionLimit: 3,
      overageRatePerLine: 0.5,
    },
  });

  await prisma.changeRequest.create({
    data: {
      projectId: project.id,
      pageUrl: "https://acmebakery.test/",
      selector: "header.hero",
      comment: "Can we make the hero headline bigger and change it to our new tagline?",
      submitterName: "Jamie",
      submitterEmail: "client@acmebakery.test",
    },
  });

  console.log("Seeded:");
  console.log("  Agency admin login: admin@greenwood100inc.com / password123");
  console.log("  Client login:       client@acmebakery.test / password123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
