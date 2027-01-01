// Persistence: one versioned storage key, with migration from the old one.
export const SCHEMA_VERSION = 2;
export const K = 'bunyan-library-v2';
const LEGACY = ['bunyan-library-v1'];

export const blank = () => ({status:{},favorites:[],collections:[],progress:{},bookmarks:[],highlights:[],sessions:{},chapterDone:{},goal:30,settings:{theme:'day',size:1.1875,leading:1.95,columns:1,hlMode:false,hlColor:'gold'},completed:[],positions:{},recent:[],goals:{day:10,week:5,month:1},bestStreak:0,readChapters:{},schema:SCHEMA_VERSION});

export function ensure(s){
  const d = blank();
  Object.keys(d).forEach(k => { if (s[k] === undefined || s[k] === null) s[k] = d[k]; });
  if (!s.goals || typeof s.goals !== 'object') s.goals = {...d.goals};
  ['day','week','month'].forEach(k => { if (typeof s.goals[k] !== 'number') s.goals[k] = d.goals[k]; });
  s.positions = s.positions || {};
  s.recent = s.recent || [];
  s.readChapters = s.readChapters || {};
  return s;
}

function read(key){ try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; } }

function load(){
  let raw = read(K);
  if (!raw) {
    for (const key of LEGACY) {
      const old = read(key);
      if (old && typeof old === 'object') { raw = old; break; }
    }
  }
  const s = ensure({...blank(), ...(raw && typeof raw === 'object' ? raw : {})});
  s.schema = SCHEMA_VERSION;
  try { localStorage.setItem(K, JSON.stringify(s)); } catch {}
  return s;
}

export const state = load();

export function save(){
  try { localStorage.setItem(K, JSON.stringify(state)); } catch {}
  window.dispatchEvent(new Event('bunyan:change'));
}
