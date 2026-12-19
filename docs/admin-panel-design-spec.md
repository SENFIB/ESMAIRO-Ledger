# پنل ادمین ESMAIRO — مشخصات کامل ظاهری (Sapphire) + پرامپت آماده

> منبع این سند: استخراج **مستقیم از کد واقعی** `public/admin4.css` و `public/admin4.html`
> (پنل زنده: `https://esmairo-ledger.pocof5-2302.workers.dev/admin` — پنل کاربری: `https://senfib.github.io/ESMAIRO-Ledger/`).
> بخش «پرامپت آماده» را بدون تغییر به هوش مصنوعی دیگر بدهید — **خودش هیچ تصویری نمی‌بیند** و باید دقیقاً همین ظاهر را بسازد.

---

# بخش الف — مشخصات جزءبهجز (برای بررسی شما)

## ۱. هویت بصری
- **تم تیره‌محور** با حس شیشه‌ای (glassmorphism): سطوح تیرهٔ آبی‌فولادی، بوردر نازک نیمه‌شفاف، بلور پس‌زمینه.
- **اکنت اصلی آبی Sapphire** (`#2563eb`)؛ هیچ رنگ برند دیگری مجاز نیست.
- **RTL-first** با پشتیبانی کامل en/fa/ar و حالت روشن/تیره.
- گوشه‌ها: کارت `16px`، ورودی/دکمه `11px`، آیتم کوچک `8px`، چیپ/پیل `99px`.

## ۲. توکن‌ها (فایل CSS — عیناً)

### حالت تیره (`:root`)
```css
:root{
  --bg:#070d19; --surface:#0e1628; --surface-2:#0a1222; --surface-3:#142038;
  --surface-glass:rgba(14,22,40,.78);
  --border:rgba(148,163,184,.16); --border-strong:rgba(96,165,250,.36);
  --highlight:rgba(255,255,255,.06);
  --text:#eff4ff; --text-soft:#c9d6ef; --muted:#8ea0c0;
  --accent:#2563eb; --accent-hover:#3b82f6; --accent-2:#38bdf8;
  --accent-soft:rgba(37,99,235,.16); --accent-text:#ffffff;
  --teal:#0ea5e9;
  --ok:#34d399; --ok-bg:rgba(52,211,153,.13); --ok-bd:rgba(52,211,153,.34);
  --warn:#fbbf24; --warn-bg:rgba(251,191,36,.13); --warn-bd:rgba(251,191,36,.34);
  --danger:#f87171; --danger-bg:rgba(248,113,113,.13); --danger-bd:rgba(248,113,113,.36);
  --info:#60a5fa; --info-bg:rgba(96,165,250,.14); --info-bd:rgba(96,165,250,.34);
  --violet:#7dd3fc; --violet-bg:rgba(56,189,248,.13); --violet-bd:rgba(56,189,248,.34);
  --radius:16px; --radius-sm:11px; --radius-xs:8px;
  --shadow:0 18px 46px rgba(2,6,23,.48), inset 0 1px 0 var(--highlight);
  --shadow-sm:0 4px 18px rgba(2,6,23,.24), inset 0 1px 0 var(--highlight);
  --sidebar-w:254px; --header-h:66px;
  --font:Estedad,system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;
  --fs:14px;
  --mono:ui-monospace,"Cascadia Mono",SFMono-Regular,Menlo,Consolas,monospace;
}
```

### حالت روشن (`[data-theme=light]`)
```css
[data-theme=light]{
  --bg:#f1f5fb; --surface:#ffffff; --surface-2:#f7faff; --surface-3:#eaf0fa;
  --surface-glass:rgba(255,255,255,.86);
  --border:#d6e0ef; --border-strong:#b4c7e4;
  --highlight:rgba(255,255,255,.9);
  --text:#0f172a; --text-soft:#27344d; --muted:#556581;
  --accent:#1d4ed8; --accent-hover:#2563eb; --accent-2:#0284c7;
  --accent-soft:rgba(29,78,216,.09); --accent-text:#ffffff;
  --ok:#047857; --ok-bg:rgba(5,150,105,.1); --ok-bd:rgba(5,150,105,.28);
  --warn:#b45309; --warn-bg:rgba(217,119,6,.1); --warn-bd:rgba(217,119,6,.28);
  --danger:#b91c1c; --danger-bg:rgba(220,38,38,.09); --danger-bd:rgba(220,38,38,.28);
  --info:#1d4ed8; --info-bg:rgba(37,99,235,.09); --info-bd:rgba(37,99,235,.26);
  --violet:#0369a1; --violet-bg:rgba(2,132,199,.09); --violet-bd:rgba(2,132,199,.26);
  --shadow:0 18px 40px rgba(15,23,42,.11), inset 0 1px 0 var(--highlight);
  --shadow-sm:0 3px 14px rgba(15,23,42,.055), inset 0 1px 0 var(--highlight);
}
```
> متغیرهای `--radius/--radius-sm/--radius-xs/--sidebar-w/--header-h/--font/--fs/--mono/--accent-text` در روشن همان مقادیر تیره را دارند.

## ۳. تایپوگرافی
- فونت **Estedad** خودمیزبانی‌شده (woff2) با وزن‌های **400 / 500 / 600 / 700** و `font-display:swap`؛
  fallback: `system-ui, -apple-system, "Segoe UI", Tahoma, sans-serif`.
  (اگر Estedad در دسترس نبود: **Vazirmatn** از Google Fonts با همان وزن‌ها نزدیک‌ترین جایگزین است.)
- پایه: `font-size:14px; line-height:1.65; -webkit-font-smoothing:antialiased`.
- عناوین: `letter-spacing:-.015em` (در RTL صفر می‌شود: `[dir=rtl] h1,h2,h3,.sub,.un{letter-spacing:0}`).
- اعداد جدولی: `font-variant-numeric:tabular-nums` روی KPI/کد/ستون‌های عددی.
- کدها/کلیدها: `font-family:var(--mono); direction:ltr; unicode-bidi:isolate; letter-spacing:.4px; color:var(--accent-2)`.

## ۴. پس‌زمینهٔ صفحه (body)
```css
body{
  font-family:var(--font); font-size:var(--fs); line-height:1.65; color:var(--text);
  -webkit-font-smoothing:antialiased;
  background:
    radial-gradient(980px 540px at 8% -8%, rgba(37,99,235,.24), transparent 62%),
    radial-gradient(780px 500px at 94% 6%, rgba(56,189,248,.14), transparent 60%),
    radial-gradient(840px 480px at 50% 108%, rgba(29,78,216,.12), transparent 60%),
    var(--bg);
  background-attachment:fixed;
}
/* حالت روشن: فقط دو هاله با شفافیت کمتر */
/* radial-gradient(980px 540px at 8% -8%, rgba(37,99,235,.12), transparent 62%),
   radial-gradient(780px 500px at 94% 8%, rgba(14,165,233,.1), transparent 60%) */
```

## ۵. چیدمان
- **Shell:** `display:grid; grid-template-columns:var(--sidebar-w) minmax(0,1fr); min-height:100vh`.
- **سایدبار (254px):** position sticky/full-height، `background:var(--surface-glass)` + `backdrop-filter:blur(16px) saturate(1.2)`، `border-inline-end:1px solid var(--border)`، padding `16px 14px`، gap 14؛
  بالا: برند (لوگو 38px با `drop-shadow(0 4px 12px rgba(29,78,216,.3))` + نام 15.5/700 + زیرعنوان 12 muted)؛ وسط: آیتم‌های نویگیشن؛ پایین: `sidebar-foot` با `margin-top:auto` و بوردر بالا.
- **هدر/تاج‌بار (`--header-h:66px`):** sticky، همان بلور شیشه‌ای، `border-bottom`، شامل منوی همبرگری (موبایل)، عنوان `h1` (18/700)، مهر زمان 12 muted، و سمت پایانی دکمه‌های `ib` (رفرش/تم/زبان/خروج).
- **محتوا (`workspace`):** `max-width:1340px; margin:0 auto; padding:20px 22px 28px; gap:18px`.
- **فوتر (`app-foot`):** بوردر بالا، 12.5px muted، دو سمت چیدمان.
- **ورودی (`login-shell`):** تمام‌صفحه؛ نوار بالا راست‌چین (`login-top`) شامل seg زبان + دکمهٔ تم؛ وسط‌چین (`login-center`) کارت ورود.

## ۶. کامپوننت‌ها (دستورال دقیق)

### دکمه‌ها
```css
button{cursor:pointer;display:inline-flex;align-items:center;justify-content:center;text-align:center;font:inherit;color:inherit}
.btn{
  min-height:40px;border:0;border-radius:var(--radius-sm);font-weight:600;font-size:13.5px;
  padding:11px 18px;gap:7px;color:var(--accent-text);
  background:linear-gradient(135deg,#3b82f6 0%,#2563eb 55%,#1d4ed8 100%);
  box-shadow:0 6px 18px rgba(37,99,235,.34), inset 0 1px 0 rgba(255,255,255,.22);
}
.btn:hover{transform:translateY(-1px);box-shadow:0 10px 24px rgba(37,99,235,.4), inset 0 1px 0 rgba(255,255,255,.25)}
.btn:active{transform:translateY(0)}
.btn-ghost{background:var(--surface-2);border:1px solid var(--border);color:var(--text-soft);box-shadow:none}
.btn-ghost:hover{background:var(--surface-3);border-color:var(--border-strong);color:var(--text);transform:translateY(-1px);box-shadow:var(--shadow-sm)}
.btn-sm{min-height:30px;padding:5px 11px;font-size:12.5px;border-radius:9px}
.btn-block{width:100%}
.btn.wide{width:100%}
button.danger{color:var(--danger);background:var(--danger-bg);border-color:var(--danger-bd)}
button.danger:hover{background:var(--danger-bg);border-color:var(--danger)}
```
- **دکمهٔ آیکونی `.ib`:** `38×38`، `border-radius:11px`، زمینه `--surface-2`، بوردر `--border`؛ hover: `--surface-3` + `--border-strong`. نسخهٔ کوچک (داخل فرم/چیپ): `26×26` radius 8 بدون بوردر، رنگ muted.

### کارت شیشه‌ای `.glass`
```css
.glass{background:var(--surface);border:1px solid var(--border);border-radius:var(--radius);
  padding:18px;box-shadow:var(--shadow-sm);position:relative}
.glass+.glass{margin-top:12px}
```

### کارت آمار KPI `.stats/.stat`
```css
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:12px}
.stat{cursor:pointer;text-align:start;padding:14px;border-radius:var(--radius);
  background:linear-gradient(180deg,var(--surface),var(--surface-2));
  border:1px solid var(--border);display:flex;flex-direction:column;gap:6px;
  transition:border-color .15s,transform .15s,box-shadow .15s}
.stat:hover{border-color:var(--border-strong);transform:translateY(-2px);box-shadow:0 8px 22px rgba(37,99,235,.2)}
.stat.on{border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-soft)}
.stat b{display:block;font-size:30px;font-weight:700;line-height:1.15}
.kpi-top{display:flex;align-items:center;justify-content:space-between;gap:8px}
.kpi-lbl{font-size:12.5px;color:var(--muted);font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.kpi-note{font-size:12px;color:var(--muted)}
.kpi-icon{width:32px;height:32px;border-radius:9px;display:grid;place-items:center;
  background:var(--accent-soft);color:var(--info);border:1px solid var(--info-bd)}
.kpi-icon.ok/.warn/.danger/.violet = پس‌زمینه/متن/بوردر همان رنگ مربوطه از توکن‌ها
```

### جدول `.tbl` + `.table-wrap`
```css
.table-wrap{overflow-x:auto;margin-top:10px;border:1px solid var(--border);border-radius:var(--radius-sm)}
.tbl{width:100%;border-collapse:collapse;font-size:13px;min-width:560px}
.tbl th{background:var(--surface-2);color:var(--muted);font-weight:700;text-align:start;
  padding:9px 11px;border-bottom:1px solid var(--border);white-space:nowrap;position:sticky;top:0}
.tbl td{padding:9px 11px;border-bottom:1px solid var(--border);vertical-align:top}
.tbl tr:last-child td{border-bottom:0}
.tbl tr:hover td{background:var(--highlight)}
.tbl .mono{font-family:var(--mono);direction:ltr;unicode-bidi:isolate;font-size:12.5px}
```

### چیپ/بَج `.badge` و نقاط وضعیت
```css
.badge{display:inline-flex;align-items:center;gap:5px;font-size:11.5px;font-weight:700;
  padding:3px 10px;border-radius:99px;white-space:nowrap;border:1px solid transparent}
.badge.ok{background:var(--ok-bg);color:var(--ok);border-color:var(--ok-bd)}
.badge.warn{...} .badge.info{...} .badge.danger{...} .badge.violet{...}  /* الگوی یکسان */
.dot{width:9px;height:9px;border-radius:50%;background:var(--muted);box-shadow:0 0 0 3px rgba(142,160,192,.18)}
.dot.ok{background:var(--ok);box-shadow:0 0 0 3px var(--ok-bg),0 0 10px rgba(52,211,153,.55);animation:pulse 2.2s ease-in-out infinite}
.dot.warn{...} .dot.bad{...}  /* همان الگو با warn/danger */
@keyframes pulse{0%,100%{opacity:1}50%{opacity:.55}}
```
- نوارهای درصدی (گرادیانی): `.ok{background:linear-gradient(90deg,#34d399,#0ea5a4)}` · `.warn{linear-gradient(90deg,#fbbf24,#f59e0b)}` · `.violet{linear-gradient(90deg,#38bdf8,#6366f1)}` · `.danger{linear-gradient(90deg,#f87171,#ef4444)}`.

### نوار توزیع `.dist-row/.dist-bar/.dist-fill`
```css
.dist{display:flex;flex-direction:column;gap:9px}
.dist-row{display:grid;grid-template-columns:minmax(74px,auto) 1fr 44px;gap:10px;align-items:center;font-size:13px}
.dist-bar{height:10px;border-radius:99px;background:var(--surface-3);overflow:hidden;border:1px solid var(--border)}
.dist-fill{height:100%;border-radius:99px;background:linear-gradient(90deg,var(--accent-hover),var(--accent));
  min-width:2px;transition:width .3s}
.dist-row b{text-align:end;font-variant-numeric:tabular-nums}
```

### فرم‌ها
```css
.field{display:flex;flex-direction:column;gap:5px;margin-bottom:10px}
.field label{font-size:13px;color:var(--muted);font-weight:600}
input:not([type=color]):not([type=checkbox]),select,textarea{
  width:100%;min-height:40px;background:var(--surface-2);border:1px solid var(--border);
  border-radius:var(--radius-sm);padding:10px 13px;outline:none;color:var(--text);
  transition:border-color .15s,box-shadow .15s}
input:focus,select:focus,textarea:focus{border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-soft)}
::placeholder{color:var(--muted);opacity:.75}
textarea{min-height:110px;font-family:var(--mono);direction:ltr}
.hint{color:var(--muted);font-size:11.5px;line-height:1.6}
.err{color:var(--danger);font-size:13px;min-height:18px;margin-top:6px}
.input-group{position:relative}  /* چشم رمز: absolute راست، 34×30، radius 8 */
.input-icon-wrap .ic{position:absolute;inset-inline-start:12px;top:50%;transform:translateY(-50%);color:var(--muted);pointer-events:none}
.input-icon-wrap input{padding-inline-start:38px}
input[type=color]{width:38px;height:34px;padding:2px;border:1px solid var(--border);border-radius:10px;background:none;cursor:pointer}
```

### سگمنت‌پیل، تب‌ها، سوییچ
```css
.seg{display:flex;gap:2px;padding:3px;border-radius:99px;background:var(--surface-2);border:1px solid var(--border)}
.seg button{flex:1;border:0;background:none;padding:7px 12px;color:var(--muted);font-weight:700;
  font-size:13px;white-space:nowrap;border-radius:99px;min-height:32px}
.seg button.on{background:linear-gradient(135deg,#3b82f6,#1d4ed8);color:#fff;box-shadow:0 4px 12px rgba(37,99,235,.3)}
/* تب/آیتم نویگیشن سایدبار */
.tabs button{display:flex;align-items:center;gap:10px;min-height:42px;width:100%;
  border:1px solid transparent;background:none;border-radius:var(--radius-sm);
  padding:8px 12px;color:var(--text-soft);font-weight:600;font-size:13.5px;text-align:start;
  transition:border-color .15s,background .15s,transform .15s}
.tabs button:hover{background:var(--highlight);border-color:var(--border)}
.tabs button.on{background:linear-gradient(135deg,rgba(59,130,246,.96),#1d4ed8);color:#fff;
  border-color:rgba(147,197,253,.28);
  box-shadow:0 6px 18px rgba(37,99,235,.34), inset 0 1px 0 rgba(255,255,255,.22)}
/* سوییچ toggle */
.sw{appearance:none;width:40px;height:22px;border-radius:99px;background:var(--surface-3);
  border:1px solid var(--border);position:relative;cursor:pointer;transition:background .15s ease;flex:none;margin:0;vertical-align:middle}
.sw::before{content:'';position:absolute;top:2px;inset-inline-start:2px;width:16px;height:16px;
  border-radius:50%;background:var(--muted);transition:inset-inline-start .15s ease,background .15s ease}
.sw:checked{background:var(--accent);border-color:var(--accent)}
.sw:checked::before{inset-inline-start:20px;background:#fff}
/* swatch رنگی: .sw i 30px دایره‌ای؛ on = بوردر متن + حلقه surface-3 */
/* زبان‌ها: .lang-sw دکمه‌های 28px پیل‌شکل؛ on = گرادیان آبی */
```

### مودال / اورلی
```css
.overlay{position:fixed;inset:0;z-index:60;background:rgba(2,6,23,.6);
  backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:16px}
.modal{width:min(460px,94vw);max-height:88vh;overflow:auto;background:var(--surface);
  border:1px solid var(--border-strong);border-radius:18px;padding:20px;box-shadow:var(--shadow)}
.modal.wide{width:min(700px,96vw)}
```

### Toast
```css
#toast{position:fixed;bottom:20px;inset-inline-end:20px;display:flex;gap:8px;
  justify-content:flex-end;pointer-events:none;z-index:99}
#toast span{background:var(--surface-glass);backdrop-filter:blur(14px);color:var(--text);
  border:1px solid var(--border);border-top:3px solid var(--accent);
  padding:10px 14px;border-radius:12px;box-shadow:var(--shadow);font-size:13.5px;font-weight:600;
  opacity:0;transform:translateY(8px);transition:opacity .2s,transform .2s;pointer-events:auto}
#toast span.on{opacity:1;transform:translateY(0);animation:toast-in .24s ease-out}
@keyframes toast-in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
```

### کارت ورود `.login-card`
```css
.login-card{width:100%;max-width:440px;border-radius:22px;padding:32px 30px;text-align:center;
  background:var(--surface-glass);backdrop-filter:blur(22px) saturate(1.4);
  border:1px solid var(--border-strong);
  box-shadow:0 26px 60px rgba(2,6,23,.5), inset 0 1px 0 var(--highlight);
  display:flex;flex-direction:column;gap:12px}
.login-card .logo{width:50px;height:50px;margin:4px auto 0;filter:drop-shadow(0 4px 12px rgba(29,78,216,.3))}
.login-card h1{font-size:21px;font-weight:700}
.login-status{display:inline-flex;align-items:center;gap:8px;align-self:center;font-size:12.5px;
  font-weight:600;color:var(--text-soft);background:var(--surface-2);border:1px solid var(--border);
  border-radius:99px;padding:6px 12px}
```

### باکس خالی/خطا `.state-box`
```css
.state-box{display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;
  padding:34px 16px;color:var(--muted)}
.state-box .st-ic{width:48px;height:48px;border-radius:14px;display:grid;place-items:center;
  background:var(--surface-3);border:1px solid var(--border);color:var(--muted)}
.state-box b{color:var(--text-soft);font-size:15px}
.state-box p{font-size:13px;max-width:340px}
```

### منوی کشویی `<details>` `.exp-dd/.exp-pop`
```css
.exp-dd{position:relative;display:inline-block}
.exp-pop{position:absolute;inset-inline-end:0;top:calc(100% + 6px);z-index:40;
  min-width:210px;padding:10px;display:flex;flex-direction:column;gap:8px;
  background:var(--surface);border:1px solid var(--border-strong);border-radius:var(--radius-sm);
  box-shadow:var(--shadow)}
```

### سلول کد `.cd` / دکمهٔ سطری `.acts`
```css
.cd code{direction:ltr;unicode-bidi:isolate;font-weight:700;letter-spacing:.4px;
  color:var(--accent-2);font-family:var(--mono);font-size:13px}
.cd button,.acts button{min-height:30px;padding:5px 10px;font-size:12.5px;border-radius:9px}
.acts{display:flex;gap:6px;flex-wrap:wrap}
.lic{display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:13px;padding:10px 12px;
  border-radius:var(--radius-sm);background:var(--surface-3);border:1px dashed var(--border)}
```

### ابزارک‌ها
```css
.hide{display:none!important}
.muted{color:var(--muted)}
.ic{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.9;
  stroke-linecap:round;stroke-linejoin:round}   /* آیکون‌ها: SVG خطی، نه fill */
.row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.grid3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
::-webkit-scrollbar{width:7px;height:7px}
::-webkit-scrollbar-track{background:transparent}
::-webkit-scrollbar-thumb{background:rgba(152,160,181,.28);border-radius:99px}
::-webkit-scrollbar-thumb:hover{background:var(--accent)}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{
  animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}}
```

## ۷. ریسپانسیو
| برک‌پوینت | رفتار |
|---|---|
| ≤1024px | سایدبار به کشویی تبدیل می‌شود: `position:fixed`، `width:min(275px,84vw)`، `transform:translateX(105%)` بسته / `0` باز (کلاس `sb-open` روی body)، پس‌زمینهٔ مه‌گرفته `.sb-back`، دکمهٔ همبرگری `.menu-btn` ظاهر می‌شود، `.sidebar-close` نمایان |
| ≤900px | `.stats` → دو ستونه؛ `grid3` → دو ستونه |
| ≤760px | `.stats`/`grid2`/`grid3` → تک‌ستونه؛ padding هدر/محتوا فشرده (`10px 14px` / `16px 14px`)؛ `h1` → 16.5px؛ `.cd` تمام‌عرض |
| ≤420px | پدینگ نهایی، `.dist-row` ستون‌ها جمع‌تر (`64px … 36px`) |

## ۸. رفتار تم و زبان
- تم با `data-theme="light"` روی `<html>`؛ کلید ذخیره: **`esmairo_hub_admin_theme`** (localStorage)؛ پیش‌فرض تیره.
- جهت فقط از زبان: `en` → ltr، `fa`/`ar` → rtl (هیچ‌جا جهت دستی ست نشود).
- در RTL: `letter-spacing` عناوین صفر؛ کدها/کلیدها/اعداد با `direction:ltr;unicode-bidi:isolate` جدا می‌شوند؛ همهٔ فاصله‌گذاری‌ها با **logical properties** (`padding-inline-*`، `margin-inline-*`، `inset-inline-*`، `border-inline-end`).
- عددخوانی: اعداد فارسی/عربی با `formatNumber` لکالایز می‌شوند ولی کدها LTR می‌مانند.

## ۹. نتیجهٔ ممیزی (این نسخه)
- **۳۶ رنگ hex** در کل CSS → همه از پالت بالا + فقط۴ توقف گرادیانی تابعی (`#0ea5a4`, `#f59e0b`, `#ef4444`, `#6366f1`)؛ هیچ رنگ خارج از پالت نیست.
- **۹۱ کلاس** استفاده‌شده در HTML/JS → همگی پوشش CSS دارند (تست `[9]` در `admin-static`).
- **۴ نقص در این بررسی پیدا و اصلاح شد:** `btn-ghost`، `btn-sm`، `btn-block`، `hint` هیچ CSS نداشتند (دکمه‌های فرعی مثل «دیدن همه»، retry و منوی خروجی به‌جای ظاهر ghost، گرادیان اصلی می‌شدند).
- تست‌ها: `admin-static` (۹ بخش ALL PASS) + `node --test` (۲۵ تست، ۰ شکست) + اسموک jsdom (ورود → همهٔ صفحات → صفر خطای صفحه).

---

# بخش ب — پرامپت آماده (کپی کنید و به هوش مصنوعی دیگر بدهید)

> این پرامپت **خودکفا** است: هیچ تصویر، فایل یا لینکی لازم ندارد و تمام مقادیر داخل خودش هست.

```text
تو یک متخصص پیاده‌سازی رابط کاربری هستی. وظیفه:

**ظاهر پنل ادمین برنامهٔ من را دقیقاً و مو‌به‌مو با مشخصات زیر بازطراحی/بازنویسی کن،
طوری که «هیچ‌چیزی جا نیفتد و هیچ‌جزئیاتی از دقت نیفتد».**

من هیچ تصویر، فایل یا لینکی از پنل اصلی ندارم و نمی‌توانم بدهم —
پس تمام واقعیت بصری همین متن است. اگر جایی تردید داشتی، مقدار همین‌جا ملاک است؛
چیزی از خودت اضافه نکن و چیزی حذف نکن. این پرامپت را با هیچ مدل ظاهری دیگری قاطی نکن.

═══════════════════════════════════════
۱) هویت بصری
═══════════════════════════════════════
- نام طراحی: «Sapphire» — پنل ادمین تیره‌محور با حس شیشه‌ای (glassmorphism).
- پس‌زمینهٔ تیرهٔ آبی‌فولادی، سطوح لایه‌ای، بوردر نازک نیمه‌شفاف، بلور پس‌زمینه (backdrop-filter).
- تنها رنگ برند: آبی Sapphire #2563eb. هیچ رنگ برند دیگری (سبز/بنفش/نارنجی…) ممنوع.
- گوشه‌ها: کارت 16px، ورودی/دکمه 11px، آیتم کوچک 8px، چیپ/پیل 99px. بدون استثنا.
- RTL-first با پشتیبانی کامل en / fa / ar و حالت تیره/روشن.

═══════════════════════════════════════
۲) توکن‌های رنگ/اندازه (عیناً در CSS پیاده کن)
═══════════════════════════════════════
:root{
  --bg:#070d19; --surface:#0e1628; --surface-2:#0a1222; --surface-3:#142038;
  --surface-glass:rgba(14,22,40,.78);
  --border:rgba(148,163,184,.16); --border-strong:rgba(96,165,250,.36);
  --highlight:rgba(255,255,255,.06);
  --text:#eff4ff; --text-soft:#c9d6ef; --muted:#8ea0c0;
  --accent:#2563eb; --accent-hover:#3b82f6; --accent-2:#38bdf8;
  --accent-soft:rgba(37,99,235,.16); --accent-text:#ffffff;
  --teal:#0ea5e9;
  --ok:#34d399; --ok-bg:rgba(52,211,153,.13); --ok-bd:rgba(52,211,153,.34);
  --warn:#fbbf24; --warn-bg:rgba(251,191,36,.13); --warn-bd:rgba(251,191,36,.34);
  --danger:#f87171; --danger-bg:rgba(248,113,113,.13); --danger-bd:rgba(248,113,113,.36);
  --info:#60a5fa; --info-bg:rgba(96,165,250,.14); --info-bd:rgba(96,165,250,.34);
  --violet:#7dd3fc; --violet-bg:rgba(56,189,248,.13); --violet-bd:rgba(56,189,248,.34);
  --radius:16px; --radius-sm:11px; --radius-xs:8px;
  --shadow:0 18px 46px rgba(2,6,23,.48), inset 0 1px 0 var(--highlight);
  --shadow-sm:0 4px 18px rgba(2,6,23,.24), inset 0 1px 0 var(--highlight);
  --sidebar-w:254px; --header-h:66px;
  --font:Estedad,system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;
  --fs:14px;
  --mono:ui-monospace,"Cascadia Mono",SFMono-Regular,Menlo,Consolas,monospace;
}
[data-theme=light]{
  --bg:#f1f5fb; --surface:#ffffff; --surface-2:#f7faff; --surface-3:#eaf0fa;
  --surface-glass:rgba(255,255,255,.86);
  --border:#d6e0ef; --border-strong:#b4c7e4;
  --highlight:rgba(255,255,255,.9);
  --text:#0f172a; --text-soft:#27344d; --muted:#556581;
  --accent:#1d4ed8; --accent-hover:#2563eb; --accent-2:#0284c7;
  --accent-soft:rgba(29,78,216,.09); --accent-text:#ffffff;
  --ok:#047857; --ok-bg:rgba(5,150,105,.1); --ok-bd:rgba(5,150,105,.28);
  --warn:#b45309; --warn-bg:rgba(217,119,6,.1); --warn-bd:rgba(217,119,6,.28);
  --danger:#b91c1c; --danger-bg:rgba(220,38,38,.09); --danger-bd:rgba(220,38,38,.28);
  --info:#1d4ed8; --info-bg:rgba(37,99,235,.09); --info-bd:rgba(37,99,235,.26);
  --violet:#0369a1; --violet-bg:rgba(2,132,199,.09); --violet-bd:rgba(2,132,199,.26);
  --shadow:0 18px 40px rgba(15,23,42,.11), inset 0 1px 0 var(--highlight);
  --shadow-sm:0 3px 14px rgba(15,23,42,.055), inset 0 1px 0 var(--highlight);
}
قانون طلایی: هر رنگی که در کل خروجی استفاده می‌کنی یا یکی از همین توکن‌هاست،
یا یکی از این چهار توقف گرادیانی تابعی: #0ea5a4 ، #f59e0b ، #ef4444 ، #6366f1
(فقط داخل گرادیان‌های ok/warn/danger/violet). هیچ رنگ دیگری مجاز نیست.

═══════════════════════════════════════
۳) تایپوگرافی
═══════════════════════════════════════
- فونت: Estedad با وزن‌های 400/500/600/700 (خودمیزبان، font-display:swap).
  اگر فایل Estedad در دسترس نبود: Vazirmatn (Google Fonts) با همان وزن‌ها.
- پایه: font-size:14px; line-height:1.65; -webkit-font-smoothing:antialiased.
- h1 (تاج‌بار): 18px/700 · h3 مودال: 16px/700 · کارت ورود h1: 21px/700.
- letter-spacing عناوین: -.015em در LTR و صفر در RTL.
- اعداد جدولی (KPI/ستون عددی/کد): font-variant-numeric:tabular-nums.
- کدها/کلیدها/متن‌های فنی: font-family:var(--mono); direction:ltr; unicode-bidi:isolate;
  letter-spacing:.4px; color:var(--accent-2); font-size:13px.

═══════════════════════════════════════
۴) پس‌زمینهٔ صفحه
═══════════════════════════════════════
body{
  font-family:var(--font);font-size:var(--fs);line-height:1.65;color:var(--text);
  -webkit-font-smoothing:antialiased;
  background:
    radial-gradient(980px 540px at 8% -8%, rgba(37,99,235,.24), transparent 62%),
    radial-gradient(780px 500px at 94% 6%, rgba(56,189,248,.14), transparent 60%),
    radial-gradient(840px 480px at 50% 108%, rgba(29,78,216,.12), transparent 60%),
    var(--bg);
  background-attachment:fixed;
}
در حالت روشن فقط دو هاله با شفافیت کمتر:
    radial-gradient(980px 540px at 8% -8%, rgba(37,99,235,.12), transparent 62%),
    radial-gradient(780px 500px at 94% 8%, rgba(14,165,233,.1), transparent 60%),
    var(--bg)

═══════════════════════════════════════
۵) چیدمان کلی (Shell)
═══════════════════════════════════════
- بدنه: display:grid; grid-template-columns:var(--sidebar-w) minmax(0,1fr); min-height:100vh.
- سایدبار چپ (در RTL سمت راست — با logical properties خودکار جابه‌جا می‌شود):
  sticky، تمام ارتفاع، background:var(--surface-glass) با backdrop-filter:blur(16px) saturate(1.2)،
  border-inline-end:1px solid var(--border)، padding:16px 14px، gap:14px.
  بالا: برند = لوگو 38px با filter:drop-shadow(0 4px 12px rgba(29,78,216,.3))
  + نام 15.5px/700 + زیرعنوان 12px muted. وسط: آیتم‌های نویگیشن (بخش بعد).
  پایین: margin-top:auto با border-top و فاصلهٔ 12px.
- تاج‌بار: position:sticky; top:0; min-height:66px؛ همان بلور شیشه‌ای؛ border-bottom؛
  padding:10px 22px؛ شامل: دکمهٔ همبرگری (موبایل)، h1 عنوان صفحه + مهر زمان 12px muted،
  و در انتها (margin-inline-start:auto) دکمه‌های آیکونی 38px.
- محتوا: width:100%; max-width:1340px; margin:0 auto; padding:20px 22px 28px; gap:18px.
- فوتر: border-top؛ padding:12px 22px؛ 12.5px muted؛ دو سمت با flex-wrap.
- صفحهٔ ورود: تمام‌صفحه؛ نوار بالا راست‌چین شامل seg زبان + دکمهٔ تم؛
  وسط‌چین با کارت ورود (بخش ۶).

═══════════════════════════════════════
۶) کامپوننت‌ها — دقیقاً با همین دستورات CSS
═══════════════════════════════════════
[دکمه‌ها]
button{cursor:pointer;display:inline-flex;align-items:center;justify-content:center;text-align:center;font:inherit;color:inherit}
.btn{min-height:40px;border:0;border-radius:var(--radius-sm);font-weight:600;font-size:13.5px;
  padding:11px 18px;gap:7px;color:var(--accent-text);
  background:linear-gradient(135deg,#3b82f6 0%,#2563eb 55%,#1d4ed8 100%);
  box-shadow:0 6px 18px rgba(37,99,235,.34), inset 0 1px 0 rgba(255,255,255,.22)}
.btn:hover{transform:translateY(-1px);box-shadow:0 10px 24px rgba(37,99,235,.4), inset 0 1px 0 rgba(255,255,255,.25)}
.btn:active{transform:translateY(0)}
.btn-ghost{background:var(--surface-2);border:1px solid var(--border);color:var(--text-soft);box-shadow:none}
.btn-ghost:hover{background:var(--surface-3);border-color:var(--border-strong);color:var(--text);
  transform:translateY(-1px);box-shadow:var(--shadow-sm)}
.btn-sm{min-height:30px;padding:5px 11px;font-size:12.5px;border-radius:9px}
.btn-block{width:100%}
button.danger{color:var(--danger);background:var(--danger-bg);border-color:var(--danger-bd)}
button.danger:hover{border-color:var(--danger)}
دکمهٔ آیکونی: 38×38، radius 11px، زمینه --surface-2، بوردر --border؛
hover: --surface-3 + --border-strong. نسخهٔ کوچک: 26×26، radius 8، بدون بوردر، رنگ muted.
(اولین دکمهٔ اصلی هر بخش: gradient آبی؛ دکمه‌های ثانیه: ghost؛ دکمهٔ حذف: danger.)

[کارت شیشه‌ای]
.glass{background:var(--surface);border:1px solid var(--border);border-radius:var(--radius);
  padding:18px;box-shadow:var(--shadow-sm);position:relative}
.glass+.glass{margin-top:12px}

[کارت آمار KPI]
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:12px}
.stat{cursor:pointer;text-align:start;padding:14px;border-radius:var(--radius);
  background:linear-gradient(180deg,var(--surface),var(--surface-2));
  border:1px solid var(--border);display:flex;flex-direction:column;gap:6px;
  transition:border-color .15s,transform .15s,box-shadow .15s}
.stat:hover{border-color:var(--border-strong);transform:translateY(-2px);box-shadow:0 8px 22px rgba(37,99,235,.2)}
.stat.on{border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-soft)}
.stat b{display:block;font-size:30px;font-weight:700;line-height:1.15}
کنار هر KPI: آیکون‌تایل 32×32 radius 9 با پس‌زمینهٔ نرم رنگ وضعیت + برچسب 12.5px/600 muted
+ یادداشت 12px muted.

[جدول]
.table-wrap{overflow-x:auto;margin-top:10px;border:1px solid var(--border);border-radius:var(--radius-sm)}
.tbl{width:100%;border-collapse:collapse;font-size:13px;min-width:560px}
.tbl th{background:var(--surface-2);color:var(--muted);font-weight:700;text-align:start;
  padding:9px 11px;border-bottom:1px solid var(--border);white-space:nowrap;position:sticky;top:0}
.tbl td{padding:9px 11px;border-bottom:1px solid var(--border);vertical-align:top}
.tbl tr:last-child td{border-bottom:0}
.tbl tr:hover td{background:var(--highlight)}
نوار بالای جدول: جست‌جودر با آیکون داخلی (padding-inline-start:38px)، سلکت فیلتر،
دکمه‌های ghost. زیر جدول: pagination با دکمه‌های ib و متن «صفحه X از Y» muted.

[چیپ‌ها و وضعیت‌ها]
.badge{display:inline-flex;align-items:center;gap:5px;font-size:11.5px;font-weight:700;
  padding:3px 10px;border-radius:99px;white-space:nowrap;border:1px solid transparent}
الگو: ok = --ok-bg/--ok/--ok-bd ؛ warn ؛ info ؛ danger ؛ violet (همان ساختار).
نقطهٔ وضعیت: 9px دایره با حلقهٔ 3px همرنگ bg؛ نسخهٔ فعال ok با انیمیشن
pulse 2.2s (0%,100% opacity:1 / 50% opacity:.55) و درخشش 10px.
نوار درصدی: پس‌زمینه --surface-3 ارتفاع 10px radius 99px؛ پرشدگی گرادیانی:
  پیش‌فرض linear-gradient(90deg,var(--accent-hover),var(--accent))
  ok: #34d399→#0ea5a4 ؛ warn: #fbbf24→#f59e0b ؛ danger: #f87171→#ef4444 ؛ violet: #38bdf8→#6366f1
  با transition:width .3s. چیدمان هر ردیف: برچسب | نوار | عدد (ستون اعداد tabular، انتهای راست).

[فرم‌ها]
.field{display:flex;flex-direction:column;gap:5px;margin-bottom:10px}
.field label{font-size:13px;color:var(--muted);font-weight:600}
input:not([type=color]):not([type=checkbox]),select,textarea{
  width:100%;min-height:40px;background:var(--surface-2);border:1px solid var(--border);
  border-radius:var(--radius-sm);padding:10px 13px;outline:none;color:var(--text);
  transition:border-color .15s,box-shadow .15s}
:focus (ورودی‌ها): border-color:var(--accent); box-shadow:0 0 0 3px var(--accent-soft)
::placeholder: color:var(--muted); opacity:.75
textarea: min-height:110px; font-family:var(--mono); direction:ltr
.hint: muted، 11.5px، line-height 1.6 (متن راهنمای زیر فیلد)
.err: --danger، 13px، min-height:18px
رمز عبور: input-group با چشم abs سمت راست 34×30 radius 8 (hover: highlight)
جستجو: آیکون abs سمت شروع با 12px فاصله و padding ورودی 38px
رنگ‌انتخاب: input[type=color] اندازه 38×34 radius 10
چک‌باکس: accent-color:#2563eb

[ناوبری سایدبار — تب‌ها]
.tabs{display:flex;flex-direction:column;gap:4px}
.tabs button{display:flex;align-items:center;gap:10px;min-height:42px;width:100%;
  border:1px solid transparent;background:none;border-radius:var(--radius-sm);
  padding:8px 12px;color:var(--text-soft);font-weight:600;font-size:13.5px;text-align:start;
  transition:border-color .15s,background .15s,transform .15s}
.tabs button:hover{background:var(--highlight);border-color:var(--border)}
.tabs button.on{background:linear-gradient(135deg,rgba(59,130,246,.96),#1d4ed8);color:#fff;
  border-color:rgba(147,197,253,.28);
  box-shadow:0 6px 18px rgba(37,99,235,.34), inset 0 1px 0 rgba(255,255,255,.22)}
آیکون هر آیتم داخل em بدون استایل، svg اندازه 20px.

[سگمنت‌پیل — مثلاً سوییچ زبان/فیلتر]
.seg{display:flex;gap:2px;padding:3px;border-radius:99px;background:var(--surface-2);border:1px solid var(--border)}
.seg button{flex:1;border:0;background:none;padding:7px 12px;color:var(--muted);font-weight:700;
  font-size:13px;white-space:nowrap;border-radius:99px;min-height:32px}
.seg button:hover{background:var(--highlight)}
.seg button.on{background:linear-gradient(135deg,#3b82f6,#1d4ed8);color:#fff;
  box-shadow:0 4px 12px rgba(37,99,235,.3)}

[سوییچ toggle]
.sw (input[type=checkbox]): 40×22، radius 99px، زمینه --surface-3، بوردر --border
::before دایرهٔ 16px رنگ --margin-muted با transition inset-inline-start .15s
:checked → زمینه --accent و دایره سفید در سمت 20px

[مودال]
.overlay{position:fixed;inset:0;z-index:60;background:rgba(2,6,23,.6);
  backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:16px}
.modal{width:min(460px,94vw);max-height:88vh;overflow:auto;background:var(--surface);
  border:1px solid var(--border-strong);border-radius:18px;padding:20px;box-shadow:var(--shadow)}
.modal.wide{width:min(700px,96vw)}
عنوان h3 با margin-bottom:6px. دکمه‌های پایین مودال: ردیف با gap و دکمهٔ اصلی سمت چپ(RTL).

[Toast]
fixed، bottom:20px، سمت inline-end، z-index:99؛
سطح: blur(14px) شیشه‌ای + بوردر + border-top:3px solid var(--accent)؛
radius 12px، padding:10px 14px، 13.5px/600؛
ورود: opacity 0→1 و translateY(8px)→0 با انیمیشن toast-in .24s.

[کارت ورود]
.login-card{width:100%;max-width:440px;border-radius:22px;padding:32px 30px;text-align:center;
  background:var(--surface-glass);backdrop-filter:blur(22px) saturate(1.4);
  border:1px solid var(--border-strong);
  box-shadow:0 26px 60px rgba(2,6,23,.5), inset 0 1px 0 var(--highlight);
  display:flex;flex-direction:column;gap:12px}
لوگو 50px وسط‌چین با همان drop-shadow آبی؛ h1 21px/700؛ زیرعنوان 13.5px muted؛
چیپ وضعیت بالای فرم: pill با --surface-2 + بوردر + نقطهٔ وضعیت + متن 12.5px/600؛
ورودی رمز با چشم؛ دکمهٔ اصلی تمام‌عرض؛ متن خطا --danger 13px.

[باکس خالی/در حال بارگذاری/خطا]
.state-box: وسط‌چین، padding:34px 16px، gap 8px
آیکون‌تایل 48×48 radius 14 با --surface-3 + بوردر؛ تیتر 15px --text-soft؛ متن 13px با حداکثر عرض 340px.
دو حالت: loading (نقطهٔ pulse + متن) و error (آیکون danger + دکمهٔ retry ghost).

[منوی کشویی]
<details> با summary بدون نشانگر؛ پاپ‌آپ: abs سمت inline-end، top:calc(100% + 6px)،
min-width:210px، padding 10px، زمینه --surface، بوردر --border-strong، radius 11px،
shadow بزرگ؛ داخل: دکمه‌های block با gap 8px.

[سلول کد و اکشن‌های سطر]
.cd code: mono + LTR isolate + 700 + letter-spacing .4px + --accent-2 + 13px
دکمه‌های سطری: min-height:30px; padding:5px 10px; font-size:12.5px; radius 9px (ghost)
.acts: flex gap 6px wrap
کارت لایسنس: داشبورد-شکل — پس‌زمینه --surface-3، بوردر 1px dashed --border، radius 11px، padding 10px 12px

═══════════════════════════════════════
۷) آیکون‌ها
═══════════════════════════════════════
- SVG خطی (stroke): fill:none; stroke:currentColor; stroke-width:1.9;
  stroke-linecap:round; stroke-linejoin:round — اندازهٔ پایه 18px (در دکمهٔ آیکونی/تب 20px).
- ممنوع: آیکون‌های fill، ایموجی، فونت آیکون، CDN.

═══════════════════════════════════════
۸) ریسپانسیو
═══════════════════════════════════════
≤1024px: سایدبار کشویی — position:fixed، width:min(275px,84vw)،
  transform:translateX(105%) بسته / translateX(0) باز (کلاس sb-open روی body)，
  transition:transform .22s ease، shadow 0 0 60px rgba(2,6,23,.6)，
  نمایش دکمهٔ همبرگری + دکمهٔ بستن داخل سایدبار + پس‌زمینهٔ مه‌گرفته (rgba(2,6,23,.6)) روی کل صفحه.
≤900px: grid KPI → دو ستون؛ grid3 → دو ستون.
≤760px: همهٔ gridها تک‌ستونه؛ padding تاج‌بار 10px 14px و محتوا 16px 14px؛ h1 → 16.5px؛ کدها تمام‌عرض.
≤420px: فشرده‌ترین پدینگ‌ها؛ ستون‌های نوار توزیع جمع‌تر.

═══════════════════════════════════════
۹) رفتار تم/زبان/RTL (در پیاده‌سازی رعایت کن)
═══════════════════════════════════════
- تم: data-theme="light" روی <html>؛ ذخیره در localStorage با کلید esmairo_hub_admin_theme؛ پیش‌فرض تیره.
- جهت فقط از زبان: en=ltr ، fa=ar=rtl. هیچ‌جا dir دستی ست نکن.
- فقط logical properties: padding-inline-*, margin-inline-*, inset-inline-*, border-inline-end, text-align:start.
- در RTL: letter-spacing عناوین صفر؛ هر متن فنی/کد/عدد انگلیسی با direction:ltr و unicode-bidi:isolate جدا شود.
- اسکرول‌بار: 7px، thumb نیمه‌شفاف rgba(152,160,181,.28) radius 99px، hover با --accent.
- focus-visible: outline:2px solid var(--accent); outline-offset:2px.
- prefers-reduced-motion: همهٔ انیمیشن/ترنزیشن → .01ms.

═══════════════════════════════════════
۱۰) چیدمان صفحات نمونه (برای اینکه هیچ‌چیز جا نیفتد)
═══════════════════════════════════════
الف) ورود: نوار بالا (زبان + تم) + کارت ورود وسط صفحه.
ب) داشبورد: ردیف چیپ وضعیت + بنر خطا (در صورت قطعی)،
   grid هشت کارت KPI (قابل کلیک با حالت on)، دو کارت کنار هم
   (نوارهای توزیع + رویدادهای اخیر)، کارت باکس خالی برای لیست‌ها.
ج) لیست داده (جدول): نوار ابزار (جست‌جو + فیلترها + خروجی dropdown + دکمهٔ اصلی ساخت)،
   چیپ‌های خلاصهٔ آماری، جدول در table-wrap، bulk-bar هنگام انتخاب، pagination پایین.
د) تنظیمات: ستون فرم‌ها در کارت‌های glass با تیتر h3 + توضیح muted،
   grid سه‌ستونهٔ قیمت/مقادیر، سوییچ‌ها، دکمهٔ ذخیرهٔ اصلی + متن ذخیره‌شدن با toast.
ه) مودال تأیید/ساخت + Toast موفقیت.

═══════════════════════════════════════
۱۱) چک‌لیست پذیرش (قبل از تحویل، تک‌تک تیک بزن)
═══════════════════════════════════════
□ هر دو حالت تیره و روشن با همین توکن‌ها کار می‌کنند و تم ذخیره می‌شود.
□ سایدبار/تاج‌بار/محتوا/فوتر با ابعاد گفته‌شده‌اند.
□ دکمه‌ها چهار حالت اصلی/ghost/sm/danger را دارند و hover/active درست است.
□ KPIها: گرادیان سطح، آیکون‌تایل، عدد 30px، hover بالا آمدن، حالت on با حلقهٔ accent.
□ جدول: هدر چسبان، hover سطر، بوردر ردیف آخر حذف، کدها mono/LTR.
□ چیپ‌ها pill با نیم‌بازی‌های رنگی + نقطهٔ وضعیت با pulse.
□ فرم‌ها: 40px ارتفاع، radius 11، فوکوس حلقهٔ accent، label 13px muted، hint و err.
□ مودال/اورلی/Toast/منوی کشویی با مقادیر گفته‌شده.
□ صفحهٔ ورود با کارت 440px/Radius22/Blur22 و چیپ وضعیت.
□ ریسپانسیو در 1024/900/760/420 دقیقاً طبق جدول.
□ RTL و LTR هر دو درست‌اند؛ کدها همیشه LTR.
□ فقط رنگ‌های توکن‌ها + چهار توقف گرادیانی مجاز استفاده شده.
□ آیکون‌ها stroke با عرض 1.9 و بدون CDN/ایموجی.
□ focus-visible و reduced-motion رعایت شده.
□ هیچ المان اضافه خارج از این مشخصات ساخته نشده و هیچ المانی از فهرست بالا جا نیفتاده.

اکنون پیاده‌سازی کن. خروجی نهایی: کد کامل HTML/CSS (و در صورت نیاز JS برای تم/زبان)،
بدون توضیحات اضافه، مطابق دقیق موارد بالا.
```
