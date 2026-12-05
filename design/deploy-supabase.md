# تشغيل BLACK VAULT على Supabase + GitHub Pages

لينك ثابت، من غير سيرفر شغال على جهازك.

## مرة واحدة (في https://supabase.com/dashboard)
1. اعمل مشروع جديد منفصل عن زريبة.
2. افتح **SQL Editor**، الصق محتوى `deploy/blackvault-database.sql` ودوس **Run**.
3. افتح **Edge Functions** واعمل function جديدة (الملف اسمه `index.ts`)، الصق محتوى `deploy/blackvault-function.ts` ودوس **Deploy**.
4. في إعدادات الـ function اقفل **Verify JWT** (اللعبة مفيهاش حسابات؛ الـ function بتتحقق بنفسها من كود المضيف وكود الفريق).
5. من **Project Settings → API** خد **Project URL** و **anon / publishable key**. الاتنين دول public. ما تبعتش `service_role` لحد.

## بعدها
حط القيمتين في `apps/web/src/lib/online-config.ts` ومعاهم آخر كلمة في **Endpoint URL** (`SUPABASE_FUNCTION`، عندنا `rapid-function`)، وشغّل `npm run build:pages`، وارفع على GitHub.

## بعد أي تعديل في الألغاز أو السيرفر
`node scripts/bundle-function.mjs` ثم الصق `deploy/blackvault-function.ts` تاني في الـ function.
تعديلات الشكل بس: `npm run build:pages` وارفع.

## ملاحظات
- الأجهزة بتسأل عن الجديد كل ثانية ونص.
- الرومات اللي محدش غيّر فيها يوم كامل بتتمسح لما حد يفتح روم جديد.
- الـ repo عام: كود الألغاز مقروء، لكن إجابات كل روم بتتولد عشوائي وبتفضل في الداتابيز.
