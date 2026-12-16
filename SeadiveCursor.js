/* Load once with <script defer src="SeadiveCursor.js"></script>.
   Replaces the site's two Y2K cursor rules and sparkle trail visually.
   Remove the old trail pointermove handler to skip its hidden particles.
   Keep the existing scene.hot hover logic. No dependencies. */
(() => {
  'use strict';
  if (document.getElementById('sd-jewel-style')) return;
  const colors = {
    chrome:['#fff','#a396b2','#fff','#edfcff','#726585','#fff','#b3a0be'],
    pink:['#fff0fe','#ff97d8','#ff409d','#ef077b','#ab0758','#ff84c9'],
    aqua:['#edffff','#94fff9','#24d9d2','#02a8ad','#047a91','#71fff3']
  };
  const defs = Object.entries(colors).map(([id,cs])=>
    `<linearGradient id="${id}" x2=".23" y2="1">${cs.map((c,i)=>`<stop offset="${i/(cs.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`).join('');
  const svg=(body,size=36)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 36 36"><defs>${defs}</defs>${body}</svg>`;
  const url=s=>'data:image/svg+xml,'+encodeURIComponent(s);
  const heart='M18 32C15 29 2 21 2 12C2 3 12 1 18 9C24 1 34 3 34 12C34 21 21 29 18 32Z';
  const star='M18 1Q20 16 34 18Q20 20 18 35Q16 20 2 18Q16 16 18 1Z';
  const arrow='M3 3L29 17L18 20L24 30Q24 31 19 33L13 22L6 30Z';
  const jewel=(d,color)=>['#654662','url(#chrome)','white'].map((c,i)=>
    `<path d="${d}" stroke="${c}" stroke-width="${[4,3,.9][i]}" stroke-linejoin="round" fill="url(#${color})"/>`).join('');
  const glossy='<path d="M5 13Q7 4 15 9Q9 9 8 13Z" fill="white"/><ellipse cx="24" cy="9" rx="3" ry="1.6" fill="white" transform="rotate(-24 24 9)"/><path d="M19 28Q26 23 30 16" stroke="#fffe" stroke-width="1.2" fill="none"/>';
  const normal=svg(jewel(arrow,'pink')+'<path d="M6 8L17 14L8 12L8 22Z" fill="#fff" opacity=".8"/><g transform="translate(21 1) scale(.39)">'+jewel(heart,'aqua')+glossy+'</g>');
  const action=down=>svg(`<g transform="translate(18 18) scale(${down ? .78 : .92}) translate(-18 -18)">`+jewel(heart,down?'aqua':'pink')+glossy+
    '<g transform="translate(11 10) scale(.39)">'+jewel(star,down?'pink':'aqua')+'</g></g>');
  const hover=action(false), pressed=action(true);
  const dust=[svg(jewel(star,'aqua'),18),svg(jewel(star,'pink'),18),svg(jewel(heart,'pink')+glossy,18)];
  const style=document.createElement('style');
  style.id='sd-jewel-style';
  style.textContent=`
    @media (any-pointer:fine) {
      html,body,html canvas#scene,html #room,html #room > svg {
        cursor:url("${url(normal)}") 3 3,auto !important;
      }
      html :is(#scene.hot,#room .hot,#room .target,#deco .tap,#themeBtn,#mute,.win98 .ok,.win98 .bar b,.swatch,button:not(:disabled),a[href],summary,[role="button"],[data-sd-link],input[type=button],input[type=submit],input[type=checkbox],input[type=radio]) {
        cursor:url("${url(hover)}") 18 18,pointer !important;
      }
      html.sd-press :is(#scene,#room,body,body *) {
        cursor:url("${url(pressed)}") 18 18,pointer !important;
      }
      .trail {display:none!important}
    }`;
  document.head.append(style);
  const root=document.documentElement;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const fine=matchMedia('(any-pointer: fine)');
  const mouse=e=>e.pointerType==='mouse' && fine.matches;
  const release=()=>root.classList.remove('sd-press');
  for(const event of ['pointerup','pointercancel','blur','pagehide'])window.addEventListener(event,release,true);
  let last=0,x=0,y=0,count=0;
  const sprites=dust.map(url);
  function sparkle(e,id,dx,dy,size,time) {
    const p=document.createElement('img');
    p.alt='';p.src=sprites[id];
    p.style.cssText=`position:fixed;pointer-events:none;z-index:2147483647;left:${e.clientX-size/2}px;top:${e.clientY-size/2}px;width:${size}px;height:${size}px;`;
    document.body.append(p);
    const anim=p.animate([{opacity:0,transform:'scale(.35)'},{offset:.22,opacity:.95,transform:`translate(${dx*.3}px,${dy*.3}px) scale(1)`},{opacity:0,transform:`translate(${dx}px,${dy}px) scale(.2) rotate(22deg)`}],{duration:time,easing:'ease-out'});
    anim.onfinish=anim.oncancel=()=>p.remove();
  }
  const motion=()=>!reduced.matches && !!Element.prototype.animate;
  window.addEventListener('pointermove',e=>{
    if(!mouse(e)||!motion()||e.buttons)return;
    const now=performance.now();
    if(now-last<48 || Math.hypot(e.clientX-x,e.clientY-y)<10)return;
    last=now;x=e.clientX;y=e.clientY;
    const k=count++%6;
    sparkle(e,[0,1,0,2,1,0][k],Math.sin(count*1.5)*6,11,k===3?12:8+k%3*2,540);
  },{passive:true});
  window.addEventListener('pointerdown',e=>{
    if(!mouse(e)||e.button!==0||!e.target.closest?.('#scene.hot,#room .hot,#room .target,#deco .tap,button,a[href],summary,[role=button],.swatch,#mute,#themeBtn,.win98 .bar b,[data-sd-link],input'))return;
    root.classList.add('sd-press');
    if(motion())for(let i=0;i<4;i++)sparkle(e,i%2,i%2?25:-25,i<2?-22:21,13,410);
  },true);
  // Also pick up custom widgets that already declare cursor:pointer.
  let tagged;
  window.addEventListener('pointerover',e=>{
    if(!mouse(e))return;
    tagged?.removeAttribute('data-sd-link');tagged=null;
    if(e.target instanceof Element && getComputedStyle(e.target).cursor==='pointer'){
      tagged=e.target;tagged.setAttribute('data-sd-link','');
    }
  },true);
  if (document.body?.hasAttribute("data-sd-preview"))   document.querySelectorAll('[data-sd-demo]').forEach((el,i)=>el.src=url([normal,hover,pressed,...dust][i]));
})();
