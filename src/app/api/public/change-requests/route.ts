import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { notifyAgencyOfNewChangeRequest } from "@/lib/notify";

// This endpoint is called from the on-site widget snippet, which runs on the
// *client's* domain (not ours) — CORS must stay wide open here since we can't
// know every client site's origin in advance. Identity/authz for the request
// comes entirely from the per-project widgetToken, not from cookies/origin.
const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

const bodySchema = z.object({
  widgetToken: z.string().min(1),
  pageUrl: z.string().min(1),
  selector: z.string().optional(),
  xPercent: z.number().min(0).max(100).optional(),
  yPercent: z.number().min(0).max(100).optional(),
  comment: z.string().min(1).max(4000),
  submitterName: z.string().max(200).optional(),
  submitterEmail: z.string().email().optional().or(z.literal("")),
});

export async function POST(req: NextRequest) {
  const json = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request", details: parsed.error.flatten() },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  const { widgetToken, ...data } = parsed.data;

  const project = await prisma.project.findUnique({ where: { widgetToken } });
  if (!project) {
    return NextResponse.json(
      { error: "Unknown widget token" },
      { status: 404, headers: CORS_HEADERS }
    );
  }

  const changeRequest = await prisma.changeRequest.create({
    data: {
      projectId: project.id,
      pageUrl: data.pageUrl,
      selector: data.selector,
      xPercent: data.xPercent,
      yPercent: data.yPercent,
      comment: data.comment,
      submitterName: data.submitterName,
      submitterEmail: data.submitterEmail || undefined,
    },
  });

  await notifyAgencyOfNewChangeRequest(project.id, data.comment, data.pageUrl);

  return NextResponse.json(
    { id: changeRequest.id },
    { status: 201, headers: CORS_HEADERS }
  );
}
