// settings.js — Admin Settings & Credentials for Tgmsshankarapatnam
window.AdminModules = window.AdminModules || {};
window.AdminModules.settings = {
  render: async function() {
    var view = document.getElementById('admin-view');
    view.innerHTML = '\
      <div class="section-header">\
        <h1>Admin Settings &amp; Security</h1>\
        <p>Manage administrative credentials and verify system connectivity.</p>\
      </div>\
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;" class="dashboard-grid">\
        <div class="card">\
          <h3 style="font-size:1.05rem;font-weight:700;margin-bottom:16px;">Change Admin Password</h3>\
          <form id="password-form">\
            <div class="form-group-dash">\
              <label for="current-pwd">Current Password *</label>\
              <input type="password" id="current-pwd" required placeholder="Enter current password" />\
            </div>\
            <div class="form-group-dash">\
              <label for="new-pwd">New Password * (min 8 characters)</label>\
              <input type="password" id="new-pwd" required minlength="8" placeholder="Enter new strong password" />\
            </div>\
            <div class="form-group-dash">\
              <label for="confirm-pwd">Confirm New Password *</label>\
              <input type="password" id="confirm-pwd" required minlength="8" placeholder="Confirm new password" />\
            </div>\
            <button type="submit" id="change-pwd-btn" class="btn btn-primary-dash">Update Password</button>\
          </form>\
          <div id="pwd-msg" style="margin-top:14px;font-size:0.85rem;"></div>\
        </div>\
        <div class="card">\
          <h3 style="font-size:1.05rem;font-weight:700;margin-bottom:16px;">System &amp; Database Status</h3>\
          <div style="display:flex;flex-direction:column;gap:12px;">\
            <div style="display:flex;justify-content:space-between;align-items:center;padding:12px;background:var(--bg-main);border-radius:8px;">\
              <span>Supabase Database</span>\
              <span class="badge badge-success">Connected</span>\
            </div>\
            <div style="display:flex;justify-content:space-between;align-items:center;padding:12px;background:var(--bg-main);border-radius:8px;">\
              <span>Admin Email</span>\
              <span style="font-weight:600;font-size:0.85rem;">tgmsshankarapatnam.knr@gmail.com</span>\
            </div>\
            <div style="display:flex;justify-content:space-between;align-items:center;padding:12px;background:var(--bg-main);border-radius:8px;">\
              <span>Profile Key</span>\
              <span style="font-family:var(--font-mono);font-size:0.78rem;">tgms_profile_tgmsshankarapatnam</span>\
            </div>\
          </div>\
        </div>\
      </div>';

    document.getElementById('password-form').onsubmit = async function(e) {
      e.preventDefault();
      var current_password = document.getElementById('current-pwd').value;
      var new_password = document.getElementById('new-pwd').value;
      var confirm_password = document.getElementById('confirm-pwd').value;
      var msgEl = document.getElementById('pwd-msg');
      var btn = document.getElementById('change-pwd-btn');

      if (new_password !== confirm_password) {
        msgEl.innerHTML = '<span style="color:var(--danger);">Passwords do not match.</span>';
        return;
      }

      btn.disabled = true;
      btn.textContent = 'Updating...';
      msgEl.innerHTML = '';

      var res = await window.AdminAPI.post('/api/admin/settings', {
        current_password: current_password,
        new_password: new_password,
        confirm_password: confirm_password
      });

      btn.disabled = false;
      btn.textContent = 'Update Password';

      if (res && res.success) {
        window.AdminAPI.showToast('Password updated successfully', 'success');
        msgEl.innerHTML = '<span style="color:var(--success);">' + escapeHtml(res.message || 'Password updated.') + '</span>';
        document.getElementById('password-form').reset();
      } else {
        var err = res?.error || 'Failed to update password';
        window.AdminAPI.showToast(err, 'error');
        msgEl.innerHTML = '<span style="color:var(--danger);">' + escapeHtml(err) + '</span>';
      }
    };
  }
};
