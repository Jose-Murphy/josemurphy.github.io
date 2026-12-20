const menu = document.querySelector('.menu');
const nav = document.querySelector('#nav');
function toggleNav(open) {
  nav.classList.toggle('open',open);
  menu.textContent=open ? 'Close' : 'Menu';
  menu.setAttribute('aria-expanded',String(open));
}
menu.hidden=false;
menu.addEventListener('click',()=>toggleNav(!nav.classList.contains('open')));
document.addEventListener('click',e=>{
  if (!menu.contains(e.target)) toggleNav(false);
});
document.addEventListener('keydown',e=>{
  if (e.key==='Escape' && nav.classList.contains('open')) {
    toggleNav(false);
    menu.focus();
  }
});
document.documentElement.classList.add('js');
