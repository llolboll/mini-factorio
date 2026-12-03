// Мини-Factorio — crafting
// Часть исходного кода mini-factorio-1.1.html, порядок загрузки важен.

function openRecipes(b){
  selected=b;
  const recipes=b.type==='assembler'?assemblerRecipes:furnaceRecipes;
  document.getElementById('recipeTitle').textContent=b.type==='assembler'?'Рецепты сборщика':(b.type==='efurnace'?'Рецепты электрической печи':'Рецепты печи');
  document.getElementById('recipeDesc').textContent=
    b.type==='furnace'?'Топливо: 1 уголь = 4 плавки. Уголь подавай манипулятором.':
    b.type==='efurnace'?'Тратит 4 энергии в секунду, пока работает. Уголь не нужен.':
    'Сборщик тратит 2 энергии в секунду, пока работает.';
  const list=document.getElementById('recipeList');
  list.innerHTML='';
  Object.entries(recipes).forEach(([key,r])=>{
    const lockT=b.type==='assembler'&&recipeLocked[key];
    if(lockT&&lvl(lockT)<1){
      const lb=document.createElement('button');lb.className='recipe';lb.disabled=true;lb.style.opacity='.5';
      lb.innerHTML=`<b>${r.name}</b><br>🔒 Нужна технология «${techs[lockT].name}»`;list.appendChild(lb);return;
    }
    const btn=document.createElement('button');
    btn.className='recipe'+(b.recipe===key?' selected':'');
    const inputs=Object.entries(r.input).map(([k,v])=>`${v} ${names[k]}`).join(' + ');
    const outputs=Object.entries(r.output).map(([k,v])=>`${v} ${names[k]}`).join(' + ');
    btn.innerHTML=`<b>${r.name}</b><br>${inputs} → ${outputs}<br><small>${fmt(craftTime(b,r)/TPS)} с · ${fmt(recipeRate(b,r))} шт/с на выходе</small>`;
    btn.onclick=()=>{b.recipe=key;b.inputs={};b.timer=0;openRecipes(b);};
    list.appendChild(btn);
  });
  document.getElementById('recipePanel').style.display='flex';
}
document.getElementById('closeRecipe').onclick=()=>{document.getElementById('recipePanel').style.display='none';selected=null;};
