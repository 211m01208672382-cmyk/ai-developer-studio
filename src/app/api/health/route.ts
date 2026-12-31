import { NextResponse } from "next/server";
export const dynamic = "force-dynamic";
export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "ai-developer-studio-web",
    version: "0.3.0",
    aiEngine: process.env.OPENAI_API_KEY ? "configured" : "not_configured",
    approvalRequired: true,
    timestamp: new Date().toISOString()
  });
}
