/** Runs before module scripts so an old open tab can recover after a deployment.
 * Only same-origin built assets qualify. Never reload for image, embed or app errors.
 */
export const assetRecoveryScript = `(() => {
  let pending = false;
  const key = 'portfolio-asset-recovery';
  const builtAsset = value => {
    try { const url = new URL(value, location.href); return url.origin === location.origin && /^\\/assets\\/[^?#]+\\.(?:js|css)$/.test(url.pathname); }
    catch { return false; }
  };
  const recover = event => {
    if (pending || navigator.onLine === false) return;
    try {
      const last = Number(sessionStorage.getItem(key));
      if (last && Date.now() - last < 120000) return;
      sessionStorage.setItem(key, String(Date.now()));
    } catch { return; }
    pending = true;
    if (event.type === 'vite:preloadError') event.preventDefault();
    location.reload();
  };
  addEventListener('error', event => {
    const node = event.target;
    if (node && ((node.tagName === 'SCRIPT' && builtAsset(node.src)) ||
      (node.tagName === 'LINK' && /^(stylesheet|modulepreload)$/.test(node.rel) && builtAsset(node.href)))) recover(event);
  }, true);
  const moduleFailure = event => {
    const message = String((event.payload || event.reason)?.message || '');
    const urls = message.match(/https?:\\/\\/[^\\s"'<>]+/g) || [];
    if (/Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS/i.test(message) &&
      (urls.length ? urls.some(builtAsset) : true)) recover(event);
  };
  addEventListener('vite:preloadError', moduleFailure);
  addEventListener('unhandledrejection', moduleFailure);
})();`;
