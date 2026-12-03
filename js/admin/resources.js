// resources.js — Unified Manager for Facilities, Activities, Innovation, GOs, Downloads, Home Links & Admission Seats
window.AdminModules = window.AdminModules || {};
window.AdminModules.resources = {
  state: null,

  render: async function() {
    var view = document.getElementById('admin-view');
    view.innerHTML = '\
      <div class="section-header" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:14px;">\
        <div>\
          <h1>School Sections, GOs &amp; Admission Seats</h1>\
          <p>Manage Facilities, Co-curricular, Extra-curricular, Innovation, Government Orders, Downloads, Home Banner Links, and Seat Capacity.</p>\
        </div>\
        <button type="button" id="save-all-resources-btn" class="btn btn-primary-dash">Save &amp; Publish All Sections</button>\
      </div>\
      <div id="resources-editor-root" class="card"><p class="text-center" style="padding:24px;">Loading school sections...</p></div>';

    var res = await window.AdminAPI.get('/api/admin/resources');
    this.state = (res && res.data) || {
      facilities: [], cocurricular: [], extracurricular: [], innovation: [],
      govtOrders: [], downloads: [], homeBannerLinks: [],
      seatsConfig: { college: [['MPC', 40], ['BiPC', 40], ['CEC', 40], ['ACE', 40]], school: [['Class 6', 100], ['Class 7', 100], ['Class 8', 100], ['Class 9', 100], ['Class 10', 100]] },
      showAdmissionSeats: true
    };
    this.renderEditor();

    var self = this;
    document.getElementById('save-all-resources-btn').onclick = function() { self.saveAll(); };
  },

  renderEditor: function() {
    var root = document.getElementById('resources-editor-root');
    if (!root || !this.state) return;

    var sections = [
      { key: 'facilities', label: 'Campus Facilities (About Us)', fields: [['title', 'Facility Name'], ['text', 'Description'], ['photo', 'Photo URL']] },
      { key: 'cocurricular', label: 'Co-Curricular Activities', fields: [['title', 'Activity Title'], ['text', 'Description'], ['photo', 'Photo URL']] },
      { key: 'extracurricular', label: 'Extra-Curricular Activities', fields: [['title', 'Activity Title'], ['text', 'Description'], ['photo', 'Photo URL']] },
      { key: 'innovation', label: 'Student & Teacher Innovation', fields: [['subject', 'Subject'], ['title', 'Project Title'], ['text', 'Description'], ['photo', 'Photo URL']] },
      { key: 'govtOrders', label: 'Government Orders (GOs)', fields: [['title', 'Order Title'], ['ref', 'Reference No.'], ['date', 'Date'], ['url', 'HTTPS Document URL']] },
      { key: 'downloads', label: 'School Downloads', fields: [['title', 'Document Title'], ['ref', 'Category / Ref'], ['url', 'HTTPS Document URL']] }
    ];

    var html = '<div style="display:flex;flex-direction:column;gap:24px;">';

    // Admission Seats Config
    html += '<div style="padding:18px;border:1px solid var(--border-color);border-radius:12px;background:var(--bg-main);">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;">' +
      '<h3 style="font-size:1rem;">Admission Seats Configuration</h3>' +
      '<label style="display:flex;align-items:center;gap:8px;font-weight:600;font-size:0.86rem;cursor:pointer;"><input type="checkbox" id="res-show-seats" ' + (this.state.showAdmissionSeats ? 'checked' : '') + '> Show Seat Availability on Home Page</label>' +
      '</div>' +
      '<div class="form-row">' +
      '<div><h4 style="font-size:0.86rem;margin-bottom:8px;">Junior College Courses</h4><div id="seats-college-list"></div><button type="button" class="btn btn-sm btn-secondary" onclick="window.AdminModules.resources.addSeat(\'college\')">+ Add Course</button></div>' +
      '<div><h4 style="font-size:0.86rem;margin-bottom:8px;">School Classes</h4><div id="seats-school-list"></div><button type="button" class="btn btn-sm btn-secondary" onclick="window.AdminModules.resources.addSeat(\'school\')">+ Add Class</button></div>' +
      '</div></div>';

    // Section Lists
    var self = this;
    sections.forEach(function(sec) {
      var list = Array.isArray(self.state[sec.key]) ? self.state[sec.key] : [];
      html += '<div style="padding:18px;border:1px solid var(--border-color);border-radius:12px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">' +
        '<h3 style="font-size:1rem;">' + sec.label + ' (' + list.length + ')</h3>' +
        '<button type="button" class="btn btn-sm btn-secondary" onclick="window.AdminModules.resources.addItem(\'' + sec.key + '\')">+ Add Entry</button>' +
        '</div>' +
        '<div id="sec-list-' + sec.key + '" style="display:flex;flex-direction:column;gap:10px;">';

      if (!list.length) {
        html += '<p class="text-muted" style="font-size:0.85rem;">No entries added yet.</p>';
      } else {
        list.forEach(function(item, idx) {
          html += '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr)) auto;gap:8px;align-items:center;padding:10px;background:var(--bg-main);border-radius:8px;">';
          sec.fields.forEach(function(f) {
            html += '<input type="text" placeholder="' + f[1] + '" value="' + String(item[f[0]] || '').replace(/[&<>"']/g, escapeHtmlChar) + '" oninput="window.AdminModules.resources.updateItem(\'' + sec.key + '\',' + idx + ',\'' + f[0] + '\',this.value)" style="padding:8px 10px;border:1px solid var(--border-color);border-radius:6px;background:#fff;font-size:0.85rem;">';
          });
          html += '<button type="button" class="btn btn-sm btn-danger" onclick="window.AdminModules.resources.removeItem(\'' + sec.key + '\',' + idx + ')">Remove</button></div>';
        });
      }
      html += '</div></div>';
    });

    html += '</div>';
    root.innerHTML = html;
    this.renderSeats();
  },

  renderSeats: function() {
    var self = this;
    ['college', 'school'].forEach(function(groupKey) {
      var host = document.getElementById('seats-' + groupKey + '-list');
      if (!host) return;
      var rows = (self.state.seatsConfig && self.state.seatsConfig[groupKey]) || [];
      host.innerHTML = rows.map(function(r, idx) {
        return '<div style="display:flex;gap:8px;margin-bottom:8px;">' +
          '<input type="text" value="' + String(r[0]).replace(/[&<>"']/g, escapeHtmlChar) + '" placeholder="Name" oninput="window.AdminModules.resources.updateSeat(\'' + groupKey + '\',' + idx + ',0,this.value)" style="flex:1;padding:7px 10px;border:1px solid var(--border-color);border-radius:6px;">' +
          '<input type="number" min="0" value="' + (Number(r[1]) || 0) + '" placeholder="Seats" oninput="window.AdminModules.resources.updateSeat(\'' + groupKey + '\',' + idx + ',1,this.value)" style="width:90px;padding:7px 10px;border:1px solid var(--border-color);border-radius:6px;">' +
          '<button type="button" class="btn btn-sm btn-danger" onclick="window.AdminModules.resources.removeSeat(\'' + groupKey + '\',' + idx + ')">X</button>' +
          '</div>';
      }).join('');
    });
  },

  addItem: function(key) {
    this.state[key] = this.state[key] || [];
    this.state[key].push({ title: '', text: '' });
    this.renderEditor();
  },
  updateItem: function(key, idx, field, val) {
    if (this.state[key] && this.state[key][idx]) this.state[key][idx][field] = val;
  },
  removeItem: function(key, idx) {
    this.state[key].splice(idx, 1);
    this.renderEditor();
  },
  addSeat: function(groupKey) {
    this.state.seatsConfig[groupKey] = this.state.seatsConfig[groupKey] || [];
    this.state.seatsConfig[groupKey].push(['New', 40]);
    this.renderSeats();
  },
  updateSeat: function(groupKey, idx, col, val) {
    if (this.state.seatsConfig[groupKey] && this.state.seatsConfig[groupKey][idx]) {
      this.state.seatsConfig[groupKey][idx][col] = col === 1 ? (Number(val) || 0) : val;
    }
  },
  removeSeat: function(groupKey, idx) {
    this.state.seatsConfig[groupKey].splice(idx, 1);
    this.renderSeats();
  },

  saveAll: async function() {
    var btn = document.getElementById('save-all-resources-btn');
    var showBox = document.getElementById('res-show-seats');
    if (showBox) this.state.showAdmissionSeats = showBox.checked;
    if (btn) { btn.disabled = true; btn.textContent = 'Saving...'; }

    try {
      var res = await window.AdminAPI.put('/api/admin/resources', this.state);
      if (res && res.success) {
        window.AdminAPI.showToast('All school sections and seat settings published!', 'success');
        window.AdminAPI.broadcastUpdate(this.state);
      } else {
        window.AdminAPI.showToast(res?.error || 'Save failed', 'error');
      }
    } catch (err) {
      window.AdminAPI.showToast('Error: ' + err.message, 'error');
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = 'Save & Publish All Sections'; }
    }
  }
};
