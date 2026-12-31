// DOM + formatting helpers shared by every module.
export const $ = s => document.querySelector(s);
export const $$ = s => [...document.querySelectorAll(s)];
export const base = document.querySelector('meta[name="app-base"]')?.content || './';
export const page = document.body.dataset.page;
export const slug = document.body.dataset.slug || 'bidaya';
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const arabic=n=>new Intl.NumberFormat('en-US').format(n||0);
export const localDay=d=>{const x=new Date(d);return new Date(x.getTime()-x.getTimezoneOffset()*60000).toISOString().slice(0,10)}; export const today=()=>localDay(new Date());
export const toast=t=>{let n=$('#toast');if(!n){n=document.createElement('div');n.id='toast';n.className='toast';document.body.append(n)}n.textContent=t;n.hidden=false;clearTimeout(toast.timer);toast.timer=setTimeout(()=>n.hidden=true,2200)};
export const bookUrl = s => `${base}books/${encodeURIComponent(s)}/`;
export const readUrl = s => `${base}books/${encodeURIComponent(s)}/read.html`;
