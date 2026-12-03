// inquiries.js — Unified Admission Inquiries & Community Feedback Viewer
window.AdminModules = window.AdminModules || {};
window.AdminModules.inquiries = {
  tab: 'admissions',
  data: [],
  admissions: [],
  page: 1,
  limit: 15,
  totalPages: 1,
  search: '',

  render: async function() {
    var view = document.getElementById('admin-view');
    view.innerHTML = '\
      <div class="section-header" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">\
        <div>\
          <h1>Admissions &amp; Community Feedback</h1>\
          <p>Review preliminary admission inquiries and visitor feedback submitted from the website.</p>\
        </div>\
        <div style="display:flex;gap:8px;flex-wrap:wrap;">\
          <button id="tab-admissions" class="btn btn-primary-dash">Admission Inquiries</button>\
          <button id="tab-feedback" class="btn btn-secondary">Community Feedback</button>\
          <button id="export-csv-btn" class="btn btn-secondary">Export CSV</button>\
        </div>\
      </div>\
      <div class="card" style="margin-bottom:20px;">\
        <div style="display:flex;gap:12px;align-items:center;">\
          <input type="text" id="inquiry-search" placeholder="Search by student, parent, mobile, reference, or message..." style="flex:1;padding:10px 14px;border:1px solid var(--border-color);border-radius:8px;" />\
          <button id="search-btn" class="btn btn-primary-dash">Search</button>\
        </div>\
      </div>\
      <div class="card">\
        <div class="table-wrap" id="inquiries-table-wrap"></div>\
        <div id="inquiries-pagination" style="display:flex;justify-content:space-between;align-items:center;padding:16px 4px 4px;margin-top:10px;border-top:1px solid var(--border-light);"></div>\
      </div>\
      <div id="inquiry-modal" class="modal-backdrop hidden"></div>';

    var self = this;
    document.getElementById('tab-admissions').onclick = function() { self.switchTab('admissions'); };
    document.getElementById('tab-feedback').onclick = function() { self.switchTab('feedback'); };
    document.getElementById('search-btn').onclick = function() {
      self.search = document.getElementById('inquiry-search').value.trim();
      self.page = 1;
      self.loadCurrent();
    };
    document.getElementById('inquiry-search').onkeydown = function(e) {
      if (e.key === 'Enter') {
        self.search = document.getElementById('inquiry-search').value.trim();
        self.page = 1;
        self.loadCurrent();
      }
    };
    document.getElementById('export-csv-btn').onclick = function() { self.exportCSV(); };
    await this.loadCurrent();
  },

  switchTab: function(tab) {
    this.tab = tab;
    this.page = 1;
    var aBtn = document.getElementById('tab-admissions');
    var fBtn = document.getElementById('tab-feedback');
    if (aBtn && fBtn) {
      aBtn.className = tab === 'admissions' ? 'btn btn-primary-dash' : 'btn btn-secondary';
      fBtn.className = tab === 'feedback' ? 'btn btn-primary-dash' : 'btn btn-secondary';
    }
    this.loadCurrent();
  },

  loadCurrent: async function() {
    if (this.tab === 'admissions') await this.loadAdmissions();
    else await this.loadFeedback();
  },

  loadAdmissions: async function() {
    var wrap = document.getElementById('inquiries-table-wrap');
    var pagEl = document.getElementById('inquiries-pagination');
    if (!wrap) return;
    if (pagEl) pagEl.innerHTML = '';
    wrap.innerHTML = '<p class="text-center text-muted" style="padding:24px;">Loading admission inquiries...</p>';

    var params = {};
    if (this.search) params.search = this.search;
    var res = await window.AdminAPI.get('/api/admin/admission-inquiries', params);
    var rows = (res && res.inquiries) || [];
    this.admissions = rows;

    if (!rows.length) {
      wrap.innerHTML = '<p class="text-center text-muted" style="padding:28px;">No admission inquiries found.</p>';
      return;
    }

    wrap.innerHTML = '\
      <table class="data-table">\
        <thead><tr><th>Reference</th><th>Student Name</th><th>Class</th><th>Parent &amp; Mobile</th><th>Status</th><th style="text-align:right">Actions</th></tr></thead>\
        <tbody>' + rows.map(function(r) {
          return '<tr>\
            <td style="font-family:var(--font-mono);font-size:0.8rem;">' + escapeHtml(r.id || '') + '</td>\
            <td><strong>' + escapeHtml(r.studentName || '') + '</strong><br><small class="text-muted">DOB: ' + escapeHtml(r.dob || '-') + ' · ' + escapeHtml(r.gender || '-') + '</small></td>\
            <td><span class="badge badge-info">' + escapeHtml(r.targetClass || '') + '</span></td>\
            <td>' + escapeHtml(r.fatherName || '') + '<br><small class="text-muted">' + escapeHtml(r.phone || '') + '</small></td>\
            <td>\
              <select onchange="window.AdminModules.inquiries.updateAdmStatus(\'' + escapeHtml(r.dbId) + '\', this.value)" style="padding:5px 8px;border:1px solid var(--border-color);border-radius:6px;font-size:0.8rem;">\
                <option value="new"' + (r.status === 'new' ? ' selected' : '') + '>New</option>\
                <option value="contacted"' + (r.status === 'contacted' ? ' selected' : '') + '>Contacted</option>\
                <option value="verified"' + (r.status === 'verified' ? ' selected' : '') + '>Verified</option>\
                <option value="archived"' + (r.status === 'archived' ? ' selected' : '') + '>Archived</option>\
              </select>\
            </td>\
            <td style="text-align:right;"><button class="btn btn-sm btn-secondary" onclick="window.AdminModules.inquiries.viewAdm(\'' + escapeHtml(r.dbId) + '\')">Details</button></td>\
          </tr>';
        }).join('') + '</tbody></table>';
  },

  updateAdmStatus: async function(id, status) {
    var res = await window.AdminAPI.put('/api/admin/admission-inquiries', { id: id, status: status });
    if (res && res.data) window.AdminAPI.showToast('Admission inquiry status updated', 'success');
    else window.AdminAPI.showToast(res?.error || 'Update failed', 'error');
  },

  viewAdm: function(dbId) {
    var item = this.admissions.find(function(a) { return a.dbId === dbId; });
    if (!item) return;
    var modal = document.getElementById('inquiry-modal');
    modal.innerHTML = '\
      <div class="modal">\
        <div class="modal-header"><h2>Admission Inquiry · ' + escapeHtml(item.id) + '</h2><button type="button" class="modal-close-btn" id="close-inq-modal-btn">&times;</button></div>\
        <div class="modal-body">\
          <p><strong>Student:</strong> ' + escapeHtml(item.studentName) + ' (' + escapeHtml(item.gender || '-') + ', DOB: ' + escapeHtml(item.dob || '-') + ')</p>\
          <p style="margin-top:8px;"><strong>Class Sought:</strong> ' + escapeHtml(item.targetClass) + ' · <strong>Category:</strong> ' + escapeHtml(item.casteCategory || 'Not specified') + '</p>\
          <p style="margin-top:8px;"><strong>Father / Guardian:</strong> ' + escapeHtml(item.fatherName) + ' · <strong>Mother:</strong> ' + escapeHtml(item.motherName || '-') + '</p>\
          <p style="margin-top:8px;"><strong>Mobile:</strong> ' + escapeHtml(item.phone) + ' · <strong>Email:</strong> ' + escapeHtml(item.email || '-') + '</p>\
          <p style="margin-top:8px;"><strong>Previous School:</strong> ' + escapeHtml(item.previousSchool || '-') + '</p>\
          <p style="margin-top:8px;"><strong>Address:</strong> ' + escapeHtml(item.address || '-') + '</p>\
          <div class="modal-footer">\
            <button type="button" class="btn btn-danger" id="del-adm-btn">Delete</button>\
            <button type="button" class="btn btn-secondary" id="dismiss-inq-btn">Close</button>\
          </div>\
        </div>\
      </div>';
    modal.classList.remove('hidden');
    var close = function() { modal.classList.add('hidden'); };
    document.getElementById('close-inq-modal-btn').onclick = close;
    document.getElementById('dismiss-inq-btn').onclick = close;
    var self = this;
    document.getElementById('del-adm-btn').onclick = async function() {
      if (!confirm('Delete this admission inquiry?')) return;
      await window.AdminAPI.del('/api/admin/admission-inquiries', { id: dbId });
      close();
      self.loadAdmissions();
    };
  },

  loadFeedback: async function() {
    var wrap = document.getElementById('inquiries-table-wrap');
    var pagEl = document.getElementById('inquiries-pagination');
    if (!wrap) return;
    wrap.innerHTML = '<p class="text-center text-muted" style="padding:24px;">Loading feedback...</p>';

    var params = { page: this.page, limit: this.limit };
    if (this.search) params.search = this.search;

    var res = await window.AdminAPI.get('/api/admin/inquiries', params);
    if (!res || !res.data || !res.data.length) {
      wrap.innerHTML = '<p class="text-center text-muted" style="padding:28px;">No feedback messages found.</p>';
      if (pagEl) pagEl.innerHTML = '';
      return;
    }

    this.data = res.data;
    this.totalPages = res.totalPages || 1;
    wrap.innerHTML = '\
      <table class="data-table">\
        <thead><tr><th>Date</th><th>Name</th><th>Role</th><th>Contact</th><th>Message</th><th style="text-align:right">Actions</th></tr></thead>\
        <tbody>' + this.data.map(function(item) {
          var dateStr = item.created_at ? new Date(item.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '-';
          var snippet = (item.message || '').length > 60 ? (item.message.substring(0, 60) + '...') : (item.message || '-');
          return '<tr>\
            <td style="white-space:nowrap;font-size:0.8rem;color:var(--text-muted);">' + dateStr + '</td>\
            <td><strong>' + escapeHtml(item.name || 'Anonymous') + '</strong></td>\
            <td><span class="badge badge-info">' + escapeHtml(item.role || 'Visitor') + '</span></td>\
            <td>' + escapeHtml(item.contact || '-') + '</td>\
            <td style="max-width:260px;">' + escapeHtml(snippet) + '</td>\
            <td style="text-align:right;">\
              <button class="btn btn-sm btn-secondary" onclick="window.AdminModules.inquiries.viewDetails(\'' + escapeHtml(item.id) + '\')">View</button>\
              <button class="btn btn-sm btn-danger" onclick="window.AdminModules.inquiries.deleteFeedback(\'' + escapeHtml(item.id) + '\')">Delete</button>\
            </td>\
          </tr>';
        }).join('') + '</tbody></table>';

    if (pagEl) {
      var self = this;
      pagEl.innerHTML = '<span style="font-size:0.84rem;color:var(--text-muted);">Page ' + this.page + ' of ' + this.totalPages + ' (' + (res.total || 0) + ' total)</span>' +
        '<div style="display:flex;gap:8px;"><button class="btn btn-sm btn-secondary" id="prev-page-btn" ' + (this.page <= 1 ? 'disabled' : '') + '>Previous</button><button class="btn btn-sm btn-secondary" id="next-page-btn" ' + (this.page >= this.totalPages ? 'disabled' : '') + '>Next</button></div>';
      document.getElementById('prev-page-btn').onclick = function() { if (self.page > 1) { self.page--; self.loadFeedback(); } };
      document.getElementById('next-page-btn').onclick = function() { if (self.page < self.totalPages) { self.page++; self.loadFeedback(); } };
    }
  },

  deleteFeedback: async function(id) {
    if (!confirm('Delete this feedback message?')) return;
    await window.AdminAPI.del('/api/admin/inquiries', { id: id });
    window.AdminAPI.showToast('Feedback deleted', 'info');
    this.loadFeedback();
  },

  viewDetails: function(id) {
    var item = this.data.find(function(i) { return i.id === id; });
    if (!item) return;
    var modal = document.getElementById('inquiry-modal');
    modal.innerHTML = '\
      <div class="modal">\
        <div class="modal-header"><h2>Feedback Details</h2><button type="button" class="modal-close-btn" id="close-inq-modal-btn">&times;</button></div>\
        <div class="modal-body">\
          <p><strong>Sender:</strong> ' + escapeHtml(item.name || 'Anonymous') + ' (' + escapeHtml(item.role || 'Visitor') + ')</p>\
          <p style="margin-top:8px;"><strong>Contact:</strong> ' + escapeHtml(item.contact || 'None') + '</p>\
          <div style="margin-top:14px;background:var(--bg-main);padding:14px;border-radius:8px;white-space:pre-wrap;">' + escapeHtml(item.message || '') + '</div>\
          <div class="modal-footer"><button type="button" id="dismiss-inq-btn" class="btn btn-secondary">Close</button></div>\
        </div>\
      </div>';
    modal.classList.remove('hidden');
    var close = function() { modal.classList.add('hidden'); };
    document.getElementById('close-inq-modal-btn').onclick = close;
    document.getElementById('dismiss-inq-btn').onclick = close;
  },

  exportCSV: function() {
    var rowsSource = this.tab === 'admissions' ? this.admissions : this.data;
    if (!rowsSource || !rowsSource.length) {
      window.AdminAPI.showToast('Nothing to export', 'info');
      return;
    }
    var headers = this.tab === 'admissions'
      ? ['Reference', 'Student', 'Class', 'Father', 'Phone', 'Status', 'Submitted']
      : ['ID', 'Date', 'Name', 'Role', 'Contact', 'Message'];
    var rows = rowsSource.map(function(item) {
      var cols = item.studentName
        ? [item.id, item.studentName, item.targetClass, item.fatherName, item.phone, item.status, item.submittedAt]
        : [item.id, item.created_at, item.name, item.role, item.contact, item.message];
      return cols.map(function(v) { return '"' + String(v || '').replace(/"/g, '""') + '"'; }).join(',');
    });
    var url = encodeURI('data:text/csv;charset=utf-8,' + [headers.join(','), ...rows].join('\n'));
    var a = document.createElement('a');
    a.href = url;
    a.download = 'tgmsshankarapatnam_' + this.tab + '_' + new Date().toISOString().split('T')[0] + '.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
};
