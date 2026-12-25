/* CreatorIndex 4.0 feature layer */
(function () {
  'use strict';
  const byId = id => document.getElementById(id);
  const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch (_) { return fallback; } };
  const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));
  const esc4 = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const fmt4 = value => Math.floor(Number(value) || 0).toLocaleString('en-US');
  let videoHistory = read('ci4_video_history', {});
  let notifications = read('ci4_notifications', []);
  let worldEvents = read('ci4_world_events', []);
  let notified = read('ci4_notified', {});
  let selectedVideo = null;

  function addNotification(title, body, key) {
    if (key && notified[key]) return;
    if (key) notified[key] = true;
    notifications.unshift({id:'ci4n' + Date.now() + Math.random(), title, body, date:new Date().toISOString(), read:false});
    notifications = notifications.slice(0, 300);
    write('ci4_notifications', notifications);
    write('ci4_notified', notified);
  }
  function addWorldEvent(title, body, type) {
    const today = new Date().toISOString().slice(0, 10);
    if (worldEvents.some(item => item.title === title && item.day === today)) return;
    worldEvents.unshift({id:'ci4e' + Date.now(), title, body, type:type || 'Platform', day:today});
    worldEvents = worldEvents.slice(0, 500);
    write('ci4_world_events', worldEvents);
    addNotification('Platform event: ' + title, body);
  }
  function captureHistory() {
    const today = new Date().toISOString().slice(0, 10);
    videos.forEach(video => {
      const points = videoHistory[video.id] || (videoHistory[video.id] = []);
      const latest = points[points.length - 1];
      if (!latest || latest.day !== today) points.push({day:today, views:Math.floor(+video.views || 0), dailyViews:Math.floor(+video.gain || 0), momentum:Math.floor(+video.trendScore || 0)});
      else {
        latest.views = Math.max(+latest.views || 0, Math.floor(+video.views || 0));
        latest.dailyViews = Math.floor(+video.gain || 0);
        latest.momentum = Math.floor(+video.trendScore || 0);
      }
      if (points.length > 730) points.splice(0, points.length - 730);
    });
    write('ci4_video_history', videoHistory);
  }
  function checkMilestones() {
    creators.forEach(creator => {
      [1000,10000,50000,100000,500000,1000000,5000000,10000000,50000000,100000000].forEach(mark => {
        if (+creator.subs >= mark) addNotification(creator.name + ' reached ' + fmt4(mark) + ' subscribers', 'A channel milestone was reached.', 'subs:' + creator.id + ':' + mark);
      });
    });
    videos.forEach(video => {
      if (+video.views >= 1000000) addNotification('Viral video: ' + video.title, 'This video passed one million views.', 'video:' + video.id + ':million');
    });
  }
  function addPage(id, title, subtitle, navText) {
    if (byId(id)) return;
    const main = document.querySelector('main.main');
    const nav = document.querySelector('nav.nav');
    if (!main || !nav) return;
    const section = document.createElement('section');
    section.className = 'page';
    section.id = id;
    section.innerHTML = '<div class="panel"><div class="panelhead"><div><h2>' + title + '</h2><p class="muted">' + subtitle + '</p></div></div><div id="' + id + 'Content"></div></div>';
    main.appendChild(section);
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = navText;
    button.dataset.ci4Page = id;
    button.addEventListener('click', () => openPage(id, title, subtitle));
    nav.appendChild(button);
  }
  function openPage(id, title, subtitle) {
    document.querySelectorAll('.page').forEach(node => node.classList.remove('active'));
    document.querySelectorAll('nav.nav button').forEach(node => node.classList.toggle('active', node.dataset.ci4Page === id));
    const target = byId(id);
    if (target) target.classList.add('active');
    if (byId('pageTitle')) byId('pageTitle').textContent = title;
    if (byId('pageSub')) byId('pageSub').textContent = subtitle;
    render4();
  }
  function makeChart(points, label) {
    if (!points.length) return '<div class="empty">History starts accumulating from this update. Earlier data is not invented.</div>';
    const width = 640, height = 180, pad = 20;
    const max = Math.max(1, ...points.map(point => +point.value || 0));
    const coords = points.map((point, index) => {
      const x = pad + index * (width - pad * 2) / Math.max(1, points.length - 1);
      const y = height - pad - (+point.value || 0) / max * (height - pad * 2);
      return x + ',' + y;
    }).join(' ');
    return '<svg viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="' + esc4(label) + '" style="width:100%;height:auto"><polyline points="' + coords + '" fill="none" stroke="var(--blue)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg><div class="ci4-labels"><span>' + esc4(points[0].label) + '</span><span>' + esc4(points[points.length - 1].label) + '</span></div>';
  }
  function renderNotifications() {
    const host = byId('ci4NotificationsContent');
    if (!host) return;
    const unread = notifications.filter(item => !item.read).length;
    host.innerHTML = '<div class="cards"><div class="stat"><small>UNREAD</small><strong>' + unread + '</strong></div><div class="stat"><small>TOTAL</small><strong>' + notifications.length + '</strong></div></div><button class="btn sm" id="ci4ReadAll">Mark all read</button>' +
      (notifications.length ? notifications.map(item => '<article class="ci4-item ' + (item.read ? '' : 'unread') + '"><div><b>' + esc4(item.title) + '</b><p class="muted">' + esc4(item.body) + '</p><small>' + new Date(item.date).toLocaleString() + '</small></div>' + (item.read ? '' : '<button class="btn sm" data-read-id="' + esc4(item.id) + '">Read</button>') + '</article>').join('') : '<div class="empty">No notifications yet. Milestones and major moments will appear here.</div>');
    byId('ci4ReadAll').onclick = () => { notifications.forEach(item => item.read = true); write('ci4_notifications', notifications); renderNotifications(); };
    host.querySelectorAll('[data-read-id]').forEach(button => button.addEventListener('click', () => {
      const item = notifications.find(entry => entry.id === button.dataset.readId);
      if (item) item.read = true;
      write('ci4_notifications', notifications);
      renderNotifications();
    }));
  }
  function renderWorld() {
    const host = byId('ci4WorldContent');
    if (!host) return;
    host.innerHTML = '<div class="cards"><div class="stat"><small>RECORDED EVENTS</small><strong>' + worldEvents.length + '</strong></div><div class="stat"><small>CREATORS TRACKED</small><strong>' + creators.length + '</strong></div></div>' +
      (worldEvents.length ? worldEvents.map(item => '<article class="ci4-item"><div><small>' + esc4(item.day) + ' · ' + esc4(item.type) + '</small><h3>' + esc4(item.title) + '</h3><p>' + esc4(item.body) + '</p></div></article>').join('') : '<div class="empty">The platform timeline begins now. Future milestones and viral moments will be recorded here.</div>');
  }
  function renderVideoAnalytics() {
    const host = byId('ci4VideoAnalyticsContent');
    if (!host) return;
    if (!selectedVideo || !videos.some(video => video.id === selectedVideo)) selectedVideo = videos[0] ? videos[0].id : null;
    if (!selectedVideo) { host.innerHTML = '<div class="empty">Add a video to start tracking its performance.</div>'; return; }
    const video = videos.find(item => item.id === selectedVideo);
    const points = videoHistory[video.id] || [];
    host.innerHTML = '<label class="muted" for="ci4VideoSelect">SELECT VIDEO</label><select class="field" id="ci4VideoSelect">' + videos.map(item => '<option value="' + esc4(item.id) + '">' + esc4(item.title) + '</option>').join('') + '</select>' +
      '<div class="cards"><div class="stat"><small>LIFETIME VIEWS</small><strong>' + fmt4(video.views) + '</strong></div><div class="stat"><small>DAILY VIEWS</small><strong>' + fmt4(video.gain) + '</strong></div><div class="stat"><small>MOMENTUM</small><strong>' + fmt4(video.trendScore) + '</strong></div></div>' +
      '<div class="panel"><h3>Lifetime views</h3>' + makeChart(points.map(point => ({label:point.day,value:point.views})), 'Lifetime views') + '</div><div class="panel"><h3>Daily views</h3>' + makeChart(points.map(point => ({label:point.day,value:point.dailyViews})), 'Daily views') + '</div>';
    byId('ci4VideoSelect').value = video.id;
    byId('ci4VideoSelect').addEventListener('change', event => { selectedVideo = event.target.value; renderVideoAnalytics(); });
  }
  function renderTrending() {
    const host = byId('ci4TrendingContent');
    if (!host) return;
    const ranked = videos.map(video => {
      const points = videoHistory[video.id] || [];
      const latest = points[points.length - 1], previous = points[points.length - 2];
      const delta = latest && previous ? Math.max(0, (+latest.views || 0) - (+previous.views || 0)) : Math.max(0, +video.gain || 0);
      return {video:video, velocity:delta};
    }).sort((a,b) => b.velocity - a.velocity);
    host.innerHTML = '<p class="muted">Ranked by most recent recorded daily view growth. The ranking becomes more precise as snapshots accumulate.</p>' +
      (ranked.length ? ranked.slice(0,50).map((item,index) => '<article class="ci4-item"><b>#' + (index + 1) + '</b><div><b>' + esc4(item.video.title) + '</b><p class="muted">' + esc4((creators.find(c => c.id === item.video.creatorId) || {}).name || 'Unknown creator') + '</p></div><strong>+' + fmt4(item.velocity) + '</strong></article>').join('') : '<div class="empty">No videos yet.</div>');
  }
  function renderAudience() {
    const host = byId('ci4AudienceContent');
    if (!host) return;
    const previous = byId('ci4CreatorSelect') ? byId('ci4CreatorSelect').value : '';
    if (!creators.length) { host.innerHTML = '<div class="empty">Add creators to view audience estimates.</div>'; return; }
    const creator = creators.find(item => item.id === previous) || creators[0];
    const groups = ['13–17','18–24','25–34','35–44','45+'];
    const values = groups.map((group,index) => {
      let hash = 2166136261;
      const source = String(creator.id) + group + index;
      for (let i=0;i<source.length;i++) { hash ^= source.charCodeAt(i); hash = Math.imul(hash,16777619); }
      return 8 + ((hash >>> 0) % 30);
    });
    const total = values.reduce((sum,value) => sum + value, 0);
    host.innerHTML = '<label class="muted" for="ci4CreatorSelect">CHANNEL</label><select class="field" id="ci4CreatorSelect">' + creators.map(item => '<option value="' + esc4(item.id) + '">' + esc4(item.name) + '</option>').join('') + '</select><div class="panel"><h3>Estimated audience age</h3>' +
      groups.map((group,index) => '<div class="ci4-bar-row"><span>' + group + '</span><div class="ci4-bar"><i style="width:' + Math.round(values[index] / total * 100) + '%"></i></div><b>' + Math.round(values[index] / total * 100) + '%</b></div>').join('') +
      '</div><p class="muted">Fictional, stable estimates for worldbuilding—not measured audience analytics.</p>';
    byId('ci4CreatorSelect').value = creator.id;
    byId('ci4CreatorSelect').addEventListener('change', renderAudience);
  }
  function render4() { renderNotifications(); renderWorld(); renderVideoAnalytics(); renderTrending(); renderAudience(); }

  // Cloud-save bridge: each CreatorIndex universe owns its own 4.0 feature data.
  window.ci4ExportState = function () {
    return JSON.parse(JSON.stringify({videoHistory, notifications, worldEvents, notified}));
  };
  window.ci4ImportState = function (state) {
    state = state && typeof state === 'object' ? state : {};
    videoHistory = state.videoHistory && typeof state.videoHistory === 'object' ? state.videoHistory : {};
    notifications = Array.isArray(state.notifications) ? state.notifications : [];
    worldEvents = Array.isArray(state.worldEvents) ? state.worldEvents : [];
    notified = state.notified && typeof state.notified === 'object' ? state.notified : {};
    write('ci4_video_history', videoHistory);
    write('ci4_notifications', notifications);
    write('ci4_world_events', worldEvents);
    write('ci4_notified', notified);
    render4();
  };

  const originalRenderAll = window.renderAll;
  if (typeof originalRenderAll === 'function') window.renderAll = function () {
    originalRenderAll();
    checkMilestones();
    captureHistory();
    render4();
  };
  const originalTick = window.continuousTick;
  if (typeof originalTick === 'function') window.continuousTick = function () {
    originalTick();
    checkMilestones();
    captureHistory();
    render4();
  };
  function init() {
    const main = document.querySelector('main.main'), nav = document.querySelector('nav.nav');
    if (!main || !nav) return;
    addPage('ci4VideoAnalytics','Video analytics','Track individual video performance over time.','▥ Video analytics');
    addPage('ci4Trending','Trending 4.0','Discover videos gaining recent momentum.','↗ Trending 4.0');
    addPage('ci4Notifications','Notifications','Milestones and important creator activity.','♢ Notifications');
    addPage('ci4Audience','Audience insights','Explore fictional audience profiles.','◎ Audience insights');
    addPage('ci4World','CreatorIndex World','A permanent timeline of platform history.','◷ CreatorIndex World');
    const style = document.createElement('style');
    style.textContent = '.ci4-item{display:flex;gap:14px;align-items:center;justify-content:space-between;padding:13px;margin:8px 0;border:1px solid var(--line);border-radius:10px;background:var(--panel)}.ci4-item>div{flex:1;min-width:0}.ci4-item p{margin:4px 0}.ci4-item small,.ci4-labels{color:var(--muted)}.ci4-item.unread{border-color:var(--blue)}.ci4-labels{display:flex;justify-content:space-between;font-size:11px}.ci4-bar-row{display:grid;grid-template-columns:75px 1fr 40px;gap:10px;align-items:center;margin:10px 0}.ci4-bar{height:9px;background:var(--line);border-radius:8px;overflow:hidden}.ci4-bar i{display:block;height:100%;background:var(--blue)}';
    document.head.appendChild(style);
    render4();
  }
  document.addEventListener('DOMContentLoaded', init);
})();