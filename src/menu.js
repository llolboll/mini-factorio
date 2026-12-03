// Мини-Factorio — меню по Esc
// Центральное меню, закрытие окон по Esc, защита игровых клавиш при вводе текста.
(function(){
  const $=id=>document.getElementById(id);
  const panel=$('menuPanel'),btn=$('menuBtn');
  if(!panel||!btn)return;
  const isOpen=()=>panel.classList.contains('open');
  const closeMenu=()=>panel.classList.remove('open');
  const toggleMenu=()=>panel.classList.toggle('open');
  const shown=id=>{const el=$(id);return !!el&&getComputedStyle(el).display!=='none';};

  function onEscape(){
    if(shown('recipePanel')){$('closeRecipe').click();return;}
    if(shown('researchPanel')){$('closeResearch').click();return;}
    if(shown('helpBox')){$('helpBox').style.display='none';return;}
    if(isOpen()){closeMenu();return;}
    if(shown('startScreen'))return;
    toggleMenu();
  }

  document.addEventListener('keydown',e=>{
    const t=e.target,typing=!!t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA');
    if(e.key==='Escape'){
      if(typing&&t.blur)t.blur();
      onEscape();
      e.preventDefault();
      e.stopImmediatePropagation();
      return;
    }
    if(typing)e.stopImmediatePropagation();
  },true);

  const guard=e=>{
    if(!isOpen())return;
    if(panel.contains(e.target)||e.target===btn)return;
    e.stopPropagation();
    if(e.cancelable)e.preventDefault();
    closeMenu();
  };
  document.addEventListener('mousedown',guard,true);
  document.addEventListener('touchstart',guard,{capture:true,passive:false});

  const resume=$('resumeBtn');
  if(resume)resume.onclick=closeMenu;
})();
