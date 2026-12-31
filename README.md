# AI Developer Studio

واجهة عربية RTL أولية لاستوديو تطوير بمساعدة الذكاء الاصطناعي. وضع الموافقة قبل أي تعديل هو المبدأ الافتراضي.

## المتطلبات
- Node.js 22+
- npm
- حساب Cloudflare لنشر Workers

## التشغيل المحلي
```bash
npm install
cp .env.example .env.local
npm run dev
```
افتح `http://localhost:3000`.

## الفحوصات
```bash
npm run typecheck
npm run lint
npm run build
```

## Cloudflare Workers
المشروع يستخدم OpenNext adapter لتشغيل Next.js على Cloudflare Workers. بعد تثبيت الاعتماديات:

```bash
npx wrangler login
npm run preview
npm run deploy
```

لا تضع مفاتيح API في Git أو ملفات عامة. استخدم Cloudflare secrets أو متغيرات بيئة محلية غير متعقبة.

## الحالة والحدود
هذه المرحلة تجهز واجهة لوحة التحكم وفحص الصحة والبنية الأولية للنشر. وحدات تحليل المستودعات، تشغيل الاختبارات داخل sandbox، مزود الذكاء الاصطناعي، المصادقة، وسير الموافقات الفعلي تحتاج تنفيذًا وربطًا في مراحل لاحقة. لا يتم تعديل مستودع GitHub أو بيانات قواعد البيانات تلقائيًا.
