/* CreatorIndex 3.0 feature completion layer */
(function(){
 const $=id=>document.getElementById(id);
 const readLocal=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
 const saveExtras=()=>{localStorage.setItem('ci3_video_comments',JSON.stringify(videoComments));localStorage.setItem('ci3_archive_notes',JSON.stringify(archiveNotes))};
 let videoComments=readLocal('ci3_video_comments',{});
 let archiveNotes=readLocal('ci3_archive_notes',[]);
 const safeUrl=value=>{try{const u=new URL(String(value||''));return ['http:','https:'].includes(u.protocol)?u.href:''}catch{return ''}};
 const img=(url,cls='thumb')=>url?'<div class="'+cls+'"><img src="'+esc(url)+'" alt="" loading="lazy" onerror="this.parentElement.innerHTML=\'▶\'"></div>':'<div class="'+cls+'">▶</div>';
 const originalOpenVideo=window.openVideo, originalEditVideo=window.editVideo, originalSaveVideo=window.saveVideo;
 function addVideoFields(){
  const grid=$('videoForm')?.querySelector('.formgrid');if(!grid||$('vThumbnail'))return;
  grid.insertAdjacentHTML('beforeend',`
   <div class="fg full"><label>THUMBNAIL IMAGE URL (OPTIONAL)</label><input class="field" id="vThumbnail" type="url" placeholder="https://example.com/thumbnail.jpg"></div>
   <div class="fg full"><label>VIDEO DESCRIPTION</label><textarea class="field" id="vDescription" rows="3" maxlength="2000" placeholder="What is this video about?"></textarea></div>
   <div class="fg"><label>VIDEO LENGTH</label><input class="field" id="vDuration" placeholder="e.g. 12:48" maxlength="12"></div>
   <div class="fg"><label>FORMAT</label><select class="field" id="vFormat"><option value="Video">Regular video</option><option value="Short">Short</option><option value="Livestream">Livestream</option></select></div>`);
 }
 window.openVideo=function(){originalOpenVideo();addVideoFields();$('vThumbnail').value='';$('vDescription').value='';$('vDuration').value='';$('vFormat').value='Video'};
 window.editVideo=function(id){originalEditVideo(id);addVideoFields();const v=videos.find(x=>x.id===id);if(v){$('vThumbnail').value=v.thumbnail||'';$('vDescription').value=v.description||'';$('vDuration').value=v.duration||'';$('vFormat').value=v.format||'Video'}};
 window.saveVideo=function(e){
  e.preventDefault();addVideoFields();
  const id=editingVideoId,old=videos.find(v=>v.id===id),before=old?{...old}:null;
  originalSaveVideo(e);
  const target=old||videos[videos.length-1];if(!target)return;
  target.thumbnail=safeUrl($('vThumbnail').value);target.description=$('vDescription').value.trim();target.duration=$('vDuration').value.trim();target.format=$('vFormat').value;
  target.likes=Math.max(0,Math.floor(+target.likes||0));target.comments=Array.isArray(target.comments)?target.comments:[];
  persist();renderAll();
 };

 const engagementDefaults={likesMin:5,likesMax:7,smallComments:136,mediumComments:218,largeComments:300,variation:18,decayToOnePercentDays:108,decayVariation:50};
 let engagementSettings={...engagementDefaults,...readLocal('ci3_engagement_settings',{})};
 const hashNumber=value=>{let h=2166136261;for(const ch of String(value||'')){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};
 const videoVariation=(v,seed)=>{const span=Math.max(0,Math.min(60,+engagementSettings.variation||0));return 1+((hashNumber(v.id+':'+seed)%10001)/10000-0.5)*2*span/100};
 const originalMomentumUpdate=window.updateVideoMomentum;
 window.updateVideoMomentum=function(v){if(!v.uploadedAt)v.uploadedAt=dateForDay(v.uploadedDay||simDay).toISOString();const age=Math.max(0,(Date.now()-new Date(v.uploadedAt).getTime())/86400000),base=Math.max(1,+v.baseGain||+v.gain||1),baseDays=Math.max(1,Math.min(3650,+engagementSettings.decayToOnePercentDays||108)),variation=Math.max(0,Math.min(90,+engagementSettings.decayVariation||0)),days=baseDays*(1+((hashNumber(v.id+':decay')%10001)/10000-.5)*2*variation/100),decay=Math.pow(.01,age/days),viral=+v.viralFactor||1;v.gain=Math.max(1,Math.floor(base*decay));const c=creators.find(x=>x.id===v.creatorId),audience=Math.max(500,(+c?.subs||0)*.25),velocity=v.gain/audience;v.trendScore=Math.max(0,Math.round((velocity*100+Math.log10((+v.views||0)+1)*4)*Math.pow(.82,age/7)*viral));v.trending=v.trendScore>=120};
 const engagementLikes=v=>{const lo=Math.max(1,Math.min(1000,+engagementSettings.likesMin||5)),hi=Math.max(lo,Math.min(1000,+engagementSettings.likesMax||7));const baseRatio=lo+(hashNumber(v.id+':likes')%10001)/10000*(hi-lo);const ratio=Math.max(1,baseRatio*videoVariation(v,'likes'));return Math.floor(Math.max(0,+v.views||0)/ratio)+Math.max(0,Math.floor(+v.manualLikes||+v.likes||0))};
 const engagementCommentRate=v=>{const c=creators.find(x=>x.id===v.creatorId),subs=+c?.subs||0;return Math.max(1,subs>=500000?(+engagementSettings.largeComments||300):subs>=50000?(+engagementSettings.mediumComments||218):(+engagementSettings.smallComments||136))*videoVariation(v,'comments')};
 const engagementCommentCount=v=>Math.floor(Math.max(0,+v.views||0)/engagementCommentRate(v))+(videoComments[v.id]||[]).length+(Array.isArray(v.comments)?v.comments.length:0);
 function addEngagementSettings(){
  if($('engagementSettings'))return;
  const nav=document.querySelector('.side .nav');if(nav){const b=document.createElement('button');b.type='button';b.textContent='⚙ Engagement';b.onclick=()=>showEngagementSettings();nav.appendChild(b)}
  const main=document.querySelector('.main');if(!main)return;
  const page=document.createElement('section');page.className='page';page.id='engagementSettings';
  page.innerHTML='<div class="panel"><div class="panelhead"><div><h2>Engagement simulation</h2><p class="muted">Control how likes and comments scale with video views.</p></div><button class="btn sm" onclick="resetEngagementSettings()">Reset defaults</button></div><div class="formgrid"><div class="fg"><label>MIN VIEWS PER LIKE</label><input class="field" id="engLikesMin" type="number" min="1" max="1000"></div><div class="fg"><label>MAX VIEWS PER LIKE</label><input class="field" id="engLikesMax" type="number" min="1" max="1000"></div><div class="fg"><label>SMALL CHANNEL · VIEWS PER COMMENT</label><input class="field" id="engSmall" type="number" min="1" max="100000"></div><div class="fg"><label>MEDIUM CHANNEL · VIEWS PER COMMENT</label><input class="field" id="engMedium" type="number" min="1" max="100000"></div><div class="fg"><label>LARGE CHANNEL · VIEWS PER COMMENT</label><input class="field" id="engLarge" type="number" min="1" max="100000"></div><div class="fg"><label>VIDEO-TO-VIDEO VARIATION (%)</label><input class="field" id="engVariation" type="number" min="0" max="60"></div><div class="fg"><label>BASE DAYS TO REACH 1% OF PEAK DAILY VIEWS</label><input class="field" id="engDecayDays" type="number" min="1" max="3650"></div><div class="fg"><label>VIDEO-TO-VIDEO DECAY VARIATION (%)</label><input class="field" id="engDecayVariation" type="number" min="0" max="90"></div></div><p class="muted" style="margin-top:12px">Channel tiers: small = under 50,000 subscribers · medium = 50,000–499,999 · large = 500,000+. Lower views-per-comment numbers mean more comments. Each video gets a consistent individual rate. Video decay uses the base duration plus a stable per-video variation. For example, 50% variation lets individual videos decay up to 50% faster or slower than the base duration.</p><div class="modalfoot"><button class="btn primary" onclick="saveEngagementSettings()">Save engagement settings</button></div><div id="engagementStatus" class="muted" role="status"></div></div>';
  main.appendChild(page);fillEngagementSettings();
 }
 function fillEngagementSettings(){const map={engLikesMin:'likesMin',engLikesMax:'likesMax',engSmall:'smallComments',engMedium:'mediumComments',engLarge:'largeComments',engVariation:'variation',engDecayDays:'decayToOnePercentDays',engDecayVariation:'decayVariation'};Object.entries(map).forEach(([id,key])=>{if($(id))$(id).value=engagementSettings[key]})}
 window.showEngagementSettings=function(){document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));document.querySelectorAll('.side .nav button[data-page]').forEach(b=>b.classList.remove('active'));$('engagementSettings')?.classList.add('active');const title=$('pageTitle'),sub=$('pageSub');if(title)title.textContent='Engagement settings';if(sub)sub.textContent='Customize simulated video likes and comments.';fillEngagementSettings()};
 window.saveEngagementSettings=function(){const readNum=(id,min,max)=>Math.max(min,Math.min(max,Math.floor(+$ (id)?.value||min)));const next={likesMin:readNum('engLikesMin',1,1000),likesMax:readNum('engLikesMax',1,1000),smallComments:readNum('engSmall',1,100000),mediumComments:readNum('engMedium',1,100000),largeComments:readNum('engLarge',1,100000),variation:readNum('engVariation',0,60),decayToOnePercentDays:readNum('engDecayDays',1,3650),decayVariation:readNum('engDecayVariation',0,90)};if(next.likesMax<next.likesMin)next.likesMax=next.likesMin;engagementSettings=next;localStorage.setItem('ci3_engagement_settings',JSON.stringify(next));renderAll();fillEngagementSettings();if($('engagementStatus'))$('engagementStatus').textContent='Saved. Engagement counts have been updated.'};
 window.resetEngagementSettings=function(){engagementSettings={...engagementDefaults};localStorage.setItem('ci3_engagement_settings',JSON.stringify(engagementSettings));fillEngagementSettings();renderAll();if($('engagementStatus'))$('engagementStatus').textContent='Default engagement rates restored.'};

 function videoCard(v,creator,compact=false){
  const comments=videoComments[v.id]||[];
  return '<article class="video-card v3-video">'+img(v.thumbnail)+( '<div style="flex:1;min-width:0"><h3>'+esc(v.title)+'</h3><small>'+esc(creator?.name||'Unknown creator')+' · '+esc(v.category||'Other')+' · '+esc(v.format||'Video')+(v.duration?' · '+esc(v.duration):'')+'</small><p class="muted v3-desc">'+esc(v.description||'No description added.')+'</p><div class="v3-actions"><b>'+fmt(v.views)+' views</b><button class="btn sm" onclick="toggleVideoLike(\''+v.id+'\')">♥ '+fmt(engagementLikes(v))+'</button><button class="btn sm" onclick="toggleVideoComments(\''+v.id+'\')">Comments · '+fmt(engagementCommentCount(v))+'</button>'+(creator?'<button class="btn sm" onclick="viewProfile(\''+creator.id+'\')">Channel</button>':'')+'<button class="btn sm" onclick="editVideo(\''+v.id+'\')">Edit</button></div><div id="v3comments-'+esc(v.id)+'" class="v3-commentbox" style="display:none"><div class="v3-commentlist">'+comments.map(c=>'<p><b>'+esc(c.author)+'</b> '+esc(c.text)+'</p>').join('')+'</div><form onsubmit="addVideoComment(event,\''+v.id+'\')"><input class="field" name="comment" maxlength="300" placeholder="Write a comment…" required><button class="btn sm primary">Post</button></form></div></div>')+'</article>';
 }
 window.toggleVideoLike=function(id){const v=videos.find(x=>x.id===id);if(!v)return;if(v.manualLikes===undefined)v.manualLikes=Math.max(0,Math.floor(+v.likes||0));v.manualLikes++;persist();renderAll()};
 window.toggleVideoComments=function(id){const el=$('v3comments-'+id);if(el)el.style.display=el.style.display==='none'?'block':'none'};
 window.addVideoComment=function(e,id){e.preventDefault();const v=videos.find(x=>x.id===id),input=e.currentTarget.elements.comment,text=input.value.trim();if(!v||!text)return;(videoComments[id]||(videoComments[id]=[])).push({author:'You',text,date:new Date().toISOString()});saveExtras();renderAll();const box=$('v3comments-'+id);if(box)box.style.display='block'};
 window.renderYouTube=function(){
  if(!$('youtubeFeed'))return;videos.forEach(updateVideoMomentum);
  const q=($('ytSearch')?.value||'').toLowerCase(),cat=$('ytCategory')?.value||'all';
  const rows=videos.filter(v=>{const c=creators.find(x=>x.id===v.creatorId);return(v.title||'').toLowerCase().includes(q)||(c?.name||'').toLowerCase().includes(q)}).filter(v=>cat==='all'||v.category===cat).sort((a,b)=>(+b.views||0)-(+a.views||0));
  $('youtubeFeed').innerHTML=rows.map(v=>videoCard(v,creators.find(c=>c.id===v.creatorId))).join('')||'<div class="empty">No videos match your search.</div>';
 };
 const oldTrendingRender=window.renderTrending;
 window.renderTrending=function(){oldTrendingRender();const host=$('videoList');if(!host)return;host.querySelectorAll('.video-card').forEach(card=>{const heading=card.querySelector('h3')?.textContent||'',clean=heading.replace(/^\\d+\\.\\s*/,''),v=videos.find(x=>x.title===clean);if(v){const fresh=document.createElement('div');fresh.innerHTML=videoCard(v,creators.find(c=>c.id===v.creatorId));card.replaceWith(fresh.firstElementChild)}})};
 const oldChannelRender=window.renderChannelPage;
 window.renderChannelPage=function(){
  oldChannelRender();const c=creators.find(x=>x.id===activeChannelId);if(!c)return;
  const tab=$('profileContent');if(!tab)return;
  tab.querySelectorAll('.video-card').forEach(card=>{const title=card.querySelector('h3')?.textContent,v=videos.find(x=>x.creatorId===c.id&&x.title===title);if(v){const fresh=document.createElement('div');fresh.innerHTML=videoCard(v,c);card.replaceWith(fresh.firstElementChild)}});
  const about=tab.querySelector('.panel');if(activeChannelTab==='about'&&about){const links=[['Website',c.website],['Social 1',c.social1],['Social 2',c.social2]].filter(x=>safeUrl(x[1]));about.insertAdjacentHTML('beforeend',links.map(x=>'<p><b>'+x[0]+':</b> <a target="_blank" rel="noopener noreferrer" href="'+esc(safeUrl(x[1]))+'">'+esc(x[1])+'</a></p>').join(''))}
 };
 function addCollabGraph(){
  const page=$('collabs');if(!page||$('v3Network'))return;
  const list=$('collabList');if(!list)return;
  const panel=document.createElement('div');panel.className='panel';panel.innerHTML='<div class="panelhead"><h2>Creator connection network</h2><span class="muted">Collabs and rivalries</span></div><div id="v3Network" class="v3-network"></div>';list.parentNode.insertBefore(panel,list);
 }
 const oldRenderCollabs=window.renderCollabs;
 window.renderCollabs=function(){oldRenderCollabs();addCollabGraph();const host=$('v3Network');if(!host)return;
  const nodes=creators.slice(0,40),w=720,h=360,cx=w/2,cy=h/2,r=Math.min(145,40+nodes.length*5),pos={};
  nodes.forEach((c,i)=>{const angle=2*Math.PI*i/Math.max(1,nodes.length)-Math.PI/2;pos[c.id]={x:cx+Math.cos(angle)*r,y:cy+Math.sin(angle)*r}});
  const edges=collabs.filter(x=>pos[x.a]&&pos[x.b]).map(x=>'<line x1="'+pos[x.a].x+'" y1="'+pos[x.a].y+'" x2="'+pos[x.b].x+'" y2="'+pos[x.b].y+'" stroke="'+(String(x.kind).toLowerCase().includes('rival')?'#ff6475':'#70d6ad')+'" stroke-width="2" opacity=".7"/>').join('');
  const circles=nodes.map(c=>'<g><circle cx="'+pos[c.id].x+'" cy="'+pos[c.id].y+'" r="18" fill="#344967" stroke="#a9c4ef"/><text x="'+pos[c.id].x+'" y="'+(pos[c.id].y+32)+'" fill="#eaf0fa" text-anchor="middle" font-size="10">'+esc(c.name.slice(0,15))+'</text></g>').join('');
  host.innerHTML=nodes.length?'<svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="Creator collaboration network">'+edges+circles+'</svg><p class="muted">Green lines represent collaborations; pink lines represent rivalries. Creators without connections appear as standalone nodes.</p>':'<div class="empty">Add creators to build the network.</div>';
 };
 const oldAddCollab=window.addCollab;
 window.addCollab=function(){if(creators.length<2){toast('You need at least two creators');return}let modal=$('v3CollabModal');if(!modal){modal=document.createElement('div');modal.id='v3CollabModal';modal.className='modalback';modal.innerHTML='<div class="modal"><div class="panelhead"><h2>New creator connection</h2><button class="iconbtn" type="button" onclick="closeModal(\'v3CollabModal\')">✕</button></div><form id="v3CollabForm" onsubmit="saveCreatorConnection(event)"><div class="formgrid"><div class="fg"><label>FIRST CREATOR</label><select class="field" id="v3CollabA" required></select></div><div class="fg"><label>SECOND CREATOR</label><select class="field" id="v3CollabB" required></select></div><div class="fg"><label>CONNECTION TYPE</label><select class="field" id="v3CollabKind"><option>Collaboration</option><option>Rivalry</option></select></div><div class="fg full"><label>DESCRIPTION</label><input class="field" id="v3CollabNote" maxlength="180" placeholder="A short description"></div></div><div class="modalfoot"><button type="button" class="btn" onclick="closeModal(\'v3CollabModal\')">Cancel</button><button class="btn primary">Create connection</button></div></form></div>';document.body.appendChild(modal)}
  const options=creators.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name)+'</option>').join('');$('v3CollabA').innerHTML=options;$('v3CollabB').innerHTML=options;$('v3CollabB').selectedIndex=1;$('v3CollabModal').classList.add('show');
 };
 window.saveCreatorConnection=function(e){e.preventDefault();const a=creators.find(c=>c.id===$('v3CollabA').value),b=creators.find(c=>c.id===$('v3CollabB').value);if(!a||!b||a.id===b.id){toast('Choose two different creators');return}const kind=$('v3CollabKind').value,note=$('v3CollabNote').value.trim()||'A new creator connection.';collabs.push({id:'x'+Date.now(),a:a.id,b:b.id,kind,note,day:simDay,date:new Date().toISOString()});log(kind+' added',a.name+' × '+b.name);persistV3();closeModal('v3CollabModal');renderAll();toast('Creator connection added')};
 function addArchive(){
  const page=$('history');if(!page||$('v3Archive'))return;
  const panel=document.createElement('div');panel.className='panel';panel.id='v3Archive';panel.innerHTML='<div class="panelhead"><h2>Historical archive</h2><div class="toolbar"><select class="field" id="v3ArchiveYear" onchange="renderArchive()"><option value="all">All years</option></select><button class="btn sm" onclick="exportHistoryArchive()">Export archive CSV</button></div></div><div id="v3ArchiveStats" class="cards"></div><div id="v3ArchiveTable" class="tablewrap"></div>';
  page.appendChild(panel);
 }
 window.renderArchive=function(){addArchive();const dates=history.map(x=>new Date(x.date||dateForDay(x.day))).filter(d=>Number.isFinite(d.getTime())),years=[...new Set(dates.map(d=>d.getFullYear()))].sort((a,b)=>b-a),select=$('v3ArchiveYear'),prior=select.value;select.innerHTML='<option value="all">All years</option>'+years.map(y=>'<option value="'+y+'">'+y+'</option>').join('');select.value=years.includes(+prior)?prior:'all';const selected=select.value,rows=history.filter(x=>selected==='all'||new Date(x.date||dateForDay(x.day)).getFullYear()===+selected).slice().reverse();const start=rows[rows.length-1],end=rows[0],total=x=>x?.items?.reduce((s,c)=>s+(+c.subs||0),0)||0; $('v3ArchiveStats').innerHTML=[['SNAPSHOTS',rows.length],['FIRST TOTAL',start?fmt(total(start)):'—'],['LATEST TOTAL',end?fmt(total(end)):'—'],['CREATORS TRACKED',creators.length]].map(x=>'<div class="stat"><small>'+x[0]+'</small><strong>'+x[1]+'</strong></div>').join('');$('v3ArchiveTable').innerHTML=rows.length?'<table><thead><tr><th>Date</th><th>Total subscribers</th><th>Total views</th><th>Channels tracked</th></tr></thead><tbody>'+rows.slice(0,250).map(x=>'<tr><td>'+new Date(x.date||dateForDay(x.day)).toLocaleDateString()+'</td><td>'+fmt(total(x))+'</td><td>'+fmt(x.items.reduce((s,c)=>s+(+c.views||0),0))+'</td><td>'+x.items.length+'</td></tr>').join('')+'</tbody></table>':'<div class="empty">No snapshots for this period yet. The archive builds from recorded history and never invents earlier data.</div>'};
 window.exportHistoryArchive=function(){const rows=[['date','total_subscribers','total_views','channels']];history.forEach(x=>rows.push([new Date(x.date||dateForDay(x.day)).toISOString(),x.items.reduce((s,c)=>s+(+c.subs||0),0),x.items.reduce((s,c)=>s+(+c.views||0),0),x.items.length]));const csv=rows.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\n');const a=document.createElement('a'),url=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.href=url;a.download='creatorindex-history.csv';a.click();URL.revokeObjectURL(url)};
 const oldHistoryRender=window.renderHistory;window.renderHistory=function(){oldHistoryRender();renderArchive()};
 const oldRenderAll=window.renderAll;window.renderAll=function(){oldRenderAll();if($('collabs')?.classList.contains('active'))renderCollabs();if($('history')?.classList.contains('active'))renderArchive()};
 document.addEventListener('DOMContentLoaded',()=>{addVideoFields();addCollabGraph();addArchive();addEngagementSettings();});
 const style=document.createElement('style');style.textContent=`
 .v3-video{align-items:start}.v3-video .thumb{height:120px;overflow:hidden}.v3-video .thumb img{width:100%;height:100%;object-fit:cover}.v3-desc{white-space:normal;margin:7px 0}.v3-actions{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:8px}.v3-commentbox{margin-top:10px;padding:10px;background:#0a1018;border:1px solid var(--line);border-radius:9px}.v3-commentbox form{display:flex;gap:7px;margin-top:8px}.v3-commentbox input{flex:1;min-width:0}.v3-commentlist p{margin:5px 0;white-space:normal}.v3-network svg{width:100%;height:auto;max-height:420px;background:#0b111b;border-radius:12px}.v3-network p{font-size:11px}
 `;document.head.appendChild(style);
})();
