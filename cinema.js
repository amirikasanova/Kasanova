// Scroll controls the video playhead. Videos remain paused and silent.
(() => {
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const desktop=matchMedia('(min-width: 761px)');
 const items=[...document.querySelectorAll('[data-scrub]')].map(el=>({
   el, video:el.querySelector('video'), runway:el.closest('.cinema-runway'), target:0
 }));
 let pending=false;
 function seek(item) {
   const v=item.video;
   if(reduced.matches || !Number.isFinite(v.duration) || v.readyState<1 || v.seeking) return;
   const time=Math.max(0,Math.min(v.duration-.04,item.target*(v.duration-.04)));
   if(Math.abs(v.currentTime-time)>.025) {try {v.currentTime=time} catch {}}
 }
 function update() {
   pending=false;
   items.forEach(item=>{
     const r=item.el.getBoundingClientRect();
     if(desktop.matches && !reduced.matches && item.runway) {
       const w=item.runway.getBoundingClientRect();
       item.target=Math.max(0,Math.min(1,-w.top/Math.max(1,w.height-innerHeight)));
     } else {
       item.target=Math.max(0,Math.min(1,(innerHeight-r.top)/(innerHeight+r.height)));
     }
     seek(item);
   });
 }
 function queue(){if(!pending){pending=true;requestAnimationFrame(update)}}
 items.forEach(item=>{
   const v=item.video;v.pause();v.muted=true;
   v.addEventListener('loadedmetadata',queue);
   v.addEventListener('seeked',()=>seek(item));
   if(reduced.matches) v.preload='none';
 });
 addEventListener('scroll',queue,{passive:true});
 addEventListener('resize',queue);
 reduced.addEventListener('change',queue);
 queue();
})();
