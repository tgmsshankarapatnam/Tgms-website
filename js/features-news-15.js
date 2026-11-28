var SOMARAM_DEFAULT_DATA = window.SOMARAM_DEFAULT_DATA || {"principal":{"name":"Dr.Bandari Sampath Kumar","email":"tgmssomaram.knr@gmail.com","phone":"08727-285222","designation":"Principal FAC","qualification":"Phd in chemistry, B.Ed."},"address":"Somaram (Village), Saidapur Mandal, Karimnagar District, Telangana – 505490","faculty":[["Dr.Bandari Sampath Kumar","Principal FAC / Chemistry","Phd in chemistry, B.Ed."],["B.Kumar","Vice principal / Botany","M.Sc., B.Ed."],["Bandi Saidulu","PGT Botany / Botany","M.Sc., B.Ed., SET"],["Kondeti Saidulu","PGT English / English","M.A., B.Ed."]],"guest":[],"vocational":[],"support":[],"gallery":[],"mapUrl":"https://www.google.com/maps/place/ts+model+school/@18.2498415,79.3079699,317m/data=!3m1!1e3!4m6!3m5!1s0x3bcccc3eea908e6f:0x975da503039b7792!8m2!3d18.2502128!4d79.3085728!16s%2Fg%2F11fzt5vb17?entry=ttu&g_ep=EgoyMDI2MTEyMy4wIKXMDSoASAFQAw%3D%3D","coordinates":{"lat":18.2502128,"lng":79.3085728},"notices":[],"downloads":[],"calendarFeedUrl":"https://calendar.google.com/calendar/ical/9b6bd89b931449c6dab271ec3d5ec995dbb2a8235139220258a8161a39805386%40group.calendar.google.com/public/basic.ics","udiseCode":"36131100206","collegeCode":"15124","showAdmissionSeats":false,"settings":{"schoolTitle":"Telangana Model School & Junior College, Somaram","teluguTitle":"తెలంగాణ మోడల్ స్కూల్ & జూనియర్ కళాశాల, సోమారం","authority":"School Education Department, Govt. of Telangana","welcomeTitle":"Welcome to TGMS Somaram","welcomeDescription":"A place to learn, explore and grow. Discover school information, educational resources and opportunities to connect with our learning community.","gradientStart":"#fff0df","gradientEnd":"#ff983f","youtubeUrl":""},"flashNews":[],"facultyList":[{"id":"9a47356c-ef35-4df0-b472-d12bdc574277","name":"Dr.Bandari Sampath Kumar","designation":"Principal FAC","subject":"Chemistry","qualification":"Phd in chemistry, B.Ed.","photo_url":"https://xnhwikekashrkjivimdb.supabase.co/storage/v1/object/public/school-media/faculty/1794656715779-1.dr-b-sampath-kumar.jpeg","order_index":0,"is_active":true},{"id":"60b5d262-af6e-4961-b65b-5b2d40d146d7","name":"B.Kumar","designation":"Vice principal","subject":"Botany","qualification":"M.Sc., B.Ed.","photo_url":"https://xnhwikekashrkjivimdb.supabase.co/storage/v1/object/public/school-media/faculty/1794656968120-7.-ch-mahender.jpeg","order_index":1,"is_active":true},{"id":"0d58d520-8f19-457e-94dd-09b7ccfa9598","name":"Bandi Saidulu","designation":"PGT Botany","subject":"Botany","qualification":"M.Sc., B.Ed., SET","photo_url":null,"order_index":4,"is_active":true},{"id":"a8140954-2c86-4f05-9563-196001e2dcd1","name":"Kondeti Saidulu","designation":"PGT English","subject":"English","qualification":"M.A., B.Ed.","photo_url":null,"order_index":12,"is_active":true}],"staffPhotos":{"Dr.Bandari Sampath Kumar":"https://xnhwikekashrkjivimdb.supabase.co/storage/v1/object/public/school-media/faculty/1794656715779-1.dr-b-sampath-kumar.jpeg","B.Kumar":"https://xnhwikekashrkjivimdb.supabase.co/storage/v1/object/public/school-media/faculty/1794656968120-7.-ch-mahender.jpeg"},"principalPhoto":"https://xnhwikekashrkjivimdb.supabase.co/storage/v1/object/public/school-media/faculty/1794656715779-1.dr-b-sampath-kumar.jpeg"};
'use strict';
const PROFILE_KEY='tgms_profile_tgms-somaram';
const GOOGLE_CALENDAR_ID='9b6bd89b931449c6dab271ec3d5ec995dbb2a8235139220258a8161a39805386@group.calendar.google.com';
const GOOGLE_CALENDAR_URL='https://calendar.google.com/calendar/embed?src='+encodeURIComponent(GOOGLE_CALENDAR_ID)+'&ctz=Asia%2FKolkata';
let serverValues={},contentRevision=0,adminSignedIn=false,bookList=[],academicEvents=[],newsPaused=false,calendarSourceStatus='Shared academic calendar';
const schoolRender=render;
function safeUrl(value){try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null;}catch{return null;}}
function isoDate(value){if(/^\d{4}-\d{2}-\d{2}$/.test(value))return value;if(/^\d{2}\.\d{2}\.\d{4}$/.test(value))return value.split('.').reverse().join('-');return '';}
function indiaToday(){const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day;}
async function jsonRequest(path,body,method='POST'){const r=await fetch(path,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});let data;try{data=await r.json();}catch{throw Error('Server unavailable. Please try again.');}if(!r.ok){if(r.status===401)adminSignedIn=false;throw Error(data.error||'Unable to save changes.');}return data;}
async function publishSchool(){const next={...serverValues,[PROFILE_KEY]:JSON.stringify(schoolData)};const saved=await jsonRequest('/api/content',{values:next,revision:contentRevision},'PUT');contentRevision=saved.revision;serverValues=next;}
function sectionTitle(sheet,title,description){sheet.replaceChildren(node('h2',title));if(description)sheet.append(node('p',description));}
function renderNews(target){
  if(!target){document.querySelectorAll('.bulletin').forEach(bar=>renderNews(bar));return;}
  const bar=target;
  const isFlash=bar.dataset.newsKind==='flash';
  const isLatest=bar.dataset.newsKind==='latest';
  if(isLatest){
    bar.style.display='none';
    bar.replaceChildren();
    if(bar.parentNode) bar.remove();
    return;
  }
  const validFlash=(Array.isArray(schoolData?.flashNews)?schoolData.flashNews:[]).filter(n=>n&&n.title&&n.title.trim()&&!String(n.id).startsWith('somaram-welcome-'));
  const validNotices=(Array.isArray(schoolData?.notices)?schoolData.notices:[]).filter(n=>n&&n.title&&n.title.trim()&&!String(n.id).startsWith('somaram-welcome-'));
  let items=isFlash?validFlash:(validNotices.length?validNotices:validFlash);

  if(!items.length){
    bar.style.display='none';
    bar.replaceChildren();
    if(bar.parentNode) bar.remove();
    return;
  }

  if(isLatest&&bar.previousElementSibling?.classList.contains('model-flash-news')&&bar.previousElementSibling.style.display!=='none'){
    const prev=validFlash.map(x=>x.title).join('|'),cur=validNotices.map(x=>x.title).join('|');
    if(prev===cur){bar.style.display='none';bar.replaceChildren();return;}
  }

  bar.style.display='flex';
  const paused=bar.dataset.newsPaused==='true';
  bar.replaceChildren(node('b',isFlash?'FLASH NEWS':'LATEST NEWS'));
  bar.setAttribute('aria-label',isFlash?'Flash News':'Latest News');
  const window=node('div',null,'news-window'),track=node('div',null,'news-track');
  track.style.animationPlayState=paused?'paused':'running';
  const mapped=items.map(n=>({title:n.title,href:'#notices'}));
  for(let repeat=0;repeat<2;repeat++){
    const group=node('div',null,'news-group');
    if(repeat)group.setAttribute('aria-hidden','true');
    for(const item of mapped)group.append(link(item.title,item.href),node('span','✦'));
    track.append(group);
  }
  window.append(track);
  const pause=node('button',paused?'▶':'Ⅱ','news-pause');
  pause.type='button';
  pause.setAttribute('aria-label',paused?'Resume news scrolling':'Pause news scrolling');
  pause.setAttribute('aria-pressed',String(paused));
  pause.addEventListener('click',()=>{bar.dataset.newsPaused=String(!paused);renderNews(bar);});
  bar.append(window,pause);
}
function calendarPage(sheet){sectionTitle(sheet,lang==='te'?'విద్యా క్యాలెండర్ 2026–27':'Academic Calendar 2026–27','Shared Telangana Model Schools calendar · '+calendarSourceStatus);const actions=node('div',null,'actions');actions.append(link('Open Google Calendar ↗',GOOGLE_CALENDAR_URL,'action'),link('Subscribe to calendar ↗','https://calendar.google.com/calendar/u/0/r?cid='+encodeURIComponent(GOOGLE_CALENDAR_ID),'action secondary'),link('Download calendar (Excel)','/downloads/Academic_Calendar_2026-27_DATEWISE.xlsx','action secondary'),link('Download Google calendar (ICS)',schoolData.calendarFeedUrl,'action secondary'));sheet.append(actions);const controls=node('div',null,'filters');const month=node('select');month.setAttribute('aria-label','Filter calendar month');month.append(node('option','All months'));month.firstChild.value='';for(let i=0;i<12;i++){const o=node('option',new Intl.DateTimeFormat(lang,{month:'long'}).format(new Date(2026,i,1)));o.value=String(i+1).padStart(2,'0');month.append(o);}const search=node('input');search.placeholder='Search events';search.setAttribute('aria-label','Search calendar events');controls.append(month,search);sheet.append(controls);const list=node('div',null,'calendar-events');const fill=()=>{list.replaceChildren();const filtered=academicEvents.filter(e=>(!month.value||isoDate(e.date).slice(5,7)===month.value)&&((e.event||'')+' '+(e.eventTe||'')).toLowerCase().includes(search.value.toLowerCase()));sheet.querySelector('.calendar-count')?.remove();controls.after(node('p',filtered.length+' dated events','calendar-count'));for(const e of filtered){const row=node('article',null,'calendar-event');row.append(node('time',e.date),node('div',lang==='te'?e.eventTe||e.event:e.event));list.append(row);}};month.addEventListener('change',fill);search.addEventListener('input',fill);sheet.append(list);fill();}
function booksPage(sheet){sectionTitle(sheet,lang==='te'?'పుస్తకాలు డౌన్‌లోడ్':'Books Download','Same public textbook collection used on the existing school websites. Publisher controls availability.');sheet.append(link('Download original textbook list (PDF)','/downloads/textbooks-2025-26-draft.pdf','resource'));const controls=node('div',null,'filters');const level=node('select');level.setAttribute('aria-label','Class');level.append(node('option','All classes'));level.firstChild.value='';for(let n=1;n<=10;n++){const o=node('option','Class '+n);o.value=String(n);level.append(o);}const search=node('input');search.placeholder='Search book code or subject';search.setAttribute('aria-label','Search books');controls.append(level,search);const list=node('div',null,'book-grid');const fill=()=>{const rows=bookList.filter(b=>(!level.value||b.classLevel===level.value)&&b.label.toLowerCase().includes(search.value.toLowerCase()));list.replaceChildren(...rows.map(b=>link('Class '+b.classLevel+' · '+b.label+' ↗',safeUrl(b.url)||'#books','resource')));};level.addEventListener('change',fill);search.addEventListener('input',fill);sheet.append(controls,list);fill();completeLearningLibrary(sheet).catch(()=>{});}
function resourcesPage(sheet,id){
  const isPortal = id === 'portal', isTe = lang === 'te', isHi = lang === 'hi';
  const heading = isPortal
    ? (isTe ? 'విద్యార్థుల పోర్టల్' : (isHi ? 'विद्यार्थी पोर्टल' : 'Student Portal / విద్యార్థుల పోర్టల్'))
    : (isTe ? 'డౌన్‌లోడ్స్' : (isHi ? 'डाउनलोड' : 'Downloads / డౌన్‌లోడ్స్'));
  const subheading = isPortal
    ? (isTe ? 'అధికారిక అభ్యాస వనరులు, పాఠ్యపుస్తకాలు మరియు పరీక్షల సన్నద్ధత.' : (isHi ? 'आधिकारिक अध्ययन संसाधन, पाठ्यपुस्तकें और परीक्षा की तैयारी।' : 'Official learning resources, textbooks and exam preparation.'))
    : (isTe ? 'విద్యా క్యాలెండర్, పాఠ్యపుస్తకాల జాబితా మరియు పాఠశాల డౌన్‌లోడ్ లింకులు.' : (isHi ? 'शैक्षणिक कैलेंडर, पाठ्यपुस्तक सूची और स्कूल डाउनलोड लिंक।' : 'Academic calendar, textbook list and school-published download links.'));
  sectionTitle(sheet, heading, subheading);
  const links = isPortal ? [
    ['SCERT Telangana — State Textbooks', 'https://scert.telangana.gov.in/'],
    ['NCERT Textbooks · Classes I–XII', 'https://ncert.nic.in/textbook.php'],
    ['NCERT Exemplar / Objective Practice', 'https://ncert.nic.in/exemplar-problems.php?ln=en'],
    ['NEET UG — Official portal', 'https://neet.nta.nic.in/'],
    ['JEE Main — Official portal', 'https://jeemain.nta.nic.in/'],
    ['TG EAPCET — Official portal', 'https://eapcet.tgche.ac.in/'],
    ['NTA Abhyas — Practice tests', 'https://www.nta.ac.in/Abhyas/started']
  ] : [
    ['Academic Calendar 2026–27 (Excel)', '/downloads/Academic_Calendar_2026-27_DATEWISE.xlsx'],
    ['Textbook list (PDF)', '/downloads/textbooks-2025-26-draft.pdf'],
    ['Google Calendar ↗', GOOGLE_CALENDAR_URL],
    ...(schoolData.downloads || []).filter(x => safeUrl(x.url)).map(x => [x.title, x.url])
  ];
  const resourceGrid = node('div', null, isPortal ? 'portal-link-grid' : 'download-link-grid');
  for (const [title, url] of links) resourceGrid.append(link(title, url, 'resource resource-portal-tile'));
  sheet.append(resourceGrid);
  if (isPortal) {
    resourceGrid.append(link(isTe ? 'అన్ని పాఠ్యపుస్తకాల లింకులు బ్రౌజ్ చేయండి ↗' : (isHi ? 'सभी पाठ्यपुस्तक लिंक देखें ↗' : 'Browse all textbook links ↗'), '#books', 'resource resource-portal-tile browse-all-tile'));
    completeLearningLibrary(sheet).catch(() => {});
  }
}
function addMap(sheet){const defaultMapUrl='https://www.google.com/maps/place/ts+model+school/@18.2498415,79.3079699,317m/data=!3m1!1e3!4m6!3m5!1s0x3bcccc3eea908e6f:0x975da503039b7792!8m2!3d18.2502128!4d79.3085728!16s%2Fg%2F11fzt5vb17?entry=ttu&g_ep=EgoyMDI2MTEyMy4wIKXMDSoASAFQAw%3D%3D';const rawLat=Number(schoolData.coordinates?.lat),rawLng=Number(schoolData.coordinates?.lng);const hasCustomCoords=Number.isFinite(rawLat)&&Number.isFinite(rawLng)&&!(rawLat===18.24&&rawLng===79.3);const lat=hasCustomCoords?rawLat:18.2502128,lng=hasCustomCoords?rawLng:79.3085728;const resolvedMapUrl=(schoolData.mapUrl&&!schoolData.mapUrl.includes('18.240000,79.300000'))?schoolData.mapUrl:defaultMapUrl;const card=node('section',null,'map-card');card.append(node('h3','Official School Location · TGMS Somaram'));const actions=node('div',null,'actions');actions.append(link('Open in Google Maps ↗',resolvedMapUrl,'action'),link('Get Directions ↗',`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`,'action secondary'));card.append(actions);const frame=node('iframe');frame.title='TGMS Somaram campus map';frame.src=`https://maps.google.com/maps?q=${lat},${lng}&hl=en&z=17&output=embed`;frame.loading='lazy';frame.referrerPolicy='no-referrer-when-downgrade';frame.allowFullscreen=true;card.append(frame,node('p',`${lat}° N, ${lng}° E · Somaram, Saidapur, Karimnagar, Telangana 505490`));sheet.append(card);}
function field(form,label,value='',type='text'){const wrap=node('label',label),input=node(type==='textarea'?'textarea':'input');if(type!=='textarea')input.type=type;input.value=value;input.maxLength=type==='textarea'?4000:300;wrap.append(input);form.append(wrap);return input;}
function submitButton(form,label){const b=node('button',label,'action');b.type='submit';form.append(b);return b;}
function statusNode(form){const s=node('p',null,'form-status');s.setAttribute('role','status');form.append(s);return s;}
function adminPage(sheet){sectionTitle(sheet,'School Administration & Portal Gateway',adminSignedIn?'Manage school information, photos, notices and calendar. Saved changes are published to the live website.':'Authorized school administrators only.');
 const gateway=node('section',null,'admin-gateway-card');
 const badge=node('span','TGMS SOMARAM · ADMINISTRATIVE SUITE','admin-gateway-badge');
 const h=node('h3','Official School Admin Portal');
 const p=node('p','Access the dedicated, full-screen administrative portal to manage Flash News notices, faculty directory and staff photographs, photo gallery with cloud storage, and student admission inquiries.');
 const portalBtn=link('Launch Full Admin Portal 🔐 ↗','/admin','action apply-action');
 portalBtn.style.display='inline-flex';
 portalBtn.style.alignItems='center';
 portalBtn.style.gap='8px';
 portalBtn.style.marginTop='12px';
 gateway.append(badge,h,p,portalBtn);
 sheet.append(gateway);
 if(!adminSignedIn){const form=node('form',null,'admin-form');form.append(node('h3','Quick Administrator Sign In'));const user=field(form,'Admin Email Address',schoolData?.principal?.email||'tgmssomaram.knr@gmail.com','email'),pass=field(form,'Password','','password');user.autocomplete='username';pass.autocomplete='current-password';user.required=pass.required=true;const button=submitButton(form,'Sign in & Open Admin Portal');const status=statusNode(form);form.addEventListener('submit',async e=>{e.preventDefault();button.disabled=true;status.textContent='Verifying credentials...';try{await jsonRequest('/api/admin/login',{email:user.value.trim(),password:pass.value});adminSignedIn=true;pass.value='';status.textContent='Authenticated successfully! Redirecting to Admin Portal...';setTimeout(()=>{window.location.href='/admin';},500);}catch(error){status.textContent=error.message;}finally{button.disabled=false;}});sheet.append(form);return;}
 const outBar=node('div',null,'actions');const portalLink=link('Open Admin Dashboard 🔐 ↗','/admin','action');const out=node('button','Sign out','action secondary');out.addEventListener('click',async()=>{try{await fetch('/api/admin/session',{method:'DELETE',credentials:'include'});}catch{}adminSignedIn=false;render();});outBar.append(portalLink,out);sheet.append(outBar,node('p','Save & publish sends changes to the live website. Keep this page open until a success message appears.','pending'));
 const form=node('form',null,'admin-form');form.append(node('h3','School & Principal Details'));const name=field(form,'Principal name',schoolData.principal.name),qual=field(form,'Qualifications',schoolData.principal.qualification),designation=field(form,'Designation',schoolData.principal.designation),phone=field(form,'School / Principal phone',schoolData.principal.phone,'tel'),email=field(form,'School email',schoolData.principal.email,'email'),address=field(form,'School address',schoolData.address),groups=field(form,'Intermediate group names (confirmed by school)',schoolData.groups||''),feed=field(form,'Public Google Calendar iCal URL',schoolData.calendarFeedUrl,'url');const save=submitButton(form,'Save & publish profile');const stat=statusNode(form);form.addEventListener('submit',async e=>{e.preventDefault();if(!/^\d{10}$/.test(phone.value.trim())){stat.textContent='Enter a 10-digit phone number.';return;}if(feed.value&&!/^https:\/\/calendar\.google\.com\/calendar\/ical\/[^\s]+\/public\/basic\.ics$/.test(feed.value)){stat.textContent='Use a public Google Calendar iCal URL.';return;}save.disabled=true;Object.assign(schoolData,{address:address.value.trim(),groups:groups.value.trim(),calendarFeedUrl:feed.value.trim(),principal:{name:name.value.trim(),qualification:qual.value.trim(),designation:designation.value.trim(),phone:phone.value.trim(),email:email.value.trim()}});try{await publishSchool();stat.textContent='Profile published successfully.';await syncCalendar();}catch(err){stat.textContent=err.message;}finally{save.disabled=false;}});sheet.append(form);
 const gallery=node('form',null,'admin-form');gallery.append(node('h3','School Photo Gallery'));const caption=field(gallery,'Photo caption'),file=field(gallery,'Select a JPG, PNG or WebP photo','','file');file.accept='image/jpeg,image/png,image/webp';const upload=submitButton(gallery,'Upload & publish photo'),photoStatus=statusNode(gallery);gallery.addEventListener('submit',async e=>{e.preventDefault();const original=file.files?.[0];if(!original||!['image/jpeg','image/png','image/webp'].includes(original.type)||original.size>10*1024*1024){photoStatus.textContent='Choose a JPG, PNG or WebP under 10 MB.';return;}upload.disabled=true;try{const bitmap=await createImageBitmap(original),canvas=document.createElement('canvas'),scale=Math.min(1,1400/Math.max(bitmap.width,bitmap.height));canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();let blob;for(let i=0;i<5;i++){blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.8-i*.1));if(blob&&blob.size<=786432)break;}if(!blob||blob.size>786432)throw Error('Choose a smaller photo. Compressed limit is 768 KB.');const response=await fetch('/api/photos',{method:'POST',headers:{'Content-Type':'image/jpeg'},body:blob});const result=await response.json();if(!response.ok)throw Error(result.error||'Photo upload failed.');schoolData.gallery.unshift({src:result.url,title:caption.value.trim()||'School activity',te:caption.value.trim()||'పాఠశాల కార్యక్రమం',category:'School Activities'});await publishSchool();photoStatus.textContent='Photo uploaded and published successfully.';file.value='';}catch(err){photoStatus.textContent=err.message;}finally{upload.disabled=false;}});sheet.append(gallery);
 flashNewsEditor(sheet);const sheetPanel=node('section',null,'admin-form');sheet.append(sheetPanel);import('/school-sheets-static.js?v=1').then(module=>module.addSchoolSheetsPanel(sheetPanel,{schoolName:schoolData.settings?.schoolTitle||text.en.school,udise:schoolData.udiseCode||'36301200719',getProfile:()=>schoolData,publish:async next=>{const previous=schoolData;schoolData=next;try{await publishSchool();renderNews();applyManagedHeader();}catch(error){schoolData=previous;throw error;}}})).catch(()=>{sheetPanel.textContent='Google Sheets panel could not load. Reload and retry.';});
 const downloads=node('form',null,'admin-form');downloads.append(node('h3','Downloads'));const downloadTitle=field(downloads,'Document title'),url=field(downloads,'Public document link (HTTPS)','','url');downloadTitle.required=url.required=true;const addDownload=submitButton(downloads,'Publish download link'),downloadStatus=statusNode(downloads);downloads.addEventListener('submit',async e=>{e.preventDefault();const target=safeUrl(url.value);if(!target){downloadStatus.textContent='Use a valid HTTPS document link.';return;}addDownload.disabled=true;schoolData.downloads.push({id:crypto.randomUUID(),title:downloadTitle.value.trim(),url:target});try{await publishSchool();downloadStatus.textContent='Download published.';downloadTitle.value=url.value='';}catch(err){downloadStatus.textContent=err.message;}finally{addDownload.disabled=false;}});sheet.append(downloads);
 const passwordForm=node('form',null,'admin-form');passwordForm.append(node('h3','Change Admin Password'));const current=field(passwordForm,'Current password','','password'),next=field(passwordForm,'New password (12+ characters)','','password');current.required=next.required=true;next.minLength=12;const change=submitButton(passwordForm,'Change password'),message=statusNode(passwordForm);passwordForm.addEventListener('submit',async e=>{e.preventDefault();change.disabled=true;try{await jsonRequest('/api/admin/password',{currentPassword:current.value,newPassword:next.value});adminSignedIn=false;render();}catch(err){message.textContent=err.message;}finally{change.disabled=false;}});sheet.append(passwordForm);twoStepCard(sheet);
}
function twoStepCard(sheet){const card=node('form',null,'admin-form');card.append(node('h3','Two-step verification (authenticator app)'));const body=node('div'),status=statusNode(card);card.append(body);card.addEventListener('submit',e=>e.preventDefault());sheet.append(card);
 const paint=async()=>{body.replaceChildren();let info;try{info=await (await fetch('/api/admin/totp',{cache:'no-store'})).json();}catch{status.textContent='Could not load this setting.';return;}
  if(info.enabled){body.append(node('p','On. Signing in needs your password and a 6-digit code from the authenticator app.'));const pw=field(body,'Current password','','password'),code=field(body,'Current 6-digit code');code.inputMode='numeric';code.maxLength=6;const off=node('button','Turn off','action secondary');off.type='button';off.addEventListener('click',async()=>{off.disabled=true;try{await jsonRequest('/api/admin/totp/disable',{password:pw.value,code:code.value.trim()});status.textContent='Two-step verification is now off.';await paint();}catch(e){status.textContent=e.message;}finally{off.disabled=false;}});body.append(off);return;}
  body.append(node('p','Off. Turn it on to protect the administrator login with an authenticator app (Google Authenticator, Microsoft Authenticator or Authy). If the phone is lost, ask the website operator to reset it.'));const start=node('button','Set up two-step verification','action');start.type='button';start.addEventListener('click',async()=>{start.disabled=true;try{const s=await jsonRequest('/api/admin/totp/setup',{});const open=node('a','Open in the authenticator app (on a phone)');open.href=s.uri;body.replaceChildren(node('p','1. In the authenticator app add an account with "Enter a setup key" (time-based) and type this key:'),node('code',s.secret),open,node('p','2. Enter the 6-digit code the app shows and press Enable.'));const code=field(body,'6-digit code');code.inputMode='numeric';code.maxLength=6;const on=node('button','Enable','action');on.type='button';on.addEventListener('click',async()=>{on.disabled=true;try{await jsonRequest('/api/admin/totp/enable',{code:code.value.trim()});status.textContent='Two-step verification is on. Next sign-in needs the code from the app.';await paint();}catch(e){status.textContent=e.message;}finally{on.disabled=false;}});body.append(on);}catch(e){status.textContent=e.message;start.disabled=false;}});body.append(start);};
 void paint();}

render=function(){try{schoolRender();}catch(e){console.warn('schoolRender notice:',e);}if(!schoolData&&typeof SOMARAM_DEFAULT_DATA!=='undefined')schoolData=JSON.parse(JSON.stringify(SOMARAM_DEFAULT_DATA));if(!schoolData)return;try{renderNews();}catch(e){}try{renderHeaderActions();}catch(e){}try{applyManagedHeader();}catch(e){}try{renderSchoolFooter();}catch(e){}const id=location.hash.slice(1)||'home',sheet=document.querySelector('main .sheet');if(id==='calendar')calendarPage(sheet);else if(id==='books')booksPage(sheet);else if(['students','strength'].includes(id))strengthPage(sheet);else if(['portal','downloads'].includes(id))resourcesPage(sheet,id==='downloads'?'downloads':'portal');else if(id==='contact')addMap(sheet);else if(id==='admin'){adminPage(sheet);if(adminSignedIn){strengthEditor(sheet);admissionInbox(sheet);extendedAdminSettings(sheet);}}else if(id==='directory')schoolDirectoryPage(sheet);else if(id==='campus')campusFacilitiesPage(sheet);else if(id==='faculty'){if(typeof renderModernFacultyPage==='function')renderModernFacultyPage(sheet,schoolData);}else if(id==='notices'){sectionTitle(sheet,'Latest School Notices');if(!schoolData.notices.length)sheet.append(node('p','School announcements will appear here when published.'));for(const n of schoolData.notices){const article=node('article',null,'notice');article.append(node('time',n.date),node('h3',n.title),node('p',n.detail));sheet.append(article);}}else if(id==='academics'){if(typeof renderModernAcademicsPage==='function')renderModernAcademicsPage(sheet);else{if(schoolData.groups)sheet.append(node('h3','Intermediate Groups'),node('p',schoolData.groups));sheet.append(link('Academic Calendar 2026–27','#calendar','resource'),link('Student Learning Resources','#portal','resource'));}}else if(id==='results'){if(typeof renderModernResultsPage==='function')renderModernResultsPage(sheet);}else if(id==='admissions'){sectionTitle(sheet,'Admissions','Confirm current eligibility, groups, seat availability and application dates with the school office.');const applyInfo=node('section',null,'admission-apply-banner');applyInfo.append(node('h3','Telangana Model Schools · Online Admissions'),node('p','Applications, entrance-test notices, fee payment and hall tickets are handled by the official CGG portal. Check the latest admission notification and deadlines before applying.'),link('Apply on Official CGG Portal ↗','https://telanganams.cgg.gov.in/TGMSWEB20/#/','action apply-action'));sheet.append(applyInfo);admissionInquiryForm(sheet);sheet.append(link('Official Telangana Model Schools Admission Portal ↗','https://telanganams.cgg.gov.in/TGMSWEB20/#/','resource'),link('Contact the School Office','#contact','resource'));}if(id==='home'){applyHomeSettings();animateWelcomeTitle();startHomePhotoSlider();const heroActions=document.querySelector('.hero .actions');heroActions.prepend(link('Apply for Admission ↗','#admissions','action apply-action'));document.querySelector('main .hero').after(admissionSeatsPanel());const cards=document.querySelectorAll('.cards .card');cards.forEach(card=>{const href=card.getAttribute('href');const p=card.querySelector('p');p.textContent=href==='#academics'?'Subjects and vocational learning':href==='#gallery'?'School photographs and activities':href==='#calendar'?'Shared academic calendar and upcoming dates':'Official admission portal and school office';});}}
async function syncCalendar(){if(!schoolData.calendarFeedUrl)return;try{const r=await fetch('/api/calendar?'+new URLSearchParams({source:schoolData.calendarFeedUrl,year:'2026'}));if(!r.ok)throw Error();const data=await r.json();if(Array.isArray(data.events)){academicEvents=data.events;calendarSourceStatus='Google Calendar connected';renderNews();if(location.hash==='#calendar')render();}}catch{calendarSourceStatus='Showing the supplied calendar snapshot; live sync temporarily unavailable';}}
(async()=>{
  try {
    const cachedLive = localStorage.getItem('tgms_school_data_live');
    if (cachedLive) {
      const parsedLive = JSON.parse(cachedLive);
      if (parsedLive && typeof parsedLive === 'object') {
        if (Array.isArray(parsedLive.flashNews)) {
          parsedLive.flashNews = parsedLive.flashNews.filter(n => n && n.title && !String(n.id).startsWith('somaram-welcome-'));
        }
        if (Array.isArray(parsedLive.notices)) {
          parsedLive.notices = parsedLive.notices.filter(n => n && n.title && !String(n.id).startsWith('somaram-welcome-'));
        }
        if (parsedLive.showAdmissionSeats === true && !parsedLive.seatsConfig) {
          parsedLive.showAdmissionSeats = false;
        }
        schoolData = Object.assign({}, schoolData || {}, parsedLive);
      }
    }
  } catch {}

  const [defaults,content,books,calendar,session]=await Promise.allSettled([
    fetch('data/school-data.json').catch(()=>fetch('/data/school-data.json')).then(r=>r.json()),
    fetch('api/content',{cache:'no-store'}).catch(()=>fetch('/api/content',{cache:'no-store'})).then(r=>r.json()),
    fetch('data/books.json').catch(()=>fetch('/data/books.json')).then(r=>r.json()),
    fetch('data/academic-calendar.json').catch(()=>fetch('/data/academic-calendar.json')).then(r=>r.json()),
    fetch('/api/admin/session').then(r=>r.json())
  ]);

  if(defaults.status==='fulfilled'&&defaults.value) {
    schoolData = Object.assign({}, defaults.value, schoolData || {});
  } else if(!schoolData&&typeof SOMARAM_DEFAULT_DATA!=='undefined') {
    schoolData=JSON.parse(JSON.stringify(SOMARAM_DEFAULT_DATA));
  }

  if(content.status==='fulfilled'&&Number.isInteger(content.value.revision)){
    serverValues=content.value.values;
    contentRevision=content.value.revision;
    try{
      let s = serverValues[PROFILE_KEY];
      if (typeof s === 'string') s = JSON.parse(s);
      if (s && typeof s === 'object') {
        schoolData = Object.assign({}, schoolData || {}, s);
      }
    }catch{}
  }

  if(!schoolData&&typeof SOMARAM_DEFAULT_DATA!=='undefined')schoolData=JSON.parse(JSON.stringify(SOMARAM_DEFAULT_DATA));
  if(!schoolData)return;
  schoolData.notices||=[];
  schoolData.downloads||=[];
  schoolData.gallery||=[];
  if (Array.isArray(schoolData.flashNews)) {
    schoolData.flashNews = schoolData.flashNews.filter(n => n && n.title && !String(n.id).startsWith('somaram-welcome-'));
  }
  if (Array.isArray(schoolData.notices)) {
    schoolData.notices = schoolData.notices.filter(n => n && n.title && !String(n.id).startsWith('somaram-welcome-'));
  }
  if (schoolData.showAdmissionSeats === true && !schoolData.seatsConfig) {
    schoolData.showAdmissionSeats = false;
  }
  if(books.status==='fulfilled')bookList=books.value;
  if(calendar.status==='fulfilled')academicEvents=calendar.value.events||[];
  if(session.status==='fulfilled')adminSignedIn=Boolean(session.value.authenticated);
  render();
  await syncCalendar();
})();

window.applyLiveAdminUpdate = function(updatedData) {
  if (!updatedData || typeof updatedData !== 'object') return;
  schoolData = Object.assign({}, schoolData || {}, updatedData);
  if (updatedData.settings) {
    schoolData.settings = Object.assign({}, schoolData.settings || {}, updatedData.settings);
  }
  if (updatedData.principal) {
    if (typeof updatedData.principal === 'object') {
      schoolData.principal = Object.assign({}, schoolData.principal || {}, updatedData.principal);
    } else {
      schoolData.principal = schoolData.principal || {};
      schoolData.principal.name = updatedData.principal;
    }
  }
  if (updatedData.strength) schoolData.strength = updatedData.strength;
  if (updatedData.principalPress) schoolData.principalPress = updatedData.principalPress;
  if (updatedData.alumni) schoolData.alumni = updatedData.alumni;
  if (updatedData.facultyList) schoolData.facultyList = updatedData.facultyList;
  if (updatedData.notices) {
    schoolData.notices = updatedData.notices;
    schoolData.flashNews = updatedData.notices;
  }
  if (updatedData.gallery) schoolData.gallery = updatedData.gallery;

  try {
    localStorage.setItem('tgms_school_data_live', JSON.stringify(schoolData));
  } catch {}

  if (typeof render === 'function') render();
  if (typeof renderNews === 'function') renderNews();
  if (typeof applyManagedHeader === 'function') applyManagedHeader();
  window.dispatchEvent(new CustomEvent('tgms-content'));
};

if (typeof BroadcastChannel !== 'undefined') {
  try {
    const syncChannel = new BroadcastChannel('tgms_admin_sync');
    syncChannel.onmessage = function(e) {
      if (e.data && e.data.data) {
        window.applyLiveAdminUpdate(e.data.data);
      }
    };
  } catch {}
}

window.addEventListener('storage', function(e) {
  if (e.key === 'tgms_school_data_live' && e.newValue) {
    try {
      window.applyLiveAdminUpdate(JSON.parse(e.newValue));
    } catch {}
  }
});

window.addEventListener('focus', async function() {
  try {
    const r = await fetch('/api/content', { cache: 'no-store' });
    if (r.ok) {
      const data = await r.json();
      if (data && data.values && data.values[PROFILE_KEY]) {
        let p = data.values[PROFILE_KEY];
        if (typeof p === 'string') p = JSON.parse(p);
        window.applyLiveAdminUpdate(p);
      }
    }
  } catch {}
});
setInterval(()=>{if(schoolData&&!document.hidden)void syncCalendar();},300000);

function admissionSeatsPanel(){
  document.querySelectorAll('.admission-seats').forEach(el=>el.remove());
  if(!schoolData?.showAdmissionSeats || !schoolData?.seatsConfig) {
    const empty = node('div', null, 'admission-seats-hidden');
    empty.style.display = 'none';
    return empty;
  }
  const section=node('section',null,'admission-seats');section.setAttribute('aria-labelledby','admission-seats-title');const title=node('h2','Admission Seats ');title.id='admission-seats-title';title.append(node('span','ప్రవేశాల సీట్ల వివరాలు'));section.append(title);
  for(const [heading,names,seats,gridClass] of [['Junior College / జూనియర్ కళాశాల',['MPC','BiPC','CEC','ACE'],40,'college-seat-grid'],['School / పాఠశాల',[6,7,8,9,10].map(n=>'Class '+n),100,'school-seat-grid']]){const group=node('div',null,'admission-seat-group');group.append(node('h3',heading));const grid=node('div',null,'admission-seat-grid '+gridClass);for(const name of names){const card=node('article',null,'admission-seat-card'),p=node('p');p.append(node('strong',String(seats)),node('span','Seats / సీట్లు'));card.append(node('h4',name),p);grid.append(card);}group.append(grid);section.append(group);}return section;
}

async function completeLearningLibrary(sheet){
 const [resources,papers]=await Promise.all([
  fetch('data/learning-resources.json').catch(()=>fetch('/data/learning-resources.json')).then(r=>r.json()),
  fetch('data/neet-papers.json').catch(()=>fetch('/data/neet-papers.json')).then(r=>r.json())
 ]);
 if(!sheet.isConnected)return;
 const isTe = lang === 'te', isHi = lang === 'hi';
 const section=node('section',null,'complete-learning-library');
 section.append(node('h3',isTe?'పుస్తకాలు & పోటీ పరీక్షల వనరులు':(isHi?'पुस्तकें और प्रतियोगी परीक्षा संसाधन':'Books & Competitive Exam Resources')));
 const grid=node('div',null,'book-grid');
 for(const resource of resources){
  const card=node('article',null,'resource library-resource-card');
  const head=node('div',null,'resource-card-header');
  head.append(node('h4',resource.title));
  if(resource.te)head.append(node('span',resource.te,'resource-te-badge'));
  const desc=node('p',resource.description,'resource-desc');
  const linksWrap=node('div',null,'resource-links');
  for(const [label,url] of (resource.links||[])){
    linksWrap.append(link(label+' ↗',url,'resource-link-btn'));
  }
  card.append(head,desc,linksWrap);
  grid.append(card);
 }
 const neetTitle = isTe?'NEET / AIPMT మునుపటి ప్రశ్నపత్రాలు · 2012–2026':(isHi?'नीट / एआईपीएमटी पिछले वर्ष के प्रश्न पत्र · 2012–2026':'NEET / AIPMT Previous Papers · 2012–2026');
 const neetDesc = isTe?'స్వతంత్ర ఆర్కైవ్‌లు: అగ్లాసెమ్, రెజోనెన్స్ మరియు టార్గెట్ పబ్లికేషన్స్. ఇవి ఎన్‌టీఏ వెబ్‌సైట్లు కావు.':'Independent archives: AglaSem, Resonance and Target Publications. These are not NTA websites. Download options are provided by the source.';
 section.append(grid,node('h3',neetTitle),node('p',neetDesc));
 const archive=node('div',null,'book-grid neet-archive-grid');
 for(let year=2026;year>=2012;year--){
  const yearPapers=papers.filter(p=>p.year===year);
  if(!yearPapers.length)continue;
  const card=node('article',null,'resource library-resource-card archive-resource-card');
  card.append(node('h4',String(year)+' NEET / AIPMT Papers'));
  const linksWrap=node('div',null,'resource-links');
  for(const paper of yearPapers){
    linksWrap.append(link(paper.label+' · '+paper.source+' ↗',paper.url,'resource-link-btn'));
  }
  card.append(linksWrap);
  archive.append(card);
 }
 section.append(archive);
 sheet.append(section);
}

const INITIAL_STRENGTH={year:'2026–27',groups:[{title:'School · Classes VI–X',rows:[['VI',48,33],['VII',55,21],['VIII',63,34],['IX',51,46],['X',55,39]]},{title:'Junior College · First Year',rows:[['MPC',18,28],['BiPC',4,37],['CEC',15,16],['ACE',7,10]]},{title:'Junior College · Second Year',rows:[['MPC',16,33],['BiPC',0,39],['CEC',15,11]]}],sections:[['IX A',49],['IX B',50],['X A',46],['X B',48],['I CEC',31],['II CEC',25]]};
function strengthData(){return schoolData.strength||INITIAL_STRENGTH;}
function strengthPage(sheet){if(typeof renderModernStrengthPage==='function'){renderModernStrengthPage(sheet,schoolData);return;}const data=strengthData();sectionTitle(sheet,'School Strength / విద్యార్థుల సంఖ్య','Enrolment · Academic year '+data.year);const totals=data.groups.flatMap(g=>g.rows).reduce((a,r)=>[a[0]+r[1],a[1]+r[2]],[0,0]);const summary=node('div',null,'strength-summary');for(const [label,value]of [['Total Students',totals[0]+totals[1]],['Boys',totals[0]],['Girls',totals[1]]]){const c=node('article');c.append(node('strong',String(value)),node('span',label));summary.append(c);}sheet.append(summary);const grid=node('div',null,'strength-grid');for(const group of data.groups){const card=node('section',null,'strength-block');card.append(node('h3',group.title));const table=node('table');const head=node('thead'),hr=node('tr');for(const name of ['Class / Group','Boys','Girls','Total'])hr.append(node('th',name));head.append(hr);table.append(head);const body=node('tbody');let boys=0,girls=0;for(const [name,b,g]of group.rows){const row=node('tr');for(const value of [name,b,g,b+g])row.append(node('td',String(value)));body.append(row);boys+=b;girls+=g;}const foot=node('tfoot'),tr=node('tr');for(const value of ['Total',boys,girls,boys+girls])tr.append(node('th',String(value)));foot.append(tr);table.append(body,foot);card.append(table);grid.append(card);}sheet.append(grid);const section=node('section',null,'strength-block section-strength');section.append(node('h3','Section-wise Strength · Supplied Separate Statement'));const table=node('table');let total=0;for(const [name,count]of data.sections){const tr=node('tr');tr.append(node('th',name),node('td',String(count)));table.append(tr);total+=count;}const tr=node('tr');tr.append(node('th','Total'),node('th',String(total)));table.append(tr);section.append(table);sheet.append(section);const ix=data.groups[0].rows.find(r=>r[0]==='IX'),cec=data.groups[2].rows.find(r=>r[0]==='CEC');const ixSections=data.sections.filter(r=>/^IX /.test(r[0])).reduce((a,r)=>a+r[1],0),cecSection=data.sections.find(r=>r[0]==='II CEC')?.[1];if(ix&&cec&&(ix[1]+ix[2]!==ixSections||cec[1]+cec[2]!==cecSection))sheet.append(node('p','Source figures differ: Class IX and Second Year CEC totals in the section statement differ from the enrolment statement. School confirmation pending; both are shown as supplied.','strength-note'));}
function strengthEditor(sheet){const data=structuredClone(strengthData()),form=node('form',null,'admin-form');form.append(node('h3','Edit School Strength'),node('p','Edit enrolment and section figures separately. Boys + girls and totals are calculated automatically. Save publishes the changes.'));const year=field(form,'Strength academic year',data.year);year.required=true;const controls=[];function number(label,value){const input=field(form,label,String(value),'number');input.min='0';input.max='10000';input.step='1';input.required=true;controls.push(input);return input;}for(const group of data.groups){form.append(node('h4',group.title));for(const row of group.rows){const b=number(group.title+' · '+row[0]+' boys',row[1]),g=number(group.title+' · '+row[0]+' girls',row[2]);b.addEventListener('input',()=>row[1]=Number(b.value));g.addEventListener('input',()=>row[2]=Number(g.value));}}form.append(node('h4','Separate section statement'));for(const row of data.sections){const input=number(row[0]+' section strength',row[1]);input.addEventListener('input',()=>row[1]=Number(input.value));}const button=submitButton(form,'Save & publish strength'),status=statusNode(form);form.addEventListener('submit',async e=>{e.preventDefault();if(controls.some(x=>!Number.isInteger(Number(x.value))||Number(x.value)<0||Number(x.value)>10000)){status.textContent='Enter whole numbers from 0 to 10000.';return;}button.disabled=true;const previous=schoolData.strength;data.year=year.value.trim();schoolData.strength=data;try{await publishSchool();status.textContent='School strength published successfully.';}catch(error){schoolData.strength=previous;status.textContent=error.message;}finally{button.disabled=false;}});sheet.append(form);}

function animateWelcomeTitle(){const heading=document.querySelector('.hero h2');if(!heading)return;const text=heading.textContent;heading.setAttribute('aria-label',text);const words=node('span',null,'welcome-bounce-title');words.setAttribute('aria-hidden','true');text.trim().split(/\s+/).forEach((word,i)=>{const item=node('span',word,'welcome-bounce-word');item.style.setProperty('--word-delay',(i*.13)+'s');if(i>=2)item.classList.add('school-word');words.append(item,document.createTextNode(' '));});heading.replaceChildren(words);}

function addLearningCartoon(){const hero=document.querySelector('.hero');if(!hero)return;const owl=node('div',null,'learning-cartoon');owl.setAttribute('aria-hidden','true');owl.innerHTML='<svg viewBox="0 0 180 190" xmlns="http://www.w3.org/2000/svg"><ellipse cx="90" cy="175" rx="50" ry="7" fill="#173d7815"/><g class="owl-float"><path d="M43 96Q10 72 25 130L52 143" fill="#4f9acb" class="owl-wing"/><path d="M137 96Q170 72 155 130L128 143" fill="#4f9acb"/><path d="M45 63L40 24L73 43Q90 35 107 43L140 24L135 63Q155 89 141 130Q127 158 90 160Q53 158 39 130Q25 89 45 63" fill="#397fb4" stroke="#173d78" stroke-width="3"/><ellipse cx="90" cy="107" rx="45" ry="47" fill="#fff1ce"/><circle cx="66" cy="77" r="25" fill="white"/><circle cx="114" cy="77" r="25" fill="white"/><g class="owl-eyes"><circle cx="70" cy="78" r="10" fill="#173d78"/><circle cx="110" cy="78" r="10" fill="#173d78"/><circle cx="73" cy="74" r="3" fill="white"/><circle cx="113" cy="74" r="3" fill="white"/></g><path d="M81 94L99 94L90 108Z" fill="#ffb900"/><path d="M46 119Q68 112 90 126Q112 112 134 119L134 151Q111 145 90 159Q69 145 46 151Z" fill="#ffca28" stroke="#173d78" stroke-width="3"/><path d="M90 126V158M56 129L78 133M102 133L124 129M56 139L78 143M102 143L124 139" stroke="#a57313" stroke-width="2"/><path d="M56 45L90 31L126 45L90 59Z" fill="#173d78"/><path d="M118 48V66" stroke="#ffca28" stroke-width="3"/></g></svg>';hero.append(owl);}
function startSchoolMotion(){const layer=node('div',null,'school-sparkle-layer');layer.setAttribute('aria-hidden','true');for(let i=0;i<28;i++){const star=node('i');star.style.left=((i*37+3)%100)+'%';star.style.top=((i*23+7)%100)+'%';star.style.setProperty('--spark-delay',(-i%9)+'s');layer.append(star);}for(let i=0;i<5;i++){const streak=node('span',null,'school-light-streak');streak.style.left=(8+i*19)+'%';streak.style.top=(5+i*17)+'%';streak.style.setProperty('--streak-delay',(-i*4.7)+'s');streak.style.setProperty('--streak-duration',(14+i*3)+'s');layer.append(streak);}document.body.prepend(layer);if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;const observer=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){e.target.classList.add('text-entered');observer.unobserve(e.target);}},{threshold:.08});const decorate=()=>document.querySelectorAll('main h2,main h3,main h4,main p').forEach((el,i)=>{if(el.closest('.admission-seats,.hero,.admin-form')||el.dataset.motionReady)return;el.dataset.motionReady='true';el.classList.add('school-text-reveal');el.style.setProperty('--text-delay',(i%4*.06)+'s');observer.observe(el);});decorate();new MutationObserver(decorate).observe(document.querySelector('main'),{childList:true,subtree:true});document.addEventListener('visibilitychange',()=>document.documentElement.classList.toggle('school-motion-hidden',document.hidden));}
startSchoolMotion();

let homeGalleryTimer;
function startHomePhotoSlider(){clearInterval(homeGalleryTimer);const art=document.querySelector('.hero .illustration'),photos=[...(schoolData.gallery||[])].sort((a,b)=>Number(/^achievements?$/i.test(b.category||''))-Number(/^achievements?$/i.test(a.category||'')));if(!art||!photos.length){if(art)art.replaceChildren();return;}const viewport=node('div',null,'home-gallery-viewport'),track=node('div',null,'home-gallery-track');viewport.setAttribute('aria-label','School photo slideshow');for(const [i,photo]of [...photos,photos[0]].entries()){const img=node('img');img.src=photo.src;img.alt=photo.title||'School photo';img.loading=i<2?'eager':'lazy';img.decoding='async';track.append(img);}viewport.append(track);const caption=node('small',photos[0].title);let index=0,hover=false;viewport.addEventListener('mouseenter',()=>hover=true);viewport.addEventListener('mouseleave',()=>hover=false);viewport.addEventListener('focusin',()=>hover=true);viewport.addEventListener('focusout',()=>hover=false);art.replaceChildren(viewport,caption);if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;homeGalleryTimer=setInterval(()=>{if(!art.isConnected){clearInterval(homeGalleryTimer);return;}if(hover||document.hidden||document.documentElement.classList.contains('school-motion-paused'))return;index++;track.style.transition='transform 1s ease-in-out';track.style.transform='translateX(-'+index*100+'%)';caption.textContent=photos[index%photos.length].title||'School photo';if(index===photos.length)setTimeout(()=>{if(!track.isConnected)return;track.style.transition='none';track.style.transform='translateX(0)';index=0;},1050);},3000);}
function addTextSizeControls(){let scale=1;try{scale=Math.max(.85,Math.min(1.3,Number(localStorage.getItem('somaram-text-scale'))||1));}catch{}const controls=node('div',null,'text-size-controls');controls.setAttribute('role','group');controls.setAttribute('aria-label','Text size');controls.append(node('span','Text Size:'));const apply=()=>{const items=[...document.querySelectorAll('.brand h1,.brand p,#menu a,main h2,main h3,main h4,main p,main .resource,main th,main td,main label,main input,main button,main strong,footer p')];for(const el of items)if(!el.dataset.baseFont)el.dataset.baseFont=parseFloat(getComputedStyle(el).fontSize);for(const el of items)el.style.fontSize=(Number(el.dataset.baseFont)*scale)+'px';};for(const [text,label,value]of [['A−','Decrease text size',-.1],['A','Reset text size',0],['A+','Increase text size',.1]]){const button=node('button',text);button.type='button';button.setAttribute('aria-label',label);button.addEventListener('click',()=>{scale=value?Math.max(.85,Math.min(1.3,Math.round((scale+value)*100)/100)):1;try{localStorage.setItem('somaram-text-scale',String(scale));}catch{}apply();});controls.append(button);}document.querySelector('.top').append(controls);if(scale!==1)apply();new MutationObserver(()=>{if(scale!==1)apply();}).observe(document.querySelector('main'),{subtree:true,childList:true});}
addTextSizeControls();

function renderHeaderActions(){document.querySelectorAll('.header-quick-actions').forEach(el=>el.remove());}
async function schoolDirectoryPage(sheet){sectionTitle(sheet,'194 Telangana Model Schools','Search school locations, districts and mandals from the 194-school reference PDF.');const sourceLinks=node('div',null,'actions');sourceLinks.append(link('Download source PDF','/downloads/telangana-model-schools-194-source.pdf','resource'),link('Download school list (CSV)','/downloads/telangana-model-schools-194.csv','resource'),link('Government UDISE report ↗','https://schooledu.telangana.gov.in/UDISE/totalSchoolReport.do','resource'));sheet.append(sourceLinks);const input=node('input');input.type='search';input.placeholder='Search school / district / mandal';input.setAttribute('aria-label','Search school directory');sheet.append(input);const list=node('div',null,'book-grid'),count=node('p');sheet.append(count,list);try{const schools=await(await fetch('data/school-directory.json').catch(()=>fetch('/data/school-directory.json'))).json();if(!sheet.isConnected)return;const fill=()=>{const filtered=schools.filter(s=>[s.name,s.district,s.mandal,s.sourceDistrict,s.sourceMandal,s.sourceLocation].join(' ').toLowerCase().includes(input.value.toLowerCase()));count.textContent=filtered.length+' of '+schools.length+' schools';list.replaceChildren(...filtered.map(s=>{const card=node('article',null,'resource');card.append(node('h3',s.serial+'. '+s.name),node('p','Mandal: '+s.mandal+' · District: '+s.district));if(s.website)card.append(link('Visit school website ↗',s.website,'resource'));if(s.sourceDistrict.toLowerCase()!==s.district.toLowerCase()||s.sourceMandal.toLowerCase()!==s.mandal.toLowerCase())card.append(node('small','PDF label: '+s.sourceMandal+' · '+s.sourceDistrict));return card;}));};input.addEventListener('input',fill);fill();}catch{list.append(link('Official Telangana Model Schools Portal ↗','https://telanganams.cgg.gov.in/TGMSWEB20/#/','resource'));}}
function campusFacilitiesPage(sheet){sectionTitle(sheet,'Campus & Learning Spaces','Photographs supplied by TGMS Somaram.');const grid=node('div',null,'gallery-grid');const photos=(schoolData.gallery||[]).filter(p=>p.gallery_type==='campus'||/campus|courtyard|building|ground|entrance|gate|classroom|lab/i.test((p.category||'')+' '+(p.title||'')));for(const p of photos)grid.append(photoCard(p));sheet.append(grid,node('h3','Vocational Learning'),node('p','Media and Entertainment · Health Care'),link('View all school photographs','#gallery','resource'));}

function inquiryCopyControls(form,inputs,fields){
 let saved=null;
 const actions=node('div',null,'actions');
 const preview=node('button','Print Preview / ప్రింట్ ప్రివ్యూ','action secondary');preview.type='button';
 const download=node('button','Download Copy (.html) / డౌన్‌లోడ్','action secondary');download.type='button';
 actions.append(preview,download);form.append(actions,node('p','Preview or download your entered details before submitting. A draft has no saved reference. To save a PDF, open Print Preview and choose Print / Save as PDF.','inquiry-copy-help'));
 function snapshot(){return saved||{data:Object.fromEntries(Object.entries(inputs).map(([key,input])=>[key,input.value.trim()])),reference:null};}
 function receipt(copy){const section=node('section',null,'inquiry-receipt');section.append(node('h1','TGMS Somaram'),node('h2','Admission Inquiry — Student Copy'),node('p',copy.reference?'Saved inquiry reference: '+copy.reference:'DRAFT — Not submitted to the school'),node('p','This is a school inquiry, not an official TGMSCET application or admission confirmation. Complete the official application separately through CGG.'));const list=node('dl');for(const [key,label]of fields){list.append(node('dt',label.replace(' (optional)','')),node('dd',copy.data[key]||'—'));}section.append(list,node('p','Keep this copy privately. For corrections or follow-up, contact the school office.'));return section;}
 preview.addEventListener('click',()=>{const dialog=node('dialog',null,'inquiry-preview');const page=receipt(snapshot());const buttons=node('div',null,'actions inquiry-preview-actions');const print=node('button','Print / Save as PDF','action');print.type='button';const close=node('button','Close','action secondary');close.type='button';print.addEventListener('click',()=>{document.querySelectorAll('body>.inquiry-print-sheet').forEach(el=>el.remove());const printable=page.cloneNode(true);printable.classList.add('inquiry-print-sheet');document.body.append(printable);document.body.classList.add('printing-inquiry');window.print();document.body.classList.remove('printing-inquiry');printable.remove();});close.addEventListener('click',()=>dialog.close());dialog.addEventListener('close',()=>dialog.remove());buttons.append(print,close);dialog.append(page,buttons);document.body.append(dialog);dialog.showModal();});
 download.addEventListener('click',()=>{const copy=snapshot();const html='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>TGMS Somaram — Student Inquiry Copy</title><style>body{font:16px Arial,sans-serif;max-width:760px;margin:32px auto;padding:16px;color:#173e78}h1,h2{line-height:1.3}dt{font-weight:bold;margin-top:14px}dd{margin:4px 0;white-space:pre-wrap;overflow-wrap:anywhere}@media print{body{margin:0;color:#000}}</style><body>'+receipt(copy).outerHTML+'</body></html>';const url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));const a=node('a');a.href=url;a.download='TGMS-Somaram-Inquiry-'+(copy.reference?'Saved':'Draft')+'.html';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);});
 form.addEventListener('input',()=>{saved=null;});
 return {saved(data,reference){saved={data:{...data},reference};}};
}
function admissionInquiryForm(sheet){const steps=node('div',null,'admission-steps');for(const [title,body]of [['STEP 01 · TGMSCET','Check the current official notification for entrance-test eligibility and dates.'],['STEP 02 · Merit & Reservation','Selection follows the current government admission and reservation rules.'],['STEP 03 · Document Verification','The school office confirms the documents required after selection.']]){const c=node('article',null,'resource');c.append(node('h3',title),node('p',body));steps.append(c);}sheet.append(steps);const form=node('form',null,'admission-inquiry-form');form.append(node('h2','Online Admission Inquiry & Preliminary Registration Form'),node('p','Register your interest with TGMS Somaram. This is a school inquiry, not an official TGMSCET application or admission confirmation. Complete the official application separately through CGG.'));const grid=node('div',null,'inquiry-fields'),inputs={};const fields=[['studentName','Student Full Name','text',true],['dob','Date of Birth','date',true],['gender','Gender','select',true],['targetClass','Class Seeking Admission','select',true],['casteCategory','Community / Category (optional)','select',false],['fatherName','Parent / Guardian Name','text',true],['motherName','Mother Name (optional)','text',false],['phone','Parent Mobile Number','tel',true],['email','Email (optional)','email',false],['previousSchool','Previous School (optional)','text',false],['address','Address','textarea',true]];for(const [key,label,type,required]of fields){const input=field(grid,label,'',type==='select'?'text':type);if(type==='select'){const select=node('select');select.id=input.id;input.replaceWith(select);const values=key==='gender'?['Select','Male','Female','Other']:key==='targetClass'?['Select','Class VI','Class VII','Class VIII','Class IX','Class X','Intermediate First Year']:['Not specified','SC','ST','BC-A','BC-B','BC-C','BC-D','BC-E','OC','Other'];for(const value of values){const option=node('option',value);option.value=value==='Select'?'':value;select.append(option);}inputs[key]=select;}else inputs[key]=input;inputs[key].required=required;if(key==='dob')inputs[key].max=indiaToday();if(key==='phone'){input.pattern='[0-9]{10}';input.maxLength=10;}if(key==='address')input.maxLength=600;else if(type!=='select')input.maxLength=200;}form.append(grid);const consentLabel=node('label',null,'inquiry-consent'),consent=node('input');consent.type='checkbox';consent.required=true;consentLabel.append(consent,document.createTextNode(' I consent to sharing these details privately with the school for admission follow-up. Do not enter Aadhaar, bank details or upload identity documents.'));form.append(consentLabel);const button=submitButton(form,'Submit School Inquiry'),status=statusNode(form);const studentCopy=inquiryCopyControls(form,inputs,fields);let requestId=crypto.randomUUID();form.addEventListener('submit',async e=>{e.preventDefault();button.disabled=true;const data=Object.fromEntries(Object.entries(inputs).map(([k,input])=>[k,input.value.trim()]));try{const result=await jsonRequest('/api/admissions',{...data,consent:consent.checked,requestId});status.textContent='Inquiry saved. Reference: '+result.appNumber+'. The school will follow up. Official CGG application is separate.';studentCopy.saved(data,result.appNumber);form.reset();requestId=crypto.randomUUID();}catch(error){status.textContent=error.message;}finally{button.disabled=false;}});sheet.append(form);}
function admissionInbox(sheet){const card=node('section',null,'admin-form');card.append(node('h3','Private Admission Inquiries'));const button=node('button','Load admission inquiries');button.type='button';const list=node('div');button.onclick=async()=>{button.disabled=true;try{const r=await fetch('/api/admin/admission-inquiries',{cache:'no-store'});const data=await r.json();if(!r.ok)throw Error(data.error||'Login required');list.replaceChildren(node('p',data.inquiries.length+' inquiries'));for(const item of data.inquiries){const entry=node('article',null,'resource');entry.append(node('h4',item.studentName+' · '+item.targetClass),node('p',item.fatherName+' · '+item.phone),node('p','DOB: '+item.dob+' · '+item.gender+' · '+item.casteCategory),node('p',item.address),node('small',item.id+' · '+item.submittedAt));list.append(entry);}}catch(error){list.textContent=error.message;}finally{button.disabled=false;}};card.append(button,list);sheet.append(card);}

for(const locale of Object.keys(text))text[locale].privacyBody='Admission inquiry details are stored privately for authorized TGMS Somaram administrators to follow up with families. This school inquiry does not replace the official CGG application. Do not submit Aadhaar, bank information or identity documents. External educational websites follow their own privacy policies. Contact the school to request corrections or removal of an inquiry.';
