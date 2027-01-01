"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Activity, Bot, CheckCheck, ChevronDown, CircleHelp, Code2, ExternalLink, FolderGit2, Github, MessageSquare, MoreHorizontal, Paperclip, Plus, Search, Send, Settings2, ShieldCheck, Sparkles, TestTube2, Workflow, X, LoaderCircle, ArrowUpRight, AlertCircle, CheckCircle2, PanelLeftClose, PanelLeftOpen } from "lucide-react";

type Repo = { fullName: string; description: string | null; url: string; defaultBranch: string; visibility: string; stars: number; forks: number; openIssues: number; updatedAt: string; languages: string[]; latestCommit: { sha: string; message: string } | null };
type Project = { id: string; repository: Repo; addedAt: string };
type Message = { role: "user" | "assistant"; content: string };
type Chat = { id: string; title: string; messages: Message[]; updatedAt: number };
const STORAGE = "ai-developer-studio.chats.v1";
const PROJECTS = "ai-developer-studio.projects";
const welcome: Message = { role: "assistant", content: "أهلاً بك! أنا مساحة التطوير الذكية الخاصة بك. أستطيع مساعدتك في فهم الكود، تحليل الأخطاء، تخطيط الميزات ومراجعة التعديلات.\n\nاربط مستودع GitHub من القائمة الجانبية للبدء. لن أطبّق أي تعديل على مشروعك دون موافقتك." };

function MarkdownText({ content }: { content: string }) {
  const blocks = content.split("```");
  return <div className="markdown-content">{blocks.map((block, index) => {
    if (index % 2 === 1) {
      const firstBreak = block.indexOf("\n");
      const language = firstBreak >= 0 ? block.slice(0, firstBreak).trim() : "";
      const code = firstBreak >= 0 ? block.slice(firstBreak + 1) : block;
      return <div className="code-block" key={index}><div className="code-toolbar"><span>{language || "code"}</span><button type="button" onClick={() => void navigator.clipboard?.writeText(code)} aria-label="نسخ الكود">نسخ</button></div><pre><code>{code.replace(/\n$/, "")}</code></pre></div>;
    }
    return <div key={index}>{block.split("\n").map((line, lineIndex) => {
      const key = index + "-" + lineIndex;
      if (!line.trim()) return <div className="markdown-spacer" key={key}/>;
      if (line.startsWith("### ")) return <h3 key={key}>{inlineMarkdown(line.slice(4))}</h3>;
      if (line.startsWith("## ")) return <h2 key={key}>{inlineMarkdown(line.slice(3))}</h2>;
      if (line.startsWith("# ")) return <h1 key={key}>{inlineMarkdown(line.slice(2))}</h1>;
      if (/^[-*] /.test(line)) return <div className="markdown-list-item" key={key}><span>•</span>{inlineMarkdown(line.slice(2))}</div>;
      if (/^\d+\. /.test(line)) return <div className="markdown-list-item" key={key}>{line.match(/^\d+\./)?.[0]} {inlineMarkdown(line.replace(/^\d+\. /, ""))}</div>;
      return <p key={key}>{inlineMarkdown(line)}</p>;
    })}</div>;
  })}</div>;
}

function inlineMarkdown(value: string) {
  const pieces = value.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return pieces.map((piece, index) => {
    if (piece.startsWith("`") && piece.endsWith("`")) return <code className="inline-code" key={index}>{piece.slice(1, -1)}</code>;
    if (piece.startsWith("**") && piece.endsWith("**")) return <strong key={index}>{piece.slice(2, -2)}</strong>;
    return <span key={index}>{piece}</span>;
  });
}


export default function StudioClient() {
  const [tab, setTab] = useState("chat");
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeId, setActiveId] = useState("");
  const [draft, setDraft] = useState("");
  const [model, setModel] = useState("gpt-4o-mini");
  const [modelOpen, setModelOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [sending, setSending] = useState(false);
  const [aiReady, setAiReady] = useState<boolean | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [repositoryInput, setRepositoryInput] = useState("");
  const [query, setQuery] = useState("");
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [attachedFile, setAttachedFile] = useState<{name:string;text:string} | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selected, setSelected] = useState<Project | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const activeChat = chats.find(c => c.id === activeId) ?? null;
  const messages = activeChat?.messages ?? [welcome];

  useEffect(() => {
    if (window.matchMedia("(max-width: 760px)").matches) setSidebarOpen(false);
    try {
      const savedChats = localStorage.getItem(STORAGE);
      const parsed = savedChats ? JSON.parse(savedChats) as Chat[] : [];
      if (parsed.length) { setChats(parsed); setActiveId(parsed[0].id); }
      else { const first = { id: crypto.randomUUID(), title: "محادثة جديدة", messages: [welcome], updatedAt: Date.now() }; setChats([first]); setActiveId(first.id); }
      const savedProjects = localStorage.getItem(PROJECTS);
      if (savedProjects) setProjects(JSON.parse(savedProjects) as Project[]);
    } catch { /* start with an empty local workspace */ }
    fetch("/api/health").then(r => r.json()).then(data => setAiReady(data.aiEngine === "configured")).catch(() => setAiReady(false));
  }, []);
  useEffect(() => { if (chats.length) localStorage.setItem(STORAGE, JSON.stringify(chats)); }, [chats]);
  useEffect(() => { localStorage.setItem(PROJECTS, JSON.stringify(projects)); }, [projects]);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [activeId, activeChat?.messages.length, sending]);
  const filteredChats = useMemo(() => chats.filter(c => c.title.toLowerCase().includes(query.toLowerCase())), [chats, query]);
  const filteredProjects = useMemo(() => projects.filter(p => p.repository.fullName.toLowerCase().includes(query.toLowerCase())), [projects, query]);

  function newChat() {
    const chat = { id: crypto.randomUUID(), title: "محادثة جديدة", messages: [welcome], updatedAt: Date.now() };
    setChats(current => [chat, ...current]); setActiveId(chat.id); setDraft(""); setTab("chat"); setSidebarOpen(false);
  }
  function updateChat(id: string, updater: (chat: Chat) => Chat) { setChats(current => current.map(c => c.id === id ? updater(c) : c)); }
  async function sendMessage(text = draft) {
    const baseContent = text.trim(); if ((!baseContent && !attachedFile) || sending || !activeChat) return;
    const content = attachedFile ? `${baseContent || "حلّل الملف المرفق واشرح محتواه."}\n\n[الملف المرفق: ${attachedFile.name}]\n${attachedFile.text}` : baseContent;
    const id = activeChat.id;
    const prior = activeChat.messages.filter(m => m !== welcome || activeChat.messages.length > 1);
    const next = [...prior, { role: "user" as const, content }];
    updateChat(id, c => ({ ...c, title: c.title === "محادثة جديدة" ? content.slice(0, 38) : c.title, messages: [...c.messages.filter((m,i) => !(i===0 && m===welcome && c.messages.length===1)), {role:"user",content}], updatedAt: Date.now() }));
    setDraft(""); setAttachedFile(null); setSending(true);
    try {
      const response = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ model, messages: next }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "تعذر الحصول على رد من المساعد.");
      updateChat(id, c => ({ ...c, messages: [...c.messages, { role: "assistant", content: data.reply }], updatedAt: Date.now() }));
    } catch (e) {
      const message = e instanceof Error ? e.message : "حدث خطأ أثناء الاتصال.";
      updateChat(id, c => ({ ...c, messages: [...c.messages, { role: "assistant", content: "تعذر إكمال الطلب: " + message + "\n\nيمكنك المحاولة مرة أخرى بعد إعداد اتصال مزود الذكاء الاصطناعي." }], updatedAt: Date.now() }));
    } finally { setSending(false); }
  }
  async function addRepository(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/github/inspect", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ repository: repositoryInput }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || "تعذر فحص المستودع.");
      const repo = data.repository as Repo;
      if (projects.some(p => p.repository.fullName.toLowerCase() === repo.fullName.toLowerCase())) { setError("هذا المستودع مضاف بالفعل."); return; }
      const project = { id: repo.fullName, repository: repo, addedAt: new Date().toISOString() };
      setProjects(current => [project, ...current]); setRepositoryInput(""); setShowAdd(false); setTab("projects"); setNotice("تمت قراءة بيانات المستودع بنجاح دون تعديل ملفاته.");
    } catch (e) { setError(e instanceof Error ? e.message : "حدث خطأ غير متوقع."); } finally { setLoading(false); }
  }
  const nav = [{id:"chat",label:"المحادثة",icon:MessageSquare},{id:"projects",label:"المشاريع",icon:Code2},{id:"tasks",label:"مهام الوكيل",icon:Workflow},{id:"approvals",label:"الموافقات",icon:CheckCheck},{id:"settings",label:"الإعدادات",icon:Settings2}];
  const current = nav.find(n => n.id === tab)?.label ?? "المحادثة";

  return <main className="app-shell" dir="rtl">
    {sidebarOpen && <><button className="mobile-scrim" aria-label="إغلاق القائمة" onClick={() => setSidebarOpen(false)}/><aside className="chat-sidebar">
      <div className="sidebar-top"><div className="brand"><div className="brand-mark"><Bot size={22}/></div><b>AI Developer Studio</b></div><button className="square-button sidebar-close" onClick={() => setSidebarOpen(false)} aria-label="إخفاء القائمة"><PanelLeftClose size={18}/></button></div>
      <button className="new-chat" onClick={newChat}><Plus size={18}/> محادثة جديدة</button>
      <div className="side-nav">{nav.map(item => {const Icon=item.icon;return <button key={item.id} className={tab===item.id?"side-link selected":"side-link"} onClick={()=>{setTab(item.id);setSidebarOpen(false);}}><Icon size={17}/>{item.label}</button>;})}</div>
      <div className="history-label">المحادثات</div>
      <div className="history-search"><Search size={15}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="البحث في المحادثات"/></div>
      <div className="chat-history">{filteredChats.map(chat=><button key={chat.id} className={activeId===chat.id && tab==="chat"?"history-item active":"history-item"} onClick={()=>{setActiveId(chat.id);setTab("chat");setSidebarOpen(false);}}><MessageSquare size={15}/><span>{chat.title}</span></button>)}</div>
      <div className="sidebar-footer"><div className="user-avatar">AD</div><div><b>مساحة العمل</b><small>{aiReady===true?"المساعد متصل":"إعداد الاتصال مطلوب"}</small></div><MoreHorizontal size={18}/></div>
    </aside></>}
    <section className="main-area">
      <header className="chat-topbar"><div className="top-left"><button className="square-button" onClick={()=>setSidebarOpen(v=>!v)} aria-label="القائمة"><PanelLeftOpen size={19}/></button><span className="top-title">{tab==="chat"?"AI Developer Studio":current}</span><span className="top-version">نسخة تجريبية</span></div><div className="top-status"><span className={aiReady?"status-dot ready":"status-dot"}/>{aiReady===true?"متصل":"المحرك يحتاج إعداداً"}</div></header>
      {tab==="chat" && <section className="chat-view">
        <div className="conversation">
          {messages.length===1 && messages[0]===welcome ? <div className="welcome-screen"><div className="welcome-mark"><Sparkles size={29}/></div><h1>كيف أستطيع مساعدتك في البرمجة؟</h1><p>حلّل مشروعك، افهم الأخطاء، واكتب كوداً أفضل بموافقتك.</p><div className="suggestion-grid"><button onClick={()=>sendMessage("ساعدني في تحليل بنية مشروع GitHub وتحديد نقاط الضعف.")}><Code2 size={19}/><span><b>تحليل مشروع</b><small>افهم بنية الملفات والكود</small></span><ArrowUpRight size={16}/></button><button onClick={()=>sendMessage("ساعدني في تشخيص أخطاء TypeScript وشرح طريقة إصلاحها.")}><TestTube2 size={19}/><span><b>حل مشكلة برمجية</b><small>تشخيص الأخطاء واقتراح الإصلاح</small></span><ArrowUpRight size={16}/></button><button onClick={()=>sendMessage("صمم لي خطة تنفيذ ميزة جديدة مع اختبارات قبل وبعد التعديل.")}><Workflow size={19}/><span><b>بناء ميزة جديدة</b><small>خطة تنفيذ واختبارات ومراجعة</small></span><ArrowUpRight size={16}/></button><button onClick={()=>{setTab("projects");setShowAdd(true);}}><Github size={19}/><span><b>ربط GitHub</b><small>إضافة مستودع إلى مساحة العمل</small></span><ArrowUpRight size={16}/></button></div></div> : <div className="message-list">{messages.map((m,i)=><article key={i} className={m.role==="user"?"message user-message":"message assistant-message"}><div className={m.role==="user"?"message-avatar user-avatar":"message-avatar ai-avatar"}>{m.role==="user"?"أنت":<Bot size={18}/>}</div><div className="message-body"><div className="message-author">{m.role==="user"?"أنت":"AI Developer"}</div><div className="message-text"><MarkdownText content={m.content}/></div></div></article>)}{sending&&<article className="message assistant-message"><div className="message-avatar ai-avatar"><Bot size={18}/></div><div className="message-body"><div className="message-author">AI Developer</div><div className="typing"><i/><i/><i/></div></div></article>}<div ref={bottomRef}/></div>}
        </div>
        <div className="composer-wrap">{notice&&<div className="notice-banner"><span>{notice}</span><button onClick={()=>setNotice("")} aria-label="إغلاق التنبيه"><X size={15}/></button></div>}<div className="composer">{attachedFile&&<div className="attachment-chip"><Paperclip size={14}/><span>{attachedFile.name}</span><button type="button" onClick={()=>setAttachedFile(null)} aria-label="إزالة الملف"><X size={14}/></button></div>}<textarea value={draft} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();void sendMessage();}}} placeholder="اكتب رسالتك هنا..." rows={1} aria-label="رسالتك للمساعد" /><div className="composer-tools"><div className="composer-left"><button className="tool-button" onClick={()=>fileInputRef.current?.click()} aria-label="إرفاق ملف" title="إرفاق ملف"><Paperclip size={18}/></button><input ref={fileInputRef} type="file" accept=".txt,.md,.js,.jsx,.ts,.tsx,.json,.css,.html,.py,.sql,.log" hidden onChange={async e=>{const file=e.target.files?.[0];if(!file)return;if(file.size>1024*1024){setNotice("حجم الملف أكبر من 1 ميجابايت. اختر ملفاً أصغر.");e.target.value="";return;}try{const text=await file.text();setAttachedFile({name:file.name,text:text.slice(0,50000)});setNotice("تم إرفاق "+file.name+" ويمكنك إرسال سؤال عنه.");}catch{setNotice("تعذرت قراءة الملف.");}e.target.value="";}}/><div className="model-wrap"><button className="model-button" onClick={()=>setModelOpen(v=>!v)}>{model==="gpt-4o-mini"?"GPT-4o mini":"GPT-4.1 mini"}<ChevronDown size={14}/></button>{modelOpen&&<div className="model-menu"><button onClick={()=>{setModel("gpt-4o-mini");setModelOpen(false);}}>GPT-4o mini <small>سريع ومتوازن</small></button><button onClick={()=>{setModel("gpt-4.1-mini");setModelOpen(false);}}>GPT-4.1 mini <small>مهام برمجية</small></button></div>}</div></div><button className="send-button" disabled={(!draft.trim()&&!attachedFile)||sending} onClick={()=>void sendMessage()} aria-label="إرسال"><Send size={17}/></button></div></div><div className="composer-note">قد يخطئ الذكاء الاصطناعي. راجع الكود والاختبارات قبل اعتماد أي تغيير.</div></div>
      </section>}
      {tab==="projects"&&<div className="content-page"><div className="page-heading"><div><div className="eyebrow"><FolderGit2 size={15}/> مساحة المشاريع</div><h1>مشاريع GitHub</h1><p>أضف مستودعاً لقراءة معلوماته وربطه بسياق المحادثة.</p></div><button className="primary-button" onClick={()=>setShowAdd(true)}><Plus size={17}/> إضافة مشروع</button></div>{notice&&<div className="inline-success"><CheckCircle2 size={17}/>{notice}</div>}<div className="project-list">{filteredProjects.map(p=><button className="project-card" key={p.id} onClick={()=>setSelected(p)}><Github size={20}/><span><b>{p.repository.fullName}</b><small>{p.repository.description||"مستودع GitHub"}</small></span><ArrowUpRight size={17}/></button>)}</div>{!filteredProjects.length&&<div className="empty-state"><FolderGit2 size={34}/><h3>لا توجد مشاريع مضافة</h3><p>أضف مستودع GitHub عام للبدء.</p><button className="primary-button" onClick={()=>setShowAdd(true)}><Plus size={16}/> إضافة مشروع</button></div>}</div>}
      {tab==="tasks"&&<div className="content-page"><div className="content-page"><div className="page-heading"><div><div className="eyebrow"><Workflow size={15}/> مركز التنفيذ</div><h1>مهام الوكيل</h1><p>تابع مراحل العمل البرمجي والاختبارات قبل اعتماد أي تعديل.</p></div></div><div className="feature-grid"><div className="feature-card"><TestTube2/><b>الاختبارات أولاً</b><p>عرض نتائج الفحص قبل اقتراح التعديلات.</p><span className="feature-state">جاهز للتفعيل</span></div><div className="feature-card"><Code2/><b>تحليل الكود</b><p>قراءة بنية المشروع وتحديد الملفات المتأثرة.</p><span className="feature-state">يتطلب ربط مستودع</span></div><div className="feature-card"><ShieldCheck/><b>تنفيذ آمن</b><p>لا يتم تغيير الملفات دون موافقتك الصريحة.</p><span className="feature-state">الحماية مفعّلة</span></div></div></div></div>}
      {tab==="approvals"&&<div className="content-page"><div className="content-page"><div className="page-heading"><div><div className="eyebrow"><ShieldCheck size={15}/> الحماية والتحكم</div><h1>مركز الموافقات</h1><p>مراجعة التغييرات قبل تطبيقها على المشروع.</p></div></div><div className="approval-panel"><div className="approval-icon"><ShieldCheck size={25}/></div><div><b>وضع الموافقة اليدوية مفعّل</b><p>لن يتم تنفيذ أي تعديل على مستودعك قبل عرض الملفات المتأثرة والفرق البرمجي ونتائج الاختبارات، ثم موافقتك.</p></div><span className="feature-state">مفعّل</span></div><div className="empty-state compact-empty"><CheckCheck size={30}/><h3>لا توجد طلبات موافقة حالياً</h3><p>ستظهر هنا التعديلات المقترحة عندما يتم ربط بيئة تنفيذ المشاريع.</p></div></div></div>}
      {tab==="settings"&&<div className="content-page"><h1>الإعدادات</h1><div className="settings-card"><b>الموافقة قبل التعديل</b><span>مفعّل دائماً</span><p>يجب مراجعة التغييرات قبل تطبيقها على أي مشروع.</p><hr/><b>بيانات Supabase</b><span>غير متصلة</span><p>لا يوجد تعديل على قواعد بياناتك.</p><hr/><b>محرك الذكاء الاصطناعي</b><span>{aiReady?"متصل":"مفتاح API مطلوب"}</span><p>يلزم إعداد OPENAI_API_KEY كسر آمن في Cloudflare Worker لتشغيل الردود.</p></div></div>}
    </section>
    {showAdd&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setShowAdd(false);}}><section className="modal" role="dialog" aria-modal="true"><div className="modal-head"><h2>إضافة مستودع GitHub</h2><button className="square-button" onClick={()=>setShowAdd(false)}><X size={18}/></button></div><p>أدخل رابط مستودع عام. الفحص للقراءة فقط.</p><form onSubmit={addRepository}><input value={repositoryInput} onChange={e=>setRepositoryInput(e.target.value)} placeholder="https://github.com/owner/repository" required/><div className="modal-security"><ShieldCheck size={15}/> لن يتم تعديل الملفات أو إنشاء commits.</div>{error&&<div className="error-message"><AlertCircle size={15}/>{error}</div>}<div className="modal-actions"><button type="button" className="secondary-button" onClick={()=>setShowAdd(false)}>إلغاء</button><button type="submit" className="primary-button" disabled={loading||!repositoryInput.trim()}>{loading?<LoaderCircle className="spin" size={16}/>:<Search size={16}/>} فحص وإضافة</button></div></form></section></div>}
    {selected&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setSelected(null);}}><section className="modal" role="dialog" aria-modal="true"><div className="modal-head"><h2>{selected.repository.fullName}</h2><button className="square-button" onClick={()=>setSelected(null)}><X size={18}/></button></div><p>{selected.repository.description||"لا يوجد وصف."}</p><p>الفرع: {selected.repository.defaultBranch} · النجوم: {selected.repository.stars}</p><a className="external-link" href={selected.repository.url} target="_blank" rel="noreferrer">فتح GitHub <ExternalLink size={15}/></a></section></div>}
  </main>;
}
