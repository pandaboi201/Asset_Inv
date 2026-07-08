// router.js — minimal hash router with params.
const routes = [];
let notFound = null;
let current = null;

export function route(pattern, handler) {
  // pattern like '/assets' or '/assets/:id'
  const keys = [];
  const rx = new RegExp('^' + pattern.replace(/:[^/]+/g, (m) => { keys.push(m.slice(1)); return '([^/]+)'; }) + '$');
  routes.push({ rx, keys, handler, pattern });
}
export function setNotFound(fn) { notFound = fn; }

export function navigate(path) {
  if (('#' + path) === location.hash) { resolve(); return; }
  location.hash = path;
}
export function currentPath() { return location.hash.slice(1) || '/'; }

function resolve() {
  const path = currentPath();
  for (const r of routes) {
    const m = path.match(r.rx);
    if (m) {
      const params = {};
      r.keys.forEach((k, i) => (params[k] = decodeURIComponent(m[i + 1])));
      current = r.pattern;
      r.handler(params, path);
      return;
    }
  }
  if (notFound) notFound(path);
}

export function startRouter() {
  window.addEventListener('hashchange', resolve);
  resolve();
}
export const getCurrentPattern = () => current;
