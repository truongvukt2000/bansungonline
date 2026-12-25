// Friend rooms use ephemeral Broadcast only. The host owns the clock, hits and results.
// Only the nickname, ephemeral ID and game data are broadcast, never camera frames.
(() => {
  const url = 'wss://xeobwenvyrbtyjxwqtgo.supabase.co/realtime/v1';
  const apiKey = 'sb_publishable_1xrRIYR31e9CK_EQ8hXAgQ_eRTh1nz_';
  const tr = (vi,en)=>lang==='en'?en:vi;
  const names = {race:tr('Thi điểm','Score race'),pvp:'PvP Online',ar:'PvP AR 1vs1',coop:tr('Hợp tác Co-op','Co-op')};
  const duel=kind=>kind==='pvp'||kind==='ar';
  const capacity=kind=>kind==='ar'?2:4;
  const rules = {
    ar:tr('Đứng yên trong khu vực riêng. Cả hai bật camera, cầm máy như khi chơi và quét bạn chơi 3 giây. Xác nhận đúng người rồi ngắm vùng thân để bắn.','Stay still in a private area. Both players scan the other for 3 seconds in playing position. Confirm the correct opponent and aim at the torso.'),
    race:tr('Cùng đội hình, mỗi người có mục tiêu riêng. Bắn hạ càng nhiều càng tốt trước khi drone đổi vị trí mỗi 6 giây.','Identical, separate targets. Score as much as possible before drones reset every 6 seconds.'),
    pvp:tr('Bắn drone mang tên đối thủ. Xoay góc nhìn để di chuyển drone của bạn. Dùng khiên để đỡ đạn. Hạ đối thủ được 1 điểm. Hồi sinh sau 3 giây.','Shoot rival drones. Turn to steer your own drone. Shield to block shots. One point per kill. Respawn after 3 seconds.'),
    coop:tr('Cùng bảo vệ căn cứ qua 6 đợt. Sau 12 giây, mỗi drone còn sống gây 20 sát thương. Hạ trùm ở đợt cuối để thắng.','Defend the base for 6 waves. Each drone left after 12 seconds deals 20 damage. Destroy the final boss to win.')
  };
  const rule = kind => kind==='ar' ? '1vs1 · 90s · '+rules.ar : tr('2–4 người · 90 giây · Súng ngắn. ','2–4 players · 90s · Pistol. ')+rules[kind];
  const random = () => Array.from(crypto.getRandomValues(new Uint8Array(10)),n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%32]).join('');
  const valid = s => typeof s==='string' && /^[A-HJ-NP-Z2-9]{10}$/.test(s);
  const clean = name => String(name||'').normalize('NFC').replace(/[^\p{L}\p{N} ._-]/gu,'').trim().slice(0,16);
  const now = () => performance.now()/1000;
  const sorted = list => [...list].sort((a,b)=>b.score-a.score);
  const status = text => set('roomStatus',text);
  const codeField = $('roomInput'), nickname = $('roomName'), kindField = $('roomKind');
  const startText = tr('Chủ phòng đang chuẩn bị…','Waiting for host…');
  let room=null;
  const player = (id,name)=>({id,name,ready:false,score:0,hp:100,life:0,respawn:0,shield:0,nextShield:0,move:0,targets:[]});
  function busy(value) {
    $('roomCreate').disabled = $('roomJoin').disabled = value;
  }
  const consent=$('arAgree');
  set('arNotice',tr('Tôi đồng ý dùng camera sau. Chỉ có hai người chơi trong khu vực. AI so khớp trang phục trên máy trong trận, có thể nhầm người mặc đồ giống nhau. Tôi đồng ý cho MediaPipe gửi số liệu sử dụng và hiệu năng cho Google.','I agree to use the rear camera. Only the two players are present. Outfit matching runs on this device for this match and can confuse similar outfits. I consent to MediaPipe sending usage and performance metrics to Google.'));
  consent.onchange=()=>{if(room)lobby(room);};
  function setup(note='') {
    consent.checked=false; $('arConsent').hidden=true;
    show('rooms'); busy(false);
    $('roomSetup').hidden=false; $('roomLobby').hidden=true;
    set('roomTitle',tr('Chơi cùng bạn','Multiplayer')); set('roomExit',tr('Quay lại','Back'));
    set('gameRule',rule(kindField.value));
    status(note);
  }
  function list(players,final=false) {
    $('roomList').replaceChildren(...players.map((p,i)=>{
      const li=document.createElement('li'), tag=document.createElement('b');
      li.textContent=(final ? (i+1)+'. ' : '')+p.name+(p.id===room.id ? tr(' (bạn)',' (you)') : '');
      tag.textContent=final ? vn(p.score) : i===0 ? tr('Chủ phòng','Host') : p.ready ? tr('Sẵn sàng','Ready') : tr('Đợi','Waiting');
      li.append(tag);return li;
    }));
  }
  function lobby(r) {
    if(r.playing || r.scanning || r.finished || r.preparing) return;
    const s=r.state, ready=s.players.length>1 && s.players.slice(1).every(p=>p.ready);
    $('roomSetup').hidden=true; $('roomLobby').hidden=false;
    $('roomCopy').hidden=false; $('roomReady').hidden=false;
    set('roomTitle',names[s.kind]);
    set('roomCopy',r.code+tr(' · Chép mã',' · Copy code'));
    set('roomRule',rule(s.kind)); list(s.players);
    set('roomExit',tr('Rời phòng','Leave room'));
    set('roomReady',r.host ? tr('Bắt đầu trận','Start match') : tr('Sẵn sàng','Ready'));
    const ar=s.kind==='ar';
    $('arConsent').hidden=!ar;
    $('roomReady').disabled=ar ? !consent.checked || s.players.length!==2 : r.host && !ready;
    if(ar)set('roomReady',tr('Bật camera và quét','Enable camera & scan'));
    if(r.arError){status(r.arError);return;}
    if(ar && s.players.length===2)return status(tr('Cả hai cùng bật camera. Nên mặc áo khác màu.','Both players can enable cameras now. Wear different colours.'));
    status(r.host ? tr('Chia sẻ mã với bạn bè. Giữ màn hình này mở khi chơi.','Share the code with friends. Keep this window active.') : tr('Bấm Sẵn sàng để vào khu vực chờ.','Press Ready to enter the arena.'));
  }
  function send(r,type,data={}) {
    if (!r.channel || room!==r || !r.connected) return;
    r.channel.send({type:'broadcast',event:'room',payload:{...data,type,from:r.id}}).catch(()=>{});
  }
  function disconnect(r) {
    if(r.disconnected) return;
    r.disconnected=true;
    clearInterval(r.timer);
    r.connected=false;
    if(r.socket && r.channel) {
      r.socket.removeChannel(r.channel).catch(()=>{}).finally(()=>r.socket.disconnect());
    }
  }
  function resetGame() {
    $('arScan').hidden=$('arVerify').hidden=true;
    $('hud').classList.remove('multi','duel','ar');
    $('arConsent').hidden=true; $('recenter').hidden=false;
    $('mpLive').hidden=true;
    set('pauseTitle',t('Tạm dừng')); set('quit',t('Kết thúc ván'));
    $('openSet2').hidden=false;
    silenceClips(); say('',0);
    $('home').onclick();
  }
  function leave(note='') {
    const r=room;
    if(r) {
      r.tracker?.close();
      if(!r.finished) send(r,r.host?'close':'leave');
      disconnect(r);room=null;
    }
    resetGame();
    if(note) setup(note);
  }
  function finish(r) {
    if(r.finished || room!==r) return;
    r.finished=true; r.playing=false;r.tracker?.close();
    const s=r.state, team=s.kind==='coop', order=sorted(s.players);
    resetGame(); show('rooms'); list(order,true);
    $('roomReady').hidden=$('roomCopy').hidden=true;
    set('roomTitle',team ? (s.won ? tr('Bảo vệ thành công!','Base defended!') : tr('Phòng thủ thất bại','Defense failed')) :
      order[0].score===order[1].score ? tr('Hòa điểm','Tie') : order[0].name+tr(' chiến thắng!',' wins!'));
    set('roomRule',team ? tr('Máu căn cứ còn lại ','Base health ')+s.base+'/100' : names[s.kind]);
    status(tr('Kết quả phòng không tính vào bảng xếp hạng cá nhân.','Room results do not affect solo rankings.'));
    set('roomExit',tr('Màn hình đầu','Home'));
    if (!r.host) disconnect(r);
  }
  function snapshot(r) {
    const s=r.state;
    if(s.kind==='ar')s.scanVersion=2;
    s.time=r.started ? now()-r.started : -4;
    send(r,'state',{state:s});
  }
  function acceptable(s) {
    const num = n=>Number.isFinite(n)&&Math.abs(n)<1e7;
    const targets = a=>Array.isArray(a)&&a.length<=6&&a.every(num);
    return s && Object.hasOwn(names,s.kind) && ['lobby','play','end'].includes(s.phase) &&
      num(s.time)&&num(s.wave)&&num(s.base)&&num(s.since)&&targets(s.targets)&&
      Array.isArray(s.players)&&s.players.length>=1&&s.players.length<=capacity(s.kind)&&s.players.every(p=>
        p && valid(p.id)&&p.name===clean(p.name)&&targets(p.targets)&&
        [p.score,p.hp,p.life,p.respawn,p.shield,p.nextShield,p.move].every(num));
  }
  function receive(r,m) {
    if(room!==r || !m || !valid(m.from) || r.finished) return;
    if (!r.host) {
      if (r.owner && m.from!==r.owner) return;
      if(m.type==='update' && m.to===r.id)return leave(tr('Cả hai hãy tải lại game để dùng bản AR mới.','Both players must reload the new AR version.'));
      if (m.type==='deny' && m.to===r.id) return leave(tr('Phòng đầy hoặc trận đã bắt đầu.','Full or already playing.'));
      if (m.type==='close' && r.owner) return leave(tr('Chủ phòng đã rời trận.','The host left.'));
      if (m.type!=='state' || !acceptable(m.state) || m.state.players[0].id!==m.from) return;
      if(r.owner && r.state.kind!==m.state.kind) return;
      const me=m.state.players.find(p=>p.id===r.id);
      if (!me) {
        if (r.owner) leave(tr('Đã mất kết nối với phòng.','Lost room connection.'));
        return;
      }
      if(m.state.kind==='ar' && m.state.scanVersion!==2)return leave(tr('Chủ phòng cần tải lại game để dùng bản AR mới.','Ask the host to reload the new AR version.'));
      if(r.state.phase==='play' && m.state.phase==='lobby')return;
      r.owner=m.from; r.last=now(); r.state=m.state;
      if(r.state.kind==='ar' && r.state.phase==='play' && !r.playing){
        if(!r.scanning || !r.confirmed)return leave(tr('Chưa xác nhận bạn chơi.','Opponent not confirmed.'));
        beginAR(r);
      }
      if (m.state.phase==='end') return finish(r);
      if (m.state.phase==='lobby') lobby(r);
      return;
    }
    const s=r.state;
    if (m.from===r.id) return;
    let p=s.players.find(p=>p.id===m.from);
    if (!p && m.type==='join') {
      if (s.phase!=='lobby'||s.players.length>=capacity(s.kind)) return send(r,'deny',{to:m.from});
      if(s.kind==='ar' && m.scanVersion!==2)return send(r,'update',{to:m.from});
      if (!clean(m.name)) return;
      p=player(m.from,clean(m.name)); s.players.push(p);
    }
    if(!p) return;
    r.seen.set(p.id,now());
    if(m.type==='leave') return remove(r,p);
    if (m.type==='input') {
      if(s.kind==='ar' && s.phase==='lobby')p.ready=m.ready===true;
      else if(m.ready===true)p.ready=true;
      if(s.phase==='play') actions(r,p,m);
    }
    if(s.phase==='lobby') lobby(r);
  }
  function remove(r,p) {
    const s=r.state;
    s.players=s.players.filter(x=>x!==p); r.seen.delete(p.id);
    if ((s.phase==='play' || r.preparing || r.scanning) && s.players.length<2) return leave(tr('Không còn bạn chơi trong phòng.','No other players left.'));
    if(s.phase==='lobby') lobby(r);
  }
  async function connect(host) {
    const name=clean(nickname.value), code=host ? random() : codeField.value.toUpperCase().trim();
    if(!name) return status(tr('Nhập biệt danh để chơi.','Enter a nickname.'));
    if(!valid(code)) return status(tr('Mã phòng gồm 10 ký tự.','Enter a 10-character code.'));
    store.set('dtp-room-name',name);
    const id=random();
    const r=room={host,code,id,name,last:now(),seen:new Map(),hits:[],shots:new Map(),lastJoin:0,lastInput:0,
      state:{phase:'lobby',kind:kindField.value,players:[player(id,name)],time:-4,base:100,targets:[],wave:1,since:0}};
    busy(true);status(tr('Đang kết nối…','Connecting…'));
    try {
      const {RealtimeClient}=await import('./vendor/realtime.js?v=2.121.0');
      if(room!==r) return;
      r.socket=new RealtimeClient(url,{params:{apikey:apiKey}});
      r.channel=r.socket.channel('dtp-v1-'+code);
      r.channel.on('broadcast',{event:'room'},({payload})=>receive(r,payload))
        .subscribe(state=>{
          if (room!==r || r.finished) return;
          if (state==='SUBSCRIBED') {
            r.connected=true;
            if (host) lobby(r); else send(r,'join',{name,scanVersion:2});
          } else r.connected=false;
        });
      r.timer=setInterval(()=>pulse(r),200);
    } catch { if(room===r)leave(tr('Không kết nối được. Kiểm tra mạng.','Unable to connect. Check your network.')); }
  }
  const elapsed = r=>r.host ? now()-r.started : r.state.time+Math.min(.6,now()-r.last);
  function nextWave(s,time) {
    s.since=time;
    if(s.kind==='race') {
      for(const p of s.players) p.targets=[24,36,24,48,36];
    } else if(s.kind==='coop'){
      s.targets=Array.from({length:Math.min(6,s.players.length+2+Math.floor(s.wave/3))},(_,i)=>
        s.wave===6 && !i ? 120*s.players.length : 36+s.wave*12);
    }
  }
  function actions(r,p,msg) {
    const s=r.state, time=now()-r.started;
    if(time<0 || time>90 || p.respawn>time) return;
    if(duel(s.kind)) {
      if(Number.isFinite(msg.move)) p.move=clamp(msg.move,-1,1);
      if(msg.defend && time>=p.nextShield){p.shield=time+1.8;p.nextShield=time+10;}
    }
    if(!Array.isArray(msg.hits) || !msg.hits.length) return;
    // Limit each player to a pistol's firing cadence, with room for network batching.
    const history=r.shots.get(p.id)||{tokens:3,at:time};
    history.tokens=Math.min(4,history.tokens+(time-history.at)/.13);
    history.at=time;r.shots.set(p.id,history);
    for(const h of msg.hits.slice(0,4)) {
      if(!h || history.tokens<1) continue;
      history.tokens--;
      const dmg=s.kind!=='ar' && h.crit===true?20:12;
      if(duel(s.kind)){
        const target=s.players.find(x=>x.id===h.id);
        if(!target||target===p||target.life!==h.life||time<target.respawn||time<target.shield) continue;
        target.hp=Math.max(0,target.hp-dmg);
        if(!target.hp){p.score++;target.life++;target.respawn=time+3;target.shield=time+4;}
      } else {
        const a=s.kind==='race'?p.targets:s.targets;
        if(h.wave!==s.wave||!Number.isInteger(h.id)||!a[h.id]) continue;
        a[h.id]=Math.max(0,a[h.id]-dmg);
        p.score+=a[h.id]?10:100;
      }
    }
  }
  function runHost(r) {
    const s=r.state,time=now()-r.started;
    if(time<0) return;
    if(duel(s.kind)){
      for(const p of s.players) if(!p.hp && time>=p.respawn) p.hp=100;
    } else if(s.kind==='race'){
      const wave=Math.min(15,Math.floor(time/6)+1);
      if(s.wave!==wave){s.wave=wave;nextWave(s,(wave-1)*6);}
    } else if(!s.targets.some(Boolean)||time-s.since>=12) {
      const left=s.targets.filter(Boolean).length;
      s.base=Math.max(0,s.base-left*20);
      if(s.wave===6 || !s.base) {
        s.won=s.base>0 && !left; s.phase='end';
      } else { s.wave++;nextWave(s,time); }
    }
    if(time>=90) s.phase='end';
    if(s.phase==='end'){snapshot(r);r.ended=now();finish(r);}
  }
  function pulse(r) {
    if (room!==r) return;
    const s=r.state, t=now();
    if(r.finished) {
      if(t-r.ended<2) snapshot(r); else disconnect(r);
      return;
    }
    if(!r.connected || (!r.host && !r.owner)) {
      if(t-r.last>10) return leave(tr('Không tìm thấy phòng. Kiểm tra mã và mạng.','Room not found. Check code and connection.'));
      if(r.connected && !r.host && t-r.lastJoin>1) {send(r,'join',{name:r.name,scanVersion:2});r.lastJoin=t;}
      return;
    }
    if(!r.host && t-r.last>9) return leave(tr('Mất kết nối với chủ phòng.','Host disconnected.'));
    if(r.host) {
      r.last=t;
      for(const p of s.players.slice(1)) if(t-r.seen.get(p.id)>10) remove(r,p);
      if(room!==r) return;
    }
    if(r.scanning){
      const valid=!!r.confirmed && r.tracker.read(W,H,1).reason==='tracked';
      if(valid!==r.ready){r.ready=valid;r.lastInput=0;}
      if(r.host){
        s.players[0].ready=valid;
        const guest=s.players[1];
        if(valid && guest?.ready && t-r.seen.get(guest.id)<1.6)return beginAR(r);
      }
    }
    const active=s.phase==='play';
    const msg={ready:!!r.ready,move:active && s.kind==='pvp'?Math.sin(yawNow()-baseYaw):0,hits:r.hits.splice(0,4),defend:r.defend};
    r.defend=false;
    if(r.host){
      if(active) {runHost(r);if(r.finished)return;actions(r,s.players[0],msg);}
      if(active || t-r.lastInput>.65) {snapshot(r);r.lastInput=t;}
    } else if(msg.hits.length || msg.defend || t-r.lastInput>(active && s.kind==='pvp' ? .35 : .8)){
      send(r,'input',msg);r.lastInput=t;
    }
  }
  function promptAR(view,scan=false) {
    if(view.slow)return tr('AI đang chậm · Giữ máy ổn định','AI delayed · Hold steady');
    switch(view.reason){
      case 'ambiguous':return tr('Khó phân biệt · Chỉ giữ bạn chơi trong khung','Unclear · Frame only your opponent');
      case 'mismatch':return tr('Trang phục không khớp','Outfit does not match');
      case 'checking':return tr('Đang kiểm tra lại…','Rechecking…');
      case 'center':return tr('Đặt chấm trắng giữa thân bạn chơi','Center the dot on their torso');
      case 'scanning':return tr('Giữ máy như khi chơi · Quét trang phục 3 giây','Hold your playing position · 3-second scan');
      case 'confirm':return !view.inside?tr('Đưa tâm vào khung để xác nhận','Center the torso to confirm'):
        scan?tr('Khung xanh đúng bạn chơi chưa?','Is this your opponent?'):tr('Kiểm tra lại bạn chơi','Verify your opponent');
      case 'tracked':return scan?tr('Đã xác nhận · Đợi bạn chơi…','Confirmed · Waiting for opponent…'):
        view.hit?tr('Đúng tâm','On target'):tr('Đưa tâm vào khung','Aim inside the frame');
      default:return scan?tr('Cầm máy bằng hai tay · Đưa vai và hông của bạn chơi vào khung','Hold with both hands · Frame shoulders and hips'):
        tr('Mất dấu · Tìm lại bạn chơi','Lost track · Find your opponent');
    }
  }
  let slowLobby=0;
  function scanFrame(seconds){
    // Avoid a WebGL stall immediately after calibration on slow devices.
    if(cam.hidden && window.GFX && !document.hidden && seconds){
      slowLobby=Math.max(0,Math.min(8,slowLobby+(seconds>.115?1:-1)));
    }
    const r=room;
    if(!r?.scanning)return;
    const view=r.tracker.read(W,H,1);
    set('scanText',promptAR(view,true));
    $('scanOutline').setAttribute('points',view.points?.map(p=>p.join(',')).join(' ')||'');
    $('scanBar').style.transform='scaleX('+(view.progress||0)+')';
    $('scanOK').disabled=view.reason!=='confirm'||!view.inside;
    set('scanOK',view.reason==='tracked'?tr('Đã xác nhận','Confirmed'):tr('Đúng bạn chơi','Confirm opponent'));
    $('scanAgain').disabled=!!r.confirmed;
    $('scanAgain').hidden=!!r.confirmed;
  }
  function scan(r){
    r.scanning=true;
    $('rooms').hidden=true;$('arScan').hidden=false;
    const foe=r.state.players.find(p=>p.id!==r.id);
    set('scanName',tr('Đăng ký · ','Register · ')+foe.name);
    set('scanExit',tr('Rời phòng','Leave'));
    set('scanAgain',tr('Quét lại','Rescan'));
    scanFrame();
  }
  $('scanExit').onclick=()=>leave();
  $('scanAgain').onclick=()=>{if(room?.scanning && !room.confirmed)room.tracker.reset();};
  $('scanOK').onclick=()=>{
    if(!room?.scanning || !room.tracker.confirm(W,H,1))return;
    room.confirmed=true;room.lastInput=0;scanFrame();
  };
  $('arVerify').onclick=()=>{
    if(room?.playing && room.tracker?.confirm(W,H,zoom))$('arVerify').hidden=true;
  };
  function beginAR(r){
    r.scanning=false;r.playing=true;r.tracker.begin();
    $('arScan').hidden=true;
    asDaily=false;mouseLook=false;$('hud').classList.remove('desktop');
    applyDrag();newGame();G.lightAR=slowLobby>=3;show('play');
    enterMatch(r,true);
  }
  async function ready() {
    const r=room;
    if(!r || r.playing || r.scanning || r.finished || r.preparing) return;
    const ar=r.state.kind==='ar';
    if(ar && (!consent.checked || r.state.players.length!==2)) return;
    $('roomReady').disabled=true;
    if(ar) {
      // Do not enter a match until local camera and AI have processed a frame.
      r.preparing=true; r.arError=''; consent.disabled=true;
      audio(); goFull(); status(tr('Chuẩn bị camera…','Preparing camera…'));
      try {
        const {createTracker}=await import('./ar-camera.mjs?v=2');
        if(room!==r || r.finished) return;
        r.tracker=createTracker(cam,tr,message=>{if(room===r)leave(message);});
        await r.tracker.start(message=>{if(room===r)status(message);});
        if(room!==r || r.finished) return;
        if(!r.connected || r.state.players.length!==2) throw Error(tr('Cần đủ hai người kết nối.','Both players must be connected.'));
      } catch(error) {
        r.tracker?.close(); r.tracker=null;
        if(room!==r || r.finished) return;
        leaveFull();r.preparing=false;
        r.arError=error.name==='TypeError' ? tr('Không tải được AI. Kiểm tra mạng rồi thử lại.','Could not load AI. Check your network and retry.') : error.message;
        lobby(r);return;
      } finally { consent.disabled=false; }
      r.preparing=false;zoom=1;keepAwake();scan(r);return;
    } else {
      r.playing=true;
      await begin(opt.cam);
    }
    if(room!==r || r.finished) {resetGame();return;}
    enterMatch(r,false);
  }
  function enterMatch(r,ar){
    r.ready=true; r.lastInput=0;
    $('hud').classList.add('multi');
    $('hud').classList.toggle('duel',duel(r.state.kind));
    $('hud').classList.toggle('ar',ar); $('recenter').hidden=ar;
    $('mpLive').hidden=false;
    $('openSet2').hidden=true;
    set('pauseTitle',tr('Trận vẫn tiếp tục','Match still running'));set('quit',tr('Rời phòng','Leave room'));
    if(r.host) {
      if(r.state.players.length<2 || r.state.players.slice(1).some(p=>!p.ready))
        return leave(tr('Đội hình đã thay đổi. Vui lòng tạo lại phòng.','Roster changed. Please create another room.'));
      r.started=now()+3; r.state.phase='play'; nextWave(r.state,0);snapshot(r);
    } else send(r,'input',{ready:true});
  }
  // Targets are animated locally in the player's own forward coordinate system.
  // Only IDs, hit events, health and scores cross the network.
  function tick(dt) {
    const r=room,s=r.state;
    if(s.phase==='lobby') {hold=3;say(startText,1,false);return false;}
    const time=elapsed(r), me=s.players.find(p=>p.id===r.id);
    if(time<0) {hold=-time;say(''+Math.ceil(hold),1,true);return false;}
    if (hold>0){hold=0;say('',0);}
    G.t=time;
    const pvp=duel(s.kind), team=s.kind==='coop', list=[];
    const local = time-s.since;
    if(r.wave!==s.wave){
      r.wave=s.wave;G.wave=s.wave;
      if(!pvp){G.ammo=G.up.mag;G.reload=0;}
    }
    const add=(id,life,kind,hp,max,yaw,pitch,dist,label='',guard=false)=>{
      const uid=id+':'+life;
      const old=G.drones.find(d=>d.uid===uid);
      const d=old||{...KIND[kind],kind,id,uid,life,max,ph:0,born:1,kick:0,flash:0,vy:0,dash:0};
      if(old && hp<d.hp) d.flash=.09; else d.flash=Math.max(0,d.flash-dt);
      Object.assign(d,{hp,yaw:baseYaw+yaw,pitch,d:dist,shot:team?12-local:99,label,guard});
      list.push(d);
    };
    if(pvp) {
      if(s.kind==='pvp') for(const [i,p] of s.players.entries()) if(p!==me && p.hp>0) {
        const lane=(i-(s.players.length-1)/2)*.37;
        add(p.id,p.life,'scout',p.hp,100,lane+p.move*.48+Math.sin(time*1.4+i)*.19,
          .05+.14*Math.sin(time*1.17+i*2),4.2,p.name,p.shield>time);
      }
      G.shield=Math.max(0,me.shield-time);G.shieldCd=Math.max(0,me.nextShield-time);G.up.cd=10;G.up.shield=1.8;
      if(me.respawn>time) say(tr('Hồi sinh ','Respawn ')+Math.ceil(me.respawn-time),.2);
      else if(s.kind==='pvp' && !list.length) say(tr('Đối thủ đang hồi sinh','Opponents respawning'),.2);
    } else {
      const targets=team?s.targets:me.targets;
      targets.forEach((hp,i)=>{
        if(!hp)return;
        const boss=team && s.wave===6 && !i;
        const max=team?(boss?120*s.players.length:36+s.wave*12):[24,36,24,48,36][i];
        const lane=(i-(targets.length-1)/2)*.32;
        add(i,s.wave,boss?'boss':i%3===1?'tank':'scout',hp,max,
          lane+.18*Math.sin(time*1.5+i*3+s.wave),.06+.16*Math.sin(time*1.1+i*2),
          boss?5.3:team?5.4-2.6*clamp(local/12,0,1):4.25);
      });
    }
    for(const d of G.drones) if(!list.includes(d) && (pvp || d.life===s.wave)){
      d.dead=true;burst(posOf(d),d.color,14);blast(posOf(d),d.kind==='boss');
    }
    G.drones=list;
    const hp=team?s.base:me.hp;
    if(hp<G.hp){G.hurt=.31;G.shake=.38;buzz(45);}
    if(me.score>G.score && pvp) mark('kill');
    G.hp=hp;G.score=me.score;
    return true;
  }
  function hud() {
    const r=room,s=r.state, time=s.phase==='lobby'?-3:elapsed(r), left=Math.max(0,Math.ceil(90-Math.max(time,0)));
    const clock=Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
    set('wave',names[s.kind]+' · '+clock);
    const team=s.kind==='coop';
    const count=team?12:6;
    set('combo',duel(s.kind)?tr('Hạ gục','Kills'):t('Điểm'));
    if(s.kind==='ar') {
      const foe=s.players.find(p=>p.id!==r.id);
      const seen=r.tracker.read(W,H,zoom);
      const prompt=foe?.hp===0 ? tr('Đang hồi sinh','Respawning') :
        time>=0 && foe?.shield>time ? tr('Đối thủ đang có khiên','Opponent shielded') :
        promptAR(seen);
      const verify=seen.reason==='confirm' && seen.inside && !hold && G.hp>0;
      $('arVerify').hidden=!verify;
      if(verify)set('arVerify',tr('Đúng bạn chơi','Confirm opponent'));
      set('mpLive',tr('Bạn ','You ')+(s.players.find(p=>p.id===r.id)?.score||0)+' · '+(foe?.name||'')+' '+(foe?.score||0)+'\n'+prompt);
      return;
    }
    const info=s.kind==='pvp'?'':t('Đợt {0}',s.wave)+(team?'/6':'/15')+' · '+Math.max(0,Math.ceil(count-Math.max(0,time-s.since)))+'s\n';
    set('mpLive',info+sorted(s.players).map(p=>(p.id===r.id?tr('Bạn','You'):p.name.slice(0,8))+' '+vn(p.score)).join('  ·  '));
  }
  $('openRooms').onclick=()=>{
    nickname.value=store.get('dtp-room-name',store.get('dtp-nick',''));
    codeField.placeholder=tr('Mã phòng','Room code'); setup();
  };
  kindField.onchange=()=>set('gameRule',rule(kindField.value));
  $('roomExit').onclick=()=>leave();
  $('roomCreate').onclick=()=>connect(true);
  $('roomJoin').onclick=()=>connect(false);
  $('roomReady').onclick=ready;
  $('roomCopy').onclick=async()=>{
    try{await navigator.clipboard.writeText(room.code);status(tr('Đã chép mã phòng.','Copied room code.'));}
    catch{status(tr('Đọc mã trên màn hình cho bạn bè.','Share the code above.'));}
  };
  window.mp={
    playing:()=>!!room?.playing,
    isAR:()=>!!room?.playing && room.state.kind==='ar',
    clearAR:()=>room?.tracker?.clear(),
    arTargets() {
      const r=room, foe=r.state.players.find(p=>p.id!==r.id);
      if(!foe?.hp || mode!=='play' || !G?.hp || hold || !r.connected || foe.shield>elapsed(r)) return [];
      return r.tracker.read(W,H,zoom).hit ? [{ar:true,o:foe}] : [];
    },
    drawAR(ctx) {
      const r=room, foe=r.state.players.find(p=>p.id!==r.id);
      if(!foe?.hp || hold || !G?.hp || !r.connected) return;
      const {points,hit,reason}=r.tracker.read(W,H,zoom);
      if(!points) return;
      const shield=foe.shield>elapsed(r), color=reason==='confirm'?'#ffe485':shield?'#70e4ff':hit?'#ffac58':'#66f5ce';
      ctx.save();
      ctx.beginPath(); points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();
      ctx.lineJoin='round';ctx.lineWidth=5;ctx.strokeStyle='#041020b3';ctx.stroke();
      ctx.lineWidth=2;ctx.strokeStyle=color;ctx.stroke();ctx.fillStyle=color+'1a';ctx.fill();
      ctx.font='bold 13px system-ui';ctx.textAlign='center';
      const caption=reason==='confirm'?tr('Xác nhận lại','Verify'):(shield?'◇ ':'')+foe.name+'  '+foe.hp+' HP';
      const w=Math.min(W-20,Math.max(112,ctx.measureText(caption).width+20));
      const x=clamp((points[0][0]+points[1][0])/2,w/2+5,W-w/2-5);
      const y=clamp(Math.min(points[0][1],points[1][1])-38,12,H-42);
      ctx.fillStyle='#07121ce6';ctx.fillRect(x-w/2,y,w,31);
      ctx.fillStyle='#fff';ctx.fillText(caption,x,y+17,w-12);
      ctx.fillStyle=color;ctx.fillRect(x-w/2+6,y+22,(w-12)*clamp(foe.hp/100,0,1),4);
      ctx.restore();
    },
    blocked:()=>!!room?.playing && (room.state.phase!=='play'||G.hp<=0||elapsed(room)<0),
    hit(d,crit) {
      if(d.guard || room.hits.length>=4) return;
      room.hits.push({id:d.id,life:d.life,wave:G.wave,crit});
      mark(crit?'crit':'hit');playClip('hit',room.state.kind==='ar'?null:posOf(d),crit?1.23:1,.75);
    },
    shield(){
      if(mode==='play' && duel(room.state.kind) && !hold && G.hp>0 && G.shieldCd<=0){
        room.defend=true;G.shieldCd=10;playClip('shield');
      }
    },
    leave, tick, hud, scanFrame
  };
  addEventListener('pagehide',()=>{if(room)leave();});
})();
