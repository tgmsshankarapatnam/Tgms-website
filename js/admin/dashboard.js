// dashboard.js — Tgmsshankarapatnam Admin Dashboard (zero alumni, Slate Blue & Sand)
window.AdminModules = window.AdminModules || {};
window.AdminModules.dashboard = {
  render: async function() {
    var view = document.getElementById('admin-view');
    view.innerHTML = '\
      <div class="section-header" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:16px;">\
        <div>\
          <h1>Shankarapatnam School Administration</h1>\
          <p>Central management console for academics, faculty, flash notices, gallery, admissions, and school profile.</p>\
        </div>\
        <button type="button" class="btn btn-secondary-dash" id="dash-quick-sync">Sync Live Website</button>\
      </div>\
      <div class="stats-grid" id="stats-grid">\
        <div class="stat-card"><div class="skeleton-line" style="width:55%;height:36px;margin-bottom:8px;"></div><div class="skeleton-line" style="width:75%;"></div></div>\
        <div class="stat-card"><div class="skeleton-line" style="width:55%;height:36px;margin-bottom:8px;"></div><div class="skeleton-line" style="width:75%;"></div></div>\
        <div class="stat-card"><div class="skeleton-line" style="width:55%;height:36px;margin-bottom:8px;"></div><div class="skeleton-line" style="width:75%;"></div></div>\
        <div class="stat-card"><div class="skeleton-line" style="width:55%;height:36px;margin-bottom:8px;"></div><div class="skeleton-line" style="width:75%;"></div></div>\
      </div>\
      <div class="card" style="margin-bottom:24px;">\
        <div class="card-title">Quick Administration Actions</div>\
        <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(210px, 1fr));gap:10px;">\
          <button type="button" class="btn btn-secondary-dash" onclick="window.AdminApp.navigate(\'notices\')">Add Flash Notice</button>\
          <button type="button" class="btn btn-secondary-dash" onclick="window.AdminApp.navigate(\'faculty\')">Manage Faculty</button>\
          <button type="button" class="btn btn-secondary-dash" onclick="window.AdminApp.navigate(\'message\')">Edit Principal’s Message</button>\
          <button type="button" class="btn btn-secondary-dash" onclick="window.AdminApp.navigate(\'gallery\')">Upload Gallery Photo</button>\
          <button type="button" class="btn btn-secondary-dash" onclick="window.AdminApp.navigate(\'strength\')">Edit Student Strength</button>\
          <button type="button" class="btn btn-secondary-dash" onclick="window.AdminApp.navigate(\'results\')">Edit Board Results</button>\
          <button type="button" class="btn btn-secondary-dash" onclick="window.AdminApp.navigate(\'resources\')">Sections, GOs &amp; Seats</button>\
          <button type="button" class="btn btn-secondary-dash" onclick="window.AdminApp.navigate(\'inquiries\')">View Admissions &amp; Feedback</button>\
          <button type="button" class="btn btn-secondary-dash" onclick="window.AdminApp.navigate(\'profile\')">School Profile &amp; Photo</button>\
        </div>\
      </div>\
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;" class="dashboard-grid">\
        <div class="card">\
          <div class="card-title" style="display:flex;justify-content:space-between;align-items:center;">\
            <span>Recent Flash News &amp; Notices</span>\
            <button type="button" class="btn btn-sm btn-secondary" onclick="window.AdminApp.navigate(\'notices\')">View All</button>\
          </div>\
          <div id="recent-notices">Loading...</div>\
        </div>\
        <div class="card">\
          <div class="card-title" style="display:flex;justify-content:space-between;align-items:center;">\
            <span>Recent Feedback &amp; Inquiries</span>\
            <button type="button" class="btn btn-sm btn-secondary" onclick="window.AdminApp.navigate(\'inquiries\')">View All</button>\
          </div>\
          <div id="recent-inquiries">Loading...</div>\
        </div>\
      </div>';

    var syncBtn = document.getElementById('dash-quick-sync');
    if (syncBtn) {
      syncBtn.onclick = function() {
        syncBtn.textContent = 'Syncing...';
        syncBtn.disabled = true;
        window.AdminAPI.broadcastUpdate({});
        setTimeout(function() {
          syncBtn.textContent = 'Live Sync Sent';
          window.AdminAPI.showToast('Live website sync signal transmitted', 'success');
          setTimeout(function() {
            syncBtn.textContent = 'Sync Live Website';
            syncBtn.disabled = false;
          }, 1400);
        }, 450);
      };
    }

    var stats = await window.AdminAPI.get('/api/admin/stats');
    if (stats) {
      document.getElementById('stats-grid').innerHTML =
        '<div class="stat-card" style="cursor:pointer;" onclick="window.AdminApp.navigate(\'strength\')"><div class="stat-number">' + (stats.total_students ?? 0) + '</div><div class="stat-label">Total Students Enrolled</div></div>' +
        '<div class="stat-card" style="cursor:pointer;" onclick="window.AdminApp.navigate(\'notices\')"><div class="stat-number">' + (stats.active_notices || 0) + '</div><div class="stat-label">Active Notices</div></div>' +
        '<div class="stat-card" style="cursor:pointer;" onclick="window.AdminApp.navigate(\'faculty\')"><div class="stat-number">' + (stats.total_faculty || 0) + '</div><div class="stat-label">Active Faculty Members</div></div>' +
        '<div class="stat-card" style="cursor:pointer;" onclick="window.AdminApp.navigate(\'gallery\')"><div class="stat-number">' + (stats.total_gallery || 0) + '</div><div class="stat-label">Gallery Photographs</div></div>' +
        '<div class="stat-card" style="cursor:pointer;" onclick="window.AdminApp.navigate(\'inquiries\')"><div class="stat-number">' + (stats.total_admissions || 0) + '</div><div class="stat-label">Admission Inquiries</div></div>' +
        '<div class="stat-card" style="cursor:pointer;" onclick="window.AdminApp.navigate(\'inquiries\')"><div class="stat-number">' + (stats.total_inquiries || 0) + '</div><div class="stat-label">Feedback Messages</div></div>';
    }

    var notices = await window.AdminAPI.get('/api/admin/notices', { all: 'true' });
    var noticesEl = document.getElementById('recent-notices');
    if (notices && notices.data && notices.data.length) {
      noticesEl.innerHTML = notices.data.slice(0, 5).map(function(n) {
        return '<div style="padding:10px 0;border-bottom:1px solid var(--border-light);display:flex;justify-content:space-between;align-items:start;gap:10px;">' +
          '<span style="font-size:0.86rem;color:var(--text-primary);">' + escapeHtml(n.title || '') + '</span>' +
          '<span class="badge ' + (n.is_active ? 'badge-success' : 'badge-danger') + '">' + (n.is_active ? 'Active' : 'Off') + '</span>' +
          '</div>';
      }).join('');
    } else {
      noticesEl.innerHTML = '<p class="text-muted text-center" style="padding:20px;">No notices yet</p>';
    }

    var inq = await window.AdminAPI.get('/api/admin/inquiries', { limit: '5' });
    var inqEl = document.getElementById('recent-inquiries');
    if (inq && inq.data && inq.data.length) {
      inqEl.innerHTML = inq.data.map(function(i) {
        return '<div style="padding:10px 0;border-bottom:1px solid var(--border-light);">' +
          '<div style="display:flex;justify-content:space-between;margin-bottom:2px;">' +
          '<strong style="font-size:0.86rem;">' + escapeHtml(i.name || 'Anonymous') + '</strong>' +
          '<span class="badge badge-info">' + escapeHtml(i.role || 'Visitor') + '</span>' +
          '</div>' +
          '<div style="font-size:0.8rem;color:var(--text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + escapeHtml(i.message || '') + '</div>' +
          '</div>';
      }).join('');
    } else {
      inqEl.innerHTML = '<p class="text-muted text-center" style="padding:20px;">No feedback received yet</p>';
    }
  }
};
