import { NextResponse } from "next/server";

export const runtime = "edge";

function parseRepository(input: unknown) {
  if (typeof input !== "string") return null;
  const value = input.trim().replace(/\.git$/, "");
  const match = value.match(/^(?:https?:\/\/github\.com\/)?([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)\/?$/);
  if (!match) return null;
  return { owner: match[1], name: match[2] };
}

export async function POST(request: Request) {
  try {
    const body = await request.json() as { repository?: unknown };
    const parsed = parseRepository(body.repository);
    if (!parsed) return NextResponse.json({ error: "أدخل رابط GitHub صحيحاً بصيغة owner/repository." }, { status: 400 });

    const headers: HeadersInit = { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" };
    const [repositoryResponse, languagesResponse, commitsResponse] = await Promise.all([
      fetch(\`https://api.github.com/repos/\${parsed.owner}/\${parsed.name}\`, { headers, cache: "no-store" }),
      fetch(\`https://api.github.com/repos/\${parsed.owner}/\${parsed.name}/languages\`, { headers, cache: "no-store" }),
      fetch(\`https://api.github.com/repos/\${parsed.owner}/\${parsed.name}/commits?per_page=1\`, { headers, cache: "no-store" }),
    ]);
    if (repositoryResponse.status === 404) return NextResponse.json({ error: "المستودع غير موجود أو خاص ولا يمكن قراءته دون ربط صلاحيات GitHub." }, { status: 404 });
    if (!repositoryResponse.ok) return NextResponse.json({ error: "تعذر قراءة GitHub حالياً. حاول مرة أخرى بعد قليل." }, { status: 502 });
    const repository = await repositoryResponse.json();
    const languages = languagesResponse.ok ? await languagesResponse.json() as Record<string, number> : {};
    const commits = commitsResponse.ok ? await commitsResponse.json() as Array<{ sha: string; commit?: { message?: string } }> : [];
    return NextResponse.json({
      repository: {
        fullName: repository.full_name,
        description: repository.description,
        url: repository.html_url,
        defaultBranch: repository.default_branch,
        visibility: repository.private ? "private" : "public",
        stars: repository.stargazers_count,
        forks: repository.forks_count,
        openIssues: repository.open_issues_count,
        updatedAt: repository.updated_at,
        languages: Object.keys(languages),
        latestCommit: commits[0] ? { sha: commits[0].sha.slice(0, 7), message: commits[0].commit?.message?.split("\n")[0] ?? "" } : null
      }
    });
  } catch {
    return NextResponse.json({ error: "تعذر معالجة الطلب. تأكد من صحة البيانات وحاول مجدداً." }, { status: 400 });
  }
}
