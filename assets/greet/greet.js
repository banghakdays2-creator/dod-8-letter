// 첫 화면 인사: 8살 뫄뫄(스파인)가 후원자에게 인사한다. 브라우저 세션당 한 번.
(() => {
  const SEEN_KEY = 'dod-greet-seen';
  try { if (sessionStorage.getItem(SEEN_KEY)) return; } catch (e) { /* 저장소 막혀도 그냥 보여준다 */ }

  const BASE = 'assets/greet/';
  const PLAYER_JS = 'https://unpkg.com/@esotericsoftware/spine-player@4.1.56/dist/iife/spine-player.min.js';
  const PLAYER_CSS = 'https://unpkg.com/@esotericsoftware/spine-player@4.1.56/dist/spine-player.css';

  const LINES = [
    { anim: 'Pr1_Happy', text: '안녕하세요, 후원자님! 환영해요.' },
    { anim: 'Pr1_Happy', text: '이 공간은 후원자님께만 특별히 보여드리는 거예요!' },
    { anim: 'Pr1_Salty', text: '다른 사람한테 보여주면 안 돼요!' },
    { anim: 'Pr1_Sad', text: '그럼 슬퍼할 거예요……' },
    { anim: 'Pr1_Normal', text: '그럼 천천히 둘러보세요.' },
    { anim: 'Pr1_Happy', text: '후원자님 덕분에 제 이야기가 세상 밖으로 나올 수 있었어요! 항상 감사합니다!' },
  ];

  const css = `
  #dod-greet { position:fixed; inset:0; z-index:9000; display:flex; flex-direction:column; align-items:center; justify-content:flex-end;
    background:radial-gradient(circle at 50% 30%, rgba(255,250,236,.97), rgba(237,217,178,.96) 60%, rgba(214,184,130,.97));
    transition:opacity .5s ease, visibility .5s ease; cursor:pointer; user-select:none; -webkit-user-select:none; }
  #dod-greet.is-hidden { opacity:0; visibility:hidden; pointer-events:none; }
  #dod-greet .g-stage { position:relative; flex:1 1 auto; width:min(460px,100%); min-height:0; max-height:min(600px,72vh); opacity:0; transform:translateY(14px);
    transition:opacity .6s ease, transform .6s ease; }
  #dod-greet.is-ready .g-stage { opacity:1; transform:none; }
  #dod-greet .g-spine { position:absolute; inset:0; }
  #dod-greet .spine-player { background:transparent !important; }
  #dod-greet .g-box { position:relative; width:min(760px,calc(100% - 28px)); margin:0 0 clamp(18px,4vh,40px); padding:22px 26px 26px; min-height:96px;
    border-radius:16px; background:linear-gradient(180deg,#fffaf0,#f6ecd6); border:2px solid #d8b87f;
    box-shadow:0 14px 30px rgba(120,85,40,.25), inset 0 0 0 2px rgba(255,255,255,.5); }
  #dod-greet .g-text { margin:0; font-family:'Gowun Dodum','Gowun Batang',sans-serif; font-size:clamp(17px,2vw,20px); line-height:1.8; color:#5a4226; word-break:keep-all; }
  #dod-greet .g-next { position:absolute; right:18px; bottom:10px; font-size:16px; color:#c79a4e; opacity:0; animation:vnbob 1.4s ease-in-out infinite; }
  #dod-greet .g-next.on { opacity:1; }
  #dod-greet .g-skip { position:absolute; top:16px; right:16px; z-index:2; padding:7px 15px; border-radius:99px; border:1px solid rgba(120,85,40,.35);
    background:rgba(255,250,240,.75); color:#6a4a22; font-family:'Gaegu',cursive; font-size:15px; cursor:pointer; }
  @keyframes vnbob { 0%,100% { transform:translateY(0); } 50% { transform:translateY(4px); } }
  `;

  const root = document.createElement('div');
  root.id = 'dod-greet';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-label', '환영 인사');
  root.innerHTML = `
    <button type="button" class="g-skip">건너뛰기</button>
    <div class="g-stage"><div class="g-spine"></div></div>
    <div class="g-box"><p class="g-text"></p><span class="g-next">▼</span></div>`;

  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);
  document.body.appendChild(root);

  const textEl = root.querySelector('.g-text');
  const nextEl = root.querySelector('.g-next');
  let player = null;
  let index = -1;
  let typing = null;
  let full = '';

  const setAnim = (name) => {
    if (player && player.skeleton && player.skeleton.data.findAnimation(name)) {
      player.setAnimation(name, true);
    }
  };

  const finishTyping = () => {
    if (typing) { clearInterval(typing); typing = null; }
    textEl.textContent = full;
    nextEl.classList.add('on');
  };

  const close = () => {
    try { sessionStorage.setItem(SEEN_KEY, '1'); } catch (e) {}
    root.classList.add('is-hidden');
    setTimeout(() => { if (player) try { player.dispose(); } catch (e) {} root.remove(); style.remove(); }, 600);
  };

  const next = () => {
    if (typing) { finishTyping(); return; }
    index++;
    if (index >= LINES.length) { close(); return; }
    const line = LINES[index];
    setAnim(line.anim);
    full = line.text;
    nextEl.classList.remove('on');
    let i = 0;
    textEl.textContent = '';
    typing = setInterval(() => {
      i++;
      textEl.textContent = full.slice(0, i);
      if (i >= full.length) finishTyping();
    }, 45);
  };

  root.querySelector('.g-skip').addEventListener('click', (e) => { e.stopPropagation(); close(); });
  root.addEventListener('click', () => { if (index >= 0) next(); });
  document.addEventListener('keydown', function onKey(e) {
    if (!document.body.contains(root)) { document.removeEventListener('keydown', onKey); return; }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (index >= 0) next(); }
    if (e.key === 'Escape') close();
  });

  const loadScript = (src) => new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src; s.onload = resolve; s.onerror = reject;
    document.head.appendChild(s);
  });
  const link = document.createElement('link');
  link.rel = 'stylesheet'; link.href = PLAYER_CSS;
  document.head.appendChild(link);

  // 로딩 커버가 걷힌 뒤 첫 대사를 시작한다.
  const coverGone = () => new Promise((resolve) => {
    const started = Date.now();
    const check = () => {
      const cover = document.getElementById('loading-cover');
      if (!cover || cover.classList.contains('is-hidden') || Date.now() - started > 6000) resolve();
      else setTimeout(check, 100);
    };
    check();
  });

  let begun = false;
  const begin = () => {
    if (begun) return;
    begun = true;
    root.classList.add('is-ready');
    coverGone().then(() => setTimeout(next, 350));
  };

  loadScript(PLAYER_JS).then(() => {
    const spine = window.spine;
    player = new spine.SpinePlayer(root.querySelector('.g-spine'), {
      skelUrl: BASE + 'Princess.skel',
      atlasUrl: BASE + 'Princess.atlas',
      animation: 'Pr1_Happy',
      premultipliedAlpha: false,
      alpha: true,
      backgroundColor: '#00000000',
      showControls: false,
      showLoading: false,
      viewport: { x: -250, y: -470, width: 500, height: 740, padLeft: 0, padRight: 0, padTop: 0, padBottom: 0 },
      success: (p) => {
        const data = p.skeleton.data;
        const skin = new spine.Skin('greet');
        ['Hair/Hair1', 'Cloth/Cloth1'].forEach((n) => { const s = data.findSkin(n); if (s) skin.addSkin(s); });
        p.skeleton.setSkin(skin);
        p.skeleton.setSlotsToSetupPose();
        p.setAnimation('Pr1_Happy', true); // player.setAnimation이 뷰포트까지 잡아 준다
        p.play();
        begin();
      },
      error: () => begin(),
    });
  }).catch(() => begin());

  // 스파인이 너무 늦으면 대사만이라도 시작
  setTimeout(begin, 8000);
})();
