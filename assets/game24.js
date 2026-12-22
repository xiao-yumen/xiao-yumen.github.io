/* 24 点：精确分数运算、可解题目与安全算式解析。 */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.Game24=api;
})(typeof window!=='undefined'?window:this,function(){
  'use strict';
  const gcd=(a,b)=>{a=Math.abs(a);b=Math.abs(b);while(b)[a,b]=[b,a%b];return a||1};
  function frac(n,d=1){if(!d)throw Error('不能除以 0');if(d<0){n=-n;d=-d}const g=gcd(n,d);return [n/g,d/g]}
  function op(a,b,sign){
    const [n,d]=a,[m,e]=b;
    if(sign==='+')return frac(n*e+m*d,d*e);
    if(sign==='-')return frac(n*e-m*d,d*e);
    if(sign==='*')return frac(n*m,d*e);
    if(sign==='/')return frac(n*e,d*m);
    throw Error('不支持的运算符');
  }
  const pretty=s=>s.replaceAll('*','×').replaceAll('/','÷');
  const signature=a=>a.slice().sort((x,y)=>x-y).join(',');
  function solve(cards){
    function rec(items){
      if(items.length===1)return items[0].v[0]===24*items[0].v[1]?items[0].s:null;
      for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){
        const a=items[i],b=items[j],rest=items.filter((_,k)=>k!==i&&k!==j),seen=new Set();
        for(const [x,y,sign] of [[a,b,'+'],[a,b,'*'],[a,b,'-'],[b,a,'-'],[a,b,'/'],[b,a,'/']]){
          if(sign==='/'&&!y.v[0])continue;
          const v=op(x.v,y.v,sign),key=v.join('/');
          if(seen.has(key))continue;seen.add(key);
          const answer=rec([...rest,{v,s:'('+x.s+sign+y.s+')'}]);
          if(answer)return answer;
        }
      }
      return null;
    }
    return rec(cards.map(n=>({v:frac(n),s:String(n)})));
  }
  function evaluate(expression,cards){
    const s=expression.trim().replace(/[０-９]/g,c=>String(c.charCodeAt(0)-0xff10)).replace(/[（]/g,'(').replace(/[）]/g,')').replace(/[×Ｘｘx*]/g,'*').replace(/[÷／]/g,'/').replace(/[＋]/g,'+').replace(/[−－]/g,'-').replace(/[\s\u3000]/g,'');
    if(!s)throw Error('先输入一个算式');
    if(s.length>100)throw Error('算式太长，请重新输入');
    const tokens=s.match(/\d+|[+*/()-]/g)||[];
    if(tokens.join('')!==s)throw Error('只可使用四张牌、加减乘除和括号');
    let i=0,used=[];
    function atom(){
      const t=tokens[i++];
      if(t==='('){const v=expr();if(tokens[i++]!==')')throw Error('括号没有成对');return v}
      if(t&&/^\d+$/.test(t)){if(t.length>1&&t[0]==='0')throw Error('数字前不能添加 0');const n=Number(t);if(!Number.isSafeInteger(n)||n<1||n>13)throw Error('数字只能来自本轮四张牌');used.push(n);if(used.length>4)throw Error('每张牌只能使用一次');return frac(n)}
      throw Error('这里需要一张数字牌或括号');
    }
    function term(){let v=atom();while(tokens[i]==='*'||tokens[i]==='/'){const o=tokens[i++];v=op(v,atom(),o)}return v}
    function expr(){let v=term();while(tokens[i]==='+'||tokens[i]==='-'){const o=tokens[i++];v=op(v,term(),o)}return v}
    const value=expr();
    if(i!==tokens.length)throw Error('请检查运算符和括号，不可拼接数字');
    if(used.length!==4||signature(used)!==signature(cards))throw Error('必须使用本轮四张牌，每张恰好一次');
    return {value,correct:value[0]===24*value[1]};
  }
  function newRound(previous=[]){
    for(let i=0;i<100;i++){
      const cards=Array.from({length:4},()=>1+Math.floor(Math.random()*13));
      if(signature(cards)===signature(previous))continue;
      const solution=solve(cards);if(solution)return {cards,solution};
    }
    const cards=signature(previous)==='1,2,3,4'?[2,3,4,5]:[1,2,3,4];
    return {cards,solution:solve(cards)};
  }
  const view='<section id="game24" aria-label="24 点游戏"><div class="g24-head"><div><small>NUMBER PUZZLE</small><h2>算 24 点</h2><p>四张数字牌，每张恰好使用一次，用加、减、乘、除和括号算出 24。</p></div><button type="button" data-24="new">换一题 ↻</button></div><div class="g24-cards" aria-label="四张数字牌"></div><form class="g24-form"><label for="g24-input">你的算式</label><input id="g24-input" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="100" placeholder="例如：(1+2+3)×4"><div class="g24-operators" aria-label="运算符">'+['+','−','×','÷','(',')'].map(x=>'<button type="button" data-24-insert="'+x+'">'+x+'</button>').join('')+'<button type="button" data-24="erase" aria-label="退格">⌫</button></div><div class="g24-actions"><button class="g24-primary" type="submit">验证算式</button><button type="button" data-24="clear">清空</button><button type="button" data-24="solve">查看解法</button></div></form><div class="g24-result" role="status" aria-live="polite"></div><p class="g24-solution" hidden></p><p class="g24-foot">题目均有解，数字范围 1–13。允许中间结果为分数或负数。可点击牌与运算符，也可直接用键盘输入。</p></section>';
  let state=null;
  function mount(host){
    if(!host)return;
    if(!state)state={...newRound(),answer:'',message:'',tone:'',revealed:false};
    const get=s=>host.querySelector(s),input=get('#g24-input'),cards=get('.g24-cards'),result=get('.g24-result'),solution=get('.g24-solution');
    const suits=['♠','♥','♣','♦'];
    function status(message,tone=''){state.message=message;state.tone=tone;result.textContent=message;result.dataset.tone=tone}
    function display(){
      cards.innerHTML=state.cards.map((n,i)=>'<button type="button" class="g24-card '+(i%2?'red':'')+'" data-24-insert="'+n+'" aria-label="第'+(i+1)+'张牌，数字'+n+'"><span aria-hidden="true">'+suits[i]+'</span><b>'+n+'</b><span aria-hidden="true">'+suits[i]+'</span></button>').join('');
      input.value=state.answer||'';status(state.message||'拿起四张牌，试试能不能算出 24。',state.tone||'');
      solution.hidden=!state.revealed;solution.textContent=state.revealed?'一种解法：'+pretty(state.solution)+' = 24':'';
      get('[data-24=solve]').textContent=state.revealed?'隐藏解法':'查看解法';
    }
    function changed(){state.answer=input.value;status('')}
    input.addEventListener('input',changed);
    host.addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b||!host.contains(b))return;
      if(b.dataset['24Insert']!==undefined){const a=input.selectionStart??input.value.length,z=input.selectionEnd??a;input.setRangeText(b.dataset['24Insert'],a,z,'end');changed();return}
      const action=b.dataset['24'];
      if(action==='erase'){const a=input.selectionStart??input.value.length,z=input.selectionEnd??a;input.setRangeText('',a===z?Math.max(0,a-1):a,z,'end');changed()}
      if(action==='clear'){input.value='';changed()}
      if(action==='new'){state={...newRound(state.cards),answer:'',message:'',tone:'',revealed:false};display()}
      if(action==='solve'){state.revealed=!state.revealed;solution.hidden=!state.revealed;solution.textContent=state.revealed?'一种解法：'+pretty(state.solution)+' = 24':'';b.textContent=state.revealed?'隐藏解法':'查看解法'}
    });
    get('form').addEventListener('submit',e=>{e.preventDefault();state.answer=input.value;try{const r=evaluate(input.value,state.cards);status(r.correct?'恭喜，算对啦！正好等于 24。':'结果是 '+(r.value[1]===1?r.value[0]:r.value.join('/'))+'，还不是 24，再试试。',r.correct?'good':'wrong')}catch(err){status(err.message,'wrong')}});
    display();
  }
  return {solve,evaluate,newRound,view,mount};
});
