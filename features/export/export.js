/**
 * ============================================================
 * FEATURE: Export / Download
 * CONTRIBUTOR: [Contributor D — Export]
 * BRANCH: feature/export
 * DESCRIPTION:
 *   Exposes window.downloadPortfolio(html, filename) so the
 *   generator can call it to download the portfolio as an HTML file.
 *   Also exposes window.showExportToast(name) for the success notification.
 *   This file is loaded by ../generator/generator.html via:
 *     <script src="../export/export.js"></script>
 * ============================================================
 */

/**
 * React-aware export module.
 * - Exposes `window.downloadPortfolio(html, filename)` (same contract)
 * - Exposes `window.showExportToast(name)` which will render a React toast
 *   when React/ReactDOM are available, and fall back to the original DOM
 *   implementation when not.
 */
(function(){
  function sanitize(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Original DOM fallback (keeps the exact behaviour when React isn't present)
  function createToastFallback(name) {
    // Remove any existing toast
    const old = document.getElementById('pf-export-toast');
    if (old) old.remove();

    const toast = document.createElement('div');
    toast.id = 'pf-export-toast';

    toast.style.cssText = [
      'position:fixed',
      'bottom:1.8rem',
      'right:1.8rem',
      'background:#1a1a1a',
      'color:#fff',
      'padding:1rem 1.4rem',
      'border-radius:10px',
      "font-family:'DM Sans',sans-serif",
      'font-size:0.88rem',
      'box-shadow:0 8px 32px rgba(0,0,0,0.25)',
      'z-index:9999',
      'display:flex',
      'align-items:center',
      'gap:0.75rem',
      'animation:pfToastIn 0.3s ease',
      'max-width:320px',
    ].join(';');

    toast.innerHTML = `\n      <style>\n        @keyframes pfToastIn {\n          from { opacity:0; transform:translateY(16px); }\n          to   { opacity:1; transform:translateY(0); }\n        }\n      </style>\n      <span style="font-size:1.4rem;flex-shrink:0;">🎉</span>\n      <div>\n        <strong style="display:block;margin-bottom:0.1rem;">Download started!</strong>\n        <span style="opacity:0.65;font-size:0.78rem;text-transform:capitalize;">${sanitize(name)}'s portfolio is on its way.</span>\n      </div>\n      <button onclick="this.closest('#pf-export-toast').remove()" style="\n        background:none;border:none;color:#888;cursor:pointer;\n        font-size:1.1rem;padding:0;margin-left:0.5rem;flex-shrink:0;\n      ">×</button>\n    `;

    document.body.appendChild(toast);

    // Auto-remove after 5 seconds with fade-out
    setTimeout(() => {
      if (!toast.parentNode) return;
      toast.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      setTimeout(() => toast.remove(), 350);
    }, 5000);
  }

  // React-based toast implementation (if React + ReactDOM are present)
  function createReactShowToast() {
    const ROOT_ID = 'pf-export-root';

    function ensureRootEl() {
      let el = document.getElementById(ROOT_ID);
      if (!el) {
        el = document.createElement('div');
        el.id = ROOT_ID;
        document.body.appendChild(el);
      }
      return el;
    }

    const rootCache = new WeakMap();

    function Toast({ name, onClose }) {
      const [visible, setVisible] = React.useState(true);
      React.useEffect(() => {
        const t = setTimeout(() => setVisible(false), 5000);
        return () => clearTimeout(t);
      }, []);
      React.useEffect(() => {
        if (!visible) onClose();
      }, [visible]);

      const containerStyle = {
        position: 'fixed',
        bottom: '1.8rem',
        right: '1.8rem',
        background: '#1a1a1a',
        color: '#fff',
        padding: '1rem 1.4rem',
        borderRadius: '10px',
        fontFamily: "'DM Sans',sans-serif",
        fontSize: '0.88rem',
        boxShadow: '0 8px 32px rgba(0,0,0,0.25)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem',
        animation: 'pfToastIn 0.3s ease',
        maxWidth: '320px'
      };

      const emoji = React.createElement('span', { style: { fontSize: '1.4rem', flexShrink: 0 } }, '🎉');
      const msg = React.createElement('div', null,
        React.createElement('strong', { style: { display: 'block', marginBottom: '0.1rem' } }, 'Download started!'),
        React.createElement('span', { style: { opacity: 0.65, fontSize: '0.78rem', textTransform: 'capitalize' } }, sanitize(name) + "'s portfolio is on its way.")
      );
      const closeBtn = React.createElement('button', {
        onClick: onClose,
        style: { background: 'none', border: 'none', color: '#888', cursor: 'pointer', fontSize: '1.1rem', padding: 0, marginLeft: '0.5rem', flexShrink: 0 }
      }, '×');

      const keyframes = React.createElement('style', { dangerouslySetInnerHTML: { __html: "@keyframes pfToastIn { from { opacity:0; transform:translateY(16px); } to { opacity:1; transform:translateY(0); } }" } });

      return React.createElement(React.Fragment, null, keyframes, React.createElement('div', { id: 'pf-export-toast', style: containerStyle }, [emoji, msg, closeBtn]));
    }

    return function(name) {
      const rootEl = ensureRootEl();
      let root = rootCache.get(rootEl);
      if (!root) {
        // Prefer createRoot (React 18+), fall back to render for older consumers
        if (ReactDOM.createRoot) {
          root = ReactDOM.createRoot(rootEl);
          rootCache.set(rootEl, root);
        } else if (ReactDOM.render) {
          root = { legacy: true, el: rootEl };
          rootCache.set(rootEl, root);
        }
      }

      const unmount = () => {
        try {
          if (root && root.unmount) root.unmount();
          else if (root && root.legacy) ReactDOM.unmountComponentAtNode(root.el);
        } catch (e) {
          // ignore
        }
      };

      if (root && root.render) {
        root.render(React.createElement(Toast, { name: sanitize(name), onClose: unmount }));
      } else if (root && root.legacy) {
        ReactDOM.render(React.createElement(Toast, { name: sanitize(name), onClose: unmount }), root.el);
      } else {
        // If something unexpected, fall back to DOM implementation
        createToastFallback(name);
        return;
      }

      // Safety: ensure unmount after 5.5s
      setTimeout(unmount, 5500);
    };
  }

  // Wire up global functions
  // downloadPortfolio is unchanged and always available
  window.downloadPortfolio = function(html, filename) {
    if (!html) {
      console.error('downloadPortfolio: no HTML provided.');
      return;
    }

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url  = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href     = url;
    link.download = filename || 'portfolio.html';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setTimeout(() => URL.revokeObjectURL(url), 3000);

    const name = filename ? filename.replace('-portfolio.html','').replace(/-/g,' ') : 'Your portfolio';
    // Prefer React toast if available
    if (window.React && window.ReactDOM) {
      try {
        const reactShow = createReactShowToast();
        reactShow(name);
        return;
      } catch (e) {
        // fall through to fallback
      }
    }
    createToastFallback(name);
  };

  // Expose showExportToast for manual calls; prefer React implementation
  if (window.React && window.ReactDOM) {
    try {
      window.showExportToast = createReactShowToast();
    } catch (e) {
      window.showExportToast = createToastFallback;
    }
  } else {
    window.showExportToast = createToastFallback;
  }

})();

/**
 * Sanitize a string for safe insertion into HTML (basic XSS prevention)
 * @param {string} str
 * @returns {string}
 */
function sanitize(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
