(() => {
'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const base=document.querySelector('meta[name="app-base"]')?.content||'./';
const page=document.body.dataset.page, slug=document.body.dataset.slug||'bidaya';
const K='bunyan-library-v1';
const blank=()=>({status:{},favorites:[],collections:[],progress:{},bookmarks:[],highlights:[],sessions:{},chapterDone:{},goal:30,settings:{theme:'day',size:1.1875,leading:1.95,columns:1},completed:[],positions:{},recent:[],goals:{day:10,week:5,month:1},bestStreak:0,readChapters:{}});
let state;try{state={...blank(),...JSON.parse(localStorage.getItem(K)||'{}')};}catch{state=blank()}
const ensure=()=>{const d=blank();Object.keys(d).forEach(k=>{if(state[k]===undefined||state[k]===null)state[k]=d[k]});if(!state.goals||typeof state.goals!=='object')state.goals={...d.goals};['day','week','month'].forEach(k=>{if(typeof state.goals[k]!=='number')state.goals[k]=d.goals[k]});state.positions=state.positions||{};state.recent=state.recent||[];state.readChapters=state.readChapters||{}};
ensure();
function save(){localStorage.setItem(K,JSON.stringify(state));window.dispatchEvent(new Event('bunyan:change'))}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const arabic=n=>new Intl.NumberFormat('en-US').format(n||0);
const localDay=d=>{const x=new Date(d);return new Date(x.getTime()-x.getTimezoneOffset()*60000).toISOString().slice(0,10)}; const today=()=>localDay(new Date());
const toast=t=>{let n=$('#toast');if(!n){n=document.createElement('div');n.id='toast';n.className='toast';document.body.append(n)}n.textContent=t;n.hidden=false;clearTimeout(toast.timer);toast.timer=setTimeout(()=>n.hidden=true,2200)};
const bookUrl=s=>`${base}books/${encodeURIComponent(s)}/`;
const readUrl=s=>`${base}books/${encodeURIComponent(s)}/read.html`;
let catalog=[],book=null,audioMap={};
const CATS={'تزكية':{c:'#7C3AED',i:'flame'},'تزكية وسلوك':{c:'#7C3AED',i:'flame'},'فقه':{c:'#14B8A6',i:'book'},
 'أذكار':{c:'#F59E0B',i:'sun'},'قصص':{c:'#F97316',i:'library'},'حديث':{c:'#0EA5E9',i:'book'},
 'تفسير':{c:'#10B981',i:'book'},'رقائق':{c:'#EC4899',i:'flame'}};
const IMG_ROOT=new URL(base+'assets/img/',location.href).href;
const COVER_IMGS=Array.from({length:13},(_,i)=>`${IMG_ROOT}cover-${String(i+1).padStart(2,'0')}.webp`);
const hashOf=b=>Math.abs(String(b.slug||b.title||'x').split('').reduce((a,ch)=>a+ch.charCodeAt(0),0));
const coverImg=b=>COVER_IMGS[hashOf(b)%COVER_IMGS.length];
const HERO_IMG=`${IMG_ROOT}hero-1600.webp`;
const SECTION_IMGS=[1,2,3,4].map(i=>`${IMG_ROOT}card-0${i}.webp`);
const catOf=b=>CATS[b.category]||{c:'#A9834B',i:'book'};
function starPath(cx,cy,r,points=8){let p='';for(let k=0;k<points*2;k++){const rr=k%2?r*.45:r;const a=Math.PI*k/points-Math.PI/2;p+=(k?'L':'M')+(cx+rr*Math.cos(a)).toFixed(2)+' '+(cy+rr*Math.sin(a)).toFixed(2)}return p+'Z'}
function coverPattern(seed){const n=Math.abs(seed)%4;let g='';const step=44;for(let y=step/2;y<200;y+=step){for(let x=step/2;x<200;x+=step){const off=(Math.round(y/step)%2)*step/2;g+=`<path d="${starPath(x+off,y,n===1?15:n===2?11:13,n===3?6:8)}" fill="none" stroke="rgba(255,255,255,.34)" stroke-width="1.2"/>`}}return g}
function spreadCover(b){const c=catOf(b).c;return `<div class="spread-cover" style="--sc:${c}"><span class="sp-cat">${esc(b.category||'كتاب')}</span><strong class="sp-title">${esc(b.title)}</strong><span class="sp-rule"></span><span class="sp-author">${esc(b.author||'المؤلف')}</span><span class="sp-meta">${arabic(b.chapterCount||0)} فصلًا · ${arabic(b.wordCount||0)} كلمة</span><span class="sp-mark">بنيان</span></div>`}
function cover(b){const c=catOf(b).c;const seed=(b.slug||b.title||'').split('').reduce((a,ch)=>a+ch.charCodeAt(0),0);return `<div class="book-cover" style="--cover:${c};--cover-img:url('${coverImg(b)}')"><svg class="cover-art" viewBox="0 0 180 220" aria-hidden="true" preserveAspectRatio="xMidYMid slice">${coverPattern(seed)}</svg><span class="book-cover-title">${esc(b.title)}</span><span class="book-cover-author">بنيان</span></div>`}
const ORNAMENT=`<svg class="ornament" viewBox="0 0 120 16" aria-hidden="true"><path d="M4 8h34M82 8h34" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><path d="M60 2l4.5 6L60 14l-4.5-6z" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="45" cy="8" r="2" fill="currentColor"/><circle cx="75" cy="8" r="2" fill="currentColor"/></svg>`;function skeleton(){const app=$('#app');if(!app)return;app.innerHTML='<div class="skel-wrap" aria-hidden="true"><div class="skel skel-hero"></div><div class="skel-grid"><div class="skel skel-card"></div><div class="skel skel-card"></div></div></div>'}
function navLinks(){return `<a class="top-link ${page==='library'?'active':''}" href="${base}">المكتبة</a><a class="top-link ${page==='personal'?'active':''}" href="${base}my-library.html">مكتبتي</a><a class="top-link ${page==='stats'?'active':''}" href="${base}statistics.html">إحصائياتي</a><a class="top-link ${page==='highlights'?'active':''}" href="${base}highlights.html">تظليلاتي</a>`}
/* ===== Lucide (inline, 1.75) ===== */
const LUCIDE={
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
function ico(n){const p=LUCIDE[n];if(!p)return '';return `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${p}</svg>`}
const ICONS={book:ico('book'),grid:ico('layout_grid'),chart:ico('chart_no_axes_column'),marker:ico('highlighter'),heart:ico('heart'),play:ico('play'),moon:ico('moon'),menu:ico('menu'),search:ico('search'),clock:ico('clock'),flame:ico('flame'),sun:ico('sun'),sepia:ico('contrast'),aMinus:ico('minus'),aPlus:ico('plus'),leadMinus:ico('rows_2'),leadPlus:ico('rows_3'),col1:ico('square'),col2:ico('columns_2'),narrow:ico('arrow_left_right'),wide:ico('move_horizontal'),list:ico('list')};


function savePosition(){if(page!=='reader'||!book)return;const max=document.documentElement.scrollHeight-innerHeight;const pct=max>4?Math.min(1,Math.max(0,window.scrollY/max)):0;const blocks=[...document.querySelectorAll('.reader-block')];if(!blocks.length)return;const mid=innerHeight*0.55;let last=null,count=0;blocks.forEach(el=>{if(el.getBoundingClientRect().top<mid){last=el;count++}});const rec={slug,ch:(last&&last.dataset.chapter)||book.chapters[0].id,block:last?last.dataset.block:null,pct,at:Date.now()};state.positions[slug]=rec;state.recent=[rec,...state.recent.filter(r=>r.slug!==slug)].slice(0,10);const p=Math.round(count/blocks.length*100);state.progress[slug]={...(state.progress[slug]||{}),progress:Math.max(p,(state.progress[slug]||{}).progress||0),chapter:rec.ch,block:rec.block,at:rec.at};state.readChapters[slug]=state.readChapters[slug]||[];if(!state.readChapters[slug].includes(rec.ch))state.readChapters[slug].push(rec.ch);save()}
function restorePosition(){if(page!=='reader'||location.hash)return;const pos=state.positions[slug];if(!pos||!pos.block)return;const el=document.getElementById(pos.block);if(!el)return;const y=el.getBoundingClientRect().top+window.scrollY-96;window.scrollTo({top:Math.max(0,y),behavior:'auto'})}
let sess={start:0,last:0,timer:null};
function endSession(){if(!sess.start)return;const secs=Math.round((sess.last-sess.start)/1000);sess={start:0,last:0,timer:null};if(secs>=10){const k=today();state.sessions[k]=(state.sessions[k]||0)+secs;save();checkGoals()}}
function noteActivity(){const now=Date.now();if(!sess.start)sess.start=now;sess.last=now;clearTimeout(sess.timer);sess.timer=setTimeout(endSession,60000)}
function checkGoals(){const mins=todayMinutes(),g=state.goals.day||10;if(mins>=g){const key='bunyan-celebrated-'+today();if(!localStorage.getItem(key)){localStorage.setItem(key,'1');toast('تحقّق هدف اليوم: '+arabic(mins)+' دقيقة قراءة')}}}
function goalPct(value,target){return Math.min(1,target>0?value/target:0)}
function weekDaysRead(){const t=dailyTargetSecs();let n=0;for(let i=0;i<7;i++){const d=new Date();d.setDate(d.getDate()-i);if((state.sessions[localDay(d)]||0)>=Math.min(t,60))n++}return n}
function minutesThisMonth(){const m=today().slice(0,7);return Math.floor(Object.entries(state.sessions).filter(([k])=>k.startsWith(m)).reduce((a,[,v])=>a+v,0)/60)}
function dailyTargetSecs(){return Math.max(1,(state.goals?.day||10))*60}
function streakDays(){let n=0;const t=dailyTargetSecs();const off=(state.sessions[today()]||0)>=t?0:1;for(let i=off;i<365;i++){const d=new Date();d.setDate(d.getDate()-i);if((state.sessions[localDay(d)]||0)>=t)n++;else break}if(n>(state.bestStreak||0)){state.bestStreak=n}return n}
function todayMinutes(){return Math.floor((state.sessions[today()]||0)/60)}
function shellSidebar(){
  const el=$('#sidebar');if(!el)return;
  const last=catalog.find(b=>state.progress[b.slug]);
  const done=Object.values(state.status).filter(v=>v==='done').length;
  const mins=minutesThisMonth(),goal=Math.max(1,state.goal||30);
  const items=[['library','المكتبة',base,ICONS.grid,catalog.length],['personal','مكتبتي',base+'my-library.html',ICONS.book,Object.keys(state.status).length],['stats','إحصائياتي',base+'statistics.html',ICONS.chart,done],['highlights','تظليلاتي',base+'highlights.html',ICONS.marker,(state.highlights||[]).length],['bookmarks','علاماتي',base+'bookmarks.html',ico('bookmark'),(state.bookmarks||[]).length]];
  el.innerHTML=`<div class="sidebar-inner">
    <button class="sidebar-cta" data-continue-read>${ICONS.play}<span>${last?'تابع القراءة':'ابدأ القراءة'}</span></button>
    <nav class="nav"><p class="nav-label">المكتبة</p>
      ${items.map(([k,label,href,ico,count])=>`<a class="nav-item${page===k?' active':''}" href="${href}"><span>${ico}<span>${label}</span></span><span class="nav-count">${arabic(count)}</span></a>`).join('')}
    </nav></div>
    <div class="sidebar-foot">
      <div class="goal-card"><div class="goal-head"><span>هدف الشهر</span><span>${arabic(Math.min(100,Math.round(mins/goal*100)))}%</span></div><div class="goal-track"><span style="width:${Math.min(100,Math.round(mins/goal*100))}%"></span></div><div class="goal-head" style="margin:6px 0 0;font-weight:500;color:var(--muted)"><span>${arabic(mins)} من ${arabic(goal)} دقيقة</span></div></div>
      <div class="theme-row"><span>المظهر</span><button class="theme-toggle" data-theme-toggle>${ICONS.moon}<span data-theme-label>${state.settings.theme==='night'?'ليلي':'نهاري'}</span></button></div>
    </div>`;
}
function shellHeader(){
  const el=$('#app-header');if(!el)return;
  el.innerHTML=`${page!=="library"?`<button class="icon-button" data-back aria-label="رجوع" title="رجوع">${ico("chevron_right")}</button>`:""}<a class="brand" href="${base}" aria-label="بنيان — المكتبة"><span class="brand-logo">${ico('library')}</span><span class="brand-copy"><strong>بنيان</strong><small>مكتبة شروح وتيسير</small></span></a>
    <div class="search-wrap"><span class="search-icon">${ico('search')}</span>
      <label class="search-box" for="global-search"><input id="global-search" type="search" autocomplete="off" placeholder="ابحث في الكتب والفصول…" aria-label="ابحث في الكتب والفصول"><kbd class="search-kbd">⌘K</kbd></label>
      <div id="search-results" class="search-results" hidden></div></div>
    <div class="header-actions">
      <button class="icon-button" data-search-open aria-label="بحث">${ico('search')}</button>
      <a class="button-quiet header-quotes" href="${base}highlights.html" aria-label="اقتباساتي">${ico('highlighter')}<span>اقتباساتي</span></a>
      <button class="icon-button" data-theme-toggle aria-label="تبديل الوضع الليلي">${ico('moon')}</button>
      <a class="avatar" href="${base}my-library.html" aria-label="مكتبتي">ب</a>
    </div>`;
  if(!shellHeader.bound){
    shellHeader.bound=1;
    const onScroll=()=>{const h=$('#app-header');if(h)h.classList.toggle('is-scrolled',window.scrollY>8)};
    window.addEventListener('scroll',onScroll,{passive:true});onScroll();
    document.addEventListener('change',e=>{const g=e.target.closest('[data-goal]');if(!g)return;const k=g.getAttribute('data-goal');const v=Math.max(1,Number(g.value)||1);state.goals[k]=v;save();toast('تم تحديث الهدف');if(page==='stats')renderStats();});
document.addEventListener('click',e=>{
      if(e.target.closest('[data-search-open]')){const h=$('#app-header');if(!h)return;h.classList.add('search-open');setTimeout(()=>$('#global-search')?.focus(),40);return}
      const h=$('#app-header');
      if(h&&h.classList.contains('search-open')&&!e.target.closest('.search-wrap'))h.classList.remove('search-open');
    });
  }
}
function shellTabbar(){
  if(document.getElementById('tabbar'))return;
  const items=[['library','المكتبة',base,ICONS.grid],['personal','مكتبتي',base+'my-library.html',ICONS.book],['stats','إحصائياتي',base+'statistics.html',ICONS.chart],['highlights','تظليلاتي',base+'highlights.html',ICONS.marker]];
  const nav=document.createElement('nav');nav.id='tabbar';nav.className='tabbar';nav.setAttribute('aria-label','تنقّل سريع');
  nav.innerHTML=items.map(([k,label,href,ico])=>`<a class="tab-item${page===k?' active':''}" href="${href}"${page===k?' aria-current="page"':''}>${ico}<span>${label}</span></a>`).join('');
  document.body.appendChild(nav);
}
function setNav(){shellSidebar();shellHeader();shellTabbar();}
async function init(){
 setNav();applySettings();skeleton();
 try{catalog=(await (await fetch(base+'books.json',{cache:'no-cache'})).json()).books||[]}catch{catalog=[]}
 if(new URLSearchParams(location.search).get('sample')==='0')catalog=catalog.filter(b=>!b.sample)
 setNav();
 if(page==='library'){const first=catalog.find(b=>!b.sample)||catalog[0];if(first){try{book=await(await fetch(`${base}books/${first.slug}/book.json`,{cache:'no-cache'})).json()}catch{book=null}}return renderHome();}
 if(page==='personal')return renderPersonal();
 if(page==='stats')return renderStats();
 if(page==='highlights')return renderHighlights();
 if(page==='bookmarks')return renderBookmarks();
 const entry=catalog.find(b=>b.slug===slug);if(entry&&entry.sample){book=sampleBook(entry)}else try{book=await (await fetch(`${base}books/${slug}/book.json`,{cache:'no-cache'})).json()}catch{const app=$('#app');if(app)app.innerHTML='<div class="error-state"><strong>تعذّر تحميل بيانات الكتاب.</strong><p>تأكد من الاتصال ثم أعد المحاولة.</p><button class="button-primary" data-retry>إعادة المحاولة</button></div>';return}
 if(page==='book'){(book&&book.sample)?renderSampleBook(book):renderBook()}
 if(page==='reader')await renderReader();
 setupSearch();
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
 <section class="mb-6"><div class="section-heading"><h2>فصول مميزة</h2><span class="topic-tag">${arabic(chs.length)} فصلًا</span></div>
  <div class="feat-grid">${feat.map((c,i)=>`<a class="feat-card" href="${readUrl(slug)}#${encodeURIComponent(c.id)}"><span class="feat-num">${arabic(i+1)}</span><span class="feat-copy"><strong>${esc(c.title)}</strong><small>${esc(c.subtitle||c.kicker||'')}</small></span>${ico('play')}</a>`).join('')}</div></section>
 ${quotes.length?`<section class="mb-6"><div class="section-heading"><h2>اقتباسات مختارة</h2><a class="button-quiet" href="${base}highlights.html">كل الاقتباسات</a></div>
  <div class="quote-gallery">${quotes.map((q,i)=>`<article class="quote-card ${grad[i%4]}"><p>${esc(q.t.slice(0,150))}</p><small>${esc(q.ch)}</small></article>`).join('')}</div></section>`:''}
 ${partKeys.length?`<section class="mb-6"><div class="section-heading"><h2>أقسام الكتاب</h2></div>
  <div class="part-grid">${partKeys.map((k,i)=>`<a class="part-card" href="${readUrl(slug)}#${encodeURIComponent(parts[k][0].id)}"><span class="ico-circle" style="background:color-mix(in srgb,${colors[i%4]} 12%,transparent);color:${colors[i%4]}">${ico(icons[i%4])}</span><span><strong>${esc(k)}</strong><small>${arabic(parts[k].length)} فصول</small></span></a>`).join('')}</div></section>`:''}
 ${book.author?`<section class="mb-6"><div class="bento-card about-card"><span class="ico-circle gold">${ico('book')}</span><div><span class="eyebrow">عن المؤلف</span><h2>${esc(book.author)}</h2><p>${esc(book.description||'')} النص الأصلي محفوظ، والشرح والتيسير من إعداد بنيان.</p></div></div></section>`:''}`;
}
function renderHome(){let app=$('#app');let last=catalog.find(b=>state.progress[b.slug]);const first=catalog.find(b=>!b.sample)||catalog[0];const hero=last||first;const pct=Math.round((hero&&hero.progress)||0);const cpos=state.positions[hero.slug]||{};const cpct=Math.min(100,Math.max(Math.round((cpos.pct||0)*100),Math.round(((state.progress[hero.slug]||{}).progress)||0)));
 const mins=minutesThisMonth(),done=Object.values(state.status).filter(v=>v==='done').length,streak=streakDays();
 const cats=[...new Set(catalog.map(x=>x.category).filter(Boolean))];
 app.innerHTML=`<header class="masthead"><span class="masthead-mark">بنيان</span><span class="masthead-line">مجلة شروح وتيسير</span><span class="masthead-meta"><b>العدد ${arabic(catalog.filter(b=>!b.sample).length)}</b><span class="page-no">${arabic(catalog.length)} عنوانًا</span></span></header>
   <div class="cover-lines">${catalog.slice(0,3).map((b,i)=>`<a class="cover-line" href="${bookUrl(b.slug)}"><i>${arabic(i+1)}</i><b>${esc(b.title)}</b><span>${esc(b.category||'')}</span></a>`).join('')}</div>
   <section class="hero">
   ${hero?`<div class="hero-card" style="--hero-img:url('${HERO_IMG}');--hero-tint:${catOf(hero).c}"><span class="hero-badge"><i></i>${last?'متابعة القراءة':'ابدأ من هنا'}</span>
     <div class="hero-body"><div class="hero-cover"><span class="cover-ico">${ICONS.book}</span><strong>${esc(hero.title)}</strong><span class="hero-cover-brand">بنيان</span></div>
       <div class="hero-meta"><span class="hero-cat">${esc(hero.category||'كتاب')}</span><h2>${esc(hero.title)}</h2><p class="hero-author">${esc(hero.author||'')}</p>
         <div class="hero-progress"><div class="hero-progress-label"><span>${arabic(pct)}% مقروء</span><span>${arabic(hero.chapterCount||0)} فصلًا</span></div><div class="hero-track"><span style="width:${Math.min(100,pct)}%"></span></div></div></div></div>
     <div class="hero-actions"><a class="button-primary" href="${readUrl(hero.slug)}">${ICONS.play}<span>${last?'تابع القراءة':'ابدأ القراءة'}</span></a><a class="button-secondary" href="${bookUrl(hero.slug)}">تفاصيل الكتاب</a></div></div>`
   :`<div class="hero-card"><span class="hero-badge"><i></i>مكتبة</span><div class="hero-body"><div class="hero-meta"><h2>لا كتب منشورة بعد</h2><p class="hero-author">سيظهر أول شرح هنا فور نشره.</p></div></div></div>`}
   <div class="figures"><div class="stat-card"><span class="ico-circle blue">${ico('book')}</span><p class="stat-label">كتب في المكتبة</p><div class="stat-value"><strong><span data-count="${catalog.length}">${arabic(catalog.length)}</span></strong><small class="emerald">شرح</small></div></div>
   <div class="stat-card"><span class="ico-circle purple">${ico('clock')}</span><p class="stat-label">دقائق هذا الشهر</p><div class="stat-value"><strong><span data-count="${mins}">${arabic(mins)}</span></strong><small class="purple">دقيقة</small></div></div>
   <div class="stat-card"><span class="ico-circle amber">${ico('flame')}</span><p class="stat-label">سلسلة القراءة</p><div class="stat-value"><strong><span data-count="${streak}">${arabic(streak)}</span></strong><small class="amber">يوم</small></div></div></div>
 </section>
 ${homeRich()}
 ${cpos&&cpos.block?`<section class="mb-6"><div class="bento-card continue-card"><div class="continue-copy"><small>كمّل من حيث ما وقفت</small><h3>${esc(hero.title)}${cpct>0?' · '+arabic(cpct)+'%':''}</h3><div class="progress-track"><span style="width:${cpct}%"></span></div></div><a class="button-primary continue-cta" href="${readUrl(hero.slug)}${cpos.block?'#'+encodeURIComponent(cpos.block):''}">${ico('play')}كمّل القراءة</a></div></section>`:''}
 ${cats.length?`<section class="mb-6"><div class="cat-strip">${cats.map(c=>`<a class="cat-chip" href="#shelf" data-cat="${esc(c)}" style="--cc:${(CATS[c]||{}).c||'#A9834B'}"><span class="ico-circle" style="background:color-mix(in srgb, ${(CATS[c]||{}).c||'#A9834B'} 10%, transparent);color:${(CATS[c]||{}).c||'#A9834B'}">${ico((CATS[c]||{}).i||'book')}</span><span>${esc(c)}</span><b>${arabic(catalog.filter(b=>b.category===c).length)}</b></a>`).join('')}</div></section>`:''}
 <section class="mb-6"><div class="bento-card goal-today"><div class="goal-flex">${ringSVG(Math.min(1,todayMinutes()/Math.max(1,state.goals.day)))}<div class="goal-today-copy"><span class="eyebrow">هدف اليوم</span><h2>${arabic(todayMinutes())} من ${arabic(state.goals.day)} دقيقة</h2><p>${todayMinutes()>=state.goals.day?'تحقّق هدف اليوم — استمر':'فاضل '+arabic(Math.max(0,state.goals.day-todayMinutes()))+' دقيقة على هدف اليوم'}</p></div><a class="button-quiet" href="${base}statistics.html">أهدافي</a></div></div></section>
 <section id="shelf" class="mb-6"><div class="section-heading"><h2>كتب المكتبة</h2><span class="topic-tag">${arabic(catalog.length)} كتاب</span></div>
   <div class="pills"><button class="pill active" data-cat="">الكل</button>${cats.map(c=>`<button class="pill" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}</div></section>
 <div class="book-grid">${catalog.map(b=>bookCard(b)).join('')||'<div class="empty-state">لا توجد كتب منشورة بعد.</div>'}</div>`;
 setupSearch();}
function sampleBook(entry){return {...entry,sample:true,chapters:[],audio:{availableSegments:0},partTitles:[]}}
function renderSampleBook(b){const app=$('#app');app.innerHTML=`<nav class="crumbs"><a href="${base}">المكتبة</a><span>›</span><span>${esc(b.title)}</span></nav>
<section class="book-hero"><div class="book-hero-copy"><span class="badge-sample">نموذج</span><span class="eyebrow">${esc(b.category||'كتاب')}</span><h1>${esc(b.title)}</h1><p>${esc(b.description||'')}</p><p class="book-source">شرح وتيسير من إعداد بنيان، والنص الأصلي لـ${esc(b.author||'المؤلف')}. كلام المؤلف محفوظ في إطاره الخاص، وما حوله شرحنا.</p><div class="book-stats"><div class="stat-pill"><strong>${arabic(b.chapterCount||0)}</strong><small>فصلًا</small></div><div class="stat-pill"><strong>${arabic(b.wordCount||0)}</strong><small>كلمة</small></div><div class="stat-pill"><strong>${arabic(b.estimatedListenMinutes||0)}</strong><small>دقيقة استماع</small></div></div><div class="book-tools"><button class="button-quiet" data-status="${esc(b.slug)}" data-value="want">أريد قراءته</button><button class="button-quiet" data-status="${esc(b.slug)}" data-value="reading">أقرأه حاليًا</button><button class="icon-button" data-favorite="${esc(b.slug)}" aria-label="المفضلة" aria-pressed="${state.favorites.includes(b.slug)}">♡</button></div></div><div class="book-hero-cover"><img class="spread-photo" src="${coverImg(b)}" alt="" loading="lazy" decoding="async">${spreadCover(b)}</div></section>
<section class="mb-6"><div class="bento-card soon-card"><span class="ico-circle gold">${ico('book')}</span><div><h2>الشرح قيد الإعداد</h2><p>هذا عنوان نموذجي لعرض شكل المكتبة فقط، ولم يُنشر له شرح بعد. الكتاب الحقيقي المتاح الآن هو «${esc((catalog.find(x=>!x.sample)||{}).title||'بداية الهداية')}».</p><a class="button-primary" href="${bookUrl((catalog.find(x=>!x.sample)||{}).slug||'bidaya')}">${ico('book')}افتح الكتاب المتاح</a></div></div></section>
<section class="section-heading"><div><span class="eyebrow">اقتراحات</span><h2>كتب ذات صلة</h2></div></section><div class="book-grid">${catalog.filter(x=>x.slug!==b.slug&&x.category===b.category).slice(0,4).map(bookCard).join('')||'<p class="empty-state">لا توجد كتب أخرى بعد.</p>'}</div>`}
function bookCard(b){const p=state.progress[b.slug]||{};const pct=Math.round(p.progress||0);return `<article class="book-card" data-cat="${esc(b.category||'')}">
   <div><div class="book-card-top">
     <button class="icon-button fav" data-favorite="${esc(b.slug)}" aria-label="إضافة إلى المفضلة" aria-pressed="${state.favorites.includes(b.slug)}">${ICONS.heart}</button>
     <span class="book-lang">${b.language==='ar'||!b.language?'عربي':'EN'}</span>${b.sample?'<span class="badge-sample">نموذج</span>':''}
     <a class="book-cover" style="--cover:${catOf(b).c};--cover-img:url('${coverImg(b)}')" href="${bookUrl(b.slug)}" aria-label="${esc(b.title)}"><span class="cover-ico">${ICONS.book}</span><strong class="book-cover-title">${esc(b.title)}</strong><span class="book-cover-author">بنيان</span></a>
     ${pct>0?`<span class="card-progress" style="--p:${pct}" title="${pct}% مقروء" aria-label="تقدم القراءة ${pct}%"></span>`:''}
   </div>
   <div class="book-card-copy"><span class="eyebrow">${esc(b.category||'كتاب')}</span><h3>${esc(b.title)}</h3><p>${esc(b.author||'')}</p>
     <div class="card-meta"><span>${arabic(b.chapterCount||0)} فصلًا</span><span>${arabic(b.wordCount||0)} كلمة</span></div>
     <div class="card-actions">${b.sample?`<a class="button-secondary" href="${bookUrl(b.slug)}">قريبًا</a>`:`<a class="button-primary" href="${readUrl(b.slug)}">اقرأ</a>`}<a class="button-quiet" href="${bookUrl(b.slug)}">تفاصيل</a></div>
   </div></div></article>`}
function renderBook(){const b=book,app=$('#app'),p=state.progress[slug]||{};app.innerHTML=`<nav class="crumbs"><a href="${base}">المكتبة</a><span>›</span><span>${esc(b.title)}</span></nav><section class="book-hero"><div class="book-hero-copy"><span class="eyebrow">${esc(b.category||'كتاب')}</span><h1>${esc(b.title)}</h1><p>${esc(b.description||'')}</p><p class="book-source">شرح وتيسير من إعداد بنيان، والنص الأصلي لـ${esc(b.author||'المؤلف')}${b.editionNote?' — '+esc(b.editionNote):''}. كلام المؤلف محفوظ في إطاره الخاص داخل الفصول، وما حوله شرحنا.</p><div class="book-stats"><div class="stat-pill"><strong>${arabic(b.chapterCount)}</strong><small>فصلًا</small></div><div class="stat-pill"><strong>${arabic(b.wordCount)}</strong><small>كلمة</small></div><div class="stat-pill"><strong>${arabic(b.audio?.availableSegments||0)}</strong><small>مقطعًا صوتيًا متاحًا</small></div></div><div class="book-tools"><a class="button-primary" href="${readUrl(slug)}${p.chapter?'#'+encodeURIComponent(p.chapter):''}">${ico('book')}ابدأ القراءة</a><a class="button-secondary" href="${readUrl(slug)}?listen=1">${ico('headphones')}اسمع الكتاب كله</a>${state.positions[slug]?`<a class="button-secondary" href="${readUrl(slug)}?resume=1">${ico('rotate_ccw')}كمّل من حيث ما وقفت</a>`:''}<button class="button-quiet" data-status="${slug}" data-value="reading">أقرأه حاليًا</button><button class="button-quiet" data-status="${slug}" data-value="want">أريد قراءته</button><button class="button-quiet" data-complete-book="${slug}">أنهيت الكتاب</button><button class="icon-button" data-favorite="${slug}" aria-label="المفضلة" aria-pressed="${state.favorites.includes(slug)}">♡</button></div></div><div class="book-hero-cover"><img class="spread-photo" src="${coverImg(b)}" alt="" loading="lazy" decoding="async">${spreadCover(b)}</div></section><section class="section-heading"><div><span class="eyebrow">محتويات الكتاب</span><h2>الفصول</h2></div><span class="topic-tag">${arabic(b.chapters.length)} فصلًا</span></section><div class="toc-list">${b.chapters.map((c,i)=>`<a class="toc-item" href="${readUrl(slug)}#${encodeURIComponent(c.id)}"><span class="toc-number">${arabic(i+1)}</span><span class="toc-copy"><strong>${esc(c.title)}</strong><small>${esc(c.partTitle||'')}</small></span></a>`).join('')}</div><section class="section-heading"><div><span class="eyebrow">اقتراحات</span><h2>كتب ذات صلة</h2></div></section><div class="book-grid">${catalog.filter(x=>x.slug!==slug&&(x.category===b.category||true)).slice(0,4).map(bookCard).join('')||'<p class="empty-state">لا توجد كتب أخرى بعد.</p>'}</div>
`;}
async function loadAudio(){await Promise.all(book.chapters.map(async ch=>{try{const j=await(await fetch(`${base}books/${slug}/audio/${ch.id}/timings.json`)).json();Object.entries(j.segments||{}).forEach(([id,x])=>audioMap[id]={...x,chapter:ch.id})}catch{}}))}
function renderBlock(ch,b){let cls={'lead':'type-lead','t':'type-t','q':'type-q','ref':'type-ref','tk':'type-tk','hadith':'type-hadith','ghaz':'type-ghaz','take':'type-take','div':'type-div','narr':'type-narr','hdr':'type-hdr','wl':'type-wl','n':'type-n','fig':'type-figure','toc':'type-toc','legend':'type-legend','prevl':'type-prevl'}[b.type]||'';let has=!!audioMap[b.id];let marked=state.highlights.filter(h=>h.book===slug&&h.block===b.id);let text=esc(b.text);for(const h of marked){let q=esc(h.quote);if(q&&text.includes(q))text=text.replace(q,`<mark data-hid="${esc(h.id)}" class="hl-${esc(h.color||'gold')}">${q}</mark>`)}const bm=state.bookmarks.some(x=>x.book===slug&&x.block===b.id);return `<div class="reader-block ${cls}" data-type="${esc(b.type)}" id="${esc(b.id)}" data-block="${esc(b.id)}" data-chapter="${esc(ch.id)}" ${has?'data-has-audio="true"':''}>${has?`<button class="paragraph-play" data-play="${esc(b.id)}" aria-label="تشغيل المقطع الصوتي">${ico('play')}</button>`:''}<button class="bookmark-mini" data-blockmark="${esc(b.id)}" data-chapterid="${esc(ch.id)}" aria-label="علامة مرجعية" aria-pressed="${bm}">${ico('bookmark')}</button>${text}</div>`}
async function renderReader(){await loadAudio();let app=$('#app');app.innerHTML=`<div class="reader-shell"><section class="reader-main"><nav class="crumbs"><a href="${base}">المكتبة</a><span>›</span><a href="${bookUrl(slug)}">${esc(book.title)}</a><span>›</span><span>القارئ</span></nav><div class="reader-heading"><div class="reader-heading-row"><div><span class="eyebrow">${esc(book.title)}</span><h1>القارئ</h1><p>تقدمك وإعداداتك محفوظة على هذا الجهاز.</p></div><button class="button-primary" data-listen-all>${ico('headphones')}<span>اسمع الكتاب كله</span></button></div></div><div class="reader-toolbar"><div class="toolbar-group" aria-label="نمط العرض"><button data-theme="day" aria-label="نهاري" title="نهاري">${ICONS.sun}<span class="tb-label">نهاري</span></button><button data-theme="night" aria-label="ليلي" title="ليلي">${ICONS.moon}<span class="tb-label">ليلي</span></button><button data-theme="sepia" aria-label="سيبيا" title="سيبيا">${ICONS.sepia}<span class="tb-label">سيبيا</span></button></div><div class="toolbar-group"><button data-font="-" aria-label="تصغير الخط" title="تصغير الخط">${ICONS.aMinus}<span class="tb-label">خط −</span></button><button data-font="+" aria-label="تكبير الخط" title="تكبير الخط">${ICONS.aPlus}<span class="tb-label">خط +</span></button></div><div class="toolbar-group"><button data-leading="-" aria-label="تقليل التباعد" title="تقليل التباعد">${ICONS.leadMinus}<span class="tb-label">تباعد −</span></button><button data-leading="+" aria-label="زيادة التباعد" title="زيادة التباعد">${ICONS.leadPlus}<span class="tb-label">تباعد +</span></button></div><div class="toolbar-group"><button data-columns="1" aria-label="عمود واحد" title="عمود واحد">${ICONS.col1}<span class="tb-label">عمود</span></button><button data-columns="2" aria-label="عمودان" title="عمودان">${ICONS.col2}<span class="tb-label">عمودان</span></button></div><div class="toolbar-group"><button data-width="narrow" aria-label="عرض ضيق" title="عرض ضيق">${ICONS.narrow}<span class="tb-label">عرض ضيق</span></button><button data-width="wide" aria-label="عرض واسع" title="عرض واسع">${ICONS.wide}<span class="tb-label">عرض واسع</span></button></div><div class="reader-controls"><button class="button-quiet" data-focus aria-label="وضع التركيز" title="وضع التركيز">${ico('type')}</button><button class="button-quiet" data-last-pos aria-label="آخر موضع" title="آخر موضع">${ico('rotate_ccw')}</button><button class="button-quiet" data-reader-toc aria-label="الفصول" title="الفصول">${ICONS.list}<span class="tb-label">الفصول</span></button><button class="rt-more" data-rt-more aria-label="المزيد من الأدوات" title="المزيد">⋯</button></div></div><div class="reader-content">${book.chapters.map((ch,i)=>`<section class="reader-chapter" id="${esc(ch.id)}"><header class="chapter-divider"><span class="eyebrow">${esc(ch.kicker||('الفصل '+arabic(i+1)))}</span><h2>${esc(ch.title)}</h2><button class="chapter-bookmark" data-bookmark="${esc(ch.id)}" aria-label="حفظ علامة مرجعية للفصل" aria-pressed="${state.bookmarks.some(x=>x.book===slug&&x.chapter===ch.id)}">${state.bookmarks.some(x=>x.book===slug&&x.chapter===ch.id)?'إزالة العلامة':'حفظ علامة للفصل'}</button>${ch.subtitle?`<p>${esc(ch.subtitle)}</p>`:''}</header>${ch.blocks.map(b=>renderBlock(ch,b)).join('')}<button class="button-quiet chapter-done" data-done="${esc(ch.id)}">أنهيت هذا الفصل</button></section>`).join('')}</div></section><aside class="reader-toc" id="reader-toc"><h2>فصول الكتاب</h2><a class="toc-back" href="${bookUrl(slug)}">رجوع لصفحة الكتاب</a>${book.chapters.map((c,i)=>`<a href="#${esc(c.id)}">${arabic(i+1)}. ${esc(c.title)}</a>`).join('')}</aside></div><div class="selection-popover" id="selection-tools" hidden><span>احفظ التحديد:</span><button class="color-dot" data-highlight="gold" aria-label="ذهبي"></button><button class="color-dot blue" data-highlight="blue" aria-label="أزرق"></button><button class="color-dot green" data-highlight="green" aria-label="أخضر"></button><button class="button-quiet" data-note-selection>ملاحظة</button><button class="button-quiet" data-share-selection>بطاقة اقتباس</button></div><div class="audio-dock" id="audio-dock" hidden><div class="dock-book"><div class="dock-cover" id="audio-cover" aria-hidden="true"></div><div class="dock-meta"><strong id="audio-title"></strong><small id="audio-label">مقطع صوتي</small></div></div><div class="dock-track"><input class="audio-progress" type="range" min="0" max="1000" value="0" aria-label="موضع الاستماع في الكتاب"><span class="dock-time"><span id="audio-cur">0:00</span> / <span id="audio-dur">0:00</span></span></div><div class="audio-dock-controls"><button class="dock-btn dock-desktop" data-audio-chapter="-1" aria-label="الفصل السابق" title="الفصل السابق">${ico('skip_back')}</button><button class="dock-btn" data-audio-prev aria-label="الفقرة السابقة" title="الفقرة السابقة">${ico('chevron_right')}</button><button class="dock-play" data-audio-toggle aria-label="تشغيل أو إيقاف">${ico('play')}</button><button class="dock-btn" data-audio-next aria-label="الفقرة التالية" title="الفقرة التالية">${ico('chevron_left')}</button><button class="dock-btn dock-desktop" data-audio-chapter="1" aria-label="الفصل التالي" title="الفصل التالي">${ico('skip_forward')}</button><button class="dock-speed" data-audio-speed aria-label="سرعة التشغيل" title="سرعة التشغيل">1×</button><button class="dock-btn" data-audio-sleep aria-label="مؤقت النوم" title="مؤقت النوم">${ico('bed')}</button><label class="audio-toggle dock-desktop" title="متابعة النص"><input type="checkbox" id="follow-audio" checked><span>متابعة النص</span></label><button class="dock-close" data-audio-close aria-label="إغلاق المشغل">${ico('x')}</button></div></div>`;applySettings();
 const aud=$('#audio-engine');
 const setPlayIcon=()=>{const b=$('[data-audio-toggle]');if(b)b.innerHTML=aud.paused?ico('play'):ico('pause')};
 $('.audio-progress').addEventListener('input',e=>{const v=Number(e.target.value)/1000;if(player.mode==='book')seekBook(v);else if(aud.duration)aud.currentTime=aud.duration*v});
 aud.addEventListener('timeupdate',updateDock);
 aud.addEventListener('loadedmetadata',()=>{applyPendingSeek();updateDock()});
 aud.addEventListener('play',()=>{setPlayIcon();updateMediaSession()});
 aud.addEventListener('pause',()=>{setPlayIcon();saveListen()});
 aud.addEventListener('ended',()=>{setPlayIcon();if(player.mode==='book')advance(1);else saveListen()});
 setPlayIcon();initResumePrompt();if(new URLSearchParams(location.search).get('listen'))setTimeout(()=>startBook(),350);
 setTimeout(()=>{restorePosition();savePosition()},120);
 window.addEventListener('scroll',()=>{if(!window.__posTick){window.__posTick=setTimeout(()=>{window.__posTick=0;savePosition()},1200)}},{passive:true});
 window.addEventListener('pagehide',()=>{savePosition();endSession()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){savePosition();endSession()}});
 ['scroll','pointerdown','keydown','touchstart'].forEach(ev=>window.addEventListener(ev,noteActivity,{passive:true}));
 document.addEventListener('keydown',e=>{if((e.key==='f'||e.key==='F')&&!e.metaKey&&!e.ctrlKey&&!/input|textarea/i.test(document.activeElement.tagName)){document.body.classList.toggle('focus-mode');toast(document.body.classList.contains('focus-mode')?'وضع التركيز — اضغط F للخروج':'وضع التركيز متوقف')}});
 if(document.body.classList.contains('focus-mode')){document.addEventListener('mousemove',()=>{document.body.classList.add('focus-peek');clearTimeout(window.__peekT);window.__peekT=setTimeout(()=>document.body.classList.remove('focus-peek'),2200)})}
 if(innerWidth<=1023){
  document.body.classList.add('reader-immersive');
  let hideT=null;
  const showChrome=()=>{document.body.classList.add('chrome-visible');clearTimeout(hideT);hideT=setTimeout(()=>document.body.classList.remove('chrome-visible'),4200)};
  document.addEventListener('click',e=>{const blk=e.target.closest('.reader-block');if(blk&&!e.target.closest('button')){document.body.classList.contains('chrome-visible')?document.body.classList.remove('chrome-visible'):showChrome()}},true);
 }
 noteActivity();
 let start=Date.now();let lastSaved=Date.now();setInterval(()=>{if(document.visibilityState==='visible'){state.sessions[today()]=(state.sessions[today()]||0)+Math.max(0,Math.round((Date.now()-lastSaved)/1000));lastSaved=Date.now();const cur=book.chapters.find(ch=>document.getElementById(ch.id)?.getBoundingClientRect().bottom>150);let prog=Math.round((window.scrollY/(document.documentElement.scrollHeight-innerHeight))*100)||0;state.progress[slug]={chapter:cur?.id||book.chapters[0].id,progress:Math.max(0,Math.min(100,prog)),updated:Date.now()};save()}},30000);
 window.addEventListener('scroll',()=>{let v=Math.max(0,Math.min(1,scrollY/(document.documentElement.scrollHeight-innerHeight)));$('.reading-progress span').style.transform=`scaleX(${v})`},{passive:true});
 const hash=decodeURIComponent(location.hash.slice(1));if(hash)setTimeout(()=>document.getElementById(hash)?.scrollIntoView(),200);const find=new URLSearchParams(location.search).get('find');if(find)setTimeout(()=>{document.querySelectorAll('.reader-block').forEach(el=>{const q=find;if(el.textContent.includes(q)){const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let n;while((n=walker.nextNode())){let i=n.nodeValue.indexOf(q);if(i>=0){const r=document.createRange();r.setStart(n,i);r.setEnd(n,i+q.length);const m=document.createElement('mark');m.className='search-hit';r.surroundContents(m);break}}}});document.querySelector('.search-hit')?.scrollIntoView({behavior:'smooth',block:'center'})},250);setupSearch();}
function applySettings(){document.body.dataset.theme=state.settings.theme||'day';const basePx=innerWidth<=1023?18:19;const px=Number(state.settings.sizePx)||basePx;document.documentElement.style.setProperty('--reader-size',`${px}px`);document.documentElement.style.setProperty('--reader-leading',state.settings.leading||1.95);const c=$('.reader-content');if(c){c.style.columns=state.settings.columns===2?'2':'1';c.style.maxWidth=state.settings.width==='wide'?'96ch':'68ch';}}
function renderPersonal(){const app=$('#app');const groups=state.collections||[];app.innerHTML=`<div class="page-intro"><span class="eyebrow">مساحتك الخاصة</span><h1>مكتبتي</h1><p>حالتك ومجموعاتك محفوظة في هذا المتصفح فقط.</p></div><div class="tabbar-row"><div class="segmented" role="group" aria-label="أقسام مكتبتي"><button data-libtab="all" aria-pressed="true">الكل</button><button data-libtab="reading" aria-pressed="false">أقرأه</button><button data-libtab="want" aria-pressed="false">عايز أقرأه</button><button data-libtab="done" aria-pressed="false">خلّصته</button><button data-libtab="fav" aria-pressed="false">المفضلة</button></div></div><div class="bento-grid personal-grid"><section class="bento-card bento-wide" data-panel="reading"><span class="eyebrow">أقرأه حاليًا</span><div class="mini-book-grid">${catalog.filter(b=>state.status[b.slug]==='reading').map(bookCard).join('')||'<p class="empty-state">لم تضف كتابًا إلى قائمة القراءة بعد.</p>'}</div></section><section class="bento-card" data-panel="want"><span class="eyebrow">أريد قراءته</span>${catalog.filter(b=>state.status[b.slug]==='want').map(b=>`<a class="mini-book" href="${bookUrl(b.slug)}">${cover(b)}<strong>${esc(b.title)}</strong></a>`).join('')||'<p class="empty-state">لا توجد كتب هنا بعد.</p>'}</section><section class="bento-card" data-panel="done"><span class="eyebrow">أنهيته</span>${catalog.filter(b=>state.status[b.slug]==='done'||state.completed.includes(b.slug)).map(b=>`<a class="mini-row" href="${bookUrl(b.slug)}">${esc(b.title)} <span>✓</span></a>`).join('')||'<p class="empty-state">ستظهر الكتب التي تنهيها هنا.</p>'}</section><section class="bento-card bento-wide"><div class="section-inline"><div><span class="eyebrow">مجموعاتك</span><h2>رتّب كتبك كما تحب</h2></div><button class="button-primary" data-create-collection>مجموعة جديدة</button></div><div class="collection-grid">${groups.map((g,i)=>`<div class="collection-card"><h3>${esc(g.name)}</h3><small>${arabic(g.books.length)} كتاب</small><div>${g.books.map(s=>esc(catalog.find(b=>b.slug===s)?.title||s)).join('، ')||'أضف كتبًا من صفحة الكتاب'}</div><button class="button-quiet" data-add-to-collection="${i}">إضافة كتاب</button></div>`).join('')||'<p class="empty-state">أنشئ مجموعة للكتب التي تريد جمعها معًا.</p>'}</div></section><section class="bento-card bento-wide"><span class="eyebrow">آخر المواضع</span><h2>ارجع لما كنت بتقرأه</h2><div class="recent-list">${(state.recent||[]).map(r=>`<a class="recent-row" href="${readUrl(r.slug)}${r.block?'#'+encodeURIComponent(r.block):''}"><span class="ico-circle blue">${ico('book')}</span><span class="recent-copy"><strong>${esc(catalog.find(b=>b.slug===r.slug)?.title||r.slug)}</strong><small>${esc((catalog.find(b=>b.slug===r.slug)?.chapters||[]).find(c=>c.id===r.ch)?.title||r.ch)} · ${Math.round((r.pct||0)*100)}%</small></span><span class="recent-pct">${Math.round((r.pct||0)*100)}%</span></a>`).join('')||'<p class="empty-state">لسه مفتحتش كتاب. أول ما تقرأ هيظهر هنا آخر موضع.</p>'}</div></section><section class="bento-card" data-panel="fav"><span class="eyebrow">المفضلة</span>${catalog.filter(b=>state.favorites.includes(b.slug)).map(b=>`<a class="mini-row" href="${bookUrl(b.slug)}">${esc(b.title)} <span>♡</span></a>`).join('')||'<p class="empty-state">لم تحفظ كتبًا في المفضلة بعد.</p>'}</section><section class="bento-card"><span class="eyebrow">علاماتك المرجعية</span>${state.bookmarks.map(x=>`<a class="mini-row" href="${readUrl(x.book)}#${encodeURIComponent(x.chapter)}">${esc(catalog.find(b=>b.slug===x.book)?.title||'كتاب')} · ${esc(x.title||x.chapter)}</a>`).join('')||'<p class="empty-state">احفظ فصلًا أثناء القراءة ليظهر هنا.</p>'}</section></div>`}
function ringSVG(pct,size=132){const r=(size-18)/2,c=2*Math.PI*r,off=c*(1-Math.min(1,Math.max(0,pct)));return `<svg class="ring" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="نسبة التقدم ${Math.round(pct*100)}%"><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="var(--border-strong)" stroke-width="10"/><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="#A9834B" stroke-width="10" stroke-linecap="round" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}" transform="rotate(-90 ${size/2} ${size/2})"/><text x="50%" y="50%" text-anchor="middle" dominant-baseline="central" class="ring-num">${Math.round(pct*100)}%</text></svg>`}
function heatmapSVG(){const weeks=13,cell=13,gap=4;const todayD=new Date();const start=new Date(todayD);start.setDate(start.getDate()-((weeks*7)-1));let cells='';let max=1;Object.values(state.sessions||{}).forEach(v=>max=Math.max(max,v/60));for(let w=0;w<weeks;w++){for(let d=0;d<7;d++){const dt=new Date(start);dt.setDate(start.getDate()+w*7+d);const key=localDay(dt);const v=(state.sessions[key]||0)/60;const t=Math.min(1,v/Math.max(1,max));const col=t===0?'var(--border)':`color-mix(in srgb, #A9834B ${Math.round(18+t*82)}%, #e2e8f0)`;cells+=`<rect x="${w*(cell+gap)}" y="${d*(cell+gap)}" width="${cell}" height="${cell}" rx="3" fill="${col}"><title>${key} · ${Math.round(v)} دقيقة</title></rect>`}}return `<svg class="heatmap" viewBox="0 0 ${weeks*(cell+gap)-gap} ${7*(cell+gap)-gap}" width="100%" role="img" aria-label="خريطة حرارية لأيام القراءة">${cells}</svg>`}
function donutSVG(items){const total=items.reduce((a,x)=>a+x.v,0)||1;const R=54,C=2*Math.PI*R;let off=0;const segs=items.map(x=>{const len=C*(x.v/total);const s=`<circle cx="70" cy="70" r="${R}" fill="none" stroke="${x.c}" stroke-width="20" stroke-dasharray="${len.toFixed(1)} ${(C-len).toFixed(1)}" stroke-dashoffset="${(-off).toFixed(1)}" transform="rotate(-90 70 70)"><title>${x.k}: ${x.v}</title></circle>`;off+=len;return s}).join('');return `<svg class="donut" viewBox="0 0 140 140" width="140" height="140" role="img" aria-label="توزيع التصنيفات">${segs}<text x="70" y="68" text-anchor="middle" class="donut-num">${total}</text><text x="70" y="86" text-anchor="middle" class="donut-cap">كتاب</text></svg>`}
function barsSVG(){const out=[];for(let i=5;i>=0;i--){const d=new Date();d.setMonth(d.getMonth()-i);const key=d.toISOString().slice(0,7);const mins=Object.entries(state.sessions||{}).filter(([k])=>k.startsWith(key)).reduce((a,[,v])=>a+v,0)/60;out.push({k:new Intl.DateTimeFormat('ar',{month:'short'}).format(d),v:Math.round(mins)})}const max=Math.max(10,...out.map(o=>o.v));const W=260,H=110,bw=26;let bars='';out.forEach((o,i)=>{const h=Math.max(2,(H-30)*o.v/max);const x=12+i*((W-24)/out.length);bars+=`<rect x="${x}" y="${H-20-h}" width="${bw}" height="${h}" rx="6" fill="${i===out.length-1?'#A9834B':'rgba(169,131,75,.35)'}"><title>${o.k}: ${o.v} دقيقة</title></rect><text x="${x+bw/2}" y="${H-6}" text-anchor="middle" class="bar-cap">${o.k}</text>`});return `<svg class="bars" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="دقائق القراءة شهريًا">${bars}</svg>`}
const P={blue:'#A9834B',purple:'#8A5A5A',cyan:'#5C7A6B',green:'#7A6A3F',amber:'#C08A3E',pink:'#B06B4A',gold:'#d97706'};
function drawChart(days){let c=$('#reading-chart');if(!c)return;let dpr=devicePixelRatio||1,w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;c.width=w*dpr;c.height=h*dpr;let x=c.getContext('2d');x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,w,h);let max=Math.max(10,...days.map(d=>d.value));let pad=20;x.strokeStyle='rgba(148,163,184,.35)';x.lineWidth=1;for(let i=0;i<4;i++){let y=pad+(h-pad*2)*i/3;x.beginPath();x.moveTo(pad,y);x.lineTo(w-pad,y);x.stroke()}
 const gap=(w-pad*2)/days.length;const pts=days.map((d,i)=>({x:pad+i*gap+gap/2,y:h-pad-(h-pad*2)*d.value/max}));
 const grd=x.createLinearGradient(0,pad,0,h-pad);grd.addColorStop(0,'rgba(169,131,75,.28)');grd.addColorStop(1,'rgba(169,131,75,0)');
 x.beginPath();x.moveTo(pts[0].x,h-pad);pts.forEach(p=>x.lineTo(p.x,p.y));x.lineTo(pts[pts.length-1].x,h-pad);x.closePath();x.fillStyle=grd;x.fill();
 x.beginPath();pts.forEach((p,i)=>i?x.lineTo(p.x,p.y):x.moveTo(p.x,p.y));x.strokeStyle='#A9834B';x.lineWidth=2;x.lineJoin='round';x.stroke();
 pts.forEach((p,i)=>{if(days[i].value>0){x.beginPath();x.arc(p.x,p.y,2.5,0,7);x.fillStyle='#A9834B';x.fill()}});
}
function renderStats(){const rng=window.__statsRange||30;const days=Array.from({length:rng},(_,i)=>{let d=new Date();d.setDate(d.getDate()-(rng-1-i));let k=localDay(d);return {key:k,label:new Intl.DateTimeFormat('ar',{day:'numeric'}).format(d),value:Math.floor((state.sessions[k]||0)/60)}});let month=today().slice(0,7);let mins=Math.floor(Object.entries(state.sessions).filter(([k])=>k.startsWith(month)).reduce((a,[,v])=>a+v,0)/60);let streak=streakDays();let done=Object.values(state.status).filter(v=>v==='done').length;const goal=Math.max(1,state.goal||30);const pct=Math.min(1,mins/goal);const cats={};catalog.forEach(b=>{const c=b.category||'عام';cats[c]=(cats[c]||0)+1});const catItems=Object.entries(cats).map(([k,v])=>({k,v,c:(CATS[k]||{}).c||P.blue}));
$('#app').innerHTML=`<div class="page-intro"><span class="eyebrow">قراءة حقيقية من جهازك</span><h1>إحصائياتي</h1><p>الأرقام تبدأ بالتسجيل أثناء القراءة على هذا المتصفح، ولا تُرسل إلى خادم.</p></div>
<div class="tabbar-row"><div class="segmented" role="group" aria-label="مدى الرسم"><button data-range="7" aria-pressed="${rng===7}">أسبوع</button><button data-range="30" aria-pressed="${rng===30}">شهر</button><button data-range="90" aria-pressed="${rng===90}">سنة</button></div></div>
<div class="goals-block"><div class="section-inline"><div><span class="eyebrow">أهدافي</span><h2>أهداف القراءة</h2></div></div><div class="bento-grid goals-grid">
 <div class="bento-card goal-card"><span class="ico-circle blue">${ico('clock')}</span><span class="eyebrow">يومي</span><div class="goal-flex">${ringSVG(goalPct(todayMinutes(),state.goals.day))}<div><strong class="big-number">${arabic(todayMinutes())} <small>/ ${arabic(state.goals.day)} دقيقة</small></strong><p class="goal-remain">${todayMinutes()>=state.goals.day?'تم':'فاضل '+arabic(state.goals.day-todayMinutes())+' دقيقة'}</p><label class="goal-edit">تعديل<input type="number" min="1" max="600" value="${state.goals.day}" data-goal="day" aria-label="الهدف اليومي بالدقائق"></label></div></div></div>
 <div class="bento-card goal-card"><span class="ico-circle green">${ico('check')}</span><span class="eyebrow">أسبوعي</span><div class="goal-flex">${ringSVG(goalPct(weekDaysRead(),state.goals.week))}<div><strong class="big-number">${arabic(weekDaysRead())} <small>/ ${arabic(state.goals.week)} أيام</small></strong><p class="goal-remain">${weekDaysRead()>=state.goals.week?'تم':'فاضل '+arabic(state.goals.week-weekDaysRead())+' يوم'}</p><label class="goal-edit">تعديل<input type="number" min="1" max="7" value="${state.goals.week}" data-goal="week" aria-label="الهدف الأسبوعي بالأيام"></label></div></div></div>
 <div class="bento-card goal-card"><span class="ico-circle purple">${ico('book')}</span><span class="eyebrow">شهري</span><div class="goal-flex">${ringSVG(goalPct(done,state.goals.month))}<div><strong class="big-number">${arabic(done)} <small>/ ${arabic(state.goals.month)} كتاب</small></strong><p class="goal-remain">${done>=state.goals.month?'تم':'فاضل '+arabic(Math.max(0,state.goals.month-done))+' كتاب'}</p><label class="goal-edit">تعديل<input type="number" min="1" max="50" value="${state.goals.month}" data-goal="month" aria-label="الهدف الشهري بالكتب"></label></div></div></div>
 <div class="bento-card"><span class="ico-circle amber">${ico('flame')}</span><span class="eyebrow">أفضل سلسلة</span><strong class="big-number">${arabic(Math.max(state.bestStreak||0,streak))} <small>يوم</small></strong><small>أطول سلسلة أيام متتابعة بتحقيق الهدف اليومي</small></div>
</div></div>
<div class="bento-grid stats-grid">
 <div class="bento-card stat-feature"><span class="ico-circle blue">${ico('clock')}</span><span class="eyebrow">وقت القراءة المسجّل</span><strong class="big-number"><span data-count="${mins}">${arabic(mins)}</span> <small>دقيقة</small></strong><p>تُحسب دقائق هذا الشهر من القراءة المسجلة على هذا الجهاز.</p></div>
 <div class="bento-card"><span class="ico-circle green">${ico('check')}</span><span class="eyebrow">كتب أنهيتها</span><strong class="big-number"><span data-count="${done}">${arabic(done)}</span></strong><small>من الكتب المسجلة في مكتبتك</small></div>
 <div class="bento-card"><span class="ico-circle amber">${ico('flame')}</span><span class="eyebrow">سلسلة القراءة</span><strong class="big-number"><span data-count="${streak}">${arabic(streak)}</span> <small>يوم</small></strong><small>أيام متتابعة بوقت قراءة مسجل</small></div>
 <div class="bento-card goal-card"><span class="ico-circle purple">${ico('gauge')}</span><span class="eyebrow">هدف الشهر</span><div class="goal-flex">${ringSVG(pct)}<div><strong class="big-number">${arabic(mins)} <small>/ ${arabic(goal)} دقيقة</small></strong><button class="button-quiet" data-set-goal>تعديل الهدف</button></div></div></div>
 <div class="bento-card chart-card bento-wide"><div class="section-inline"><div><span class="eyebrow">${rng===7?'آخر ٧ أيام':rng===30?'آخر ٣٠ يومًا':'آخر ٩٠ يومًا'}</span><h2>دقائق القراءة اليومية</h2></div></div><canvas id="reading-chart" height="220" aria-label="رسم دقائق القراءة اليومية"></canvas></div>
 <div class="bento-card bento-wide"><span class="eyebrow">آخر ٣ أشهر</span><h2>خريطة أيام القراءة</h2>${heatmapSVG()}<div class="heat-legend"><span>أقل</span><i></i><i></i><i></i><i></i><span>أكثر</span></div></div>
 <div class="bento-card"><span class="eyebrow">شهريًا</span><h2>دقائق القراءة</h2>${barsSVG()}</div>
 <div class="bento-card"><span class="eyebrow">التصنيفات</span><h2>توزيع المكتبة</h2><div class="donut-wrap">${donutSVG(catItems)}<ul class="legend">${catItems.map(x=>`<li><i style="background:${x.c}"></i>${esc(x.k)} <b>${arabic(x.v)}</b></li>`).join('')}</ul></div></div>
</div>`;drawChart(days);}
function renderBookmarks(){const items=(state.bookmarks||[]).slice().sort((a,b)=>(b.at||0)-(a.at||0));$('#app').innerHTML=`<div class="page-intro"><span class="eyebrow">محفوظاتك</span><h1>علاماتي</h1><p>علامة على أي فقرة، ترجعك لنفس الموضع في الكتاب.</p></div><div class="bento-grid"><section class="bento-card bento-wide"><div class="section-inline"><div><span class="eyebrow">${arabic(items.length)} علامة</span><h2>آخر العلامات</h2></div></div><div class="recent-list">${items.map(b=>`<a class="recent-row" href="${readUrl(b.book)}#${encodeURIComponent(b.block||'')}"><span class="ico-circle blue">${ico('bookmark')}</span><span class="recent-copy"><strong>${esc(catalog.find(x=>x.slug===b.book)?.title||b.book)}</strong><small>${esc(b.quote||b.title||'')}</small></span><button class="button-quiet" data-del-bm="${esc(b.id)}" aria-label="حذف العلامة">${ico('trash_2')}</button></a>`).join('')||'<p class="empty-state">لسه مفيش علامات. من القارئ اضغط أيقونة العلامة جنب أي فقرة.</p>'}</div></section></div>`}
function renderHighlights(){const items=state.highlights||[];$('#app').innerHTML=`<div class="page-intro"><span class="eyebrow">محفوظاتك</span><h1>تظليلاتي وملاحظاتي</h1><p>كل عنصر يعيدك إلى موضعه في الكتاب.</p></div><div class="bento-grid highlight-grid">${items.map(h=>`<article class="bento-card saved-item"><div class="saved-color ${esc(h.color||'gold')}"></div><blockquote>${esc(h.quote)}</blockquote>${h.note?`<p>${esc(h.note)}</p>`:''}<small>${esc(catalog.find(b=>b.slug===h.book)?.title||h.book)} · ${esc(h.chapterTitle||'')}</small><div class="card-actions"><a class="button-primary" href="${readUrl(h.book)}#${encodeURIComponent(h.block)}">اذهب إلى الموضع</a><button class="button-quiet" data-delete-highlight="${esc(h.id)}">حذف</button></div></article>`).join('')||'<div class="empty-state">لا توجد تظليلات أو ملاحظات محفوظة بعد. حدّد نصًا أثناء القراءة لإضافتها.</div>'}</div>`;}
function setupSearch(){
 const input=$('#global-search'),out=$('#search-results');
 if(!input||!out)return;
 input.addEventListener('input',async()=>{
  const q=input.value.trim(); if(q.length<2){out.hidden=true;return}
  const results=[];
  for(const b of catalog){
   let data;
   try{data=b.slug===slug&&book?book:await(await fetch(`${base}books/${b.slug}/book.json`)).json()}catch{continue}
   for(const ch of data.chapters){
    for(const block of ch.blocks){
     const ix=block.text.indexOf(q);
     if(ix>=0)results.push({b,ch,snip:block.text.slice(Math.max(0,ix-45),Math.min(block.text.length,ix+q.length+75))});
     if(results.length>=30)break;
    }
    if(results.length>=30)break;
   }
   if(results.length>=30)break;
  }
  out.innerHTML=results.length?results.map(r=>`<a class="search-result" href="${readUrl(r.b.slug)}?find=${encodeURIComponent(q)}#${encodeURIComponent(r.block)}"><strong>${esc(r.b.title)} · ${esc(r.ch.title)}</strong><small>${esc(r.snip)}</small></a>`).join(''):'<div class="search-hint">لم يُعثر على نتيجة مطابقة.</div>';
  out.hidden=false;
 });
 document.addEventListener('click',e=>{if(!e.target.closest('.global-search-wrap'))out.hidden=true});
}
function modal(title,body,actions){const root=$('#modal-root');root.innerHTML=`<div class="modal-backdrop"><section class="modal-card" role="dialog" aria-modal="true"><h2>${title}</h2>${body}<div class="modal-actions">${actions}</div></section></div>`;root.querySelector('.modal-backdrop').addEventListener('click',e=>{if(e.target.classList.contains('modal-backdrop'))root.innerHTML=''});}
function selectQuote(){let s=window.getSelection()?.toString().trim(),el=window.getSelection()?.anchorNode?.parentElement?.closest('.reader-block');if(!s||!el)return null;return {quote:s.slice(0,1200),block:el.dataset.block,chapter:el.dataset.chapter}}
let selection=null;
document.addEventListener('mouseup',e=>{if(page!=='reader')return;selection=selectQuote();let p=$('#selection-tools');if(selection&&p){p.hidden=false;p.style.top='auto';p.style.bottom='20px'}});
document.addEventListener('click',async e=>{let t=e.target.closest('button');if(!t)return;
 if(t.dataset.favorite){let s=t.dataset.favorite;state.favorites=state.favorites.includes(s)?state.favorites.filter(x=>x!==s):[...state.favorites,s];save();t.setAttribute('aria-pressed',state.favorites.includes(s));toast(state.favorites.includes(s)?'أُضيف إلى المفضلة':'أُزيل من المفضلة');if(page==='personal')renderPersonal()}
 if(t.dataset.status){state.status[t.dataset.status]=t.dataset.value;save();toast('حُفظت حالة الكتاب');}
 if(t.dataset.bookmark){let c=t.dataset.bookmark,ix=state.bookmarks.findIndex(x=>x.book===slug&&x.chapter===c);if(ix>=0)state.bookmarks.splice(ix,1);else state.bookmarks.push({book:slug,chapter:c,title:book.chapters.find(x=>x.id===c)?.title});save();t.setAttribute('aria-pressed',ix<0);toast(ix<0?'حُفظت العلامة المرجعية':'أُزيلت العلامة المرجعية')}
 if(t.dataset.done){state.chapterDone=state.chapterDone||{};state.chapterDone[slug]=state.chapterDone[slug]||[];if(!state.chapterDone[slug].includes(t.dataset.done))state.chapterDone[slug].push(t.dataset.done);save();t.textContent='أُنجز الفصل';toast('سُجّل إنجاز الفصل');}
 if(t.dataset.completeBook){state.status[slug]='done';if(!state.completed.includes(slug))state.completed.push(slug);save();toast('سُجّل الكتاب ضمن ما أنهيته');}
 if(t.dataset.theme){state.settings.theme=t.dataset.theme;save();applySettings()}
 if(t.dataset.font){const basePx=innerWidth<=1023?18:19;const cur=Number(state.settings.sizePx)||basePx;state.settings.sizePx=Math.max(14,Math.min(30,cur+(t.dataset.font==='+'?1:-1)));save();applySettings()}
 if(t.dataset.columns){state.settings.columns=Number(t.dataset.columns);save();applySettings()}
 if(t.dataset.width){state.settings.width=t.dataset.width;save();applySettings()}
 if(t.hasAttribute('data-reader-toc'))$('#reader-toc')?.classList.toggle('open');
 if(t.dataset.play){playBlock(t.dataset.play);return}
 if(t.hasAttribute('data-audio-toggle')){let a=$('#audio-engine');a.paused?a.play():a.pause()};if(t.hasAttribute('data-audio-speed')){const a=$('#audio-engine'),rates=[1,1.25,1.5,2,0.75],cur=rates.findIndex(r=>Math.abs(r-a.playbackRate)<.01);const next=rates[(cur+1)%rates.length];a.playbackRate=next;t.textContent=next+'×';toast('سرعة التشغيل '+next+'×')}if(t.hasAttribute('data-audio-close')){$('#audio-engine').pause();$('#audio-dock').hidden=true;document.body.classList.remove('dock-open')};if(t.hasAttribute('data-audio-prev')){player.mode='book';advance(-1)}
 if(t.hasAttribute('data-audio-next')){player.mode='book';advance(1)}
 if(t.hasAttribute('data-audio-chapter')){player.mode='book';skipChapter(Number(t.getAttribute('data-audio-chapter')))}
 if(t.hasAttribute('data-audio-sleep'))cycleSleep(t)
 if(t.hasAttribute('data-listen-all')){startBook();e.preventDefault()}
 if(t.hasAttribute('data-highlight')||t.hasAttribute('data-note-selection')){let sel=selection||selectQuote();if(!sel)return toast('حدّد جملة من النص أولًا');let chapter=book.chapters.find(c=>c.id===sel.chapter);let item={id:crypto.randomUUID(),book:slug,block:sel.block,chapter:sel.chapter,chapterTitle:chapter?.title,quote:sel.quote,color:t.dataset.highlight||'gold',note:''};let saveItem=note=>{item.note=note;state.highlights.unshift(item);save();$('#selection-tools').hidden=true;renderReader();toast('حُفظ التحديد')};if(t.hasAttribute('data-note-selection'))modal('أضف ملاحظة',`<p>${esc(sel.quote)}</p><textarea id="note-input" placeholder="اكتب ملاحظتك"></textarea>`,`<button class="button-primary" data-save-note>حفظ</button><button class="button-quiet" data-cancel-modal>إلغاء</button>`);else saveItem('')}
 if(t.hasAttribute('data-share-selection')){let s=selection||selectQuote();if(!s)return toast('حدّد جملة أولًا');shareQuote(s.quote)}
 if(t.hasAttribute('data-save-note')){let txt=$('#note-input').value;let sel=selection||selectQuote();let chapter=book.chapters.find(c=>c.id===sel.chapter);state.highlights.unshift({id:crypto.randomUUID(),book:slug,block:sel.block,chapter:sel.chapter,chapterTitle:chapter?.title,quote:sel.quote,note:txt,color:'gold'});save();$('#modal-root').innerHTML='';$('#selection-tools').hidden=true;renderReader();toast('حُفظت الملاحظة')}
 if(t.hasAttribute('data-cancel-modal'))$('#modal-root').innerHTML='';
 if(t.hasAttribute('data-create-collection'))modal('مجموعة جديدة','<label>اسم المجموعة<input id="collection-name" class="form-input" maxlength="60" placeholder="مثال: قراءات هذا الشهر"></label>','<button class="button-primary" data-save-collection>إنشاء</button><button class="button-quiet" data-cancel-modal>إلغاء</button>');
 if(t.hasAttribute('data-save-collection')){let n=$('#collection-name').value.trim();if(n){state.collections.push({name:n,books:[]});save();renderPersonal();toast('أُنشئت المجموعة')}else toast('اكتب اسم المجموعة')}
 if(t.dataset.addToCollection!==undefined){let i=Number(t.dataset.addToCollection);modal('أضف كتابًا',`<select id="collection-book" class="form-input">${catalog.map(b=>`<option value="${esc(b.slug)}">${esc(b.title)}</option>`).join('')}</select>`,`<button class="button-primary" data-confirm-add="${i}">إضافة</button><button class="button-quiet" data-cancel-modal>إلغاء</button>`)}
 if(t.dataset.confirmAdd!==undefined){let g=state.collections[Number(t.dataset.confirmAdd)],s=$('#collection-book').value;if(g&&!g.books.includes(s))g.books.push(s);save();renderPersonal();toast('أُضيف الكتاب إلى المجموعة')}
 if(t.closest('.reader-toolbar')&&innerWidth<=1023){const l=t.getAttribute('aria-label');if(l)toast(l)}
 if(t.hasAttribute('data-blockmark')){const id=t.getAttribute('data-blockmark'),chid=t.getAttribute('data-chapterid');const i=state.bookmarks.findIndex(x=>x.book===slug&&x.block===id);if(i>=0){state.bookmarks.splice(i,1);t.setAttribute('aria-pressed','false');toast('أُزيلت العلامة')}else{state.bookmarks.push({id:'bm'+Date.now(),book:slug,chapter:chid,block:id,title:chid,quote:(document.getElementById(id)?.textContent||'').slice(0,60),at:Date.now()});t.setAttribute('aria-pressed','true');toast('حُفظت العلامة')}save();return}
 if(t.hasAttribute('data-last-pos')){const pos=state.positions[slug];if(!pos||!pos.block){toast('لا يوجد موضع محفوظ بعد');return}const el=document.getElementById(pos.block);if(el){el.scrollIntoView({behavior:'smooth',block:'center'});toast('آخر موضع')}return}
 if(t.hasAttribute('data-del-bm')){const id=t.getAttribute('data-del-bm');state.bookmarks=state.bookmarks.filter(b=>b.id!==id);save();toast('أُزيلت العلامة');renderBookmarks();return}
 if(t.hasAttribute('data-back')){const parent={reader:bookUrl(slug),book:base,personal:base,stats:base,highlights:base,bookmarks:base}[page]||base;if(history.length>1&&document.referrer.includes(location.host))history.back();else location.href=parent;return}
 if(t.hasAttribute('data-focus')){document.body.classList.toggle('focus-mode');t.setAttribute('aria-pressed',String(document.body.classList.contains('focus-mode')));return}
 if(t.hasAttribute('data-retry')){location.reload();return}
 if(t.hasAttribute('data-libtab')){const k=t.getAttribute('data-libtab');document.querySelectorAll('[data-libtab]').forEach(b=>b.setAttribute('aria-pressed',String(b===t)));document.querySelectorAll('[data-panel]').forEach(p=>{p.hidden=k!=='all'&&p.getAttribute('data-panel')!==k});return}
 if(t.hasAttribute('data-range')){window.__statsRange=Number(t.getAttribute('data-range'));renderStats();return}
  if(t.hasAttribute('data-set-goal'))modal('هدف القراءة الشهري','<label>عدد الدقائق<input id="goal-value" class="form-input" type="number" min="1" max="100000" value="'+state.goal+'"></label>','<button class="button-primary" data-save-goal>حفظ الهدف</button><button class="button-quiet" data-cancel-modal>إلغاء</button>');
 if(t.hasAttribute('data-save-goal')){state.goal=Math.max(1,Number($('#goal-value').value)||30);save();renderStats()}
 if(t.dataset.deleteHighlight){state.highlights=state.highlights.filter(x=>x.id!==t.dataset.deleteHighlight);save();renderHighlights();toast('حُذف التحديد')}
});

function shareQuote(text){let c=document.createElement('canvas');c.width=1080;c.height=1350;let x=c.getContext('2d');x.fillStyle='#FBF8F1';x.fillRect(0,0,c.width,c.height);x.fillStyle='#A9834B';x.fillRect(70,70,940,1210);x.fillStyle='#F2ECE0';x.fillRect(90,90,900,1170);x.fillStyle='#17130F';x.textAlign='center';x.font='bold 48px serif';let words=text.split(/\s+/),lines=[],line='';for(let w of words){let trial=line?line+' '+w:w;if(x.measureText(trial).width>780&&line){lines.push(line);line=w}else line=trial}if(line)lines.push(line);let lh=76,yy=675-(lines.length*lh)/2;x.font='48px serif';lines.forEach(l=>{x.fillText(l,540,yy,790);yy+=lh});x.font='bold 32px sans-serif';x.fillText(book?.title||'مكتبة بنيان',540,1090);x.fillStyle='#A9834B';x.font='bold 34px "IBM Plex Sans Arabic",sans-serif';x.fillText('بنيان',540,1180);let a=document.createElement('a');a.download='bunyan-quote.png';a.href=c.toDataURL('image/png');a.click();}
/* --- word-level audio sync + click-to-play (added) --- */
let activeBlockId=null;const wordCache={};
const player={mode:'block',i:-1,sleepMinutes:0,sleepTimer:null,pendingSeek:0};
const fmtTime=v=>{if(!isFinite(v)||v<0)v=0;const m=Math.floor(v/60),sec=Math.floor(v%60);return m+':'+String(sec).padStart(2,'0')};
function bookQueue(){if(!book)return [];const q=[];book.chapters.forEach((ch,ci)=>{const pb=ch.blocks.filter(b=>audioMap[b.id]);pb.forEach((b,pi)=>q.push({id:b.id,ch:ci,pi,pn:pb.length,title:ch.title}))});return q}
function queueIndex(id){return bookQueue().findIndex(x=>x.id===id)}
function saveListen(){if(player.i<0)return;const q=bookQueue(),item=q[player.i],aud=$('#audio-engine');if(!item)return;state.listen={id:item.id,ch:item.ch,t:aud?aud.currentTime:0,at:Date.now()};save()}
function updateDock(){const q=bookQueue(),aud=$('#audio-engine'),item=q[player.i];if(!item||!aud)return;const frac=aud.duration?Math.min(1,aud.currentTime/aud.duration):0;const overall=Math.min(1,(player.i+frac)/Math.max(1,q.length));const p=$('.audio-progress');if(p&&document.activeElement!==p)p.value=Math.round(overall*1000);const c=$('#audio-cur'),d=$('#audio-dur');if(c)c.textContent=fmtTime(aud.currentTime);if(d)d.textContent=fmtTime(aud.duration||0);const lbl=$('#audio-label');if(lbl)lbl.textContent=`${item.title} · فقرة ${arabic(item.pi+1)} من ${arabic(item.pn)}`;const t=$('#audio-title');if(t)t.textContent=book.title}
function applyPendingSeek(){const aud=$('#audio-engine');if(player.pendingSeek&&aud.duration){aud.currentTime=Math.min(aud.duration-0.15,player.pendingSeek*aud.duration)}player.pendingSeek=0}
function startQueueItem(i,opts={}){const q=bookQueue(),item=q[i];if(!item)return;player.i=i;if(opts.book)player.mode='book';playBlock(item.id)}
function advance(dir){const q=bookQueue();if(!q.length)return;const i=player.i+dir;if(i<0){toast('بداية الكتاب');return}if(i>=q.length){toast('انتهى الكتاب');$('#audio-engine').pause();return}startQueueItem(i)}
function skipChapter(dir){const q=bookQueue(),cur=q[player.i];if(!cur)return;const target=cur.ch+dir;if(target<0||target>=book.chapters.length){toast(dir>0?'انتهى الكتاب':'بداية الكتاب');return}const idx=q.findIndex(x=>x.ch===target);if(idx>=0)startQueueItem(idx)}
function seekBook(v){const q=bookQueue();if(!q.length)return;const pos=v*q.length,idx=Math.min(q.length-1,Math.floor(pos));player.pendingSeek=pos-idx;startQueueItem(idx)}
function cycleSleep(btn){const steps=[15,30,45,60,0];const cur=steps.indexOf(player.sleepMinutes||0);const next=steps[(cur+1)%steps.length];player.sleepMinutes=next;clearTimeout(player.sleepTimer);if(next){player.sleepTimer=setTimeout(()=>{$('#audio-engine').pause();toast('توقّف مؤقت النوم')},next*60000);if(btn){btn.innerHTML=arabic(next)+'د';btn.classList.add('on')}toast('مؤقت النوم '+arabic(next)+' دقيقة')}else{if(btn){btn.innerHTML=ico('bed');btn.classList.remove('on')}toast('مؤقت النوم متوقف')}}
function updateMediaSession(){if(!('mediaSession' in navigator)||!book)return;const q=bookQueue(),item=q[player.i],aud=$('#audio-engine');try{navigator.mediaSession.metadata=new MediaMetadata({title:book.title,artist:'بنيان',album:item?item.title:'',artwork:[{src:base+'assets/cover-512.png',sizes:'512x512',type:'image/png'}]});navigator.mediaSession.playbackState=aud.paused?'paused':'playing';navigator.mediaSession.setActionHandler('play',()=>aud.play());navigator.mediaSession.setActionHandler('pause',()=>aud.pause());navigator.mediaSession.setActionHandler('nexttrack',()=>advance(1));navigator.mediaSession.setActionHandler('previoustrack',()=>advance(-1));navigator.mediaSession.setActionHandler('seekbackward',()=>{aud.currentTime=Math.max(0,aud.currentTime-15)});navigator.mediaSession.setActionHandler('seekforward',()=>{aud.currentTime=Math.min(aud.duration||0,aud.currentTime+15)})}catch{}}
function startBook(){const q=bookQueue();if(!q.length){toast('لا يوجد صوت لهذا الكتاب');return}player.mode='book';startQueueItem(0);$('#audio-dock').hidden=false;document.body.classList.add('dock-open')}
function initResumePrompt(){const L=state.listen;if(!L||!L.id||!audioMap[L.id])return;if(sessionStorage.getItem('bunyan-resume-asked'))return;sessionStorage.setItem('bunyan-resume-asked','1');const q=bookQueue(),item=q[queueIndex(L.id)];if(!item)return;const bar=document.createElement('div');bar.className='resume-bar';bar.innerHTML=`<span>تكمّل من حيث ما وقفت؟ <small>${esc(item.title)} · فقرة ${arabic(item.pi+1)}</small></span><span class="resume-actions"><button class="button-primary" data-resume>كمّل</button><button class="button-quiet" data-resume-dismiss>من البداية</button></span>`;$('#app')?.prepend(bar);bar.querySelector('[data-resume]').onclick=()=>{bar.remove();player.mode='book';const i=queueIndex(L.id);if(i>=0){player.pendingSeek=L.t&&0;startQueueItem(i);setTimeout(()=>{const a=$('#audio-engine');if(a.duration&&L.t)a.currentTime=Math.min(L.t,Math.max(0,a.duration-0.2))},700)}};bar.querySelector('[data-resume-dismiss]').onclick=()=>bar.remove()}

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
  if(el){el.classList.add('is-speaking');wrapWords(el)}
  activeBlockId=id;
  aud.play().catch(()=>toast('تعذّر تشغيل هذا الملف الصوتي'));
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
        if(run.length){
          const wrap=document.createElement('div');
          wrap.className=cls;
          b.parentNode.insertBefore(wrap,b);
          wrap.appendChild(b);
          run.forEach(x=>wrap.appendChild(x));
          if(tp==='hdr'){
            const raw=b.textContent.trim();
            const m=raw.match(/ص\s*([0-9\u0660-\u0669]+)\s*$/);
            const page=m?m[1]:'';
            const label=page?raw.replace(/ص\s*[0-9\u0660-\u0669]+\s*$/,'').replace(/[\s·]+$/,'').trim():raw;
            b.innerHTML='<span class="box-label">'+esc(label)+'</span>'+(page?'<span class="box-page">'+esc(page)+' ص</span>':'');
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
  if(!revealIO)revealIO=new IntersectionObserver(es=>{es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in-view');revealIO.unobserve(e.target)}})},{rootMargin:'0px 0px -40px 0px',threshold:.04});
  els.forEach(e=>revealIO.observe(e));
}
function countUp(el){
  const target=Number(el.dataset.count)||0;
  if(el.dataset.counted)return;el.dataset.counted='1';
  if(reduceMotion){el.textContent=target;return}
  const dur=700,t0=performance.now();
  const step=t=>{const p=Math.min(1,(t-t0)/dur);el.textContent=Math.round(target*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(step);else el.textContent=target};
  requestAnimationFrame(step);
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
  if(th){state.settings.theme=state.settings.theme==='night'?'day':'night';save();applySettings();setNav();return}
  const sb=e.target.closest('[data-sidebar-toggle]');
  if(sb){const el=$('#sidebar'),bd=$('#sidebar-backdrop');if(!el)return;el.classList.toggle('open');if(bd)bd.hidden=!el.classList.contains('open');return}
  const bd=e.target.closest('#sidebar-backdrop');
  if(bd){$('#sidebar')?.classList.remove('open');bd.hidden=true;return}
  const cont=e.target.closest('[data-continue-read]');
  if(cont){const last=catalog.find(b=>state.progress[b.slug])||catalog[0];if(last)location.href=readUrl(last.slug);return}
  const pill=e.target.closest('[data-cat]');
  if(pill){document.querySelectorAll('.pill').forEach(p=>p.classList.remove('active'));pill.classList.add('active');const c=pill.dataset.cat;document.querySelectorAll('.book-card').forEach(card=>{card.style.display=(!c||card.dataset.cat===c)?'':'none'});return}
});

init();
})();


/* --- لوحة أدوات القارئ (موبايل) --- */
function openRtSheet(){
  const tb=document.querySelector('.reader-toolbar');if(!tb)return;
  let sheet=document.querySelector('.rt-sheet');
  if(!sheet){sheet=document.createElement('div');sheet.className='rt-sheet';sheet.hidden=true;document.body.appendChild(sheet)}
  const clone=tb.cloneNode(true);
  clone.classList.remove('reader-toolbar');
  clone.classList.add('rt-sheet-inner');
  clone.querySelectorAll('[data-rt-more]').forEach(n=>n.remove());
  sheet.innerHTML='<p class="rt-sheet-title">أدوات القراءة</p>';
  sheet.appendChild(clone);
  sheet.hidden=false;
}
document.addEventListener('click',e=>{
  if(e.target.closest('[data-rt-more]')){openRtSheet();return}
  const sh=e.target.closest('.rt-sheet');
  if(sh&&e.target===sh){sh.hidden=true;return}
  const btn=e.target.closest('.rt-sheet-inner button');
  if(btn){setTimeout(()=>{const s=document.querySelector('.rt-sheet');if(s)s.hidden=true},140)}
});
