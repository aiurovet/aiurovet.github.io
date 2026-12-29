/* DropNet translations - UI strings in 16 languages */
const I18N_LANGS = [{"id": "auto", "name": "System default"}, {"id": "en", "name": "English"}, {"id": "es", "name": "Spanish"}, {"id": "fr", "name": "French"}, {"id": "de", "name": "German"}, {"id": "pt", "name": "Portuguese"}, {"id": "it", "name": "Italian"}, {"id": "nl", "name": "Dutch"}, {"id": "ru", "name": "Russian"}, {"id": "uk", "name": "Ukrainian"}, {"id": "pl", "name": "Polish"}, {"id": "zh-CN", "name": "Chinese"}, {"id": "ja", "name": "Japanese"}, {"id": "ko", "name": "Korean"}, {"id": "ar", "name": "Arabic"}, {"id": "hi", "name": "Hindi"}, {"id": "tr", "name": "Turkish"}];
const I18N_DICT = {}; // filled by ux/languages/<id>.js, only for the language in use

const I18N = {
  current: 'en',
  resolve(pref) {
    const ids = I18N_LANGS.map((l) => l.id);
    if (pref && pref !== 'auto' && ids.includes(pref)) return pref;
    const nav = (navigator.languages || [navigator.language || 'en']).map((x) => x.toLowerCase());
    for (const l of nav) {
      if (ids.includes(l)) return l;
      const base = l.split('-')[0];
      if (ids.includes(base)) return base;
      if (base === 'zh') return 'zh-CN';
      const match = ids.find((x) => x.toLowerCase().startsWith(base + '-'));
      if (match) return match;
    }
    return 'en';
  },
  t(text, vars) {
    if (typeof text !== 'string') return text;
    const dict = I18N_DICT[this.current] || {};
    let out = dict[text] || dict[text.replace(/\s+/g, ' ').trim()] || text;
    if (vars) for (const [k, v] of Object.entries(vars)) out = out.split('{' + k + '}').join(String(v));
    return out;
  },
  attrMap: new WeakMap(),
  version: ((document.currentScript && document.currentScript.src.split('?v=')[1]) || ''),
  file(id) { return `ux/languages/${id}.js?v=${this.version}`; },
  loading: {},
  // Resolves to true when the words of this language are here.
  load(id) {
    if (id === 'en' || I18N_DICT[id]) return Promise.resolve(true);
    if (!this.loading[id]) {
      this.loading[id] = new Promise((resolve) => {
        const el = document.createElement('script');
        el.src = this.file(id);
        el.onload = () => resolve(!!I18N_DICT[id]);
        el.onerror = () => { delete this.loading[id]; el.remove(); resolve(false); };
        document.head.appendChild(el);
      });
    }
    return this.loading[id];
  },
  apply(pref) {
    this.current = this.resolve(pref);
    if (this.current !== 'en' && !I18N_DICT[this.current] && !this.loading[this.current]) {
      this.load(this.current).then((good) => { if (good) { applySettings(); renderSettings(); } });
    }
    const html = document.documentElement;
    html.lang = this.current === 'zh-CN' ? 'zh-Hans' : this.current;
    if (this.current === 'ar') html.dir = 'rtl';
    else html.removeAttribute('dir');
    document.title = this.t('DropNet - drop files on the network');
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const parent = node.parentElement;
      if (!parent || parent.closest('script, style, .version-details, [data-i18n-skip]')) continue;
      if (node.__i18nSrc === undefined) node.__i18nSrc = node.nodeValue;
      const src = node.__i18nSrc;
      const start = src.search(/\S/);
      if (start < 0) { node.nodeValue = src; continue; }
      const end = src.search(/\S(?=\s*$)/);
      const body = src.slice(start, end + 1);
      const tr = this.t(body);
      node.nodeValue = src.slice(0, start) + (tr === body ? body : tr) + src.slice(end + 1);
    }
    const attrs = ['placeholder', 'aria-label', 'title'];
    document.querySelectorAll('*').forEach((el) => {
      if (el.closest('[data-i18n-skip]') || el.classList.contains('swatch')) return;
      let saved = this.attrMap.get(el);
      if (!saved) { saved = {}; this.attrMap.set(el, saved); }
      for (const a of attrs) {
        if (!el.hasAttribute(a)) continue;
        if (!(a in saved)) saved[a] = el.getAttribute(a);
        const tr = this.t(saved[a]);
        if (tr !== el.getAttribute(a)) el.setAttribute(a, tr);
      }
    });
  },
};
function t(text, vars) { return I18N.t(text, vars); }

// The language in use is loaded together with the page, so nothing is shown in English first.
(() => {
  let pref = 'auto';
  try { pref = JSON.parse(localStorage.getItem('dropnet-settings') || '{}').lang || 'auto'; } catch (err) { /* as the device is set */ }
  const id = I18N.resolve(pref);
  if (id !== 'en') document.write(`<script src="${I18N.file(id)}"><\/script>`);
})();
