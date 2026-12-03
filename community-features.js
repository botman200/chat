import {createClient} from 'https://esm.sh/@supabase/supabase-js@2.46.1';
const supabase=window.nbchatSupabase||createClient('https://ziwjlcsqazdftukrvmxk.supabase.co','sb_publishable_x8q6l2PeGLg9wS82ImWm_w_LFRPVHGg',{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
const $=id=>document.getElementById(id);
let session=null,activeChat=null,drawChannel=null,themeChannel=null,drawStrokes=[];
const toast=msg=>{const t=$('toast');if(t){t.textContent=msg;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),3500)}};
function ensureUi(){
 if($('nbCommunityModal'))return;
 const modal=document.createElement('div');modal.id='nbCommunityModal';
 modal.innerHTML='<section class="nb-feature-card"><div style="display:flex;justify-content:space-between;gap:10px;align-items:center"><h2 id="nbFeatureTitle">Group tools</h2><button id="nbFeatureClose" type="button">Close ✕</button></div><div id="nbFeatureContent"></div></section>';
 document.body.appendChild(modal);
 $('nbFeatureClose').onclick=closeModal;
 const sidebarActions=document.querySelector('.sidebar .actions');
 if(sidebarActions&&!$('nbRecommendButton')){
  const recommend=document.createElement('button');recommend.id='nbRecommendButton';recommend.textContent='💡 Recommend a Feature';recommend.title='Send an idea to the NBChat admins';recommend.onclick=openRecommendation;
  recommend.style.gridColumn='1 / -1';recommend.style.height='30px';sidebarActions.appendChild(recommend);
  const mine=document.createElement('button');mine.id='nbMyRecommendationsButton';mine.textContent='📋 My Recommendations';mine.title='Check the status of ideas you submitted';mine.onclick=openMyRecommendations;
  mine.style.gridColumn='1 / -1';mine.style.height='30px';sidebarActions.appendChild(mine);
 }
 modal.addEventListener('click',e=>{if(e.target===modal)closeModal()});
 const actions=document.querySelector('.header-actions');if(!actions)return;
 const draw=document.createElement('button');draw.id='nbDrawingButton';draw.className='community-feature-btn';draw.textContent='🎨 Draw';draw.hidden=true;draw.onclick=openDrawing;actions.insertBefore(draw,$('toggleMembersBtn'));
 const theme=document.createElement('button');theme.id='nbThemeButton';theme.className='community-feature-btn';theme.textContent='🎨 GC Theme';theme.hidden=true;theme.onclick=openTheme;actions.insertBefore(theme,$('toggleMembersBtn'));
}
function openModal(title,html){$('nbFeatureTitle').textContent=title;$('nbFeatureContent').innerHTML=html;$('nbCommunityModal').classList.add('open')}
function closeModal(){$('nbCommunityModal')?.classList.remove('open');drawChannel?.unsubscribe();drawChannel=null}
function applyTheme(color){if(!/^#[0-9a-f]{6}$/i.test(color||''))color='#2b5b8c';document.querySelector('.chat')?.style.setProperty('--gc-accent',color);const header=document.querySelector('.chat .header');if(header)header.style.backgroundColor=color+'22';}
function chatChanged(chat){
 activeChat=chat||null;ensureUi();
 const show=!!activeChat&&activeChat.kind==='group';
 for(const id of ['nbDrawingButton','nbThemeButton'])if($(id))$(id).hidden=!show;
 if(show){applyTheme(activeChat.theme_color);themeChannel?.unsubscribe();themeChannel=supabase.channel('gc-theme-'+activeChat.id,{config:{broadcast:{self:false}}}).on('broadcast',{event:'theme'},({payload})=>{if(payload?.color){activeChat.theme_color=payload.color;applyTheme(payload.color)}}).subscribe();}
 else{themeChannel?.unsubscribe();themeChannel=null;applyTheme('#2b5b8c');}
 if(!$('nbCommunityModal')?.classList.contains('open'))return;
 closeModal();
}
window.addEventListener('nbchat:active-chat',e=>chatChanged(e.detail));
if(window.nbchatActiveChat)chatChanged(window.nbchatActiveChat);
supabase.auth.getSession().then(r=>{session=r.data.session});
supabase.auth.onAuthStateChange((_e,s)=>{session=s});
function openRecommendation(){
 if(!session?.user){toast('Please sign in before sending a recommendation.');return;}
 openModal('💡 Recommend a Feature',`<p>Have an idea that would make NBChat better? Send it to the admins.</p><label for="nbRecommendationTitle">Idea title</label><input id="nbRecommendationTitle" maxlength="100" placeholder="A short name for your idea" style="width:100%;margin:4px 0 10px"><label for="nbRecommendationDetails">How should it work?</label><textarea id="nbRecommendationDetails" maxlength="2000" rows="5" placeholder="Describe your idea (optional)" style="width:100%;margin:4px 0 8px"></textarea><p id="nbRecommendationStatus" aria-live="polite"></p><div class="nb-feature-toolbar"><button id="nbRecommendationSend" class="primary">Send recommendation</button></div>`);
 $('nbRecommendationSend').onclick=submitRecommendation;
}
function escapeRecommendationHtml(value){
 return String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
}
function recommendationStatusLabel(value){
 return ({new:'New',reviewing:'Reviewing',planned:'Planned',completed:'Completed',declined:'Declined'})[value]||'New';
}
async function openMyRecommendations(){
 if(!session?.user){toast('Please sign in to view your recommendations.');return;}
 openModal('📋 My Recommendations','<p>Loading your recommendations…</p>');
 const result=await supabase.from('nbchat_feature_recommendations')
  .select('id,title,details,status,admin_note,created_at,updated_at')
  .eq('user_id',session.user.id)
  .order('created_at',{ascending:false});
 if(!$('nbFeatureContent'))return;
 if(result.error){
  $('nbFeatureContent').innerHTML='<p>Could not load your recommendations: '+escapeRecommendationHtml(result.error.message)+'<br>Make sure you have run the updated community-features.sql in Supabase.</p>';
  return;
 }
 if(!result.data?.length){
  $('nbFeatureContent').innerHTML='<p>You have not submitted any recommendations yet.</p><p>Use “💡 Recommend a Feature” to send an idea to the admins.</p>';
  return;
 }
 const statusColors={new:'#64748b',reviewing:'#2563eb',planned:'#7c3aed',completed:'#15803d',declined:'#b91c1c'};
 $('nbFeatureContent').innerHTML=result.data.map(item=>{
  const created=item.created_at?new Date(item.created_at).toLocaleString():'Date unavailable';
  const updated=item.updated_at?new Date(item.updated_at).toLocaleString():'';
  const status=recommendationStatusLabel(item.status);
  return '<article style="border:1px solid #aebdce;background:#fff;padding:10px;margin:8px 0">'
   +'<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap">'
   +'<strong>'+escapeRecommendationHtml(item.title)+'</strong>'
   +'<span style="font-weight:bold;color:'+(statusColors[item.status]||'#64748b')+'">'+escapeRecommendationHtml(status)+'</span></div>'
   +(item.details?'<p style="white-space:pre-wrap;margin:7px 0">'+escapeRecommendationHtml(item.details)+'</p>':'')
   +'<small>Submitted: '+escapeRecommendationHtml(created)+'</small>'
   +(item.admin_note?'<div style="margin-top:8px;padding:8px;background:#eef4fb;border-left:3px solid #2b5b8c"><strong>'+(item.status==='declined'?'Reason from the admin':'Admin response')+'</strong><p style="white-space:pre-wrap;margin:4px 0 0">'+escapeRecommendationHtml(item.admin_note)+'</p></div>':'')
   +(item.status==='declined'?'<p style="margin:9px 0 5px;color:#991b1b;font-size:12px">This recommendation was declined. After reading the reason, you can remove it from your list.</p><button type="button" data-dismiss-recommendation="'+escapeRecommendationHtml(item.id)+'">I have read this — delete recommendation</button>':'')
   +(updated&&updated!==created?'<p style="font-size:10px;color:#64748b;margin:6px 0 0">Last updated: '+escapeRecommendationHtml(updated)+'</p>':'')
   +'</article>';
 }).join('');
 $('nbFeatureContent').querySelectorAll('[data-dismiss-recommendation]').forEach(button=>{
  button.addEventListener('click',async()=>{
   const id=button.getAttribute('data-dismiss-recommendation');
   button.disabled=true;button.textContent='Deleting…';
   const removed=await supabase.rpc('nbchat_delete_own_declined_recommendation',{recommendation_id:id});
   if(removed.error||removed.data!==true){button.disabled=false;button.textContent='I have read this — delete recommendation';toast('Could not delete recommendation: '+(removed.error?.message||'The recommendation was not eligible for deletion.'));return;}
   button.closest('article')?.remove();
   if(!$('nbFeatureContent').querySelector('article'))$('nbFeatureContent').innerHTML='<p>No recommendations to show. The declined recommendation was removed after you acknowledged its reason.</p>';
  });
 });
}
async function submitRecommendation(){
 const title=$('nbRecommendationTitle')?.value.trim()||'';
 const details=$('nbRecommendationDetails')?.value.trim()||'';
 const status=$('nbRecommendationStatus');
 if(!title){status.textContent='Please enter a title for your idea.';return;}
 if(title.length>100||details.length>2000){status.textContent='Your recommendation is too long.';return;}
 $('nbRecommendationSend').disabled=true;status.textContent='Sending…';
 const profile=await supabase.from('profiles').select('display_name').eq('id',session.user.id).maybeSingle();
 const result=await supabase.from('nbchat_feature_recommendations').insert({
  user_id:session.user.id,
  display_name:profile.data?.display_name||'NBChat user',
  title,details
 });
 $('nbRecommendationSend').disabled=false;
 if(result.error){status.textContent='Could not send: '+result.error.message+' (run the updated community-features.sql first)';return;}
 status.textContent='Sent! Thanks for helping improve NBChat.';
 $('nbRecommendationTitle').value='';$('nbRecommendationDetails').value='';
}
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
