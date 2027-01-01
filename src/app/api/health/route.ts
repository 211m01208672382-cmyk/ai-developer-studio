import { NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";

export const dynamic = "force-dynamic";
export const runtime = "edge";

export async function GET() {
  let configured = Boolean(process.env.OPENAI_API_KEY);
  if (!configured) {
    try {
      const context = getCloudflareContext();
      configured = Boolean((context.env as { OPENAI_API_KEY?: string }).OPENAI_API_KEY);
    } catch {
      configured = false;
    }
  }
  return NextResponse.json({
    status: "ok",
    service: "ai-developer-studio-web",
    version: "0.4.0",
    aiEngine: configured ? "configured" : "not_configured",
    approvalRequired: true,
    timestamp: new Date().toISOString()
  });
}
