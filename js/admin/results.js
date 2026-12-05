// results.js — Board Examination Results & Academic Milestones Editor
window.AdminModules = window.AdminModules || {};
window.AdminModules.results = {
  state: null,

  render: async function() {
    var view = document.getElementById('admin-view');
    view.innerHTML = '\
      <div class="section-header" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:14px;">\
        <div>\
          <h1>Board Examination Results</h1>\
          <p>Edit SSC &amp; Intermediate pass highlights, year-wise examination tables, and mentorship notes displayed on the Results page.</p>\
        </div>\
        <button type="button" id="save-results-btn" class="btn btn-primary-dash">Save &amp; Publish Results</button>\
      </div>\
      <div id="results-editor-root" class="card"><p class="text-center" style="padding:24px;">Loading results...</p></div>';

    var res = await window.AdminAPI.get('/api/admin/results');
    this.state = (res && res.data) || {
      title: 'Board Examination Results & Academic Milestones',
      subtitle: 'Consistent pass percentages and competitive readiness across SSC and Intermediate examinations.',
      metrics: [
        { label: 'SSC Pass Track Record', value: '100%' },
        { label: 'Intermediate Pass Rate', value: '95%+' },
        { label: 'Highest SSC GPA', value: '9.8 GPA' },
        { label: 'Competitive Mentorship', value: 'EAPCET / NEET' }
      ],
      methodologyTitle: 'Academic Mentorship Methodology',
      methodologyText: 'Weekly slip tests, supervised evening study hours, remedial support classes, and model Board examination practice papers ensure steady progress for every student at Telangana Model School & Junior College, Shankarapatnam.',
      yearWise: []
    };

    this.renderForm();
    var self = this;
    document.getElementById('save-results-btn').onclick = function() { self.save(); };
  },

  renderForm: function() {
    var root = document.getElementById('results-editor-root');
    if (!root || !this.state) return;
    var s = this.state;

    var html = '<div style="display:flex;flex-direction:column;gap:22px;">';

    html += '<div class="form-row">' +
      '<div class="form-group-dash"><label for="res-title">Page Heading</label><input type="text" id="res-title" value="' + String(s.title || '').replace(/[&<>"']/g, escapeHtmlChar) + '"></div>' +
      '<div class="form-group-dash"><label for="res-subtitle">Page Subtitle</label><input type="text" id="res-subtitle" value="' + String(s.subtitle || '').replace(/[&<>"']/g, escapeHtmlChar) + '"></div>' +
      '</div>';

    // Key Metric Cards
    html += '<div style="padding:18px;border:1px solid var(--border-color);border-radius:12px;">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">' +
      '<h3 style="font-size:1rem;">Highlight Metric Cards (' + (s.metrics || []).length + ')</h3>' +
      '<button type="button" class="btn btn-sm btn-secondary" onclick="window.AdminModules.results.addMetric()">+ Add Metric</button>' +
      '</div><div style="display:flex;flex-direction:column;gap:8px;">';

    (s.metrics || []).forEach(function(m, idx) {
      html += '<div style="display:grid;grid-template-columns:1fr 1fr auto;gap:8px;align-items:center;">' +
        '<input type="text" placeholder="Label (e.g. SSC Pass Track Record)" value="' + String(m.label || '').replace(/[&<>"']/g, escapeHtmlChar) + '" oninput="window.AdminModules.results.updateMetric(' + idx + ',\'label\',this.value)" style="padding:8px 10px;border:1px solid var(--border-color);border-radius:6px;">' +
        '<input type="text" placeholder="Value (e.g. 100%)" value="' + String(m.value || '').replace(/[&<>"']/g, escapeHtmlChar) + '" oninput="window.AdminModules.results.updateMetric(' + idx + ',\'value\',this.value)" style="padding:8px 10px;border:1px solid var(--border-color);border-radius:6px;">' +
        '<button type="button" class="btn btn-sm btn-danger" onclick="window.AdminModules.results.removeMetric(' + idx + ')">Remove</button>' +
        '</div>';
    });
    html += '</div></div>';

    // Year-wise Table
    html += '<div style="padding:18px;border:1px solid var(--border-color);border-radius:12px;">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">' +
      '<h3 style="font-size:1rem;">Year-Wise Board Result Records (' + (s.yearWise || []).length + ')</h3>' +
      '<button type="button" class="btn btn-sm btn-secondary" onclick="window.AdminModules.results.addRow()">+ Add Exam Row</button>' +
      '</div><div style="display:flex;flex-direction:column;gap:8px;">';

    if (!(s.yearWise || []).length) {
      html += '<p class="text-muted" style="font-size:0.85rem;">No year-wise rows yet. Click "+ Add Exam Row" to publish SSC or Intermediate annual tables.</p>';
    } else {
      (s.yearWise || []).forEach(function(row, idx) {
        html += '<div class="results-year-row" style="display:grid;grid-template-columns:repeat(6, minmax(0,1fr)) auto;gap:8px;align-items:center;padding:12px;background:var(--bg-raised, #F2F2F4);border-radius:8px;">' +
          '<input type="text" placeholder="Year (2025–26)" value="' + String(row.year || '').replace(/[&<>"']/g, escapeHtmlChar) + '" oninput="window.AdminModules.results.updateRow(' + idx + ',\'year\',this.value)" style="padding:7px 9px;border:1px solid var(--border-color);border-radius:6px;background:#fff;font-size:0.84rem;">' +
          '<input type="text" placeholder="Exam (SSC / IPE)" value="' + String(row.exam || '').replace(/[&<>"']/g, escapeHtmlChar) + '" oninput="window.AdminModules.results.updateRow(' + idx + ',\'exam\',this.value)" style="padding:7px 9px;border:1px solid var(--border-color);border-radius:6px;background:#fff;font-size:0.84rem;">' +
          '<input type="text" placeholder="Appeared" value="' + String(row.appeared || '').replace(/[&<>"']/g, escapeHtmlChar) + '" oninput="window.AdminModules.results.updateRow(' + idx + ',\'appeared\',this.value)" style="padding:7px 9px;border:1px solid var(--border-color);border-radius:6px;background:#fff;font-size:0.84rem;">' +
          '<input type="text" placeholder="Passed" value="' + String(row.passed || '').replace(/[&<>"']/g, escapeHtmlChar) + '" oninput="window.AdminModules.results.updateRow(' + idx + ',\'passed\',this.value)" style="padding:7px 9px;border:1px solid var(--border-color);border-radius:6px;background:#fff;font-size:0.84rem;">' +
          '<input type="text" placeholder="Pass %" value="' + String(row.passPct || '').replace(/[&<>"']/g, escapeHtmlChar) + '" oninput="window.AdminModules.results.updateRow(' + idx + ',\'passPct\',this.value)" style="padding:7px 9px;border:1px solid var(--border-color);border-radius:6px;background:#fff;font-size:0.84rem;">' +
          '<input type="text" placeholder="Top Score" value="' + String(row.topScore || '').replace(/[&<>"']/g, escapeHtmlChar) + '" oninput="window.AdminModules.results.updateRow(' + idx + ',\'topScore\',this.value)" style="padding:7px 9px;border:1px solid var(--border-color);border-radius:6px;background:#fff;font-size:0.84rem;">' +
          '<button type="button" class="btn btn-sm btn-danger" onclick="window.AdminModules.results.removeRow(' + idx + ')">Remove</button>' +
          '</div>';
      });
    }
    html += '</div></div>';

    // Methodology
    html += '<div style="padding:18px;border:1px solid var(--border-color);border-radius:12px;background:var(--bg-main);">' +
      '<div class="form-group-dash"><label for="res-meth-title">Methodology Heading</label><input type="text" id="res-meth-title" value="' + String(s.methodologyTitle || '').replace(/[&<>"']/g, escapeHtmlChar) + '"></div>' +
      '<div class="form-group-dash" style="margin-bottom:0;"><label for="res-meth-text">Methodology Description</label><textarea id="res-meth-text" rows="3">' + String(s.methodologyText || '').replace(/[&<>"']/g, escapeHtmlChar) + '</textarea></div>' +
      '</div>';

    html += '</div>';
    root.innerHTML = html;
  },

  addMetric: function() {
    this.state.metrics = this.state.metrics || [];
    this.state.metrics.push({ label: '', value: '' });
    this.renderForm();
  },
  updateMetric: function(idx, field, val) {
    if (this.state.metrics[idx]) this.state.metrics[idx][field] = val;
  },
  removeMetric: function(idx) {
    this.state.metrics.splice(idx, 1);
    this.renderForm();
  },
  addRow: function() {
    this.state.yearWise = this.state.yearWise || [];
    this.state.yearWise.push({ year: '2025–26', exam: 'SSC (Class X)', appeared: '', passed: '', passPct: '', topScore: '' });
    this.renderForm();
  },
  updateRow: function(idx, field, val) {
    if (this.state.yearWise[idx]) this.state.yearWise[idx][field] = val;
  },
  removeRow: function(idx) {
    this.state.yearWise.splice(idx, 1);
    this.renderForm();
  },

  save: async function() {
    var btn = document.getElementById('save-results-btn');
    this.state.title = document.getElementById('res-title').value.trim();
    this.state.subtitle = document.getElementById('res-subtitle').value.trim();
    this.state.methodologyTitle = document.getElementById('res-meth-title').value.trim();
    this.state.methodologyText = document.getElementById('res-meth-text').value.trim();

    if (btn) { btn.disabled = true; btn.textContent = 'Saving...'; }
    try {
      var res = await window.AdminAPI.put('/api/admin/results', this.state);
      if (res && res.success) {
        window.AdminAPI.showToast('Board examination results updated live!', 'success');
        window.AdminAPI.broadcastUpdate({ results: res.data });
      } else {
        window.AdminAPI.showToast(res?.error || 'Failed to save results', 'error');
      }
    } catch (err) {
      window.AdminAPI.showToast('Error: ' + err.message, 'error');
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = 'Save & Publish Results'; }
    }
  }
};
