/**
 * GUAP.CA — Privacy-Preserving Event Instrumentation (Cloudflare Zaraz)
 */
(function () {
  'use strict';

  if (window.location.protocol === 'file:' || window.location.hostname.endsWith('.pages.dev')) {
    return;
  }

  var PROJECTS = [
    'guap',
    'mail2rust',
    'mail2mail',
    'chrome2rust',
    'robocopy2rust',
    'android2rust',
    'forensics2rust',
    'winctl2rust',
    'net2rust',
    'sys2rust',
    'fs2rust'
  ];

  function projectFromLocation(hostname, pathname) {
    var host = (hostname || '').toLowerCase();
    if (host.endsWith('.guap.ca')) {
      var sub = host.split('.')[0];
      if (PROJECTS.indexOf(sub) !== -1) {
        return sub;
      }
    }
    var seg = (pathname || '').replace(/^\/+|\/+$/g, '').split('/')[0].toLowerCase();
    if (PROJECTS.indexOf(seg) !== -1) {
      return seg;
    }
    return 'hub';
  }

  function currentProject() {
    return projectFromLocation(window.location.hostname, window.location.pathname);
  }

  function track(eventName, props) {
    if (window.zaraz && typeof window.zaraz.track === 'function') {
      try {
        window.zaraz.track(eventName, props || {});
      } catch (_) {
        // Ignore telemetry failures
      }
    }
  }

  var project = currentProject();

  if (document.documentElement.getAttribute('data-page') === '404') {
    var fire404 = function () {
      track('not_found', {
        path: window.location.pathname,
        host: window.location.hostname,
        referrer: document.referrer || 'direct'
      });
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fire404, { once: true });
    } else {
      fire404();
    }
  }

  document.addEventListener('click', function (e) {
    var target = e.target;
    if (!target || typeof target.closest !== 'function') return;

    var tab = target.closest('.workbench-tab');
    if (tab) {
      var tabLabel = (tab.textContent || '').trim().slice(0, 80);
      track('workbench_tab', {
        project: project,
        tab: tab.getAttribute('data-tab') || tab.getAttribute('data-target') || tabLabel
      });
      return;
    }

    var shot = target.closest('.screenshot-card');
    if (shot) {
      track('screenshot_view', {
        project: project,
        title: shot.getAttribute('data-title') || 'screenshot'
      });
      return;
    }

    var copyBtn = target.closest('.copy-btn, #copy-cmd-btn, [id*="copy"]');
    if (copyBtn) {
      track('code_copy', {
        project: project,
        target: (copyBtn.getAttribute('data-copy-label') || copyBtn.getAttribute('data-target') || copyBtn.getAttribute('commandfor') || copyBtn.id || (copyBtn.textContent || '').trim()).slice(0, 40)
      });
      return;
    }

    var link = target.closest('a[href]');
    if (!link) return;
    var href = link.getAttribute('href') || '';
    if (!href || href.charAt(0) === '#') return;

    var url;
    try {
      url = new URL(href, window.location.href);
    } catch (_) {
      return;
    }

    var pathname = url.pathname.toLowerCase();
    var label = (link.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80);

    if (
      pathname.indexOf('/releases/latest/download/') !== -1 ||
      /\.(zip|tar\.gz|exe|msi)$/i.test(pathname) ||
      pathname.endsWith('/sha256sums.txt')
    ) {
      var asset = url.pathname.split('/').filter(Boolean).pop() || url.pathname;
      track('binary_download', {
        project: project,
        asset: asset,
        url: url.href
      });
      return;
    }

    if (url.hostname === 'github.com' || url.hostname.endsWith('.github.com')) {
      track('github_click', {
        project: project,
        url: url.href,
        label: label
      });
      return;
    }

    if (url.hostname === 'guap.ca' || url.hostname.endsWith('.guap.ca')) {
      var targetProject = projectFromLocation(url.hostname, url.pathname);
      if (targetProject !== project) {
        track('ecosystem_nav', {
          from_project: project,
          to_project: targetProject,
          to_host: url.hostname,
          label: label
        });
      }
    }
  });
})();
