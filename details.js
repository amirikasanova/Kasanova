// Optional, keyboard-accessible image studies. Native dialog restores focus on close.
if ('HTMLDialogElement' in window) {
 const dialog=document.createElement('dialog');
 dialog.className='detail-dialog';
 dialog.setAttribute('aria-label','Image detail');
 dialog.innerHTML='<button class="detail-close" type="button">Close ×</button><img alt=""><p></p>';
 document.body.append(dialog);
 const close=dialog.querySelector('button'), image=dialog.querySelector('img'), caption=dialog.querySelector('p');
 close.addEventListener('click',()=>dialog.close());
 dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
 document.querySelectorAll('.study img').forEach(img=>{
   const figure=img.closest('figure');
   if(!figure)return;
   const button=document.createElement('button');
   button.type='button';button.className='detail-trigger';button.textContent='Examine detail ↗';
   button.addEventListener('click',()=>{
     image.src=img.currentSrc||img.src;image.alt=img.alt;
     caption.textContent=figure.querySelector('figcaption')?.textContent||img.alt;
     dialog.showModal();
   });
   figure.append(button);
 });
}
