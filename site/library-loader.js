/* DawnUI — loads a collection's code the first time one of its components is needed.
   site/library-manifest.js (generated) lists every component, so the pages can count, filter and search
   all of them at once. Each listed item stays a plain record until load(id) runs its set file, which
   fills in build() and the rest on the same object.
   Load order: lib/core.js, lib/set-05.js, site/library-manifest.js, this file. */
const DawnLibrary = (() => {
  const { sets, files } = window.DawnManifest;
  const root = new URL('../', document.currentScript.src);
  const url = path => new URL(path + (files[path] ? '?v=' + files[path] : ''), root).href;
  const byId = new Map(sets.map(s => [s.id, s]));
  const styleOrder = [...new Set(sets.flatMap(s => s.styles))];

  // Sets whose script tag is already on the page keep their real items. The rest start as records.
  const present = new Map(UIM.sets.map(s => [s.id, s]));
  UIM.sets.splice(0, UIM.sets.length, ...sets.map(({ id, no, name, items }) =>
    present.get(id) || { id, no, name, items: items.map(it => ({ ...it })), grid: null }));

  const addSet = UIM.addSet;
  UIM.addSet = meta => {
    const at = UIM.sets.findIndex(s => s.id === meta.id);
    const records = at < 0 ? [] : UIM.sets.splice(at, 1)[0].items;
    const def = addSet(meta), set = UIM.sets.at(-1);
    return (...args) => {
      def(...args);
      const real = set.items.pop(), record = records[set.items.length];
      set.items.push(record ? Object.assign(record, real) : real);
    };
  };

  const once = new Map();
  const memo = (key, run) => {
    if (!once.has(key)) once.set(key, run().catch(err => { once.delete(key); throw err; }));
    return once.get(key);
  };
  const settle = (el, path) => new Promise((resolve, reject) => {
    el.onload = () => resolve();
    el.onerror = () => { el.remove(); reject(new Error('Could not load ' + path)); };
  });

  const script = path => memo(path, () => {
    const el = document.createElement('script');
    el.src = url(path);
    const done = settle(el, path);
    document.head.append(el);
    return done;
  });
  const preload = path => {
    if (once.has(path) || document.querySelector(`link[rel=preload][href*="${path}"]`)) return;
    document.head.append(Object.assign(document.createElement('link'), { rel: 'preload', as: 'script', href: url(path) }));
  };
  // Keep the cascade of a page that lists every set: collections in order, then the site's own CSS.
  const style = path => memo(path, () => {
    const links = [...document.querySelectorAll('link[rel=stylesheet]')];
    if (links.some(l => l.href.includes('/' + path))) return Promise.resolve();
    const el = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: url(path) });
    const done = settle(el, path), rank = styleOrder.indexOf(path);
    const next = links.find(l => l.href.includes('/site/site.css') || styleOrder.some((p, i) => i > rank && l.href.includes('/' + p)));
    next.before(el);
    return done;
  });

  const load = id => memo('set:' + id, async () => {
    const set = byId.get(id);
    if (present.has(id)) return;
    set.scripts.forEach(preload);
    await Promise.all([...set.needs.map(load), ...set.styles.map(style)]);
    for (const path of set.scripts) await script(path);
    if (set.round) registerRoundSet(id);
  });

  return { load };
})();
