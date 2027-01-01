/* The LD view consumes the same ordered, identified instructions as the GX export.
   No ST expressions are parsed here. Only the raw samples from each individual
   rung are used to color its paths. Other values are explicit I/O references. */
(function(root,make){
  if(typeof module==='object'&&module.exports)module.exports=make;
  else root.CabinetLadder=make;
})(typeof window==='undefined'?globalThis:window,function(api){
  'use strict';
  const gx=api.gx;
  if(!gx?.rows?.length)return null;
  const groups={Bridge:'本地 / 遠端輸入',Interlocks:'共用互鎖',Sequence:'自動順序',Manual:'手動動作',Thermal:'溫控試驗',Outputs:'輸出請求',Rack:'格位試驗',Finalize:'掃描收尾'};
  const pad=(n,l=3)=>String(n).padStart(l,'0');
  const slotName=n=>'C'+pad(Math.ceil(n/8),2)+'L'+pad((n-1)%8+1,2);
  const sectionName=x=>groups[x]||x;
  const names=gx.labels||{},legend=api.legend||{};
  const title=tag=>legend[tag]?.[0]||names[tag]||tag||'';
  const last=r=>r.ops.at(-1)||[];
  const uppercase=x=>String(x??'').normalize('NFKC').toUpperCase();
  const canonical=x=>uppercase(x).replace(/^(SM|[XYMD])0+(\d+)$/,'$1$2');
  const reference=tag=>{
    const explicit=String(tag||'').match(/^(?:b?Y|x|peer)(\d{1,3})$/i);
    if(explicit)return (/^b?Y/i.test(tag)?'Y':'X')+pad(explicit[1]);
    return legend[tag]?.[1]||'';
  };
  const owner=(s,tag)=>{
    if(/^peer\d+$/i.test(tag))return s.zone==='A'?'B':'A';
    if(/^x\d+$/i.test(tag))return s.zone;
    return s.owners?.[tag]||s.zone;
  };
  const refText=(s,tag)=>reference(tag)?owner(s,tag)+'·'+reference(tag):'';
  const relations={
    '=':(a,b)=>a===b,'<>':(a,b)=>a!==b,'<':(a,b)=>a<b,'>':(a,b)=>a>b,
    '<=':(a,b)=>a<=b,'>=':(a,b)=>a>=b
  };
  // A missing trace is unknown, including the unselected expanded rack cells.
  // Never substitute an end-of-scan bit for the value at the contact.
  function evaluate(row,trace) {
    let index=0;
    const valid=x=>x!==null&&x!==undefined&&(typeof x==='boolean'||Number.isFinite(x));
    function walk(t){
      if(t.legs){
        const legs=t.legs.map(walk);
        const missing=legs.some(l=>l.missing);
        const ok=!missing&&(t.parallel?legs.some(l=>l.ok):legs.every(l=>l.ok));
        return {...t,legs,ok,missing};
      }
      const raw=trace?.[index++];
      const measured=t.cmp?Array.isArray(raw)&&valid(raw[0])&&valid(raw[1])&&!!relations[t.cmp]:valid(raw);
      const pass=measured&&(t.cmp?relations[t.cmp](Number(raw[0]),Number(raw[1])):!!raw);
      return {...t,raw,missing:!measured,ok:!!measured&&(pass!==!!t.n)};
    }
    if(!row.tree)return {missing:true,ok:false};
    const t=walk(row.tree);
    if(!Array.isArray(trace)||trace.length!==index){t.missing=true;t.ok=false;}
    return t;
  }
  const byId=new Map(),byOut=new Map(),bySection=new Map(),byStep=new Map(),byManual=new Map(),bySlot=new Map(),bySource=new Map();
  function push(m,k,r){if(!m.has(k))m.set(k,[]);m.get(k).push(r);}
  for(const row of gx.rows){
    if(byId.has(row.id))throw Error('Duplicate GX rung '+row.id);
    byId.set(row.id,row);push(bySection,row.section,row);
    if(row.out)push(byOut,row.out,row);
    if(row.step)push(byStep,row.step,row);
    if(row.manual)push(byManual,row.manual,row);
    if(row.slot)push(bySlot,row.slot,row);
    if(row.file&&row.line)push(bySource,row.file+':'+row.line,row);
  }
  const catalog=[['follow','跟隨目前工步'],['all','完整順序 · '+gx.rows.length+' 梯'],['selected','目前格位 · Rack']];
  for(const [k,items] of bySection)catalog.push(['group:'+k,sectionName(k)+' · '+k+' ('+items.length+')']);
  const ioTerms=new Map();
  for(const bank of Object.values(api.io||{}))for(const p of bank){
    const key=canonical(p.address);
    if(!ioTerms.has(key))ioTerms.set(key,new Set());
    for(const term of [p.address,p.tag,p.terminal,p.label])if(term)ioTerms.get(key).add(term);
  }
  const lookup=new WeakMap();
  function indexRow(r) {
    if(lookup.has(r))return lookup.get(r);
    const terms=new Set([r.id,r.section,sectionName(r.section),r.title,r.kind,r.file,r.file+':'+r.line]);
    const devices=new Set(),refs=[];
    if(r.step){
      terms.add('S'+pad(r.step));terms.add('工步'+r.step);
      terms.add(api.plan?.find(x=>x.step===r.step)?.title);
    }
    if(r.manual){terms.add('手動'+r.manual);terms.add(api.manual?.find(x=>x.code===r.manual)?.label);}
    if(r.slot){terms.add(slotName(r.slot));terms.add('格位'+r.slot);}
    function device(d){
      if(!d)return;
      const key=canonical(d);
      devices.add(key);terms.add(d);
      for(const name of ioTerms.get(key)||[])terms.add(name);
    }
    function add(tag) {
      if(!tag)return;
      terms.add(tag);terms.add(title(tag));
      const addr=reference(tag);
      if(addr){device(addr);refs.push(tag);}
    }
    function inspect(n) {
      if(!n)return;
      if(n.legs){n.legs.forEach(inspect);return;}
      if(n.cmp){inspect(n.a);inspect(n.b);return;}
      add(n.tag);device(n.dev);
    }
    inspect(r.tree);add(r.out);
    for(const op of r.ops){
      terms.add(op.join(' '));
      op.slice(1).forEach(device);
    }
    const entry={devices,refs,text:uppercase(Array.from(terms).filter(Boolean).join(' '))};
    lookup.set(r,entry);return entry;
  }
  function find(text,rows=gx.rows,s={}) {
    const query=uppercase(text).trim();
    if(!query)return rows;
    const exact=byId.get(query);
    if(exact)return rows===gx.rows||rows.includes(exact)?[exact]:[];
    const predicates=query.split(/\s+/).map(token=>{
      const pin=token.match(/^([AB])[·.:/-]([XY]\d+)$/);
      if(pin)return p=>p.refs.some(t=>owner(s,t)===pin[1]&&canonical(reference(t))===canonical(pin[2]));
      if(/^(SM|[MDXY])\d+$/.test(token))return p=>p.devices.has(canonical(token));
      return p=>p.text.includes(token);
    });
    return rows.filter(row=>{const p=indexRow(row);return predicates.every(test=>test(p));});
  }
  function follow(s,page,expanded=false) {
    const manual=s.manualCode,step=s.step;
    const mine=manual?byManual.get(manual)||[]:step?byStep.get(step)||[]:[];
    const thermal=page==='climate'||s.slots?.[s.zone]?.[s.slot-1]==='testing';
    const selected=[],seen=new Set();
    const add=r=>{if(r&&!seen.has(r.id)){seen.add(r.id);selected.push(r);}};
    function show(...tags){
      for(const tag of tags.flat())for(const r of byOut.get(tag)||[]){
        if(!r.step&&!r.manual&&r.section!=='Finalize'&&(!r.slot||r.slot===s.slot))add(r);
      }
    }
    let label='待命與運轉許可',ms=0;
    if(step||manual){
      const meta=manual?api.manual?.find(v=>v.code===manual):api.plan?.find(v=>v.step===step);
      label=manual?'手動 '+pad(manual,2)+' '+(meta?.label||s.title):'S'+pad(step)+' '+(meta?.title||s.title);
      ms=meta?.ms||0;
      // These tags only determine display priority. Graphs, coils, operands and
      // instructions are the actual row objects, never reconstructed examples.
      mine.filter(r=>r.kind==='proof'||r.out==='bProof').forEach(add);
      if(!selected.length)add(mine[0]);
      if(!manual&&(step===25||step===30))show('bY040','bOnStation','bBottomReady');
      show('bCanRun','bMoveEnable');
      const door=s.port===1?['bY020','bY021']:['bY026','bY027'];
      const dock=s.zone==='A'?['bY022','bY023','bY024','bY025']:['bY030','bY031','bY032','bY033'];
      const related={Line:['bLineRun','bPassReady'],Lift:['bY040','bY041','bOnStation','bOffStation'],Stop:['bY037'],
        Pin:['bY044','bY045','bY046','bY047'],Turn:['bY042','bY043','bPermitTurn'],Belt:['bBeltRun','bY035','bY036',...dock.slice(2)],
        Dock:[...dock.slice(0,2),'bUpDock','bDnDock'],Door:[...door,'bUpGate','bDnGate'],X:['bGoX'],Z:['bGoZ','bY006','bY007'],
        Y:['bGoY'],Mag:['bY004','bY005'],Mute:['bY003'],Return:['bReturnRun'],fanOn:['bY010','bFanOn'],fanOff:['bY010','bFanOn'],
        heatOn:['bY011','bHeatOn'],heatOff:['bY011','bHeatOn'],testStart:['bY013'],testStop:['bY014'],testReset:['bY015']};
      for(const k of Object.keys(meta?.acts||meta?.goal||{}))show(related[k]||[]);
      if(!manual&&[160,230,335,405].includes(step))show(related.Mag);
      if(!manual&&step===250)show('bY013','bTestPermit');
      if(!manual&&step===10)show('bAtHome','bEmptyStart','bReceiverClear');
      if(!manual&&step===590)show('bY016');
      mine.filter(r=>r.kind==='guard'||r.out==='iFault').forEach(add);
    }else if(thermal&&!s.alarm){
      label='溫控 · '+slotName(s.slot);
      show('bHeatOn','bFanOn','bTestPermit','bY010','bY011','bY012','bY013','bCellActive','bCellFinished','bCanRun');
    }else{
      show('bCanRun','bBusy','bAtHome','bEmptyStart','bReceiverClear','bMoveEnable','bY001','bY002');
    }
    const rest=mine.filter(r=>!seen.has(r.id));
    if(!selected.length)gx.rows.slice(0,6).forEach(add);
    return {rows:expanded&&mine.length?mine:selected,label,other:rest.length?mine.length:0,ms};
  }
  return {gx,groups,catalog,sectionName,slotName,title,reference,owner,refText,last,evaluate,find,follow,
    byId,bySection,byStep,byManual,bySlot,bySource};
});


if(typeof window!=='undefined')window.mountLadder=function(api,jump){
  'use strict';
  const LD=window.CabinetLadder(api),$=id=>document.getElementById(id);
  const list=$('ld-list'),selector=$('ld-select'),search=$('ld-search');
  const set=(n,v)=>{if(n.textContent!==String(v))n.textContent=v;};
  const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  if(!LD){
    set($('ld-title'),'本版未載入階梯指令');
    set(list,'請重新載入完整同版的控制檔與操作頁。仍可使用 ST 對照與 I/O 頁。');
    selector.disabled=search.disabled=$('ld-follow').disabled=true;
    return {draw(){},reset(){},go(){},source(){return false;}};
  }
  const {gx}=LD;
  const onOff=x=>x==null?'—':x?'ON':'OFF';
  const opName=r=>LD.last(r)[0]||'';
  const dest=r=>LD.last(r).at(-1)||'';
  const isCoil=r=>opName(r)==='OUT';
  const stLink=r=>r.line>0&&!!r.file&&r.line<=api.programs?.[r.file]?.length;
  const cmpName=op=>op==='<>'?'≠':op;
  const compact=(s,n=10)=>String(s).length<=n?s:String(s).slice(0,n-1)+'…';
  const glyphWidth=x=>[...String(x)].reduce((v,c)=>v+(c.charCodeAt(0)>255?12:7),0);
  const sample=t=>t.missing?'未取樣':t.ok?'成立':'未成立';
  const literal=x=>x?.dev??x?.tag??x?.val??'';
  const traceInfo=(s,tag)=>{
    const ref=LD.refText(s,tag);
    return ref?'對照 '+ref+(s.inverted?.[tag]?'（反相來源）':''):'';
  };
  function contact(s,t){
    if(t.cmp){
      const name=literal(t.a)+' '+literal(t.b);
      const expr=literal(t.a)+' '+cmpName(t.cmp)+' '+literal(t.b);
      const reading=t.missing?'未取樣':t.raw[0]+' '+cmpName(t.cmp)+' '+t.raw[1];
      const tag=t.a.tag||t.b.tag||'';
      const operands=[t.a,t.b].filter(a=>a.tag).map(a=>[literal(a),a.tag,LD.title(a.tag),traceInfo(s,a.tag)].filter(Boolean).join(' '));
      return {name,tag,dev:literal(t.a.tag?t.a:t.b),label:reading,
        tip:[expr,...operands,t.n?'反相判斷':'比較',...(t.missing?[]:[reading]),sample(t)].join(' · ')};
    }
    const tag=t.tag||'',name=literal(t),label=LD.title(tag)||name;
    const reading=t.missing?'未取樣':onOff(t.raw);
    return {name,tag,dev:name,label,
      tip:[name,label!==name?label:'',traceInfo(s,tag),tag+' '+reading,t.n?'常閉':'常開',sample(t)].filter(Boolean).join(' · ')};
  }
  function command(s,r,t){
    const op=LD.last(r);
    const label=LD.title(r.out)||r.title;
    const result=t.missing?'未取樣':isCoil(r)?onOff(t.ok):t.ok?'執行':'略過';
    const tip=[op.join(' '),label,r.out,traceInfo(s,r.out),result];
    if(LD.reference(r.out).startsWith('Y'))tip.push('輸出請求映像');
    if(r.slot)tip.push(LD.slotName(r.slot));
    return {name:dest(r),label,dev:dest(r),tag:r.out||'',result,tip:tip.filter(Boolean).join(' · ')};
  }
  function drawGraph(s,r,tree,width){
    if(!r.tree)return '<div class="ld-end">'+esc(LD.last(r).join(' '))+'</div>';
    const gap=72,coil=isCoil(r),out=command(s,r,tree);
    const minWidth=t=>{
      if(t.end)return coil?80:Math.min(232,Math.max(95,glyphWidth(LD.last(r).slice(1).join(' '))+27));
      if(t.legs){
        const lengths=t.legs.map(minWidth);
        return t.parallel?Math.max(...lengths)+10:lengths.reduce((a,b)=>a+b,0);
      }
      return t.cmp?Math.max(108,glyphWidth(literal(t.a)+' '+literal(t.b))+11):75;
    };
    // Preserve genuine parallel groups. Wrap only between series elements.
    // If a branch cannot fit, give the drawing its own horizontal scrollbar.
    const parts=tree.legs&&!tree.parallel?[...tree.legs]:[tree];
    parts.push({end:true,rows:1});
    const W=Math.max(256,Math.min(1260,width),...parts.map(t=>minWidth(t)+36));
    const a=9,b=W-9,span=W-36;
    const bands=[];
    let band=[],cost=0;
    for(let i=0;i<parts.length;i++){
      const item=parts[i],need=minWidth(item);
      const pairWithNext=parts[i+1]?.end&&need+minWidth(parts[i+1])<=span;
      if(band.length&&cost+need+(pairWithNext?minWidth(parts[i+1]):0)>span){
        bands.push(band);band=[];cost=0;
      }
      band.push(item);cost+=need;
    }
    if(band.length)bands.push(band);
    let wires='',icons='',top=3;
    const path=(d,cls)=>'<path class="'+cls+'" d="'+d+'"/>';
    const flag=on=>tree.missing?'unknown':on?'live':'dark';
    const wire=(x,y,X,Y,on,extra='')=>{wires+=path('M'+x+' '+y+' L'+X+' '+Y,flag(on)+' '+extra);};
    const dot=(x,y,on)=>{wires+='<circle class="'+flag(on)+'" cx="'+x+'" cy="'+y+'" r="2.45"/>';};
    const text=(x,y,value,cls,max)=>{
      const size=glyphWidth(value);
      const fit=size>max?' textLength="'+max+'" lengthAdjust="spacingAndGlyphs"':'';
      return '<text x="'+x+'" y="'+y+'" class="'+cls+'"'+fit+'>'+esc(value)+'</text>';
    };
    function interaction(cls,x,y,w,info,body,pass,raw){
      const {tip,tag,dev}=info;
      icons+='<g class="ld-symbol '+cls+'" transform="translate('+x+' '+y+')" data-tag="'+esc(tag)+'" data-device="'+esc(dev)+'" data-value="'+esc(raw)+'" data-pass="'+(tree.missing?'':Number(pass))+'" data-tip="'+esc(tip)+'" aria-label="'+esc(tip)+'" role="button" tabindex="0"><title>'+esc(tip)+'</title>'+
        '<rect class="hit" x="'+(-w/2+2)+'" y="-33" width="'+(w-4)+'" height="65" rx="5"/>'+body+'</g>';
    }
    function graph(t,x,y,w,power){
      if(t.end){
        const info=out,mid=x+w/2;
        const args=LD.last(r).slice(1).join(' ');
        const half=coil?10:Math.min(w/2-7,Math.max(26,glyphWidth(args)/2+6));
        wire(x,y,mid-half,y,power);
        wire(mid+half,y,b,y,power);
        wire(b,y-28,b,y+28,power,'rail');
        const shape=coil?path('M-6 -10 Q-15 0 -6 10 M6 -10 Q15 0 6 10','mark')+(power&&!tree.missing?'<circle r="3.1"/>':''):
          '<rect class="ld-fb" x="'+(-half)+'" y="-12" width="'+(2*half)+'" height="24" rx="2"/>'+text(0,4,opName(r),'compare',2*half-7);
        const lower=compact(info.label,Math.max(6,Math.floor((w-5)/11)));
        interaction((coil?'ld-coil ':'ld-operation ')+flag(power),mid,y,w,info,
          shape+text(0,-18,coil?info.name:args,'device',w-5)+text(0,26,lower,'tag',w-6),tree.ok,info.result);
        return;
      }
      if(t.legs){
        if(t.parallel){
          const X=x+4,Y=x+w-4,live=power&&t.ok;
          const end=y+(t.rows-t.legs.at(-1).rows)*gap;
          wire(x,y,X,y,power);wire(X,y,X,end,power);wire(Y,y,Y,end,live);wire(Y,y,x+w,y,live);
          let yy=y;
          for(const leg of t.legs){
            graph(leg,X,yy,Y-X,power);dot(X,yy,power);dot(Y,yy,live);yy+=leg.rows*gap;
          }
        }else{
          const weight=minWidth(t);
          for(const leg of t.legs){
            const ww=w*minWidth(leg)/weight;
            graph(leg,x,y,ww,power);x+=ww;power=power&&leg.ok;
          }
        }
        return;
      }
      const mid=x+w/2,info=contact(s,t);
      const live=power&&t.ok;
      const cls=tree.missing?'unknown':live?'live':t.ok?'dark':'gap';
      const mark=t.cmp?17:6;
      wire(x,y,mid-mark,y,power);wire(mid+mark,y,x+w,y,live);
      const glyph=t.cmp?path('M-11 -9H-17V9H-11 M11 -9H17V9H11'+(t.n?' M-12 11L12 -11':''),'mark')+
        text(0,4,cmpName(t.cmp),'compare',22):path('M-6 -9V9 M6 -9V9'+(t.n?' M-10 11L10 -11':''),'mark');
      const below=t.cmp?info.label:compact(info.label,Math.max(6,Math.floor((w-5)/11)));
      interaction('ld-contact '+cls,mid,y,w,info,glyph+text(0,-17,info.name,'device',w-5)+text(0,26,below,t.cmp?'reading':'tag',w-6),
        t.ok,t.missing?'—':t.cmp?t.raw.join(','):onOff(t.raw));
    }
    let power=true;
    bands.forEach((items,index)=>{
      const end=index===bands.length-1,y=top+34;
      const scale=span/items.reduce((v,t)=>v+minWidth(t),0);
      let x=a+9;
      if(index===0)wire(a,y-27,a,y+27,true,'rail');
      wire(a,y,x,y,power);
      for(const part of items){
        const w=scale*minWidth(part);graph(part,x,y,w,power);x+=w;
        if(!part.end)power=power&&part.ok;
      }
      top+=gap*Math.max(...items.map(t=>t.rows));
      if(!end){
        const ret=top+1;
        wires+=path('M'+x+' '+y+' H'+b+' V'+ret+' H'+a+' V'+(top+42),flag(power)+' tail')+
          path('M'+(W/2+3)+' '+(ret-3)+' l-5 3 5 3',flag(power));
        top+=8;
      }
    });
    return '<svg class="ld-graph" width="'+W+'" height="'+(top+2)+'" viewBox="0 0 '+W+' '+(top+2)+'" role="group" aria-label="'+esc(r.id+' '+r.title)+'">'+wires+icons+'</svg>';
  }


  const size=12;
  let frame,screen,screenKey='',pageNo=1,pages=1,shown=[],cache=[],expanded=false,preview=null,selectionKey='';
  function install(){
    for(const [id,label] of LD.catalog)selector.append(new Option(label,id));
    set($('ld-program'),gx.program);set($('ld-version'),gx.version);
    $('ld-version').title=gx.program+' · '+gx.version+' · '+gx.rows.length+' 梯，按此查看操作說明';
    $('ld-version').dataset.version=gx.version;
    selector.onchange=()=>{search.value='';resetScreen();};
    search.oninput=()=>{if(search.value.trim()&&selector.value==='follow')selector.value='all';resetScreen();};
    search.onkeydown=e=>{
      if(e.key==='Escape'&&search.value){e.stopPropagation();search.value='';resetScreen();}
    };
    $('ld-follow').onclick=reset;
    $('ld-dismiss').onclick=closeDetail;
    $('ld-relate').onclick=()=>{if(preview?.dev)go(preview.dev);};
    $('ld-more').onclick=()=>{expanded=!expanded;resetScreen(false);};
    $('ld-prev').onclick=()=>turn(pageNo-1);
    $('ld-next').onclick=()=>turn(pageNo+1);
    $('ld-page').onchange=()=>turn($('ld-page').valueAsNumber);
    $('ld-page').onkeydown=e=>{if(e.key==='Enter')turn($('ld-page').valueAsNumber);};
    list.addEventListener('click',e=>{
      const node=e.target.closest('.ld-row');
      if(!node){
        if(e.target.closest('[data-reset-ld]'))reset();
        return;
      }
      const r=shown[Number(node.dataset.i)];
      const symbol=e.target.closest('.ld-symbol');
      if(symbol){
        preview={node,index:Array.from(node.querySelectorAll('.ld-symbol')).indexOf(symbol)};
        drawDetail();
        return;
      }
      if(e.target.closest('[data-source]')&&stLink(r)){jump(r.file,r.line);return;}
      if(e.target.closest('[data-op]')){
        const code=node.querySelector('.ld-ops');
        code.hidden=!code.hidden;
        node.querySelector('[data-op]').setAttribute('aria-expanded',String(!code.hidden));
      }
    });
    list.addEventListener('keydown',e=>{
      if(['Enter',' '].includes(e.key)&&e.target.closest('.ld-symbol')){
        e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));
      }
      if(e.key==='Escape'&&preview){e.stopPropagation();closeDetail();}
    });
  }
  function closeDetail(){preview=null;$('ld-detail').hidden=true;}
  function drawDetail(){
    if(!preview)return;
    const symbol=preview.node.querySelectorAll('.ld-symbol')[preview.index];
    if(!symbol){closeDetail();return;}
    preview.dev=symbol.dataset.device;
    set($('ld-tip'),preview.node.dataset.id+'　'+symbol.dataset.tip);
    $('ld-relate').hidden=!/^(?:SM|[MDXY])\d+$/i.test(preview.dev);
    $('ld-detail').hidden=false;
  }
  function reset(){selector.value='follow';search.value='';resetScreen();}
  function go(query){
    selector.value='all';search.value=query;resetScreen();
  }
  function source(file,line) {
    const matches=LD.bySource.get(file+':'+line);
    if(!matches?.length)return false;
    go(matches.length===1?matches[0].id:file+':'+line);
    return true;
  }
  function resetScreen(collapse=true) {
    if(collapse)expanded=false;
    screenKey=selectionKey='';pageNo=1;
    if(frame)draw(...frame);
  }
  function turn(n) {
    pageNo=Math.max(1,Math.min(Math.floor(n)||pageNo,pages));
    $('ld-page').value=String(pageNo);
    selectionKey='';
    if(frame)draw(...frame);
  }
  function select(s,page) {
    const mode=selector.value,follow=mode==='follow';
    const query=search.value.trim();
    const group=mode.startsWith('group:')?mode.slice(6):'';
    const key=[mode,query,s.zone,s.port,s.slot,follow?[page,s.step,s.manualCode,!!s.alarm,s.slots?.[s.zone]?.[s.slot-1]].join(','):''].join('|');
    if(key!==screenKey) {
      if(screenKey&&follow)expanded=false;
      if(follow)screen=LD.follow(s,page,expanded);
      else{
        const options=group?LD.bySection.get(group)||[]:mode==='selected'?LD.bySlot.get(s.slot)||[]:gx.rows;
        const label=group?LD.sectionName(group):mode==='selected'?LD.slotName(s.slot):'完整順序';
        screen={rows:LD.find(query,options,s),label:query?'搜尋 · '+label:label,other:0,ms:0};
      }
      screenKey=key;selectionKey='';pageNo=1;
      pages=Math.max(1,Math.ceil(screen.rows.length/size));
      $('ld-follow').setAttribute('aria-pressed',String(follow));
      $('ld-more').hidden=!screen.other;
      set($('ld-more'),expanded?'關聯梯級':'本步全部 '+screen.other);
      $('ld-more').setAttribute('aria-expanded',String(expanded));
      set($('ld-title'),screen.label);$('ld-title').title=screen.label;
      $('ld-pages').hidden=pages<=1;
      $('ld-page').max=pages;
      set($('ld-total'),pages);
    }
    const current=screenKey+'|'+pageNo;
    if(selectionKey===current)return;
    selectionKey=current;
    $('ld-page').value=String(pageNo);
    $('ld-prev').disabled=pageNo===1;
    $('ld-next').disabled=pageNo===pages;
    closeDetail();cache=[];
    shown=screen.rows.slice((pageNo-1)*size,pageNo*size);
    list.replaceChildren(...shown.map((r,i)=>{
      const unit=document.createElement('section');
      unit.className='ld-row';
      unit.dataset.i=i;unit.dataset.id=r.id;unit.dataset.out=r.out||'';
      unit.dataset.group=r.section;unit.dataset.kind=r.kind;unit.dataset.device=dest(r);
      const name=(r.title!==r.out?r.title:'')||LD.title(r.out)||r.id;
      const target=(r.slot?' · '+LD.slotName(r.slot):'');
      const area=r.section+target;
      const label=LD.last(r).join(' ');
      const link=stLink(r)?'<button class="link" data-source="'+i+'" title="'+esc(r.file)+' · L'+r.line+'">ST · L'+r.line+' ↗</button>':'';
      const lines=r.ops.map((op,index)=>'<li><span>'+String(index+1).padStart(2,'0')+'</span><code>'+esc(op.join(' '))+'</code></li>').join('');
      unit.innerHTML='<div class="ld-head"><span class="ld-no">'+esc(r.id)+'</span><strong title="'+esc(name)+'">'+esc(name)+'</strong>'+
        '<span class="spacer"></span><b></b></div>'+
        '<div class="ld-sub"><span class="ld-area" title="'+esc(LD.sectionName(r.section)+' · '+area)+'">'+esc(area)+'</span>'+
        '<span class="spacer"></span>'+link+'<button data-op="'+i+'" class="link" aria-expanded="false" title="檢視本梯全部指令">指令 '+r.ops.length+' <i></i></button></div>'+
        '<div class="ld-ops" hidden><div>'+esc(gx.program+' / '+r.section+' / '+r.id)+'</div><ol>'+lines+'</ol></div><div class="ld-diagram"></div>';
      unit.querySelector('b').title=label;
      return unit;
    }));
    if(!shown.length)list.innerHTML='<div class="ld-empty"><strong>找不到符合條件的梯級</strong><p>可改用完整梯號、裝置、點號或中文用途。搜尋會套用至上方所選範圍。</p><button data-reset-ld class="link">回到目前工步</button></div>';
    list.scrollTop=0;
  }
  function draw(s,page) {
    frame=[s,page];select(s,page);
    const following=selector.value==='follow';
    const info=s.alarm&&following?'AL'+String(s.alarm.code).padStart(2,'0'):
      following&&screen.ms>0&&s.tags?.iStable!=null?Math.min(screen.ms,s.tags.iStable*5)+' / '+screen.ms+' ms':
      screen.rows.length+' 梯';
    set($('ld-count'),info);
    $('ld-count').classList.toggle('ld-alarm',!!s.alarm&&following);
    const stopping=following&&(s.step===25||s.step===30);
    $('ld-stop').hidden=!stopping;
    if(stopping){
      const z=LD.owner(s,'bPress');
      set($('ld-stop'),z+'·X043 '+onOff(s.io?.[z]?.X043)+'　頂升許可 '+onOff(s.tags?.bLiftPermit)+'　Y040 '+onOff(s.tags?.bY040)+'（請求）');
      $('ld-stop').classList.toggle('ld-alarm',s.step===30?!s.tags?.bLiftPermit:!s.tags?.bPress);
    }
    const width=Math.max(256,list.clientWidth-12);
    for(const [i,r] of shown.entries()) {
      const unit=list.children[i],trace=s.gxTrace?.[r.id];
      const key=width+'|'+JSON.stringify(trace);
      if(cache[i]===key)continue;
      cache[i]=key;
      const t=LD.evaluate(r,trace);
      const result=command(s,r,t);
      set(unit.querySelector('b'),result.result);
      unit.dataset.pass=t.missing?'':String(Number(t.ok));
      unit.dataset.sampled=String(!t.missing);
      const graph=unit.querySelector('.ld-diagram');
      const prev=graph.contains(document.activeElement)?Array.from(graph.querySelectorAll('.ld-symbol')).indexOf(document.activeElement):-1;
      graph.innerHTML=drawGraph(s,r,t,width);
      if(prev>=0)graph.querySelectorAll('.ld-symbol')[prev]?.focus({preventScroll:true});
    }
    drawDetail();
  }
  install();
  return {draw,reset,go,source,hasSource:(file,line)=>LD.bySource.has(file+':'+line)};
};

