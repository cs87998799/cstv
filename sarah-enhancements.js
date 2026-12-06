/* Sarah TV Enhancements — local-first, no API keys required.
   Defensive add-on: preserves the existing player and channel data model. */
(function () {
  'use strict';
  const SMART_CENTER_ENABLED = false; // user requested the Smart Center interface to stay off
  const KEY = {
    pending: 'sarah_tv_failed_channels_v1',
    blocked: 'sarah_tv_manual_blocked_channels_v1',
    favorites: 'sarah_tv_local_favorites_v1',
    parental: 'sarah_tv_parental_v1',
    sleep: 'sarah_tv_sleep_timer_v1'
  };
  const $ = (id) => document.getElementById(id);
  const read = (key, fallback) => { try { const v = JSON.parse(localStorage.getItem(key)); return v == null ? fallback : v; } catch (_) { return fallback; } };
  const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (_) { return false; } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const getChannels = () => { try { return Array.isArray(CHANNELS) ? CHANNELS : []; } catch (_) { return []; } };
  const nameKey = (s) => String(s || '').toLowerCase().replace(/\([^)]*\)|\[[^\]]*\]/g,' ').replace(/\b(hd|sd|fhd|uhd|4k|live|tv|channel|1080p|720p|576p|480p|360p)\b/g,' ').replace(/[^a-z0-9\u0980-\u09ff]+/g,'').trim(); 
  const pendingIds = () => read(KEY.pending, []);
  const blockedIds = () => read(KEY.blocked, []);
  const favIds = () => { try { return Array.isArray(state.favorites) ? state.favorites.map(String) : read(KEY.favorites, []); } catch (_) { return read(KEY.favorites, []); } };
  const byId = (id) => getChannels().find(c => String(c.id) === String(id));
  const notify = (msg) => {
    const box = $('toastBox');
    if (box) { box.textContent = msg; box.classList.remove('hidden'); clearTimeout(notify._t); notify._t = setTimeout(() => box.classList.add('hidden'), 2600); }
    else console.info('[Sarah TV]', msg);
  };

  function addStyles() {
    if ($('sarah-enhancements-css')) return;
    const st = document.createElement('style'); st.id = 'sarah-enhancements-css';
    st.textContent = `
      #sarahToolsPanel{margin:12px 0;padding:14px;border:1px solid rgba(255,255,255,.12);border-radius:20px;background:linear-gradient(135deg,rgba(30,27,75,.72),rgba(17,24,39,.88));color:#f8fafc}
      .sarah-tools-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px}
      .sarah-tools-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
      .sarah-tool-card{min-width:0;text-align:left;padding:12px;border:1px solid rgba(255,255,255,.12);border-radius:14px;background:rgba(255,255,255,.055);color:#fff}
      .sarah-tool-card:focus-visible,.sarah-tool-card:focus{outline:2px solid #c4b5fd;outline-offset:3px}
      .sarah-tool-card b{display:block;font-size:13px;margin-bottom:4px}.sarah-tool-card small{color:#aab3c5;font-size:11px;line-height:1.35}
      .sarah-pill{display:inline-flex;padding:3px 8px;border-radius:99px;font-size:10px;background:rgba(255,255,255,.1);color:#dbeafe}
      #sarahEnhModal{position:fixed;inset:0;z-index:100100;background:rgba(0,0,0,.78);display:none;align-items:center;justify-content:center;padding:16px}
      #sarahEnhModal.open{display:flex}#sarahEnhModal .sarah-dialog{width:min(680px,100%);max-height:85vh;overflow:auto;background:#111827;color:#f8fafc;border:1px solid rgba(255,255,255,.15);border-radius:22px;padding:18px;box-shadow:0 24px 80px #0009}
      .sarah-dialog h3{font-size:18px;font-weight:800;margin:0 0 12px}.sarah-dialog p{font-size:12px;color:#aab3c5}
      .sarah-action{padding:9px 12px;border-radius:11px;background:#6d28d9;color:white;font-size:12px;font-weight:700}
      .sarah-action.secondary{background:rgba(255,255,255,.1);color:#e5e7eb}.sarah-action.danger{background:#991b1b}
      .sarah-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 0;border-bottom:1px solid rgba(255,255,255,.08)}
      .sarah-row:last-child{border-bottom:0}.sarah-muted{font-size:11px;color:#94a3b8}
      .sarah-input{width:100%;background:#020617;border:1px solid #475569;border-radius:10px;padding:10px;color:white}
      .sarah-match{padding:11px;border:1px solid rgba(255,255,255,.1);border-radius:14px;background:rgba(255,255,255,.045);margin:8px 0}
      .sarah-match strong{font-size:13px}.sarah-match small{display:block;color:#9ca3af;margin-top:4px}
      @media(min-width:700px){.sarah-tools-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
      #playerModal.sarah-mini-player{position:fixed!important;inset:auto 12px 78px auto!important;width:min(360px,calc(100vw - 24px))!important;height:220px!important;max-height:42vh!important;display:block!important;z-index:100000!important;border-radius:18px!important;overflow:hidden!important;background:#000!important;box-shadow:0 16px 48px #000b!important}
      #playerModal.sarah-mini-player #playerViewport{height:100%!important;max-height:100%!important}
      @media(prefers-reduced-motion:reduce){#sarahToolsPanel *{scroll-behavior:auto!important;transition:none!important;animation:none!important}}
    `;
    document.head.appendChild(st);
  }

  function modal(title, body) {
    let root = $('sarahEnhModal');
    if (!root) { root = document.createElement('div'); root.id = 'sarahEnhModal'; root.innerHTML = '<div class="sarah-dialog" role="dialog" aria-modal="true"><div class="sarah-tools-head"><h3 id="sarahEnhTitle"></h3><button class="sarah-action secondary" id="sarahEnhClose" type="button">Close ✕</button></div><div id="sarahEnhBody"></div></div>'; document.body.appendChild(root); root.addEventListener('click', e => { if (e.target === root) root.classList.remove('open'); }); $('sarahEnhClose').onclick = () => root.classList.remove('open'); }
    $('sarahEnhTitle').textContent = title; $('sarahEnhBody').innerHTML = body; root.classList.add('open'); return $('sarahEnhBody');
  }

  function renderPending() {
    const ids = pendingIds(); const rows = ids.map(id => byId(id)).filter(Boolean);
    const blocked = blockedIds().map(id=>byId(id)).filter(Boolean);
    const html = rows.length ? rows.map(c => '<div class="sarah-row"><div><b>'+esc(c.name)+'</b><div class="sarah-muted">'+esc(c.category || 'Live TV')+'</div></div><div class="flex gap-2"><button class="sarah-action danger" data-sarah-block="'+esc(c.id)+'">Block</button><button class="sarah-action secondary" data-sarah-keep="'+esc(c.id)+'">Keep</button></div></div>').join('') : '<p>No channels are waiting for review. Failed channels will remain visible until you approve blocking.</p>';
    const blockedHtml = blocked.length ? '<h4 style="font-weight:800;margin-top:16px">Manually blocked channels</h4>'+blocked.map(c=>'<div class="sarah-row"><span>'+esc(c.name)+'</span><button class="sarah-action secondary" data-sarah-unblock="'+esc(c.id)+'">Unblock</button></div>').join('') : '';
    const b = modal('Failed Channel Review', '<p>শুধু আপনার অনুমোদনেই Channel Block হবে।</p>'+html+blockedHtml);
    b.querySelectorAll('[data-sarah-block]').forEach(btn => btn.onclick = () => { const id=String(btn.dataset.sarahBlock); const a=blockedIds(); if(!a.includes(id)) a.push(id); write(KEY.blocked,a); write(KEY.pending,pendingIds().filter(x=>String(x)!==id)); notify('Channel manually blocked'); location.reload(); });
    b.querySelectorAll('[data-sarah-keep]').forEach(btn => btn.onclick = () => { write(KEY.pending,pendingIds().filter(x=>String(x)!==btn.dataset.sarahKeep)); notify('Channel kept available'); renderPending(); });
    b.querySelectorAll('[data-sarah-unblock]').forEach(btn => btn.onclick = () => { write(KEY.blocked,blockedIds().filter(x=>String(x)!==btn.dataset.sarahUnblock)); notify('Channel unblocked'); location.reload(); });
  }

  function duplicateScan() {
    const map = new Map(), duplicates = [];
    getChannels().forEach(c => { const k=nameKey(c.name); if(!k)return; if(map.has(k)) duplicates.push({name:c.name, first:map.get(k), id:c.id}); else map.set(k,c.name); });
    return duplicates;
  }

  async function playlistHealth() {
    const ch = getChannels(), dups=duplicateScan(), pending=pendingIds().length, blocked=blockedIds().length;
    const body = modal('Playlist Health Report',
      '<div class="sarah-row"><span>Auto refresh</span><span class="sarah-pill">Every 6 hours when idle</span></div><button class="sarah-action secondary" id="sarahPlaylistRefresh">↻ Refresh playlists now</button>'+
      '<div class="sarah-tools-grid">'+
      '<div class="sarah-match"><strong>'+ch.length+'</strong><small>Loaded channels</small></div>'+
      '<div class="sarah-match"><strong>'+dups.length+'</strong><small>Possible duplicates</small></div>'+
      '<div class="sarah-match"><strong>'+pending+'</strong><small>Failed — pending review</small></div>'+
      '<div class="sarah-match"><strong>'+blocked+'</strong><small>Manually blocked</small></div></div>'+
      '<p>Stream availability is not inferred from a simple URL request: many providers block HEAD/CORS checks. This report therefore avoids falsely marking protected streams as dead.</p>'+
      '<div class="sarah-row"><span>Playlist parser</span><span class="sarah-pill">Loaded</span></div>'+
      '<div class="sarah-row"><span>Duplicate detection</span><span class="sarah-pill">Completed</span></div>'+
      '<div class="sarah-row"><span>Stream verification</span><span class="sarah-pill">Requires playback test</span></div>'+
      (dups.length ? '<h4 style="font-weight:800;margin-top:14px">Possible duplicates</h4>'+dups.slice(0,30).map(x=>'<div class="sarah-row"><span>'+esc(x.name)+'</span><span class="sarah-muted">Duplicate candidate</span></div>').join('') : '<p>No duplicate names found.</p>'));
    const refreshBtn=$('sarahPlaylistRefresh');
    if(refreshBtn) refreshBtn.onclick=async()=>{refreshBtn.disabled=true;refreshBtn.textContent='Refreshing…';try{if(typeof refreshDynamicSources==='function'){await refreshDynamicSources();notify('Playlist refresh completed');}else notify('Refresh function unavailable');}catch(e){notify('Playlist refresh failed');}finally{refreshBtn.disabled=false;refreshBtn.textContent='↻ Refresh playlists now';}};
    return body;
  }

  const leagues = [
    ['eng.1','Premier League'],['esp.1','La Liga'],['uefa.champions','UEFA Champions League'],
    ['ger.1','Bundesliga'],['ita.1','Serie A'],['fra.1','Ligue 1']
  ];
  function formatKickoff(date) { try { return new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Dhaka',day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit',hour12:true}).format(new Date(date))+' (BD)'; } catch (_) { return date || ''; } }
  async function sportsHub() {
    const b=modal('Sports Center', '<p>Free public ESPN scoreboard feeds. Match availability depends on the competition and season.</p><div id="sarahSportsStatus" class="sarah-muted">Loading football fixtures…</div><div id="sarahSportsList"></div><div class="sarah-row"><button class="sarah-action secondary" id="sarahSportsRefresh">Refresh</button><span class="sarah-muted">Bangladesh time</span></div>');
    const load=async()=>{
      const status=$('sarahSportsStatus'), list=$('sarahSportsList'); status.textContent='Fetching free sports data…'; list.innerHTML='';
      const results=await Promise.allSettled(leagues.map(([slug])=>fetch('https://site.api.espn.com/apis/site/v2/sports/soccer/'+slug+'/scoreboard',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json();})));
      const events=[]; results.forEach((r,i)=>{if(r.status==='fulfilled'&&Array.isArray(r.value.events))r.value.events.forEach(e=>events.push({...e,_league:leagues[i][1]}));});
      const now=Date.now(), sorted=events.sort((a,b)=>new Date(a.date)-new Date(b.date));
      const live=sorted.filter(e=>e.status&&e.status.type&&e.status.type.state==='in');
      const upcoming=sorted.filter(e=>e.status&&e.status.type&&e.status.type.state==='pre');
      const recent=sorted.filter(e=>e.status&&e.status.type&&e.status.type.state==='post').slice(-5).reverse();
      const show=live.concat(upcoming).concat(recent).slice(0,35);
      status.textContent=events.length+' matches loaded • '+live.length+' live • '+upcoming.length+' upcoming';
      if(!show.length){list.innerHTML='<p>No football fixtures returned by free feeds right now. Try refresh later.</p>';return;}
      list.innerHTML=show.map(e=>{
        const comp=(e.competitions||[])[0]||{}, teams=comp.competitors||[];
        const home=teams.find(t=>t.homeAway==='home')||teams[0]||{}, away=teams.find(t=>t.homeAway==='away')||teams[1]||{};
        const state=e.status&&e.status.type&&e.status.type.state||'';
        const score=state==='pre'?'vs':(home.score||'0')+' – '+(away.score||'0');
        const badge=state==='in'?'LIVE':state==='pre'?'UPCOMING':'FINISHED';
        return '<div class="sarah-match"><div class="flex items-center justify-between gap-2"><span class="sarah-pill">'+badge+'</span><small>'+esc(e._league)+'</small></div><strong>'+esc(home.team&&home.team.displayName||'Home')+'  '+esc(score)+'  '+esc(away.team&&away.team.displayName||'Away')+'</strong><small>'+esc(formatKickoff(e.date))+' • '+esc(e.name||'Match')+'</small></div>';
      }).join('');
      const cr=await fetch('https://site.api.espn.com/apis/personalized/v2/scoreboard/header?sport=cricket&region=in&tz=Asia/Calcutta',{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null);
      const series=cr&&cr.sports&&cr.sports[0]&&cr.sports[0].leagues||[];
      const cricketEvents=[];
      series.forEach(x=>(x.events||[]).forEach(ev=>cricketEvents.push({...ev,_series:x.name||x.shortName||'Cricket'})));
      if(series.length){
        list.insertAdjacentHTML('beforeend','<h4 style="font-weight:800;margin:16px 0 6px">🏏 Cricket Series & Fixtures</h4>'+
          series.slice(0,10).map(x=>'<div class="sarah-match"><strong>'+esc(x.name||x.shortName||'Cricket Series')+'</strong><small>'+esc((x.events||[]).length)+' listed events • free ESPN series feed</small></div>').join(''));
        if(cricketEvents.length) list.insertAdjacentHTML('beforeend',cricketEvents.slice(0,18).map(ev=>{
          const teams=ev.competitors||[], score=teams.map(t=>(t.displayName||t.name||'Team')+' '+(t.score||'')).join('  •  ');
          const state=ev.fullStatus&&ev.fullStatus.type&&ev.fullStatus.type.state||ev.status||'';
          const status=state==='in'?'LIVE':state==='post'?'RESULT':state==='pre'?'UPCOMING':'CRICKET';
          return '<div class="sarah-match"><span class="sarah-pill">'+status+'</span><strong>'+esc(ev.name||ev.shortName||'Cricket fixture')+'</strong><small>'+esc(score||ev.summary||ev.fullStatus&&ev.fullStatus.longSummary||'Score details not supplied')+'</small><small>'+esc(formatKickoff(ev.date||ev.startDate||''))+' • '+esc(ev._series)+'</small></div>';
        }).join(''));
      } else {
        list.insertAdjacentHTML('beforeend','<p>Cricket series feed is currently unavailable. Football data can still be used.</p>');
      }
      const channelRows=[];
      getChannels().forEach(ch=>{
        const text=[ch.name,ch.ticker,ch.shortLabel,ch.subLabel,ch.sourceName].join(' ').toLowerCase();
        cricketEvents.concat(events).forEach(ev=>{
          const comp=(ev.competitions||[])[0]||{}, teams=ev.competitors||comp.competitors||[];
          const labels=teams.map(t=>(t.team&&(t.team.displayName||t.team.name))||t.displayName||t.name||'').filter(Boolean);
          if(labels.length>=2 && labels.every(label=>text.includes(String(label).toLowerCase()))) channelRows.push({channel:ch.name,match:ev.name||labels.join(' vs ')});
        });
      });
      list.insertAdjacentHTML('beforeend','<h4 style="font-weight:800;margin:16px 0 6px">📺 Channel–Match Detection</h4>'+
        (channelRows.length?channelRows.slice(0,10).map(x=>'<div class="sarah-match"><strong>'+esc(x.channel)+'</strong><small>'+esc(x.match)+'</small></div>').join(''):'<p>No high-confidence channel/match match found. Sarah TV will not guess a match name when the channel metadata does not support it.</p>'));
    };
    $('sarahSportsRefresh').onclick=load; await load();
  }

  function setupParental() {
    const p=read(KEY.parental,{pinHash:'',lockedCats:[]});
    const body=modal('Parental Control', '<p>PIN lock is a convenience restriction stored on this device, not tamper-proof security.</p><label class="sarah-muted">Set or change 4–8 digit PIN</label><input id="sarahPinInput" class="sarah-input" inputmode="numeric" maxlength="8" placeholder="Enter new PIN"><label class="sarah-muted" style="display:block;margin-top:12px">Locked categories (comma-separated)</label><input id="sarahLockCats" class="sarah-input" value="'+esc((p.lockedCats||[]).join(', '))+'" placeholder="Kids, Movies"><button class="sarah-action" id="sarahSaveParental" style="margin-top:12px">Save PIN & Categories</button><div style="margin-top:14px"><b>Unlock category for this session</b>'+((p.lockedCats||[]).map(c=>'<div class="sarah-row"><span>'+esc(c)+'</span><button class="sarah-action secondary" data-sarah-unlockcat="'+esc(c)+'">Unlock</button></div>').join('')||'<p>No locked categories configured.</p>')+'</div><p id="sarahParentalMsg"></p>');
    $('sarahSaveParental').onclick=async()=>{
      const pin=$('sarahPinInput').value.trim(), cats=$('sarahLockCats').value.split(',').map(x=>x.trim()).filter(Boolean);
      if(pin && !/^\d{4,8}$/.test(pin)){ $('sarahParentalMsg').textContent='PIN must contain 4–8 digits.'; return; }
      let hash=p.pinHash;
      if(pin){ const bytes=new TextEncoder().encode(pin); const digest=await crypto.subtle.digest('SHA-256',bytes); hash=Array.from(new Uint8Array(digest)).map(x=>x.toString(16).padStart(2,'0')).join(''); }
      write(KEY.parental,{pinHash:hash,lockedCats:cats}); $('sarahParentalMsg').textContent='Saved on this device.';
      notify('Parental settings saved'); window.location.reload();
    };
    body.querySelectorAll('[data-sarah-unlockcat]').forEach(btn=>btn.onclick=async()=>{
      const current=read(KEY.parental,{pinHash:'',lockedCats:[]});
      if(!current.pinHash){$('sarahParentalMsg').textContent='Set a PIN first.';return;}
      const entered=prompt('Enter parental PIN'); if(entered==null)return;
      const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(entered));
      const hash=Array.from(new Uint8Array(digest)).map(x=>x.toString(16).padStart(2,'0')).join('');
      if(hash!==current.pinHash){$('sarahParentalMsg').textContent='Incorrect PIN.';return;}
      window.__sarahUnlockedCats=window.__sarahUnlockedCats||new Set(); window.__sarahUnlockedCats.add(String(btn.dataset.sarahUnlockcat).trim().toLowerCase());
      try { if(typeof rebuildChannels==='function') rebuildChannels(); if(typeof renderAllFromChannelsJson==='function') renderAllFromChannelsJson(); } catch(_){}
      notify('Category unlocked for this session'); $('sarahEnhModal').classList.remove('open');
    });
  }

  function moonPhase(date) {
    const synodic=29.530588853, known=Date.UTC(2000,0,6,18,14);
    const age=((date.getTime()-known)/86400000%synodic+synodic)%synodic;
    const phase=age/synodic, illumination=(1-Math.cos(2*Math.PI*phase))/2;
    const names=['New Moon','Waxing Crescent','First Quarter','Waxing Gibbous','Full Moon','Waning Gibbous','Last Quarter','Waning Crescent'];
    const index=Math.round(phase*8)%8, emoji=['🌑','🌒','🌓','🌔','🌕','🌖','🌗','🌘'][index];
    return {age,illumination,index,name:names[index],emoji};
  }
  function utilityHub() {
    const m=moonPhase(new Date()), body=modal('Sarah TV Utilities',
      '<div class="sarah-match"><strong>🌙 Moon Phase</strong><div style="font-size:34px;margin:8px 0">'+m.emoji+'</div><strong>'+m.name+'</strong><small>Illumination approx. '+Math.round(m.illumination*100)+'% • Lunar age '+m.age.toFixed(1)+' days</small></div>'+
      '<div class="sarah-match"><strong>🌙 Hijri Calendar</strong><small>Existing Sarah TV sunset-based Hijri widget remains active. Local moon sighting may differ by one day.</small></div>'+
      '<div class="sarah-match"><strong>⏰ Sleep Timer</strong><div class="flex flex-wrap gap-2" style="margin-top:10px">'+[15,30,45,60,90].map(n=>'<button class="sarah-action" data-sarah-sleep="'+n+'">'+n+' min</button>').join('')+'<button class="sarah-action secondary" data-sarah-sleep="0">Cancel</button></div><small id="sarahSleepStatus"></small></div>');
    body.querySelectorAll('[data-sarah-sleep]').forEach(btn=>btn.onclick=()=>setSleepTimer(Number(btn.dataset.sarahSleep)));
    updateSleepStatus();
  }
  let sleepTimeout=null, sleepInterval=null;
  function setSleepTimer(minutes) {
    clearTimeout(sleepTimeout); clearInterval(sleepInterval);
    if(!minutes){write(KEY.sleep,null);updateSleepStatus();notify('Sleep timer cancelled');return;}
    const until=Date.now()+minutes*60000; write(KEY.sleep,{until});
    sleepTimeout=setTimeout(stopPlayback,minutes*60000); updateSleepStatus(); notify('Sleep timer set: '+minutes+' minutes');
  }
  function updateSleepStatus(){
    const el=$('sarahSleepStatus'); if(!el)return;
    const s=read(KEY.sleep,null); if(!s||!s.until){el.textContent='No active timer';return;}
    const left=Math.max(0,Math.ceil((s.until-Date.now())/60000));el.textContent=left+' minutes remaining';
    if(!sleepInterval)sleepInterval=setInterval(updateSleepStatus,30000);
  }
  function stopPlayback(){
    try{const modalEl=$('playerModal'); const vids=modalEl?modalEl.querySelectorAll('video'):document.querySelectorAll('video'); vids.forEach(v=>{try{v.pause();}catch(_){}}); }catch(_){}
    write(KEY.sleep,null); clearInterval(sleepInterval); sleepInterval=null; notify('Sleep timer: playback paused');
  }

  async function diagnostics() {
    const b=modal('Diagnostics Center','<p id="sarahDiagStatus">Running safe checks…</p><div id="sarahDiagRows"></div><button class="sarah-action secondary" id="sarahDiagCopy">Copy Report</button>');
    const rows=[];
    const add=(name,status,detail)=>rows.push({name,status,detail});
    add('Channel data',getChannels().length?'PASS':'WARN',getChannels().length+' channels in memory');
    add('Local storage',(()=>{try{localStorage.setItem('__sarah_test','1');localStorage.removeItem('__sarah_test');return true}catch(_){return false}})()?'PASS':'FAIL','Favorites and preferences');
    add('Playlist parser',typeof fetchM3UChannels==='function'?'PASS':'WARN','M3U parser availability');
    add('Player element',$('playerModal')?'PASS':'WARN','Player modal presence');
    add('Hijri widget',document.querySelector('[id*="hijri"],[class*="hijri"]')?'PASS':'INFO','Existing calendar detection');
    const net=await fetch('https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/scoreboard',{cache:'no-store'}).then(r=>r.ok?'PASS':'WARN').catch(()=>'WARN');
    add('Free sports feed',net,'ESPN public scoreboard reachability');
    $('sarahDiagRows').innerHTML=rows.map(x=>'<div class="sarah-row"><span>'+esc(x.name)+'<small class="sarah-muted" style="display:block">'+esc(x.detail)+'</small></span><span class="sarah-pill">'+esc(x.status)+'</span></div>').join('');
    $('sarahDiagStatus').textContent='Completed '+rows.length+' checks. Stream playback itself is not interrupted.';
    $('sarahDiagCopy').onclick=()=>{const text=rows.map(x=>x.status+' | '+x.name+' | '+x.detail).join('\n'); if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(text).then(()=>notify('Diagnostic report copied')).catch(()=>notify('Copy not available'));};
  }

  function openMiniPlayer() {
    const pm=$('playerModal'); if(!pm){notify('Open a channel first');return;}
    pm.classList.toggle('sarah-mini-player');
    if(pm.classList.contains('sarah-mini-player')) notify('Mini Player mode — use Restore to return to full screen');
  }
  function addMiniButton() {
    const pm=$('playerModal'); if(!pm||$('sarahMiniToggle'))return;
    const btn=document.createElement('button');btn.id='sarahMiniToggle';btn.type='button';btn.className='sarah-action secondary';btn.textContent='▣ Mini';
    btn.style.cssText='position:absolute;top:12px;right:58px;z-index:100010;padding:7px 10px';
    btn.onclick=()=>{pm.classList.toggle('sarah-mini-player');btn.textContent=pm.classList.contains('sarah-mini-player')?'↗ Restore':'▣ Mini';};
    pm.appendChild(btn);
  }

  function renderHomeQuickAccess() {
    const hero=$('heroWrap'); if(!hero||$('sarahHomeQuickAccess'))return;
    const strip=document.createElement('div');strip.id='sarahHomeQuickAccess';strip.className='px-4 -mt-2';
    strip.innerHTML='<div class="flex gap-2 overflow-x-auto" style="scrollbar-width:none">'+
      '<button class="sarah-action" data-sarah-home="sports">⚽ Sports Center</button>'+
      '<button class="sarah-action secondary" data-sarah-home="mylist">★ My List</button>'+
      '<button class="sarah-action secondary" data-sarah-home="utilities">🌙 Moon & Timer</button></div>';
    hero.insertAdjacentElement('afterend',strip);
    strip.addEventListener('click',e=>{const btn=e.target.closest('[data-sarah-home]');if(!btn)return;const k=btn.dataset.sarahHome;
      if(k==='sports'){try{document.querySelector('[data-nav="score"]').click();setTimeout(sportsHub,180);}catch(_){sportsHub();}}
      if(k==='mylist'){try{document.querySelector('[data-nav="mylist"]').click();}catch(_){}}
      if(k==='utilities')utilityHub();
    });
  }

  function renderPanel() {
    if(!SMART_CENTER_ENABLED){const old=$('sarahToolsPanel');if(old)old.remove();return;}
    const score=$('viewScore'); if(!score||$('sarahToolsPanel'))return;
    const panel=document.createElement('div');panel.id='sarahToolsPanel';
    panel.innerHTML='<div class="sarah-tools-head"><div><b style="font-size:16px">Sarah TV Smart Center</b><div class="sarah-muted">Live entertainment • device-local tools</div></div><span class="sarah-pill">Enhanced</span></div>'+
      '<div class="sarah-tools-grid">'+
      '<button class="sarah-tool-card" data-sarah-tool="sports"><b>⚽ Sports Center</b><small>Free live scores, fixtures & series</small></button>'+
      '<button class="sarah-tool-card" data-sarah-tool="review"><b>🛡 Failed Channel Review</b><small>'+pendingIds().length+' awaiting your approval</small></button>'+
      '<button class="sarah-tool-card" data-sarah-tool="health"><b>📋 Playlist Health</b><small>Channel counts & duplicate candidates</small></button>'+
      '<button class="sarah-tool-card" data-sarah-tool="parental"><b>🔒 Parental Control</b><small>Local PIN & category preferences</small></button>'+
      '<button class="sarah-tool-card" data-sarah-tool="utilities"><b>🌙 Moon & Sleep Timer</b><small>Moon phase and playback timer</small></button>'+
      '<button class="sarah-tool-card" data-sarah-tool="diagnostics"><b>🧰 Diagnostics</b><small>Check app and data services</small></button>'+
      '<button class="sarah-tool-card" data-sarah-tool="mini"><b>▣ Mini Player</b><small>Compact playback window</small></button>'+
      '<button class="sarah-tool-card" data-sarah-tool="favorites"><b>★ Local Favorites</b><small>View and export saved channel IDs</small></button>'+
      '</div>';
    score.insertBefore(panel,score.children[1]||null);
    panel.addEventListener('click',e=>{const btn=e.target.closest('[data-sarah-tool]');if(!btn)return;const action=btn.dataset.sarahTool;
      if(action==='sports')sportsHub(); if(action==='review')renderPending(); if(action==='health')playlistHealth(); if(action==='parental')setupParental(); if(action==='utilities')utilityHub(); if(action==='diagnostics')diagnostics(); if(action==='mini')openMiniPlayer(); if(action==='favorites')favoritesHub();
    });
  }

  function favoritesHub() {
    const ids=favIds(), channels=ids.map(byId).filter(Boolean);
    const body=modal('Local Favorites', '<p>Favorites stay on this device. No Firebase account or cloud sync is used.</p><div id="sarahFavRows">'+(channels.length?channels.map(c=>'<div class="sarah-row"><span>'+esc(c.name)+'</span><button class="sarah-action secondary" data-sarah-play="'+esc(c.id)+'">Play</button></div>').join(''):'<p>No locally saved favorites found. Existing Sarah TV My List remains available.</p>')+'</div><button class="sarah-action secondary" id="sarahFavExport">Export IDs</button>');
    body.querySelectorAll('[data-sarah-play]').forEach(btn=>btn.onclick=()=>{try{openPlayerByChannelId(btn.dataset.sarahPlay)}catch(_){notify('Could not open channel')}});
    $('sarahFavExport').onclick=()=>{const blob=new Blob([JSON.stringify(ids,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='sarah-tv-favorites.json';a.click();URL.revokeObjectURL(url);};
  }

  function setupKeyboard() {
    document.addEventListener('keydown',e=>{
      if(!document.documentElement.classList.contains('tv-mode'))return;
      if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;
      const active=document.activeElement;if(!active||!active.getBoundingClientRect)return;
      const r=active.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
      const candidates=Array.from(document.querySelectorAll('button:not(:disabled),a[href],input,select,[tabindex="0"]')).filter(el=>el!==active&&el.getClientRects().length);
      let best=null,bestScore=Infinity;
      candidates.forEach(el=>{const q=el.getBoundingClientRect(),x=q.left+q.width/2,y=q.top+q.height/2,dx=x-cx,dy=y-cy;
        const primary=e.key==='ArrowLeft'?-dx:e.key==='ArrowRight'?dx:e.key==='ArrowUp'?-dy:dy;
        if(primary<=4)return;const secondary=Math.abs(e.key==='ArrowLeft'||e.key==='ArrowRight'?dy:dx);const score=primary+secondary*2.3;if(score<bestScore){bestScore=score;best=el;}
      });
      if(best){e.preventDefault();best.focus({preventScroll:false});}
    },true);
  }


  // Premium APK presentation + restore the last channel that actually started playing.
  function setupLastPlayableChannel() {
    const LAST_KEY = 'sarah_tv_last_playable_channel_v1';
    let pendingId = '';
    let restored = false;
    const savePlaying = () => {
      try {
        let ch = null;
        if (pendingId) ch = byId(pendingId);
        if (!ch) {
          const idx = Number(state && state.currentChannelIndex);
          ch = getChannels()[idx] || null;
        }
        if (ch && ch.id != null) {
          localStorage.setItem(LAST_KEY, String(ch.id));
          pendingId = String(ch.id);
        }
      } catch (_) {}
    };
    // Observe real playback, not merely a channel click, so failed streams are not remembered.
    document.addEventListener('playing', savePlaying, true);
    document.addEventListener('click', e => {
      const card = e.target.closest('[data-play-channel]');
      if (card) pendingId = String(card.getAttribute('data-play-channel') || '');
    }, true);
    if (typeof window.openPlayerByChannelId === 'function' && !window.openPlayerByChannelId.__sarahLastWrapped) {
      const original = window.openPlayerByChannelId;
      const wrapped = function(id) {
        pendingId = String(id == null ? '' : id);
        return original.apply(this, arguments);
      };
      wrapped.__sarahLastWrapped = true;
      window.openPlayerByChannelId = wrapped;
    }
    const restore = () => {
      if (restored) return;
      const channels = getChannels();
      if (!channels.length || typeof window.openPlayerByChannelId !== 'function') return;
      let id = '';
      try { id = localStorage.getItem(LAST_KEY) || ''; } catch (_) {}
      if (!id || !channels.some(c => String(c.id) === id)) { restored = true; return; }
      restored = true;
      pendingId = id;
      // Delay until the home view and player markup are ready.
      setTimeout(() => {
        try { window.openPlayerByChannelId(id); }
        catch (err) { console.warn('Sarah TV last channel restore failed', err); }
      }, 700);
    };
    let attempts = 0;
    const wait = setInterval(() => {
      attempts++;
      restore();
      if (restored || attempts >= 50) clearInterval(wait);
    }, 250);
  }

  function applyApkPolish() {
    if ($('sarah-apk-polish-v1')) return;
    const style = document.createElement('style');
    style.id = 'sarah-apk-polish-v1';
    style.textContent = `
      /* Refined Android app shell: calmer surfaces, clearer hierarchy, faster focus. */
      #appGrid { gap: 12px 9px !important; padding: 12px 14px 30px !important; }
      .app-card { border-radius: 16px !important; outline-offset: 3px; }
      .app-card-logo { box-shadow: 0 5px 16px rgba(0,0,0,.24) !important; }
      .app-card:focus-visible, .app-card.active { border-color: #f04498 !important; }
      #appCatBar { gap: 8px !important; padding: 8px 12px !important; }
      #appCatBar button, #appCatBar .cat-tab {
        border-radius: 999px !important; padding: 8px 13px !important;
        background: rgba(255,255,255,.07) !important;
        border: 1px solid rgba(255,255,255,.09) !important;
      }
      #appCatBar .active, #appCatBar .active-cat {
        background: linear-gradient(135deg,#f04498,#8055e8) !important;
        border-color: transparent !important; color: #fff !important;
      }
      #playerModal { border-radius: 18px !important; overflow: hidden; }
      html.tv-mode .app-card:focus-visible, html.tv-mode .app-card:focus {
        outline: 3px solid #fff !important; outline-offset: 4px !important;
        box-shadow: 0 0 0 6px rgba(128,85,232,.48) !important;
      }
      @media (prefers-reduced-motion: reduce) {
        .app-card, #appCatBar * { transition: none !important; animation: none !important; }
      }
    `;
    document.head.appendChild(style);
  }

  function init() {
    addStyles();\n    applyApkPolish();\n    setupLastPlayableChannel();
    const blocked=blockedIds();
    if(typeof isBlockedTitle==='function' && blocked.length) {
      // The main channel filter calls this function; manual blocks are merged by the base file.
    }
    renderPanel(); renderHomeQuickAccess(); setupKeyboard(); updateSleepStatus(); addMiniButton();
    window.sarahShouldHideChannel = function(c) {
      const p=read(KEY.parental,{pinHash:'',lockedCats:[]});
      const cat=String(c&&c.category||'').trim().toLowerCase();
      const locked=(p.lockedCats||[]).some(x=>String(x).trim().toLowerCase()===cat);
      return !!p.pinHash && locked && !(window.__sarahUnlockedCats&&window.__sarahUnlockedCats.has(cat));
    };
    try { if(read(KEY.parental,{lockedCats:[]}).lockedCats?.length && typeof rebuildChannels==='function'){rebuildChannels();if(typeof renderAllFromChannelsJson==='function')renderAllFromChannelsJson();} } catch(_){}
    const s=read(KEY.sleep,null); if(s&&s.until>Date.now()){sleepTimeout=setTimeout(stopPlayback,s.until-Date.now());} else if(s){write(KEY.sleep,null);}
    // The pre-existing favorite button remains the canonical save action; mirror it into local storage when available.
    setInterval(async()=>{
      if(document.hidden || (typeof playerIsOpen==='function' && playerIsOpen())) return;
      try { if(typeof refreshDynamicSources==='function') await refreshDynamicSources(); } catch(err){ console.warn('Sarah playlist refresh',err); }
    }, 6*60*60*1000);
    document.addEventListener('click',e=>{
      const fav=e.target.closest('#playerFavBtn');
      if(fav){setTimeout(()=>{try{const current=CHANNELS[state.currentChannelIndex];if(current){let ids=favIds();const active=fav.classList.contains('fav-on');if(active&&!ids.includes(String(current.id)))ids.push(String(current.id));if(!active)ids=ids.filter(x=>String(x)!==String(current.id));write(KEY.favorites,ids);}}catch(_){}},80);}
    });
    document.addEventListener('click',e=>{if(e.target.closest('#scRefreshBtn'))setTimeout(()=>renderPanel(),300);});
  }
  window.sarahEnhancements = { pendingIds, blockedIds, favIds, playlistHealth, sportsHub, diagnostics, setSleepTimer, moonPhase };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();