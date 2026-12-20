(function () {
  'use strict';

  var trigger = document.getElementById('add-brand-button');
  if (!trigger) return;

  var storageKey = 'scout.calendar.posts.v1';
  var overlay = document.createElement('div');
  overlay.id = 'scout-post-composer-overlay';
  overlay.hidden = true;
  overlay.innerHTML = `
    <style>
      #scout-post-composer-overlay { position: fixed; inset: 0; z-index: 80; background: rgba(20,20,20,.28); backdrop-filter: blur(2px); }
      #scout-post-composer-overlay[hidden] { display: none; }
      .scout-composer-drawer { position: absolute; inset-block: 0; right: 0; width: min(470px, 100vw); background: #fff; box-shadow: -20px 0 60px rgba(20,20,20,.15); display: flex; flex-direction: column; animation: scout-composer-in .24s ease-out; }
      .scout-composer-header { padding: 20px 22px 16px; border-bottom: 1px solid #e8e8e6; display: flex; align-items: center; justify-content: space-between; gap: 16px; }
      .scout-composer-eyebrow { margin: 0 0 4px; color: #ff5719; font: 600 11px Instrument Sans, sans-serif; letter-spacing: .08em; text-transform: uppercase; }
      .scout-composer-title { margin: 0; color: #141414; font: 600 20px/26px Red Hat Text, sans-serif; }
      .scout-composer-close { border: 0; background: #f2f2f0; color: #141414; border-radius: 999px; width: 34px; height: 34px; font-size: 20px; line-height: 1; cursor: pointer; }
      .scout-composer-close:hover { background: #e8e8e6; }
      .scout-composer-form { padding: 20px 22px; overflow: auto; display: flex; flex-direction: column; gap: 16px; }
      .scout-composer-field, .scout-composer-section { display: flex; flex-direction: column; gap: 7px; }
      .scout-composer-field > span, .scout-composer-section > span, .scout-composer-section > p { color: #666; font: 500 12px Instrument Sans, sans-serif; }
      .scout-composer-input, .scout-composer-select, .scout-composer-textarea { width: 100%; box-sizing: border-box; border: 1px solid #e8e8e6; border-radius: 12px; padding: 11px 12px; color: #141414; background: #fff; font: 400 13px/18px Instrument Sans, sans-serif; outline: none; }
      .scout-composer-input:focus, .scout-composer-select:focus, .scout-composer-textarea:focus { border-color: #ff5719; box-shadow: 0 0 0 3px rgba(255,87,25,.12); }
      .scout-composer-textarea { resize: vertical; min-height: 112px; }
      .scout-composer-dropzone { border: 1px dashed #cfcfcb; border-radius: 14px; background: #f8f8f6; min-height: 132px; display: flex; align-items: center; justify-content: center; overflow: hidden; cursor: pointer; transition: border-color .16s, background .16s; }
      .scout-composer-dropzone:hover, .scout-composer-dropzone.is-dragging { border-color: #ff5719; background: #fff5ef; }
      .scout-composer-media-label { color: #666; text-align: center; padding: 20px; font: 500 13px/19px Instrument Sans, sans-serif; }
      .scout-composer-media-label small { color: #999; font-size: 11px; }
      .scout-composer-preview { display: none; max-height: 190px; max-width: 100%; object-fit: contain; }
      .scout-composer-toolbar { display: flex; align-items: center; gap: 4px; padding: 6px 8px; border: 1px solid #e8e8e6; border-bottom: 0; border-radius: 12px 12px 0 0; background: #f8f8f6; }
      .scout-composer-toolbar button { border: 0; border-radius: 8px; background: transparent; color: #555; padding: 6px 9px; cursor: pointer; font: 600 12px Instrument Sans, sans-serif; }
      .scout-composer-toolbar button:hover { background: #e8e8e6; color: #141414; }
      .scout-composer-toolbar + .scout-composer-textarea { border-radius: 0 0 12px 12px; }
      .scout-composer-count { color: #999; text-align: right; font: 400 11px Instrument Sans, sans-serif; }
      .scout-composer-channels { display: flex; flex-wrap: wrap; gap: 8px; }
      .scout-composer-channel { border: 1px solid #e8e8e6; border-radius: 999px; padding: 8px 12px; color: #141414; font: 500 12px Instrument Sans, sans-serif; cursor: pointer; }
      .scout-composer-channel:has(input:checked) { border-color: #ff5719; background: #fff5ef; }
      .scout-composer-channel input { accent-color: #ff5719; }
      .scout-composer-row { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
      .scout-composer-suggest { display: flex; align-items: center; justify-content: space-between; padding: 12px; border-radius: 12px; background: #f8f8f6; color: #141414; font: 500 12px Instrument Sans, sans-serif; }
      .scout-composer-suggest input { width: 18px; height: 18px; accent-color: #ff5719; }
      .scout-composer-actions { display: flex; gap: 10px; padding-top: 4px; }
      .scout-composer-actions button { flex: 1; border-radius: 999px; padding: 12px; font: 600 12px Instrument Sans, sans-serif; cursor: pointer; }
      .scout-composer-draft { border: 1px solid #e8e8e6; background: #fff; color: #141414; }
      .scout-composer-schedule { border: 0; background: #ff5719; color: #fff; }
      .scout-composer-draft:hover { background: #f8f8f6; }
      .scout-composer-schedule:hover { background: #e64b13; }
      .scout-composer-status { min-height: 18px; margin: 0; font: 500 12px/18px Instrument Sans, sans-serif; }
      .scout-composer-status.is-success { color: #138a52; }
      .scout-composer-status.is-error { color: #c63a2b; }
      .scout-scheduled-calendar-card { min-width: 0; align-self: start; padding: 6px; z-index: 20; }
      .scout-scheduled-calendar-card > div { position: relative; overflow: hidden; border: 1px solid #e8e8e6; border-radius: 10px; background: #fff; box-shadow: 0 4px 12px rgba(20,20,20,.12); cursor: pointer; }
      .scout-scheduled-calendar-card .scout-scheduled-media { position: relative; display: flex; align-items: center; justify-content: center; width: 100%; height: 96px; overflow: hidden; background: linear-gradient(135deg, #fff5ef, #f2f2f0); color: #ff5719; font: 600 10px Instrument Sans, sans-serif; letter-spacing: .08em; text-transform: uppercase; }
      .scout-scheduled-calendar-card .scout-scheduled-media::after { position: absolute; inset-inline: 0; bottom: 0; height: 42px; background: linear-gradient(to top, #fff 0%, rgba(255,255,255,.78) 52%, transparent 100%); content: ''; pointer-events: none; }
      .scout-scheduled-calendar-card .scout-scheduled-media img, .scout-scheduled-calendar-card .scout-scheduled-media video { display: block; width: 100%; height: 100%; object-fit: cover; }
      .scout-scheduled-calendar-card .scout-scheduled-copy { position: relative; z-index: 1; margin-top: -20px; padding: 0 8px 8px; }
      .scout-scheduled-calendar-card .scout-scheduled-account { display: flex; align-items: center; gap: 6px; min-width: 0; }
      .scout-scheduled-calendar-card .scout-scheduled-avatar { display: grid; width: 23px; height: 23px; flex: 0 0 23px; place-items: center; border: 2px solid #fff; border-radius: 999px; background: #141414; color: #fff; font: 700 9px Instrument Sans, sans-serif; }
      .scout-scheduled-calendar-card .scout-scheduled-account-copy { min-width: 0; }
      .scout-scheduled-calendar-card strong { display: block; overflow: hidden; color: #141414; font: 600 10px/13px Instrument Sans, sans-serif; text-overflow: ellipsis; white-space: nowrap; }
      .scout-scheduled-calendar-card .scout-scheduled-handle { display: block; overflow: hidden; color: #777; font: 400 9px/11px Instrument Sans, sans-serif; text-overflow: ellipsis; white-space: nowrap; }
      .scout-scheduled-calendar-card p { display: -webkit-box; overflow: hidden; margin: 3px 0 0; color: #555; font: 400 10px/13px Instrument Sans, sans-serif; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
      .scout-scheduled-calendar-card small { display: block; margin-top: 5px; color: #ff5719; font: 600 9px Instrument Sans, sans-serif; }
      .scout-card-options-button { position: absolute; top: 7px; right: 7px; z-index: 4; display: grid; width: 23px; height: 23px; place-items: center; border: 0; border-radius: 999px; background: rgba(20,20,20,.58); color: #fff; cursor: pointer; font: 700 15px/18px Arial, sans-serif; }
      .scout-card-options-button:hover { background: #141414; }
      .scout-card-options-menu { position: absolute; top: 36px; right: 7px; z-index: 5; min-width: 92px; padding: 4px; border: 1px solid #e8e8e6; border-radius: 9px; background: #fff; box-shadow: 0 8px 20px rgba(20,20,20,.16); }
      .scout-card-options-menu[hidden] { display: none; }
      .scout-card-options-menu button { display: block; width: 100%; border: 0; border-radius: 6px; background: transparent; padding: 7px 8px; color: #141414; text-align: left; cursor: pointer; font: 500 11px Instrument Sans, sans-serif; }
      .scout-card-options-menu button:hover { background: #f2f2f0; }
      .scout-card-options-menu button:last-child { color: #c63a2b; }
      #calendar-grid { height: 432px; flex: 0 0 432px; min-height: 0; overflow-y: auto; overflow-x: hidden; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: #b9b9b5 transparent; }
      #calendar-grid::-webkit-scrollbar { width: 10px; }
      #calendar-grid::-webkit-scrollbar-track { background: transparent; }
      #calendar-grid::-webkit-scrollbar-thumb { border: 3px solid transparent; border-radius: 999px; background: #b9b9b5; background-clip: padding-box; }
      #calendar-grid::-webkit-scrollbar-thumb:hover { background: #8d8d88; background-clip: padding-box; }
      @keyframes scout-composer-in { from { transform: translateX(100%); opacity: .5; } to { transform: translateX(0); opacity: 1; } }
      @media (prefers-reduced-motion: reduce) { .scout-composer-drawer { animation: none; } }
      @media (max-width: 520px) { .scout-composer-header, .scout-composer-form { padding-inline: 16px; } }
    </style>
    <aside class="scout-composer-drawer" role="dialog" aria-modal="true" aria-labelledby="composer-title">
      <header class="scout-composer-header">
        <div><p class="scout-composer-eyebrow">Content studio</p><h2 id="composer-title" class="scout-composer-title">Create a post</h2></div>
        <button id="composer-close" class="scout-composer-close" type="button" aria-label="Close composer">&times;</button>
      </header>
      <form id="brand-post-form" class="scout-composer-form">
        <label class="scout-composer-field"><span>Brand / account</span><select id="composer-brand" class="scout-composer-select"><option>All Brands</option><option>Halcyon &amp; Co</option><option>Kestrel Brands</option><option>Rivet &amp; Wren</option><option>Instagram connected account</option></select></label>
        <label class="scout-composer-field"><span>Media</span><div id="composer-dropzone" class="scout-composer-dropzone"><input id="composer-media" type="file" accept="image/*,video/*" hidden><span id="composer-media-label" class="scout-composer-media-label">Drop an image or video here<br><small>or choose a file</small></span><img id="composer-image-preview" class="scout-composer-preview" alt="Selected image preview"><video id="composer-video-preview" class="scout-composer-preview" controls muted></video></div></label>
        <label class="scout-composer-field"><span>Caption</span><div><div class="scout-composer-toolbar"><button type="button" data-insert=" #NewDrop"># Hashtag</button><button type="button" data-insert=" @creator">@ Mention</button></div><textarea id="composer-caption" class="scout-composer-textarea" rows="5" maxlength="2200" placeholder="Write a caption for this post..."></textarea></div><span id="composer-caption-count" class="scout-composer-count">0 / 2,200</span></label>
        <section class="scout-composer-section"><p>Publish to</p><div class="scout-composer-channels"><label class="scout-composer-channel"><input type="checkbox" data-channel="Instagram" checked> Instagram</label><label class="scout-composer-channel"><input type="checkbox" data-channel="Facebook"> Facebook</label><label class="scout-composer-channel"><input type="checkbox" data-channel="Threads"> Threads</label></div></section>
        <div class="scout-composer-row"><label class="scout-composer-field"><span>Date</span><input id="composer-date" class="scout-composer-input" type="date" required></label><label class="scout-composer-field"><span>Time</span><input id="composer-time" class="scout-composer-input" type="time" required></label></div>
        <label class="scout-composer-suggest">Suggest best posting time<input id="composer-suggest" type="checkbox" checked></label>
        <div class="scout-composer-actions"><button id="composer-draft" class="scout-composer-draft" type="button">Save draft</button><button id="composer-schedule" class="scout-composer-schedule" type="submit">Schedule post</button></div>
        <p id="composer-status" class="scout-composer-status" aria-live="polite"></p>
      </form>
    </aside>`;
  document.body.appendChild(overlay);

  var form = document.getElementById('brand-post-form');
  var closeButton = document.getElementById('composer-close');
  var dropzone = document.getElementById('composer-dropzone');
  var fileInput = document.getElementById('composer-media');
  var imagePreview = document.getElementById('composer-image-preview');
  var videoPreview = document.getElementById('composer-video-preview');
  var mediaLabel = document.getElementById('composer-media-label');
  var caption = document.getElementById('composer-caption');
  var captionCount = document.getElementById('composer-caption-count');
  var status = document.getElementById('composer-status');
  var selectedFile = null;
  var objectUrl = null;
  var editingPostId = null;

  function findPost(id) {
    return getPosts().find(function (post) { return post.id === id; }) || null;
  }

  function resetMediaPreview() {
    if (objectUrl) { URL.revokeObjectURL(objectUrl); objectUrl = null; }
    selectedFile = null;
    fileInput.value = '';
    mediaLabel.textContent = '';
    mediaLabel.appendChild(document.createTextNode('Drop an image or video here'));
    mediaLabel.appendChild(document.createElement('br'));
    var hint = document.createElement('small');
    hint.textContent = 'or choose a file';
    mediaLabel.appendChild(hint);
    mediaLabel.style.display = '';
    imagePreview.style.display = 'none';
    videoPreview.style.display = 'none';
    imagePreview.removeAttribute('src');
    videoPreview.removeAttribute('src');
  }

  function showStoredMedia(media) {
    if (!media || !media.url) return;
    mediaLabel.style.display = 'none';
    imagePreview.style.display = 'none';
    videoPreview.style.display = 'none';
    if (String(media.type || '').indexOf('video/') === 0) {
      videoPreview.src = media.url;
      videoPreview.style.display = 'block';
    } else {
      imagePreview.src = media.url;
      imagePreview.style.display = 'block';
    }
  }

  function getPosts() {
    try {
      var posts = JSON.parse(localStorage.getItem(storageKey) || '[]');
      var migrated = false;
      posts.forEach(function (post) {
        if (post.state === 'scheduled' && !post.date) {
          post.date = dateKey(new Date());
          post.time = post.time || '09:00';
          migrated = true;
        }
        if (post.state === 'scheduled'
          && post.channels
          && post.channels.indexOf('Instagram') !== -1
          && !post.publish_status) {
          post.publish_status = 'scheduled';
          migrated = true;
        }
      });
      if (migrated) localStorage.setItem(storageKey, JSON.stringify(posts));
      return posts;
    } catch (error) { return []; }
  }

  function parseDate(value) {
    var parts = String(value || '').split('-').map(Number);
    return parts.length === 3 && parts.every(function (part) { return Number.isFinite(part); }) ? new Date(parts[0], parts[1] - 1, parts[2]) : new Date();
  }

  function dateKey(date) {
    return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
  }

  function renderCalendarPeriod(anchorValue) {
    var scheduled = getPosts().filter(function (post) { return post.state === 'scheduled' && post.date; });
    var anchor = parseDate(anchorValue || (scheduled.length ? scheduled[scheduled.length - 1].date : dateKey(new Date())));
    var headers = Array.from(document.querySelectorAll('[data-calendar-date]'));
    headers.forEach(function (header, index) {
      var day = new Date(anchor);
      day.setDate(anchor.getDate() + index);
      header.setAttribute('data-calendar-date', dateKey(day));
      var spans = header.querySelectorAll('span');
      if (spans[0]) spans[0].textContent = String(day.getDate());
      if (spans[1]) spans[1].textContent = day.toLocaleDateString(undefined, { weekday: 'short' });
    });
    var period = document.getElementById('calendar-period-label');
    if (period) period.textContent = anchor.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  }

  function getVisibleDates() {
    return Array.from(document.querySelectorAll('[data-calendar-date]')).map(function (day, index) {
      return { date: day.getAttribute('data-calendar-date'), column: index + 2 };
    });
  }

  function renderScheduledPosts() {
    var grid = document.getElementById('calendar-grid');
    if (!grid) return;
    grid.querySelectorAll('[data-scout-scheduled-post]').forEach(function (card) { card.remove(); });
    var visibleDates = getVisibleDates();
    var visibleCount = 0;
    getPosts().filter(function (post) { return post.state === 'scheduled'; }).forEach(function (post) {
      var day = visibleDates.find(function (visible) { return visible.date === post.date; });
      if (!day) return;
      visibleCount += 1;
      var parts = String(post.time || '09:00').split(':');
      var hour = Number(parts[0]) || 9;
      var minute = Number(parts[1]) || 0;
      var row = Math.max(1, Math.min(16, Math.floor(hour + minute / 60 - 8) + 1));
      var span = 2;
      var card = document.createElement('article');
      card.className = 'scout-scheduled-calendar-card';
      card.setAttribute('data-scout-scheduled-post', post.id);
      card.style.gridColumn = String(day.column);
      card.style.gridRow = row + ' / span ' + span;
      var wrapper = document.createElement('div');
      var media = document.createElement('div');
      media.className = 'scout-scheduled-media';
      if (post.media && post.media.url) {
        var mediaElement = document.createElement(String(post.media.type || '').indexOf('video/') === 0 ? 'video' : 'img');
        mediaElement.src = post.media.url;
        mediaElement.alt = 'Scheduled post media';
        if (mediaElement.tagName === 'VIDEO') {
          mediaElement.muted = true;
          mediaElement.playsInline = true;
          mediaElement.preload = 'metadata';
        }
        media.textContent = '';
        media.appendChild(mediaElement);
      } else {
        media.textContent = post.media ? 'Media attached' : 'Text post';
      }
      var copy = document.createElement('div');
      copy.className = 'scout-scheduled-copy';
      var account = document.createElement('div');
      account.className = 'scout-scheduled-account';
      var avatar = document.createElement('span');
      avatar.className = 'scout-scheduled-avatar';
      avatar.textContent = (post.brand || 'S').trim().charAt(0).toUpperCase();
      var accountCopy = document.createElement('div');
      accountCopy.className = 'scout-scheduled-account-copy';
      var brand = document.createElement('strong');
      brand.textContent = post.brand || 'Scheduled post';
      var handle = document.createElement('span');
      handle.className = 'scout-scheduled-handle';
      handle.textContent = post.channels && post.channels.length ? post.channels[0] : 'Scheduled';
      var text = document.createElement('p');
      text.textContent = post.caption || 'No caption added yet.';
      var time = document.createElement('small');
      time.textContent = (post.time || '09:00') + ' · ' + (post.channels || []).join(', ');
      accountCopy.appendChild(brand);
      accountCopy.appendChild(handle);
      account.appendChild(avatar);
      account.appendChild(accountCopy);
      copy.appendChild(account);
      copy.appendChild(text);
      copy.appendChild(time);
      wrapper.appendChild(media);
      wrapper.appendChild(copy);
      var optionsButton = document.createElement('button');
      optionsButton.className = 'scout-card-options-button';
      optionsButton.type = 'button';
      optionsButton.setAttribute('aria-label', 'Post options');
      optionsButton.textContent = '...';
      var optionsMenu = document.createElement('div');
      optionsMenu.className = 'scout-card-options-menu';
      optionsMenu.hidden = true;
      var editButton = document.createElement('button');
      editButton.type = 'button';
      editButton.textContent = 'Edit post';
      var deleteButton = document.createElement('button');
      deleteButton.type = 'button';
      deleteButton.textContent = 'Delete post';
      optionsMenu.appendChild(editButton);
      optionsMenu.appendChild(deleteButton);
      optionsButton.addEventListener('click', function (event) {
        event.stopPropagation();
        optionsMenu.hidden = !optionsMenu.hidden;
      });
      editButton.addEventListener('click', function (event) {
        event.stopPropagation();
        optionsMenu.hidden = true;
        open(findPost(post.id));
      });
      deleteButton.addEventListener('click', function (event) {
        event.stopPropagation();
        optionsMenu.hidden = true;
        deletePost(post.id);
      });
      wrapper.appendChild(optionsButton);
      wrapper.appendChild(optionsMenu);
      card.addEventListener('click', function () { open(findPost(post.id)); });
      card.addEventListener('keydown', function (event) {
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open(findPost(post.id)); }
      });
      card.tabIndex = 0;
      card.appendChild(wrapper);
      grid.appendChild(card);
    });
    var emptyState = document.getElementById('calendar-empty-state');
    if (emptyState) emptyState.hidden = visibleCount > 0;
  }

  function setStatus(message, type) {
    status.textContent = message;
    status.className = 'scout-composer-status ' + (type ? 'is-' + type : '');
  }

  function defaultSchedule() {
    var visibleDates = getVisibleDates();
    if (visibleDates.length) {
      document.getElementById('composer-date').value = visibleDates[0].date;
      document.getElementById('composer-time').value = '09:00';
      return;
    }
    var now = new Date();
    var date = new Date(now.getTime() + 60 * 60 * 1000);
    date.setMinutes(Math.ceil(date.getMinutes() / 15) * 15, 0, 0);
    document.getElementById('composer-date').value = date.toISOString().slice(0, 10);
    document.getElementById('composer-time').value = String(date.getHours()).padStart(2, '0') + ':' + String(date.getMinutes()).padStart(2, '0');
  }

  function close() {
    overlay.hidden = true;
    setStatus('', '');
    if (objectUrl) { URL.revokeObjectURL(objectUrl); objectUrl = null; }
  }

  function open(post) {
    overlay.hidden = false;
    editingPostId = post ? post.id : null;
    form.reset();
    resetMediaPreview();
    document.getElementById('composer-title').textContent = post ? 'Edit scheduled post' : 'Create a post';
    document.getElementById('composer-schedule').textContent = post ? 'Save changes' : 'Schedule post';
    if (post) {
      document.getElementById('composer-brand').value = post.brand || 'All Brands';
      caption.value = post.caption || '';
      document.getElementById('composer-date').value = post.date || '';
      document.getElementById('composer-time').value = post.time || '';
      document.getElementById('composer-suggest').checked = post.suggestBestTime !== false;
      form.querySelectorAll('[data-channel]').forEach(function (input) {
        input.checked = (post.channels || []).indexOf(input.getAttribute('data-channel')) !== -1;
      });
      if (post.media && post.media.url) showStoredMedia(post.media);
      else if (post.media) mediaLabel.firstChild.textContent = 'Choose a replacement media file';
      caption.dispatchEvent(new Event('input'));
    }
    defaultSchedule();
    if (post) {
      document.getElementById('composer-date').value = post.date || '';
      document.getElementById('composer-time').value = post.time || '';
    }
    renderScheduledPosts();
    setTimeout(function () { caption.focus(); }, 80);
  }

  function preview(file) {
    if (!file) return;
    selectedFile = file;
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = URL.createObjectURL(file);
    mediaLabel.style.display = 'none';
    imagePreview.style.display = 'none';
    videoPreview.style.display = 'none';
    if (file.type.indexOf('video/') === 0) {
      videoPreview.src = objectUrl;
      videoPreview.style.display = 'block';
    } else {
      imagePreview.src = objectUrl;
      imagePreview.style.display = 'block';
    }
  }

  function collectPost(state) {
    return {
      id: 'post-' + Date.now(),
      state: state,
      brand: document.getElementById('composer-brand').value,
      caption: caption.value.trim(),
      channels: Array.from(form.querySelectorAll('[data-channel]:checked')).map(function (input) { return input.getAttribute('data-channel'); }),
      date: document.getElementById('composer-date').value,
      time: document.getElementById('composer-time').value,
      suggestBestTime: document.getElementById('composer-suggest').checked,
      media: selectedFile ? { name: selectedFile.name, type: selectedFile.type, size: selectedFile.size } : null,
      createdAt: new Date().toISOString()
    };
  }

  async function uploadMedia() {
    var body = new FormData();
    body.append('file', selectedFile, selectedFile.name);
    var response = await fetch('/api/content/scheduled-post-media', { method: 'POST', body: body });
    var payload = await response.json().catch(function () { return {}; });
    if (!response.ok) throw new Error(payload.error || 'Media upload failed.');
    return payload;
  }

  async function deleteMedia(path) {
    var response = await fetch('/api/content/scheduled-post-media', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: path })
    });
    var payload = await response.json().catch(function () { return {}; });
    if (!response.ok) throw new Error(payload.error || 'Media deletion failed.');
    return payload;
  }

  function isDue(post) {
    if (!post || !post.date || !post.time) return false;
    var scheduledAt = new Date(post.date + 'T' + post.time);
    return Number.isFinite(scheduledAt.getTime()) && scheduledAt.getTime() <= Date.now();
  }

  async function publishInstagram(post) {
    if (!post || !post.media || !post.media.url) {
      throw new Error('Attach an image or video before publishing to Instagram.');
    }
    var response = await fetch('/api/meta/instagram/publish', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        media_url: post.media.url,
        media_type: post.media.type || 'image/jpeg',
        caption: post.caption || ''
      })
    });
    var payload = await response.json().catch(function () { return {}; });
    if (!response.ok) throw new Error(payload.error || 'Instagram publish failed.');
    return payload;
  }

  function replaceStoredPost(post) {
    var posts = getPosts().map(function (item) { return item.id === post.id ? post : item; });
    localStorage.setItem(storageKey, JSON.stringify(posts));
  }

  var publishingDuePosts = false;

  async function publishDueInstagramPosts() {
    if (publishingDuePosts) return;
    var duePosts = getPosts().filter(function (post) {
      return post.state === 'scheduled'
        && post.publish_status === 'scheduled'
        && post.channels
        && post.channels.indexOf('Instagram') !== -1
        && isDue(post);
    });
    if (!duePosts.length) return;
    publishingDuePosts = true;
    try {
      for (var index = 0; index < duePosts.length; index += 1) {
        var post = duePosts[index];
        post.publish_status = 'pending';
        replaceStoredPost(post);
        try {
          if (!post.media || !post.media.url) throw new Error('Instagram needs an image or video before it can be published.');
          var published = await publishInstagram(post);
          post.publish_status = 'published';
          post.instagram_media_id = published.media_id || null;
          post.publishedAt = new Date().toISOString();
        } catch (error) {
          post.publish_status = 'failed';
          post.publish_error = error instanceof Error ? error.message : 'Instagram publish failed.';
        }
        replaceStoredPost(post);
      }
      renderScheduledPosts();
    } finally {
      publishingDuePosts = false;
    }
  }

  async function deletePost(id) {
    var post = findPost(id);
    if (!post || !window.confirm('Delete this scheduled post?')) return;
    try {
      if (post.media && post.media.path) await deleteMedia(post.media.path);
      var remaining = getPosts().filter(function (item) { return item.id !== id; });
      localStorage.setItem(storageKey, JSON.stringify(remaining));
      if (editingPostId === id) close();
      renderCalendarPeriod();
      renderScheduledPosts();
    } catch (error) {
      open(post);
      setStatus(error instanceof Error ? error.message : 'Unable to delete the post.', 'error');
    }
  }

  function instagramInitials(account) {
    var label = account.display_name || account.username || 'IG';
    return label.split(/\s+/).filter(Boolean).slice(0, 2).map(function (part) { return part.charAt(0); }).join('').toUpperCase() || 'IG';
  }

  function renderInstagramAvatar(avatar, account) {
    avatar.replaceChildren();
    var imageUrl = account.profile_picture_url;
    if (imageUrl) {
      var image = document.createElement('img');
      image.src = imageUrl;
      image.alt = account.display_name || account.username || 'Instagram account';
      image.className = 'h-10 w-10 rounded-full object-cover ring-1 ring-border-hairline';
      image.onerror = function () { renderInstagramAvatar(avatar, { display_name: instagramInitials(account) }); };
      avatar.appendChild(image);
    } else {
      avatar.textContent = instagramInitials(account);
      avatar.className = 'h-10 w-10 rounded-full bg-surface-muted text-on-surface flex items-center justify-center ring-1 ring-border-hairline font-label text-label-sm font-semibold';
    }
  }

  function renderInstagramChannel(slot, account) {
    var avatar = slot.querySelector('[data-instagram-avatar]');
    var name = slot.querySelector('[data-instagram-channel-name]');
    renderInstagramAvatar(avatar, account);
    name.textContent = account.display_name || account.username || 'Instagram';
    name.title = account.username ? '@' + account.username : name.textContent;
  }

  function makeInstagramChannel(account) {
    var item = document.createElement('div');
    item.className = 'flex flex-col items-center gap-1';
    item.setAttribute('data-instagram-channel', '');
    item.innerHTML = '<div class="relative"><div data-instagram-avatar class="h-10 w-10 rounded-full bg-surface-muted text-text-muted flex items-center justify-center ring-1 ring-border-hairline"></div><span class="absolute -bottom-0.5 -right-0.5 h-4 w-4 rounded-full bg-brand-orange text-on-primary flex items-center justify-center text-[8px] font-bold ring-1 ring-surface-card">IG</span></div><span data-instagram-channel-name class="font-label text-label-xs text-on-surface"></span>';
    renderInstagramChannel(item, account);
    return item;
  }

  async function loadInstagramChannels() {
    var list = document.getElementById('calendar-channel-list');
    var first = document.getElementById('instagram-channel');
    if (!list || !first) return;
    try {
      var response = await fetch('/api/meta/instagram/accounts', { headers: { Accept: 'application/json' } });
      if (!response.ok) {
        first.querySelector('[data-instagram-channel-name]').textContent = response.status === 401 ? 'Connect Instagram' : 'Instagram unavailable';
        return;
      }
      var payload = await response.json();
      var accounts = Array.isArray(payload.accounts) ? payload.accounts : [];
      if (!accounts.length) {
        first.querySelector('[data-instagram-channel-name]').textContent = 'Connect Instagram';
        return;
      }
      renderInstagramChannel(first, accounts[0]);
      accounts.slice(1).forEach(function (account, index) {
        list.insertBefore(makeInstagramChannel(account), list.children[index + 1] || null);
      });
    } catch (error) {
      first.querySelector('[data-instagram-channel-name]').textContent = 'Instagram unavailable';
    }
  }

  async function savePost(state) {
    var previous = editingPostId ? findPost(editingPostId) : null;
    var post = collectPost(state);
    if (previous) {
      post.id = previous.id;
      post.createdAt = previous.createdAt;
      post.media = previous.media || null;
    }
    if (!post.channels.length) { setStatus('Choose at least one destination channel.', 'error'); return; }
    if (state === 'scheduled' && (!post.date || !post.time)) { setStatus('Choose a date and time before scheduling.', 'error'); return; }
    if (state === 'scheduled' && post.channels.indexOf('Instagram') !== -1 && (!post.media || !post.media.url) && !selectedFile) {
      setStatus('Attach an image or video before scheduling to Instagram.', 'error');
      return;
    }
    var draftButton = document.getElementById('composer-draft');
    var scheduleButton = document.getElementById('composer-schedule');
    draftButton.disabled = true;
    scheduleButton.disabled = true;
    try {
      if (selectedFile) {
        setStatus('Uploading media to Supabase Storage...', '');
        post.media = await uploadMedia();
      }
      var posts = getPosts();
      if (previous) posts = posts.map(function (item) { return item.id === previous.id ? post : item; });
      else posts.push(post);
      localStorage.setItem(storageKey, JSON.stringify(posts));
      if (previous && previous.media && previous.media.path && (!post.media || previous.media.path !== post.media.path)) {
        await deleteMedia(previous.media.path);
      }
      if (state === 'draft') {
        setStatus('Draft saved. You can finish scheduling it later.', 'success');
      } else if (post.channels.indexOf('Instagram') !== -1 && isDue(post)) {
        if (!post.media || !post.media.url) {
          post.publish_status = 'failed';
          replaceStoredPost(post);
          setStatus('Instagram needs an image or video before it can be published.', 'error');
        } else {
          post.publish_status = 'pending';
          replaceStoredPost(post);
          setStatus('Publishing to Instagram...', '');
          try {
            var published = await publishInstagram(post);
            post.publish_status = 'published';
            post.instagram_media_id = published.media_id || null;
            post.publishedAt = new Date().toISOString();
            replaceStoredPost(post);
            setStatus('Published to Instagram.', 'success');
          } catch (publishError) {
            post.publish_status = 'failed';
            post.publish_error = publishError instanceof Error ? publishError.message : 'Instagram publish failed.';
            replaceStoredPost(post);
            setStatus(post.publish_error, 'error');
          }
        }
      } else if (post.channels.indexOf('Instagram') !== -1) {
        post.publish_status = 'scheduled';
        replaceStoredPost(post);
        setStatus('Saved for ' + post.date + ' at ' + post.time + '. Instagram has not published it yet.', 'success');
      } else {
        setStatus('Post scheduled for ' + post.date + ' at ' + post.time + '.', 'success');
      }
      if (state === 'scheduled') renderCalendarPeriod(post.date);
      renderScheduledPosts();
      document.dispatchEvent(new CustomEvent('scout:calendar-post-created', { detail: post }));
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Unable to save the post.', 'error');
    } finally {
      draftButton.disabled = false;
      scheduleButton.disabled = false;
    }
  }

  trigger.addEventListener('click', function () { open(null); });
  closeButton.addEventListener('click', close);
  overlay.addEventListener('click', function (event) { if (event.target === overlay) close(); });
  document.addEventListener('keydown', function (event) { if (event.key === 'Escape' && !overlay.hidden) close(); });
  dropzone.addEventListener('click', function () { fileInput.click(); });
  dropzone.addEventListener('dragover', function (event) { event.preventDefault(); dropzone.classList.add('is-dragging'); });
  dropzone.addEventListener('dragleave', function () { dropzone.classList.remove('is-dragging'); });
  dropzone.addEventListener('drop', function (event) { event.preventDefault(); dropzone.classList.remove('is-dragging'); preview(event.dataTransfer.files[0]); });
  fileInput.addEventListener('change', function () { preview(fileInput.files[0]); });
  caption.addEventListener('input', function () { captionCount.textContent = caption.value.length.toLocaleString() + ' / 2,200'; });
  form.querySelectorAll('[data-insert]').forEach(function (button) {
    button.addEventListener('click', function () {
      caption.value += button.getAttribute('data-insert') || '';
      caption.dispatchEvent(new Event('input'));
      caption.focus();
    });
  });
  document.getElementById('composer-draft').addEventListener('click', function () { savePost('draft'); });
  form.addEventListener('submit', function (event) { event.preventDefault(); savePost('scheduled'); });
  renderCalendarPeriod();
  renderScheduledPosts();
  loadInstagramChannels();
  window.setInterval(publishDueInstagramPosts, 30000);
  publishDueInstagramPosts();
})();
