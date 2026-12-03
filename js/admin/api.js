// api.js — Global API helper (window.AdminAPI)
// Plain script, no import/export. Loaded first.

function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
window.escapeHtml = escapeHtml;
// Callback form for .replace(/[&<>"']/g, escapeHtmlChar)
window.escapeHtmlChar = function(ch) { return escapeHtml(ch); };

window.AdminAPI = {
  esc: escapeHtml,

  async get(path, params) {
    params = params || {};
    var url = new URL(path, window.location.origin);
    Object.entries(params).forEach(function(entry) {
      url.searchParams.set(entry[0], entry[1]);
    });
    var r;
    try {
      r = await fetch(url.toString(), { credentials: 'include' });
    } catch (e) {
      window.AdminAPI.showToast('Network error. Check your connection.', 'error');
      return null;
    }
    if (r.status === 401) {
      window.AdminAuth && window.AdminAuth.showLoginScreen();
      return null;
    }
    return window.AdminAPI._parse(r);
  },

  // Identical writes already in flight (e.g. a double-clicked Save) share one request.
  _inflight: {},

  async _send(method, path, body) {
    var payload = body !== undefined ? JSON.stringify(body) : undefined;
    var key = method + ' ' + path + ' ' + (payload || '');
    var pending = window.AdminAPI._inflight;
    if (pending[key]) return pending[key];
    var opts = { method: method, credentials: 'include', headers: { 'Content-Type': 'application/json' } };
    if (payload !== undefined) opts.body = payload;
    pending[key] = (async function() {
      try {
        var r = await fetch(path, opts);
        return await window.AdminAPI._parse(r, path);
      } catch (e) {
        return { error: 'Network error. Check your connection and try again.' };
      } finally {
        delete pending[key];
      }
    })();
    return pending[key];
  },

  post(path, body) { return window.AdminAPI._send('POST', path, body); },
  put(path, body) { return window.AdminAPI._send('PUT', path, body); },
  del(path, body) { return window.AdminAPI._send('DELETE', path, body); },

  // Parse a fetch Response safely: session expiry sends the user back to login,
  // and non-JSON error pages (e.g. 413/500 from the host) become { error }.
  async _parse(r, path) {
    if (r.status === 401 && !/\/login$/.test(path || '')) {
      window.AdminAuth && window.AdminAuth.showLoginScreen();
      window.AdminAPI.showToast('Session expired. Please sign in again.', 'error');
    }
    var text = await r.text();
    try {
      return text ? JSON.parse(text) : {};
    } catch (e) {
      return { error: r.ok ? 'Unexpected server response' : ('Request failed (' + r.status + ')') };
    }
  },

  async uploadImage(file, folder) {
    folder = folder || 'general';
    return new Promise(function(resolve, reject) {
      if (!file) return reject(new Error('No file selected'));
      if (file.size > 10 * 1024 * 1024) {
        return reject(new Error('File size exceeds 10MB limit'));
      }
      var reader = new FileReader();
      reader.onload = async function() {
        try {
          var res = await window.AdminAPI.post('/api/admin/upload', {
            data: reader.result,
            name: file.name,
            folder: folder
          });
          resolve(res);
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = function(err) { reject(err); };
      reader.readAsDataURL(file);
    });
  },

  showToast(message, type) {
    type = type || 'info';
    var container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    var t = document.createElement('div');
    t.className = 'toast toast-' + type;
    t.textContent = message;
    container.appendChild(t);
    setTimeout(function() {
      t.style.opacity = '0';
      t.style.transform = 'translateX(100%)';
      t.style.transition = 'all 0.3s';
      setTimeout(function() { t.remove(); }, 300);
    }, 3000);
  },

  broadcastUpdate(payload) {
    try {
      var current = {};
      var raw = localStorage.getItem('tgms_school_data_live');
      if (raw) {
        try { current = JSON.parse(raw); } catch (e) {}
      }
      var merged = Object.assign({}, current, payload);
      localStorage.setItem('tgms_school_data_live', JSON.stringify(merged));
      localStorage.setItem('tgms_last_sync_timestamp', String(Date.now()));

      if (typeof BroadcastChannel !== 'undefined') {
        var ch = new BroadcastChannel('tgms_admin_sync');
        ch.postMessage({ type: 'UPDATE', data: merged, timestamp: Date.now() });
      }
    } catch (e) {
      console.warn('Admin broadcast sync notice:', e);
    }
  }
};
