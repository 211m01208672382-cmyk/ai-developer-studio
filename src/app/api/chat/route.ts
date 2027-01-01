import { NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";

export const runtime = "edge";

function getApiKey(): string | undefined {
  // Local development can use .env.local; deployed Workers use a secret binding.
  if (process.env.OPENAI_API_KEY) return process.env.OPENAI_API_KEY;
  try {
    const context = getCloudflareContext();
    return (context.env as { OPENAI_API_KEY?: string }).OPENAI_API_KEY;
  } catch {
    return undefined;
  }
}

export async function POST(request: Request) {
  const apiKey = getApiKey();
  if (!apiKey) return NextResponse.json({ error: "محرك الذكاء الاصطناعي غير مربوط. أضف OPENAI_API_KEY كـ Secret في Cloudflare Worker ثم أعد النشر." }, { status: 503 });
  try {
    const body = await request.json() as { model?: string; messages?: Array<{ role: "user" | "assistant"; content: string }> };
    if (!Array.isArray(body.messages) || body.messages.length === 0) return NextResponse.json({ error: "أرسل رسالة صالحة أولاً." }, { status: 400 });
    const messages = body.messages.slice(-24).map(message => ({ role: message.role, content: String(message.content).slice(0, 12000) }));
    const allowedModels = new Set(["gpt-4o-mini", "gpt-4.1-mini"]);
    const model = body.model && allowedModels.has(body.model) ? body.model : "gpt-4o-mini";
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: "You are AI Developer Studio, a capable software engineering and general-purpose AI assistant. Reply in the user's language, default Arabic. Be helpful, accurate, and clear. Explain code step by step when useful. Never claim to have inspected, executed, changed, or tested a repository unless tools actually did so. Require explicit approval before any destructive or repository-writing action. Do not claim access to connected repositories unless repository content is provided in the conversation." },
          ...messages
        ],
        temperature: 0.2
      })
    });
    const data = await response.json() as { choices?: Array<{ message?: { content?: string } }>; error?: { message?: string } };
    if (!response.ok) return NextResponse.json({ error: data.error?.message || "تعذر الاتصال بمزود الذكاء الاصطناعي." }, { status: 502 });
    const reply = data.choices?.[0]?.message?.content;
    if (!reply) return NextResponse.json({ error: "لم يصل رد نصي من المزود." }, { status: 502 });
    return NextResponse.json({ reply });
  } catch { return NextResponse.json({ error: "حدث خطأ أثناء معالجة المحادثة." }, { status: 500 }); }
}
