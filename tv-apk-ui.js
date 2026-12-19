(()=>{if(window.__SARAH_APK_TV_UI__)return;window.__SARAH_APK_TV_UI__=true;
const css=`
#sarah-apk-tv{position:fixed;inset:0;z-index:2147483000;background:radial-gradient(ellipse at 78% 12%,#18345f 0%,#0b1220 42%,#050810 100%);color:#f8fafc;font-family:Arial,sans-serif;display:flex;overflow:hidden}
#sarah-apk-tv *{box-sizing:border-box}
#sarah-apk-tv .rail{width:220px;flex-shrink:0;background:rgba(4,8,18,.72);border-right:1px solid #26334b;padding:34px 22px;display:flex;flex-direction:column;gap:18px}
#sarah-apk-tv .brand{font-size:26px;font-weight:900;letter-spacing:1px;margin:0 0 25px;color:#fff}
#sarah-apk-tv .brand span{color:#54a5ff}
#sarah-apk-tv button{font:inherit;color:#f8fafc;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12);border-radius:15px;text-align:left;padding:17px 18px;cursor:pointer;outline:none}
#sarah-apk-tv button:focus,#sarah-apk-tv button.active{background:linear-gradient(110deg,#1768d6,#3449a8);border-color:#86baff;box-shadow:0 0 0 3px rgba(84,165,255,.28);transform:scale(1.025)}
#sarah-apk-tv .rail button{font-size:18px;font-weight:700}
#sarah-apk-tv .main{padding:38px 48px;flex:1;min-width:0;overflow:auto}
#sarah-apk-tv .eyebrow{font-size:14px;letter-spacing:4px;color:#79b9ff;font-weight:bold}
#sarah-apk-tv h1{font-size:clamp(36px,5vw,64px);line-height:1.04;margin:12px 0 16px;font-weight:900}
#sarah-apk-tv .lead{font-size:20px;color:#c3cede;max-width:760px;line-height:1.5}
#sarah-apk-tv .hero{border:1px solid #34445e;border-radius:28px;padding:30px 34px;background:linear-gradient(120deg,rgba(22,57,103,.82),rgba(15,22,39,.75));min-height:240px;display:flex;justify-content:space-between;align-items:center;gap:30px}
#sarah-apk-tv .hero button{font-size:21px;font-weight:bold;background:linear-gradient(110deg,#1675e8,#4d59d5);min-width:210px;text-align:center}
#sarah-apk-tv .section{font-size:23px;font-weight:800;margin:30px 0 14px}
#sarah-apk-tv .cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
#sarah-apk-tv .tile{min-height:132px;padding:22px;background:linear-gradient(145deg,#1b2c48,#111a2a);font-size:22px;font-weight:800;display:flex;flex-direction:column;justify-content:space-between}
#sarah-apk-tv .tile small{font-size:14px;color:#9bb5d8;font-weight:500}
#sarah-apk-tv .hint{margin-top:22px;color:#8093ad;font-size:14px}
@media(max-width:700px){#sarah-apk-tv .rail{width:145px;padding:20px 12px}#sarah-apk-tv .main{padding:22px}#sarah-apk-tv .hero{flex-direction:column;align-items:flex-start}#sarah-apk-tv .cards{grid-template-columns:1fr}}
`;
const style=document.createElement('style');style.textContent=css+`
#sarah-apk-tv{background:radial-gradient(ellipse at 80% 5%,#32106a,#10102e 35%,#050b20 75%)}
#sarah-apk-tv .rail{width:19%;min-width:180px;padding:3.5vh 1.2vw;gap:1.3vh}
#sarah-apk-tv .brand{font-size:clamp(20px,2.2vw,34px);margin-bottom:3vh}
#sarah-apk-tv .brand span{color:#d52bff}
#sarah-apk-tv .rail button{font-size:clamp(15px,1.45vw,23px);padding:1.5vh 1vw}
#sarah-apk-tv .main{padding:3vh 2.2vw}
#sarah-apk-tv .hero{min-height:31vh;border-radius:22px;background:linear-gradient(105deg,rgba(29,15,69,.96),rgba(36,20,62,.74) 48%,rgba(10,22,47,.85)),radial-gradient(ellipse at 80% 40%,#a34a7e,#25376d);position:relative}
#sarah-apk-tv .hero:after{content:'▶';position:absolute;right:8%;top:10%;font-size:clamp(90px,13vw,190px);color:rgba(236,190,255,.10);font-weight:900}
#sarah-apk-tv .eyebrow{color:#d9a8ff;letter-spacing:3px}
#sarah-apk-tv h1{font-size:clamp(30px,4.2vw,64px)}
#sarah-apk-tv .hero button{background:linear-gradient(110deg,#b000ed,#5310cf)}
#sarah-apk-tv .cards{grid-template-columns:repeat(6,minmax(0,1fr));gap:1vw}
#sarah-apk-tv .tile{min-height:11vh;align-items:center;text-align:center;background:linear-gradient(145deg,#1265d7,#073d8e)}
#sarah-apk-tv .tile:nth-child(2){background:linear-gradient(145deg,#8625cb,#48128d)}
#sarah-apk-tv .tile:nth-child(3){background:linear-gradient(145deg,#00b978,#007347)}
#sarah-apk-tv .tile:nth-child(4){background:linear-gradient(145deg,#ff9d00,#c95700)}
#sarah-apk-tv .tile:nth-child(5){background:linear-gradient(145deg,#e60086,#8b0057)}
#sarah-apk-tv .tile:nth-child(6){background:linear-gradient(145deg,#00baca,#006c89)}
@media(max-width:700px){#sarah-apk-tv .cards{grid-template-columns:repeat(2,1fr)}}
`;document.head.appendChild(style);
const root=document.createElement('div');root.id='sarah-apk-tv';root.innerHTML='<aside class="rail"><div class="brand">▶ Sarah<span>TV</span></div><button class="active" data-act="home">⌂　Home</button><button data-act="match">▣　Live Events</button><button data-act="schedule">▦　Schedule</button><button data-act="channels">▣　TV Channels</button><button data-act="drama">▤　Drama</button><button data-act="home">★　Favorites</button><button data-act="home">⚙　Settings</button><button data-act="home">ⓘ　About</button></aside><main class="main"><div class="eyebrow">WATCH MORE… FEEL BETTER.</div><section class="hero"><div><div class="eyebrow">FEATURED • SARAH TV</div><h1>Entertainment<br>for Everyone</h1><div class="lead">Live television, favorite dramas and sports — all from your TV remote.</div></div><button data-act="channels">▶　Watch Now</button></section><div class="section">Explore Categories</div><div class="cards"><button class="tile" data-act="channels">▣<br>Live TV</button><button class="tile" data-act="drama">▤<br>Drama</button><button class="tile" data-act="match">⚽<br>Sports</button><button class="tile" data-act="home">◉<br>Movies</button><button class="tile" data-act="home">♫<br>Music</button><button class="tile" data-act="home">☪<br>Religious</button></div><div class="section">Live TV Channels</div><div class="cards"><div class="tile" style="background:#f7f8fc;color:#111">★ Star Jalsha</div><div class="tile" style="background:#f7f8fc;color:#111">ZEE বাংলা</div><div class="tile" style="background:#f7f8fc;color:#111">Colors বাংলা</div><div class="tile" style="background:#f7f8fc;color:#111">SONY</div><div class="tile" style="background:#f7f8fc;color:#111">★ STAR SPORTS</div><div class="tile" style="background:#f7f8fc;color:#111">T SPORTS</div></div><div class="section">Top Dramas</div><div class="cards"><button class="tile" data-act="drama">Ishq Murshid</button><button class="tile" data-act="drama">Meem Se Mohabbat</button><button class="tile" data-act="drama">Aangan</button><button class="tile" data-act="drama">Dar e Nijat</button></div><div class="hint">Use ▲ ▼ ◀ ▶ to navigate · OK to select · Back to return</div></main>';
document.body.appendChild(root);
const buttons=[...root.querySelectorAll('button')];let idx=0;buttons[0].focus();
function selectAction(act){if(act==='home'){root.style.display='flex';buttons[0].focus();return}root.remove();const candidates=[...document.querySelectorAll('.bottom-nav-btn,button,[role=button]')];let rx=act==='channels'?/discover|channel|live tv|চ্যানেল|ডিসকভার/i:act==='drama'?/drama|নাটক/i:act==='match'?/live match|match|sports|খেলা/i:/schedule|সূচি/i;const target=candidates.find(el=>rx.test((el.innerText||el.getAttribute('aria-label')||el.dataset.nav||'').trim())&&!el.closest('#sarah-apk-tv'));if(target)target.click();else{const note=document.createElement('div');note.style.cssText='position:fixed;z-index:2147483000;left:8%;right:8%;bottom:8%;padding:22px;background:#101a2c;color:white;border:1px solid #4c8ee8;border-radius:16px;font:20px Arial';note.textContent='Selected '+act+'. Use the website navigation to continue.';document.body.appendChild(note);setTimeout(()=>note.remove(),3500)}}
buttons.forEach((b,i)=>{b.addEventListener('click',()=>selectAction(b.dataset.act));b.addEventListener('focus',()=>idx=i)});
document.addEventListener('keydown',function(e){if(!document.getElementById('sarah-apk-tv'))return;const active=document.activeElement;let cur=buttons.indexOf(active);if(cur<0)cur=idx;if(['ArrowDown','ArrowRight','ArrowUp','ArrowLeft'].includes(e.key)){e.preventDefault();idx=(cur+(e.key==='ArrowDown'||e.key==='ArrowRight'?1:-1)+buttons.length)%buttons.length;buttons[idx].focus()}else if(e.key==='Enter'||e.key===' '){e.preventDefault();active.click()}else if(e.key==='Escape'||e.key==='Backspace'){e.preventDefault();root.style.display='none'}},true);
})();