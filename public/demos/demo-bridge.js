(() => {
  const meta = (name) =>
    document.querySelector(`meta[name="${name}"]`)?.getAttribute('content') || '';

  const project = meta('demo-project');
  const currentRole = meta('demo-role');
  const currentModule = meta('demo-module');

  const demoPrefix = project ? `/demos/${project}/` : '';
  const currentFile =
    demoPrefix && window.location.pathname.startsWith(demoPrefix)
      ? window.location.pathname.slice(demoPrefix.length)
      : '';

  const routeMap =
    (typeof window !== 'undefined' && window.__DEMO_ROUTES__) || {};
  const buttonMap =
    (typeof window !== 'undefined' && window.__DEMO_BUTTONS__) || {};
  const moduleButtonMap =
    (typeof window !== 'undefined' && window.__DEMO_MODULE_BUTTONS__) || {};

  function postToParent(payload) {
    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage(payload, window.location.origin);
      }
    } catch {
      // Ignore cross-origin messaging errors.
    }
  }

  function resolvePath(rawHref) {
    if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('javascript:')) {
      return null;
    }
    try {
      const url = new URL(rawHref, window.location.origin);
      const pathname = url.pathname.replace(/\/+$/, '') || '/';
      const tab = url.searchParams.get('tab');
      return { pathname, withTab: tab ? `${pathname}?tab=${tab}` : null };
    } catch {
      return null;
    }
  }

  function findRouteTarget(resolved) {
    if (!resolved) return null;
    const roleRoutes = routeMap[currentRole];
    if (roleRoutes) {
      if (resolved.withTab && roleRoutes[resolved.withTab]) {
        return { role: currentRole, file: roleRoutes[resolved.withTab] };
      }
      if (roleRoutes[resolved.pathname]) {
        return { role: currentRole, file: roleRoutes[resolved.pathname] };
      }
    }
    for (const [role, routes] of Object.entries(routeMap)) {
      if (resolved.withTab && routes[resolved.withTab]) {
        return { role, file: routes[resolved.withTab] };
      }
      if (routes[resolved.pathname]) {
        return { role, file: routes[resolved.pathname] };
      }
    }
    return null;
  }

  function normalizeLabel(text) {
    return String(text || '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  function findButtonTarget(label, buttonEl) {
    const idKey = buttonEl && buttonEl.id ? `#${buttonEl.id.toLowerCase()}` : '';
    const key = normalizeLabel(label);
    const modButtons = currentModule ? moduleButtonMap[currentModule] : null;
    if (modButtons) {
      if (idKey && modButtons[idKey]) {
        return { role: currentRole, file: modButtons[idKey] };
      }
      if (key && modButtons[key]) {
        return { role: currentRole, file: modButtons[key] };
      }
    }
    const roleButtons = buttonMap[currentRole];
    if (roleButtons) {
      if (idKey && roleButtons[idKey]) {
        return { role: currentRole, file: roleButtons[idKey] };
      }
      if (key && roleButtons[key]) {
        return { role: currentRole, file: roleButtons[key] };
      }
    }
    return null;
  }

  function getLabel(el) {
    const raw =
      el.getAttribute('aria-label') ||
      el.textContent ||
      el.getAttribute('title') ||
      '';
    return raw.replace(/\s+/g, ' ').trim().slice(0, 64);
  }

  function navigateSingleShot(match) {
    if (!match || !match.file) return;
    const nextUrl = `/demos/${project}/${match.file}`;
    try {
      const target = new URL(nextUrl, window.location.origin);
      if (
        window.location.pathname === target.pathname &&
        window.location.search === target.search
      ) {
        return;
      }
    } catch {
      // Fall through to direct navigation.
    }
    postToParent({
      type: 'demo:navigate',
      project,
      role: match.role,
      file: match.file,
    });
    window.location.replace(nextUrl);
  }

  postToParent({
    type: 'demo:ready',
    project,
    role: currentRole,
    module: currentModule,
    file: currentFile,
  });

  document.addEventListener(
    'click',
    (e) => {
      const target = e.target instanceof Element ? e.target : null;
      if (!target) return;

      const anchor = target.closest('a[href]');
      if (anchor) {
        const href = anchor.getAttribute('href') || '';
        if (href.startsWith('#') && href.length > 1) return;
        const resolved = resolvePath(href);
        const match = findRouteTarget(resolved);
        e.preventDefault();
        if (match) {
          navigateSingleShot(match);
          return;
        }
        const label = getLabel(anchor);
        postToParent({
          type: 'demo:readonly',
          project,
          action: label || 'This route',
        });
        return;
      }

      const button = target.closest('button, [role="button"], input[type="submit"]');
      if (button) {
        const label = getLabel(button);
        const btnMatch = findButtonTarget(label, button);
        e.preventDefault();
        if (btnMatch) {
          navigateSingleShot(btnMatch);
          return;
        }
        postToParent({
          type: 'demo:readonly',
          project,
          action: label || 'Action',
        });
      }
    },
    true
  );

  document.addEventListener(
    'submit',
    (e) => {
      e.preventDefault();
      postToParent({
        type: 'demo:readonly',
        project,
        action: 'Form submission',
      });
    },
    true
  );
})();
