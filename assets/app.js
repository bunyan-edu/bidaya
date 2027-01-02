import {state, save, K, SCHEMA_VERSION} from './js/storage.js?v=20261231g';
import {$, $$, base, page, slug, esc, arabic, localDay, today, toast, bookUrl, readUrl} from './js/dom.js?v=20261231g';
import {starPath, coverPattern} from './js/art.js?v=20261231g';
import {ringSVG, heatmapSVG, donutSVG, barsSVG, drawChart} from './js/charts.js?v=20261231g';
const COVERV='20270103h';
const APP_V=(()=>{try{const src=document.querySelector('script[type="module"]')?.src||'';const m=src.match(/v=([A-Za-z0-9]+)/);return m?m[1]:'?'}catch(e){return '?'}})();
let catalog=[],book=null,audioMap={};
const THEMES=[['day','نهاري'],['night','ليلي'],['sepia','سيبيا'],['warm','ورقي دافئ'],['grey','رمادي هادئ'],['olive','أخضر زيتي'],['rose','وردي ورقي']];
const THEME_NAME=Object.fromEntries(THEMES);
const themeName=k=>THEME_NAME[k]||THEME_NAME.day;
const THEME_ICON={day:'sun',night:'moon',sepia:'sepia',warm:'sun',grey:'moon',olive:'sun',rose:'heart'};
const CAT_PRIORITY=['أساسيات الدين','تزكية وسلوك','حديث','فقه','رقائق','أذكار'];
const CATS={'أساسيات الدين':{c:'#B08A3E',i:'book'},'تزكية':{c:'#7C3AED',i:'flame'},'تزكية وسلوك':{c:'#7C3AED',i:'flame'},'فقه':{c:'#14B8A6',i:'book'},
 'أذكار':{c:'#F59E0B',i:'sun'},'قصص':{c:'#F97316',i:'library'},'حديث':{c:'#0EA5E9',i:'book'},
 'تفسير':{c:'#10B981',i:'book'},'رقائق':{c:'#EC4899',i:'flame'}};
const IMG_ROOT=new URL(base+'assets/img/',location.href).href;
const COVER_IMGS=Array.from({length:13},(_,i)=>`${IMG_ROOT}cover-${String(i+1).padStart(2,'0')}.webp`);
const hashOf=b=>Math.abs(String(b.slug||b.title||'x').split('').reduce((a,ch)=>a+ch.charCodeAt(0),0));
const coverImg=b=>COVER_IMGS[hashOf(b)%COVER_IMGS.length];
const HERO_IMG=`${IMG_ROOT}hero-1600.webp`;
const SECTION_IMGS=[1,2,3,4].map(i=>`${IMG_ROOT}card-0${i}.webp`);
const catOf=b=>CATS[b.category]||{c:'#A9834B',i:'book'};
function spreadCover(b){if(b.coverImage){return `<div class="spread-cover real"><img src="${base}assets/img/covers/${esc(b.coverImage)}?v=${COVERV}" alt="غلاف ${esc(b.title)}" loading="lazy" decoding="async"></div><span class="sp-credit">${esc(b.coverCredit||'')}</span>`}const c=catOf(b).c;return `<div class="spread-cover" style="--sc:${c}"><span class="sp-cat">${esc(b.category||'كتاب')}</span><strong class="sp-title">${esc(b.title)}</strong><span class="sp-rule"></span><span class="sp-author">${esc(b.author||'المؤلف')}</span><span class="sp-meta">${arabic(b.chapterCount||0)} فصلًا · ${arabic(b.wordCount||0)} كلمة</span><span class="sp-mark">بنيان</span></div>`}
let coverSeq=0;
function cover(b){if(b.coverImage){const eager=coverSeq++<4;return `<div class="book-cover real"><img src="${base}assets/img/covers/${esc(b.coverImage)}?v=${COVERV}" alt="غلاف ${esc(b.title)}" loading="${eager?'eager':'lazy'}" fetchpriority="${eager?'high':'auto'}" decoding="async" width="700" height="933"></div>`}const c=catOf(b).c;const seed=hashOf(b);const v=seed%4;const shade=(n)=>{const k=Math.max(0,Math.min(100,n));return `color-mix(in srgb, ${c} ${k}%, #0b0d12)`};
return `<div class="book-cover cv" data-v="${v}" style="--cover:${c};--cv-top:${shade(78)};--cv-bot:${shade(34)}"><span class="cv-motif" aria-hidden="true"></span><span class="cv-spine" aria-hidden="true"></span><span class="cv-cat">${esc(b.category||'كتاب')}</span><strong class="cv-title">${esc(b.title)}</strong><span class="cv-rule" aria-hidden="true"></span><span class="cv-author">${esc(b.author||'')}</span><span class="cv-mark">بنيان</span></div>`}
const ORNAMENT=`<svg class="ornament" viewBox="0 0 120 16" aria-hidden="true"><path d="M4 8h34M82 8h34" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><path d="M60 2l4.5 6L60 14l-4.5-6z" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="45" cy="8" r="2" fill="currentColor"/><circle cx="75" cy="8" r="2" fill="currentColor"/></svg>`;function skeleton(){const app=$('#app');if(!app)return;app.setAttribute('aria-busy','true');setTimeout(()=>{if(!document.querySelector('.skel'))return;if(app.getAttribute('aria-busy')!=='true')return;app.removeAttribute('aria-busy');app.innerHTML='<div class="error-state"><strong>الصفحة اتأخرت في التحميل.</strong><p>يمكن الاتصال ضعيف. جرّب تاني.</p><button class="button-primary" data-retry>إعادة المحاولة</button></div>'},9000);app.innerHTML='<div class="skel-wrap" role="status" aria-label="جارٍ التحميل"><div class="skel skel-hero"></div><div class="skel-grid"><div class="skel skel-card"></div><div class="skel skel-card"></div></div></div>'}
function navLinks(){return `<nav class="top-nav" aria-label="أقسام الموقع"><a class="top-link ${page==='library'?'active':''}" href="${base}">الرئيسية</a><a class="top-link" href="${base}#shelf">المكتبة</a><button class="top-link" type="button" data-open-sections>الأقسام</button><a class="top-link ${page==='about'?'active':''}" href="${base}about.html">شروح وتيسير</a><a class="top-link ${page==='personal'?'active':''}" href="${base}my-library.html">مكتبتي</a></nav>`}
/* ===== Lucide (inline, 1.75) ===== */
/* ============================================================
   الزخرفة: نماذج هندسية وعربية في SVG واحد يُحقن مرة واحدة
   ============================================================ */
const ORN_DEFS=`<svg id="orn-sprite" width="0" height="0" aria-hidden="true" focusable="false" style="position:absolute;inset-inline-start:-9999px;overflow:hidden"><defs>
<pattern id="orn-star8" width="64" height="64" patternUnits="userSpaceOnUse">
 <g fill="none" stroke="currentColor" stroke-width="1">
  <path d="M41.9 8 L39.8 24.2 L56 22.1 L43 32 L56 41.9 L39.8 39.8 L41.9 56 L32 43 L22.1 56 L24.2 39.8 L8 41.9 L21 32 L8 22.1 L24.2 24.2 L22.1 8 L32 21 Z"/>
  <rect x="16.4" y="16.4" width="31.2" height="31.2"/>
  <path d="M0 0 L7 7 M64 0 L57 7 M0 64 L7 57 M64 64 L57 57" opacity=".7"/>
  <circle cx="0" cy="0" r="1.4" fill="currentColor" stroke="none"/><circle cx="64" cy="0" r="1.4" fill="currentColor" stroke="none"/><circle cx="0" cy="64" r="1.4" fill="currentColor" stroke="none"/><circle cx="64" cy="64" r="1.4" fill="currentColor" stroke="none"/>
 </g>
</pattern>
<pattern id="orn-star12" width="64" height="64" patternUnits="userSpaceOnUse">
 <g fill="none" stroke="currentColor" stroke-width="1">
  <path d="M32 5 L35.1 20.4 L45.5 8.6 L40.5 23.5 L55.4 18.5 L43.6 28.9 L59 32 L43.6 35.1 L55.4 45.5 L40.5 40.5 L45.5 55.4 L35.1 43.6 L32 59 L28.9 43.6 L18.5 55.4 L23.5 40.5 L8.6 45.5 L20.4 35.1 L5 32 L20.4 28.9 L8.6 18.5 L23.5 23.5 L18.5 8.6 L28.9 20.4 Z"/>
  <circle cx="32" cy="32" r="7"/>
 </g>
</pattern>
<pattern id="orn-girih" width="64" height="64" patternUnits="userSpaceOnUse">
 <g fill="none" stroke="currentColor" stroke-width="1">
  <path d="M40.4 11.7 L52.3 23.6 L52.3 40.4 L40.4 52.3 L23.6 52.3 L11.7 40.4 L11.7 23.6 L23.6 11.7 Z"/>
  <path d="M47.6 16.4 L47.6 47.6 L16.4 47.6 L16.4 16.4 Z" opacity=".75"/>
  <path d="M0 32 H11.7 M52.3 32 H64 M32 0 V11.7 M32 52.3 V64" opacity=".55"/>
  <path d="M32 22 L42 32 L32 42 L22 32 Z" opacity=".9"/>
 </g>
</pattern>
<pattern id="orn-scroll" width="64" height="48" patternUnits="userSpaceOnUse">
 <g fill="none" stroke="currentColor" stroke-width="1">
  <path d="M0 24 C 8 24 10 10 20 10 C 30 10 32 24 40 24 C 48 24 50 10 60 10 C 62 10 63 12 64 12"/>
  <path d="M20 10 C 24 3 34 3 38 10 C 34 16 24 16 20 10 Z"/>
  <path d="M20 38 C 24 31 34 31 38 38 C 34 44 24 44 20 38 Z" opacity=".8"/>
  <path d="M40 24 C 44 20 50 20 52 24" opacity=".6"/>
 </g>
</pattern>
<symbol id="orn-divider" viewBox="0 0 240 20">
 <g fill="none" stroke="currentColor" stroke-width="1">
  <path d="M2 10 H94"/><path d="M146 10 H238"/>
  <path d="M94 10 l7-3.2 v6.4 z" fill="currentColor" stroke="none"/>
  <path d="M146 10 l-7-3.2 v6.4 z" fill="currentColor" stroke="none"/>
  <path d="M120 2.6 l2.6 4.8 4.8 2.6 -4.8 2.6 -2.6 4.8 -2.6-4.8 -4.8-2.6 4.8-2.6z" fill="currentColor" stroke="none"/>
  <circle cx="64" cy="10" r="1.7" fill="currentColor" stroke="none"/>
  <circle cx="176" cy="10" r="1.7" fill="currentColor" stroke="none"/>
 </g>
</symbol>
<symbol id="orn-corner" viewBox="0 0 40 40">
 <g fill="none" stroke="currentColor" stroke-width="1.2">
  <path d="M1 39 V14 C1 6.5 6.5 1 14 1 H39"/>
  <path d="M6.5 39 V16 C6.5 10.5 10.5 6.5 16 6.5 H39" opacity=".55"/>
  <path d="M14.5 6 C 20 6 22 12 18 15.5 C 14 19 8.5 15.5 10.5 11"/>
  <circle cx="9" cy="9" r="2.1"/>
 </g>
</symbol>
</defs></svg>`;
function ensureOrn(){if(document.getElementById('orn-sprite'))return;const w=document.createElement('div');w.innerHTML=ORN_DEFS;document.body.insertBefore(w.firstElementChild,document.body.firstChild)}
function ornTile(n,cls){return `<svg class="orn-tile ${cls||''}" aria-hidden="true" focusable="false"><rect width="100%" height="100%" fill="url(#orn-${n})"/></svg>`}
function ornDivider(cls){return `<div class="orn-divider ${cls||''}" aria-hidden="true"><svg viewBox="0 0 240 20" preserveAspectRatio="none"><use href="#orn-divider"/></svg></div>`}
function ornCorner(cls){return `<svg class="orn-corner ${cls||''}" viewBox="0 0 40 40" aria-hidden="true" focusable="false"><use href="#orn-corner"/></svg>`}
const LUCIDE={filter:'<path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3z"/>',bell:'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  book:'<svg class="lucide lucide-book" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20" />',
  layout_grid:'<svg class="lucide lucide-layout-grid" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <rect width="7" height="7" x="3" y="3" rx="1" /> <rect width="7" height="7" x="14" y="3" rx="1" /> <rect width="7" height="7" x="14" y="14" rx="1" /> <rect width="7" height="7" x="3" y="14" rx="1" />',
  chart_no_axes_column:'<svg class="lucide lucide-chart-no-axes-column" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <line x1="18" x2="18" y1="20" y2="10" /> <line x1="12" x2="12" y1="20" y2="4" /> <line x1="6" x2="6" y1="20" y2="14" />',
  highlighter:'<svg class="lucide lucide-highlighter" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <path d="m9 11-6 6v3h9l3-3" /> <path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4" />',
  heart:'<svg class="lucide lucide-heart" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />',
  play:'<svg class="lucide lucide-play" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <polygon points="6 3 20 12 6 21 6 3" />',
  pause:'<svg class="lucide lucide-pause" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <rect x="14" y="4" width="4" height="16" rx="1" /> <rect x="6" y="4" width="4" height="16" rx="1" />',
  sun:'<svg class="lucide lucide-sun" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <circle cx="12" cy="12" r="4" /> <path d="M12 2v2" /> <path d="M12 20v2" /> <path d="m4.93 4.93 1.41 1.41" /> <path d="m17.66 17.66 1.41 1.41" /> <path d="M2 12h2" /> <path d="M20 12h2" /> <path d="m6.34 17.66-1.41 1.41" /> <path d="m19.07 4.93-1.41 1.41" />',
  moon:'<svg class="lucide lucide-moon" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />',
  contrast:'<svg class="lucide lucide-contrast" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <circle cx="12" cy="12" r="10" /> <path d="M12 18a6 6 0 0 0 0-12v12z" />',
  type:'<svg class="lucide lucide-type" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <polyline points="4 7 4 4 20 4 20 7" /> <line x1="9" x2="15" y1="20" y2="20" /> <line x1="12" x2="12" y1="4" y2="20" />',
  align_justify:'<svg class="lucide lucide-align-justify" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <path d="M3 12h18" /> <path d="M3 18h18" /> <path d="M3 6h18" />',
  columns_2:'<svg class="lucide lucide-columns-2" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <rect width="18" height="18" x="3" y="3" rx="2" /> <path d="M12 3v18" />',
  square:'<svg class="lucide lucide-square" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <rect width="18" height="18" x="3" y="3" rx="2" />',
  move_horizontal:'<svg class="lucide lucide-move-horizontal" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <path d="m18 8 4 4-4 4" /> <path d="M2 12h20" /> <path d="m6 8-4 4 4 4" />',
  arrow_left_right:'<svg class="lucide lucide-arrow-left-right" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <path d="M8 3 4 7l4 4" /> <path d="M4 7h16" /> <path d="m16 21 4-4-4-4" /> <path d="M20 17H4" />',
  rows_2:'<svg class="lucide lucide-rows-2" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <rect width="18" height="18" x="3" y="3" rx="2" /> <path d="M3 12h18" />',
  rows_3:'<svg class="lucide lucide-rows-3" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <rect width="18" height="18" x="3" y="3" rx="2" /> <path d="M21 9H3" /> <path d="M21 15H3" />',
  list:'<svg class="lucide lucide-list" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <path d="M3 12h.01" /> <path d="M3 18h.01" /> <path d="M3 6h.01" /> <path d="M8 12h13" /> <path d="M8 18h13" /> <path d="M8 6h13" />',
  menu:'<svg class="lucide lucide-menu" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <line x1="4" x2="20" y1="12" y2="12" /> <line x1="4" x2="20" y1="6" y2="6" /> <line x1="4" x2="20" y1="18" y2="18" />',
  search:'<svg class="lucide lucide-search" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <circle cx="11" cy="11" r="8" /> <path d="m21 21-4.3-4.3" />',
  x:'<svg class="lucide lucide-x" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <path d="M18 6 6 18" /> <path d="m6 6 12 12" />',
  check:'<svg class="lucide lucide-check" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <path d="M20 6 9 17l-5-5" />',
  chevron_down:'<svg class="lucide lucide-chevron-down" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <path d="m6 9 6 6 6-6" />',
  chevron_left:'<svg class="lucide lucide-chevron-left" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <path d="m15 18-6-6 6-6" />',
  chevron_right:'<svg class="lucide lucide-chevron-right" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <path d="m9 18 6-6-6-6" />',
  clock:'<svg class="lucide lucide-clock" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <circle cx="12" cy="12" r="10" /> <polyline points="12 6 12 12 16 14" />',
  flame:'<svg class="lucide lucide-flame" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />',
  gauge:'<svg class="lucide lucide-gauge" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <path d="m12 14 4-4" /> <path d="M3.34 19a10 10 0 1 1 17.32 0" />',
  plus:'<svg class="lucide lucide-plus" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <path d="M5 12h14" /> <path d="M12 5v14" />',
  minus:'<svg class="lucide lucide-minus" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <path d="M5 12h14" />',
  share_2:'<svg class="lucide lucide-share-2" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <circle cx="18" cy="5" r="3" /> <circle cx="6" cy="12" r="3" /> <circle cx="18" cy="19" r="3" /> <line x1="8.59" x2="15.42" y1="13.51" y2="17.49" /> <line x1="15.41" x2="8.59" y1="6.51" y2="10.49" />',
  pencil:'<svg class="lucide lucide-pencil" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" /> <path d="m15 5 4 4" />',
  trash_2:'<svg class="lucide lucide-trash-2" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <path d="M3 6h18" /> <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /> <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" /> <line x1="10" x2="10" y1="11" y2="17" /> <line x1="14" x2="14" y1="11" y2="17" />',
  folder:'<svg class="lucide lucide-folder" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />',
  star:'<svg class="lucide lucide-star" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z" />',
  download:'<svg class="lucide lucide-download" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /> <polyline points="7 10 12 15 17 10" /> <line x1="12" x2="12" y1="15" y2="3" />',
  headphones:'<svg class="lucide lucide-headphones" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3" />',
  volume_2:'<svg class="lucide lucide-volume-2" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z" /> <path d="M16 9a5 5 0 0 1 0 6" /> <path d="M19.364 18.364a9 9 0 0 0 0-12.728" />',
  settings:'<svg class="lucide lucide-settings" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" /> <circle cx="12" cy="12" r="3" />',
  bookmark:'<svg class="lucide lucide-bookmark" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z" />',
  rotate_ccw:'<svg class="lucide lucide-rotate-ccw" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /> <path d="M3 3v5h5" />',
  arrow_right:'<svg class="lucide lucide-arrow-right" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <path d="M5 12h14" /> <path d="m12 5 7 7-7 7" />',
  arrow_left:'<svg class="lucide lucide-arrow-left" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <path d="m12 19-7-7 7-7" /> <path d="M19 12H5" />',
  skip_back:'<svg class="lucide lucide-skip-back" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <polygon points="19 20 9 12 19 4 19 20" /> <line x1="5" x2="5" y1="19" y2="5" />',
  skip_forward:'<svg class="lucide lucide-skip-forward" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <polygon points="5 4 15 12 5 20 5 4" /> <line x1="19" x2="19" y1="5" y2="19" />',
  bed:'<svg class="lucide lucide-bed" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <path d="M2 4v16" /> <path d="M2 8h18a2 2 0 0 1 2 2v10" /> <path d="M2 17h20" /> <path d="M6 8v9" />',
  corner_down_left:'<svg class="lucide lucide-corner-down-left" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <polyline points="9 10 4 15 9 20" /> <path d="M20 4v7a4 4 0 0 1-4 4H4" />',
  library:'<svg class="lucide lucide-library" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <path d="m16 6 4 14" /> <path d="M12 6v14" /> <path d="M8 8v12" /> <path d="M4 4v16" />',
  info:'<svg class="lucide lucide-info" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <circle cx="12" cy="12" r="10" /> <path d="M12 16v-4" /> <path d="M12 8h.01" />'
};
function ensureIcons(){if(document.getElementById('icon-sprite'))return;const syms=Object.keys(LUCIDE).map(k=>`<symbol id="i-${k}" viewBox="0 0 24 24">${LUCIDE[k].replace(/^<svg[^>]*>/,'').replace(/<\/svg>\s*$/,'')}</symbol>`).join('');const w=document.createElement('div');w.innerHTML=`<svg id="icon-sprite" width="0" height="0" aria-hidden="true" focusable="false" style="position:absolute;inset-inline-start:-9999px;overflow:hidden">${syms}</svg>`;document.body.insertBefore(w.firstElementChild,document.body.firstChild)}
function ico(n){if(!LUCIDE[n])return '';return `<svg class="icon" aria-hidden="true" focusable="false"><use href="#i-${n}"/></svg>`}
function pctLabel(n){return `<bdi class="pct" dir="ltr">${arabic(Math.max(0,Math.min(100,Math.round(n))))}٪</bdi>`}
const ICONS={book:ico('book'),grid:ico('layout_grid'),chart:ico('chart_no_axes_column'),marker:ico('highlighter'),heart:ico('heart'),play:ico('play'),moon:ico('moon'),menu:ico('menu'),search:ico('search'),clock:ico('clock'),flame:ico('flame'),sun:ico('sun'),sepia:ico('contrast'),aMinus:ico('minus'),aPlus:ico('plus'),leadMinus:ico('rows_2'),leadPlus:ico('rows_3'),col1:ico('square'),col2:ico('columns_2'),narrow:ico('arrow_left_right'),wide:ico('move_horizontal'),list:ico('list')};


function savePosition(){if(page!=='reader'||!book)return;const max=document.documentElement.scrollHeight-innerHeight;const pct=Math.min(1,Math.max(0,bookScrollPct()/100));const blocks=[...document.querySelectorAll('.reader-block')];if(!blocks.length)return;const mid=innerHeight*0.55;let last=null,count=0;blocks.forEach(el=>{if(el.getBoundingClientRect().top<mid){last=el;count++}});const rec={slug,ch:(last&&last.dataset.chapter)||book.chapters[0].id,block:last?last.dataset.block:null,off:last?Math.round(last.getBoundingClientRect().top):null,scroll:Math.round(window.scrollY),pct,at:Date.now()};state.positions[slug]=rec;state.recent=[rec,...state.recent.filter(r=>r.slug!==slug)].slice(0,10);const p=Math.round(count/(bookBlockTotal()||blocks.length)*100);if(p>0&&!state.status[slug])state.status[slug]='reading';state.progress[slug]={...(state.progress[slug]||{}),progress:Math.max(p,(state.progress[slug]||{}).progress||0),chapter:rec.ch,block:rec.block,at:rec.at};state.readChapters[slug]=state.readChapters[slug]||[];if(!state.readChapters[slug].includes(rec.ch))state.readChapters[slug].push(rec.ch);save()}
function restorePosition(){if(page!=='reader'||location.hash)return;const pos=state.positions[slug];if(!pos||!pos.block){const pr=state.progress[slug];if(pr&&pr.chapter&&pr.progress>0){const chEl=document.getElementById(pr.chapter);if(chEl){const y=chEl.getBoundingClientRect().top+window.scrollY-96;window.scrollTo({top:Math.max(0,y),behavior:'auto'});return}}return}const el=document.getElementById(pos.block);if(!el)return;if(typeof pos.scroll==='number'){window.scrollTo({top:Math.max(0,pos.scroll),behavior:'auto'});return}const y=el.getBoundingClientRect().top+window.scrollY-96;window.scrollTo({top:Math.max(0,y),behavior:'auto'})}
let sess={start:0,last:0,timer:null};
function endSession(){if(!sess.start)return;const secs=Math.round((sess.last-sess.start)/1000);sess={start:0,last:0,timer:null};if(secs>=10){const k=today();state.sessions[k]=(state.sessions[k]||0)+secs;save();checkGoals()}}
function noteActivity(){const now=Date.now();if(!sess.start)sess.start=now;sess.last=now;clearTimeout(sess.timer);sess.timer=setTimeout(endSession,60000)}
function checkGoals(){const mins=todayMinutes(),g=state.goals.day||10;if(mins>=g){const key='bunyan-celebrated-'+today();if(!localStorage.getItem(key)){localStorage.setItem(key,'1');toast('تحقّق هدف اليوم: '+arabic(mins)+' دقيقة قراءة')}}}
function goalPct(value,target){return Math.min(1,target>0?value/target:0)}
function weekDaysRead(){const t=dailyTargetSecs();let n=0;for(let i=0;i<7;i++){const d=new Date();d.setDate(d.getDate()-i);if((state.sessions[localDay(d)]||0)>=t)n++}return n}
function bookScrollPct(){const max=document.documentElement.scrollHeight-innerHeight;return max>4?Math.min(100,Math.max(0,scrollY/max*100)):0}
/* نسبة القراءة من موضع الفقرة لا من طول الصفحة: لا صفر بعد الاستئناف ولا قفزات */
function readingPct(){
  const blocks=document.querySelectorAll('.reader-block');
  const total=bookBlockTotal()||blocks.length;
  if(!blocks.length)return 0;
  const line=innerHeight*0.35;
  let lo=0,hi=blocks.length-1,idx=-1;
  while(lo<=hi){const mid=(lo+hi)>>1;if(blocks[mid].getBoundingClientRect().top<=line){idx=mid;lo=mid+1}else hi=mid-1}
  if(idx<0)idx=0;
  const lastEl=blocks[blocks.length-1];
  const last=lastEl.getBoundingClientRect();
  const allRendered=blocks.length>=total;
  const atEnd=allRendered&&last.bottom<=innerHeight+8;
  if(atEnd)return 100;
  const raw=((idx+1)/total)*100;
  return Math.max(1,Math.min(99,Math.round(raw)));
}
function bookBlockTotal(){if(!book||!book.chapters)return 0;if(book.__btotal)return book.__btotal;let n=0;book.chapters.forEach(c=>{n+=(c.blocks||[]).length});book.__btotal=n;return n}
function chapterIndex(id){if(!book||!book.chapters)return 0;const i=book.chapters.findIndex(c=>c.id===id);return i<0?0:i}
function progressOf(sl){const v=Math.round(((state.progress||{})[sl||slug]||{}).progress||0);return Math.max(0,Math.min(100,v))}
function completedCount(){const s=new Set(Object.entries(state.status||{}).filter(([,v])=>v==='done').map(([k])=>k));(state.completed||[]).forEach(x=>s.add(x));return s.size}
function minutesThisMonth(){const m=today().slice(0,7);return Math.floor(Object.entries(state.sessions).filter(([k])=>k.startsWith(m)).reduce((a,[,v])=>a+v,0)/60)}
function dailyTargetSecs(){return Math.max(1,(state.goals?.day||10))*60}
function streakDays(){let n=0;const MIN=60;const off=(state.sessions[today()]||0)>=MIN?0:1;for(let i=off;i<365;i++){const d=new Date();d.setDate(d.getDate()-i);if((state.sessions[localDay(d)]||0)>=MIN)n++;else break}if(n>(state.bestStreak||0)){state.bestStreak=n}return n}
function todayMinutes(){return Math.floor((state.sessions[today()]||0)/60)}
function shellSidebar(){
  const el=$('#sidebar');if(!el)return;
  const last=catalog.find(b=>state.progress[b.slug]);
  const done=Object.values(state.status).filter(v=>v==='done').length;
  const mins=minutesThisMonth(),goal=Math.max(1,state.goal||30);
  const goalPctVal=Math.min(100,Math.round(mins/goal*100));
  const items=[['library','المكتبة',base,ICONS.grid,catalog.length],['personal','مكتبتي',base+'my-library.html',ICONS.book,Object.keys(state.status).length],['stats','إحصائياتي',base+'statistics.html',ICONS.chart,mins],['highlights','تظليلاتي',base+'highlights.html',ICONS.marker,(state.highlights||[]).length],['bookmarks','علاماتي',base+'bookmarks.html',ico('bookmark'),(state.bookmarks||[]).length]];
  el.innerHTML=`<div class="sidebar-inner">
    <button class="sidebar-cta" data-continue-read>${ICONS.play}<span>${last?'تابع القراءة':'ابدأ القراءة'}</span></button>
    <nav class="nav"><p class="nav-label">المكتبة</p>
      ${items.map(([k,label,href,ico,count])=>`<a class="nav-item${page===k?' active':''}" href="${href}"><span>${ico}<span>${label}</span></span><span class="nav-count">${arabic(count)}</span></a>`).join('')}
    </nav></div>
    <div class="sidebar-foot">
      <div class="goal-card" title="${mins>=goal?'تجاوزت هدف الشهر':'هدف الشهر: '+arabic(mins)+' من '+arabic(goal)+' دقيقة'}" aria-label="${mins>=goal?'تجاوزت هدف الشهر: '+arabic(mins)+' دقيقة من هدف '+arabic(goal):'هدف الشهر: '+arabic(mins)+' دقيقة مقروءة من '+arabic(goal)}"><div class="goal-head"><span>${mins>=goal?'تحقّق الهدف ✓':'هدف الشهر'}</span><span>${pctLabel(goalPctVal)}</span></div><div class="goal-track"><span style="width:${goalPctVal}%"></span></div><div class="goal-head" style="margin:6px 0 0;font-weight:500;color:var(--muted)"><span>${arabic(mins)} دقيقة مقروءة من ${arabic(goal)}${mins>=goal?' · +'+arabic(mins-goal):''}</span></div></div>
      <div class="theme-row"><span>المظهر</span><button class="theme-toggle" data-theme-toggle>${ICONS.moon}<span data-theme-label>${state.settings.theme==='night'?'ليلي':'نهاري'}</span></button></div>
    </div>`;
}
function shellHeader(){
  const el=$('#app-header');if(!el)return;
  el.innerHTML=`${page!=="library"?`<button class="icon-button" data-back aria-label="رجوع" title="رجوع">${ico("chevron_right")}</button>`:""}<a class="brand" href="${base}" aria-label="بنيان — المكتبة"><span class="brand-arch" aria-hidden="true"><svg viewBox="0 0 24 28" width="18" height="21" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><path d="M12 2c-4.2 0-7 3.1-7 7v15h14V9c0-3.9-2.8-7-7-7Z"/><path d="M9.5 24V12.5c0-1.6 1.1-2.8 2.5-2.8s2.5 1.2 2.5 2.8V24"/></svg></span><span class="brand-copy"><strong>بنيان</strong></span></a>
    ${navLinks()}
    <div class="search-wrap"><span class="search-icon">${ico('search')}</span>
      <label class="search-box" for="global-search"><input id="global-search" type="search" autocomplete="off" placeholder="ابحث في نصوص الكتب…" aria-label="ابحث في نصوص الكتب"><kbd class="search-kbd">⌘K</kbd></label>
      <div id="search-results" class="search-results" hidden></div></div>
    <div class="header-actions">
      <button class="icon-button" data-search-open aria-label="بحث">${ico('search')}</button>
      <button class="icon-button" data-theme-toggle aria-label="تبديل الوضع الليلي" title="تبديل الوضع الليلي">${ico('moon')}</button>
    </div>`;
  if(!shellHeader.bound){
    shellHeader.bound=1;
    const onScroll=()=>{const h=$('#app-header');if(h)h.classList.toggle('is-scrolled',window.scrollY>8)};
    window.addEventListener('scroll',onScroll,{passive:true});onScroll();
    document.addEventListener('change',e=>{const g=e.target.closest('[data-goal]');if(!g)return;const k=g.getAttribute('data-goal');const v=Math.max(1,Number(g.value)||1);state.goals[k]=v;save();toast('تم تحديث الهدف');if(page==='stats')renderStats();});
document.addEventListener('click',e=>{
      if(e.target.closest('[data-search-open]')){openSearchSheet((($('#global-search')||{}).value||searchQueryGet()).trim());return}
      const h=$('#app-header');
      if(h&&h.classList.contains('search-open')&&!e.target.closest('.search-wrap'))h.classList.remove('search-open');
    });
  }
}
function shellTabbar(){
  if(document.getElementById('tabbar'))return;
  const items=[['library','المكتبة',base,ICONS.grid],['personal','مكتبتي',base+'my-library.html',ICONS.heart],['stats','إحصائياتي',base+'statistics.html',ICONS.chart],['more','المزيد','#more',ICONS.list]];
  const nav=document.createElement('nav');nav.id='tabbar';nav.className='tabbar';nav.setAttribute('aria-label','أقسام الموقع');
  nav.innerHTML=items.map(([k,label,href,ico])=>`<a class="tab-item${page===k?' active':''}" href="${href}" data-tab="${k}"${page===k?' aria-current="page"':''}>${ico}<span>${label}</span>${k==='personal'?'<i class="tab-dot" aria-hidden="true"></i>':''}</a>`).join('');
  document.body.appendChild(nav);
  nav.addEventListener('click',e=>{const a=e.target.closest('[data-tab="more"]');if(!a)return;e.preventDefault();openMoreSheet()});
}
function openMoreSheet(){
 const rows=[['مكتبتي',base+'my-library.html',ico('book')],['تظليلاتي',base+'highlights.html',ico('highlighter')],['علاماتي',base+'bookmarks.html',ico('bookmark')],['إحصائياتي',base+'statistics.html',ICONS.chart],['شروح وتيسير',base+'about.html',ico('type')],['مصادر الصور',base+'credits.html',ico('image')]];
 const body=`<div class="sheet-head"><strong>المزيد</strong><button class="sheet-x" data-sheet-close aria-label="إغلاق" data-tip="إغلاق" title="إغلاق">${ico('x')}</button></div>
  <div class="more-list">${rows.map(([label,href,icon])=>`<a class="more-row" href="${href}">${icon}<span>${label}</span></a>`).join('')}</div>
  <div class="sheet-actions"><button class="button-secondary" type="button" data-sheet-close>إغلاق</button></div>`;
 sheetOpen('more',body);
}
function openSectionsSheet(){
  const cats=[...new Set(catalog.map(b=>b.category).filter(Boolean))].sort((a,b)=>{const ia=CAT_PRIORITY.indexOf(a),ib=CAT_PRIORITY.indexOf(b);return (ia<0?99:ia)-(ib<0?99:ib)});
  const body=`<div class="sheet-head"><strong>الأقسام</strong><button class="sheet-x" data-sheet-close aria-label="إغلاق" data-tip="إغلاق" title="إغلاق">${ico('x')}</button></div>
   <div class="sheet-opts sheet-cats">
     <button class="sheet-opt" data-sec="">كل الكتب <i>(${arabic(catalog.length)})</i></button>
     ${cats.map(c=>`<button class="sheet-opt" data-sec="${esc(c)}">${esc(c)} <i>(${arabic(catalog.filter(b=>b.category===c).length)})</i></button>`).join('')}
   </div>`;
  sheetOpen('sections',body,sc=>{
    sc.querySelectorAll('[data-sec]').forEach(b=>b.addEventListener('click',()=>{
      const cat=b.dataset.sec;sheetClose();
      const tab=[...document.querySelectorAll('.lib-tab,.pill')].find(p=>p.dataset.cat===cat);
      if(tab){tab.click();document.getElementById('shelf')?.scrollIntoView({behavior:'smooth',block:'start'});return}
      try{libCat=cat;applyLibFilter()}catch(e){}
      document.getElementById('shelf')?.scrollIntoView({behavior:'smooth',block:'start'});
    }));
  });
}
function sheetOpen(id,html,onMount){
  let sc=document.getElementById('sheet-scrim');
  if(!sc){sc=document.createElement('div');sc.id='sheet-scrim';sc.className='sheet-scrim';document.body.appendChild(sc);
    sc.addEventListener('click',e=>{if(e.target===sc)sheetClose()});
    document.addEventListener('keydown',e=>{if(e.key==='Escape')sheetClose()});
  }
  sc.innerHTML=`<div class="sheet" role="dialog" aria-modal="true" aria-label="لوحة"><span class="sheet-handle" aria-hidden="true"></span><div class="sheet-body" id="sheet-body">${html}</div></div>`;
  sc.hidden=false;document.body.classList.add('sheet-open');
  const close=sc.querySelector('[data-sheet-close]');if(close)close.onclick=sheetClose;
  const focusable=sc.querySelectorAll('button,input,a[href],[tabindex]:not([tabindex="-1"])');
  if(focusable.length)focusable[0].focus();
  sc.addEventListener('keydown',e=>{
    if(e.key!=='Tab')return;const f=[...sc.querySelectorAll('button,input,a[href],[tabindex]:not([tabindex="-1"])')].filter(el=>!el.disabled);
    if(!f.length)return;const first=f[0],last=f[f.length-1];
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
  });
  if(onMount)onMount(sc);
  return sc;
}
function sheetClose(){const sc=document.getElementById('sheet-scrim');if(!sc)return;try{const gs=$('#global-search'),q=searchQueryGet();if(gs&&q&&gs.value!==q)gs.value=q}catch(_){}if(!document.body.classList.contains('toc-open'))document.querySelectorAll('[data-reader-toc][aria-pressed="true"]').forEach(b=>b.setAttribute('aria-pressed','false'));sc.hidden=true;sc.innerHTML='';document.body.classList.remove('sheet-open')}
function openFilterSheet(){
  const cats=[...new Set(catalog.map(b=>b.category).filter(Boolean))].sort((a,b)=>{const ia=CAT_PRIORITY.indexOf(a),ib=CAT_PRIORITY.indexOf(b);return (ia<0?99:ia)-(ib<0?99:ib)});
  const topics=[...new Set(catalog.map(b=>b.topic).filter(Boolean))];
  const on=(v,cur)=>v===cur?' active':'';
  const body=`<div class="sheet-head"><strong>تصفية الكتب</strong><button class="sheet-x" data-sheet-close aria-label="إغلاق" data-tip="إغلاق" title="إغلاق">${ico('x')}</button></div>
   <div class="sheet-group"><span class="sheet-label">الحالة</span><div class="sheet-opts" data-opt="kind">
     <button class="sheet-opt${on('',libKind)}" data-val="">الكل</button><button class="sheet-opt${on('live',libKind)}" data-val="live">متاح للقراءة</button><button class="sheet-opt${on('sample',libKind)}" data-val="sample">قيد الإعداد</button></div></div>
   <div class="sheet-group"><span class="sheet-label">القسم</span><div class="sheet-opts" data-opt="cat"><button class="sheet-opt${on('',libCat)}" data-val="">كل الأقسام</button>${cats.map(c=>`<button class="sheet-opt${on(c,libCat)}" data-val="${esc(c)}">${esc(c)} <i>(${arabic(catalog.filter(b=>b.category===c).length)})</i></button>`).join('')}</div></div>
   ${topics.length?`<div class="sheet-group"><span class="sheet-label">الموضوع</span><div class="sheet-opts" data-opt="topic"><button class="sheet-opt${on('',libTopic)}" data-val="">كل الموضوعات</button>${topics.map(c=>`<button class="sheet-opt${on(c,libTopic)}" data-val="${esc(c)}">${esc(c)} <i>(${arabic(catalog.filter(b=>b.topic===c).length)})</i></button>`).join('')}</div></div>`:''}
   <div class="sheet-group"><span class="sheet-label">الترتيب</span><div class="sheet-opts" data-opt="sort">
     <button class="sheet-opt${on('',libSort)}" data-val="">ترتيب المكتبة</button><button class="sheet-opt${on('words',libSort)}" data-val="words">الأقصر قراءة</button><button class="sheet-opt${on('chapters',libSort)}" data-val="chapters">الأقل فصولًا</button></div></div>
   <div class="sheet-actions"><button class="button-quiet" data-filter-reset>إعادة الضبط</button><button class="button-primary" data-filter-apply>اعرض النتائج</button></div>`;
  sheetOpen('filter',body,sc=>{
    sc.querySelectorAll('.sheet-opts').forEach(g=>g.addEventListener('click',e=>{const b=e.target.closest('.sheet-opt');if(!b)return;g.querySelectorAll('.sheet-opt').forEach(x=>x.classList.remove('active'));b.classList.add('active')}));
    sc.querySelector('[data-filter-reset]').onclick=()=>{sc.querySelectorAll('.sheet-opts').forEach(g=>{g.querySelectorAll('.sheet-opt').forEach((x,i)=>x.classList.toggle('active',i===0))})};
    sc.querySelector('[data-filter-apply]').onclick=()=>{
      const val=k=>sc.querySelector(`[data-opt="${k}"] .sheet-opt.active`)?.dataset.val||'';
      const kind=val('kind'),cat=val('cat'),sort=val('sort'),topic=val('topic');
      libKind=kind;libCat=cat;libTopic=topic;libSort=sort;
      const grid=$('#shelf');if(!grid){sheetClose();return}
      applyLibFilter();
      if(sort==='words'||sort==='chapters'){
        const cards=[...grid.querySelectorAll('.book-card')];
        const num=c=>{const t=c.querySelector('.card-meta')?.textContent||'';const m=t.match(/([\d,٠-٩]+)/);return m?Number(m[1].replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/,/g,'')):0};
        cards.sort((a,b)=>num(a)-num(b)).forEach(c=>grid.appendChild(c));
      }
      sheetClose();toast((kind||cat||topic)?'تم تطبيق التصفية':'أُلغيت التصفية');
    };
  });
}
const FATIHA=["بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ", "ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ", "ٱلرَّحْمَٰنِ ٱلرَّحِيمِ", "مَٰلِكِ يَوْمِ ٱلدِّينِ", "إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ", "ٱهْدِنَا ٱلصِّرَٰطَ ٱلْمُسْتَقِيمَ", "صِرَٰطَ ٱلَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ ٱلْمَغْضُوبِ عَلَيْهِمْ وَلَا ٱلضَّآلِّينَ"];
function fatihaOpen(force){
  if(!force && sessionStorage.getItem('bunyan.fatiha')==='1')return;
  if(document.getElementById('fatiha-overlay'))return;
  const cta=(page==='library'||page==='static')?'ادخل للمكتبة':'تابع القراءة';
  const host=document.createElement('div');
  host.innerHTML=`<div class="fatiha-overlay" id="fatiha-overlay" role="dialog" aria-modal="true" aria-labelledby="fatiha-title" aria-describedby="fatiha-dedication">
    <div class="fatiha-frame" role="document">
      ${ornDivider('fatiha-orn')}
      <h2 id="fatiha-title" class="fatiha-title">سورة الفاتحة</h2>
      <div class="fatiha-text">${FATIHA.map((v,i)=>`<p class="fatiha-ayah"><span class="fatiha-words">${esc(v)}</span><span class="fatiha-num" aria-hidden="true">${arabic(i+1)}</span></p>`).join('')}</div>
      <p class="fatiha-dedication" id="fatiha-dedication">برجاء قراءة سورة الفاتحة على روح أمي</p>
      <button class="button-primary fatiha-cta" type="button" data-fatiha-close>${cta}</button>
    </div></div>`;
  const ov=host.firstElementChild;document.body.appendChild(ov);
  document.body.classList.add('fatiha-on');
  const btn=ov.querySelector('[data-fatiha-close]');
  const lastFocus=document.activeElement;
  const close=()=>{try{sessionStorage.setItem('bunyan.fatiha','1')}catch(_){}ov.remove();document.body.classList.remove('fatiha-on');document.removeEventListener('keydown',key,true);if(lastFocus&&lastFocus.focus)try{lastFocus.focus()}catch(_){}};
  const key=e=>{
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();return}
    if(e.key!=='Tab')return;
    e.preventDefault();btn.focus();
  };
  document.addEventListener('keydown',key,true);
  btn.addEventListener('click',close);
  setTimeout(()=>btn.focus(),60);
}
function mountFatiha(){
  const f=document.querySelector('.site-footer');
  if(f&&!f.querySelector('[data-fatiha-open]')){
    const b=document.createElement('button');
    b.type='button';b.className='footer-fatiha';b.setAttribute('data-fatiha-open','');b.textContent='الفاتحة';
    b.addEventListener('click',()=>fatihaOpen(true));
    f.appendChild(b);
  }
  if(!window.__fatihaDelegate){window.__fatihaDelegate=1;document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-fatiha-open]');if(t)fatihaOpen(true)})}
  fatihaOpen(false);
}
function setNav(){shellSidebar();shellHeader();shellTabbar();try{syncThemeLabels()}catch(e){}}
async function init(){ensureIcons();ensureOrn();
 setNav();applySettings();try{mountFatiha()}catch(e){}if(page==='static'){setupSearch();return}skeleton();
 try{catalog=(await (await fetch(base+'books.json',{cache:'no-cache'})).json()).books||[]}catch{catalog=[]}
 catalog.sort((a,b)=>(a.order??999)-(b.order??999))
 if(new URLSearchParams(location.search).get('sample')==='0')catalog=catalog.filter(b=>!b.sample)
 setNav();
 mountDuaStrip();
 const appEl=$('#app');if(appEl)appEl.removeAttribute('aria-busy');
 if(page==='library'){const first=catalog.find(b=>!b.sample)||catalog[0];if(first){try{book=await(await fetch(`${base}books/${first.slug}/book.json`,{cache:'no-cache'})).json()}catch{book=null}}
   await Promise.all(catalog.filter(b=>!b.sample&&!(b.audio&&typeof b.audio.availableSegments==='number')).map(async b=>{try{const ix=await(await fetch(`${base}books/${b.slug}/audio/index.json`,{cache:'no-cache'})).json();b.audio={availableSegments:Object.keys(ix.blocks||{}).length}}catch(_){b.audio={availableSegments:0}}}));
   return renderHome();}
 if(page==='about')return renderAbout();
 if(page==='personal'){renderPersonal();return ensureCrumbs()}
 if(page==='stats'){renderStats();return ensureCrumbs()}
 if(page==='highlights'){renderHighlights();return ensureCrumbs()}
 if(page==='bookmarks'){renderBookmarks();return ensureCrumbs()}
 const entry=catalog.find(b=>b.slug===slug);if(entry&&entry.upcoming){book={...entry,upcoming:true}}else if(entry&&entry.sample){book=sampleBook(entry)}else try{book=await (await fetch(`${base}books/${slug}/book.json`,{cache:'no-cache'})).json()}catch{const app=$('#app');if(app){const ent=catalog.find(x=>x.slug===slug)||{};app.innerHTML=`<nav class="crumbs"><a href="${base}">المكتبة</a><span>›</span><span>${esc(ent.title||slug)}</span></nav><div class="upcoming-card" role="status"><strong>قيد الإعداد</strong><p>نص ${esc(ent.title||'هذا الكتاب')} المشروح قيد الإعداد. القارئ جاهز، وسيُفتح الكتاب هنا فور اكتمال النص.</p></div><div class="book-tools"><a class="button-primary" href="${base}">رجوع للمكتبة</a><a class="button-secondary" href="${bookUrl((catalog.find(x=>!x.sample)||{}).slug||'bidaya')}">تفاصيل كتاب متاح</a></div>`}return}
 if(book&&entry&&!book.coverImage&&entry.coverImage){book.coverImage=entry.coverImage;book.coverCredit=book.coverCredit||entry.coverCredit}
 if(book&&book.chapters){book.audio=book.audio||{};if(book.audio&&book.audio.availableSegments>0){try{const __ix=await (await fetch(`${base}books/${slug}/audio/index.json`,{cache:'no-cache'})).json();book.audio.availableSegments=Object.keys(__ix.blocks||{}).length}catch(_){}}
   book.audio.totalSegments=book.chapters.reduce((a,c)=>a+(c.blocks?c.blocks.length:0),0)}
 if(page==='reader'&&book&&book.upcoming){const app=$('#app');if(app)app.innerHTML=`<nav class="crumbs"><a href="${base}">المكتبة</a><span>›</span><span>${esc(book.title)}</span></nav><div class="upcoming-card" role="status"><strong>قيد الإعداد</strong><p>نص ${esc(book.title)} المشروح قيد الإعداد. القارئ جاهز، وسيُفتح الكتاب هنا فور اكتمال النص.</p></div><div class="book-tools"><a class="button-primary" href="${base}">رجوع للمكتبة</a><a class="button-secondary" href="${bookUrl((catalog.find(x=>!x.sample)||{}).slug||'bidaya')}">تفاصيل كتاب متاح</a></div>`;return}
 if(page==='book'){(book&&book.upcoming)?renderUpcoming(book):renderBook();try{stampVersion()}catch(e){}}
 if(page==='reader'){await renderReader(); compactReaderChrome();}
 mountDuaStrip();
 setupSearch();
}
function sampleBook(entry){
  // كتاب لسه مش جاهز: بنعرض بيانات الفهرس الحقيقية بس، من غير أي وعد بمحتوى مش موجود
  return {slug:entry.slug,title:entry.title,author:entry.author,category:entry.category,description:entry.description,
    coverImage:entry.coverImage,cover:entry.cover,chapterCount:entry.chapterCount||0,wordCount:entry.wordCount||0,
    estimatedListenMinutes:entry.estimatedListenMinutes||0,chapters:[],upcoming:true};
}
function notifyList(){try{return JSON.parse(localStorage.getItem('bunyan.notify')||'[]')}catch(_){return []}}
function notifyBtn(slug){
  const on=notifyList().includes(slug);
  return `<button class="button-secondary notify-btn${on?' is-on':''}" data-notify="${esc(slug)}" aria-pressed="${on?'true':'false'}">${on?'✓ سننبّهك هنا':'نبّهني عند التوفّر'}</button>`;
}
function renderUpcoming(b){
  const app=$('#app');if(!app)return;
  app.innerHTML=`<nav class="crumbs"><a href="${base}">المكتبة</a><span>›</span><span>${esc(b.title)}</span></nav>
  <section class="book-hero"><div class="book-hero-copy">
    <span class="eyebrow">${esc(b.category||'كتاب')}</span>
    <h1>${esc(b.title)}</h1>
    <p>${esc(b.description||'')}</p>${b.promise?`<p class="book-promise"><strong>${esc(b.promise)}</strong>${b.promiseNote?' — '+esc(b.promiseNote):''}</p>`:''}
    <p class="book-source">لـ${esc(b.author||'المؤلف')}.</p>
    <div class="upcoming-card" role="status">
      <strong>قيد الإعداد</strong>
      <p>النص المشروح لهذا الكتاب قيد الإعداد. لن نعرض لك صفحات ناقصة — وفور اكتماله سيظهر هنا كاملًا، كما في بداية الهداية.</p>
      <p class="upcoming-meta">${b.chapterCount?arabic(b.chapterCount)+' فصلًا مخططًا · ':''}${b.wordCount?arabic(b.wordCount)+' كلمة مخططة':''}</p>
    </div>
    <div class="book-tools"><a class="button-primary" href="${readUrl((catalog.find(x=>!x.sample)||{}).slug||'bidaya')}">ابدأ ببداية الهداية</a>${notifyBtn(b.slug)}<a class="button-secondary" href="${base}">رجوع للمكتبة</a></div>
    <p class="upcoming-note">التنبيه محفوظ على جهازك، وسيظهر هنا في المكتبة عند اكتمال الكتاب.</p>
  </div>${cover(b)}</section>`;
}
function homeRich(){
 if(!book)return '';
 const chs=(book.chapters||[]);
 const feat=chs.slice(0,6);
 const quotes=[];
 chs.slice(0,4).forEach(ch=>{ch.blocks.forEach(b=>{const t=(b.text||'').trim();if(quotes.length<6&&t.length>50&&t.length<190&&['q','ghaz','t','hadith','lead'].includes(b.type))quotes.push({t,ch:ch.title,id:b.id,chid:ch.id})})});
 const grad=['g-gold','g-blue','g-green','g-violet'];
 const parts={};chs.forEach(c=>{const k=c.partTitle||'فصول الكتاب';(parts[k]=parts[k]||[]).push(c)});
 const partKeys=Object.keys(parts).slice(0,4);
 const colors=['#8A5A5A','#7A6A3F','#5C7A6B','#C08A3E'];
 const icons=['flame','book','sun','library'];
 return `
 <section class="mb-6"><div class="section-heading"><h2>فصول مميزة</h2><span class="topic-tag">${chCount(chs.length)}</span></div>
  <div class="feat-grid">${feat.map((c,i)=>`<a class="feat-card" href="${readUrl(slug)}#${encodeURIComponent(c.id)}"><span class="feat-num">${arabic(i+1)}</span><span class="feat-copy"><strong>${esc(c.title)}</strong><small>${esc(c.subtitle||c.kicker||'')}</small></span>${ico('play')}</a>`).join('')}</div></section>
 ${quotes.length?`<section class="mb-6"><div class="section-heading"><h2>اقتباسات مختارة</h2><a class="button-quiet" href="${base}highlights.html">كل الاقتباسات</a></div>
  <div class="quote-gallery">${quotes.map((q,i)=>`<article class="quote-card ${grad[i%4]}"><p>${esc(q.t.slice(0,150))}</p><small>${esc(q.ch)}</small></article>`).join('')}</div></section>`:''}
 ${partKeys.length?`<section class="mb-6"><div class="section-heading"><h2>أقسام الكتاب</h2></div>
  <div class="part-grid">${partKeys.map((k,i)=>`<a class="part-card" href="${readUrl(slug)}#${encodeURIComponent(parts[k][0].id)}"><span class="ico-circle" style="background:color-mix(in srgb,${colors[i%4]} 12%,transparent);color:${colors[i%4]}">${ico(icons[i%4])}</span><span><strong>${esc(k)}</strong><small>${arabic(parts[k].length)} فصول</small></span></a>`).join('')}</div></section>`:''}
 ${book.author?`<section class="mb-6"><div class="bento-card about-card"><span class="ico-circle gold">${ico('book')}</span><div><span class="eyebrow">عن المؤلف</span><h2>${esc(book.author)}</h2><p>${esc(book.description||'')} النص الأصلي محفوظ، والشرح والتيسير من إعداد بنيان.</p></div></div></section>`:''}`;
}
function decodeImg(src){return new Promise(r=>{const i=new Image();i.onload=()=>{if(i.decode){i.decode().then(()=>r(true),()=>r(true))}else r(true)};i.onerror=()=>r(true);i.src=src})}
async function prewarmCovers(list){try{await Promise.race([Promise.all(list.filter(b=>b.coverImage).map(b=>decodeImg(`${base}assets/img/covers/${b.coverImage}?v=${COVERV}`))),new Promise(r=>setTimeout(r,1400))])}catch{}}
let __audioCat=null;
async function audioCatalog(){
  if(__audioCat)return __audioCat;
  try{const j=await(await fetch(base+'audio-catalog.json',{cache:'no-cache'})).json();__audioCat=Array.isArray(j.books)?j.books:[]}catch(e){__audioCat=[]}
  return __audioCat;
}
const DUA_LINE="نسألكم الدعاء لأمي";
window.addEventListener('resize',()=>{try{syncDuaOffsets()}catch(e){}});
window.addEventListener('scroll',()=>{const st=document.getElementById('dua-strip');if(!st)return;const hdr=document.querySelector('.app-header');
  const hdrH=hdr&&getComputedStyle(hdr).display!=='none'?Math.round(hdr.getBoundingClientRect().height):0;
  document.documentElement.style.setProperty('--hdr-h',hdrH+'px')},{passive:true});
function mountDuaStrip(){
  const hdr=document.querySelector('.app-header');
  if(!hdr)return;
  if(document.getElementById('dua-strip')){document.body.classList.add('dua-on');return}
  hdr.insertAdjacentHTML('afterend',`<section class="dua-strip" id="dua-strip" aria-label="دعاء لأم صاحب المكتبة">
    <span class="dua-strip-mark" aria-hidden="true">﷽</span>
    <p class="dua-strip-line">${DUA_LINE}</p>
  </section>`);
  document.body.classList.add('dua-on');
  syncDuaOffsets();
}
function syncDuaOffsets(){
  const hdr=document.querySelector('.app-header');
  const strip=document.getElementById('dua-strip');
  if(!strip)return;
  const hr=hdr?hdr.getBoundingClientRect():{height:0,top:0};
  const headerVisible=hdr&&getComputedStyle(hdr).display!=='none';
  const hdrH=headerVisible?Math.round(hr.height):0;
  document.documentElement.style.setProperty('--hdr-h',hdrH+'px');
  document.documentElement.style.setProperty('--dua-h',Math.round(strip.getBoundingClientRect().height)+'px');
}

async function renderHome(){let app=$('#app');
 await prewarmCovers(catalog.slice(0,4));
 const mins=minutesThisMonth(),done=completedCount(),notes=(state.highlights||[]).length;
 const cats=[...new Set(catalog.map(x=>x.category).filter(Boolean))].sort((a,b)=>{const ia=CAT_PRIORITY.indexOf(a),ib=CAT_PRIORITY.indexOf(b);return (ia<0?99:ia)-(ib<0?99:ib)});
 const _pr=Object.entries(state.progress||{}).sort((a,b)=>((b[1]&&(b[1].at||b[1].updated))||0)-((a[1]&&(a[1].at||a[1].updated))||0));
 const lastRead=catalog.find(b=>_pr.length&&b.slug===_pr[0][0])||catalog.find(b=>state.progress[b.slug]);
 const readyN=Math.max(1,catalog.filter(b=>!b.sample).length);const pct=Math.round((done/readyN)*100);
 const audioBooks=(await audioCatalog()).slice(0,3);
 const ready=catalog.filter(b=>!b.sample),soon=catalog.filter(b=>b.sample);
 const first=ready[0]||catalog[0];
 app.innerHTML=`<section class="lib-head">${ornTile('star8','lib-head-wash')}
   <div class="lib-head-top"><h1>ابدأ بأساسيات دينك، ثم كتب التزكية</h1><span class="issue-chip"><span>${arabic(catalog.length)} عنوانًا</span><span class="issue-sep" aria-hidden="true">·</span><span>${arabic(catalog.filter(b=>b.promise==="نص مشروح").length)} بنص مشروح</span></span></div>
   <p class="lib-standfirst">متون أساسية، ونصوص كاملة، وشروح — كل كتاب يقول على بطاقته أيها هو.</p>
   <div class="lib-hero-cta">
     <a class="button-primary" href="${readUrl(first.slug)}">${ico('book')}ابدأ بـ${esc(first.title)}</a>
     <button class="button-secondary" type="button" data-scroll-shelf>تصفّح المكتبة</button>
   </div>
   <div class="lib-searchbar lib-searchbar--mobile">
     <div class="lib-search"><span class="lib-search-ico">${ico('search')}</span><input id="lib-q" type="search" placeholder="ابحث في عنوان كتاب أو مؤلفه…" aria-label="ابحث في عناوين الكتب وأسماء المؤلفين"></div>
     <button class="lib-filter" type="button" data-lib-filter aria-label="تصفية النتائج">${ico('filter')}</button>
   </div>
   <div class="lib-tabs" role="group" aria-label="أقسام المكتبة">${ornDivider('lib-head-div')}<button class="lib-tab active" data-cat="" aria-pressed="true">الكل <i>(${arabic(catalog.length)})</i></button>${cats.map(c=>`<button class="lib-tab" data-cat="${esc(c)}" aria-pressed="false">${esc(c)} <i>(${arabic(catalog.filter(b=>b.category===c).length)})</i></button>`).join('')}</div>
 </section>
 ${(()=>{const w=wirdPick(book);if(!w)return '';const st=streakDays();return `<section class="wird-card" aria-labelledby="wird-title">
   <div class="wird-head"><span class="eyebrow">ورد اليوم</span><h2 id="wird-title">${esc(w.title)}</h2></div>
   <p class="wird-text">${esc(w.text.length>260?w.text.slice(0,258).trim()+'…':w.text)}</p>
   <div class="wird-foot"><span class="wird-streak">${ico('star')}سلسلة أيامك: ${daysPlural(st)}</span><a class="button-primary" href="${readUrl(w.slug)}#${encodeURIComponent(w.block)}">تابع الورد</a></div>
 </section>`})()}
 <section class="shelf-block" id="shelf" data-shelf="ready">
   <div class="shelf-head"><div><span class="eyebrow">الآن</span><h2>متاح للقراءة</h2></div><span class="shelf-count" id="lib-count-ready">${bookCount(ready.length)}</span></div>
   <div class="book-grid">${ready.map(bookCard).join('')}</div>
 </section>
 <section class="shelf-block" id="soon">
   <div class="shelf-head"><div><span class="eyebrow">قريبًا</span><h2>كتب قيد الإعداد</h2></div><span class="shelf-count" id="lib-count-soon">${bookCount(soon.length)}</span></div>
   <p class="shelf-note">هذه الكتب معروضة بأغلفة الطبعات الأصلية، ونصوصها تُحرَّر وتُشرح الآن. تُفتح للقراءة أولًا بأول.</p>
   <div class="soon-list">${soon.map(b=>`<a class="soon-row" href="${bookUrl(b.slug)}" data-slug="${esc(b.slug)}" data-cat="${esc(b.category||'')}"><span class="soon-cover">${cover(b)}</span><span class="soon-copy"><strong>${esc(b.title)}</strong><small>${esc(b.author)} · ${esc(b.category)} · ${arabic(b.chapterCount||0)} فصلًا</small></span><span class="soon-chip">قيد الإعداد</span></a>`).join('')}</div>
 </section>
 <div class="lib-empty" id="lib-empty" hidden><p>لا توجد كتب مطابقة لهذا البحث أو الفلتر.</p><button class="button-secondary" type="button" data-lib-clear>امسح البحث والفلتر</button></div>
 <section class="home-rail">
   <section class="rail-card rail-issue">${ornTile('star12','rail-wash')}
     <div class="rail-issue-top"><span class="eyebrow">العدد</span><h2>العدد الأول من مجلة بنيان</h2></div>
     <p class="rail-issue-copy">العدد الأول يفتح مكتبة بنيان: متون أساسية، ونصوص كاملة، وشرحان ميسّران حتى الآن.</p>
     <div class="rail-bar"><span style="width:${pct}%"></span></div>
     <div class="rail-bar-label"><span>اكتمل من الكتب المتاحة</span><b>${pctLabel(pct)}</b></div>
     <div class="rail-mini"><span>${doneCount(done)}</span><span>${hoursLabel(mins)} قراءة</span></div>
   </section>
   <section class="rail-card rail-figures">
     <a class="rail-row" href="./my-library.html"><span class="rail-ico">${ico('book')}</span><span class="rail-row-label">كتب مكتملة</span><b>${arabic(done)}</b></a>
     <a class="rail-row" href="./statistics.html"><span class="rail-ico">${ico('clock')}</span><span class="rail-row-label">ساعات القراءة</span><b>${hoursLabel(mins)}</b></a>
     <a class="rail-row" href="./highlights.html"><span class="rail-ico">${ico('pencil')}</span><span class="rail-row-label">الملاحظات والشروح</span><b>${arabic(notes)}</b></a>
     <a class="rail-row" href="./my-library.html"><span class="rail-ico">${ico('rotate_ccw')}</span><span class="rail-row-label">${lastRead?'آخر ما قرأت: '+esc(lastRead.title):'لم تبدأ كتابًا بعد'}</span><b>${pctLabel(progressOf(lastRead?.slug))}</b></a>
   </section>
   <section class="rail-card rail-audio">
     <h3>الصوت — تجريبي وجزئي</h3>
     <p class="rail-copy">الصوت ليس ميزة في المكتبة بعد: متاح ١٩ مقطعًا من ٧١٨ في بداية الهداية وحدها، والباقي قيد الإعداد.</p>
     <div class="rail-audio-list">${audioBooks.map(b=>`<a class="rail-audio-row" href="${readUrl(b.slug)}?listen=1"><span class="rail-ico">${ico('headphones')}</span><span>${esc(b.title)}</span> <b class="rail-audio-n">${arabic(b.segments)} مقطعًا</b></a>`).join('')||'<span class="rail-copy">لم تُضف ملفات صوتية بعد.</span>'}</div>
   </section>
 </section>`;
 const q=$('#lib-q');
 if(q){q.addEventListener('input',()=>{libQ=q.value;applyLibFilter()})}
 document.querySelectorAll('.lib-tab').forEach(t=>t.addEventListener('click',()=>{libCat=t.dataset.cat||'';document.querySelectorAll('.lib-tab').forEach(x=>{const on=x===t;x.classList.toggle('active',on);x.setAttribute('aria-pressed',on?'true':'false')});applyLibFilter()}));
 const clr=document.querySelector('[data-lib-clear]');if(clr)clr.addEventListener('click',()=>{libQ='';libCat='';libTopic='';libKind='';libSort='';const qq=$('#lib-q');if(qq)qq.value='';document.querySelectorAll('.lib-tab').forEach(x=>{const on=!(x.dataset.cat);x.classList.toggle('active',on);x.setAttribute('aria-pressed',on?'true':'false')});applyLibFilter();qq&&qq.focus()});
 applyLibFilter();
 mountDuaStrip();
 setupSearch();}
let libQ='',libCat='',libTopic='',libKind='',libSort='';
function libNorm(s){return (s||'').replace(/[\u064B-\u0652\u0670\u06D6-\u06ED]/g,'').replace(/[أإآ]/g,'ا').toLowerCase().trim()}
function applyLibFilter(){
  if(!catalog.length)return;
  if(!document.querySelector('.book-card[data-slug],.soon-row[data-slug]'))return;
  const q=libNorm(libQ);
  const ok=b=>{if(libCat&&(b.category||'')!==libCat)return false;if(libTopic&&(b.topic||'')!==libTopic)return false;if(libKind==='sample'&&!b.sample)return false;if(libKind==='live'&&b.sample)return false;if(!q)return true;return libNorm((b.title||'')+' '+(b.author||'')+' '+(b.category||'')+' '+(b.topic||'')).includes(q)};
  const ready=catalog.filter(b=>!b.sample),soon=catalog.filter(b=>b.sample);
  const rHit=ready.filter(ok),sHit=soon.filter(ok);
  document.querySelectorAll('.book-card[data-slug]').forEach(c=>{const b=ready.find(x=>x.slug===c.dataset.slug);c.style.display=(b&&ok(b))?'':'none'});
  document.querySelectorAll('.soon-row[data-slug]').forEach(c=>{const b=soon.find(x=>x.slug===c.dataset.slug);c.style.display=(b&&ok(b))?'':'none'});
  const label=(hit,tot)=>((q||libCat||libTopic||libKind)?`${arabic(hit.length)} من ${arabic(tot)}`:bookCount(tot));
  const cr=$('#lib-count-ready'),cs=$('#lib-count-soon');
  if(cr)cr.textContent=label(rHit,ready.length);
  if(cs)cs.textContent=label(sHit,soon.length);
  const sr=document.querySelector('[data-shelf="ready"]'),ss=document.querySelector('[data-shelf="soon"]');
  if(sr)sr.hidden=rHit.length===0;if(ss)ss.hidden=sHit.length===0;
  const empty=$('#lib-empty');if(empty)empty.hidden=(rHit.length+sHit.length)>0;
  const note=document.querySelector('.shelf-note');if(note)note.hidden=sHit.length===0;
  const soonSec=document.getElementById('soon');if(soonSec)soonSec.hidden=soon.length===0;
  const trigger=document.querySelector('[data-lib-filter]');
  if(trigger){const on=!!(libQ.trim()||libCat||libTopic||libKind);trigger.setAttribute('aria-pressed',String(on));trigger.classList.toggle('is-filtered',on);trigger.setAttribute('aria-label',on?'تصفية مفعّلة — اضغط للتغيير':'تصفية النتائج')}
}
function arDate(iso){if(!iso)return '—';const d=new Date(iso);if(isNaN(d.getTime()))return '—';return new Intl.DateTimeFormat('ar-u-nu-arab',{day:'numeric',month:'long',year:'numeric'}).format(d)}
function hoursWord(h){return h===1?'ساعة واحدة':h===2?'ساعتان':h<=10?arabic(h)+' ساعات':arabic(h)+' ساعة'}
function hoursLabel(mins){const m=Math.max(0,Math.round(mins||0));if(m<60)return arabic(m)+' دقيقة';const h=Math.floor(m/60),r=m%60;return r?hoursWord(h)+' و'+arabic(r)+' دقيقة':hoursWord(h)}
function chCount(n){return n===1?'فصل واحد':n===2?'فصلان':n<=10?arabic(n)+' فصول':arabic(n)+' فصلًا'}
function daysPlural(n){return n===0?'لم تبدأ بعد':n===1?'يوم واحد':n===2?'يومان':n<=10?arabic(n)+' أيام':arabic(n)+' يومًا'}
function stampVersion(){
  const els=[...document.querySelectorAll('.review-meta [data-ver-date],.review-meta')];
  if(!els.length)return;
  fetch(base+'assets/version.json',{cache:'no-cache'}).then(r=>r.json()).then(j=>{
    els.forEach(el=>{el.innerHTML=el.innerHTML.replace('—',esc(arDate(j.date)))});
  }).catch(()=>{});
}
function wirdPick(b){
  if(!b||!b.chapters||!b.chapters.length)return null;
  const pr=(state.progress||{})[b.slug]||{};
  const ch=b.chapters.find(c=>c.id===pr.chapter)||b.chapters[0];
  const skip=/^(هذه النسخة|كيف تقرأ|ملاحظة)/;
  let cands=(ch.blocks||[]).filter(x=>['t','ghaz','take'].includes(x.type)&&(x.text||'').length>140&&!skip.test((x.text||'').trim()));
  if(!cands.length)cands=(ch.blocks||[]).filter(x=>['t','lead','ghaz','take'].includes(x.type)&&(x.text||'').length>110&&!skip.test((x.text||'').trim()));
  if(!cands.length)return null;
  const d=new Date();const doy=Math.floor((d-new Date(d.getFullYear(),0,0))/86400000);
  const blk=cands[doy%cands.length];
  return {slug:b.slug,chapter:ch.id,block:blk.id,title:ch.title,text:(blk.text||'').trim()};
}
function doneCount(n){return n===0?'لا كتاب مكتمل':n===1?'كتاب واحد مكتمل':n===2?'كتابان مكتملان':n<=10?arabic(n)+' كتب مكتملة':arabic(n)+' كتابًا مكتملًا'}
function bookCount(n){return n===1?'كتاب واحد':n===2?'كتابان':n<=10?arabic(n)+' كتب':arabic(n)+' كتابًا'}
function bookCard(b){const p=state.progress[b.slug]||{};const pct=Math.round(p.progress||0);return `<article class="book-card" data-slug="${esc(b.slug)}" data-cat="${esc(b.category||'')}" data-title="${esc((b.title||'')+' '+(b.author||'')+' '+(b.category||'')+' '+(b.topic||''))}" data-topic="${esc(b.topic||'')}">
   ${ornCorner('card-orn')}<div class="card-top-row"><button class="icon-button fav" data-favorite="${esc(b.slug)}" aria-label="إضافة إلى المفضلة" aria-pressed="${state.favorites.includes(b.slug)}">${ICONS.heart}</button>${b.sample?'<span class="card-badge sample">قيد الإعداد</span>':`<span class="card-badge live">${esc(b.promise||'متاح للقراءة')}</span>`}</div>
   <a class="cover-link" href="${bookUrl(b.slug)}" aria-label="${esc(b.title)}">${cover(b)}</a>
   <div class="book-card-copy"><span class="eyebrow">${esc(b.category||'كتاب')}</span><h3>${esc(b.title)}</h3><p>${esc(b.author||'')}</p>
     <div class="card-meta">${pct>0?`<span class="card-progress" data-p="${arabic(pct)}" title="تقدم القراءة ${arabic(pct)}٪" aria-label="تقدم القراءة ${arabic(pct)}٪"></span>`:''}<span>${ico('book')}${arabic(b.chapterCount||0)} فصلًا</span><span>${ico('pencil')}${arabic(b.wordCount||0)} كلمة</span></div>
     <div class="card-actions"><a class="button-secondary" href="${bookUrl(b.slug)}">التفاصيل</a>${b.sample?notifyBtn(b.slug):`<a class="button-primary" href="${readUrl(b.slug)}">اقرأ الآن</a>`}</div>
   </div>
</article>`}
function renderBook(){const b=book,app=$('#app'),p=state.progress[slug]||{};app.innerHTML=`<nav class="crumbs"><a href="${base}">المكتبة</a><span>›</span><span>${esc(b.title)}</span></nav><section class="book-hero"><div class="book-hero-copy"><span class="eyebrow">${esc(b.category||'كتاب')}</span><h1>${esc(b.title)}</h1><p>${esc(b.description||'')}</p>${b.promise?`<p class="book-promise"><strong>${esc(b.promise)}</strong>${b.promiseNote?' — '+esc(b.promiseNote):''}</p>`:''}<p class="book-source">${b.kind==='نص'?`نصٌّ أصلي بلا شرح ولا إضافة، منقول عن نسخة ${b.sourceType||'مطبوعة'}${b.editionNote?' — '+esc(b.editionNote):''}. لا نضيف إلى كلام المؤلف شيئًا.`:`شرح وتيسير من إعداد بنيان، والنص الأصلي للمؤلف ${esc(b.author||'المؤلف')}${b.editionNote?' — '+esc(b.editionNote):''}. كلام المؤلف محفوظ في إطاره الخاص داخل الفصول، وما حوله شرحنا.`}</p><div class="book-stats"><div class="stat-pill" aria-label="${arabic(b.chapterCount)} فصلًا"><strong>${arabic(b.chapterCount)}</strong> <small>فصلًا</small></div><div class="stat-pill" aria-label="${arabic(b.wordCount)} كلمة"><strong>${arabic(b.wordCount)}</strong> <small>كلمة</small></div><div class="stat-pill" aria-label="${arabic(b.audio?.availableSegments||0)} مقطعًا صوتيًا متاحًا"><strong>${arabic(b.audio?.availableSegments||0)}</strong> <small>مقطعًا صوتيًا متاحًا</small></div></div><div class="book-tools"><a class="button-primary" href="${readUrl(slug)}${p.chapter?'#'+encodeURIComponent(p.chapter):''}">${ico('book')}ابدأ القراءة</a>${b.audio?.availableSegments?`<a class="button-secondary" href="${readUrl(slug)}?listen=1" title="الصوت متاح لـ ${arabic(b.audio.availableSegments)} من ${arabic(b.audio.totalSegments||b.audio.availableSegments)} مقطعًا">${ico('headphones')}استمع للمقاطع المتاحة — ${arabic(b.audio.availableSegments)} من ${arabic(b.audio.totalSegments||b.audio.availableSegments)}</a>`:''}${b.pdf?`<a class="button-secondary" href="${base}${esc(b.pdf)}" download>${ico('download')}حمّل PDF</a>`:''}${state.positions[slug]?`<a class="button-secondary" href="${readUrl(slug)}?resume=1">${ico('rotate_ccw')}تابع من حيث توقفت</a>`:''}<button class="button-quiet" data-status="${slug}" data-value="reading" aria-pressed="${state.status[slug]==='reading'}">أقرأه حاليًا</button><button class="button-quiet" data-status="${slug}" data-value="want" aria-pressed="${state.status[slug]==='want'}">أريد قراءته</button><button class="button-quiet" data-complete-book="${slug}" aria-pressed="${(state.completed||[]).includes(slug)}">أنهيت الكتاب</button><button class="icon-button" data-favorite="${slug}" aria-label="المفضلة" aria-pressed="${state.favorites.includes(slug)}">♡</button></div></div>${(book.review&&book.review.names)?`<div class="review-card"><strong>من راجع هذا الشرح؟</strong><p>${esc('المراجعة: '+book.review.names)} النص الأصلي محفوظ كما في الطبعة المذكورة (${esc(book.editionNote||'نسخة عربية مصوّرة')})، والشرح من إعداد فريق بنيان.</p><p class="review-meta">تاريخ آخر تحديث للصفحة: ${arDate(window.__BUNYAN_VER_DATE)} · <a href="${base}about.html#review">المنهج كاملًا</a></p></div>`:`<div class="review-card"><strong>النسخة والطبعة</strong><p>${book.kind==='نص'?`نصٌّ أصلي بلا شرح ولا إضافة، منقول كما في ${book.sourceType==='رقمية'?'النسخة الرقمية المذكورة':'الطبعة المذكورة'} (${esc(book.editionNote||'نسخة مطبوعة')}). لا نضيف إلى كلام المؤلف شيئًا، ولا نعرض اسم مراجع لم يراجع.${book.kind!=='نص'&&book.omitted&&((book.omitted.indexChapters||[]).length||book.omitted.debrisBlocks)?` حُذف من هذه النسخة ما ليس نصًّا: ${book.omitted.debrisBlocks?arabic(book.omitted.debrisBlocks)+' شظية أقصر من حرفين أو سطر فاصل':''}.`:''}${book.omitted&&((book.omitted.indexChapters||[]).length||book.omitted.debrisBlocks)?` حُذف من نص هذه النسخة ما ليس من كلام المؤلف: ${book.omitted.indexChapters&&book.omitted.indexChapters.length?'الفهارس المطبوعة (فهرس الأعلام والبلدان والكتب والموضوعات) لأنها صناعة الناشر لا نص المؤلف':''}${book.omitted.indexChapters&&book.omitted.indexChapters.length&&book.omitted.debrisBlocks?'، و':''}${book.omitted.debrisBlocks?arabic(book.omitted.debrisBlocks)+' شظية أقصر من حرفين كانت بقايا فواصل صفحات':''}.` :''}`:`النص الأصلي محفوظ كما في الطبعة المذكورة (${esc(book.editionNote||'نسخة عربية مصوّرة')})، وكلام المؤلف في إطاره الخاص، والشرح من إعداد فريق بنيان. ${book.review&&book.review.names?'':'لم يُعيَّن مراجع علمي لهذا الكتاب بعد، ولا نعرض اسمًا لم يراجع.'}`}</p><p class="review-meta">تاريخ آخر تحديث للصفحة: ${arDate(window.__BUNYAN_VER_DATE)} · <a href="${base}about.html#review">المنهج كاملًا</a></p></div>`}<div class="book-hero-cover"><img class="spread-photo" src="${coverImg(b)}" alt="" loading="lazy" decoding="async">${spreadCover(b)}</div></section>${bookPanels(b)}
`;}
function bookPanels(b){
 const marks=(state.highlights||[]).filter(h=>h.book===b.slug);
 const bms=(state.bookmarks||[]).filter(x=>x.book===b.slug);
 const chs=b.chapters||[];
 const chapters=chs.length?`<section class="section-heading"><div><span class="eyebrow">محتويات الكتاب</span><h2>الفصول</h2></div><span class="topic-tag">${chCount(chs.length)}</span></section><div class="toc-list">${chs.map((c,i)=>`<a class="toc-item" href="${readUrl(b.slug)}#${encodeURIComponent(c.id)}"><span class="toc-number">${arabic(i+1)}</span><span class="toc-copy"><strong>${esc(c.title)}</strong><small>${esc(c.partTitle||'')}</small></span></a>`).join('')}</div>`
 :`<section class="mb-6"><div class="bento-card soon-card"><span class="ico-circle gold">${ico('book')}</span><div><h2>الشرح قيد الإعداد</h2><p>هذا العنوان قيد الإعداد: غلافه وبياناته معروضة، ونصّه المشروح لم يُنشر بعد. الكتاب الحقيقي المتاح الآن هو «${esc((catalog.find(x=>!x.sample)||{}).title||'بداية الهداية')}».</p><a class="button-primary" href="${bookUrl((catalog.find(x=>!x.sample)||{}).slug||'bidaya')}">${ico('book')}افتح الكتاب المتاح</a></div></div></section>`;
 const related=`<section class="section-heading"><div><span class="eyebrow">اقتراحات</span><h2>كتب ذات صلة</h2></div></section><div class="book-grid">${catalog.filter(x=>x.slug!==slug&&!x.sample).slice(0,4).map(bookCard).join('')||'<p class="empty-state">لا توجد كتب أخرى بعد.</p>'}</div>`;
 const about=`<section class="about-card book-about"><h2>عن الكتاب</h2><p>${esc(b.description||'')}</p><dl class="about-list"><div><dt>المؤلف</dt><dd>${esc(b.author||'—')}</dd></div><div><dt>القسم</dt><dd>${esc(b.category||'—')}</dd></div><div><dt>الفصول</dt><dd>${arabic(b.chapterCount||0)}</dd></div><div><dt>الكلمات</dt><dd>${arabic(b.wordCount||0)}</dd></div><div><dt>مدة الاستماع</dt><dd>${arabic(b.estimatedListenMinutes||0)} دقيقة</dd></div></dl><p class="book-source">${b.kind==='نص'?`نصٌّ أصلي بلا شرح ولا إضافة، للمؤلف ${esc(b.author||'المؤلف')}${b.editionNote?' — '+esc(b.editionNote):''}.`:`شرح وتيسير من إعداد بنيان، والنص الأصلي للمؤلف ${esc(b.author||'المؤلف')}${b.editionNote?' — '+esc(b.editionNote):''}.`}</p></section>`;
 const marksPanel=(marks.length||bms.length)
   ?`<div class="saved-list">${bms.map(x=>`<a class="mini-row" href="${readUrl(b.slug)}#${encodeURIComponent(x.chapter)}">${ico('bookmark')} ${esc(x.title||x.chapter)}</a>`).join('')}${marks.map(h=>`<blockquote class="saved-item ${esc(h.color||'gold')}">${esc(h.quote)}<small>${esc(h.chapterTitle||'')}</small></blockquote>`).join('')}</div>`
   :`<p class="empty-state">لا تظليلات ولا علامات في هذا الكتاب بعد. حدّد نصًا في القارئ لتحفظه هنا.</p>`;
 return `<nav class="tabs" role="tablist" aria-label="أقسام صفحة الكتاب">
   <button class="tab active" role="tab" aria-selected="true" data-btab="chapters">الفصول</button>
   <button class="tab" role="tab" aria-selected="false" data-btab="about">عن الكتاب</button>
   <button class="tab" role="tab" aria-selected="false" data-btab="marks">التظليلات</button>
 </nav>
 <div class="tab-panel active" data-panel="chapters" role="tabpanel">${chapters}${related}</div>
 <div class="tab-panel" data-panel="about" role="tabpanel" hidden>${about}</div>
 <div class="tab-panel" data-panel="marks" role="tabpanel" hidden>${marksPanel}</div>`;
}
async function loadAudio(){
 // ١) الفهرس الصوتي أولًا: أي مقطع ليه ملف يتشغّل حتى لو مالوش timings
 const chs=new Set();
 if(!(book.audio&&book.audio.availableSegments>0))return; // كتاب بلا صوت: مفيش فهرس نطلبه
 try{const ix=await(await fetch(`${base}books/${slug}/audio/index.json`,{cache:'no-cache'})).json();const src=ix&&(ix.blocks||ix);
  if(src&&typeof src==='object'){Object.entries(src).forEach(([id,x])=>{if(!x)return;const f=typeof x==='string'?x:(x.file||x.audio);if(!f)return;const ch=(x&&x.chapter)||id.split('-')[0];chs.add(ch);
   if(!audioMap[id])audioMap[id]={chapter:ch,audio:f,seconds:(x&&x.seconds)||null,noTimings:true}})}}catch{}
 // ٢) timings بس للفصول اللي فيها صوت فعلاً (كان بيطلب ٣٠ ملف مش موجود = ٤٠٤ على كل تحميل)
 const list=chs.size?[...chs]:[];
 await Promise.all(list.map(async ch=>{try{const j=await(await fetch(`${base}books/${slug}/audio/${ch}/timings.json?v=20261231g`)).json();Object.entries(j.segments||{}).forEach(([id,x])=>{if(audioMap[id])audioMap[id]={...audioMap[id],...x,chapter:ch}}) }catch{}}));
}
function splitSentences(txt){
  const prot=[];let t=String(txt||'');
  t=t.replace(/ص\s*[٠-٩0-9]+(?:\s*[-–—]\s*[٠-٩0-9]+)?/g,m=>{prot.push(m);return '\u0000'+(prot.length-1)+'\u0000'});
  t=t.replace(/\b[٠-٩0-9]+[.,][٠-٩0-9]+\b/g,m=>{prot.push(m);return '\u0000'+(prot.length-1)+'\u0000'});
  const parts=t.split(/(?<=[.۔؟!؛:،])\s+/);
  return parts.map(x=>x.replace(/\u0000(\d+)\u0000/g,(_,i)=>prot[+i]).trim()).filter(Boolean);
}
function sentenceHTML(b,raw){
  const h=(state.highlights||[]).find(x=>x.book===slug&&x.block===b.id&&(x.quote||'')===raw);
  return `<span class="hl-s${h?' is-hl hl-'+(h.color||'gold'):''}" data-quote="${esc(raw)}"${h?` data-hid="${esc(h.id)}"`:''}>${esc(raw)}</span>`;
}
function toggleSentenceHighlight(el){
  const blk=el.closest('.reader-block');if(!blk)return;
  const blockId=blk.dataset.block,chId=blk.dataset.chapter,q=el.dataset.quote||'';
  const i=(state.highlights||[]).findIndex(x=>x.book===slug&&x.block===blockId&&(x.quote||'')===q);
  if(i>=0){state.highlights.splice(i,1);el.classList.remove('is-hl','hl-gold','hl-blue','hl-green');el.removeAttribute('data-hid');toast('أُزيل التظليل')}
  else{const color=(state.settings&&state.settings.hlColor)||'gold';state.highlights.push({id:'h'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),book:slug,block:blockId,chapter:chId,quote:q,color,at:Date.now()});el.classList.add('is-hl','hl-'+color);toast('تم التظليل')}
  save();
}
function renderBlock(ch,b){let cls={'lead':'type-lead','t':'type-t','q':'type-q','ref':'type-ref','tk':'type-tk','hadith':'type-hadith','ghaz':'type-ghaz','take':'type-take','div':'type-div','narr':'type-narr','hdr':'type-hdr','wl':'type-wl','n':'type-n','fig':'type-figure','toc':'type-toc','legend':'type-legend','prevl':'type-prevl','sum':'type-sum','act':'type-act','warn':'type-warn','ask':'type-ask'}[b.type]||'';let has=!!audioMap[b.id];let marked=state.highlights.filter(h=>h.book===slug&&h.block===b.id);let text;
 if(state.settings&&state.settings.hlMode){text=splitSentences(b.text).map(x=>sentenceHTML(b,x)).join(' ')}
 else{text=esc(b.text);for(const h of marked){let q=esc(h.quote);if(q&&text.includes(q))text=text.replace(q,`<mark data-hid="${esc(h.id)}" class="hl-${esc(h.color||'gold')}">${q}</mark>`)}}const bm=state.bookmarks.some(x=>x.book===slug&&x.block===b.id);return `<div class="reader-block ${cls}" data-type="${esc(b.type)}" id="${esc(b.id)}" data-block="${esc(b.id)}" data-chapter="${esc(ch.id)}" ${has?'data-has-audio="true"':''}>${has?`<button class="paragraph-play" data-play="${esc(b.id)}" aria-label="تشغيل المقطع الصوتي" title="تشغيل">${ico('play')}</button>`:''}<button class="bookmark-mini" tabindex="-1" data-blockmark="${esc(b.id)}" data-chapterid="${esc(ch.id)}" aria-label="علامة مرجعية على ${esc(ch.title)} — الفقرة ${arabic((ch.blocks||[]).indexOf(b)+1)}" aria-pressed="${bm}">${ico('bookmark')}</button>${text}</div>`}
function chapterIdFromHash(raw){const m=/^ch(\d+)$/.exec(raw||'');if(!m||!book||!book.chapters)return null;const n=Number(m[1]);const ch=book.chapters[n];return ch?ch.id:null}
function goToHash(raw){if(!raw)return false;const id=chapterIdFromHash(raw)||raw;let el=document.getElementById(id);if(!el&&book&&book.chapters){const ci=book.chapters.findIndex(c=>c.id===id);if(ci>=0){try{ensureChaptersUpTo(ci)}catch(_){}el=document.getElementById(id)}}if(!el)return false;const y=el.getBoundingClientRect().top+window.scrollY-8;window.scrollTo({top:Math.max(0,y),behavior:'auto'});return true}
function rerenderKeepPos(){const y=window.scrollY;renderReader();requestAnimationFrame(()=>requestAnimationFrame(()=>window.scrollTo({top:y,behavior:'auto'})))}

/* --- تحميل الفصول تدريجياً: لا نرسم كتابًا كاملًا دفعة واحدة --- */
const READER_BATCH=10;
let __renderedCh=0,__chLoading=false;
function chapterHTML(ch,i){return `<section class="reader-chapter" id="${esc(ch.id)}"><header class="chapter-divider">${ornDivider('chapter-orn')}<span class="eyebrow">${esc(ch.kicker||('الفصل '+arabic(i+1)))}</span><h2>${esc(ch.title)}</h2><button class="chapter-bookmark" data-bookmark="${esc(ch.id)}" aria-label="حفظ علامة مرجعية للفصل: ${esc(ch.title)}" aria-pressed="${state.bookmarks.some(x=>x.book===slug&&x.chapter===ch.id)}">${state.bookmarks.some(x=>x.book===slug&&x.chapter===ch.id)?'إزالة العلامة':'حفظ علامة للفصل'}</button>${ch.subtitle?`<p>${esc(ch.subtitle)}</p>`:''}</header>${ch.blocks.map(b=>renderBlock(ch,b)).join('')}<button class="button-quiet chapter-done" data-done="${esc(ch.id)}" aria-pressed="${(state.chapterDone?.[slug]||[]).includes(ch.id)}">أنهيت هذا الفصل</button><nav class="chapter-nav" aria-label="التنقل بين الفصول">${i>0?`<a class="chapter-nav-link prev" href="#${esc(book.chapters[i-1].id)}" data-chnav>${ico('chevron_right')}<span>الفصل السابق<br><b>${esc(book.chapters[i-1].title)}</b></span></a>`:''}${i<book.chapters.length-1?`<a class="chapter-nav-link next" href="#${esc(book.chapters[i+1].id)}" data-chnav><span>الفصل التالي<br><b>${esc(book.chapters[i+1].title)}</b></span>${ico('chevron_left')}</a>`:''}</nav></section>`;}
function __readerFirstCount(){
 const saved=(state.progress[slug]&&state.progress[slug].chapter)||(state.positions[slug]&&state.positions[slug].ch)||null;
 const idx=saved?chapterIndex(saved):0;
 return Math.min(book.chapters.length,Math.max(3,idx+2));
}
function __initialChapters(){__renderedCh=0;const n=__readerFirstCount();const html=book.chapters.slice(0,n).map((ch,i)=>chapterHTML(ch,i)).join('');__renderedCh=n;return html;}
function appendChapters(n){
 const content=document.querySelector('.reader-content');if(!content||!book)return;
 const start=__renderedCh,end=Math.min(book.chapters.length,start+(n||READER_BATCH));
 if(start>=end)return;
 const more=document.getElementById('reader-more');
 const html=book.chapters.slice(start,end).map((ch,i)=>chapterHTML(ch,start+i)).join('');
 if(more)more.insertAdjacentHTML('beforebegin',html);else content.insertAdjacentHTML('beforeend',html);
 __renderedCh=end;
 const left=book.chapters.length-__renderedCh;
 if(more){if(left<=0)more.remove();else more.textContent='' }
}
function initChapterLoader(){
 const content=document.querySelector('.reader-content');if(!content||!book)return;
 if(__renderedCh>=book.chapters.length)return;
 if(document.getElementById('reader-more'))return;
 const more=document.createElement('div');more.id='reader-more';more.setAttribute('aria-hidden','true');
 content.appendChild(more);
 if(!('IntersectionObserver' in window)){appendChapters(book.chapters.length);return}
 const io=new IntersectionObserver(es=>{es.forEach(e=>{
   if(!e.isIntersecting||__chLoading)return;
   const now=Date.now();if(now-(window.__lastAppend||0)<900)return;
   window.__lastAppend=now;__chLoading=true;
   setTimeout(()=>{try{appendChapters(READER_BATCH)}catch(_){}__chLoading=false;window.__lastAppend=Date.now()},40);
  })},{rootMargin:'500px 0px'});
 io.observe(more);
}
function ensureChaptersUpTo(idx){
 let guard=0;
 while(__renderedCh<=idx&&__renderedCh<book.chapters.length&&guard++<80)appendChapters(READER_BATCH);
}
async function renderReader(){await loadAudio();document.querySelectorAll('body > #chapter-dock').forEach(e=>e.remove());let app=$('#app');const __initialChaptersHTML=__initialChapters();app.innerHTML=`<div class="rp-strip" id="rp-strip" aria-hidden="true"><span class="rp-strip-ch" id="rp-strip-ch"></span><b class="rp-strip-pct" id="rp-strip-pct">٠٪</b><span class="rp-strip-fill" id="rp-strip-fill"></span></div><div class="reader-shell"><a class="skip-to-text" href="#reader-content-start">تخطَّ إلى النص</a><button id="focus-exit" type="button" data-focus-exit hidden aria-label="خروج من وضع التركيز" data-tip="خروج من التركيز" title="خروج من وضع التركيز"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>خروج من التركيز</button><section class="reader-main"><div class="reader-bar"><a class="reader-back" href="${bookUrl(slug)}" aria-label="رجوع إلى صفحة الكتاب" title="رجوع">${ico('chevron_right')}</a><span class="reader-bar-main"><strong class="reader-bar-title">${esc(book.title)}</strong><small class="rb-chapter" id="rb-chapter"></small>${(catalog.find(x=>x.slug===slug)||{}).promise?`<small class="rb-promise">${esc((catalog.find(x=>x.slug===slug)||{}).promise)}</small>`:''}</span><span class="rb-pct" id="rb-pct" aria-live="off">٠٪</span>${Object.keys(audioMap||{}).length?`<button class="reader-bar-listen" type="button" data-listen-all aria-label="استمع للمقاطع المتاحة" title="استمع للمقاطع المتاحة">${ico('headphones')}</button>`:''}</div><div class="reader-toolbar"><div class="rt-seg" role="group" aria-label="أدوات القارئ"><button class="rt-cell" data-theme-cycle aria-label="المظهر: نهاري — يفتح لوحة المظاهر" title="الوضع" aria-live="polite"><span class="rt-ico">${ICONS.moon}</span><span class="rt-lbl">الوضع</span></button><button class="rt-cell" data-font="-" aria-label="تصغير الخط"><span class="rt-ico">${ICONS.aMinus}</span><span class="rt-lbl">الخط</span></button><button class="rt-cell" data-font="+" aria-label="تكبير الخط"><span class="rt-ico">${ICONS.aPlus}</span><span class="rt-lbl">الخط</span></button><button class="rt-cell" data-hl-mode aria-label="وضع التظليل" aria-pressed="${state.settings&&state.settings.hlMode?'true':'false'}"><span class="rt-ico">${ico('pencil')}</span><span class="rt-lbl">تظليل</span></button><button class="rt-cell rt-more" data-rt-more aria-label="المزيد من الأدوات" aria-haspopup="true" aria-expanded="false" aria-controls="rt-menu"><span class="rt-ico">${ico('menu')||'⋯'}</span><span class="rt-lbl">المزيد</span></button></div><span class="rt-readout" id="rt-readout" aria-live="polite"></span><div class="rt-menu" id="rt-menu" role="menu" hidden><button type="button" role="menuitem" data-bookmark-here aria-label="حفظ علامة عند موضع القراءة الحالي">${ico('bookmark')}علامة عند موضعي</button><button type="button" role="menuitem" data-book-search aria-label="بحث داخل هذا الكتاب">${ico('search')}بحث في هذا الكتاب</button><button type="button" role="menuitem" data-open-search aria-label="بحث في كل المكتبة">${ico('search')}بحث في الكتب</button><button type="button" role="menuitem" data-reader-toc aria-label="الفصول">${ICONS.list}الفصول</button><button type="button" role="menuitem" data-focus aria-label="وضع التركيز">${ICONS.focus||ico('book')}تركيز</button><button type="button" role="menuitem" data-last-pos aria-label="اذهب إلى آخر موضع محفوظ">${ico('rotate_ccw')}آخر موضع</button><button type="button" role="menuitem" data-leading="-" aria-label="تقليل تباعد النص">${ICONS.leadMinus}تباعد أقل</button><button type="button" role="menuitem" data-leading="+" aria-label="زيادة تباعد النص">${ICONS.leadPlus}تباعد أكثر</button><button type="button" role="menuitem" data-rt-reset aria-label="إعادة إعدادات القراءة للافتراضي">إعادة للافتراضي</button><button type="button" role="menuitem" data-rt-sheet aria-label="المزيد من إعدادات القراءة">⋯ إعدادات القراءة</button></div></div><div class="reader-content" id="reader-content-start" tabindex="-1">${(()=>{if(state.settings.hideAudioNote)return '';const __n=Object.keys(audioMap||{}).length;const __tot=book.chapters.reduce((a,c)=>a+c.blocks.length,0);const __txt=!__n?'الصوت قيد الإعداد لهذا الكتاب — النص كامل وجاهز للقراءة.':__n>=__tot?'الصوت متاح لكل مقاطع الكتاب — اضغط ▶ عند أي مقطع.':`الصوت متاح لـ ${arabic(__n)} من ${arabic(__tot)} مقطع — والباقي قيد الإعداد.`;return `<p class="reader-audio-note"><span>${__txt}</span><button type="button" class="note-x" data-dismiss-note aria-label="إغلاق الملاحظة">${ico('x')}</button></p>`})()}${__initialChaptersHTML}</div></section><aside class="reader-toc" id="reader-toc"><h2>فصول الكتاب</h2><a class="toc-back" href="${bookUrl(slug)}">رجوع لصفحة الكتاب</a>${book.chapters.map((c,i)=>`<a href="#${esc(c.id)}" data-toc-link="${esc(c.id)}">${arabic(i+1)}. ${esc(c.title)}</a>`).join('')}</aside></div><div class="selection-popover" id="selection-tools" hidden><span>احفظ التحديد:</span><button class="color-dot" data-highlight="gold" aria-label="ذهبي"></button><button class="color-dot blue" data-highlight="blue" aria-label="أزرق"></button><button class="color-dot green" data-highlight="green" aria-label="أخضر"></button><button class="button-quiet" data-note-selection>ملاحظة</button><button class="button-quiet" data-share-selection>بطاقة اقتباس</button></div><nav class="chapter-dock" id="chapter-dock" aria-label="التنقل بين الفصول"><button type="button" class="chd-btn" data-chdock="prev" aria-label="الفصل السابق"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg><span class="chd-label">السابق</span></button><span class="chd-mid"><small>الفصل</small><strong id="chd-title"></strong></span><button type="button" class="chd-btn" data-chdock="next" aria-label="الفصل التالي"><span class="chd-label">التالي</span><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button></nav><div class="hl-bar" id="hl-bar" hidden><span class="hl-bar-label">وضع التظليل — اضغط على الجملة</span><span class="hl-bar-dots"><button type="button" class="color-dot${(state.settings&&state.settings.hlColor)==='gold'?' active':''}" data-hl-color="gold" aria-label="ذهبي"></button><button type="button" class="color-dot blue${(state.settings&&state.settings.hlColor)==='blue'?' active':''}" data-hl-color="blue" aria-label="أزرق"></button><button type="button" class="color-dot green${(state.settings&&state.settings.hlColor)==='green'?' active':''}" data-hl-color="green" aria-label="أخضر"></button></span><button type="button" class="button-quiet hl-bar-done" data-hl-done>تم</button></div><div class="audio-dock" id="audio-dock" hidden><div class="dock-book"><div class="dock-cover" id="audio-cover" aria-hidden="true"></div><div class="dock-meta"><strong id="audio-title"></strong><small id="audio-label">مقطع صوتي</small><span class="dock-state" id="audio-state" aria-live="polite"></span></div></div><div class="dock-track"><output class="dock-tip" id="audio-tip" hidden></output><input class="audio-progress" type="range" min="0" max="1000" value="0" aria-label="موضع الاستماع في الفقرة" aria-valuetext=""><span class="dock-time"><span id="audio-cur">0:00</span> / <span id="audio-dur">0:00</span></span></div><div class="audio-dock-controls"><button class="dock-btn dock-desktop" data-audio-chapter="-1" aria-label="الفصل السابق" title="الفصل السابق">${ico('skip_back')}</button><button class="dock-btn" data-audio-prev aria-label="الفقرة السابقة" title="الفقرة السابقة">${ico('chevron_right')}</button><button class="dock-play" data-audio-toggle aria-label="تشغيل أو إيقاف">${ico('play')}</button><button class="dock-btn" data-audio-next aria-label="الفقرة التالية" title="الفقرة التالية">${ico('chevron_left')}</button><button class="dock-btn dock-desktop" data-audio-chapter="1" aria-label="الفصل التالي" title="الفصل التالي">${ico('skip_forward')}</button><button class="dock-return" data-audio-return aria-label="العودة إلى موضع الاستماع" title="العودة إلى موضع الاستماع" hidden>العودة للاستماع</button><button class="dock-speed" data-audio-speed aria-label="سرعة التشغيل" title="سرعة التشغيل">١×</button><button class="dock-btn" data-audio-sleep aria-label="مؤقت النوم" title="مؤقت النوم">${ico('bed')}</button><button class="dock-cancel-sleep" data-audio-sleep-cancel aria-label="إلغاء مؤقت النوم" title="إلغاء مؤقت النوم" hidden>×</button><label class="audio-toggle dock-desktop" title="متابعة النص"><input type="checkbox" id="follow-audio" checked><span>متابعة النص</span></label><button class="dock-close" data-audio-close aria-label="إغلاق المشغل" data-tip="إغلاق المشغل" title="إغلاق المشغل">${ico('x')}</button></div></div>`;applySettings();try{syncThemeButtons()}catch(e){};try{buildPaper()}catch(e){};try{initChapterLoader()}catch(e){};try{syncHlBar()}catch(e){};{const __cdk=document.getElementById('chapter-dock');if(__cdk)document.body.appendChild(__cdk)}try{history.scrollRestoration='manual'}catch(e){}const __hashGo=()=>{if(!location.hash)return;goToHash(decodeURIComponent(location.hash.slice(1)))};setTimeout(__hashGo,60);setTimeout(__hashGo,420);setTimeout(__hashGo,1200);
 const aud=$('#audio-engine');
 const setPlayIcon=()=>{const b=$('[data-audio-toggle]');if(b)b.innerHTML=aud.paused?ico('play'):ico('pause')};
 const __ap=$('.audio-progress');
 if(__ap){
  const tipEl=document.getElementById('audio-tip');
  const showTip=(v)=>{if(!tipEl)return;const {q,est}=queueTimes();if(!q.length)return;const pos=v*q.length,idx=Math.min(q.length-1,Math.floor(pos));const it=q[idx];let before=0;for(let k=0;k<idx;k++)before+=est[k];const at=before+est[idx]*(pos-idx);tipEl.hidden=false;tipEl.textContent='≈'+fmtTime(at)+' · '+it.title+' · فقرة '+arabic(it.pi+1)+' من '+arabic(it.pn)};
  __ap.addEventListener('input',e=>{const v=Number(e.target.value)/1000;showTip(v);player.pendingSlider=v});
  __ap.addEventListener('change',()=>{const t=document.getElementById('audio-tip');if(t)t.hidden=true;const v=player.pendingSlider;player.pendingSlider=null;if(v!=null)seekBook(v);saveListen()});
  __ap.addEventListener('pointerup',()=>{const t=document.getElementById('audio-tip');if(t)t.hidden=true});
 }
 aud.addEventListener('timeupdate',()=>{updateDock();const now=Date.now();if(aud.currentTime<0.2&&player.lastT>0.5)return;player.lastT=aud.currentTime;if(now-player.saveT>3000){player.saveT=now;saveListen()}});
 aud.addEventListener('seeked',()=>saveListen());
aud.addEventListener('loadedmetadata',()=>{if(player.pendingTime){try{aud.currentTime=Math.min(player.pendingTime,Math.max(0,(aud.duration||player.pendingTime)-0.25))}catch(e){}player.pendingTime=0;player.pendingSeek=0;player.resumeAt=0;updateDock()}else{applyPendingSeek()};if(player.pendingRate){aud.playbackRate=player.pendingRate;setSpeedLabel(player.pendingRate);player.pendingRate=0}updateDock()});
 aud.addEventListener('play',()=>{document.querySelectorAll('.reader-block.is-paused').forEach(x=>x.classList.remove('is-paused'));if(player.resumeAt>0.3&&(aud.currentTime||0)<0.3){try{aud.currentTime=Math.min(player.resumeAt,Math.max(0,(aud.duration||player.resumeAt)-0.2))}catch(e){}player.resumeAt=0}player.wantPlay=true;player.blocked=false;const d=document.getElementById('audio-dock');if(d)d.classList.remove('is-blocked');setPlayIcon();updateMediaSession();updateDock()});
 aud.addEventListener('pause',()=>{const __s=document.querySelector('.reader-block.is-speaking');if(__s&&!player.blocked)__s.classList.add('is-paused');if(!player.progPause&&!player.blocked)player.wantPlay=false;setPlayIcon();saveListen();updateDock()});
 aud.addEventListener('ended',()=>{setPlayIcon();if(player.mode==='book')advance(1);else saveListen()});
 setPlayIcon();initResumePrompt();if(new URLSearchParams(location.search).get('listen'))setTimeout(()=>startListen(),350);
 setTimeout(()=>{restorePosition();savePosition()},120);
 // P1-7: التمرير اليدوي بعيد عن موضع الاستماع = الخانة بتعكس الواقع + زر عودة
 {const chk=document.getElementById('follow-audio');let tick=0;
  const syncFollow=()=>{const on=document.querySelector('.reader-block.is-speaking');if(!on)return;const r=on.getBoundingClientRect();const away=r.bottom<40||r.top>innerHeight-40;
    if(chk&&chk.checked&&away){chk.checked=false}
    const rb=document.querySelector('[data-audio-return]');if(rb)rb.hidden=!(away&&!document.getElementById('audio-dock').hidden)};
  window.addEventListener('scroll',()=>{if(tick)return;tick=setTimeout(()=>{tick=0;syncFollow()},400)},{passive:true});
 }
 window.addEventListener('scroll',()=>{if(!window.__posTick){window.__posTick=setTimeout(()=>{window.__posTick=0;savePosition()},1200)}},{passive:true});
 window.addEventListener('pagehide',()=>{saveListen();savePosition();endSession()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){savePosition();endSession()}});
 ['scroll','pointerdown','keydown','touchstart'].forEach(ev=>window.addEventListener(ev,noteActivity,{passive:true}));
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('focus-mode')){toggleFocus(false);return}if((e.key==='f'||e.key==='F')&&!e.metaKey&&!e.ctrlKey&&!/input|textarea/i.test(document.activeElement.tagName)){toggleFocus()}});
 if(document.body.classList.contains('focus-mode')){document.addEventListener('mousemove',()=>{document.body.classList.add('focus-peek');clearTimeout(window.__peekT);window.__peekT=setTimeout(()=>document.body.classList.remove('focus-peek'),2200)})}
 if(innerWidth<=1023){
  document.body.classList.add('reader-immersive');
  let hideT=null;
  const showChrome=()=>{document.body.classList.add('chrome-visible');clearTimeout(hideT);hideT=setTimeout(()=>{document.body.classList.remove('chrome-visible');const sc=document.getElementById('sheet-scrim');if(window.scrollY>200&&!(sc&&!sc.hidden)&&!document.activeElement.closest?.('.reader-toolbar,.reader-bar,.app-header'))window.__readerChromeAway&&window.__readerChromeAway(true)},4200)};
  document.addEventListener('click',e=>{const blk=e.target.closest('.reader-block');if(blk&&!e.target.closest('button')){showChrome();window.__readerChromeAway&&window.__readerChromeAway(false)}},true);
 }
 // ===== P2-ب: إخفاء الكروم عند التمرير لأسفل وإرجاعه عند التمرير لأعلى =====
 {
  let __lastY=window.scrollY,__away=false,__raf=0,__armed=false;setTimeout(()=>{__armed=true},1600);
  const setAway=(v)=>{/* القرار: الهيدر وشريط الأدوات يفضلوا ظاهرين طول القراءة */ v=false;if(v===__away)return;__away=v;document.body.classList.remove('chrome-away')};
  window.__readerChromeAway=setAway;
  const inChrome=(el)=>!!(el&&el.closest&&el.closest('.app-header,.reader-bar,.reader-toolbar'));
  const onScroll=()=>{if(!__armed)return;if(__raf)return;__raf=requestAnimationFrame(()=>{__raf=0;const y=window.scrollY,dy=y-__lastY;__lastY=y;
   if(document.body.classList.contains('focus-mode')||y<120||dy<-8)return setAway(false);
   if(dy>8){if(inChrome(document.activeElement))return setAway(false);setAway(true)}})};
  window.addEventListener('scroll',onScroll,{passive:true});
  document.addEventListener('focusin',e=>{if(inChrome(e.target))setAway(false)});
  document.addEventListener('click',e=>{if(inChrome(e.target))setAway(false)});
  // إخفاء تلقائي بعد ما القراءة تسكن: مفيش سطر يفضل نصفه مغطّى بالشريط
  let __idle=0;
  const armIdle=()=>{clearTimeout(__idle);__idle=setTimeout(()=>{return;
    if(window.scrollY<200) return;
    if(document.body.classList.contains('focus-mode')) return;
    const sc=document.getElementById('sheet-scrim'); if(sc&&!sc.hidden) return;
    if(inChrome(document.activeElement)) return;
    setAway(true);
  },2400)};
  window.addEventListener('scroll',armIdle,{passive:true});
  document.addEventListener('pointerdown',e=>{
    if(!__away)return;
    if(e.target.closest&&e.target.closest('.reader-toolbar,.reader-bar,.app-header,#chapter-dock,.audio-dock,#sheet-scrim,#reader-toc'))return;
    setAway(false);
  },{passive:true});
  armIdle();
 }
 noteActivity();
 let start=Date.now();let lastSaved=Date.now();setInterval(()=>{if(document.visibilityState==='visible'){state.sessions[today()]=(state.sessions[today()]||0)+Math.max(0,Math.round((Date.now()-lastSaved)/1000));lastSaved=Date.now();const cur=book.chapters.find(ch=>document.getElementById(ch.id)?.getBoundingClientRect().bottom>150);let prog=readingPct()||0;const __prev=((state.progress[slug]||{}).progress)||0;state.progress[slug]={chapter:cur?.id||book.chapters[0].id,progress:Math.max(__prev,Math.max(0,Math.min(100,prog))),updated:Date.now()};save()}},30000);
 let __rbTick=false;
function __rbUpdate(){
  const v=Math.max(0,Math.min(1,Math.max(readingPct(),progressOf(slug))/100));
  const bar=$('.reading-progress span');if(bar)bar.style.transform=`scaleX(${v})`;
  const pct=$('#rb-pct');if(pct)pct.innerHTML=pctLabel(v*100);
  const __sf=$('#rp-strip-fill');if(__sf)__sf.style.width=(v*100).toFixed(2)+'%';
  const __sp=$('#rp-strip-pct');if(__sp)__sp.innerHTML=pctLabel(v*100);
  const lab=$('#rb-chapter');
  if(lab){
    const secs=document.querySelectorAll('.reader-chapter');
    let cur='';
    const __tb=document.querySelector('.reader-toolbar'),__rb=document.querySelector('.reader-bar');const __off=((__tb?__tb.getBoundingClientRect().height:0)+(__rb?__rb.getBoundingClientRect().height:0))||140;for(const sec of secs){const __h=sec.querySelector('.chapter-divider h2');if(__h&&__h.getBoundingClientRect().top<=__off+6)cur=__h.textContent||cur}
    if(!cur&&secs[0])cur=secs[0].querySelector('.chapter-divider h2')?.textContent||'';
    const __sch=$('#rp-strip-ch');if(__sch&&__sch.textContent!==cur)__sch.textContent=cur||'';
    const __cd=$('#chapter-dock');
    if(__cd){
      const secs2=document.querySelectorAll('.reader-chapter');
      let idx=-1;
      for(let i=0;i<secs2.length;i++){const h=secs2[i].querySelector('.chapter-divider h2');if(h&&h.getBoundingClientRect().top<=(__off+6))idx=i}
      if(idx<0)idx=0;
      __cd.dataset.idx=String(idx);try{syncPaperChapter(idx)}catch(e){}
      const tt=$('#chd-title'); if(tt) tt.textContent=book.chapters[idx]?book.chapters[idx].title:'';
      const pv=__cd.querySelector('[data-chdock="prev"]'), nx=__cd.querySelector('[data-chdock="next"]');
      if(pv) pv.disabled = idx<=0;
      if(nx) nx.disabled = idx>=book.chapters.length-1;
    }
    if(lab.textContent!==cur)lab.textContent=cur||'';
  }
  __rbTick=false;
}
window.addEventListener('scroll',()=>{if(!__rbTick){__rbTick=true;requestAnimationFrame(()=>{__rbTick=false;try{__rbUpdate()}catch(_){}})}},{passive:true});
window.addEventListener('load',()=>setTimeout(__rbUpdate,300));
setTimeout(()=>{try{__rbUpdate()}catch(e){}},700);
 const hash=decodeURIComponent(location.hash.slice(1));if(hash)setTimeout(()=>document.getElementById(hash)?.scrollIntoView(),200);const find=new URLSearchParams(location.search).get('find');if(find)setTimeout(()=>{document.querySelectorAll('.reader-block').forEach(el=>{const q=find;if(el.textContent.includes(q)){const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let n;while((n=walker.nextNode())){let i=n.nodeValue.indexOf(q);if(i>=0){const r=document.createRange();r.setStart(n,i);r.setEnd(n,i+q.length);const m=document.createElement('mark');m.className='search-hit';r.surroundContents(m);break}}}});document.querySelector('.search-hit')?.scrollIntoView({behavior:'smooth',block:'center'})},250);setupSearch();}
function toggleFocus(force){
  const on=force===undefined?!document.body.classList.contains('focus-mode'):!!force;
  document.body.classList.toggle('focus-mode',on);
  try{savePosition()}catch(e){}
  document.querySelectorAll('[data-focus]').forEach(b=>b.setAttribute('aria-pressed',String(on)));
  const x=document.getElementById('focus-exit');if(x)x.hidden=!on;
  if(on){toast('وضع التركيز — اضغط Escape للخروج')}
}
function applySettings(__opts){const __themeOnly=!!(__opts&&__opts.themeOnly);document.body.dataset.theme=state.settings.theme||'day';document.body.dataset.paper=(state.settings.paper||'grain');document.body.dataset.pageshadow=(state.settings.pageShadow?'on':'off');document.body.dataset.iconstyle=(state.settings.iconStyle||'1');if(__themeOnly){syncThemeEverywhere();return}const basePx=innerWidth<=1023?19:21;const px=Number(state.settings.sizePx)||basePx;if(state.settings.sizePx){document.documentElement.style.setProperty('--reader-size',`${px}px`)}else{document.documentElement.style.removeProperty('--reader-size')}document.querySelectorAll('[data-fontfamily]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.fontfamily===(state.settings.font||'amiri'))));
try{document.documentElement.style.setProperty('--reader-letter',((Number(state.settings.letterSpacing)||0)).toFixed(3)+'em');document.documentElement.style.setProperty('--reader-word',((Number(state.settings.wordSpacing)||0)).toFixed(3)+'em');document.documentElement.style.setProperty('--reader-pad',({narrow:'14px',medium:'24px',wide:'44px'}[state.settings.margin]||'24px'))}catch(e){}
const __ff={'amiri':'"Amiri", serif','scheherazade':'"Scheherazade New", "Amiri", serif','notoNaskh':'"Noto Naskh Arabic", "Amiri", serif','lateef':'"Lateef", "Amiri", serif','tajawal':'"Tajawal", sans-serif','cairo':'"Cairo", sans-serif'}[state.settings.font||'amiri']||'"Amiri", serif';document.documentElement.style.setProperty('--book',__ff);
document.documentElement.style.setProperty('--reader-leading',state.settings.leading||1.95);document.body.classList.remove('cols-2');const c=$('.reader-content');if(c){c.style.columns='1';c.style.maxWidth='620px';}document.querySelectorAll('[data-theme]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.theme===(state.settings.theme||'day'))));document.querySelectorAll('[data-width]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.width===(state.settings.width||'narrow'))));document.querySelectorAll('[data-columns]').forEach(b=>b.setAttribute('aria-pressed',String(String(b.dataset.columns)===String(state.settings.columns||1))));syncThemeEverywhere();const __rs=$('#rts-size');if(__rs)__rs.textContent=arabic(px);const __rl=$('#rts-lead');if(__rl)__rl.textContent=arabic(Number((Number(state.settings.leading)||1.95).toFixed(2)));const __pv=document.querySelector('.rts-preview-text');if(__pv){const __ref=document.querySelector('.reader-block[data-type="t"]')||document.querySelector('.reader-block');if(__ref){const __cs=getComputedStyle(__ref);__pv.style.fontSize=__cs.fontSize;__pv.style.lineHeight=__cs.lineHeight;}}const ro=$('#rt-readout');if(ro){const __rf=document.querySelector('.reader-block[data-type="t"]')||document.querySelector('.reader-block');const __shown=state.settings.sizePx?px:(__rf?Math.round(parseFloat(getComputedStyle(__rf).fontSize)):px);ro.textContent=`${arabic(__shown)} بكسل · تباعد ${arabic(Number((Number(state.settings.leading)||1.95).toFixed(2)))}`}document.querySelectorAll('.reader-toolbar [aria-pressed]').forEach(b=>{});}
function pageRelated(links){return `<nav class="page-related" aria-label="روابط مرتبطة">${links.map(([label,href])=>`<a class="related-chip" href="${href}">${label}</a>`).join('')}</nav>`}
function renderAbout(){const app=$('#app');app.innerHTML=`<div class="page-intro"><span class="eyebrow">عن السلسلة</span><h1>شروح وتيسير</h1><p>مكتبة بنيان تقدّم كتبًا إسلامية بنصّها الأصلي محفوظًا، وبشرح ميسّر حوله حيث وُجد. الشرح الآن في كتابين من ${arabic(catalog.length)}: بداية الهداية والأربعين النووية، والباقي متون ونصوص أصلية بلا شرح — وبطاقة كل كتاب تقول أيّها هو قبل أن تفتحه.</p></div>
 <div class="about-grid">
  <section class="about-card"><h2>كيف نعمل</h2><p>نأخذ نصّ الكتاب من طبعة مذكورة بالاسم، ونضع كلام المؤلف في إطاره الخاص كما هو. وحيث كتبنا شرحًا نضعه خارج إطار المؤلف يوضّح الغريب وييسّر المعنى. أما المتون والنصوص التي لم يُكتب لها شرح بعد فنعرضها كنصّها فقط، ولا نسمّيها مشروحة.</p></section>
  <section class="about-card"><h2>الأمانة في النقل</h2><p>لا نغيّر في كلام المؤلف، ولا نخلط الشرح بالنص. في الكتب المشروحة يقول سطر الإسناد: «شرح وتيسير من إعداد بنيان، والنص الأصلي لصاحبه». وفي المتون والنصوص يقول: «نصٌّ أصلي بلا شرح ولا إضافة، منقول عن نسخة مطبوعة». ولكل كتاب صفحة تقول أيّ الاثنين هو.</p></section>
  <section class="about-card"><h2>القراءة والصوت</h2><p>قارئ واحد لكل الكتب: حجم خط، تباعد، سبعة أوضاع للمظهر، تظليل وملاحظات محفوظة على جهازك، وقارئ مجرَّب على شاشة ٣٦٠px و٣٩٠px وعلى سطح المكتب. الصوت تجريبي وجزئي: متاح لـ ١٩ مقطعًا من ٧١٨ في بداية الهداية وحدها، والباقي قيد الإعداد.</p></section>
  <section class="about-card" id="review"><h2>من راجع هذا الشرح؟</h2><p>المراجعة العلمية لكل كتاب قيد التعيين حتى الآن: لا نعرض اسمًا لم يراجع. ما نضمنه الآن: النص الأصلي محفوظ كما في الطبعة المذكورة في صفحة الكتاب، وكلام المؤلف في إطاره الخاص، وإحالات الصفحات كما في المطبوع.</p><p>عند تعيين مراجع لكل كتاب سيُذكر اسمه وتاريخ مراجعته في صفحة الكتاب نفسها.</p></section>
  <section class="about-card"><h2>المصادر</h2><p>مصادر النصوص والصور والأغلفة موثّقة في صفحة مستقلة.</p><a class="button-secondary" href="${base}credits.html">صفحة المصادر</a></section>
 </div>${pageRelated([['ابدأ ببداية الهداية',readUrl('bidaya')],['تصفّح المكتبة',base],['مصادر الصور',base+'credits.html']])}`;
 ensureCrumbs('شروح وتيسير');}
function ensureCrumbs(label){const app=$('#app');if(!app||app.querySelector('.crumbs'))return;const names={personal:'مكتبتي',stats:'إحصائياتي',highlights:'تظليلاتي',bookmarks:'علاماتي',about:'شروح وتيسير'};const name=label||names[page];if(!name||page==='library')return;app.insertAdjacentHTML('afterbegin',`<nav class="crumbs"><a href="${base}">المكتبة</a><span>›</span><span>${esc(name)}</span></nav>`)}
function applyLibTab(k){k=k||'all';if(['all','reading','want','done','fav'].indexOf(k)<0)k='all';document.querySelectorAll('[data-libtab]').forEach(function(b){var on=b.getAttribute('data-libtab')===k;b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-selected',String(on))});document.querySelectorAll('[data-panel]').forEach(function(p){p.hidden=k!=='all'&&p.getAttribute('data-panel')!==k})}
function wireLibTools(){var f=$('#lib-filter'),so=$('#lib-sort');
 if(f)f.addEventListener('input',function(){var q=f.value.trim();document.querySelectorAll('.personal-grid .mini-row,.personal-grid .recent-row,.personal-grid .mini-book,.personal-grid .collection-card').forEach(function(r){r.hidden=!!q&&r.textContent.indexOf(q)<0})});
 if(so)so.addEventListener('change',function(){var mode=so.value;var lists=document.querySelectorAll('.recent-list,.personal-grid .mini-book-grid,.personal-grid .bento-card');
  if(mode==='title'){lists.forEach(function(l){var kids=[].slice.call(l.children).filter(function(c){return c.classList&&(c.classList.contains('mini-row')||c.classList.contains('recent-row')||c.classList.contains('mini-book'))});if(kids.length>1){kids.sort(function(x,y){return x.textContent.trim().localeCompare(y.textContent.trim(),'ar')}).forEach(function(c){l.appendChild(c)})}})}
  else{renderPersonal();try{applyLibTab(new URLSearchParams(location.search).get('tab')||'all')}catch(e){}}});}
window.addEventListener('popstate',function(){if(document.querySelector('[data-libtab]'))applyLibTab(new URLSearchParams(location.search).get('tab')||'all')});
function renderPersonal(){
 const app=$('#app'),groups=state.collections||[];
 const pctOf=b=>Math.round((state.progress[b.slug]||{}).progress||0);
 const started=b=>state.status[b.slug]==='reading'||pctOf(b)>0||(((state.positions[b.slug]||{}).pct)||0)>0;
 const reading=catalog.filter(b=>started(b)&&state.status[b.slug]!=='done');
 const want=catalog.filter(b=>state.status[b.slug]==='want');
 const done=catalog.filter(b=>state.status[b.slug]==='done'||state.completed.includes(b.slug));
 const fav=catalog.filter(b=>state.favorites.includes(b.slug));
 const recent=(state.recent||[]).filter(r=>r.slug&&catalog.some(b=>b.slug===r.slug));
 const suggest=catalog.find(b=>!started(b)&&!state.completed.includes(b.slug))||catalog[0];
 const minsMonth=minutesThisMonth(),goalMonth=Math.max(1,state.goal||30),goalPct=Math.min(100,Math.round(minsMonth/goalMonth*100));
 const count=n=>`<span class="tab-count">(${arabic(n)})</span>`;
 const emptyBlock=o=>`<div class="empty-block"><span class="empty-ico" aria-hidden="true">${ico(o.icon)}</span><strong>${o.title}</strong><p>${o.text}</p>${o.actions&&o.actions.length?`<div class="empty-actions">${o.actions.map(a=>`<a class="${a.primary?'button-primary':'button-secondary'}" href="${a.href}">${a.label}</a>`).join('')}</div>`:''}</div>`;
 const startCard=b=>b?`<div class="suggest-row"><a class="suggest-cover" href="${bookUrl(b.slug)}" aria-hidden="true" tabindex="-1">${cover(b)}</a><div class="suggest-copy"><small>ابدأ به</small><strong>${esc(b.title)}</strong><span>${esc(b.author||'')}</span><a class="button-primary" href="${readUrl(b.slug)}">ابدأ القراءة</a></div></div>`:'';
 app.innerHTML=`<div class="page-intro personal-intro"><span class="eyebrow">مساحتك الخاصة</span><h1>مكتبتي</h1><p>حالتك ومجموعاتك محفوظة في هذا المتصفح فقط.</p><ul class="intro-stats"><li><b>${arabic(reading.length)}</b> قيد القراءة</li><li><b>${arabic(done.length)}</b> مكتمل</li><li><b>${arabic(fav.length)}</b> في المفضلة</li></ul><div class="mobile-goal"><div class="mg-head"><span>هدف الشهر</span><b>${pctLabel(goalPct)}</b></div><div class="mg-bar"><i style="width:${goalPct}%"></i></div><small>${arabic(Math.round(minsMonth))} من ${arabic(goalMonth)} دقيقة</small></div></div>
 <div class="tabbar-row"><div class="segmented lib-seg" role="tablist" aria-label="أقسام مكتبتي"><button role="tab" data-libtab="all" aria-pressed="true" aria-selected="true">الكل</button><button role="tab" data-libtab="reading" aria-pressed="false" aria-selected="false">أقرأه ${count(reading.length)}</button><button role="tab" data-libtab="want" aria-pressed="false" aria-selected="false">أريد قراءته ${count(want.length)}</button><button role="tab" data-libtab="done" aria-pressed="false" aria-selected="false">أنهيته ${count(done.length)}</button><button role="tab" data-libtab="fav" aria-pressed="false" aria-selected="false">المفضلة ${count(fav.length)}</button></div></div>
 <div class="lib-tools"><label class="lib-search">${ico('search')}<input id="lib-filter" type="search" placeholder="ابحث في مكتبتي" aria-label="ابحث في مكتبتي" autocomplete="off"></label><label class="lib-sort"><span>الترتيب</span><select id="lib-sort" aria-label="ترتيب القوائم"><option value="recent">الأحدث</option><option value="title">أبجديًا</option></select></label></div>
 <div class="bento-grid personal-grid">
  <section class="bento-card bento-wide" data-panel="reading"><span class="eyebrow">أقرأه حاليًا</span><h2 class="card-h2">ما بين يديك الآن</h2><div class="mini-book-grid">${reading.map(bookCard).join('')||emptyBlock({icon:'book',title:'لا كتاب قيد القراءة',text:'اختر كتابًا وابدأ من أي فصل؛ سيظهر هنا مع نسبة ما قرأته.',actions:[{label:'تصفّح المكتبة',href:base,primary:true},{label:'تابع القراءة',href:recent.length?readUrl(recent[0].slug):base}]})}${reading.length?'':startCard(suggest)}</div></section>
  <section class="bento-card" data-panel="want"><span class="eyebrow">أريد قراءته</span><h2 class="card-h2">قائمة الانتظار</h2>${want.map(b=>`<a class="mini-row" href="${bookUrl(b.slug)}">${esc(b.title)}</a>`).join('')||emptyBlock({icon:'bookmark',title:'القائمة فارغة',text:'من صفحة أي كتاب اضغط «أريد قراءته» ليُحفظ هنا.',actions:[{label:'تصفّح المكتبة',href:base}]})}</section>
  <section class="bento-card" data-panel="done"><span class="eyebrow">أنهيته</span><h2 class="card-h2">كتب أتممتها</h2>${done.map(b=>`<a class="mini-row" href="${bookUrl(b.slug)}">${esc(b.title)}</a>`).join('')||emptyBlock({icon:'check',title:'لم تُنهِ كتابًا بعد',text:'عند إتمام آخر فصل ينتقل الكتاب إلى هنا تلقائيًا.',actions:[{label:'تابع القراءة',href:recent.length?readUrl(recent[0].slug):base}]})}</section>
  <div class="personal-divider" data-panel="all"><span>مساحتك وأدواتك</span></div>
  <section class="bento-card bento-wide" data-panel="all"><div class="section-inline"><div><span class="eyebrow">مجموعاتك</span><h2 class="card-h2">رتّب كتبك كما تحب</h2></div><button class="button-primary" data-create-collection>مجموعة جديدة</button></div><div class="collection-grid">${groups.map((g,i)=>`<div class="collection-card"><h3>${esc(g.name)}</h3><small>${arabic(g.books.length)} كتاب</small><div>${g.books.map(s=>esc(catalog.find(b=>b.slug===s)?.title||s)).join('، ')||'أضف كتبًا من صفحة الكتاب'}</div><button class="button-quiet" data-add-to-collection="${i}">إضافة كتاب</button></div>`).join('')||emptyBlock({icon:'layout_grid',title:'لا مجموعات بعد',text:'اجمع كتبًا في مجموعة واحدة، مثل «كتب التزكية» أو «قراءات الشهر».',actions:[{label:'أنشئ مجموعتك الأولى',href:'#new-collection',primary:true}]})}</div></section>
  <section class="bento-card bento-wide" data-panel="all"><span class="eyebrow">آخر المواضع</span><h2 class="card-h2">عد إلى حيث توقفت</h2><div class="recent-list">${recent.map(r=>{const b=catalog.find(x=>x.slug===r.slug)||{};const p=progressOf(r.slug);const chTitle=((b.chapters||[]).find(c=>c.id===r.ch)||{}).title||'';return `<a class="recent-row" href="${readUrl(r.slug)}${r.block?'#'+encodeURIComponent(r.block):''}"><span class="recent-thumb">${cover(b)}</span><span class="recent-copy"><strong>${esc(b.title||r.slug)}</strong><small>${chTitle?esc(chTitle):'بداية الكتاب'}${p>0?` · ${pctLabel(p)}`:' · لم تبدأ بعد'}</small><span class="recent-bar"><i style="width:${Math.max(2,p)}%"></i></span></span><span class="recent-go">${ico('chevron_left')}</span></a>`}).join('')||emptyBlock({icon:'clock',title:'لم تفتح كتابًا بعد',text:'سيُحفظ موضعك تلقائيًا بمجرد أن تبدأ القراءة.',actions:[{label:'ابدأ ببداية الهداية',href:suggest?readUrl(suggest.slug):base,primary:true}]})}</div></section>
  <section class="bento-card" data-panel="fav"><span class="eyebrow">المفضلة</span><h2 class="card-h2">كتب تحبها</h2>${fav.map(b=>`<a class="mini-row" href="${bookUrl(b.slug)}">${esc(b.title)}</a>`).join('')||emptyBlock({icon:'heart',title:'لا مفضلة بعد',text:'اضغط القلب على أي كتاب في المكتبة ليظهر هنا.',actions:[{label:'تصفّح المكتبة',href:base}]})}</section>
  <section class="bento-card" data-panel="all"><span class="eyebrow">علاماتك المرجعية</span><h2 class="card-h2">فصول محفوظة</h2>${state.bookmarks.map(x=>`<a class="mini-row" href="${readUrl(x.book)}#${encodeURIComponent(x.chapter)}">${esc(catalog.find(b=>b.slug===x.book)?.title||'كتاب')} · ${esc(x.title||x.chapter)}</a>`).join('')||emptyBlock({icon:'bookmark',title:'لا علامات بعد',text:'من القارئ اضغط أيقونة العلامة بجانب أي فقرة لتحفظ موضعك.',actions:[{label:'اذهب إلى القارئ',href:recent.length?readUrl(recent[0].slug):base}]})}</section>
 </div>`;
 applyLibTab((function(){try{return new URLSearchParams(location.search).get('tab')}catch(e){return 'all'}})());
 wireLibTools();
}
function renderStats(){const rng=window.__statsRange||30;const days=Array.from({length:rng},(_,i)=>{let d=new Date();d.setDate(d.getDate()-(rng-1-i));let k=localDay(d);return {key:k,label:new Intl.DateTimeFormat('ar',{day:'numeric'}).format(d),value:Math.floor((state.sessions[k]||0)/60)}});let mins=minutesThisMonth();let streak=streakDays();let done=completedCount();const goal=Math.max(1,state.goal||30);const pct=goalPct(mins,goal);const cats={};catalog.forEach(b=>{const c=b.category||'عام';cats[c]=(cats[c]||0)+1});const catItems=Object.entries(cats).map(([k,v])=>({k,v,c:(CATS[k]||{}).c||P.blue}));
$('#app').innerHTML=`<div class="page-intro"><span class="eyebrow">قراءة حقيقية من جهازك</span><h1>إحصائياتي</h1><p>الأرقام تبدأ بالتسجيل أثناء القراءة على هذا المتصفح، ولا تُرسل إلى خادم.</p></div>
<div class="tabbar-row"><div class="segmented" role="group" aria-label="مدى الرسم"><button data-range="7" aria-pressed="${rng===7}">أسبوع</button><button data-range="30" aria-pressed="${rng===30}">شهر</button><button data-range="90" aria-pressed="${rng===90}">سنة</button></div></div>
<div class="goals-block"><div class="section-inline"><div><span class="eyebrow">أهدافي</span><h2>أهداف القراءة</h2></div></div><div class="bento-grid goals-grid">
 <div class="bento-card goal-card"><span class="ico-circle blue">${ico('clock')}</span><span class="eyebrow">يومي</span><div class="goal-flex">${ringSVG(goalPct(todayMinutes(),state.goals.day))}<div><strong class="big-number">${arabic(todayMinutes())} <small>/ ${arabic(state.goals.day)} دقيقة</small></strong><p class="goal-remain">${todayMinutes()>=state.goals.day?'تم':'بقي '+arabic(state.goals.day-todayMinutes())+' دقيقة'}</p><label class="goal-edit">تعديل<input type="number" min="1" max="600" value="${state.goals.day}" data-goal="day" aria-label="الهدف اليومي بالدقائق"></label></div></div></div>
 <div class="bento-card goal-card"><span class="ico-circle green">${ico('check')}</span><span class="eyebrow">أسبوعي — أيام بلغت فيها هدفك اليومي</span><div class="goal-flex">${ringSVG(goalPct(weekDaysRead(),state.goals.week))}<div><strong class="big-number">${arabic(weekDaysRead())} <small>/ ${state.goals.week===1?'يوم واحد':state.goals.week===2?'يومان':state.goals.week<=10?arabic(state.goals.week)+' أيام':arabic(state.goals.week)+' يومًا'}</small></strong><p class="goal-remain">${weekDaysRead()>=state.goals.week?'تم':'بقي '+arabic(state.goals.week-weekDaysRead())+' يوم'}</p><label class="goal-edit">تعديل<input type="number" min="1" max="7" value="${state.goals.week}" data-goal="week" aria-label="الهدف الأسبوعي بالأيام"></label></div></div></div>
 <div class="bento-card goal-card"><span class="ico-circle purple">${ico('book')}</span><span class="eyebrow">شهري</span><div class="goal-flex">${ringSVG(goalPct(done,state.goals.month))}<div><strong class="big-number">${arabic(done)} <small>/ ${arabic(state.goals.month)} كتاب</small></strong><p class="goal-remain">${done>=state.goals.month?'تم':'بقي '+arabic(Math.max(0,state.goals.month-done))+' كتاب'}</p><label class="goal-edit">تعديل<input type="number" min="1" max="50" value="${state.goals.month}" data-goal="month" aria-label="الهدف الشهري بالكتب"></label></div></div></div>
 <div class="bento-card"><span class="ico-circle amber">${ico('flame')}</span><span class="eyebrow">أفضل سلسلة</span><strong class="big-number">${arabic(Math.max(state.bestStreak||0,streak))} <small>يوم</small></strong><small>أطول سلسلة أيام متتابعة بتحقيق الهدف اليومي</small></div>
</div></div>
<div class="bento-grid stats-grid">
 <div class="bento-card stat-feature"><span class="ico-circle blue">${ico('clock')}</span><span class="eyebrow">وقت القراءة المسجّل</span><strong class="big-number"><span data-count="${mins}">${arabic(mins)}</span> <small>دقيقة</small></strong><p>تُحسب دقائق هذا الشهر من القراءة المسجلة على هذا الجهاز.</p></div>
 <div class="bento-card"><span class="ico-circle green">${ico('check')}</span><span class="eyebrow">كتب أنهيتها</span><strong class="big-number"><span data-count="${done}">${arabic(done)}</span></strong><small>من الكتب المسجلة في مكتبتك</small></div>
 <div class="bento-card"><span class="ico-circle amber">${ico('flame')}</span><span class="eyebrow">سلسلة القراءة</span><strong class="big-number"><span data-count="${streak}">${arabic(streak)}</span> <small>يوم</small></strong><small>أيام متتابعة فيها قراءة مسجّلة (دقيقة على الأقل)</small></div>
 <div class="bento-card goal-card"><span class="ico-circle purple">${ico('gauge')}</span><span class="eyebrow">هدف الشهر</span><div class="goal-flex">${ringSVG(pct)}<div><strong class="big-number">${arabic(mins)} <small>/ ${arabic(goal)} دقيقة</small></strong><button class="button-quiet" data-set-goal>تعديل الهدف</button></div></div></div>
 <div class="bento-card chart-card bento-wide"><div class="section-inline"><div><span class="eyebrow">${rng===7?'آخر ٧ أيام':rng===30?'آخر ٣٠ يومًا':'آخر ٩٠ يومًا'}</span><h2>دقائق القراءة اليومية</h2></div></div><canvas id="reading-chart" height="220" aria-label="رسم دقائق القراءة اليومية"></canvas></div>
 <div class="bento-card bento-wide"><span class="eyebrow">آخر ٣ أشهر</span><h2>خريطة أيام القراءة</h2>${heatmapSVG()}<div class="heat-legend"><span>أقل</span><i></i><i></i><i></i><i></i><span>أكثر</span></div></div>
 <div class="bento-card"><span class="eyebrow">شهريًا</span><h2>دقائق القراءة</h2>${barsSVG()}</div>
 <div class="bento-card"><span class="eyebrow">التصنيفات</span><h2>توزيع المكتبة</h2><div class="donut-wrap">${donutSVG(catItems)}<ul class="legend">${catItems.map(x=>`<li><i style="background:${x.c}"></i>${esc(x.k)} <b>${arabic(x.v)}</b></li>`).join('')}</ul></div></div>
</div>`;drawChart(days);}
function renderBookmarks(){const items=(state.bookmarks||[]).slice().sort((a,b)=>(b.at||0)-(a.at||0));$('#app').innerHTML=`<div class="page-intro"><span class="eyebrow">محفوظاتك</span><h1>علاماتي</h1><p>علامة على أي فقرة، ترجعك لنفس الموضع في الكتاب.</p></div><div class="bento-grid"><section class="bento-card bento-wide"><div class="section-inline"><div><span class="eyebrow">${arabic(items.length)} علامة</span><h2>آخر العلامات</h2></div></div><div class="recent-list">${items.map(b=>`<div class="recent-row-wrap"><a class="recent-row" href="${readUrl(b.book)}#${encodeURIComponent(b.block||'')}"><span class="ico-circle blue">${ico('bookmark')}</span><span class="recent-copy"><strong>${esc(catalog.find(x=>x.slug===b.book)?.title||b.book)}</strong><small>${esc(b.quote||b.title||'')}</small></span></a><button class="button-quiet bm-del" data-del-bm="${esc(b.id)}" aria-label="حذف العلامة" title="حذف العلامة">${ico('trash_2')}</button></div>`).join('')||'<p class="empty-state">لا توجد علامات بعد. من القارئ اضغط أيقونة العلامة بجانب أي فقرة.</p>'}</div>${items.length?'':pageRelated([['ابدأ ببداية الهداية',readUrl('bidaya')],['تصفّح المكتبة',base]])}</section></div>`}
function highlightsText(){
  const items=state.highlights||[];
  return items.map((h,i)=>{
    const bt=catalog.find(b=>b.slug===h.book)?.title||h.book;
    const ch=(h.chapterTitle||h.chapter||'').toString();
    const pg=h.page?` · ص ${h.page}`:'';
    return `${i+1}) «${h.quote||''}»\n   — ${bt}${ch?' · '+ch:''}${pg}`;
  }).join('\n\n');
}
function renderHighlights(){const items=state.highlights||[];$('#app').innerHTML=`<div class="page-intro"><span class="eyebrow">محفوظاتك</span><h1>تظليلاتي وملاحظاتي</h1><p>كل عنصر يعيدك إلى موضعه في الكتاب.</p><div class="hl-actions"><button class="button-secondary" type="button" data-copy-highlights ${items.length?'':'disabled'}>انسخ كل التظليلات كنص</button><button class="button-secondary" type="button" data-export-highlights ${items.length?'':'disabled'}>${ico('download')}تصدير ملف نصي</button></div></div><div class="bento-grid highlight-grid">${items.map(h=>`<article class="bento-card saved-item"><div class="saved-color ${esc(h.color||'gold')}"></div><blockquote>${esc(h.quote)}</blockquote>${h.note?`<p>${esc(h.note)}</p>`:''}<small>${esc(catalog.find(b=>b.slug===h.book)?.title||h.book)} · ${esc(h.chapterTitle||'')}</small><div class="card-actions"><a class="button-primary" href="${readUrl(h.book)}#${encodeURIComponent(h.block)}">اذهب إلى الموضع</a><button class="button-quiet" data-delete-highlight="${esc(h.id)}">حذف</button></div></article>`).join('')||'<div class="empty-state">لا توجد تظليلات أو ملاحظات محفوظة بعد. حدّد نصًا أثناء القراءة لإضافتها.</div>'}</div>${items.length?'':pageRelated([['ابدأ ببداية الهداية',readUrl('bidaya')],['تصفّح المكتبة',base]])}`;}
const searchCache=new Map();
const AR_DIAC=/[\u064B-\u0652\u0670\u0640\u06D6-\u06ED]/;
function arNorm(str){
  const src=String(str||''),out=[],map=[];
  for(let i=0;i<src.length;i++){const ch=src[i];if(AR_DIAC.test(ch))continue;
    let c=ch;if(c==='أ'||c==='إ'||c==='آ')c='ا';else if(c==='ى')c='ي';else if(c==='ة')c='ه';
    out.push(c);map.push(i)}
  return {n:out.join(''),map};
}
async function searchBooks(q,onTick){
 // بحث عباري: العبارة الكاملة أولًا، ثم كل الكلمات، ثم جزء من الكلمات
 const qn=arNorm(q).n.trim();
 const words=qn.split(/\s+/).filter(w=>w.length>1);
 const results=[]; const seen=new Set();
 const push=(r)=>{const k=r.b.slug+'|'+(r.block?arNorm(r.snip||'').n.slice(0,120):'title'); if(seen.has(k))return; seen.add(k); results.push(r)};
 const countWords=(hay)=>words.reduce((n,w)=>n+(hay.includes(w)?1:0),0);
 let __scanned=0;
 for(const b of catalog){
  __scanned++;if(onTick)try{onTick(__scanned,catalog.length)}catch(_){}
  const hay=arNorm(`${b.title||''} ${b.author||''} ${b.description||''}`).n;
  if(hay.includes(qn)) push({b,ch:{title:'صفحة الكتاب'},block:'',score:100,href:`${base}books/${b.slug}/`,snip:`${b.title} — ${b.author||''}${b.description?' · '+b.description.slice(0,90):''}`});
  if(b.sample)continue;
  let data=searchCache.get(b.slug);
  if(!data){try{data=b.slug===slug&&book?book:await(await fetch(`${base}books/${b.slug}/book.json`)).json();searchCache.set(b.slug,data)}catch{continue}}
  for(const ch of (data.chapters||[])){
   for(const block of ch.blocks){
    const txt=block.text||'';
    const nm=block.__n||(block.__n=arNorm(txt));
    const exact=nm.n.indexOf(qn);
    let score=0, ix=exact, span=qn.length;
    if(exact>=0) score=90;
    else {
      const hitWords=countWords(nm.n);
      const STOP=new Set(['وإنما','إنما','ومن','وما','ما','من','في','على','إلى','عن','أن','إن','ثم','قد','كان','لا','هو','هي','هذا','هذه','ذلك','التي','الذي','لكل','كل','بين','بعد','قبل','حتى','إذا','كما','عند','غير','سوى','أو','و','ف','ب','ل','امرئ','امرئ'].map(x=>arNorm(x).n));
      const strong=words.some(w=>w.length>=4 && !STOP.has(w) && nm.n.includes(w));
      if(words.length>1 && hitWords===words.length) score=60;
      else if(hitWords>=Math.max(2,Math.ceil(words.length*0.6)) && (strong || hitWords>=3)) score=30;
      if(score>0){
        // امتداد واحد متصل فقط: أطول لفظ من العبارة، حتى يبقى النص مقروءًا بترتيبه
        let best=null;
        for(const w of words){const j=nm.n.indexOf(w); if(j>=0 && (!best||w.length>best.len)) best={j,len:w.length}}
        if(best){ix=best.j; span=best.len}
      }
    }
    if(score>0 && ix>=0){
      const oi=nm.map[ix];
      const oEnd=nm.map[Math.min(nm.map.length-1,ix+Math.max(span,1)-1)]+1;
      let st=Math.max(0,oi-45);
      if(st>0){const sp=txt.indexOf(' ',st);if(sp>-1&&sp<oi)st=sp+1}
      const end=Math.min(txt.length,oEnd+75);
      const snip=txt.slice(st,end);
      const hl={pre:txt.slice(st,oi),hit:txt.slice(oi,Math.min(txt.length,oEnd)),post:txt.slice(Math.min(txt.length,oEnd),end)};
      push({b,ch,block:block.id,score,snip,hl});
    }
    if(results.length>=40)break;
   }
   if(results.length>=40)break;
  }
  if(results.length>=40)break;
 }
 results.sort((a,b)=>(b.score-a.score)||a.b.title.localeCompare(b.b.title,'ar'));
 return results;
}
function markPhrase(text,q){
 const words=arNorm(q).n.split(/\s+/).filter(w=>w.length>1);
 if(!words.length)return esc(text);
 let out=esc(text);
 for(const w of words){
  const re=new RegExp('('+w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+')','g');
  out=out.replace(re,'<mark>$1</mark>');
 }
 return out;
}
function resultRows(list,q,opts){
 opts=opts||{};
 if(!list.length)return '<p class="sheet-hint">لم يُعثر على نتيجة مطابقة.</p>';
 const rowHTML=x=>{const body=x.hl?`${esc(x.hl.pre)}<mark>${esc(x.hl.hit)}</mark>${esc(x.hl.post)}`:esc(x.snip);
  return `<a class="sheet-result" href="${x.href||`${readUrl(x.b.slug)}?find=${encodeURIComponent(q)}#${encodeURIComponent(x.block||'')}`}"><strong>${esc(x.b.title)} · ${esc(x.ch.title)}</strong><small>${body}</small></a>`};
 const exact=list.filter(x=>x.score>=90), all=list.filter(x=>x.score>=60&&x.score<90), near=list.filter(x=>x.score<60);
 const total=list.length;
 const totalLabel=total>=40?`أكثر من ${arabic(40)} نتيجة`:`${arabic(total)} نتيجة`;
 const head=`<p class="sheet-count">${totalLabel}${exact.length?` — ${arabic(exact.length)} مطابقة للعبارة كما هي`:''}${opts.max&&total>opts.max?` · نعرض ${arabic(opts.max)}`:''}</p>`;
 if(opts.max){return head+list.slice(0,opts.max).map(rowHTML).join('')}
 let body='';
 if(exact.length)body+=exact.map(rowHTML).join('');
 if(all.length)body+=`<p class="sheet-count sheet-count--sub">${arabic(all.length)} تحتوي كل الكلمات</p>`+all.map(rowHTML).join('');
 if(near.length)body+=`<details class="sheet-near"><summary>نتائج قريبة — ${arabic(near.length)}</summary>${near.map(rowHTML).join('')}</details>`;
 return head+body;
}
function openSearchSheet(initial){
 const q0=String(initial||'').trim()||searchQueryGet();
 const body=`<div class="sheet-head"><strong>ابحث في المكتبة</strong><button class="sheet-x" data-sheet-close aria-label="إغلاق" data-tip="إغلاق" title="إغلاق">${ico('x')}</button></div>
  <div class="sheet-search"><span class="sheet-search-ico">${ico('search')}</span><input id="sheet-q" type="search" autocomplete="off" value="${esc(q0)}" placeholder="ابحث في نصوص الكتب…" aria-label="ابحث في نصوص الكتب"></div>
  <div class="sheet-results" id="sheet-results"><p class="sheet-hint">اكتب حرفين على الأقل للبحث في كل الكتب.</p></div>`;
 sheetOpen('search',body,sc=>{
  const input=sc.querySelector('#sheet-q'),out=sc.querySelector('#sheet-results');
  let t=null,seq=0;
  const run=async()=>{
   const q=input.value.trim();searchQuerySet(q);
   if(q.length<2){out.innerHTML='<p class="sheet-hint">اكتب حرفين على الأقل للبحث في كل الكتب.</p>';return}
   const my=++seq;out.innerHTML='<p class="sheet-hint">جارٍ البحث…</p>';
   const r=await searchBooks(q,(d,t)=>{if(my===seq)out.innerHTML='<p class="sheet-hint">جارٍ البحث… '+arabic(d)+' من '+arabic(t)+'</p>'});if(my!==seq)return;out.innerHTML=resultRows(r,q);
  };
  input.addEventListener('input',()=>{clearTimeout(t);t=setTimeout(run,220)});
  input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();clearTimeout(t);run()}});
  setTimeout(()=>{input.focus();const n=input.value.length;try{input.setSelectionRange(n,n)}catch(_){}if(input.value.trim().length>=2)run()},90);
 });
}

/* بحث داخل الكتاب الحالي: العبارة أولًا، ثم كل الكلمات، ثم القريب — وإبراز واحد متصل */
function normAr(x){return String(x||'').replace(/[\u064B-\u0652\u0670\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/\s+/g,' ').trim()}
function searchInBook(q){
  const raw=String(q||'').trim(); const nq=normAr(raw);
  if(nq.length<2)return [];
  const words=nq.split(' ').filter(w=>w.length>1);
  const out=[];
  book.chapters.forEach((ch,ci)=>{
    (ch.blocks||[]).forEach((b,bi)=>{
      const t=b.text||''; if(!t)return; const nt=normAr(t);
      let score=0;
      if(nt.includes(nq))score=raw&&t.includes(raw)?100:80;
      else if(words.length>1&&words.every(w=>nt.includes(w)))score=50;
      else if(words.length===1&&nt.includes(words[0]))score=40;
      if(score)out.push({ch,ci,b,bi,t,score});
    });
  });
  out.sort((a,b)=>b.score-a.score||a.ci-b.ci||a.bi-b.bi);
  return out;
}
function bookSearchSnippet(t,q){
  const raw=String(q||'').trim();
  let i=t.indexOf(raw);
  let len=raw.length;
  if(i<0){const nq=normAr(raw); const nt=normAr(t); const j=nt.indexOf(nq); if(j<0)return esc(t.slice(0,120))+'…';
    const map=[]; for(let k=0;k<t.length;k++){const c=normAr(t[k]); if(c)map.push(k)}
    i=map[j]??0; len=(map[Math.min(j+nq.length,map.length-1)]??i)-i+1;}
  const start=Math.max(0,i-60), end=Math.min(t.length,i+len+60);
  return (start>0?'…':'')+esc(t.slice(start,i))+'<mark>'+esc(t.slice(i,i+len))+'</mark>'+esc(t.slice(i+len,end))+(end<t.length?'…':'');
}
function openBookSearchSheet(){
  const body=`<div class="sheet-head"><strong>ابحث في هذا الكتاب</strong><button class="sheet-x" data-sheet-close aria-label="إغلاق" data-tip="إغلاق" title="إغلاق">${ico('x')}</button></div>
   <div class="sheet-search"><span class="sheet-search-ico">${ico('search')}</span><input id="bq" type="search" autocomplete="off" placeholder="ابحث داخل ${esc(book.title)}…" aria-label="ابحث داخل هذا الكتاب"><button class="button-quiet" type="button" id="bq-all">بحث في كل المكتبة</button></div>
   <div class="sheet-results" id="bres"><p class="sheet-hint">اكتب حرفين على الأقل. النتائج مرتّبة: العبارة كاملة أولًا، ثم كل الكلمات، ثم القريب.</p></div>`;
  sheetOpen('booksearch',body,sc=>{
    const input=sc.querySelector('#bq'), out=sc.querySelector('#bres');
    const run=()=>{
      const q=input.value.trim();
      if(q.length<2){out.innerHTML='<p class="sheet-hint">اكتب حرفين على الأقل.</p>';return}
      const r=searchInBook(q);
      if(!r.length){out.innerHTML=`<p class="sheet-hint">لا نتيجة لـ«${esc(q)}» في هذا الكتاب.</p>`;return}
      out.innerHTML=`<p class="sheet-count">${arabic(r.length)} نتيجة في هذا الكتاب</p>`+r.slice(0,80).map(x=>
        `<button type="button" class="sheet-row" data-goto-block="${esc(x.b.id)}"><span class="sheet-row-ch">${esc(x.ch.title)}</span><span class="sheet-row-txt">${bookSearchSnippet(x.t,q)}</span></button>`).join('');
      out.querySelectorAll('[data-goto-block]').forEach(btn=>btn.addEventListener('click',()=>{
        const id=btn.getAttribute('data-goto-block'); sheetClose();
        setTimeout(()=>{const el=document.getElementById(id); if(!el)return; el.scrollIntoView({block:'center'});
          el.classList.add('search-flash'); setTimeout(()=>el.classList.remove('search-flash'),2200);},160);
      }));
    };
    let t=null; input.addEventListener('input',()=>{clearTimeout(t);t=setTimeout(run,200)});
    sc.querySelector('#bq-all')?.addEventListener('click',()=>{sheetClose();setTimeout(openSearchSheet,160)});
    setTimeout(()=>input.focus(),90);
  });
}
function openTocSheet(){
 const cur=decodeURIComponent(location.hash.slice(1));
 const body=`<div class="sheet-head"><strong>فصول الكتاب</strong><button class="sheet-x" data-sheet-close aria-label="إغلاق" data-tip="إغلاق" title="إغلاق">${ico('x')}</button></div>
  <div class="sheet-opts sheet-toc">${book.chapters.map((c,i)=>`<a class="sheet-opt toc-opt ${cur===c.id?'active':''}" href="#${esc(c.id)}" data-toc-link><span class="toc-n">${arabic(i+1)}</span><span>${esc(c.title)}</span></a>`).join('')}</div>
  <div class="sheet-actions"><button class="button-quiet" type="button" data-rt-more>إعدادات القراءة</button><a class="button-quiet" href="${bookUrl(slug)}">رجوع لصفحة الكتاب</a></div>`;
 sheetOpen('toc',body,sc=>{sc.querySelectorAll('[data-toc-link]').forEach(a=>a.addEventListener('click',()=>setTimeout(sheetClose,120)))});
}
const SEARCH_KEY='bunyan.q';
function searchQueryGet(){try{return sessionStorage.getItem(SEARCH_KEY)||''}catch(_){return ''}}
function searchQuerySet(q){try{if(q)sessionStorage.setItem(SEARCH_KEY,q);else sessionStorage.removeItem(SEARCH_KEY)}catch(_){}}
function setupSearch(){
 const input=$('#global-search');
 if(!input)return;
 const out=$('#search-results');
 if(!out)return;
 const prev=searchQueryGet();
 if(prev&&!input.value)input.value=prev;
 if(input.dataset.bound==='1')return;
 input.dataset.bound='1';
 let t=null,seq=0;
 const run=async()=>{
  const q=input.value.trim();
  if(q.length<2){out.hidden=true;out.innerHTML='';return}
  const my=++seq;
  out.innerHTML='<p class="sheet-hint">جارٍ البحث…</p>';out.hidden=false;
  const r=await searchBooks(q,(d,t)=>{if(my===seq)out.innerHTML='<p class="sheet-hint">جارٍ البحث… '+arabic(d)+' من '+arabic(t)+'</p>'});
  if(my!==seq)return;
  out.innerHTML=resultRows(r,q,{max:8})+(r.length>8?`<button type="button" class="sheet-all" data-search-all>عرض كل النتائج${r.length>=40?'':' ('+arabic(r.length)+')'}</button>`:'');
  out.hidden=false;
  const more=out.querySelector('[data-search-all]');
  if(more)more.addEventListener('click',()=>{out.hidden=true;openSearchSheet(q)});
 };
 input.addEventListener('input',()=>{searchQuerySet(input.value.trim());clearTimeout(t);t=setTimeout(run,220)});
 input.addEventListener('keydown',e=>{
  if(e.key==='Enter'){e.preventDefault();clearTimeout(t);const q=input.value.trim();out.hidden=true;if(q.length>=1)openSearchSheet(q);return}
  if(e.key==='Escape'){out.hidden=true;input.blur()}
 });
 input.addEventListener('focus',()=>{if(input.value.trim().length>=2)run()});
 if(!setupSearch.docBound){setupSearch.docBound=1;
  document.addEventListener('click',e=>{
   if(e.target.closest('[data-search-open]')){const q=(($('#global-search')||{}).value||searchQueryGet()).trim();openSearchSheet(q);return}
   const w=document.querySelector('.search-wrap');
   if(w&&!e.target.closest('.search-wrap')){const o=$('#search-results');if(o)o.hidden=true}
  });
 }
}
function modal(title,body,actions){const root=$('#modal-root');root.innerHTML=`<div class="modal-backdrop"><section class="modal-card" role="dialog" aria-modal="true"><h2>${title}</h2>${body}<div class="modal-actions">${actions}</div></section></div>`;root.querySelector('.modal-backdrop').addEventListener('click',e=>{if(e.target.classList.contains('modal-backdrop'))root.innerHTML=''});}
function selectQuote(){let s=window.getSelection()?.toString().trim(),el=window.getSelection()?.anchorNode?.parentElement?.closest('.reader-block');if(!s||!el)return null;return {quote:s.slice(0,1200),block:el.dataset.block,chapter:el.dataset.chapter}}
let selection=null;
function hlModeOn(){return !!(state.settings&&state.settings.hlMode)}
function toggleRtMenu(){const m=document.getElementById('rt-menu');const b=document.querySelector('[data-rt-more]');if(!m||!b)return;const open=m.hidden;m.hidden=!open;b.setAttribute('aria-expanded',open?'true':'false');if(open){const first=m.querySelector('button');first&&first.focus()}}
function closeRtMenu(){const m=document.getElementById('rt-menu');const b=document.querySelector('[data-rt-more]');if(!m||m.hidden)return;m.hidden=true;b&&b.setAttribute('aria-expanded','false')}
function themeSheetSwatch(t){
  const cs={'day':['#F7F7FB','#0B0E14'],'night':['#0A0C11','#E9ECF3'],'sepia':['#FAF7F0','#2B2318'],'warm':['#F6EEE0','#2A241C'],'grey':['#ECEEF1','#23272E'],'olive':['#EEF1E6','#26301F'],'rose':['#F8EDEC','#2E2324']}[t]||['#fff','#000'];
  return cs;
}
function openThemeSheet(){
  const cur=state.settings.theme||'day';
  const body=`<div class="sheet-head"><strong>مظهر القراءة</strong><button class="sheet-x" data-sheet-close aria-label="إغلاق" data-tip="إغلاق" title="إغلاق">${ico('x')}</button></div>
  <div class="theme-grid">${THEMES.map(([k,label])=>{const [bg,fg]=themeSheetSwatch(k);return `<button type="button" class="theme-swatch${k===cur?' is-current':''}" data-pick-theme="${k}" aria-pressed="${k===cur?'true':'false'}" style="--sw-bg:${bg};--sw-fg:${fg}"><span class="sw-preview"><i></i><i></i><i></i></span><span class="sw-name">${label}</span>${k===cur?`<span class="sw-check">${ico('check')||'✓'}</span>`:''}</button>`}).join('')}</div>
  <p class="sheet-hint">المظهر يغيّر ألوان القراءة فقط — المقاسات والتباعد كما هي.</p>`;
  sheetOpen('theme',body,sc=>{sc.querySelectorAll('[data-pick-theme]').forEach(b=>b.addEventListener('click',()=>{state.settings.theme=b.dataset.pickTheme;save();applySettings({themeOnly:true});syncThemeButtons();sheetClose();toast('المظهر: '+themeName(b.dataset.pickTheme))}))});
}
function compactReaderChrome(){
  const hdr=document.querySelector('.app-header'); const bar=document.querySelector('.reader-bar'); const tb=document.querySelector('.reader-toolbar');
  if(!hdr||!bar||!tb)return;
  document.body.classList.add('reader-compact');
  const title=bar.querySelector('.reader-bar-title')?.textContent||'';
  const chEl=bar.querySelector('#rb-chapter');
  const pct=bar.querySelector('#rb-pct');
  const back=hdr.querySelector('[data-back]');
  let row=hdr.querySelector('.rc-row');
  if(!row){
    row=document.createElement('div'); row.className='rc-row';
    row.innerHTML=`<span class="rc-title" title="${title.replace(/"/g,'&quot;')}">${title}</span><span class="rc-chapter" id="rc-chapter"></span>`;
    hdr.appendChild(row);
    if(pct){pct.classList.add('rc-pct'); row.appendChild(pct)}
    const tools=document.createElement('div'); tools.className='rc-tools';
    const menu0=document.querySelector('#rt-menu'); if(menu0){menu0.classList.add('rt-menu--float'); document.body.appendChild(menu0);}
    tb.querySelectorAll('.rt-cell').forEach(c=>tools.appendChild(c));
    const more=tb.querySelector('[data-rt-more]'); if(more)tools.appendChild(more);
    row.appendChild(tools);
    if(chEl)chEl.id='rb-chapter-hidden';
    let lastY=window.scrollY, armed=false;
    setTimeout(()=>{document.body.classList.remove('rc-tools-hidden');lastY=window.scrollY;armed=true},1000);
    window.addEventListener('scroll',()=>{
      if(!armed)return;
      const y=window.scrollY, down=y>lastY+6, up=y<lastY-6;
      if(down&&y>120)document.body.classList.add('rc-tools-hidden');
      else if(up||y<=120)document.body.classList.remove('rc-tools-hidden');
      lastY=y;
    },{passive:true});
  }
  const menuNow=document.querySelector('#rt-menu'); if(menuNow&&menuNow.parentElement!==document.body){menuNow.classList.add('rt-menu--float'); document.body.appendChild(menuNow)}
  const sync=()=>{const c=document.getElementById('rc-chapter'); const src=document.getElementById('rb-chapter'); if(c&&src)c.textContent=src.textContent||''};
  sync(); setInterval(sync,800);
}
function syncHlBar(){const bar=document.getElementById('hl-bar');if(!bar)return;bar.hidden=!hlModeOn();document.body.classList.toggle('hl-mode',hlModeOn())}
document.addEventListener('click',e=>{const m=document.getElementById('rt-menu');if(!m||m.hidden)return;if(e.target.closest('#rt-menu')||e.target.closest('[data-rt-more]'))return;closeRtMenu()},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeRtMenu()},true);
document.addEventListener('mousedown',e=>{if(hlModeOn()&&e.target.closest&&e.target.closest('.hl-s'))e.preventDefault()},true);
document.addEventListener('click',e=>{if(!hlModeOn()||page!=='reader')return;const s=e.target.closest&&e.target.closest('.hl-s');if(!s)return;e.preventDefault();e.stopPropagation();toggleSentenceHighlight(s)},true);
document.addEventListener('click',e=>{if(page!=='reader')return;const a=e.target.closest('a[href^="#"]');if(!a)return;const raw=decodeURIComponent(a.getAttribute('href').slice(1));if(!raw)return;const id=chapterIdFromHash(raw)||raw;const el=document.getElementById(id);if(!el)return;e.preventDefault();el.scrollIntoView({block:'start'});try{history.replaceState(null,'','#'+id)}catch(_){}if(innerWidth<=1023){const sc=document.querySelector('.sheet-scrim');if(sc){const x=document.querySelector('.sheet-x,[data-sheet-close]');if(x)x.click()}}document.querySelectorAll('#reader-toc a[data-toc-link]').forEach(a=>a.removeAttribute('aria-current'));const self=document.querySelector('#reader-toc a[href="#'+id+'"]');if(self)self.setAttribute('aria-current','true')} ,true);
document.addEventListener('mouseup',e=>{if(page!=='reader')return;selection=selectQuote();let p=$('#selection-tools');if(selection&&p){p.hidden=false;p.style.top='auto';p.style.bottom='20px'}});
document.addEventListener('click',async e=>{let t=e.target.closest('button');if(!t)return;
 if(t.dataset.favorite){let s=t.dataset.favorite;state.favorites=state.favorites.includes(s)?state.favorites.filter(x=>x!==s):[...state.favorites,s];save();t.setAttribute('aria-pressed',state.favorites.includes(s));toast(state.favorites.includes(s)?'أُضيف إلى المفضلة':'أُزيل من المفضلة');if(page==='personal')renderPersonal()}
 if(t.dataset.status){state.status[t.dataset.status]=t.dataset.value;save();toast('حُفظت حالة الكتاب');}
 if(t.dataset.bookmark){let c=t.dataset.bookmark,ix=state.bookmarks.findIndex(x=>x.book===slug&&x.chapter===c);if(ix>=0)state.bookmarks.splice(ix,1);else state.bookmarks.push({book:slug,chapter:c,title:book.chapters.find(x=>x.id===c)?.title});save();t.setAttribute('aria-pressed',String(ix<0));t.textContent=ix<0?'إزالة العلامة':'حفظ علامة للفصل';try{setNav()}catch(e){}toast(ix<0?'حُفظت العلامة المرجعية':'أُزيلت العلامة المرجعية')}
 if(t.dataset.done){state.chapterDone=state.chapterDone||{};state.chapterDone[slug]=state.chapterDone[slug]||[];if(!state.chapterDone[slug].includes(t.dataset.done))state.chapterDone[slug].push(t.dataset.done);save();t.textContent='أُنجز الفصل';t.setAttribute('aria-pressed','true');try{setNav()}catch(e){}toast('سُجّل إنجاز الفصل');}
 if(t.dataset.completeBook){state.status[slug]='done';if(!state.completed.includes(slug))state.completed.push(slug);save();toast('سُجّل الكتاب ضمن ما أنهيته');}
 if(t.hasAttribute('data-theme-cycle')){openThemeSheet();return;const seq=['day','night','sepia'];const cur=seq.indexOf(state.settings.theme||'day');state.settings.theme=seq[(cur+1)%3];save();applySettings({themeOnly:true});syncThemeButtons();const nm={day:'نهاري',night:'ليلي',sepia:'سيبيا'}[state.settings.theme];toast('المظهر: '+nm);return}
 if(t.dataset.iconstyle){state.settings.iconStyle=t.dataset.iconstyle;save();applySettings();document.querySelectorAll('[data-iconstyle]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.iconstyle===t.dataset.iconstyle)));toast('نمط الأيقونات: '+arabic(Number(t.dataset.iconstyle)));return}
 if(t.dataset.paper){state.settings.paper=t.dataset.paper;save();applySettings();buildPaper();document.querySelectorAll('[data-paper]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.paper===state.settings.paper)));toast('خلفية القراءة: '+({grain:'حبيبات ورق',excerpt:'مقتطفات الكتاب',magazine:'مجلة'}[state.settings.paper]||''));return}
 if(t.dataset.theme){state.settings.theme=t.dataset.theme;save();applySettings({themeOnly:true});syncThemeButtons();toast('المظهر: '+themeName(t.dataset.theme))}
 if(t.dataset.fontfamily){state.settings.font=t.dataset.fontfamily;save();applySettings();toast('الخط: '+({amiri:'أميري',tajawal:'تجوال',cairo:'القاهرة',scheherazade:'شهرزاد',notoNaskh:'نسخ نوتو',lateef:'لطيف'}[t.dataset.fontfamily]||'أميري'));return}
 if(t.dataset.font){const basePx=innerWidth<=1023?19:21;const __ref=document.querySelector('.reader-block[data-type="t"]')||document.querySelector('.reader-block');const __real=__ref?Math.round(parseFloat(getComputedStyle(__ref).fontSize)):0;const cur=Number(state.settings.sizePx)||__real||basePx;state.settings.sizePx=Math.max(14,Math.min(30,cur+(t.dataset.font==='+'?1:-1)));save();applySettings();toast('حجم الخط '+arabic(state.settings.sizePx)+' بكسل')}
 if(t.dataset.columns){state.settings.columns=Number(t.dataset.columns);save();applySettings();toast(Number(t.dataset.columns)===2?'عمودان':'عمود واحد')}
 if(t.dataset.width){state.settings.width=t.dataset.width;save();applySettings();toast(t.dataset.width==='wide'?'عرض واسع':'عرض ضيق')}
 if(t.dataset.leading){const cur=Number(state.settings.leading)||1.95;const step=t.dataset.leading==='+'?0.1:-0.1;state.settings.leading=Math.max(1.7,Math.min(2.3,Math.round((cur+step)*100)/100));save();applySettings();toast('تباعد الأسطر '+arabic(Number(state.settings.leading.toFixed(2))))}
 if(t.hasAttribute('data-shadow')){state.settings.pageShadow=!state.settings.pageShadow;save();applySettings();t.setAttribute('aria-pressed',String(!!state.settings.pageShadow));toast(state.settings.pageShadow?'ظل الصفحة: مفعّل':'ظل الصفحة: مقفول');return}
 if(t.dataset.ls){const cur=Number(state.settings.letterSpacing)||0;const nv=Math.max(-0.02,Math.min(0.08,Math.round((cur+(t.dataset.ls==='+'?0.01:-0.01))*100)/100));state.settings.letterSpacing=nv;save();applySettings();toast('تباعد الحروف '+arabic(Number(nv.toFixed(2))))}
 if(t.dataset.ws){const cur=Number(state.settings.wordSpacing)||0;const nv=Math.max(0,Math.min(0.4,Math.round((cur+(t.dataset.ws==='+'?0.05:-0.05))*100)/100));state.settings.wordSpacing=nv;save();applySettings();toast('تباعد الكلمات '+arabic(Number(nv.toFixed(2))))}
 if(t.dataset.margin){state.settings.margin=t.dataset.margin;save();applySettings();document.querySelectorAll('[data-margin]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.margin===t.dataset.margin)));toast('هامش العمود: '+({narrow:'ضيق',medium:'متوسط',wide:'واسع'}[t.dataset.margin]||''));return}
 if(t.hasAttribute('data-open-search')){try{closeRtMenu()}catch(e){}openSearchSheet();return}
 if(t.hasAttribute('data-reader-toc')){if(innerWidth<=1023){t.setAttribute('aria-pressed','true');openTocSheet();return}const toc=$('#reader-toc');const on=!document.body.classList.contains('toc-open');document.body.classList.toggle('toc-open',on);if(toc)toc.classList.toggle('open',on);document.querySelectorAll('[data-reader-toc]').forEach(b=>b.setAttribute('aria-pressed',String(on)));return}
 if(t.hasAttribute('data-chdock')){const cd=$('#chapter-dock');const i=Number(cd&&cd.dataset.idx)||0;const target=book.chapters[i+(t.getAttribute('data-chdock')==='next'?1:-1)];if(target){const y=document.getElementById(target.id);if(y){window.scrollTo({top:y.getBoundingClientRect().top+window.scrollY-8,behavior:'auto'});history.replaceState(null,'','#'+target.id)}}return}
 if(t.dataset.play){if(t.dataset.noAudio){toast('الصوت غير متاح لهذا المقطع بعد — سيُضاف قريبًا');return}playBlock(t.dataset.play);return}
 if(t.hasAttribute('data-audio-toggle')){let a=$('#audio-engine');if(a.paused){if(player.resumeAt>0.3){player.restoring=true;try{a.currentTime=Math.min(player.resumeAt,Math.max(0,(a.duration||player.resumeAt)-0.2))}catch(e){}player.resumeAt=0;setTimeout(()=>{player.restoring=false},700)}a.play().catch(audioPlayFailed)}else{a.pause()}};if(t.hasAttribute('data-audio-speed')){const a=$('#audio-engine'),rates=[1,1.25,1.5,2,0.75],cur=rates.findIndex(r=>Math.abs(r-a.playbackRate)<.01);const next=rates[(cur+1)%rates.length];a.playbackRate=next;t.textContent=arDigits(String(next).replace('.','٫'))+'×';saveListen();toast('سرعة التشغيل '+arDigits(next)+'×')}if(t.hasAttribute('data-audio-close')){saveListen();player.progPause=true;$('#audio-engine').pause();player.progPause=false;$('#audio-dock').hidden=true;document.body.classList.remove('dock-open');clearActiveWord();document.querySelectorAll('.reader-block.is-speaking').forEach(x=>x.classList.remove('is-speaking'));setAudioState('');try{const u=new URL(location.href);u.searchParams.delete('listen');history.replaceState(null,'',u.pathname+u.search+u.hash)}catch(e){}};if(t.hasAttribute('data-audio-return')){const on=document.querySelector('.reader-block.is-speaking');if(on){on.scrollIntoView({behavior:'smooth',block:'center'});const chk=document.getElementById('follow-audio');if(chk)chk.checked=true}t.hidden=true;return}
 if(t.hasAttribute('data-audio-prev')){player.mode='book';advance(-1)}
 if(t.hasAttribute('data-audio-next')){player.mode='book';advance(1)}
 if(t.hasAttribute('data-audio-chapter')){player.mode='book';skipChapter(Number(t.getAttribute('data-audio-chapter')))}
 if(t.hasAttribute('data-audio-sleep'))cycleSleep(t)
 if(t.hasAttribute('data-audio-sleep-cancel')){player.sleepMinutes=0;player.sleepUntil=0;clearTimeout(player.sleepTimer);clearInterval(player.sleepTick);renderSleep();toast('اتلغى مؤقت النوم');saveListen()}
 if(t.hasAttribute('data-listen-all')){startBook();e.preventDefault()}
 if(t.hasAttribute('data-highlight')||t.hasAttribute('data-note-selection')){let sel=selection||selectQuote();if(!sel)return toast('حدّد جملة من النص أولًا');let chapter=book.chapters.find(c=>c.id===sel.chapter);let item={id:crypto.randomUUID(),book:slug,block:sel.block,chapter:sel.chapter,chapterTitle:chapter?.title,quote:sel.quote,color:t.dataset.highlight||'gold',note:''};let saveItem=note=>{item.note=note;state.highlights.unshift(item);save();$('#selection-tools').hidden=true;rerenderKeepPos();toast('حُفظ التحديد')};if(t.hasAttribute('data-note-selection'))modal('أضف ملاحظة',`<p>${esc(sel.quote)}</p><textarea id="note-input" placeholder="اكتب ملاحظتك"></textarea>`,`<button class="button-primary" data-save-note>حفظ</button><button class="button-quiet" data-cancel-modal>إلغاء</button>`);else saveItem('')}
 if(t.hasAttribute('data-share-selection')){let s=selection||selectQuote();if(!s)return toast('حدّد جملة أولًا');shareQuote(s.quote)}
 if(t.hasAttribute('data-save-note')){let txt=$('#note-input').value;let sel=selection||selectQuote();let chapter=book.chapters.find(c=>c.id===sel.chapter);state.highlights.unshift({id:crypto.randomUUID(),book:slug,block:sel.block,chapter:sel.chapter,chapterTitle:chapter?.title,quote:sel.quote,note:txt,color:'gold'});save();$('#modal-root').innerHTML='';$('#selection-tools').hidden=true;rerenderKeepPos();toast('حُفظت الملاحظة')}
 if(t.hasAttribute('data-cancel-modal'))$('#modal-root').innerHTML='';
 if(t.hasAttribute('data-create-collection'))modal('مجموعة جديدة','<label>اسم المجموعة<input id="collection-name" class="form-input" maxlength="60" placeholder="مثال: قراءات هذا الشهر"></label>','<button class="button-primary" data-save-collection>إنشاء</button><button class="button-quiet" data-cancel-modal>إلغاء</button>');
 if(t.hasAttribute('data-save-collection')){let n=$('#collection-name').value.trim();if(n){state.collections.push({name:n,books:[]});save();renderPersonal();toast('أُنشئت المجموعة')}else toast('اكتب اسم المجموعة')}
 if(t.dataset.addToCollection!==undefined){let i=Number(t.dataset.addToCollection);modal('أضف كتابًا',`<select id="collection-book" class="form-input">${catalog.map(b=>`<option value="${esc(b.slug)}">${esc(b.title)}</option>`).join('')}</select>`,`<button class="button-primary" data-confirm-add="${i}">إضافة</button><button class="button-quiet" data-cancel-modal>إلغاء</button>`)}
 if(t.dataset.confirmAdd!==undefined){let g=state.collections[Number(t.dataset.confirmAdd)],s=$('#collection-book').value;if(g&&!g.books.includes(s))g.books.push(s);save();renderPersonal();toast('أُضيف الكتاب إلى المجموعة')}
 if(t.closest('.reader-toolbar')&&innerWidth<=1023&&!t.dataset.font&&!t.dataset.leading&&!t.dataset.theme&&!t.dataset.fontfamily){const l=t.getAttribute('aria-label');if(l)toast(l)}
 if(t.hasAttribute('data-blockmark')){const id=t.getAttribute('data-blockmark'),chid=t.getAttribute('data-chapterid');const i=state.bookmarks.findIndex(x=>x.book===slug&&x.block===id);if(i>=0){state.bookmarks.splice(i,1);t.setAttribute('aria-pressed','false');toast('أُزيلت العلامة')}else{state.bookmarks.push({id:'bm'+Date.now(),book:slug,chapter:chid,block:id,title:chid,quote:(document.getElementById(id)?.textContent||'').slice(0,60),at:Date.now()});t.setAttribute('aria-pressed','true');toast('حُفظت العلامة')}save();try{setNav()}catch(e){}return}
 if(t.hasAttribute('data-last-pos')){const pos=state.positions[slug];if(!pos||!pos.block){toast('لا يوجد موضع محفوظ بعد');return}const el=document.getElementById(pos.block);if(el){el.scrollIntoView({behavior:'smooth',block:'center'});toast('آخر موضع')}return}
 if(t.hasAttribute('data-del-bm')){const id=t.getAttribute('data-del-bm');state.bookmarks=state.bookmarks.filter(b=>b.id!==id);save();toast('أُزيلت العلامة');renderBookmarks();return}
 if(t.hasAttribute('data-back')){const parent={reader:bookUrl(slug),book:base,personal:base,stats:base,highlights:base,bookmarks:base}[page]||base;if(history.length>1&&document.referrer.includes(location.host))history.back();else location.href=parent;return}
 if(t.hasAttribute('data-dismiss-note')){state.settings.hideAudioNote=true;save();const n=t.closest('.reader-audio-note');if(n)n.remove();return}
 if(t.hasAttribute('data-focus')){toggleFocus();return}
 if(t.hasAttribute('data-retry')){location.reload();return}
 if(t.hasAttribute('data-book-search')){closeRtMenu();openBookSearchSheet();return}
 if(t.hasAttribute('data-hl-mode')){state.settings.hlMode=!state.settings.hlMode;save();rerenderKeepPos();return}
 if(t.dataset.hlColor){state.settings.hlColor=t.dataset.hlColor;save();document.querySelectorAll('[data-hl-color]').forEach(x=>x.classList.toggle('active',x.dataset.hlColor===t.dataset.hlColor));toast('لون التظليل: '+({gold:'ذهبي',blue:'أزرق',green:'أخضر'}[t.dataset.hlColor]||''));return}
 if(t.hasAttribute('data-hl-done')){state.settings.hlMode=false;save();rerenderKeepPos();return}
 if(t.hasAttribute('data-copy-highlights')){const txt=highlightsText();const done=()=>toast('نُسخت التظليلات');if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(txt).then(done).catch(()=>{toast('تعذّر النسخ — استخدم زر التصدير')})}else{toast('تعذّر النسخ — استخدم زر التصدير')}return}
 if(t.hasAttribute('data-export-highlights')){const txt=highlightsText();const blob=new Blob([txt],{type:'text/plain;charset=utf-8'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='تظليلاتي-بنيان.txt';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast('تم تصدير ملف نصي');return}
 if(t.hasAttribute('data-bookmark-here')){
   const blocks=[...document.querySelectorAll('.reader-block')];
   const line=innerHeight*0.35;
   let target=blocks.find(b=>b.getBoundingClientRect().top>=line)||blocks[blocks.length-1];
   if(!target){toast('لا يوجد نص ظاهر في هذا الموضع');return}
   const id=target.dataset.block, ch=target.dataset.chapter;
   const ex=state.bookmarks.find(x=>x.book===slug&&x.block===id);
   if(ex){state.bookmarks=state.bookmarks.filter(x=>x!==ex);toast('أُزيلت العلامة من الفقرة الحالية')}
   else{state.bookmarks.push({book:slug,chapter:ch,block:id,at:Date.now(),quote:(target.innerText||'').trim().slice(0,80)});toast('حُفظت علامة عند موضعك')}
   save();const mini=target.querySelector('[data-blockmark]');if(mini){const on=state.bookmarks.some(x=>x.book===slug&&x.block===id);mini.setAttribute('aria-pressed',on?'true':'false')}
   return;
 }
 if(t.hasAttribute('data-notify')){const sl=t.getAttribute('data-notify');const l=notifyList();const i=l.indexOf(sl);if(i<0)l.push(sl);else l.splice(i,1);try{localStorage.setItem('bunyan.notify',JSON.stringify(l))}catch(_){}const on=l.includes(sl);t.classList.toggle('is-on',on);t.setAttribute('aria-pressed',on?'true':'false');t.textContent=on?'✓ سننبّهك هنا':'نبّهني عند التوفّر';return}
 if(t.hasAttribute('data-libtab')){const k=t.getAttribute('data-libtab');applyLibTab(k);try{history.pushState({tab:k},'','?tab='+k)}catch{}return}
 if(t.hasAttribute('data-range')){window.__statsRange=Number(t.getAttribute('data-range'));renderStats();return}
  if(t.hasAttribute('data-set-goal'))modal('هدف القراءة الشهري','<label>عدد الدقائق<input id="goal-value" class="form-input" type="number" min="1" max="100000" value="'+state.goal+'"></label>','<button class="button-primary" data-save-goal>حفظ الهدف</button><button class="button-quiet" data-cancel-modal>إلغاء</button>');
 if(t.hasAttribute('data-save-goal')){state.goal=Math.max(1,Number($('#goal-value').value)||30);save();renderStats()}
 if(t.dataset.deleteHighlight){state.highlights=state.highlights.filter(x=>x.id!==t.dataset.deleteHighlight);save();renderHighlights();toast('حُذف التحديد')}
});

function shareQuote(text){let c=document.createElement('canvas');c.width=1080;c.height=1350;let x=c.getContext('2d');x.fillStyle='#FBF8F1';x.fillRect(0,0,c.width,c.height);x.fillStyle='#A9834B';x.fillRect(70,70,940,1210);x.fillStyle='#F2ECE0';x.fillRect(90,90,900,1170);x.fillStyle='#17130F';x.textAlign='center';x.font='bold 48px serif';let words=text.split(/\s+/),lines=[],line='';for(let w of words){let trial=line?line+' '+w:w;if(x.measureText(trial).width>780&&line){lines.push(line);line=w}else line=trial}if(line)lines.push(line);let lh=76,yy=675-(lines.length*lh)/2;x.font='48px serif';lines.forEach(l=>{x.fillText(l,540,yy,790);yy+=lh});x.font='bold 32px sans-serif';x.fillText(book?.title||'مكتبة بنيان',540,1090);x.fillStyle='#A9834B';x.font='bold 34px "IBM Plex Sans Arabic",sans-serif';x.fillText('بنيان',540,1180);let a=document.createElement('a');a.download='bunyan-quote.png';a.href=c.toDataURL('image/png');a.click();}
/* --- word-level audio sync + click-to-play (added) --- */
let activeBlockId=null;const wordCache={};
const player={mode:'block',i:-1,sleepMinutes:0,sleepTimer:null,sleepTick:null,sleepUntil:0,pendingSeek:0,blocked:false,wantPlay:true,progPause:false,saveT:0,lastT:0,resumeAt:0,restoring:false};
const arDigits=str=>String(str).replace(/[0-9]/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);const fmtTime=v=>{if(!isFinite(v)||v<0)v=0;const m=Math.floor(v/60),sec=Math.floor(v%60);return arDigits(m)+':'+arDigits(String(sec).padStart(2,'0'))};
function bookQueue(){if(!book)return [];const q=[];book.chapters.forEach((ch,ci)=>{const pb=ch.blocks.filter(b=>audioMap[b.id]);pb.forEach((b,pi)=>q.push({id:b.id,ch:ci,pi,pn:pb.length,title:ch.title,words:(b.text||'').split(/\s+/).filter(Boolean).length}))});return q}
function queueTimes(){const q=bookQueue();const est=q.map(x=>Math.max(2,(x.words||0)/87*60));const total=est.reduce((a,b)=>a+b,0);return {q,est,total}}
function queueIndex(id){return bookQueue().findIndex(x=>x.id===id)}
function saveListen(){if(player.i<0)return;if(player.pendingTime||player.restoring)return;const q=bookQueue(),item=q[player.i],aud=$('#audio-engine');if(!item)return;state.listen={id:item.id,ch:item.ch,t:aud?Math.max(aud.currentTime,player.lastT||0):0,rate:aud?aud.playbackRate:1,sleep:player.sleepMinutes||0,want:player.wantPlay,at:Date.now()};save();try{localStorage.setItem('bunyan-listen',JSON.stringify(state.listen))}catch(e){}}
function bookElapsed(){const {q,est}=queueTimes(),aud=$('#audio-engine');let e=0;for(let k=0;k<player.i&&k<est.length;k++)e+=est[k];if(player.i>=0){const cur=est[player.i]||0;const frac=aud.duration?Math.min(1,aud.currentTime/aud.duration):0;e+=(aud.duration?aud.currentTime:cur*frac)}return {elapsed:e,total:est.reduce((a,b)=>a+b,0),q}}
function updateDock(){const q=bookQueue(),aud=$('#audio-engine'),item=q[player.i];if(!item||!aud)return;
 const frac=aud.duration?Math.min(1,aud.currentTime/aud.duration):0;
 const overall=Math.min(1,(player.i+frac)/Math.max(1,q.length));
 const p=$('.audio-progress');if(p&&document.activeElement!==p){p.value=Math.round(overall*1000);p.setAttribute('aria-valuetext','فقرة '+arabic(player.i+1)+' من '+arabic(q.length))}
 const {elapsed,total}=bookElapsed();const left=Math.max(0,total-elapsed);
 const c=$('#audio-cur'),d=$('#audio-dur');const segNow=aud.currentTime||0,segLen=aud.duration||((audioMap[item.id]&&audioMap[item.id].seconds)||0);
 if(c)c.textContent=fmtTime(segNow);if(d)d.textContent=fmtTime(segLen);
 const lbl=$('#audio-label');if(lbl)lbl.textContent=`${item.title} · فقرة ${arabic(item.pi+1)} من ${arabic(item.pn)}`;
 const t=$('#audio-title');if(t)t.textContent=book.title;
 if(!player.blocked){setAudioState((aud.paused?'موقوف':'فقرة '+arabic(player.i+1)+' من '+arabic(q.length))+' · متبقٍ '+fmtTime(left))}}
function applyPendingSeek(){if(player.restoring)return;const aud=$('#audio-engine');if(player.pendingSeek&&aud.duration){aud.currentTime=Math.min(aud.duration-0.15,player.pendingSeek*aud.duration)}player.pendingSeek=0}
function setAudioState(txt,cls){const el=document.getElementById('audio-state');if(el){el.textContent=txt||'';el.className='dock-state'+(cls?' '+cls:'')}}
function audioPlayFailed(err){
  const n=(err&&err.name)||'';
  if(n==='NotAllowedError'||n==='AbortError'){
    player.blocked=true;
    const d=document.getElementById('audio-dock');if(d)d.classList.add('is-blocked');
    setAudioState('جاهز — اضغط تشغيل','is-ready');
    return;
  }
  toast('تعذّر تشغيل هذا الملف الصوتي');
}
function startQueueItem(i,opts={}){const q=bookQueue(),item=q[i];if(!item)return;player.i=i;if(opts.book)player.mode='book';playBlock(item.id)}
function advance(dir){const q=bookQueue();if(!q.length)return;const i=player.i+dir;if(i<0){toast('بداية الكتاب');return}if(i>=q.length){toast('انتهى الكتاب');$('#audio-engine').pause();return}startQueueItem(i)}
function skipChapter(dir){const q=bookQueue(),cur=q[player.i];if(!cur)return;const target=cur.ch+dir;if(target<0||target>=book.chapters.length){toast(dir>0?'انتهى الكتاب':'بداية الكتاب');return}const idx=q.findIndex(x=>x.ch===target);if(idx>=0)startQueueItem(idx)}
function seekBook(v){const q=bookQueue();if(!q.length)return;const pos=v*q.length,idx=Math.min(q.length-1,Math.floor(pos));player.pendingSeek=pos-idx;startQueueItem(idx)}
function sleepRemaining(){if(!player.sleepUntil)return 0;return Math.max(0,Math.round((player.sleepUntil-Date.now())/1000))}
function renderSleep(btn){const b=btn||document.querySelector('[data-audio-sleep]');const x=document.querySelector('[data-audio-sleep-cancel]');const left=sleepRemaining();
 if(!b)return;
 if(left>0){const m=Math.floor(left/60),s=left%60;b.innerHTML=arDigits(m)+':'+arDigits(String(s).padStart(2,'0'));b.classList.add('on');b.setAttribute('aria-label','مؤقت النوم — متبقٍ '+arDigits(m)+' دقيقة و'+arDigits(s)+' ثانية');if(x)x.hidden=false}
 else{b.innerHTML=ico('bed');b.classList.remove('on');b.setAttribute('aria-label','مؤقت النوم');if(x)x.hidden=true;player.sleepUntil=0}}
function cycleSleep(btn){const steps=[15,30,45,60,0];const cur=steps.indexOf(player.sleepMinutes||0);const next=steps[(cur+1)%steps.length];player.sleepMinutes=next;clearTimeout(player.sleepTimer);clearInterval(player.sleepTick);
 if(next){player.sleepUntil=Date.now()+next*60000;player.sleepTimer=setTimeout(()=>{$('#audio-engine').pause();player.sleepUntil=0;renderSleep();toast('توقّف مؤقت النوم')},next*60000);player.sleepTick=setInterval(()=>renderSleep(),1000);renderSleep();toast('مؤقت النوم '+arabic(next)+' دقيقة')}
 else{player.sleepUntil=0;renderSleep();toast('مؤقت النوم متوقف')}
 saveListen()}
function updateMediaSession(){if(!('mediaSession' in navigator)||!book)return;const q=bookQueue(),item=q[player.i],aud=$('#audio-engine');try{navigator.mediaSession.metadata=new MediaMetadata({title:book.title,artist:'بنيان',album:item?item.title:'',artwork:[{src:base+'assets/cover-512.png',sizes:'512x512',type:'image/png'}]});navigator.mediaSession.playbackState=aud.paused?'paused':'playing';navigator.mediaSession.setActionHandler('play',()=>aud.play());navigator.mediaSession.setActionHandler('pause',()=>aud.pause());navigator.mediaSession.setActionHandler('nexttrack',()=>advance(1));navigator.mediaSession.setActionHandler('previoustrack',()=>advance(-1));navigator.mediaSession.setActionHandler('seekbackward',()=>{aud.currentTime=Math.max(0,aud.currentTime-15)});navigator.mediaSession.setActionHandler('seekforward',()=>{aud.currentTime=Math.min(aud.duration||0,aud.currentTime+15)})}catch{}}
function syncThemeEverywhere(){
 const t=state.settings.theme||'day',nm=themeName(t),icon=ICONS[THEME_ICON[t]]||ICONS.sun;
 const paint=(el)=>{if(!el)return;const tmp=document.createElement('span');tmp.innerHTML=icon;const fresh=tmp.firstElementChild;if(!fresh)return;const old=el.querySelector('svg');if(old)old.replaceWith(fresh);else el.insertBefore(fresh,el.firstChild)};
 document.querySelectorAll('[data-theme-label]').forEach(el=>{el.textContent=nm});
 document.querySelectorAll('[data-theme-toggle]').forEach(el=>{
  const lab=el.querySelector('[data-theme-label]');
  if(lab){paint(el)}else{/* header icon button */}
  el.setAttribute('aria-label','المظهر: '+nm+' — اختر مظهرًا');el.setAttribute('title','المظهر: '+nm)});
 document.querySelectorAll('[data-theme]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.theme===t)));
 document.querySelectorAll('[data-pick-theme]').forEach(b=>{const on=b.dataset.pickTheme===t;b.classList.toggle('is-current',on);b.setAttribute('aria-pressed',String(on))});
 const cyc=document.querySelector('[data-theme-cycle]');
 if(cyc){paint(cyc);cyc.setAttribute('aria-label','المظهر الحالي: '+nm+' — يفتح لوحة المظاهر');cyc.setAttribute('title','المظهر: '+nm+' — لوحة المظاهر')}
}
function syncThemeButtons(){syncThemeEverywhere()}
function syncSidebarTheme(){syncThemeEverywhere()}
function syncThemeLabels(){syncThemeEverywhere()}

function setSpeedLabel(rate){const b=document.querySelector('[data-audio-speed]');if(b)b.textContent=arDigits(String(rate).replace('.','٫'))+'×'}
function startBook(){const q=bookQueue();if(!q.length){toast('لا يوجد صوت لهذا الكتاب');return}player.mode='book';startQueueItem(0);$('#audio-dock').hidden=false;document.body.classList.add('dock-open')}
function startListen(){const q=bookQueue();if(!q.length){toast('لا يوجد صوت لهذا الكتاب');return}
 let __raw=null;try{__raw=JSON.parse(localStorage.getItem('bunyan-listen')||'null')}catch(e){} if(!__raw){try{const __d=JSON.parse(localStorage.getItem(K)||'{}');__raw=__d&&__d.listen}catch(e){}}
 const __L=(__raw&&__raw.id&&audioMap[__raw.id])?__raw:((state.listen&&audioMap[state.listen.id])?state.listen:null);
 if(__raw&&!state.listen)state.listen=__raw;
 const L=__L;player.mode='book';
 if(L){const idx=q.findIndex(x=>x.id===L.id);player.i=Math.max(0,idx);const sec=(audioMap[L.id]&&audioMap[L.id].seconds)||0;player.pendingTime=(L.t||0)>0.5?(L.t||0):0;player.pendingSeek=sec?Math.min(0.98,(L.t||0)/sec):0;player.wantPlay=L.want!==false;if(L.rate&&L.rate!==1)player.pendingRate=L.rate;if(L.sleep)player.sleepMinutes=L.sleep}
 else{player.i=0;player.wantPlay=true}
 startQueueItem(player.i);
 if(L&&L.t>0.5){player.resumeAt=L.t;player.restoring=true;setTimeout(()=>{player.restoring=false;updateDock()},1200);}
 const dk=$('#audio-dock');if(dk)dk.hidden=false;document.body.classList.add('dock-open');
 const rb=document.querySelector('.resume-bar');if(rb)rb.remove();}
function initResumePrompt(){
 let L=state.listen;
 if(!L||!L.id){try{const raw=JSON.parse(localStorage.getItem('bunyan-listen')||'null');if(raw&&raw.id)L=raw}catch(e){}}
 if(!L||!L.id||!document.getElementById(L.id))return;if(sessionStorage.getItem('bunyan-resume-asked'))return;sessionStorage.setItem('bunyan-resume-asked','1');const q=bookQueue();const item=q[queueIndex(L.id)]||(()=>{const el=document.getElementById(L.id);const sec=el&&el.closest('.reader-chapter');
   return {title:(el&&el.textContent||'').replace(/\s+/g,' ').trim().slice(0,60)||'موضعك السابق',pi:0,ch:sec?sec.id:''}})();const bar=document.createElement('div');bar.className='resume-bar';bar.innerHTML=`<span>أتريد المتابعة من حيث توقفت؟ <small>${esc(item.title)} · فقرة ${arabic(item.pi+1)}</small></span><span class="resume-actions"><button class="button-primary" data-resume>كمّل</button><button class="button-quiet" data-resume-dismiss>من البداية</button></span>`;$('#app')?.prepend(bar);bar.querySelector('[data-resume]').onclick=()=>{bar.remove();const el=document.getElementById(L.id);if(el){const savedOff=(state.positions[slug]||{}).off;el.scrollIntoView({block:'start'});if(typeof savedOff==='number'){window.scrollBy(0,el.getBoundingClientRect().top-savedOff)}el.classList.add('resume-flash');setTimeout(()=>el.classList.remove('resume-flash'),1800)}};bar.querySelector('[data-resume-dismiss]').onclick=()=>bar.remove()}

function wrapWords(el){
  if(!el||el.dataset.wordsWrapped)return;
  const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT,{acceptNode(n){
    if(!n.nodeValue||!n.nodeValue.trim())return NodeFilter.FILTER_REJECT;
    if(n.parentElement&&n.parentElement.closest('button'))return NodeFilter.FILTER_REJECT;
    return NodeFilter.FILTER_ACCEPT;
  }});
  const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
  let i=0;
  for(const node of nodes){
    const parts=node.nodeValue.split(/(\s+)/);
    const frag=document.createDocumentFragment();
    for(const part of parts){
      if(!part)continue;
      if(/^\s+$/.test(part)){frag.appendChild(document.createTextNode(part));continue}
      const sp=document.createElement('span');
      sp.className='audio-word';
      sp.dataset.i=String(i++);
      sp.textContent=part;
      frag.appendChild(sp);
    }
    if(node.parentNode)node.parentNode.replaceChild(frag,node);
  }
  el.dataset.wordsWrapped='1';
}
function wrapAllBlocks(){
  if(page!=='reader')return;
  document.querySelectorAll('.reader-block[data-has-audio="true"]').forEach(wrapWords);
}
async function loadWordTimings(id){
  if(wordCache[id])return wordCache[id];
  const info=audioMap[id];
  if(!info)return null;
  try{
    const url=`${base}books/${slug}/audio/${info.chapter}/${info.timings}`;
    const data=await (await fetch(url)).json();
    wordCache[id]=Array.isArray(data)?data:[];
  }catch{wordCache[id]=[]}
  return wordCache[id];
}
function clearActiveWord(){
  document.querySelectorAll('.audio-word.active').forEach(x=>x.classList.remove('active'));
}
function syncWords(){
  if(!activeBlockId)return;
  const words=wordCache[activeBlockId];
  if(!words||!words.length)return;
  const el=document.getElementById(activeBlockId);
  if(!el)return;
  const spans=el.querySelectorAll('.audio-word');
  if(!spans.length)return;
  const aud=$('#audio-engine');
  const t=aud.currentTime;
  let lo=0,hi=words.length-1,idx=-1;
  while(lo<=hi){
    const mid=(lo+hi)>>1,w=words[mid];
    if(t<w.s)hi=mid-1;
    else if(t>=w.e)lo=mid+1;
    else{idx=mid;break}
  }
  if(idx<0)idx=t<words[0].s?0:words.length-1;
  if(idx>spans.length-1)idx=spans.length-1;
  const span=spans[idx];
  if(span&&!span.classList.contains('active')){
    el.querySelectorAll('.audio-word.active').forEach(x=>x.classList.remove('active'));
    span.classList.add('active');
  }
}
async function playBlock(id){
  const b=book.chapters.flatMap(c=>c.blocks).find(x=>x.id===id),info=audioMap[id],aud=$('#audio-engine');
  const qi=queueIndex(id);if(qi>=0)player.i=qi;
  if(!info||!b)return;
  const el=document.getElementById(id);
  const sameSrc=aud.getAttribute('src')&&aud.getAttribute('src').endsWith(info.audio);
  if(activeBlockId===id&&sameSrc&&!aud.paused){aud.pause();return}
  if(activeBlockId===id&&sameSrc&&aud.paused&&aud.currentTime>0&&aud.currentTime<aud.duration-0.08){
    aud.play().catch(()=>toast('تعذّر تشغيل هذا الملف الصوتي'));
    return;
  }
  aud.src=`${base}books/${slug}/audio/${info.chapter}/${info.audio}`;
  $('#audio-title').textContent=book.title;
  const chOf=book.chapters.find(c=>c.blocks.some(x=>x.id===id));
  const lbl=$('#audio-label');if(lbl)lbl.textContent=chOf?chOf.title:'مقطع صوتي';
  const cov=$('#audio-cover');if(cov&&!cov.innerHTML.trim())cov.innerHTML=cover(book);
  $('#audio-dock').hidden=false;document.body.classList.add('dock-open');
  clearActiveWord();
  document.querySelectorAll('.reader-block.is-speaking').forEach(x=>x.classList.remove('is-speaking'));
  document.querySelectorAll('.reader-block.is-speaking,.reader-block.is-paused').forEach(x=>{x.classList.remove('is-speaking');x.classList.remove('is-paused')});if(el){el.classList.add('is-speaking');wrapWords(el)}
  activeBlockId=id;
  if(player.wantPlay){
    aud.play().then(()=>{player.blocked=false;const d=document.getElementById('audio-dock');if(d)d.classList.remove('is-blocked')}).catch(audioPlayFailed);
  }else{
    const d=document.getElementById('audio-dock');if(d)d.classList.remove('is-blocked');
    setAudioState('موقوف — اضغط تشغيل');
  }
  loadWordTimings(id);
  if($('#follow-audio')&&$('#follow-audio').checked)el?.scrollIntoView({behavior:'smooth',block:'center'});
}
document.addEventListener('DOMContentLoaded',()=>{
  if(page!=='reader')return;
  const app=$('#app');
  if(app)new MutationObserver(()=>{groupRuns();wrapAllBlocks()}).observe(app,{childList:true,subtree:true});
  groupRuns();
  wrapAllBlocks();
  const aud=$('#audio-engine');
  if(aud){
    aud.addEventListener('timeupdate',syncWords);
    aud.addEventListener('seeked',syncWords);
    aud.addEventListener('ended',()=>{clearActiveWord()});
  }
});
document.addEventListener('click',e=>{
  if(page!=='reader')return;
  if(e.target.closest('button'))return;
  const blk=e.target.closest('.reader-block[data-has-audio="true"]');
  if(!blk)return;
  const sel=window.getSelection();
  if(sel&&sel.toString().trim())return;
  playBlock(blk.dataset.block);
});

/* --- PDF-style runs: Ghazali box, ayah box, tanbih box --- */
function boxLabel(el,text){
  el.innerHTML='<span class="box-label">'+esc(text)+'</span>';
  return el;
}
function groupRuns(){
  if(page!=='reader')return;
  document.querySelectorAll('.reader-chapter').forEach(sec=>{
    if(sec.dataset.grouped)return;
    const blocks=[...sec.querySelectorAll(':scope > .reader-block')];
    let i=0;
    while(i<blocks.length){
      const b=blocks[i],tp=b.dataset.type;
      if(tp==='hdr'||tp==='wl'||tp==='q'){
        const cls=tp==='hdr'?'ghaz-box':(tp==='wl'?'note-box':'ayah-box');
        const follow=tp==='hdr'?['t']:(tp==='wl'?['div']:['q','ref','tk']);
        let j=i+1;const run=[];
        while(j<blocks.length&&follow.includes(blocks[j].dataset.type)){run.push(blocks[j]);j++}
        if(run.length||tp==='q'){
          const wrap=document.createElement('div');
          wrap.className=cls;
          b.parentNode.insertBefore(wrap,b);
          wrap.appendChild(b);
          run.forEach(x=>wrap.appendChild(x));
          if(tp==='hdr'){
            const raw=b.textContent.trim();
            const RX=/ص\s*([0-9\u0660-\u0669]+(?:\s*[–—-]\s*[0-9\u0660-\u0669]+)?)\s*$/;
            const m=raw.match(RX);
            const page=m?m[1].replace(/\s+/g,''):'';
            const label=page?raw.replace(RX,'').replace(/[\s·]+$/,'').trim():raw;
            b.innerHTML='<span class="box-label">'+esc(label)+'</span>'+(page?'<span class="box-page">ص '+esc(page)+'</span>':'');
          }
          if(tp==='wl')boxLabel(b,'تنبيه');
        }
        i=j;
      } else i++;
    }
    sec.dataset.grouped='1';
  });
}

/* --- modern layer: header, reveal, palette, count-up, skeletons --- */
const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const bookCache={};
async function getBook(slug){if(bookCache[slug])return bookCache[slug];const d=await(await fetch(`${base}books/${slug}/book.json`,{cache:'no-cache'})).json();bookCache[slug]=d;return d}
let revealIO=null,countIO=null;
function initHeader(){
  const bar=$('.topbar');if(!bar)return;
  const onScroll=()=>{if(window.scrollY>8)bar.classList.add('is-scrolled');else bar.classList.remove('is-scrolled')};
  window.addEventListener('scroll',onScroll,{passive:true});onScroll();
}
function initReveal(){
  const els=[...document.querySelectorAll('[data-reveal]')].filter(e=>!e.classList.contains('in-view'));
  if(!els.length)return;
  if(reduceMotion){els.forEach(e=>e.classList.add('in-view'));return}
  setTimeout(()=>{document.querySelectorAll('[data-reveal]:not(.in-view)').forEach(e=>e.classList.add('in-view'))},800);
  if(!revealIO)revealIO=new IntersectionObserver(es=>{es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in-view');revealIO.unobserve(e.target)}})},{rootMargin:'0px 0px -40px 0px',threshold:.04});
  els.forEach(e=>revealIO.observe(e));
}
function countUp(el){
  const target=Number(el.dataset.count)||0;
  if(el.dataset.counted)return;el.dataset.counted='1';
  el.textContent=arabic(target);
}
function initCount(){
  const els=[...document.querySelectorAll('[data-count]')].filter(e=>!e.dataset.counted);
  if(!els.length)return;
  if(reduceMotion||!('IntersectionObserver' in window)){els.forEach(countUp);return}
  if(!countIO)countIO=new IntersectionObserver(es=>{es.forEach(e=>{if(e.isIntersecting){countUp(e.target);countIO.unobserve(e.target)}})},{threshold:.4});
  els.forEach(e=>countIO.observe(e));
}
function enhance(){
  document.querySelectorAll('.book-card,.bento-card,.section-heading,.continue-card,.toc-item,.book-hero,.page-intro,.hero-copy,.hero-cover').forEach(el=>{if(!el.hasAttribute('data-reveal'))el.setAttribute('data-reveal','')});
  initReveal();initCount();
}
let cmdkItems=[],cmdkIdx=0;
function buildCmdk(){
  if($('#cmdk'))return;
  const el=document.createElement('div');el.id='cmdk';el.className='cmdk';el.hidden=true;
  el.innerHTML='<div class="cmdk-backdrop" data-cmdk-close></div><div class="cmdk-panel" role="dialog" aria-modal="true" aria-label="بحث سريع"><div class="cmdk-head"><span class="cmdk-icon" aria-hidden="true">⌕</span><input id="cmdk-input" class="cmdk-input" placeholder="ابحث في الكتب والفصول…" autocomplete="off" aria-label="بحث سريع"><kbd class="cmdk-kbd">Esc</kbd></div><div class="cmdk-list" id="cmdk-list"></div><div class="cmdk-hint"><span>↑ ↓ تنقّل</span><span>Enter فتح</span><span>Esc إغلاق</span></div></div>';
  document.body.appendChild(el);
  el.querySelector('[data-cmdk-close]').addEventListener('click',closeCmdk);
  const inp=$('#cmdk-input');
  inp.addEventListener('input',()=>runCmdk(inp.value));
  inp.addEventListener('keydown',e=>{
    if(e.key==='ArrowDown'){e.preventDefault();cmdkIdx=Math.min(cmdkIdx+1,cmdkItems.length-1);paintCmdk()}
    else if(e.key==='ArrowUp'){e.preventDefault();cmdkIdx=Math.max(cmdkIdx-1,0);paintCmdk()}
    else if(e.key==='Enter'){const it=cmdkItems[cmdkIdx];if(it){e.preventDefault();location.href=it.href}}
    else if(e.key==='Escape'){closeCmdk()}
  });
}
function openCmdk(){buildCmdk();const el=$('#cmdk');el.hidden=false;const inp=$('#cmdk-input');inp.value='';cmdkIdx=0;runCmdk('');setTimeout(()=>inp.focus(),20)}
function closeCmdk(){const el=$('#cmdk');if(el)el.hidden=true}
async function runCmdk(q){
  const list=$('#cmdk-list');if(!list)return;
  const query=(q||'').trim();
  cmdkItems=[];
  if(query.length<2){
    cmdkItems=catalog.map(b=>({kind:'كتاب',title:b.title,sub:(b.author||'')+' · '+(b.category||''),href:bookUrl(b.slug)}));
    cmdkItems.push({kind:'صفحة',title:'مكتبتي',sub:'حالتك ومجموعاتك',href:base+'my-library.html'});
    cmdkItems.push({kind:'صفحة',title:'إحصائياتي',sub:'دقائق القراءة والهدف',href:base+'statistics.html'});
    cmdkItems.push({kind:'صفحة',title:'تظليلاتي',sub:'التظليلات والملاحظات',href:base+'highlights.html'});
  }else{
    for(const b of catalog){
      let data;try{data=await getBook(b.slug)}catch{continue}
      for(const ch of data.chapters){
        for(const blk of ch.blocks){
          const ix=blk.text.indexOf(query);
          if(ix>=0)cmdkItems.push({kind:'نتيجة',title:ch.title,sub:b.title+' · '+blk.text.slice(Math.max(0,ix-30),ix+query.length+45),href:readUrl(b.slug)+'?find='+encodeURIComponent(query)+'#'+encodeURIComponent(blk.id)});
          if(cmdkItems.length>=24)break;
        }
        if(cmdkItems.length>=24)break;
      }
      if(cmdkItems.length>=24)break;
    }
  }
  cmdkIdx=0;paintCmdk();
}
function paintCmdk(){
  const list=$('#cmdk-list');if(!list)return;
  list.innerHTML=cmdkItems.map((it,i)=>`<a class="cmdk-item${i===cmdkIdx?' active':''}" href="${it.href}"><span class="cmdk-kind">${esc(it.kind)}</span><span class="cmdk-copy"><strong>${esc(it.title)}</strong><small>${esc(it.sub)}</small></span></a>`).join('')||'<div class="cmdk-empty">لا نتائج مطابقة</div>';
  const act=list.querySelector('.cmdk-item.active');if(act)act.scrollIntoView({block:'nearest'});
}
document.addEventListener('keydown',e=>{
  if((e.metaKey||e.ctrlKey)&&(e.key==='k'||e.key==='K')){e.preventDefault();openCmdk();return}
  if(e.key==='Escape')closeCmdk();
});
/* chapter jumps: smooth scroll, cross-fade where the browser supports it */
document.addEventListener('click',e=>{
  if(page!=='reader')return;
  const a=e.target.closest('a[href^="#"]');if(!a)return;
  const id=decodeURIComponent(a.getAttribute('href').slice(1));if(!id)return;
  const el=document.getElementById(id);if(!el)return;
  e.preventDefault();
  const isChapter=el.classList.contains('reader-chapter')||el.classList.contains('chapter-divider')||!!el.querySelector('.chapter-divider');
  if(isChapter&&document.startViewTransition&&!reduceMotion){
    document.startViewTransition(()=>{el.scrollIntoView({behavior:'auto',block:'start'})});
  }else{
    el.scrollIntoView({behavior:'smooth',block:'start'});
  }
  history.replaceState(null,'','#'+encodeURIComponent(id));
});
document.addEventListener('DOMContentLoaded',()=>{
  initHeader();buildCmdk();
  const app=$('#app');
  if(app){
    let t=null;
    new MutationObserver(()=>{clearTimeout(t);t=setTimeout(enhance,60)}).observe(app,{childList:true,subtree:true});
  }
  enhance();
  document.querySelectorAll('img').forEach(i=>{i.loading='lazy';i.decoding='async'});
});

/* --- shell interactions: theme, sidebar, pills, continue --- */
document.addEventListener('click',e=>{
  const th=e.target.closest('[data-theme-toggle]');
  if(th){openThemeSheet();return}
  const os=e.target.closest('[data-open-sections]');if(os){openSectionsSheet();return}
  if(e.target.closest('[data-lib-filter]')){openFilterSheet();return}
  if(e.target.closest('[data-scroll-shelf]')){document.getElementById('shelf')?.scrollIntoView({behavior:'smooth',block:'start'});return}
  const bt=e.target.closest('[data-btab]');
  if(bt){const k=bt.dataset.btab;document.querySelectorAll('.tabs .tab').forEach(t=>{const on=t.dataset.btab===k;t.classList.toggle('active',on);t.setAttribute('aria-selected',on?'true':'false')});document.querySelectorAll('.tab-panel').forEach(pl=>{pl.hidden=pl.dataset.panel!==k});bt.scrollIntoView({inline:'center',block:'nearest'});return}
  const sb=e.target.closest('[data-sidebar-toggle]');
  if(sb){const el=$('#sidebar'),bd=$('#sidebar-backdrop');if(!el)return;el.classList.toggle('open');if(bd)bd.hidden=!el.classList.contains('open');return}
  const bd=e.target.closest('#sidebar-backdrop');
  if(bd){$('#sidebar')?.classList.remove('open');bd.hidden=true;return}
  const cont=e.target.closest('[data-continue-read]');
  if(cont){const last=catalog.find(b=>state.progress[b.slug])||catalog[0];if(last)location.href=readUrl(last.slug);return}
  const pill=e.target.closest('[data-cat]');
  if(pill){document.querySelectorAll('.pill,.lib-tab').forEach(p=>{p.classList.remove('active');if(p.hasAttribute('aria-pressed'))p.setAttribute('aria-pressed','false')});if(pill.classList.contains('lib-tab')||pill.classList.contains('pill')){pill.classList.add('active');if(pill.hasAttribute('aria-pressed'))pill.setAttribute('aria-pressed','true')};const c=pill.dataset.cat;if(pill.classList.contains('lib-tab')){libCat=c||'';applyLibFilter()}else{document.querySelectorAll('.book-card').forEach(card=>{card.style.display=(!c||card.dataset.cat===c)?'':'none'})}return}
});

init();


/* --- لوحة أدوات القارئ (موبايل) على نظام النوافذ نفسه --- */
function openRtSheet(){
 const tb=document.querySelector('.reader-toolbar');if(!tb)return;
 const basePx=innerWidth<=1023?19:21;
 const px=Number(state.settings.sizePx)||basePx;
 const lead=Number(state.settings.leading)||1.95;
 const theme=state.settings.theme||'day';
 const sampleEl=document.querySelector('.reader-block.type-lead')||document.querySelector('.reader-block');
 const sample=(sampleEl?sampleEl.textContent.trim():'العلمُ نورٌ يقذفه اللهُ في قلبِ من يشاء، وبه يُعرف الحقُّ ويُهتدى إلى الطريق.').slice(0,220);
 const body=`<div class="sheet-head"><strong>إعدادات القراءة</strong><button class="sheet-x" data-sheet-close aria-label="إغلاق" data-tip="إغلاق" title="إغلاق">${ico('x')}</button></div>
  <div class="rts-body">
   <div class="rts-preview" aria-hidden="true">
     <span class="rts-preview-kicker">معاينة</span>
     <p class="rts-preview-text">${esc(sample)}</p>
   </div>
   <div class="rts-group">
     <span class="rts-label">المظهر</span>
     <div class="rts-row rts-chips">
       ${THEMES.map(([k,label])=>`<button type="button" data-theme="${k}" aria-pressed="${theme===k}">${ICONS[THEME_ICON[k]]||ICONS.sun}<span>${label}</span></button>`).join('')}
     </div>
   </div>
   <div class="rts-group">
     <span class="rts-label">خلفية القراءة</span>
     <div class="rts-row rts-chips rts-papers">
       <button type="button" data-paper="grain" aria-pressed="${(state.settings.paper||'grain')==='grain'}"><span>١ حبيبات ورق</span></button>
       <button type="button" data-paper="excerpt" aria-pressed="${(state.settings.paper||'grain')==='excerpt'}"><span>٢ مقتطفات الكتاب</span></button>
       <button type="button" data-paper="magazine" aria-pressed="${(state.settings.paper||'grain')==='magazine'}"><span>٣ مجلة</span></button>
       <button type="button" data-shadow aria-pressed="${!!state.settings.pageShadow}"><span>ظل الصفحة</span></button>
     </div>
   </div>
   <div class="rts-group">
     <span class="rts-label">نمط الأيقونات</span>
     <div class="rts-row rts-chips rts-papers">
       <button type="button" data-iconstyle="1" aria-pressed="${(state.settings.iconStyle||'1')==='1'}"><span>١</span></button>
       <button type="button" data-iconstyle="2" aria-pressed="${(state.settings.iconStyle||'1')==='2'}"><span>٢</span></button>
       <button type="button" data-iconstyle="3" aria-pressed="${(state.settings.iconStyle||'1')==='3'}"><span>٣</span></button>
     </div>
   </div>
   <div class="rts-group">
     <span class="rts-label">حجم الخط</span>
     <div class="rts-row rts-stepper">
       <button type="button" data-font="-" aria-label="تصغير الخط">${ICONS.aMinus}</button>
       <b id="rts-size">${arabic(px)}</b>
       <button type="button" data-font="+" aria-label="تكبير الخط">${ICONS.aPlus}</button>
     </div>
   </div>
   <div class="rts-group">
     <span class="rts-label">الخط</span>
     <div class="rts-row rts-chips rts-fonts">
       <button type="button" data-fontfamily="amiri" aria-pressed="${(state.settings.font||'amiri')==='amiri'}"><span class="rts-ff-amiri">أميري</span></button>
       <button type="button" data-fontfamily="tajawal" aria-pressed="${(state.settings.font||'amiri')==='tajawal'}"><span class="rts-ff-tajawal">تجوال</span></button>
       <button type="button" data-fontfamily="cairo" aria-pressed="${(state.settings.font||'amiri')==='cairo'}"><span class="rts-ff-cairo">القاهرة</span></button>
       <button type="button" data-fontfamily="scheherazade" aria-pressed="${(state.settings.font||'amiri')==='scheherazade'}"><span class="rts-ff-scheherazade">شهرزاد</span></button>
       <button type="button" data-fontfamily="notoNaskh" aria-pressed="${(state.settings.font||'amiri')==='notoNaskh'}"><span class="rts-ff-notoNaskh">نوتو</span></button>
       <button type="button" data-fontfamily="lateef" aria-pressed="${(state.settings.font||'amiri')==='lateef'}"><span class="rts-ff-lateef">لطيف</span></button>
     </div>
   </div>
   <div class="rts-group">
     <span class="rts-label">تباعد الأسطر</span>
     <div class="rts-row rts-stepper">
       <button type="button" data-leading="-" aria-label="تقليل التباعد">${ICONS.leadMinus}</button>
       <b id="rts-lead">${arabic(Number(lead.toFixed(2)))}</b>
       <button type="button" data-leading="+" aria-label="زيادة التباعد">${ICONS.leadPlus}</button>
     </div>
   </div>
   <div class="rts-group">
     <span class="rts-label">تباعد الحروف</span>
     <div class="rts-row rts-stepper">
       <button type="button" data-ls="-" aria-label="تقليل تباعد الحروف">−</button>
       <b>${arabic(Number((Number(state.settings.letterSpacing)||0).toFixed(2)))}</b>
       <button type="button" data-ls="+" aria-label="زيادة تباعد الحروف">+</button>
     </div>
   </div>
   <div class="rts-group">
     <span class="rts-label">تباعد الكلمات</span>
     <div class="rts-row rts-stepper">
       <button type="button" data-ws="-" aria-label="تقليل تباعد الكلمات">−</button>
       <b>${arabic(Number((Number(state.settings.wordSpacing)||0).toFixed(2)))}</b>
       <button type="button" data-ws="+" aria-label="زيادة تباعد الكلمات">+</button>
     </div>
   </div>
   <div class="rts-group">
     <span class="rts-label">هامش العمود</span>
     <div class="rts-row rts-chips rts-papers">
       <button type="button" data-margin="narrow" aria-pressed="${(state.settings.margin||'medium')==='narrow'}"><span>ضيق</span></button>
       <button type="button" data-margin="medium" aria-pressed="${(state.settings.margin||'medium')==='medium'}"><span>متوسط</span></button>
       <button type="button" data-margin="wide" aria-pressed="${(state.settings.margin||'medium')==='wide'}"><span>واسع</span></button>
     </div>
   </div>
  </div>
  <div class="rts-actions">
    <button class="button-quiet" type="button" data-rt-reset>إعادة للافتراضي</button>
    <a class="button-quiet" href="${bookUrl(slug)}">رجوع لصفحة الكتاب</a>
  </div>
  <p class="rts-ver">نسخة الموقع: <b>${esc(APP_V)}</b></p>`;
 sheetOpen('rt',body);
}
document.addEventListener('click',e=>{
  if(e.target.closest('[data-focus-exit]')){toggleFocus(false);return}
  if(e.target.closest('[data-rt-reset]')){
   const y=window.scrollY;
   const topEl=[...document.querySelectorAll('.reader-block')].find(el=>el.getBoundingClientRect().bottom>140);
   const anchor=topEl?topEl.dataset.block:null;const off=topEl?topEl.getBoundingClientRect().top:0;
   const before={size:state.settings.sizePx,leading:state.settings.leading,font:state.settings.font||'amiri',theme:state.settings.theme||'day'};
   delete state.settings.sizePx;state.settings.leading=1.95;state.settings.font='amiri';state.settings.columns=1;state.settings.width='narrow';state.settings.theme='day';
   save();applySettings();try{syncSidebarTheme()}catch(e){}
   requestAnimationFrame(()=>{const el=anchor?document.getElementById(anchor):null;
     if(el){const d=el.getBoundingClientRect().top-off;window.scrollTo({top:Math.max(0,window.scrollY+d),behavior:'auto'})}
     else{window.scrollTo({top:y,behavior:'auto'})}});
   const ch=[];if(before.size!==undefined)ch.push('حجم الخط');if(Math.abs((Number(before.leading)||1.95)-1.95)>0.001)ch.push('التباعد');if(before.font!=='amiri')ch.push('الخط');if(before.theme!=='day')ch.push('المظهر');
   toast(ch.length?('رجعت للافتراضي: '+ch.join('، ')):'الإعدادات هي الافتراضي أصلاً');
   return}
  if(e.target.closest('[data-audio-close]')){
    const a=$('#audio-engine');if(a)a.pause();
    const d=$('#audio-dock');if(d)d.hidden=true;
    document.body.classList.remove('dock-open');
    document.querySelectorAll('.reader-block.is-speaking').forEach(x=>x.classList.remove('is-speaking'));
    document.querySelectorAll('.audio-word.active').forEach(x=>x.classList.remove('active'));
    return;
  }
  if(e.target.closest('[data-rt-more]')){toggleRtMenu();return}
  if(e.target.closest('[data-rt-sheet]')){closeRtMenu();setTimeout(openRtSheet,120);return}
});

/* --- PWA: تسجيل عامل الخدمة للعمل بلا اتصال --- */
if('serviceWorker' in navigator){
  addEventListener('load',()=>{
    // نطاق واحد للموقع كله (كان بيتسجّل بنطاق مجلد الكتاب → /books/bidaya/sw.js = 404 ومابيتثبّتش)
    const scope=base;
    navigator.serviceWorker.register(base+'sw.js',{scope,updateViaCache:'none'}).then(r=>{try{r.update()}catch(e){}}).catch(()=>{});
  });
  // اطلب فحص تحديث للـSW عند كل فتحة وعند الرجوع للتطبيق
  try{const reg=()=>navigator.serviceWorker.getRegistration().then(r=>r&&r.update()).catch(()=>{});reg();document.addEventListener('visibilitychange',()=>{if(!document.hidden)reg()})}catch(e){}
  navigator.serviceWorker.addEventListener('message',e=>{
    const d=e.data||{};
    if(d.type==='sw-updated'){
      const k='bunyan-reloaded-'+d.v;
      try{ if(!sessionStorage.getItem(k)){ sessionStorage.setItem(k,'1'); setTimeout(()=>location.reload(),600); } }catch(err){}
    }
  });
}

/* ===== خلفية القراءة: ١ حبيبات ورق · ٢ مقتطفات من الكتاب · ٣ مجلة ===== */
function paperMode(){return (state.settings&&state.settings.paper)||'grain'}
function paperTxt(b){return String((b&&b.text)||'').replace(/\s+/g,' ').trim()}
function paperLines(ch){return ((ch&&ch.blocks)||[]).filter(b=>['t','lead','hadith','ghaz','narr'].includes(b.type)).map(paperTxt).filter(t=>t.length>45)}
function paperPullQuote(ch){
  const cand=paperLines(ch).flatMap(t=>t.split(/(?<=[.؟!])\s+/)).filter(x=>x.length>=60&&x.length<=150);
  if(!cand.length)return '';
  return cand.sort((a,b)=>b.length-a.length)[0];
}
function paperLayer(){
  let el=document.getElementById('paper-layer');
  if(!el){
    el=document.createElement('div');el.id='paper-layer';el.setAttribute('aria-hidden','true');
    document.body.appendChild(el);
  }
  return el;
}
function buildPaper(){
  if(page!=='reader'||!book){const el=document.getElementById('paper-layer');if(el)el.remove();return}
  const mode=paperMode();
  document.querySelectorAll('.pull-quote').forEach(e=>e.remove());
  document.querySelectorAll('.reader-block.dc').forEach(e=>e.classList.remove('dc'));
  const el=paperLayer();
  el.innerHTML='';
  el.dataset.mode=mode;
  if(mode==='excerpt'){
    const secs=[...document.querySelectorAll('.reader-chapter')];
    const first=secs[0]?secs[0].id:'';
    const idx=Math.max(0,book.chapters.findIndex(c=>c.id===first));
    const items=[];
    for(const d of [-1,1,-2,2,3]){
      const ch=book.chapters[idx+d]; if(!ch)continue;
      const lines=paperLines(ch); if(!lines.length)continue;
      items.push(lines[0].slice(0,190));
      if(items.length>=3)break;
    }
    el.innerHTML=items.map((t,i)=>`<p class="pl pl-${i+1}">${esc(t)}</p>`).join('');
  }
  if(mode==='magazine'){
    document.querySelectorAll('.reader-chapter').forEach((sec,i)=>{
      const ch=book.chapters[i]; if(!ch)return;
      const dc=sec.querySelector('.reader-block.type-t,.reader-block.type-lead'); if(dc){dc.classList.add('dc');try{
        const w=document.createTreeWalker(dc,NodeFilter.SHOW_TEXT);const node=w.nextNode();
        if(node&&node.textContent.trim()){const i=node.textContent.search(/\S/);const word=(node.textContent.slice(i).match(/^\S+/)||[''])[0];
          if(word&&word.replace(/[\u064B-\u0652\u0670]/g,'').length<=11){const r=document.createRange();r.setStart(node,i);r.setEnd(node,i+word.length);const sp=document.createElement('span');sp.className='dc-word';r.surroundContents(sp)}}
      }catch(e){}}
      const q=paperPullQuote(ch); if(!q)return;
      const fig=document.createElement('figure');
      fig.className='pull-quote';
      fig.innerHTML=`<blockquote>${esc(q)}</blockquote><figcaption>من الباب نفسه</figcaption>`;
      const head=sec.querySelector('.chapter-divider');
      if(head&&head.nextSibling)sec.insertBefore(fig,head.nextSibling); else if(head)sec.appendChild(fig);
    });
  }
}
let __paperIdx=-1;
function syncPaperChapter(idx){
  if(page!=='reader'||paperMode()!=='excerpt')return;
  if(idx===__paperIdx)return;
  __paperIdx=idx;
  const el=document.getElementById('paper-layer');
  if(!el)return;
  const items=[];
  for(const d of [-1,1,-2,2,3]){
    const ch=book.chapters[idx+d]; if(!ch)continue;
    const lines=paperLines(ch); if(!lines.length)continue;
    items.push(lines[0].slice(0,190));
    if(items.length>=3)break;
  }
  el.innerHTML=items.map((t,i)=>`<p class="pl pl-${i+1}">${esc(t)}</p>`).join('');
}

/* مفتاح ظل الصفحة: مستمع مستقل في مرحلة الالتقاط حتى لا يبتلعه أي معالج آخر */
document.addEventListener('click',e=>{
  const b=e.target&&e.target.closest&&e.target.closest('[data-shadow]');
  if(!b)return;
  e.preventDefault();e.stopPropagation();
  state.settings.pageShadow=!state.settings.pageShadow;save();applySettings();
  b.setAttribute('aria-pressed',String(!!state.settings.pageShadow));
  toast(state.settings.pageShadow?'ظل الصفحة: مفعّل':'ظل الصفحة: مقفول');
},true);

/* التمرير إلى المرساة بعد الرسم: about.html#review كان لا يصل للقسم */
function scrollToHashAfterRender(){
  if(!location.hash)return;
  const go=()=>{const id=decodeURIComponent(location.hash.slice(1));const el=id&&document.getElementById(id);
    if(el){const y=el.getBoundingClientRect().top+window.scrollY-96;window.scrollTo({top:Math.max(0,y),behavior:'auto'});return true}return false};
  setTimeout(go,60);setTimeout(go,400);
}
window.addEventListener('load',scrollToHashAfterRender);
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href*="#"]');if(!a)return;
  const href=a.getAttribute('href')||'';
  if(href.startsWith('#')&&page==='reader'&&book&&book.chapters){const id=decodeURIComponent(href.slice(1));if(id&&!document.getElementById(id)){const ci=book.chapters.findIndex(c=>c.id===id);if(ci>=0){e.preventDefault();try{ensureChaptersUpTo(ci)}catch(_){}
  const doJump=()=>{const el=document.getElementById(id);if(!el)return;el.scrollIntoView({block:'start',behavior:'auto'});
   setTimeout(()=>{const e2=document.getElementById(id);if(e2&&Math.abs(e2.getBoundingClientRect().top)>innerHeight*1.5)e2.scrollIntoView({block:'start',behavior:'auto'})},360)};
  setTimeout(doJump,150);return}}}
  if(!href.includes('.html#'))return;
  setTimeout(scrollToHashAfterRender,500);},true);
