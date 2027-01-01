/* Live logic monitor for this simulator. Reads the same ST expressions as the
   controller. It never controls the plant or evaluates arbitrary script. */
(function(root, make){
  if (typeof module==='object' && module.exports) module.exports=make;
  else root.CabinetLadder=make;
})(typeof window==='undefined'?globalThis:window, function(api){
  'use strict';
  const source=api.programs, seq='Sequence.st', man='Manual.st';
  const memo=new Map(), op={'=':(a,b)=>a===b,'<>':(a,b)=>a!==b,'>':(a,b)=>a>b,'<':(a,b)=>a<b,'>=':(a,b)=>a>=b,'<=':(a,b)=>a<=b};
  // The displayed ST subset uses BOOLs, signed integers, comparisons and +/-.
  // NOT applied to a group becomes the equivalent negated series/parallel group.
  function parse(expr){
    if(memo.has(expr))return memo.get(expr);
    const tokens=expr.match(/[A-Za-z_][A-Za-z_0-9]*|\d+|<>|<=|>=|[()<>+=-]/g)||[];
    if(!tokens.length||tokens.join('')!==expr.replace(/\s/g,''))throw Error('Invalid monitor expression '+expr);
    let i=0;
    const matches=c=>tokens[i]===c&&++i;
    function unit(){
      if(matches('(')){
        const v=either();
        if(!matches(')'))throw Error('Unclosed group '+expr);
        return v;
      }
      if(matches('NOT'))return {not:unit()};
      const sign=matches('-')?-1:1,word=tokens[i++];
      if(/^\d+$/.test(word))return {val:sign*Number(word)};
      if(word==='TRUE'||word==='FALSE')return {val:word==='TRUE'};
      if(!/^[ib][A-Z]\w*$/.test(word)||sign<0)throw Error('Unknown monitor operand '+word);
      return {tag:word};
    }
    function compare(){
      let a=unit();
      while(['+','-'].includes(tokens[i]))a={math:tokens[i++],a,b:unit()};
      return Object.hasOwn(op,tokens[i])?{cmp:tokens[i++],a,b:unit()}:a;
    }
    function group(kind,next){
      const legs=[next()];
      while(matches(kind))legs.push(next());
      return legs.length>1?{kind,legs}:legs[0];
    }
    function series(){return group('AND',compare)}
    function either(){return group('OR',series)}
    function normalize(t,n=false){
      if(t.not)return normalize(t.not,!n);
      if(!t.legs)return {...t,n,cols:1,rows:1};
      const parallel=(t.kind==='OR')!==n;
      const legs=t.legs.map(k=>normalize(k,n));
      const sum=k=>legs.reduce((a,p)=>a+p[k],0),max=k=>Math.max(...legs.map(p=>p[k]));
      return {legs,parallel,cols:parallel?max('cols'):sum('cols'),rows:parallel?sum('rows'):max('rows')};
    }
    const tree=normalize(either());
    if(i!==tokens.length)throw Error('Trailing monitor expression '+expr);
    memo.set(expr,tree);
    return tree;
  }
  function value(t,v){
    if(t.tag)return v[t.tag];
    if(t.math)return t.math==='+'?value(t.a,v)+value(t.b,v):value(t.a,v)-value(t.b,v);
    if(t.cmp)return op[t.cmp](value(t.a,v),value(t.b,v));
    return t.val;
  }
  function read(t,v){
    if(t.legs){
      const legs=t.legs.map(p=>read(p,v));
      return {...t,legs,ok:t.parallel?legs.some(k=>k.ok):legs.every(k=>k.ok)};
    }
    const raw=value(t,v), missing=raw===undefined||raw===null||(!!t.cmp&&[value(t.a,v),value(t.b,v)].some(k=>k==null||Number.isNaN(k)));
    return {...t,raw,missing,ok:!missing&&(!!raw!==t.n)};
  }
  function desc(t){
    if(t.tag)return t.tag;
    if(t.cmp||t.math)return desc(t.a)+' '+(t.cmp||t.math)+' '+desc(t.b);
    return String(t.val).toUpperCase();
  }
  const rung=(file,line,out,expr,title='',kind='coil')=>({file,line,out,expr,title,kind,tree:parse(expr)});
  const direct={},outputs=[];
  for(const file of ['Interlocks.st','Outputs.st','Thermal.st','Rack.st']){
    const lines=source[file];
    lines.forEach((line,i)=>{
      // Only unconditional BOOL assignments. Combine successive self-gates.
      const m=line.match(/^(b\w+)\s*:=\s*(.+);$/);
      if(!m)return;
      let [,tag,expr]=m;
      if(direct[tag]&&expr.startsWith(tag+' AND '))expr='('+direct[tag].expr+')'+expr.slice(tag.length);
      direct[tag]=rung(file,i+1,tag,expr);
      if(/^bY\d+$/.test(tag))outputs.push(tag);
    });
  }
  const pad=(n,l=3)=>String(n).padStart(l,'0');
  const stepName=n=>'S'+pad(n), manName=n=>'M'+pad(n,2);
  function ifRung(file,idx,label){
    const expr=source[file][idx].trim().match(/^IF (.+) THEN$/)[1];
    return rung(file,idx+1,'',expr,label,'test');
  }
  const launch=ifRung(seq,source[seq].findIndex(x=>x.includes('bInRequest OR bOutRequest')),'自動請求');
  const ready=ifRung(seq,launch.line,'工單檢查');
  const plans=new Map(),motions=new Map();
  for(const p of api.plan){
    const i=source[seq].findIndex(x=>x.trim().startsWith(p.step+': ('));
    const j=source[seq].findIndex((x,k)=>k>i&&x.trim().startsWith('bProof := '));
    if(i<0||source[seq][j].trim()!=='bProof := '+p.condition+';')throw Error('Check ST '+p.step);
    const guards=p.checks.map(([expr,id])=>{
      const idx=source[seq].findIndex((x,k)=>k>i&&k<j&&x.includes('IF ('+expr+') AND (iFault = 0) THEN'));
      return idx>=0?ifRung(seq,idx,'觸發 AL'+pad(id,2)):null;
    }).filter(Boolean);
    plans.set(p.step,{p,proof:rung(seq,j+1,'bProof',p.condition,'到位條件','proof'),guards});
  }
  const execution=source[man].findIndex(x=>x.includes('CASE iManual OF'));
  for(const m of api.manual){
    const i=source[man].findIndex(x=>x.trim().startsWith(m.code+': ('));
    const j=source[man].findIndex((x,k)=>k>execution&&x.trim().startsWith(m.code+': ('));
    const k=source[man].findIndex((x,n)=>n>j&&x.trim().startsWith('bProof := '));
    const condition=source[man][k].trim().match(/^bProof := (.+);$/)[1];
    if(i<0||j<0||execution<0)throw Error('Check Manual.st '+m.id);
    motions.set(m.code,{m,check:ifRung(man,i+1,'啟動條件'),proof:rung(man,k+1,'bProof',condition,'完成條件','proof')});
  }
  const catalog=[
    ['follow','跟隨目前工步'],['idle','運轉與啟動'],['stop','壓停與頂升'],['turn','轉台與定位銷'],['dock','雙帶與托架'],
    ['door','門板與牙叉'],['axis','三軸運動'],['heat','溫控與試驗'],['rack','格位與載具'],['interlocks','共用互鎖'],['output','全部 Y 輸出']
  ];
  function circuits(s,mode='follow',page='auto'){
    const modeAuto=mode==='follow',testing=s.rack[s.zone][s.slot-1].status==='testing';
    const key=modeAuto?(s.manualCode?'m'+s.manualCode:s.step?'s'+s.step:
      s.alarm?'idle':page==='climate'||testing?'heat':'idle'):mode;
    const door=s.port===1?['bY020','bY021']:['bY026','bY027'];
    const dock=s.zone==='A'?['bY022','bY023','bY024','bY025']:['bY030','bY031','bY032','bY033'];
    const rows=[],seen=new Set();
    function add(...items){
      for(const item of items.flat()){
        const row=typeof item==='string'?direct[item]:item;
        if(!row)throw Error('Unknown LD row '+item);
        if(!seen.has(row)){rows.push(row);seen.add(row)}
      }
    }
    function related(target){
      const map={Line:['bLineRun','bPassReady'],Lift:['bY040','bY041','bOnStation','bOffStation'],Stop:['bY037'],Pin:['bY044','bY045','bY046','bY047'],
        Turn:['bY042','bY043','bPermitTurn'],Belt:['bBeltRun','bY035','bY036',...dock.slice(2)],Dock:[...dock.slice(0,2),'bUpDock','bDnDock'],
        Door:[...door,'bUpGate','bDnGate'],X:['bGoX'],Z:['bGoZ','bY006','bY007'],Y:['bGoY'],Mag:['bY004','bY005'],Return:['bReturnRun'],
        Mute:['bY003'],fanOn:['bY010','bFanOn'],fanOff:['bY010','bFanOn'],heatOn:['bY011','bHeatOn'],heatOff:['bY011','bHeatOn'],
        testStart:['bY013'],testStop:['bY014'],testReset:['bY015']};
      for(const k of Object.keys(target))add(map[k]);
    }
    let title=catalog.find(a=>a[0]===key)?.[1],ms=0,focus=false;
    if(/^s\d+$/.test(key)||key==='stop'){
      const {p,proof,guards}=plans.get(key==='stop'?25:Number(key.slice(1)));
      title=stepName(p.step)+' '+p.title;ms=p.ms;focus=s.step===p.step;
      add(proof);
      if(p.step===25)add('bY040','bOnStation','bBottomReady');
      if([160,230,335,405].includes(p.step))related({Mag:1});
      if(p.step===250)add('bY013','bTestPermit');
      if(p.step===10)add('bAtHome','bEmptyStart','bReceiverClear');
      if(p.step===590)add('bY016');
      related(p.goal);
      add('bCanRun','bMoveEnable',guards);
    }else if(/^m\d+$/.test(key)){
      const {m,check,proof}=motions.get(Number(key.slice(1)));
      title=manName(m.code)+' '+m.label;focus=s.manualCode===m.code;
      add(proof,check);related(m.acts);add('bCanRun','bMoveEnable');
    }else switch(key){
      case 'idle':add('bCanRun','bBusy',launch,ready,'bAtHome','bEmptyStart','bReceiverClear','bY001','bY002');break;
      case 'turn':add('bPermitTurn','bY042','bY043','bPinsHome','bPinsFwd','bPinsRev','bY044','bY045','bY046','bY047');break;
      case 'dock':add('bReceiverClear','bBeltRun',dock,'bUpDock','bDnDock','bY035','bY036');break;
      case 'door':add('bUpGate','bDnGate',door,'bGoY','bY004','bY005');break;
      case 'axis':add('bMoveEnable','bGoX','bGoY','bGoZ','bY006','bY007','bAtHome');break;
      case 'heat':add('bTempInBand','bTestPermit','bSsrOn','bY010','bY011','bY012','bFanOn','bHeatOn','bCellLoadEnable');break;
      case 'rack':add('bSlotVacant','bCellLoadEnable','bCellCanRemove','bY013','bY014','bY015');break;
      case 'interlocks':add('bCanRun','bLocalPermit','bPinsHome','bAtHome','bBottomReady','bEmptyStart','bReceiverClear','bPassReady','bParamOk');break;
      case 'output':add(outputs);break;
      default:throw Error('Unknown monitor view '+key);
    }
    return {key,title,ms,focus,rows};
  }
  function evaluate(row,tags){return read(row.tree,tags)}
  return {circuits,evaluate,catalog,stepName,manName,desc,value,outputs,direct};
});

/* Render series and parallel logic with real branch paths. A bent return line
   is continuation of a long series, not a new power rail or a virtual relay. */
if (typeof window!=='undefined') window.mountLadder=function(api,jump){
  'use strict';
  const LD=window.CabinetLadder(api);
  const $=id=>document.getElementById(id),list=$('ld-list'),selector=$('ld-select');
  for(const [val,label] of LD.catalog)selector.add(new Option(label,val));
  function group(label,items,opts){
    const g=document.createElement('optgroup');g.label=label;
    for(const item of items)g.append(new Option(...opts(item)));
    selector.append(g);
  }
  group('自動步序',api.plan,p=>[LD.stepName(p.step)+' '+p.title,'s'+p.step]);
  group('手動命令',api.manual,m=>[LD.manName(m.code)+' '+m.label,'m'+m.code]);
  const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmt=x=>x===true?'ON':x===false?'OFF':x??'—';
  const set=(el,v)=>{if(el.textContent!==v)el.textContent=v};
  const caption=(s,name)=>s.legend[name]?.[0]||name;
  const address=(s,name)=>{
    const a=s.legend[name]?.[1];
    return a&&(!a.startsWith('Y')||name.startsWith('bY')||name.startsWith('bPass'))?s.owners[name]+'·'+a:'';
  };
  function label(s,t){
    if(t.tag)return caption(s,t.tag);
    if(t.cmp)return caption(s,t.a.tag);
    return LD.desc(t);
  }
  function symbol(s,t){
    const k=t.tag,id=address(s,k),inv=!!s.inverted[k],raw=t.missing?null:inv?!t.raw:t.raw;
    const nc=t.n!==inv;
    const top=label(s,t);
    const bottom=t.cmp?fmt(LD.value(t.a,s.tags))+(t.cmp==='<>'?'≠':t.cmp)+fmt(LD.value(t.b,s.tags)):
      id||fmt(raw);
    const tip=t.cmp?LD.desc(t)+'  ·  '+bottom:((id?id+'  ·  ':'')+(k||top)+'  '+fmt(raw)+'  ·  '+(nc?'常閉':'常開')+(inv?'  ·  反相輸入':''));
    return {top,bottom,tip,nc,raw};
  }
  function ladderSVG(s,tree,row,width){
    const W=Math.min(1200,Math.max(268,width)), a=10, b=W-a, lineH=63;
    const cols=Math.max(3,Math.floor((W-24)/64));
    const parts=tree.legs&&!tree.parallel?tree.legs:[tree];
    const cuts=[];
    let band=[],taken=0;
    for(let i=0;i<parts.length;i++){
      const item=parts[i];
      if(taken&&taken+item.cols+(i===parts.length-1?1:0)>cols){
        cuts.push(band);band=[];taken=0;
      }
      band.push(item);taken+=item.cols;
    }
    cuts.push(band);
    let wires='',icons='',top=4;
    const path=(p,cls)=>'<path class="'+cls+'" d="'+p+'"/>';
    const wire=(x,y,X,Y,on,more='')=>{wires+=path('M'+x+' '+y+' L'+X+' '+Y,(on?'live':'dark')+' '+more)};
    const dot=(x,y,on)=>{wires+='<circle class="'+(on?'live':'dark')+'" cx="'+x+'" cy="'+y+'" r="2.65"/>'};
    const tx=(x,y,txt,cls,max)=>{
      const wide=[...String(txt)].reduce((n,c)=>n+(c.charCodeAt(0)>255?12:6.6),0);
      return '<text x="'+x+'" y="'+y+'" class="'+cls+'"'+(wide>max?' textLength="'+max+'" lengthAdjust="spacingAndGlyphs"':'')+'>'+esc(txt)+'</text>';
    };
    function graph(t,x,y,w,power){
      const live=power&&t.ok;
      if(t.legs){
        if(t.parallel){
          let r=y;
          const end=y+(t.rows-t.legs.at(-1).rows)*lineH;
          wire(x,y,x,end,power);wire(x+w,y,x+w,end,live);
          for(const leg of t.legs){
            graph(leg,x,r,w,power);
            dot(x,r,power);dot(x+w,r,live);r+=leg.rows*lineH;
          }
        }else{
          for(const leg of t.legs){
            const ww=w*(leg.cols/t.cols);graph(leg,x,y,ww,power);x+=ww;power=power&&leg.ok;
          }
        }
        return;
      }
      const mid=x+w/2, {top,bottom,tip,nc,raw}=symbol(s,t);
      const state=t.missing?'unknown':live?'live':t.ok?'dark':'gap';
      const tag=t.tag||t.a?.tag||'', mark=t.cmp?14:6;
      wire(x,y,mid-mark,y,power);wire(mid+mark,y,x+w,y,live);
      let contact=t.cmp?path('M-9 -8H-14V8H-9 M9 -8H14V8H9','mark')+tx(0,4,t.cmp==='<>'?'≠':t.cmp,'compare',17)
        :path('M-6 -9V9 M6 -9V9'+(nc?' M-10 11L10 -11':''),'mark');
      icons+='<g class="ld-contact '+state+'" transform="translate('+mid+' '+y+')" data-tag="'+tag+'" data-value="'+fmt(raw)+'" data-pass="'+Number(t.ok)+'" data-tip="'+esc(tip)+'" aria-label="'+esc(top+' '+tip)+'" role="button" tabindex="0"><title>'+esc(top+' · '+tip)+'</title>'+
        '<rect class="hit" x="'+(-w/2+2)+'" y="-30" width="'+(w-4)+'" height="60" rx="5"/>'+contact+
        tx(0,-16,top,'tag',w-5)+tx(0,25,bottom,'device',w-5)+'</g>';
    }
    let power=true;
    cuts.forEach((band,index)=>{
      const end=index===cuts.length-1,yy=top+31,maxrow=Math.max(...band.map(t=>t.rows));
      const slots=band.reduce((v,k)=>v+k.cols,0)+(end?1:0);
      const step=(b-a-18)/slots;
      let x=a+9;
      if(index===0)wire(a,yy-25,a,yy+25,true,'rail');
      wire(a,yy,x,yy,power);
      for(const t of band){const w=t.cols*step;graph(t,x,yy,w,power);power=power&&t.ok;x+=w}
      top+=lineH*maxrow;
      if(end){
        const mid=x+step/2, name=row.out, pass=tree.ok;
        const topLabel=row.kind==='test'?'判斷':row.kind==='proof'?'到位':caption(s,name);
        const output=address(s,name)||fmt(pass);
        wire(x,yy,mid-11,yy,power);wire(mid+11,yy,b,yy,pass);wire(b,yy-25,b,yy+25,pass,'rail');
        icons+='<g transform="translate('+mid+' '+yy+')" class="ld-coil '+(pass?'live':'dark')+'" data-value="'+fmt(pass)+'">'+
          (row.kind==='test'?path('M-11 0L0 -9L11 0L0 9Z','mark'):path('M-6 -10 Q-16 0 -6 10 M6 -10 Q16 0 6 10','mark'))+
          (pass?'<circle r="3.3"/>':'')+tx(0,-16,topLabel,'tag',step-5)+tx(0,25,output,'device',step-5)+'</g>';
      }else{
        const next=top+9,ret=top+4,m=W/2;
        wires+=path('M'+x+' '+yy+' H'+b+' V'+ret+' H'+a+' V'+(next+31),(power?'live':'dark')+' tail')+
          path('M'+(m+4)+' '+(ret-3)+' l-5 3 5 3',power?'live':'dark');
        top=next;
      }
    });
    return '<svg class="ld-graph" viewBox="0 0 '+W+' '+(top+3)+'" role="group" aria-label="'+esc(row.expr)+'">'+wires+icons+'</svg>';
  }
  let current='',cache=[],preview='',rows=[],last=null;
  function clear(){current='';preview='';$('ld-detail').hidden=true}
  function reset(){selector.value='follow';clear()}
  selector.onchange=()=>{clear();if(last)draw(...last)};
  $('ld-follow').onclick=()=>{reset();if(last)draw(...last)};
  $('ld-dismiss').onclick=()=>{preview='';$('ld-detail').hidden=true};
  list.addEventListener('click',e=>{
    const ref=e.target.closest('[data-source]');
    if(ref){const r=rows[+ref.dataset.source];jump(r.file,r.line);return}
    const item=e.target.closest('[data-tip]');
    if(!item)return;
    const block=item.closest('.ld-row');
    preview=[Number(block.dataset.i),Array.from(block.querySelectorAll('.ld-contact')).indexOf(item)];
    detail();
  });
  list.addEventListener('keydown',e=>{
    if((e.key==='Enter'||e.key===' ')&&e.target.closest('.ld-contact')){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}
  });
  function detail(){
    if(!preview)return;
    const hit=list.children[preview[0]]?.querySelectorAll('.ld-contact')[preview[1]];
    if(!hit)return;
    set($('ld-tip'),hit.dataset.tip+' · '+(hit.dataset.pass==='1'?'成立':'未成立'));
    $('ld-detail').hidden=false;
  }
  function draw(s,page){
    last=[s,page];
    const model=LD.circuits(s,selector.value,page);
    const sig=[selector.value,model.key,s.zone,s.port,s.slot].join('/');
    if(sig!==current){
      clear();current=sig;rows=model.rows;cache=[];
      list.replaceChildren(...rows.map((r,i)=>{
        const unit=document.createElement('section');
        unit.className='ld-row';unit.dataset.i=i;unit.dataset.out=r.out;
        unit.innerHTML='<div class="ld-head"><span class="ld-no">'+String(i+1).padStart(2,'0')+'</span><strong></strong><span class="spacer"></span><button class="link" data-source="'+i+'" title="定位到 '+esc(r.file)+' 第 '+r.line+' 行">ST · L'+r.line+' ↗</button><b></b></div><div class="ld-diagram"></div>';
        const short=r.kind==='coil'?caption(s,r.out)+' · '+r.out:r.kind==='proof'?r.title+' · '+r.out:r.title;
        set(unit.querySelector('strong'),short);
        return unit;
      }));
      list.scrollTop=0;
    }
    const width=list.clientWidth-12;
    const follow=selector.value==='follow';
    $('ld-follow').setAttribute('aria-pressed',String(follow));
    set($('ld-title'),model.title);
    const inPosition=model.ms>0&&model.focus;
    const info=s.alarm&&follow?'AL'+String(s.alarm.code).padStart(2,'0'):
      inPosition?Math.min(model.ms,s.tags.iStable*5)+' / '+model.ms+' ms':
      model.ms>0?'穩定 '+model.ms+' ms':s.zone+' 櫃 · '+s.station;
    set($('ld-count'),info);
    $('ld-count').classList.toggle('ld-alarm',!!s.alarm&&follow);
    const stop=model.key==='stop'||model.key==='s25'||model.key==='s30';
    $('ld-stop').hidden=!stop;
    if(stop){
      const signal=s.owners.bPress+'·X043 '+fmt(s.tags.bPress)+'　頂升許可 '+fmt(s.tags.bLiftPermit)+'　Y040 '+fmt(s.tags.bY040);
      set($('ld-stop'),signal);
      $('ld-stop').classList.toggle('ld-alarm',model.key==='s30'?!s.tags.bLiftPermit:!s.tags.bPress);
    }
    rows.forEach((row,i)=>{
      const unit=list.children[i];
      const fingerprint=width+'|'+row.expr.match(/\b[ib][A-Z]\w*/g)?.map(k=>s.tags[k]).join('/');
      if(cache[i]===fingerprint)return;
      cache[i]=fingerprint;
      const t=LD.evaluate(row,s.tags);
      const status=unit.querySelector('b');
      set(status,row.kind==='coil'?fmt(t.ok):t.ok?'成立':'未成立');
      unit.dataset.pass=Number(t.ok);
      unit.lastChild.innerHTML=ladderSVG(s,t,row,width);
    });
    detail();
  }
  return {draw,reset};
};
