# JETOUR Mongolia — production website

Албан ёсны автомашины сайт. Sain Motors ХХК. Монгол хэлээр, монгол
хэрэглэгчдэд. Production — туршилтын талбар биш.

## Stack (баталгаажсан)

- **Next.js 16** (App Router, Turbopack) · **React 19** · **TypeScript**
- **Tailwind v4** (`@theme inline` + `globals.css` дахь BEM-төст класс)
- **Prisma** + SQLite (`db/custom.db`) — production-д Postgres (`*:pg` script)
- Хөдөлгөөн: CSS + WAAPI + `use-scroll-progress` · **sharp** орсон
- **framer-motion / GSAP / Lenis / Locomotive ОРООГҮЙ** — нэмэхгүй (доороос үзнэ үү)

### Командууд

`bun` энэ машинд **байхгүй**. Дараахыг ашиглана:

```bash
npx tsc --noEmit          # typecheck
npx eslint <файлууд>      # lint
npx next build            # production build
node scripts/<script>.mjs # нэг удаагийн script
```

Dev server-ыг **Bash-аар биш**, Browser pane-ийн `preview_start`-аар
(`.claude/launch.json` → `jetour-qa`, port 3140) ажиллуулна.

---

## Skill pipeline — ямар ажилд ямар дараалал

Skill олон байх нь сайн гэсэн үг биш. **Дараалал** нь чухал.

```
Design → Монгол copy → Motion → Frontend → Performance
       → Security → SEO → Analytics → Final review
```

### 1. Design (эхэлж)
`frontend-design` · `ui-ux-pro-max` · `ui-styling` · `design-system`

Шинэ UI хэсэг эсвэл дахин зохиомж хийхээсээ **өмнө** дуудна. Одоо байгаа
token/класс системийг уншаад дараа нь л шинэ юм бичнэ.

### 2. Монгол copy
`mongolian-spellcheck` — **хэрэглэгч харах БҮХ монгол текстэд заавал**:
гарчиг, товч, CTA, форм, validation, error, alt, meta title/description.
Дараа нь шаардлагатай бол `copywriting` (шинээр зохиох) /
`copy-editing` (байгааг сайжруулах) / `humanizer` (AI маягийг арилгах).

### 3. Motion
`premium-motion` — анимаци, transition, карусель, scroll эффект, hover.
Бичихээсээ **өмнө** `references/landmines.md`-ыг уншина (энэ кодын баазад
бодитоор гарсан урхинууд).

### 4. Frontend implementation
Server Component-ыг анхдагчаар. `"use client"`-ыг зөвхөн интерактив хэсэгт.
Бүтэн хуудсыг client болгохгүй.

### 5. Performance
Тусдаа skill байхгүй тул `systematic-debugging` + `simplify` +
`verification-before-completion`-ыг performance requirement-тэй хамт
хэрэглэнэ. Шалгах: LCP, CLS, INP · `next/image` (AVIF/WebP, `sizes`)
· lazy/eager хуваалт · шаардлагагүй JS · animation нь 60fps.

### 6. Security
`security-review` — deploy-оос өмнө. Мөн admin route, API route, форм,
`.env` алдагдал.

### 7. SEO
`seo-audit` (техникийн + on-page) · `schema` (загварын хуудсуудад
**заавал** — Vehicle/Product/AutoDealer) · `site-architecture` (routing,
дотоод холбоос) · `ai-seo` (AI хайлтад citation).

### 8. Analytics
`analytics` — Meta Pixel аль хэдийн суусан (`src/components/jetour/meta-pixel.tsx`,
site-даяар, PageView + route change). Шинэ event нэмэхэд **хувийн
мэдээлэл дамжуулахгүй** (нэр/утас/и-мэйл/формын утга). `cro` — хөрвөлт
сайжруулах.

### 9. Final review (deploy-ын өмнө)
`code-review` → `simplify` → `security-review` → `verification-before-completion`

Том feature бол `writing-plans` → `executing-plans`. Bug бол
`systematic-debugging` (таамаглахгүй, оношил).

---

## Хатуу дүрмүүд

**Үзүүлэлт зохиохгүй.** Инч, кВт, л/100км, баталгааны хугацаа, хэмжээс —
зөвхөн DB/брошюрт байгаа бол бич. Байхгүй бол бичихгүй, өөр орны сайтаас
хуулахгүй. Албан ёсны сайт тул худал үзүүлэлт нь бодит хариуцлага.

**Өгөгдлийн эх сурвалж нь DB.** `db/custom.db` → `detailsJson`. Хуудсууд
`src/lib/cms.ts`-ээр уншина. `src/lib/jetour-data.ts` нь seed-ийн эх.
Аль нэгийг сольвол **хоёуланг** нь тааруул.

**Загварын хуудас = нэг шаблон.** `src/app/models/[id]` + `detailsJson`.
Загвар тус бүрт тусдаа хуудас хийхгүй.

**Дизайны хүрээ.** Цагаан суурь · нэг accent `#E20A17` · Inter · italic-гүй
· карт/сүүдэр/градиент багатай · машин нь гол баатар.

**Dependency нэмэхгүй.** Ялангуяа animation/carousel library. CSS + WAAPI
хоёр хүрэлцэхгүй болохыг **баталсны** дараа, зөвшөөрөл авч нэм.

**UTF-8.** Монгол коммент/текстийг PowerShell-ийн `-replace`-аар бичихгүй
(кирилл эвдэрдэг) — Write/Edit tool хэрэглэ.

---

## Neon (production Postgres) — урхинууд

Агуулга нь `db/content.json`-оор дамжина. `db/*.db` нь **хэзээ ч** git-д орохгүй
(Lead-ийн нэр/утас, admin-ы bcrypt hash байдаг).

**`build:pg` нь өгөгдөл импортлодоггүй** — зөвхөн `prisma generate` + `next build`.
Тиймээс Neon-ыг **гараар нэг удаа** дүүргэнэ:

```powershell
$env:DATABASE_URL="<neon-pooled-url>"; npm run db:generate:pg; npm run db:verify
npm run db:import          # дутуу гарвал
Remove-Item Env:\DATABASE_URL; npm run db:generate   # ЗААВАЛ буцааж эдгээ
```

`.env`-ийг гараар засахгүй — inline `$env:` нь `.env`-ийг дардаг (туршиж
баталсан), салгамагц `.env` дахин хүчинтэй болно. Ингэснээр буцааж эдгээхээ
мартах урх үүсэхгүй.

**Урх 1 — EPERM нь ХУУРАМЧ бүтэлгүйтэл.** Dev server ажиллаж байвал
`prisma generate` нь `query_engine-windows.dll.node`-ыг сольж чадахгүй:

```
EPERM: operation not permitted, rename '…query_engine-windows.dll.node.tmp…'
```

Гэвч **provider нь СОЛИГДСОН байдаг** — зөвхөн DLL солигдоогүй (тэр нь бүх
provider-ыг дэмждэг тул ажилласаар байна). Өөрөөр хэлбэл «алдаа гарлаа, юу ч
болоогүй» гэж бодох нь буруу. Тодорхой болгохын тулд **dev server-ыг зогсоож**
generate хий.

**Урх 2 — `node_modules/.prisma/client/schema.prisma`-д итгэхгүй.** Тэр файл
хуучирсан байж болно. Бодит режимийг **зан үйлээр** шалга:

```powershell
$env:DATABASE_URL="postgresql://u:p@example.invalid/db"; npm run db:verify
```

provider-ын алдаа → client нь SQLite режимд. Сүлжээний алдаа → Postgres режимд.

**Урх 3 — дараалал.** Загвар/мэдээ/саналын хуудас `generateStaticParams` +
`revalidate = 600`-аар статикаар бэлтгэгддэг. Хоосон Neon дээр build хийвэл
хуудсууд **хоосон хөшинө**. Тиймээс: Neon дүүргэ → **дараа нь** Redeploy.

**`db:import`-ыг build-д НЭМЭХГҮЙ.** Admin панель Neon руу шууд бичдэг тул
deploy тутам импорт хийвэл admin-ы засварыг `content.json`-оор дарж арчна.

**Урх 4 — push хийхэд агуулга Neon-д ОЧИХГҮЙ.** `db/content.json` өөрчилсөн бол
Neon-ыг `npm run db:verify`-ээр шалга. Импорт нь админаар зассан утгыг дардаг тул
зөрсөн талбар бүр админы засвар биш гэдгийг эхлээд нягтал. Огт импортлохгүй бол
localhost шинэ, live хуучин хэвээр үлдэнэ.

## Зураг устгах

Зарим замыг код угсардаг (`model-spin.ts`, `model-interior.ts`, `model-media.ts`,
`brand-navigation.ts`, `model-wordmark.ts`). Файлын нэрээр хайгаад олдоогүй нь
ашиглагдаагүй гэсэн үг биш. Устгасны дараа `npx vitest run tests/unit/assets.test.ts
--configLoader runner` ажиллуул — дутуу зургийг нэрээр нь хэлнэ.

## Шалгах соёл

Browser pane нуугдсан үед: `rAF` ажиллахгүй, `setTimeout` throttle болно,
`vw`/`svh` layout **хуучин** утгаараа үлдэнэ, screenshot гарахгүй.
Тиймээс **«харлаа» гэж хэлэхгүй** — геометр/DOM/анимацийг хэмжиж бат
ла, эсвэл кадруудыг script-ээр зурж харуул.

Ажил дуусахад: `npx tsc --noEmit` · `npx eslint` · `npx next build` —
гурвыг ажиллуулаад л «дууслаа» гэнэ.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
