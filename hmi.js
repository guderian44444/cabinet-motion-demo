/* Static training console. No PLC communications or external dependencies. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const all = (q, parent=document) => Array.from(parent.querySelectorAll(q));
  const set = (id, text) => {
    const node = typeof id === 'string' ? $(id) : id;
    if (node.textContent !== String(text)) node.textContent = text;
  };
  const el = (name, cls, text) => {
    const n = document.createElement(name);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const paths = {
    search:'M16 10a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0M14.25 14.5 21 21',
    monitor:'M2 4h20v13H2z M8 21h8 M12 17v4',
    cpu:'M5 5h14v14H5zM9 9h6v6H9zM9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3',
    clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
    stop:'M8 2h8l6 6v8l-6 6H8l-6-6V8zM9 9h6v6H9z',
    help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 2.8c-1 .4-1 1.1-1 2.2M12 17h.05',
    alert:'M12 3c-4 0-6 3-6 7v4l-2 3h16l-2-3v-4c0-4-2-7-6-7M10 20q2 2 4 0',
    warning:'M12 2 1.5 21h21zM12 9v5M12 17h.1',
    box:'M12 2 2 7v10l10 5 10-5V7z M2 7l10 5 10-5M12 12v10',
    code:'M7 6 1 12l6 6M17 6l6 6-6 6M14 3l-4 18',
    home:'M2 10 12 2l10 8M5 8v13h5v-7h4v7h5V8',
    restart:'M3 10a9 9 0 1 1 2 8M3 4v6h6',
    cycle:'M2 11a10 10 0 0 1 18-5l2 3 M22 3v6h-6M22 13a10 10 0 0 1-18 5l-2-3M2 21v-6h6',
    temp:'M9 14V5a3 3 0 1 1 6 0v9a5 5 0 1 1-6 0 M12 9v8 M18 6h3 M18 10h2',
    sliders:'M3 7h5m4 0h9M3 17h10m4 0h4M8 5h4v4H8zM13 15h4v4h-4z',
    expand:'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6',
    shrink:'M9 3v6H3M21 9h-6V3M15 21v-6h6M3 15h6v6',
    play:'M6 4v16l14-8z',
    pause:'M8 5v14M16 5v14',
    step:'M4 5v14l11-7z M19 5v14',
    layers:'M2 7 12 2l10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
    target:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0 M12 1v5 M12 18v5 M1 12h5 M18 12h5 M12 12h.05',
    scan:'M3 8V4h4M17 4h4v4M21 16v4h-4M7 20H3v-4M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
    in:'M12 2v13 M7 10l5 5 5-5M3 14v7h18v-7',
    out:'M12 2v13 M7 7l5-5 5 5M3 14v7h18v-7',
    download:'M3 21h18M12 3v13M6 10l6 6 6-6',
    arrow:'M4 12h16M14 6l6 6-6 6',
    list:'M3 6h1M3 12h1M3 18h1M8 6h13M8 12h13M8 18h13',
    wrap:'M3 5h18M3 11h14a3.5 3.5 0 0 1 0 7h-5m3-3-3 3 3 3M3 18h4',
    close:'M5 5l14 14M19 5 5 19',
    check:'M5 12l4 4L19 6',
    dot:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0'
  };
  function icon(node, key) {
    if (node.dataset.rendered === key) return;
    node.dataset.rendered = key;
    node.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + paths[key] + '"/></svg>';
  }
  for (const i of all('i[data-icon]')) icon(i, i.dataset.icon);
  const startFailure = (text, err) => {
    set('state-label', '未就緒');
    document.body.dataset.state = 'fault';
    $('alert').hidden = false;
    set('alarm-title', text);
    set('alarm-text', '請確認已解壓縮完整資料夾。');
    $('alarm-action').hidden = true;
    all('button').forEach(n => {n.disabled=true;});
    if (err) console.error(err);
  };
  const api = window.CabinetSim;
  let sim, s;
  try {
    sim = api.create();
    s = sim.snapshot();
  } catch (error) {
    startFailure('控制程式載入失敗', error); return;
  }
  const slotNames = {empty:'空位',ready:'完成',testing:'測試中',fail:'異常'};
  const stateNames = {idle:'待命',running:'運轉中',paused:'已暫停',estop:'急停中',fault:'異常',done:'完成'};
  const zoneOfStation = st => st==='T1' ? 'A':'B';
  const two = n => String(Math.floor(n)).padStart(2,'0');
  const slotKey = n => 'C'+two(1+Math.floor((n-1)/8))+' L'+two(1+(n-1)%8);
  const formatTime = (sec, long=false) => {
    const t = Math.max(Math.floor(sec||0),0);
    return (long||t>=3600 ? two(t/3600)+':' : '') + two(t%3600/60)+':'+two(t%60);
  };
  const fixed = v => Number.isFinite(v) ? Number(v).toFixed(1) : '—';
  const axis = v => Number.isFinite(v) ? (Math.abs(Math.round(v)-v)<.05 ? Math.round(v) : v.toFixed(1)) : '—';
  const call = (name, value) => {
    const res = sim.command(name, value);
    s = sim.snapshot(); // Refresh before any chained action.
    return res;
  };
  const selectable = () => ['idle','done'].includes(s.state);
  const isBusy = () => !selectable() || loop !== null;
  const active = (n, yes) => {
    if (n.getAttribute('aria-pressed')!==String(yes)) n.setAttribute('aria-pressed', String(yes));
  };
  const choose = (parent, field, value) => {
    for (const b of all('button[data-'+field+']',$(parent))) {
      const on=b.dataset[field]===String(value);
      b.classList.toggle('selected',on);active(b,on);
    }
  };
  let currentPage='auto', pane='ladder', scene, drawFailure=false, toastTimer, uiTimer=0;
  let currentMax='', whole=false, loop=null, lastState=null, forceUpdate=false;
  let recipeZone, edited=false, trackZone=s.zone, ioFilter='all', viewedCount=0, eventTop='', follow=true, highlighted=0, wrapped=true, codeId='', watchId='', pinned='';
  const prevEventKey = () => {
    const r=s.events?.[0];
    return r ? String(r.time)+'/'+r.text : '';
  };
  function notify(msg, error=false) {
    if (!msg) return;
    clearTimeout(toastTimer);
    set('toast',msg);$('toast').classList.toggle('error',error);$('toast').hidden=false;
    toastTimer = setTimeout(() => {$('toast').hidden=true;}, error?4200:2450);
  }
  function fire(name, value, quiet=false) {
    const res = call(name,value);
    if (!res.ok) notify(res.message||'目前無法執行指令',true);
    else if (!quiet && res.message) notify(res.message);
    forceUpdate=true;
    return !!res.ok;
  }
  function begin(job, complete=false) {
    if (isBusy()) return;
    if (s.mode!=='auto' && !fire('mode','auto',true)) return;
    if (!fire(job,undefined,true)) return;
    loop = complete ? {phase:'in',zone:s.zone,port:s.port,slot:s.slot} : null;
    
    setFollow(true);codeId='';trackZone=s.zone;ioSearchChanged();
    const target=s.zone+'櫃 '+slotKey(s.slot);
    notify(complete ? '完整循環 · '+target : (job==='in'?'開始入料':'開始出料')+' · '+target);
  }
  function advanceLoop() {
    if(!loop)return;
    if(!selectable()){
      if(loop.phase==='test'&&(s.state==='estop'||s.state==='fault'))loop.hold=true;
      return;
    }
    const status=s.slots[loop.zone][loop.slot-1];
    if (loop.phase==='out') {
      loop=null;
      notify('完整循環結束，載具已出料。'); return;
    }
    if (loop.phase==='in') loop.phase='test';
    if (status==='fail' || status==='empty') {
      loop=null;
      notify(status==='fail'?'試驗失敗，請檢查格位再選擇出料。':'目標格位無載具，已取消後續工單。', true); return;
    }
    if(status!=='ready'||loop.hold)return;
    if (s.zone!==loop.zone || s.port!==loop.port || s.slot!==loop.slot) {
      loop=null;
      notify('目標已改變，已取消後續出料。',true); return;
    }
    if (fire('out',undefined,true)) {
      loop.phase='out';notify('試驗完成，自動出料。');
    } else loop=null;
  }
  function stopPending() {
    loop=null;forceUpdate=true;notify('已取消後續工單，目前工單仍繼續。');
  }
  function selectTarget(v) {
    if(isBusy())return;
    const target={zone:s.zone,port:s.port,slot:s.slot,...v};
    if (fire('select',target,true)) {trackZone=target.zone;ioSearchChanged();chartDirty=true;}
  }
  function onPage(page) {
    if (page==='manual' && s.mode!=='manual') {
      if (isBusy()) {notify('請先完成當前工單，再切至手動。',true);return;}
      if (!fire('mode','manual',true)) return;
    }
    if (page==='auto' && s.mode!=='auto') {
      if (!fire('mode','auto',true)) return;
    }
    currentPage=page;
    choose('hmi-tabs','page',page);
    for(const section of all('.hmi-page'))section.hidden=section.id!=='view-'+page;
    $('left-body').scrollTop=0;
    chartDirty=true;forceUpdate=true;
  }
  let referenceLine=0;
  const ladder=window.mountLadder(api,(file,line)=>{
    follow=false;pinned=file;referenceLine=line;
    onPane('source');drawST();
    requestAnimationFrame(()=>{
      const row=$('lines').children[line-1];
      if(row)$('editor').scrollTop=row.offsetTop-$('editor').clientHeight*.25;
    });
  });
  function onPane(name) {
    pane=name;
    choose('plc-tabs','pane',name);
    for(const section of all('.plc-pane'))section.hidden=section.id!=='pane-'+name;
    if (name==='source') centerCode();
    if (name==='ladder'&&referenceLine)setFollow(true);
    if (name==='ladder')ladder.draw(s,currentPage);
    if (name==='events') {eventTop='';$('event-new').hidden=true;}
    forceUpdate=true;
  }
  function resize() {
    try { if (scene && $('mechanism').clientWidth>0) scene.resize?.(); } catch(e) { failScene(e); }
    chartDirty=true;
    if (follow) centerCode();
  }
  function expand(target,fromLink=false) {
    const newMax=currentMax===target ? '' : target;
    const old=currentMax;
    currentMax=newMax;
    $('workbench').classList.toggle('maxed',!!newMax);
    all('main>section').forEach(n=>n.classList.toggle('max',n.id===newMax));
    all('[data-max]').forEach(b=>{
      const yes=b.dataset.max===newMax;
      icon(b.querySelector('i'),yes?'shrink':'expand');
      active(b,yes);
      b.dataset.original ||= b.title;
      b.title=yes?'回到主畫面':b.dataset.original;
      b.setAttribute('aria-label',b.title);
    });
    if(newMax) window.scrollTo({top:0,behavior:'instant'});
    requestAnimationFrame(()=>{
      if (!newMax && old && !fromLink && window.innerWidth<=1030) $(old).scrollIntoView({block:'start',behavior:'instant'});
      resize();
    });
  }
  function failScene(error) {
    if (drawFailure) return;
    drawFailure=true;
    console.warn('3D view',error);
    $('scene-fallback').hidden=false;
    set($('scene-fallback').querySelector('span'),'3D 模型暫不可用。請確認場景資料與 WebGL 支援，仍可操作 HMI 和程式監看。');
    all('#camera button,#shell,#reset-camera').forEach(b=>{b.disabled=true;});
  }
  function initScene() {
    try {
      scene=window.CabinetScene.create($('mechanism'));
      scene.view('auto');
      scene.update(s);
      $('scene-fallback').hidden=true;
      choose('camera','view','auto');
    }catch(e){failScene(e);}
  }
  function view(v) {
    if (!scene || drawFailure) return;
    scene.view(v);choose('camera','view',v);
  }
  function writeFile(name,content,mime='text/plain;charset=utf-8') {
    const file=new Blob(['\uFEFF',content],{type:mime});
    const a=document.createElement('a'); const url=URL.createObjectURL(file);
    a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function modal(title, body, primary, action) {
    const dlg=$('dialog');
    set(dlg.querySelector('h2'),title);
    $('dialog-body').replaceChildren(body);
    const end=dlg.querySelector('.dialog-actions');
    end.replaceChildren();
    if (primary) {
      const cancel=el('button','','取消');cancel.onclick=()=>dlg.close();end.append(cancel);
    }
    const ok=el('button',primary?'danger-outline':'primary',primary||'關閉');
    ok.onclick=()=>{dlg.close();action?.();};
    end.append(ok);
    dlg.showModal();
  }
  function help() {
    const body=el('div');
    body.innerHTML='<p><b>一鍵操作</b>　選擇 A 或 B 櫃、交接站與格位。入料會將載具存入空格，出料會把已測載具放回母盤並送出。若當前格不適用，系統會自選可用格。點選異常格可安排出料。</p>'+
      '<p><b>完整循環</b>　自動入料、等待同一格測試完成，再出料。工單運行中可暫停或調整倍速。暫停後按單步，可完成當前工步並停在下一步。</p>'+
      '<p><b>手動與異常</b>　空閒時切至手動個別操作，回原點後再切回自動。診斷頁能注入故障。先解除故障或急停，再按故障復歸，確認狀態後續行。</p>'+
      '<p><b>聯動檢視</b>　拖曳旋轉視角，滾輪縮放。階梯圖跟隨當前工步。點選「本步全部」或選「完整順序」可看其他梯級，按「跟隨」回到目前工步。按面板右上角可放大單一檢視。</p>'+
      '<p><b>現場對照</b>　核對 PLC 程式與網頁頁尾版本、程式名稱及梯號。搜尋可輸入梯號、M / D、X / Y、端子或中文用途。點選 I/O 位址或 ST 內加底線的行號可反查對應梯級。按梯號旁的「指令」查看原始操作數，「ST」可輔助定位。畫面顯示模擬掃描值。實機訊號請以工程軟體監視。</p>'+
      '<p><b>階梯圖讀法</b>　斜線是常閉，括弧是 OUT 線圈，方框為條件指令。綠色代表路徑導通，橘色代表條件未成立。點接點看實際裝置與對照點號。「未取樣」表示此梯沒有當次掃描的資料。輸出請求寫入 M，硬體映射及遠端訊號須在現場核對。</p>'+
      '<p><b>GX Works3</b>　在空白 LD 程式中，選「編輯 → 匯入檔案 → Tab CSV」。匯入會覆蓋目的程式，現場專案請先另存副本。匯入前確認版號與裝置配置。</p>'+
      '<p><b>離線示範</b>　設備位置、時間、溫度與 I/O 為模擬值。此頁不連線 PLC。重新載入會還原示範資料。故障復歸不會直接重啟設備。</p>'+
      '<p><a href="control/Sequence.st" download>順序 ST 對照</a>　<a href="control/Tags.csv" download>HMI 標籤</a>　<a href="control/Manual.csv" download>手動命令</a>　<a href="control/Alarms.csv" download>警報表</a>　<a href="control/Cells.csv" download>格位表</a></p>';
    modal('操作說明',body);
  }
  function steps() {
    const list=el('ol');
    const plan=s.stages||[];
    for(const [index,step] of plan.entries()) {
      const li=el('li',index===s.index?'current':'');
      const txt=el('div');
      txt.append(el('strong','',step.title),el('small','',step.detail));
      li.append(el('i','',String(step.step).padStart(3,'0')),txt);list.append(li);
    }
    if(!plan.length) list.append(el('p','','按下入料或出料後，即可檢視此工單的完整動作順序。'));
    modal('工步明細',list);
    list.querySelector('.current')?.scrollIntoView({block:'center'});
  }

  // The station I/O belongs to the PLC on the physical transfer side.
  // The selected rack and fork, however, report to the selected cabinet.
  const cells=[],marks={empty:'dot',testing:'clock',ready:'check',fail:'close'};
  const sense=(id,on)=>{
    const n=$(id);
    n.classList.toggle('on',!!on);
    n.setAttribute('aria-label',n.textContent+' '+(on?'ON':'OFF'));
    n.title=on?'ON':'OFF';
  };
  function buildRack() {
    const grid=$('rack');
    grid.append(el('span'));
    for(let c=1;c<=6;c++)grid.append(el('span','coord','C'+two(c)));
    for(let r=8;r>=1;r--) {
      grid.append(el('span','coord row-name','L'+two(r)));
      for(let c=0;c<6;c++) {
        const i=c*8+r;
        const b=el('button','cell');
        b.dataset.slot=i;
        const glyph=el('i');glyph.dataset.icon='slot';b.append(glyph);
        grid.append(b);cells[i-1]=b;
      }
    }
  }
  let rackKey='';
  function drawRack() {
    const list=s.slots[s.zone];
    const selected=s.rack[s.zone][s.slot-1];
    const key=s.zone+'|'+s.slot+'|'+list.join()+'|'+isBusy();
    if(key!==rackKey) {
      rackKey=key;
      const used=list.filter(v=>v!=='empty').length;
      set('capacity','已用 '+used+' / '+list.length+' 格');
      for(const [i,b] of cells.entries()) {
        const state=list[i];
        const yes=i+1===s.slot;
        b.className='cell '+state;
        b.title=s.zone+' 櫃 · '+slotKey(i+1)+' · '+slotNames[state];
        b.setAttribute('aria-label',b.title);active(b,yes);
        icon(b.firstChild,marks[state]);b.firstChild.hidden=!yes&&state==='empty';
        b.disabled=isBusy();
      }
      set('slot-id',s.zone+' · '+slotKey(s.slot));
      const menu=$('manual-slot');
      if(!menu.length)for(let i=1;i<=48;i++)menu.append(new Option('',String(i)));
      for(let i=0;i<list.length;i++)menu.options[i].text=slotKey(i+1)+' · '+slotNames[list[i]];
      menu.value=String(s.slot);menu.disabled=isBusy();
      set('slot-id2',s.zone+' 櫃');
      set('slot-status',slotNames[selected.status]);
      $('slot-status').className=selected.status;
    }
    set('slot-temp',fixed(selected.temp)+' °C');
    set('slot-detail',selected.status==='testing'?'剩 '+formatTime(Math.ceil(selected.remaining)):selected.report||'');
    for(const k of ['mouth','deep','pcb'])sense(k,selected[k]);
  }
  function commandButtons(id,items) {
    const root=$(id+'-groups');
    const groups=new Map();
    for(const x of items) {
      if (!groups.has(x.group)) {
        const grid=el('div','command-grid');groups.set(x.group,grid);
        const heading=el('h3','group-head',x.group||'異常項目');
        if(id==='manual'){
          const status=el('small');status.dataset.group=x.group;heading.append(status);
        }
        root.append(heading,grid);
      }
      const b=el('button','',x.label);
      b.dataset[id]=x.id;
      if(id==='manual'&&x.condition)b.title='許可 '+x.condition+'\n完成 '+x.done;
      else if(x.detail)b.title=x.detail;
      groups.get(x.group).append(b);
    }
  }
  function drawManual(){
    const m=s.motion;
    const bank=s.temperature[s.zone];
    const status={
      '門與托架':'門 '+axis(m.door)+'  ·  托架 '+axis(m.dock)+' mm',
      '主站':'升 '+axis(m.lift)+'  ·  轉 '+axis(m.turn)+'°  ·  銷 '+axis(m.pin)+'  ·  擋 '+axis(m.stop),
      '移載軸':'X '+axis(m.x)+'  Y '+axis(m.y)+'  Z '+axis(m.z)+'  '+(m.magnet?'吸合':'釋放'),
      '溫控試驗':fixed(bank.temp)+' °C  ·  風機 '+(bank.fan?'ON':'OFF')+'  ·  電熱 '+(bank.heat?'ON':'OFF'),
      '輸送':(m.belt>0?'往站':m.belt<0?'回中':'皮帶停止')+'  ·  倍速鏈'+(m.chain?'運轉':'停止'),
      '維護':s.atHome?'原點成立':'未回原點'
    };
    for(const n of all('#manual-groups [data-group]'))set(n,status[n.dataset.group]||'');
    for(const b of all('#manual-groups [data-manual]'))b.classList.toggle('executing',b.dataset.manual===s.manual);
  }
  let recovery='',controlKey='';
  function drawStatus() {
    const mode=s.mode==='manual', estop=s.state==='estop', paused=s.state==='paused';
    const injecting=s.injection && s.injection!=='none';
    const fault=s.alarm||null;
    const running=s.state==='running',busy=isBusy();
    const waiting=loop?.phase==='test' && selectable();
    const held=waiting&&loop.hold;
    const altered=[s.mode,s.state,s.zone,s.port,s.station,s.injection,fault?.id,fault?.title,fault?.detail,loop?.phase,held,currentPage].join('|');
    if(controlKey!==altered) {
      controlKey=altered;
      document.body.dataset.state=held?'paused':waiting?'running':s.state;
      set('state-label',held?'已暫停':waiting?'測試中':stateNames[s.state]||s.state);
      set('mode',mode?'手動模式':'自動模式');$('mode').classList.toggle('manual',mode);
      set('transfer-id',s.station);
      set('scene-badge',s.zone+s.port+' / '+s.station);
      choose('zones','zone',s.zone);choose('ports','port',s.port);
      for(const b of all('#ports button'))set(b,s.zone+b.dataset.port);
      for(const b of all('#zones button,#ports button,#in,#out,[data-action=home]')) b.disabled=busy;
      for(const b of all('[data-manual]')) b.disabled=b.dataset.manual!=='buzzerMute'&&(busy||!mode);
      for(const b of all('[data-fault]'))active(b,b.dataset.fault===s.injection);
      for(const b of all('[data-action=step]'))b.disabled=!paused;
      for(const b of [$('pause'),$('hmi-pause')]) {
        b.disabled=!(paused||running||waiting);
        icon(b.querySelector('i'),paused||held?'play':'pause');set(b.querySelector('span'),paused||held?'續行':waiting?'暫緩出料':'暫停');
      }

      $('cycle').classList.toggle('pending',!!loop);
      icon($('cycle').querySelector('i'),loop?'close':'cycle');
      set($('cycle').querySelector('span'),loop?'取消接續':'完整循環');
      set($('cycle').querySelector('small'),!loop?'入料 → 測試 → 出料':loop.phase==='in'?'保留本次入料':waiting?'取消自動出料':'保留本次出料');
      $('cycle').disabled=loop?.phase==='out'||(busy&&!loop);
      if(loop?.phase==='out') {set($('cycle').querySelector('span'),'完整循環');set($('cycle').querySelector('small'),'正在出料');icon($('cycle').querySelector('i'),'cycle');}
      set('manual-note',mode?'按一下執行一項動作。切回自動前請先回原點。':'請先結束自動流程。');
      const f=api.faults.find(x=>x.id===s.injection);
      set('fault-note',injecting?'已注入「'+(f?.label||s.injection)+'」。解除後按故障復歸，再確認是否續行。':'選擇故障，觀察互鎖反應。解除故障後請復歸。');
      $('fault-note').classList.toggle('caution',!!injecting);
      $('remove-fault').disabled=!injecting;
      $('alert').hidden=!(estop||fault||injecting||s.state==='fault');
      set('alarm-title',estop?'模擬急停':fault?'AL'+two(fault.code)+'　'+fault.title:injecting?'演練 · '+(f?.label||s.injection):'異常');
      set('alarm-text',estop?'先解除急停，再按故障復歸。':fault?.detail||(injecting?'異常注入中，對應檢知條件將受到影響。':'請確認條件後復歸。'));
      recovery=estop?'release':injecting?'fault':'reset';
      set('alarm-action',estop?'解除急停':injecting?'解除注入':'故障復歸');
      $('e-stop').disabled=estop;
      set($('e-stop').querySelector('span'),estop?'已急停':'模擬急停');
      if(lastState==='fault'&&paused) notify('故障已復歸。確認後可按續行。');
      lastState=s.state;
    }
    set('clock',formatTime(s.clock,true));
    set('elapsed',formatTime(s.elapsed));$('speed').value=String(s.speed);
    for(const key of ['x','y','z','lift','turn'])set('axis-'+key,axis(s.motion[key]));
    const pct=waiting?Math.max(0,1-s.rack[s.zone][s.slot-1].remaining/Math.max(1,s.testTime)):Math.min(Math.max(0,s.progress||0),1);
    $('progress').style.transform='scaleX('+pct+')';
    $('progress').parentElement.setAttribute('aria-valuenow',String(Math.round(pct*100)));
    const code=s.manualCode?'M'+two(s.manualCode):'S'+String(s.step||(s.state==='done'&&s.total?590:0)).padStart(3,'0');
    const stage=s.total?two(Math.min(s.total,s.index+1))+' / '+two(s.total):'工步';
    set('step',waiting?'TEST':code);set('step-count',stage);
    set('step-title',held?'自動出料已暫緩，按續行恢復':waiting?'載具測試中，完成後自動出料':s.title||'等待工單');
    set('step-detail',waiting?s.zone+' 櫃 · '+slotKey(s.slot)+'　剩餘 '+formatTime(Math.ceil(s.rack[s.zone][s.slot-1].remaining))+'　櫃溫 '+fixed(s.temp)+' °C':s.detail||'選擇目標機櫃、交接站與格位，再按入料、出料或完整循環。');
    set('plc-status',(pane==='ladder'?'LD · ':pane==='source'?'ST · ':'')+s.zone+' · '+(waiting?'TEST':code));
    set('hmi-step',(waiting?'測試中　'+formatTime(Math.ceil(s.rack[s.zone][s.slot-1].remaining)):code+'　'+(s.title||stateNames[s.state])));
  }


  // Render the exact ST text provided by the simulation, including comments and line breaks.
  const token=/\(\*.*?\*\)|\/\/.*|'(?:''|[^'])*'|\b(?:IF|THEN|ELSIF|ELSE|END_IF|FOR|END_FOR|TO|DO|WHILE|END_WHILE|REPEAT|UNTIL|END_REPEAT|CASE|OF|END_CASE|RETURN|EXIT|VAR|VAR_INPUT|VAR_OUTPUT|END_VAR|NOT|AND|OR|XOR|MOD|TRUE|FALSE|INT|DINT|WORD|BOOL|TIME|REAL)\b|\b(?:[A-Z0-9]+_)?[XYMD][0-9]+\b|\b(?:T#)?[0-9]+(?:\.[0-9]+)?(?:ms|s)?\b/gi;
  let shownLines=[];
  function highlightedLine(line,num,file) {
    const row=el('div','code-line');
    const code=el('code');
    let pos=0;
    for(const match of line.matchAll(token)) {
      const str=match[0];
      if(match.index!==pos) code.append(line.slice(pos,match.index));
      const cls= /^(?:\(\*|\/\/)/.test(str)?'comment':str.startsWith("'")?'str':/^(?:[0-9]|T#)/i.test(str)?'num':/[XYMD][0-9]+$/i.test(str)?'addr':'key';
      code.append(el('span',cls,str));
      pos=match.index+str.length;
    }
    if(pos<line.length)code.append(line.slice(pos));
    const number=el('span','code-no',num);
    if(ladder.hasSource?.(file,num)){
      number.classList.add('gx-link');number.dataset.gxLine=num;
      number.title='對照階梯圖 · '+file+' L'+num;
      number.tabIndex=0;number.setAttribute('role','button');
      number.setAttribute('aria-label','查找對應第 '+num+' 行的梯級');
    }
    row.append(number,code);return row;
  }
  function centerCode() {
    if(!follow||pane!=='source')return;
    const editor=$('editor');
    const row=$('lines').children[highlighted-1];
    if(!row||!editor.clientHeight)return;
    editor.scrollTop=row.offsetTop-editor.clientHeight*.31;
  }
  function setFollow(value) {
    referenceLine=0;
    pinned=value?'':codeId;
    follow=value;active($('follow'),value);forceUpdate=true;
    if (value) requestAnimationFrame(centerCode);
  }
  function drawST() {
    const file=follow||!pinned?s.code.file:pinned;
    const showing=file===s.code.file;
    const lines=showing?s.code.lines:api.programs[file],mark=referenceLine||(showing?s.code.active:0);
    const changed=file!==codeId;
    if(changed) {
      shownLines=lines;
      const node=document.createDocumentFragment();
      lines.forEach((line,i)=>node.append(highlightedLine(line,i+1,file)));
      $('lines').replaceChildren(node);
      codeId=file;highlighted=0;
      $('file-name').value=codeId;
      $('editor').scrollLeft=0;$('editor').scrollTop=0;
    }
    if(highlighted!==mark||changed){
      const rows=$('lines').children;
      rows[highlighted-1]?.classList.remove('active');
      highlighted=mark;
      rows[highlighted-1]?.classList.add('active');
      set('line-label',highlighted?'Ln '+highlighted+' / '+lines.length:lines.length+' 行');
      centerCode();
    }
    active($('follow'),follow);
    set('follow-status',referenceLine?'階梯圖對照 · 按定位恢復跟隨':follow?'跟隨目前工步':showing?'瀏覽中 · 按定位恢復跟隨':'執行 '+s.code.file+' L'+s.code.active);
  }
  let watches=[],ioRows=[],ioRoot='',ioQuery='';
  // Use the physical A/B PLC address even on T1→B2 or T2→A2 crossovers.
  function watchAddresses() {
    const n=s.step,manual=s.manual||'';
    const [mother,gap,edge,low,high,up,dn]=s.zone==='A'
      ? ['X062','X063','X064','X065','X066','X067','X070']
      : ['X071','X072','X073','X074','X075','X076','X077'];
    const door=s.port===1?['X004','X005']:['X012','X013'];
    if(s.alarm?.id==='gap')return [mother,gap,edge,low,up,dn];
    if(currentPage==='climate'||n===250||loop?.phase==='test'||/^(fan|heat|test)/.test(manual))return ['X023','X024','X026','X030','X031','X032'];
    if((n>=10&&n<=30)||/^(stop|lift)/.test(manual))return ['X042','X043','X044','X045','X052','X053'];
    if((n>=40&&n<=70)||(n>=520&&n<=540)||/^(turn|pins)/.test(manual))return ['X054','X055','X056','X057','X060','X061'];
    if((n>=80&&n<=110)||n===190||(n>=420&&n<=510)||/^(dock|belt)/.test(manual))return [mother,gap,edge,low,up,dn];
    if((n>=120&&n<=180)||(n>=360&&n<=410)||/^(door|toPort|forkOut)/.test(manual))return [...door,up,high,'X000','X001'];
    if((n>=200&&n<=350)||/^(fork|mag|toSlot)/.test(manual))return ['X002','X003','Y004','Y005','X000','X001'];
    if(n>=550)return ['X040','X041','X042','X043','X052','X053'];
    return ['X042','X043','X052','X053','X000','X001'];
  }
  const updateValue=(row,v)=>{
    const enabled=!!v;
    if(row.on===enabled)return;
    row.on=enabled;row.node.classList.toggle('active',enabled);
    set(row.state,enabled?'ON':'OFF');
  };
  function drawWatch(){
    const addresses=watchAddresses();
    const key=s.zone+s.station+addresses.join();
    if(key!==watchId) {
      watchId=key;
      const station=zoneOfStation(s.station);
      $('watch-list').replaceChildren();
      watches=addresses.map(address=>{
        const zone=/^X0[4-7]/.test(address)?station:s.zone;
        const info=api.io[zone].find(r=>r.address===address);
        const node=el('div','watch-item');
        const line=el('div','sig-row'),state=el('span','sig-state');
        line.append(el('span','sig-code',zone+'·'+address),state);
        node.append(line,el('div','sig-label',info?.label||address));
        node.title=zone+' 櫃 '+address+' · '+info?.label+' · '+info?.terminal;
        $('watch-list').append(node);
        return {node,zone,address,state};
      });
    }
    for(const row of watches)updateValue(row,s.io[row.zone][row.address]);
  }
  function ioSearchChanged() {
    ioQuery=$('io-search').value.trim().toLowerCase();forceUpdate=true;
    $('io-list').parentElement.scrollTop=0;
  }
  function drawIO() {
    if(ioRoot!==trackZone) {
      ioRoot=trackZone;$('io-list').replaceChildren();
      choose('io-zone','track',trackZone);
      ioRows=api.io[trackZone].map(item=>{
        const node=el('div','io-row');
        const label=el('div','sig-label',item.label);
        label.append(el('small','',[item.tag,item.terminal].filter(Boolean).join('　')));
        const state=el('span','sig-state');
        const signal=el('button','sig-code gx-link',item.address);
        signal.title='查找 '+item.address+' 的梯級';
        signal.onclick=()=>{ladder.go(item.address);onPane('ladder');};
        node.append(signal,label,state);
        $('io-list').append(node);
        return {node,address:item.address,kind:item.kind,state,search:node.textContent.toLowerCase()};
      });
    }
    let visible=0,on=0;
    for(const row of ioRows) {
      updateValue(row,s.io[trackZone][row.address]);
      const pass=(ioFilter==='all'||ioFilter===row.kind||(ioFilter==='ON'&&row.on))&&row.search.includes(ioQuery);
      if(pass) {visible++;if(row.on)on++;}
      if(row.node.hidden===pass)row.node.hidden=!pass;
    }
    $('io-empty').hidden=visible>0;
    set('io-count',visible+' / '+ioRows.length+' 訊號 · '+on+' ON');
  }
  function drawEvents() {
    const key=prevEventKey();
    if(key===eventTop&&s.events.length===viewedCount)return;
    eventTop=key;viewedCount=s.events.length;
    const list=document.createDocumentFragment();
    for(const e of s.events) {
      const item=el('li',e.level);
      item.append(el('time','',formatTime(e.time,true)),el('span','',e.text));
      list.append(item);
    }
    $('events').replaceChildren(list);$('no-events').hidden=s.events.length!==0;
    $('events-export').disabled=s.events.length===0;
  }
  function exportEvents(){
    const quote=x=>'"'+String(x).replace(/"/g,'""')+'"';
    const arr=s.events.map(e=>[e.time.toFixed(3),formatTime(e.time,true),e.level,e.text].map(quote).join(','));
    writeFile('Events.csv',['模擬秒數,模擬時刻,類別,訊息',...arr].join('\r\n'),'text/csv;charset=utf-8');
  }

  // Keep the trend clock in the same timebase as the simulated PLC.
  let chartDirty=true,nextSample=0;
  const samples=[];
  function recordTemps() {
    if(s.clock<nextSample&&samples.length)return;
    samples.push({t:s.clock,A:s.temperature.A.temp,B:s.temperature.B.temp,ASV:s.temperature.A.setpoint,BSV:s.temperature.B.setpoint});
    while(samples.length>2&&samples[1].t<s.clock-120)samples.shift();
    chartDirty=true;nextSample=s.clock+0.4;
  }
  function drawChart(){
    const c=$('chart');
    if(!chartDirty||!c.clientWidth||!samples.length)return;
    chartDirty=false;
    const w=c.clientWidth,h=c.clientHeight,d=Math.min(2,devicePixelRatio||1),g=c.getContext('2d');
    c.width=Math.round(w*d);c.height=Math.round(h*d);g.scale(d,d);
    const end=samples[samples.length-1].t;
    const x=t=>26+(t+120-end)/120*(w-36);
    const y=t=>9+(80-t)/60*(h-31);
    g.font='11px "Segoe UI", sans-serif';g.textBaseline='middle';g.fillStyle='#657c8a';g.strokeStyle='#d6e1e8';
    g.lineWidth=.75;
    for(const temp of [20,40,60,80]){
      g.fillText(String(temp),4,y(temp));g.beginPath();g.moveTo(25,y(temp));g.lineTo(w-9,y(temp));g.stroke();
    }
    g.textAlign='center';
    for(const t of [-120,-90,-60,-30,0])g.fillText(t?t+'s':'0',x(end+t),h-8);
    g.save();g.beginPath();g.rect(24,1,w-27,h-17);g.clip();
    for(const [key,color] of [[s.zone+'SV','#c68023'],[s.zone,'#007868']]){
      g.strokeStyle=color;g.fillStyle=color;g.lineWidth=key.length===1?2:1.4;g.setLineDash(key.length===1?[]:[5,4]);
      g.beginPath();
      for(const point of samples)g.lineTo(x(point.t),y(point[key]));
      g.stroke();g.beginPath();g.arc(x(end),y(samples[samples.length-1][key]),3,0,2*Math.PI);g.fill();
    }
    g.restore();
  }
  function drawClimate() {
    const zone=s.temperature[s.zone];
    if(recipeZone!==s.zone||!edited){
      if(document.activeElement!==$('setpoint')||recipeZone!==s.zone)$('setpoint').value=zone.setpoint;
      if(document.activeElement!==$('duration')||recipeZone!==s.zone)$('duration').value=s.testTime;
      edited=false;recipeZone=s.zone;
    }
    set('pv',fixed(zone.temp));set('sv',fixed(zone.setpoint)+' °C');
    for(const k of ['fan','heat','ssr'])sense(k,zone[k]);
    drawChart();
  }
  function saveRecipe(e){
    e.preventDefault();
    const value=$('setpoint').valueAsNumber,duration=$('duration').valueAsNumber;
    if(fire('setpoint',value,true)&&fire('testTime',duration,true)){
      edited=false;chartDirty=true;
      nextSample=s.clock;
      notify(s.zone+' 櫃 · 目標 '+fixed(value)+' °C · 測試 '+duration+' 秒');
    }
  }


  function clearDemo() {
    modal('重設模擬資料',el('p','','兩櫃的示範格位、溫度設定、執行中的工單與事件紀錄都會還原成開啟頁面時的狀態。'),'確認重設',()=>{
      if(!fire('clear',undefined,true))return;
      samples.length=0;nextSample=0;loop=null;
      eventTop=controlKey=rackKey=codeId='';viewedCount=0;edited=false;
      trackZone=s.zone;ioFilter='all';$('io-search').value='';choose('io-filter','filter','all');ioSearchChanged();
      setFollow(true);ladder.reset();onPage('auto');onPane('ladder');view('auto');setShell(false);
      notify('已還原兩櫃示範資料。');
    });
  }
  function setShell(yes) {
    whole=!!yes;
    active($('shell'),whole);scene?.shell(whole);
  }
  function pauseOrContinue(){
    if(loop?.phase==='test'&&selectable()){
      loop.hold=!loop.hold;forceUpdate=true;
      if(loop.hold)notify('試驗持續，出料須按續行。');
      return;
    }
    fire(s.state==='paused'?'resume':'pause',undefined,true);
  }
  buildRack();
  commandButtons('manual',api.manual);
  commandButtons('fault',api.faults);
  $('in').onclick=()=>begin('in');$('out').onclick=()=>begin('out');
  $('cycle').onclick=()=>loop?stopPending():begin('in',true);
  $('show-steps').onclick=steps;
  $('help').onclick=$('ld-version').onclick=help;
  function openGXLine(e) {
    const line=e.target.closest('[data-gx-line]')?.dataset.gxLine;
    if(line&&ladder.source(codeId,Number(line)))onPane('ladder');
  }
  $('lines').onclick=openGXLine;
  $('lines').onkeydown=e=>{
    if(['Enter',' '].includes(e.key)&&e.target.hasAttribute('data-gx-line')){
      e.preventDefault();openGXLine(e);
    }
  };
  $('close-dialog').onclick=()=>$('dialog').close();
  $('speed').onchange=e=>fire('speed',Number(e.target.value),true);
  $('pause').onclick=$('hmi-pause').onclick=pauseOrContinue;
  $('e-stop').onclick=()=>fire('estop',undefined,true);
  $('alarm-action').onclick=()=>fire(recovery,recovery==='fault'?'none':undefined,true);
  $('remove-fault').onclick=()=>fire('fault','none',true);
  $('clear-sim').onclick=clearDemo;
  $('reset-camera').onclick=()=>scene?.reset();
  $('shell').onclick=()=>setShell(!whole);
  for(const file of Object.keys(api.programs||{}))$('file-name').append(new Option(file,file));
  $('file-name').onchange=e=>{setFollow(false);pinned=e.target.value;drawST();};
  $('manual-slot').onchange=e=>{selectTarget({slot:Number(e.target.value)});e.target.value=String(s.slot);};
  $('follow').onclick=()=>setFollow(!follow);
  $('wrap').onclick=()=>{
    wrapped=!wrapped;active($('wrap'),wrapped);$('editor').classList.toggle('nowrap',!wrapped);
    requestAnimationFrame(centerCode);
  };
  $('download').onclick=()=>writeFile(codeId,shownLines.join('\r\n'));
  $('events-export').onclick=exportEvents;
  $('more-io').onclick=()=>{
    trackZone=watches[0]?.zone||s.zone;ioFilter='all';choose('io-filter','filter',ioFilter);
    $('io-search').value='';ioSearchChanged();onPane('io');
  };
  $('io-search').oninput=ioSearchChanged;
  $('recipe').oninput=()=>{edited=true;};$('recipe').onsubmit=saveRecipe;
  $('editor').addEventListener('wheel',()=>setFollow(false),{passive:true});
  $('editor').addEventListener('touchmove',()=>setFollow(false),{passive:true});
  $('editor').addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','Home','End','PageDown','PageUp'].includes(e.key))setFollow(false);});
  document.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if (!b||b.disabled)return;
    const d=b.dataset;
    if(d.zone)selectTarget({zone:d.zone});
    else if(d.port)selectTarget({port:Number(d.port)});
    else if(d.slot)selectTarget({slot:Number(d.slot)});
    else if(d.page)onPage(d.page);
    else if(d.pane)onPane(d.pane);
    else if(d.action)fire(d.action,undefined,d.action==='step');
    else if(d.fault)fire('fault',d.fault,true);
    else if(d.manual)fire('manual',d.manual,true);
    else if(d.view)view(d.view);
    else if(d.max)expand(d.max);
    else if(d.jump){
      if(currentMax)expand(currentMax,true);
      $(d.jump).scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    } else if(d.filter) {
      ioFilter=d.filter;choose('io-filter','filter',ioFilter);ioSearchChanged();
    } else if(d.track){
      trackZone=d.track;ioSearchChanged();
    }
    if(forceUpdate)draw();
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!$('dialog').open&&currentMax)expand(currentMax);
  });
  window.addEventListener('resize',resize);
  let lastFrame=null;
  document.addEventListener('visibilitychange',()=>{lastFrame=null;});
  function draw(){
    forceUpdate=false;
    recordTemps();drawStatus();drawRack();
    if(currentPage==='climate')drawClimate();
    if(currentPage==='manual')drawManual();
    if(pane==='ladder'&&(!currentMax||currentMax==='plc'))ladder.draw(s,currentPage);
    if(pane==='source'){drawST();drawWatch();}
    if(pane==='io')drawIO();
    if(pane==='events')drawEvents();
    else if(s.events[0]?.level==='error'&&prevEventKey()!==eventTop)$('event-new').hidden=false;
  }
  function animate(t) {
    const dt=lastFrame===null?0:Math.min(.20,Math.max(0,(t-lastFrame)/1000));
    lastFrame=t;
    try{
      if(!document.hidden&&dt>0)sim.tick(dt);
      s=sim.snapshot();advanceLoop();
      if(forceUpdate||s.state!==lastState||t>=uiTimer){draw();uiTimer=t+80;}
    }catch(e){startFailure('模擬運行中止',e);return;}
    if(scene&&!drawFailure&&(!currentMax||currentMax==='scene')){
      try {scene.update(s);}catch(e){failScene(e);}
    }
    requestAnimationFrame(animate);
  }
  onPage('auto');onPane('ladder');
  initScene();draw();
  if(new URLSearchParams(location.search).get('panel')==='1')expand('hmi',true);
  requestAnimationFrame(animate);
})();

