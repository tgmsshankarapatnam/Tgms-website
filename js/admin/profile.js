// profile.js — School Profile Editor for Tgmsshankarapatnam
window.AdminModules = window.AdminModules || {};
window.AdminModules.profile = {
  render: async function() {
    var view = document.getElementById('admin-view');
    view.innerHTML = '\
      <div class="section-header">\
        <h1>School Profile &amp; Identity</h1>\
        <p>Update official school branding, UDISE+/College codes, leadership details, photos, and appearance.</p>\
      </div>\
      <div class="card" id="profile-container">\
        <p class="text-center" style="padding:24px;">Loading profile...</p>\
      </div>';
    await this.loadProfile();
  },

  loadProfile: async function() {
    var res = await window.AdminAPI.get('/api/admin/profile');
    var container = document.getElementById('profile-container');
    if (!container) return;

    var val = (res && res.data && res.data.values) || {};
    var princPhoto = val.principalPhoto || '';
    var campusPhoto = val.campusPhotoUrl || '';

    container.innerHTML = '\
      <form id="profile-form">\
        <h3 style="font-size:1rem;font-weight:700;margin-bottom:14px;color:var(--primary-hover);">Institution Details</h3>\
        <div class="form-row">\
          <div class="form-group-dash">\
            <label for="prof-name">Institution Name (English)</label>\
            <input type="text" id="prof-name" value="' + (val.name || 'Telangana Model School & Junior College, Shankarapatnam').replace(/[&<>"']/g, escapeHtmlChar) + '" />\
          </div>\
          <div class="form-group-dash">\
            <label for="prof-telugu">Telugu Name</label>\
            <input type="text" id="prof-telugu" value="' + (val.teluguName || 'తెలంగాణ మోడల్ స్కూల్ & జూనియర్ కళాశాల, శంకరపట్నం').replace(/[&<>"']/g, escapeHtmlChar) + '" />\
          </div>\
        </div>\
        <div class="form-row">\
          <div class="form-group-dash">\
            <label for="prof-udise">UDISE+ Code</label>\
            <input type="text" id="prof-udise" value="' + (val.udise || '36131201320').replace(/[&<>"']/g, escapeHtmlChar) + '" />\
          </div>\
          <div class="form-group-dash">\
            <label for="prof-college">College Code</label>\
            <input type="text" id="prof-college" value="' + (val.collegeCode || '35021').replace(/[&<>"']/g, escapeHtmlChar) + '" />\
          </div>\
        </div>\
        <div class="form-row">\
          <div class="form-group-dash">\
            <label for="prof-welcome-title">Hero Welcome Headline</label>\
            <input type="text" id="prof-welcome-title" value="' + (val.welcomeTitle || 'Shankarapatnam').replace(/[&<>"']/g, escapeHtmlChar) + '" />\
          </div>\
          <div class="form-group-dash">\
            <label for="prof-youtube">Campus YouTube Video URL (Optional)</label>\
            <input type="url" id="prof-youtube" value="' + (val.youtubeUrl || '').replace(/[&<>"']/g, escapeHtmlChar) + '" placeholder="https://www.youtube.com/watch?v=..." />\
          </div>\
        </div>\
        <div class="form-group-dash">\
          <label for="prof-welcome-desc">Hero Introduction Summary</label>\
          <textarea id="prof-welcome-desc" rows="2">' + (val.welcomeDescription || '').replace(/[&<>"']/g, escapeHtmlChar) + '</textarea>\
        </div>\
        <h3 style="font-size:1rem;font-weight:700;margin:22px 0 14px;color:var(--primary-hover);">Leadership &amp; Principal</h3>\
        <div class="form-row">\
          <div class="form-group-dash">\
            <label for="prof-principal">Principal (FAC) Name</label>\
            <input type="text" id="prof-principal" value="' + (val.principal || '').replace(/[&<>"']/g, escapeHtmlChar) + '" placeholder="Principal Name" />\
          </div>\
          <div class="form-group-dash">\
            <label for="prof-qualification">Principal Qualification</label>\
            <input type="text" id="prof-qualification" value="' + (val.principalQualification || '').replace(/[&<>"']/g, escapeHtmlChar) + '" placeholder="e.g. M.Sc., B.Ed." />\
          </div>\
        </div>\
        <div class="form-row">\
          <div class="form-group-dash">\
            <label for="prof-principal-photo-file">Principal Official Photograph</label>\
            <input type="file" id="prof-principal-photo-file" accept="image/*" />\
            <input type="hidden" id="prof-principal-photo" value="' + princPhoto.replace(/[&<>"']/g, escapeHtmlChar) + '" />\
          </div>\
          <div style="display:flex;align-items:center;gap:12px;">\
            <img id="princ-photo-preview" src="' + (princPhoto || '/images/default-avatar.svg') + '" alt="Principal Photo" style="width:60px;height:72px;object-fit:cover;border-radius:8px;border:1px solid var(--border-color);" onerror="this.src=\'/images/default-avatar.svg\'" />\
            <small class="text-muted">Displayed across website</small>\
          </div>\
        </div>\
        <h3 style="font-size:1rem;font-weight:700;margin:22px 0 14px;color:var(--primary-hover);">Contact &amp; Location</h3>\
        <div class="form-row">\
          <div class="form-group-dash">\
            <label for="prof-email">School Office Email</label>\
            <input type="email" id="prof-email" value="' + (val.email || 'tgmsshankarapatnam@gmail.com').replace(/[&<>"']/g, escapeHtmlChar) + '" />\
          </div>\
          <div class="form-group-dash">\
            <label for="prof-phone">Contact Phone</label>\
            <input type="text" id="prof-phone" value="' + (val.phone || '').replace(/[&<>"']/g, escapeHtmlChar) + '" placeholder="School office phone" />\
          </div>\
        </div>\
        <div class="form-row">\
          <div class="form-group-dash">\
            <label for="prof-address">Address &amp; Mandal</label>\
            <input type="text" id="prof-address" value="' + (val.address || 'Shankarapatnam (Village & Mandal), Karimnagar Dist.').replace(/[&<>"']/g, escapeHtmlChar) + '" />\
          </div>\
          <div class="form-group-dash">\
            <label for="prof-pincode">Postal PIN Code</label>\
            <input type="text" id="prof-pincode" value="' + (val.pinCode || '505490').replace(/[&<>"']/g, escapeHtmlChar) + '" />\
          </div>\
        </div>\
        <div class="form-row" style="margin-top:10px;">\
          <div class="form-group-dash">\
            <label for="prof-campus-photo-file">Campus Hero Banner Photo</label>\
            <input type="file" id="prof-campus-photo-file" accept="image/*" />\
            <input type="hidden" id="prof-campus-photo" value="' + campusPhoto.replace(/[&<>"']/g, escapeHtmlChar) + '" />\
          </div>\
          <div style="display:flex;align-items:center;gap:12px;">\
            <img id="campus-photo-preview" src="' + (campusPhoto || '/images/telangana-emblem-trimmed.svg') + '" alt="Campus Photo" style="width:100px;height:56px;object-fit:contain;border-radius:8px;border:1px solid var(--border-color);background:var(--bg-raised);" />\
            <small class="text-muted">Hero campus photograph</small>\
          </div>\
        </div>\
        <div style="display:flex;align-items:center;gap:10px;margin-top:12px;">\
          <input type="checkbox" id="prof-admission-seats" ' + (val.showAdmissionSeats !== false ? 'checked' : '') + ' style="width:18px;height:18px;" />\
          <label for="prof-admission-seats" style="margin:0;cursor:pointer;font-weight:600;">Display Admission Seat Availability Matrix on Homepage</label>\
        </div>\
        <div style="display:flex;justify-content:flex-end;margin-top:24px;">\
          <button type="submit" id="save-profile-btn" class="btn btn-primary-dash">Save School Profile</button>\
        </div>\
      </form>';

    var princFileInput = document.getElementById('prof-principal-photo-file');
    if (princFileInput) {
      princFileInput.onchange = async function(e) {
        var file = e.target.files[0];
        if (!file) return;
        if (window.AdminCropper && typeof window.AdminCropper.crop === 'function') {
          var cropped = await window.AdminCropper.crop(file, { title: 'Crop Principal Photo', defaultAspect: '1:1' });
          if (!cropped) { princFileInput.value = ''; return; }
          file = cropped;
          princFileInput._croppedFile = cropped;
        }
        var reader = new FileReader();
        reader.onload = function(evt) { document.getElementById('princ-photo-preview').src = evt.target.result; };
        reader.readAsDataURL(file);
      };
    }

    var campusFileInput = document.getElementById('prof-campus-photo-file');
    if (campusFileInput) {
      campusFileInput.onchange = async function(e) {
        var file = e.target.files[0];
        if (!file) return;
        if (window.AdminCropper && typeof window.AdminCropper.crop === 'function') {
          var cropped = await window.AdminCropper.crop(file, { title: 'Crop Campus Photo', defaultAspect: '16:9' });
          if (!cropped) { campusFileInput.value = ''; return; }
          file = cropped;
          campusFileInput._croppedFile = cropped;
        }
        var reader = new FileReader();
        reader.onload = function(evt) { document.getElementById('campus-photo-preview').src = evt.target.result; };
        reader.readAsDataURL(file);
      };
    }

    document.getElementById('profile-form').onsubmit = async function(e) {
      e.preventDefault();
      var btn = document.getElementById('save-profile-btn');
      btn.disabled = true;
      btn.textContent = 'Saving...';

      var princPhotoUrl = document.getElementById('prof-principal-photo').value;
      var princFile = (princFileInput && princFileInput._croppedFile) || (princFileInput && princFileInput.files[0]);
      if (princFile) {
        try {
          var upRes = await window.AdminAPI.uploadImage(princFile, 'faculty');
          if (upRes && upRes.url) princPhotoUrl = upRes.url;
        } catch {}
      }

      var campusPhotoUrl = document.getElementById('prof-campus-photo').value;
      var campusFile = (campusFileInput && campusFileInput._croppedFile) || (campusFileInput && campusFileInput.files[0]);
      if (campusFile) {
        try {
          var upCampRes = await window.AdminAPI.uploadImage(campusFile, 'campus');
          if (upCampRes && upCampRes.url) campusPhotoUrl = upCampRes.url;
        } catch {}
      }

      var payload = {
        name: document.getElementById('prof-name').value.trim(),
        teluguName: document.getElementById('prof-telugu').value.trim(),
        udise: document.getElementById('prof-udise').value.trim(),
        collegeCode: document.getElementById('prof-college').value.trim(),
        welcomeTitle: document.getElementById('prof-welcome-title').value.trim(),
        welcomeDescription: document.getElementById('prof-welcome-desc').value.trim(),
        youtubeUrl: document.getElementById('prof-youtube').value.trim(),
        principal: document.getElementById('prof-principal').value.trim(),
        principalQualification: document.getElementById('prof-qualification').value.trim(),
        principalPhoto: princPhotoUrl,
        campusPhotoUrl: campusPhotoUrl,
        showAdmissionSeats: document.getElementById('prof-admission-seats').checked,
        email: document.getElementById('prof-email').value.trim(),
        phone: document.getElementById('prof-phone').value.trim(),
        address: document.getElementById('prof-address').value.trim(),
        pinCode: document.getElementById('prof-pincode').value.trim()
      };

      try {
        var res = await window.AdminAPI.put('/api/admin/profile', payload);
        btn.disabled = false;
        btn.textContent = 'Save School Profile';
        if (res && res.data) {
          window.AdminAPI.showToast('School profile updated live!', 'success');
          window.AdminAPI.broadcastUpdate({
            settings: {
              schoolTitle: payload.name,
              teluguTitle: payload.teluguName,
              welcomeTitle: payload.welcomeTitle,
              welcomeDescription: payload.welcomeDescription,
              youtubeUrl: payload.youtubeUrl
            },
            name: payload.name,
            teluguName: payload.teluguName,
            udiseCode: payload.udise,
            collegeCode: payload.collegeCode,
            principal: {
              name: payload.principal,
              designation: 'Principal FAC',
              qualification: payload.principalQualification,
              email: payload.email,
              phone: payload.phone
            },
            principalPhoto: payload.principalPhoto,
            campusPhotoUrl: payload.campusPhotoUrl,
            showAdmissionSeats: payload.showAdmissionSeats,
            address: payload.address
          });
        } else {
          window.AdminAPI.showToast(res?.error || 'Failed to update profile', 'error');
        }
      } catch (err) {
        btn.disabled = false;
        btn.textContent = 'Save School Profile';
        window.AdminAPI.showToast('Error: ' + err.message, 'error');
      }
    };
  }
};
