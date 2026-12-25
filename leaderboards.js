// Public Supabase configuration. No privileged key belongs in a client.
(() => {
  const url = 'https://xeobwenvyrbtyjxwqtgo.supabase.co';
  const key = 'sb_publishable_1xrRIYR31e9CK_EQ8hXAgQ_eRTh1nz_';
  const tr = (vi,en) => lang === 'en' ? en : vi;
  const dialog = $('ranks'), tabs = [...dialog.querySelectorAll('[data-board]')];
  const titles = {today:tr('Hôm nay','Today'), all:tr('Mọi thời đại','All time'), challenge:tr('Thử thách ngày','Daily challenge')};
  const label = tr('Xếp hạng','Rankings');
  let board = 'today', nick = store.get('dtp-nick',''), lastRound, pending = store.get('dtp-outbox',[]);
  let sending, version = 0, identity = 0;
  const valid = name => /^[A-Za-z0-9À-ÖØ-öø-ÿĂăĐđĨĩŨũƠơƯưẠ-ỹ _.-]{2,18}$/.test(name);
  if (typeof nick !== 'string' || !valid(nick)) nick = '';
  if (!Array.isArray(pending)) pending = [];

  // A per-browser credential avoids creating accounts in the host app.
  let token = store.get('dtp-player',null);
  function playerToken() {
    if (!token) {
      token = Array.from(crypto.getRandomValues(new Uint8Array(32)), n=>n.toString(16).padStart(2,'0')).join('');
      store.set('dtp-player',token);
    }
    return token;
  }
  async function rpc(name,args) {
    const controller = new AbortController();
    const timer = setTimeout(()=>controller.abort(),9500);
    try {
      const response = await fetch(url+'/rest/v1/rpc/'+name,{
        method:'POST', headers:{apikey:key,'Content-Type':'application/json'},
        body:JSON.stringify({...args,p_token:nick ? playerToken() : null}),
        signal:controller.signal, cache:'no-store', credentials:'omit'
      });
      if (!response.ok) throw await response.json();
      return response.status===204 ? null : await response.json();
    } finally { clearTimeout(timer); }
  }
  const saveQueue = () => store.set('dtp-outbox',pending);
  function enqueue(run) {
    if (!run || !nick || run.p_day !== dayNum()) return;
    const old = pending.find(x => x.p_challenge === run.p_challenge && x.p_day === run.p_day);
    if (old && old.p_points >= run.p_points) return;
    pending = pending.filter(x => x !== old);
    pending.push({...run,p_name:nick});
    saveQueue();
  }
  async function sync() {
    if (!nick || !pending.length) return;
    const id = identity;
    while (pending.length && id === identity) {
      const run = pending[0];
      if (run.p_day === dayNum()) {
        try { await rpc('dtp_submit',run); }
        catch(error) {
          if (error.code !== '22023') throw error;
          set('rankSync',tr('Điểm không hợp lệ hoặc đã qua ngày.','Invalid or expired result.'));
        }
      } else set('rankSync',tr('Điểm chờ gửi đã qua ngày.','Queued result expired.'));
      pending = pending.filter(x => x !== run);
      saveQueue();
    }
  }
  function flush() {
    if (!sending) sending = sync().finally(()=>{sending = null;});
    return sending;
  }
  function profile() {
    $('rankJoin').hidden = !!nick;
    $('rankIdentity').hidden = !nick;
    set('rankUser',nick);
    set('rankSave',lastRound && lastRound.p_day === dayNum() ? tr('Gửi điểm','Submit') : tr('Tham gia','Join'));
  }
  function render(rows) {
    const me = rows.find(x=>x.mine);
    $('rankMine').hidden = !me;
    if (me) {
      const next = me.gap ? tr(' · Thêm ',' · Need ')+vn(me.gap)+tr(' điểm để lên hạng',' more to move up') : '';
      set('rankMine',tr('Bạn','You')+' #'+me.place+' · '+vn(me.points)+next);
    }
    set('rankMsg',rows.length ? '' : tr('Chưa có điểm. Hãy là người đầu tiên!','No scores yet. Be the first!'));
    $('rankMsg').hidden = !!rows.length;
    for (const r of rows.filter(x=>x.place<=50)) {
      const li = document.createElement('li');
      if (r.mine) li.className = 'mine';
      for (const [tag,value] of [['b','#'+r.place],['span',r.nickname],['strong',vn(r.points)]]) {
        const item = document.createElement(tag);
        item.textContent = value;
        li.append(item);
      }
      $('rankRows').append(li);
    }
  }
  async function refresh() {
    const ticket = ++version, current = board, round = lastRound;
    if (dialog.open) {
      profile();
      tabs.forEach(b => b.setAttribute('aria-pressed',b.dataset.board===current));
      set('rankRule', current==='all' ? tr('Top 50 · Ván thường','Top 50 · Standard') :
        (current==='today' ? tr('Ván thường','Standard') : tr('Thử thách','Challenge'))+' · 00:00 UTC+7');
      $('rankMine').hidden = true;
      $('rankRows').replaceChildren();
      $('rankMsg').hidden = false;
      set('rankMsg',tr('Đang tải…','Loading…'));
      set('rankSync','');
    }
    try {
      if (navigator.onLine === false) throw Error('offline');
      try { await flush(); }
      catch { set('rankSync',tr('Chưa gửi được điểm. Thử lại trong ngày.','Score pending. Retry today.')); if (mode==='over') set('resultRanks',tr('Chờ gửi điểm','Score pending')); }
      const data = await rpc('dtp_board',{p_board:current});
      if (ticket !== version) return;
      if (dialog.open) render(data);
      const me = data.find(r=>r.mine);
      if (!pending.length && mode==='over' && round===lastRound && me && nick && current===(round?.p_challenge?'challenge':'today'))
        set('resultRanks',titles[current]+' #'+me.place);
    } catch {
      if (ticket!==version) return;
      set('rankMsg',tr('Không tải được bảng. Kiểm tra mạng rồi bấm ↻.','Could not load. Check your connection and press ↻.'));
      if (pending.length) {
        set('rankSync',tr('Điểm đang chờ mạng đến hết ngày.','Score queued until midnight.'));
        if (mode==='over') set('resultRanks',tr('Chờ gửi điểm','Score pending'));
      }
    }
  }
  function open(tab) {
    board = tab;
    dialog.showModal();
    refresh();
  }
  set('rankTitle',tr('Bảng xếp hạng','Leaderboard'));
  set('rankLabel',tr('Biệt danh công khai','Public nickname'));
  set('rankPrivacy',tr('Tham gia để tự gửi điểm và thống kê ván. Chỉ tên và điểm hiện công khai. Dùng cùng trình duyệt để giữ hạng.','Join to submit scores and game stats automatically. Only name and score are public. Stay on this browser to keep your rank.'));
  set('rankOptOut',tr('Dừng gửi điểm','Stop sharing'));
  $('rankName').placeholder = tr('2–18 ký tự','2–18 characters');
  $('rankClose').ariaLabel = tr('Đóng','Close');
  $('rankRefresh').ariaLabel = tr('Tải lại','Refresh');
  $('rankClose').onclick = ()=>dialog.close();
  $('rankRefresh').onclick = refresh;
  $('openRanks').onclick = ()=>open('today');
  $('resultRanks').onclick = ()=>open(lastRound?.p_challenge?'challenge':'today');
  for (const b of tabs) {
    b.textContent = titles[b.dataset.board];
    b.onclick = ()=>{board=b.dataset.board;refresh();};
  }
  $('rankJoin').onsubmit = e=>{
    e.preventDefault();
    const name = $('rankName').value.normalize('NFC').trim();
    if (!valid(name)) {
      set('rankSync',tr('Dùng 2–18 chữ, số, dấu cách hoặc . _ -','Use 2–18 letters, digits, spaces or . _ -'));
      return;
    }
    nick = name;
    store.set('dtp-nick',nick);
    enqueue(lastRound);
    refresh();
  };
  $('rankOptOut').onclick = ()=>{
    identity++;
    nick = ''; pending = []; saveQueue(); store.set('dtp-nick',''); set('resultRanks',label);
    refresh();
    set('rankSync',tr('Đã dừng gửi. Điểm cũ vẫn hiển thị.','Sharing stopped. Past scores remain visible.'));
  };
  window.rankings = {finish(game) {
    set('resultRanks',label);
    board = game.daily ? 'challenge' : 'today';
    lastRound = game.wave>0 && game.score>0 ? {
      p_points:game.score, p_wave:game.wave, p_day:game.daily?.n ?? dayNum(),
      p_challenge:!!game.daily, p_kills:game.kills, p_shots:game.shots
    } : null;
    if (nick && lastRound) {
      if (lastRound.p_day !== dayNum()) {
        set('resultRanks',tr('Đã qua ngày','Day ended'));
        return;
      }
      enqueue(lastRound);
      refresh();
    }
  }};
  addEventListener('online',()=> {if (dialog.open || pending.length) refresh();});
  if (pending.length && nick && navigator.onLine) flush().catch(()=>{});
})();
