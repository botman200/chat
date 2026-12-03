import {createClient} from 'https://esm.sh/@supabase/supabase-js@2.46.1';
const supabase=window.nbchatSupabase||createClient('https://ziwjlcsqazdftukrvmxk.supabase.co','sb_publishable_x8q6l2PeGLg9wS82ImWm_w_LFRPVHGg',{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
const $=id=>document.getElementById(id);
let session=null,activeChat=null,drawChannel=null,themeChannel=null,drawStrokes=[],arcadeChannel=null;
const toast=msg=>{const t=$('toast');if(t){t.textContent=msg;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),3500)}};
function ensureUi(){
 if($('nbCommunityModal'))return;
 const modal=document.createElement('div');modal.id='nbCommunityModal';
 modal.innerHTML='<section class="nb-feature-card"><div style="display:flex;justify-content:space-between;gap:10px;align-items:center"><h2 id="nbFeatureTitle">NBChat Arcade</h2><button id="nbFeatureClose" type="button">Close ✕</button></div><div id="nbFeatureContent"></div></section>';
 document.body.appendChild(modal);
 $('nbFeatureClose').onclick=closeModal;
 modal.addEventListener('click',e=>{if(e.target===modal)closeModal()});
 const actions=document.querySelector('.header-actions');if(!actions)return;
 const arcade=document.createElement('button');arcade.id='nbArcadeButton';arcade.className='community-feature-btn';arcade.textContent='🎮 Arcade';arcade.hidden=true;arcade.onclick=openArcade;actions.insertBefore(arcade,$('toggleMembersBtn'));
 const draw=document.createElement('button');draw.id='nbDrawingButton';draw.className='community-feature-btn';draw.textContent='🎨 Draw';draw.hidden=true;draw.onclick=openDrawing;actions.insertBefore(draw,$('toggleMembersBtn'));
 const theme=document.createElement('button');theme.id='nbThemeButton';theme.className='community-feature-btn';theme.textContent='🎨 GC Theme';theme.hidden=true;theme.onclick=openTheme;actions.insertBefore(theme,$('toggleMembersBtn'));
}
function openModal(title,html){$('nbFeatureTitle').textContent=title;$('nbFeatureContent').innerHTML=html;$('nbCommunityModal').classList.add('open')}
function closeModal(){$('nbCommunityModal')?.classList.remove('open');drawChannel?.unsubscribe();drawChannel=null;arcadeChannel?.unsubscribe();arcadeChannel=null}
function applyTheme(color){if(!/^#[0-9a-f]{6}$/i.test(color||''))color='#2b5b8c';document.querySelector('.chat')?.style.setProperty('--gc-accent',color);const header=document.querySelector('.chat .header');if(header)header.style.backgroundColor=color+'22';}
function chatChanged(chat){
 activeChat=chat||null;ensureUi();
 const show=!!activeChat&&activeChat.kind==='group';
 for(const id of ['nbArcadeButton','nbDrawingButton','nbThemeButton'])if($(id))$(id).hidden=!show;
 if(show){applyTheme(activeChat.theme_color);themeChannel?.unsubscribe();themeChannel=supabase.channel('gc-theme-'+activeChat.id,{config:{broadcast:{self:false}}}).on('broadcast',{event:'theme'},({payload})=>{if(payload?.color){activeChat.theme_color=payload.color;applyTheme(payload.color)}}).subscribe();}
 else{themeChannel?.unsubscribe();themeChannel=null;applyTheme('#2b5b8c');}
 if(!$('nbCommunityModal')?.classList.contains('open'))return;
 closeModal();
}
window.addEventListener('nbchat:active-chat',e=>chatChanged(e.detail));
if(window.nbchatActiveChat)chatChanged(window.nbchatActiveChat);
supabase.auth.getSession().then(r=>{session=r.data.session});
supabase.auth.onAuthStateChange((_e,s)=>{session=s});
function openTheme(){
 if(!activeChat||activeChat.kind!=='group')return;
 const color=activeChat.theme_color||'#2b5b8c';
 openModal('Group chat theme',`<p>Choose an accent color for this group chat. Everyone in the group will see it.</p><div class="nb-feature-toolbar"><input id="nbThemeColor" type="color" value="${color}"><button id="nbThemeSave" class="primary">Save theme</button><button id="nbThemeReset">Reset</button></div><p id="nbThemeStatus" aria-live="polite"></p>`);
 $('nbThemeSave').onclick=()=>saveTheme($('nbThemeColor').value);
 $('nbThemeReset').onclick=()=>saveTheme('#2b5b8c');
}
async function saveTheme(color){
 if(!activeChat||!session?.user)return;
 const r=await supabase.rpc('set_nbchat_group_theme',{target_chat_id:activeChat.id,new_theme_color:color});
 if(r.error){$('nbThemeStatus').textContent='Could not save: '+r.error.message+' (run community-features.sql first)';return}
 activeChat.theme_color=color;applyTheme(color);$('nbThemeStatus').textContent='Theme saved for everyone in this group.';
 await themeChannel?.send({type:'broadcast',event:'theme',payload:{color}});
}
function openArcade(){
 if(!activeChat)return;
 openModal('🎮 NBChat Arcade',`<p>Quick games to play in this group. Results are shared with everyone currently in the chat.</p><div class="nb-game-grid"><button class="nb-game-tile" id="nbCoin">🪙<br>Coin Flip</button><button class="nb-game-tile" id="nbDice">🎲<br>Dice Roll</button><button class="nb-game-tile" id="nbRps">✊<br>Rock Paper Scissors</button><button class="nb-game-tile" id="nbEight">🔮<br>Magic 8-Ball</button><button class="nb-game-tile" id="nbTrivia">🧠<br>Quick Trivia</button></div><p id="nbArcadeResult" aria-live="polite">Pick a game!</p><div id="nbArcadeFeed" style="max-height:130px;overflow:auto;border:1px inset #91a8c1;background:#fff;padding:6px"></div>`);
 const post=(game,result)=>arcadeChannel?.send({type:'broadcast',event:'arcade-result',payload:{name:'A player',game,result,at:Date.now()}});
 arcadeChannel=supabase.channel('arcade-'+activeChat.id,{config:{broadcast:{self:false}}}).on('broadcast',{event:'arcade-result'},({payload})=>addArcadeFeed(payload)).subscribe();
 $('nbCoin').onclick=()=>{const v=Math.random()<.5?'Heads':'Tails';$('nbArcadeResult').textContent='🪙 '+v;post('Coin Flip',v)};
 $('nbDice').onclick=()=>{const v=1+Math.floor(Math.random()*6);$('nbArcadeResult').textContent='🎲 You rolled '+v;post('Dice Roll','rolled '+v)};
 $('nbRps').onclick=()=>{const opts=['Rock','Paper','Scissors'];const you=opts[Math.floor(Math.random()*3)];const bot=opts[Math.floor(Math.random()*3)];const outcome=you===bot?'Tie':((you==='Rock'&&bot==='Scissors')||(you==='Paper'&&bot==='Rock')||(you==='Scissors'&&bot==='Paper'))?'You win':'You lose';$('nbArcadeResult').textContent=you+' vs '+bot+' — '+outcome;post('Rock Paper Scissors',you+' vs '+bot+' — '+outcome)};
 $('nbEight').onclick=()=>{const v=['Yes','No','Maybe','Definitely','Ask again later','Very likely'][Math.floor(Math.random()*6)];$('nbArcadeResult').textContent='🔮 '+v;post('Magic 8-Ball',v)};
 $('nbTrivia').onclick=()=>{const qs=[['Which planet is known as the Red Planet?',['Venus','Mars','Jupiter'],1],['How many sides does a hexagon have?',['5','6','8'],1],['What is the largest ocean?',['Atlantic','Indian','Pacific'],2],['What gas do plants absorb?',['Oxygen','Carbon dioxide','Nitrogen'],1]];const q=qs[Math.floor(Math.random()*qs.length)];$('nbArcadeResult').innerHTML='';const p=document.createElement('p');p.textContent=q[0];$('nbArcadeResult').append(p);q[1].forEach((x,i)=>{const b=document.createElement('button');b.textContent=x;b.onclick=()=>{const v=i===q[2]?'Correct!':'Not quite — answer: '+q[1][q[2]];$('nbArcadeResult').textContent=v;post('Trivia',v)};$('nbArcadeResult').append(b)})};
}
function addArcadeFeed(p){if(!$('nbArcadeFeed'))return;const line=document.createElement('div');line.textContent=(p.name||'Player')+' · '+p.game+': '+p.result;$('nbArcadeFeed').prepend(line)}
async function openDrawing(){
 if(!activeChat||!session?.user)return;
 openModal('🎨 Group Drawing Board',`<p>Draw together. Strokes sync to everyone in this group and stay saved until the board is cleared.</p><div class="nb-feature-toolbar"><label>Color <input id="nbDrawColor" type="color" value="#1d4ed8"></label><label>Brush <input id="nbDrawWidth" type="range" min="1" max="18" value="4"></label><button id="nbDrawClear">Clear board</button><button id="nbDrawClose">Close board</button></div><canvas id="nbDrawingCanvas" width="1200" height="650"></canvas><p id="nbDrawStatus" aria-live="polite">Loading shared board…</p>`);
 const chatId=activeChat.id;drawStrokes=[];
 const load=await supabase.from('nbchat_drawing_boards').select('strokes,is_open').eq('chat_id',chatId).maybeSingle();
 if(load.error){$('nbDrawStatus').textContent='Board setup needed: run community-features.sql. '+load.error.message;return}
 drawStrokes=load.data?.strokes||[];paintDrawing();
 drawChannel=supabase.channel('drawing-'+chatId,{config:{broadcast:{self:false}}}).on('broadcast',{event:'drawing-update'},({payload})=>{if(payload?.strokes){drawStrokes=payload.strokes;paintDrawing()}}).subscribe(async status=>{if(status==='SUBSCRIBED'){await supabase.from('nbchat_drawing_boards').upsert({chat_id:chatId,strokes:drawStrokes,is_open:true,updated_by:session.user.id,updated_at:new Date().toISOString()},{onConflict:'chat_id'});}});
 const canvas=$('nbDrawingCanvas'),ctx=canvas.getContext('2d');let drawing=false,current=null;
 const point=e=>{const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*canvas.width,y:(e.clientY-r.top)/r.height*canvas.height}};
 canvas.onpointerdown=e=>{drawing=true;canvas.setPointerCapture(e.pointerId);current={color:$('nbDrawColor').value,width:Number($('nbDrawWidth').value),points:[point(e)]};};
 canvas.onpointermove=e=>{if(!drawing||!current)return;current.points.push(point(e));paintDrawing(current)};
 const finish=async()=>{if(!drawing||!current)return;drawing=false;drawStrokes.push(current);current=null;paintDrawing();const saved=await supabase.from('nbchat_drawing_boards').upsert({chat_id:chatId,strokes:drawStrokes,is_open:true,updated_by:session.user.id,updated_at:new Date().toISOString()},{onConflict:'chat_id'});if(saved.error){$('nbDrawStatus').textContent='Save failed: '+saved.error.message;return}await drawChannel?.send({type:'broadcast',event:'drawing-update',payload:{strokes:drawStrokes}});$('nbDrawStatus').textContent='Saved and shared.'};
 canvas.onpointerup=finish;canvas.onpointercancel=finish;
 $('nbDrawClear').onclick=async()=>{drawStrokes=[];paintDrawing();await supabase.from('nbchat_drawing_boards').upsert({chat_id:chatId,strokes:[],is_open:true,updated_by:session.user.id,updated_at:new Date().toISOString()},{onConflict:'chat_id'});await drawChannel?.send({type:'broadcast',event:'drawing-update',payload:{strokes:[]}})};
 $('nbDrawClose').onclick=async()=>{await supabase.from('nbchat_drawing_boards').update({is_open:false,updated_at:new Date().toISOString()}).eq('chat_id',chatId);closeModal()};
}
function paintDrawing(extra=null){
 const c=$('nbDrawingCanvas');if(!c)return;const ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);const all=extra?[...drawStrokes,extra]:drawStrokes;
 for(const stroke of all){if(!stroke.points?.length)continue;ctx.strokeStyle=stroke.color||'#1d4ed8';ctx.lineWidth=stroke.width||4;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(stroke.points[0].x,stroke.points[0].y);for(const p of stroke.points.slice(1))ctx.lineTo(p.x,p.y);ctx.stroke();if(stroke.points.length===1){ctx.fillStyle=ctx.strokeStyle;ctx.beginPath();ctx.arc(stroke.points[0].x,stroke.points[0].y,ctx.lineWidth/2,0,Math.PI*2);ctx.fill()}}
}
ensureUi();
