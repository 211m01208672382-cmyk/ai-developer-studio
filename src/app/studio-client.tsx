"use client";

import { useEffect, useMemo, useState } from "react";
import { Activity, Bot, Boxes, CheckCheck, CircleHelp, Cloud, Code2, ExternalLink, FolderGit2, GitBranch, Github, LockKeyhole, Plus, Search, Settings2, ShieldCheck, Sparkles, TestTube2, Workflow, X, LoaderCircle, ArrowUpRight, AlertCircle, CheckCircle2 } from "lucide-react";

type Repo = { fullName: string; description: string | null; url: string; defaultBranch: string; visibility: string; stars: number; forks: number; openIssues: number; updatedAt: string; languages: string[]; latestCommit: { sha: string; message: string } | null };
type Project = { id: string; repository: Repo; addedAt: string };
const initialModules = [
  { icon: Search, title: "تحليل المشاريع", description: "فحص بيانات المستودع واللغات والفرع وآخر تحديث", state: "متاح للفحص", active: true },
  { icon: TestTube2, title: "الاختبارات", description: "عرض حالة اختبارات CI الموجودة في GitHub Actions", state: "المرحلة التالية", active: false },
  { icon: GitBranch, title: "ربط GitHub", description: "إضافة مستودع عام للفحص بالقراءة فقط", state: "متاح", active: true },
  { icon: ShieldCheck, title: "مركز الموافقات", description: "مراجعة التغييرات قبل اعتمادها", state: "قيد التجهيز", active: false }
];

export default function StudioClient() {
  const [tab, setTab] = useState("overview");
  const [showAdd, setShowAdd] = useState(false);
  const [repositoryInput, setRepositoryInput] = useState("");
  const [query, setQuery] = useState("");
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectsLoaded, setProjectsLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [selected, setSelected] = useState<Project | null>(null);
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("ai-developer-studio.projects");
      if (saved) setProjects(JSON.parse(saved) as Project[]);
    } catch {
      window.localStorage.removeItem("ai-developer-studio.projects");
    } finally {
      setProjectsLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (projectsLoaded) window.localStorage.setItem("ai-developer-studio.projects", JSON.stringify(projects));
  }, [projects, projectsLoaded]);

  const filtered = useMemo(() => projects.filter(p => p.repository.fullName.toLowerCase().includes(query.toLowerCase())), [projects, query]);

  async function addRepository(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/github/inspect", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ repository: repositoryInput }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "تعذر فحص المستودع.");
      const repo = data.repository as Repo;
      if (projects.some(p => p.repository.fullName.toLowerCase() === repo.fullName.toLowerCase())) {
        setError("هذا المستودع مضاف بالفعل إلى مساحة العمل.");
        return;
      }
      const project = { id: repo.fullName, repository: repo, addedAt: new Date().toISOString() };
      setProjects(current => [project, ...current]);
      setSelected(project);
      setRepositoryInput("");
      setShowAdd(false);
      setTab("projects");
      setNotice("تمت قراءة بيانات المستودع بنجاح. لم يتم تعديل أي ملف.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "حدث خطأ غير متوقع.");
    } finally { setLoading(false); }
  }

  const nav = [
    { id: "overview", label: "نظرة عامة", icon: Boxes },
    { id: "projects", label: "المشاريع", icon: Code2 },
    { id: "tasks", label: "مهام الوكيل", icon: Workflow },
    { id: "approvals", label: "الموافقات", icon: CheckCheck },
    { id: "settings", label: "الإعدادات", icon: Settings2 }
  ];
  const current = nav.find(item => item.id === tab)?.label ?? "نظرة عامة";

  return <main className="shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Bot size={23}/></div><div><b>AI Developer</b><small>STUDIO</small></div></div>
      <div className="side-label">مساحة العمل</div>
      {nav.map(item => { const Icon = item.icon; return <button key={item.id} className={`nav-item ${tab === item.id ? "active" : ""}`} onClick={() => setTab(item.id)}><Icon size={18}/>{item.label}{item.id === "projects" && projects.length > 0 ? <span className="nav-count">{projects.length}</span> : null}</button>; })}
      <div className="sidebar-bottom"><div className="secure-dot"/><span>وضع الموافقة مطلوب</span></div>
    </aside>
    <section className="content">
      <header className="topbar"><div className="crumb">مساحة العمل <span>/</span> {current}</div><div className="top-actions"><span className="plan"><Cloud size={15}/> خطة البداية المجانية</span><div className="avatar">AD</div></div></header>
      <div className="page">
        {notice && <div className="inline-success"><CheckCircle2 size={17}/>{notice}<button onClick={() => setNotice("")} aria-label="إغلاق"><X size={15}/></button></div>}
        {tab === "overview" && <>
          <div className="welcome"><div><div className="eyebrow"><Sparkles size={15}/> بيئة تطوير ذكية</div><h1>مرحباً بك في AI Developer Studio</h1><p>أضف مشروع GitHub، افحصه، وتابع حالة التطوير من مساحة واحدة.</p></div><div className="hero-icon"><Bot size={42}/><i/></div></div>
          <div className="notice"><LockKeyhole size={19}/><div><b>الحماية أولاً: الفحص الحالي للقراءة فقط</b><p>يمكنك إضافة مستودعات عامة وفحص بياناتها. لا يتم تعديل الكود أو قاعدة البيانات تلقائياً.</p></div></div>
          <div className="action-row"><div><h2>ابدأ العمل على مشروع</h2><p>أضف مستودع GitHub لعرض معلوماته في مساحة العمل.</p></div><button className="primary-button" onClick={() => { setShowAdd(true); setError(""); }}><Plus size={17}/> إضافة مشروع</button></div>
          <div className="section-heading"><div><h2>وحدات النظام</h2><p>الوحدات المتاحة وحالة تجهيزها</p></div><span className="version">الإصدار 0.2.0</span></div>
          <div className="module-grid">{initialModules.map(item => { const Icon = item.icon; return <article className="module" key={item.title}><div className="module-head"><div className="module-icon"><Icon size={20}/></div><span className={`module-state ${item.active ? "available" : ""}`}>{item.state}</span></div><h3>{item.title}</h3><p>{item.description}</p></article>; })}</div>
          <div className="bottom-grid"><article className="panel"><div className="panel-title"><Activity size={18}/><h2>حالة مساحة العمل</h2></div><div className="progress-row"><span>واجهة تفاعلية</span><b>متاحة</b></div><div className="progress"><i style={{width:"100%"}}/></div><div className="progress-row"><span>فحص مستودعات عامة</span><b>متاح</b></div><div className="progress"><i style={{width:"100%"}}/></div><div className="progress-row"><span>تشغيل اختبارات داخل بيئة معزولة</span><b className="muted">قيد التطوير</b></div><div className="progress"><i style={{width:"0%"}}/></div></article><article className="panel help"><div className="panel-title"><CircleHelp size={18}/><h2>كيف تبدأ؟</h2></div><p>اضغط إضافة مشروع، والصق رابط مستودع GitHub عام. سنقرأ بياناته ونضيفه إلى قائمة مشاريعك.</p><div className="safe-label"><ShieldCheck size={16}/> لا تغييرات على المستودع أثناء الفحص</div></article></div>
        </>}
        {tab === "projects" && <><div className="page-heading"><div><div className="eyebrow"><FolderGit2 size={15}/> مساحة المشاريع</div><h1>مشاريعك</h1><p>المستودعات التي أضفتها إلى مساحة العمل.</p></div><button className="primary-button" onClick={() => {setShowAdd(true);setError("");}}><Plus size={17}/> إضافة مشروع</button></div><div className="search-box"><Search size={17}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="ابحث باسم المستودع..."/></div>{filtered.length === 0 ? <div className="empty-state"><FolderGit2 size={35}/><h3>{projects.length ? "لا توجد نتائج" : "لم تضف أي مشروع بعد"}</h3><p>{projects.length ? "جرّب كلمة بحث مختلفة." : "ابدأ بإضافة مستودع GitHub عام لفحصه."}</p><button className="primary-button" onClick={() => setShowAdd(true)}><Plus size={16}/> إضافة مشروع</button></div> : <div className="project-list">{filtered.map(project => <button className="project-card" key={project.id} onClick={() => setSelected(project)}><div className="project-icon"><Github size={22}/></div><div className="project-main"><b>{project.repository.fullName}</b><span>{project.repository.description || "لا يوجد وصف للمستودع"}</span><small>الفرع: {project.repository.defaultBranch} · {project.repository.languages.join("، ") || "لغة غير محددة"}</small></div><ArrowUpRight size={18}/></button>)}</div>}</>}
        {tab === "tasks" && <div className="empty-state"><Workflow size={35}/><h1>مهام الوكيل</h1><p>هذه الوحدة لم تُفعّل بعد. لن نعرض مهام وهمية أو ندّعي تشغيل وكيل غير مربوط.</p><span className="module-state">تحتاج ربط مزود ذكاء اصطناعي وبيئة تنفيذ آمنة</span></div>}
        {tab === "approvals" && <div className="empty-state"><ShieldCheck size={35}/><h1>مركز الموافقات</h1><p>سيتم عرض تغييرات الملفات ونتائج الاختبارات هنا قبل اعتماد أي تعديل.</p><span className="module-state">لا توجد تغييرات معلّقة</span></div>}
        {tab === "settings" && <><div className="page-heading"><div><div className="eyebrow"><Settings2 size={15}/> التفضيلات</div><h1>الإعدادات</h1><p>سياسة الأمان الحالية لمساحة العمل.</p></div></div><div className="panel settings-panel"><div className="settings-line"><div><b>الموافقة قبل التعديل</b><p>يجب مراجعة التغييرات قبل تطبيقها على أي مشروع.</p></div><span className="toggle-on">مفعّل</span></div><div className="settings-line"><div><b>فحص المستودعات</b><p>قراءة بيانات المستودعات العامة فقط في هذه المرحلة.</p></div><span className="toggle-on">قراءة فقط</span></div><div className="settings-line"><div><b>بيانات Supabase</b><p>لا يوجد اتصال أو تعديل على قواعد بياناتك حالياً.</p></div><span className="toggle-on">محميّة</span></div></div></>}
      </div>
      <footer>AI Developer Studio <span>•</span> مساحة تطوير سحابية</footer>
    </section>
    {showAdd && <div className="modal-backdrop" onMouseDown={e => {if(e.target === e.currentTarget) setShowAdd(false);}}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="add-title"><div className="modal-head"><div><div className="eyebrow"><Github size={15}/> GitHub</div><h2 id="add-title">إضافة مستودع</h2></div><button className="icon-button" onClick={() => setShowAdd(false)} aria-label="إغلاق"><X size={19}/></button></div><p className="modal-description">أدخل رابط مستودع عام أو بصيغة owner/repository. الفحص للقراءة فقط.</p><form onSubmit={addRepository}><label htmlFor="repository-url">رابط المستودع</label><input id="repository-url" value={repositoryInput} onChange={e => setRepositoryInput(e.target.value)} placeholder="https://github.com/owner/repository" autoFocus required/><div className="modal-security"><LockKeyhole size={15}/> لن يتم تعديل الملفات أو إنشاء commits.</div>{error && <div className="error-message"><AlertCircle size={16}/>{error}</div>}<div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setShowAdd(false)}>إلغاء</button><button type="submit" className="primary-button" disabled={loading || !repositoryInput.trim()}>{loading ? <><LoaderCircle className="spin" size={16}/> جارٍ الفحص...</> : <><Search size={16}/> فحص وإضافة</>}</button></div></form></section></div>}
    {selected && <div className="modal-backdrop" onMouseDown={e => {if(e.target === e.currentTarget) setSelected(null);}}><section className="modal detail-modal" role="dialog" aria-modal="true"><div className="modal-head"><div><div className="eyebrow"><Github size={15}/> تفاصيل المشروع</div><h2>{selected.repository.fullName}</h2></div><button className="icon-button" onClick={() => setSelected(null)} aria-label="إغلاق"><X size={19}/></button></div><p className="modal-description">{selected.repository.description || "لا يوجد وصف للمستودع."}</p><div className="repo-stats"><div><b>{selected.repository.stars}</b><span>نجوم</span></div><div><b>{selected.repository.forks}</b><span>تفرعات</span></div><div><b>{selected.repository.openIssues}</b><span>مشاكل مفتوحة</span></div></div><div className="detail-line"><span>الفرع الافتراضي</span><b>{selected.repository.defaultBranch}</b></div><div className="detail-line"><span>اللغات</span><b>{selected.repository.languages.join("، ") || "غير محدد"}</b></div>{selected.repository.latestCommit && <div className="detail-line"><span>آخر Commit</span><b>{selected.repository.latestCommit.sha} — {selected.repository.latestCommit.message}</b></div>}<a className="external-link" href={selected.repository.url} target="_blank" rel="noreferrer">فتح المستودع على GitHub <ExternalLink size={15}/></a><div className="modal-security"><LockKeyhole size={15}/> البيانات مقروءة فقط؛ لم يتم تعديل المستودع.</div></section></div>}
  </main>;
}
