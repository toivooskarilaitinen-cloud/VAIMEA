(()=>{

const v=document.querySelector('video'), btn=document.querySelector('.liekki button'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
let enabled=!reduce.matches, visible=false;
function sync(){
 if(visible && enabled && !document.hidden) v.play().catch(()=>{});
 else v.pause();
}
function state(){
 btn.textContent=v.paused?'▶':'Ⅱ';
 btn.setAttribute('aria-label',v.paused?'Toista video':'Pysäytä video');
}
v.onplay=v.onpause=state;
btn.onclick=()=>{enabled=v.paused;sync()};
reduce.onchange=()=>{enabled=!reduce.matches;sync()};
document.addEventListener('visibilitychange',sync);
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(v.closest('figure'));
})();
