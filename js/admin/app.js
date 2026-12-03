// app.js — Main Admin Portal App Controller for Tgmsshankarapatnam
window.AdminApp = {
  currentSection: 'dashboard',

  init: function() {
    this.bindEvents();
    window.AdminAuth.initLoginForm();
    this.checkAuthAndStart();
  },

  checkAuthAndStart: async function() {
    var authed = await window.AdminAuth.checkSession();
    if (authed) {
      this.navigate('dashboard');
    }
  },

  bindEvents: function() {
    var self = this;
    document.querySelectorAll('.sidebar-nav a[data-section]').forEach(function(link) {
      link.addEventListener('click', function(e) {
        e.preventDefault();
        var sec = link.getAttribute('data-section');
        if (sec) self.navigate(sec);
      });
    });

    var toggleBtn = document.getElementById('sidebar-toggle');
    var sidebar = document.getElementById('sidebar');
    if (toggleBtn && sidebar) {
      // Tap-outside overlay for the slide-in sidebar on small screens.
      var overlay = document.createElement('div');
      overlay.className = 'sidebar-overlay';
      sidebar.insertAdjacentElement('afterend', overlay);
      var closeSidebar = function() {
        sidebar.classList.remove('open');
        toggleBtn.setAttribute('aria-expanded', 'false');
      };
      overlay.addEventListener('click', closeSidebar);
      document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && sidebar.classList.contains('open')) closeSidebar();
      });
      toggleBtn.addEventListener('click', function() {
        var open = sidebar.classList.toggle('open');
        toggleBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    }

    var logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', function() {
        window.AdminAuth.logout();
      });
    }
  },

  navigate: function(section) {
    this.currentSection = section;
    document.querySelectorAll('.sidebar-nav a[data-section]').forEach(function(link) {
      link.classList.toggle('active', link.getAttribute('data-section') === section);
    });

    var topbarTitle = document.getElementById('topbar-title');
    if (topbarTitle) {
      var titles = {
        dashboard: 'Dashboard',
        notices: 'Flash News & Notices',
        faculty: 'Faculty Manager',
        message: 'Principal’s Message & Press Note',
        gallery: 'Campus & School Photo Gallery',
        strength: 'Student Enrolment & Strength',
        results: 'Board Examination Results',
        resources: 'School Sections, GOs & Seats',
        inquiries: 'Admissions & Community Feedback',
        profile: 'School Profile',
        settings: 'Admin Settings'
      };
      topbarTitle.textContent = titles[section] || 'Dashboard';
    }

    var sidebar = document.getElementById('sidebar');
    if (sidebar && sidebar.classList.contains('open')) {
      sidebar.classList.remove('open');
    }

    var mod = window.AdminModules && window.AdminModules[section];
    if (mod && typeof mod.render === 'function') {
      mod.render();
    } else {
      var view = document.getElementById('admin-view');
      if (view) view.innerHTML = '<div class="card text-center" style="padding:40px;"><h3>Section unavailable</h3></div>';
    }
  }
};

document.addEventListener('DOMContentLoaded', function() {
  window.AdminApp.init();
});
