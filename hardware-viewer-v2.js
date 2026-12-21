(() => {
  const root = document.querySelector('.orbit');
  const frame = root.querySelector('.orbit-frame');
  const still = root.querySelector('img');
  const canvas = root.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const play = root.querySelector('.orbit-play');
  const reset = root.querySelector('.orbit-rewind');
  const message = root.querySelector('.orbit-message');
  const choices = root.querySelectorAll('[data-view]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fallback = {sat:'ROSISat with the electronics visible through its frame',board:'Two wound rods and a square coil on the magnetorquer board',stack:'Exploded view of the ROSISat frame and electronics stack'};
  const stillViews = {
    stack:['assets/cad-stack.webp','Exploded view'],
    iso:['assets/minerva-shell-v3-assembly.png','Isometric view'],
    exploded:['assets/minerva-shell-v3-exploded.png','Exploded view']
  };
  fallback.shell='Minerva payload shell with internal electronics, batteries and antenna';
  fallback.iso='Isometric view of Minerva’s assembled payload';
  fallback.exploded='Exploded view of the panels, electronics trays, batteries and antenna';
  // Use the page's own poster and controls to identify its hardware.
  const first = choices[0].dataset.view;
  const poster = still.getAttribute('src');
  if (!poster.endsWith('/'+first+'.webp') || !fallback[first]) return;
  const count=72, size=720, path='assets/rotation/';
  const cache=new Map();
  const wrap = n => ((n%count)+count)%count;
  let view=first,angle=0,ready=true,visible=true,auto=!reduced.matches && !navigator.connection?.saveData;
  let pointer=null, timer=0, generation=0, failed=false;
  function update(){
    const fixed=!!stillViews[view];
    play.disabled=reset.disabled=fixed || failed;
    play.classList.toggle('paused',!auto || fixed || failed);
    play.setAttribute('aria-label',auto&&!fixed&&!failed?'Pause rotation':'Play rotation');
    play.title=play.getAttribute('aria-label');
    const hint=failed?'Still image':fixed?stillViews[view][1]:pointer?'Rotating':ready?'Drag to rotate':'Loading view';
    if(message.textContent!==hint)message.textContent=hint;
    clearTimeout(timer);
    if(!fixed && !failed && ready && !pointer && auto && visible && !document.hidden){
      timer=setTimeout(()=>show(angle+1),115);
    }
  }
  // Six frames per transparent image sheet. Retain only nearby sheets in memory.
  function sheet(n){
    const key=view+'-'+n;
    if(cache.has(key)){
      const entry=cache.get(key);
      cache.delete(key);cache.set(key,entry);
      return entry;
    }
    const img=new Image();
    const entry=new Promise(resolve=>{
      img.onload=()=>resolve(img);
      img.onerror=()=>resolve(null);
      img.src=path+key+'.webp';
    });
    cache.set(key,entry);
    if(cache.size>5)cache.delete(cache.keys().next().value);
    return entry;
  }
  async function show(step){
    if(!!stillViews[view]||failed)return;
    const n=wrap(step),id=++generation;
    angle=n;
    ready=false;
    clearTimeout(timer);
    const index=Math.floor(n/6);
    const img=await sheet(index);
    if(id!==generation)return;
    if(!img){
      failed=true;
      frame.removeAttribute('role');
      frame.removeAttribute('tabindex');
      update();return;
    }
    ctx.clearRect(0,0,size,size);
    ctx.drawImage(img,(n%3)*size,Math.floor(n%6/3)*size,size,size,0,0,size,size);
    still.hidden=true;
    canvas.hidden=false;
    frame.setAttribute('aria-valuenow',String(n*5));
    frame.setAttribute('aria-valuetext',n*5+' degrees');
    ready=true;
    if(auto && !pointer && visible && !document.hidden)sheet((index+1)%12);
    update();
  }
  function choose(next){
    if(!Object.hasOwnProperty.call(fallback,next))return;
    generation++;
    pointer=null;angle=0;view=next;failed=false;ready=true;
    cache.clear();
    canvas.hidden=true;
    still.src=view===first ? poster : (stillViews[view]?.[0] || path+view+'.webp');
    still.alt=fallback[view];
    still.classList.toggle('is-stack',!!stillViews[view]);
    still.hidden=false;
    choices.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));
    if(!!stillViews[view]){
      ['tabindex','role','aria-label','aria-valuemin','aria-valuemax','aria-valuenow','aria-valuetext'].forEach(k=>frame.removeAttribute(k));
    }else{
      frame.tabIndex=0;
      frame.setAttribute('role','slider');
      frame.setAttribute('aria-label',(view==='shell'?'Minerva payload':view==='board'?'Magnetorquer board':'ROSISat')+' rotation. Use left or right arrow keys.');
      frame.setAttribute('aria-valuemin','0');
      frame.setAttribute('aria-valuemax','355');
      frame.setAttribute('aria-valuenow','0');
      frame.setAttribute('aria-valuetext','0 degrees');
      if(auto && visible && !document.hidden)show(0);
    }
    update();
  }
  frame.addEventListener('pointerdown',e=>{
    if(!!stillViews[view]||failed||!e.isPrimary||e.button!==0)return;
    pointer={id:e.pointerId,start:e.clientX,initial:angle};
    frame.setPointerCapture(e.pointerId);
    update();
  });
  frame.addEventListener('pointermove',e=>{
    if(pointer?.id!==e.pointerId)return;
    const movement=Math.round((pointer.start-e.clientX)*count/Math.max(340,frame.clientWidth*1.25));
    const n=wrap(pointer.initial+movement);
    if(n!==angle){auto=false;show(n)}
  });
  function release(e){
    if(pointer?.id!==e.pointerId)return;
    pointer=null;update();
  }
  ['pointerup','pointercancel','lostpointercapture'].forEach(k=>frame.addEventListener(k,release));
  frame.addEventListener('keydown',e=>{
    if(!!stillViews[view]||failed)return;
    const next={ArrowRight:angle+1,ArrowLeft:angle-1,ArrowDown:angle-1,ArrowUp:angle+1,Home:0,End:71,PageUp:angle+9,PageDown:angle-9};
    if(!Object.hasOwnProperty.call(next,e.key))return;
    e.preventDefault();auto=false;show(next[e.key]);update();
  });
  play.addEventListener('click',()=>{
    auto=!auto;
    if(auto)show(angle);
    update();
  });
  reset.addEventListener('click',()=>{auto=false;show(0);update()});
  choices.forEach(b=>b.addEventListener('click',()=>choose(b.dataset.view)));
  if('IntersectionObserver' in window){
    new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update()}).observe(root);
  }
  document.addEventListener('visibilitychange',update);
  reduced.addEventListener?.('change',()=>{if(reduced.matches){auto=false;update()}});
  root.querySelector('.orbit-tools').hidden=false;
  choose(first);
})();
