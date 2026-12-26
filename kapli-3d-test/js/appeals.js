(() => {
  'use strict';
  const SB_URL='https://kccwtpveezsrgwfnflhf.supabase.co';
  const SB_KEY='sb_publishable_oyO2ubBpXo3h1IBB-DPdsQ_gnYaO0Mf';
  const $=id=>document.getElementById(id);
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const dt=v=>v?new Date(v).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'}):'—';
  const niceKind=k=>({mute:'Мут — запрет общения',temp_ban:'Временный бан аккаунта',ban:'Постоянный бан аккаунта'})[k]||k;
  const niceStatus=s=>({pending:'Ожидает рассмотрения',accepted:'Апелляция удовлетворена',rejected:'Апелляция отклонена'})[s]||s;
  const niceSource=s=>({chat:'Публичный чат',dm:'Личные сообщения',automatic:'Автоматическая модерация',admin:'Ручное решение сотрудника',system:'Система'})[s]||s||'Не указан';
  const client=window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,storageKey:'kapli3dtest-auth'}});
  let session=null,busy=false;
  function message(t,kind=''){const el=$('message');el.hidden=!t;el.textContent=t;el.className='status'+(kind?' '+kind:'');}
  // our own question: confirm() of the browser may be blocked when the game runs inside a frame
  function ask(t){return new Promise(res=>{const d=document.createElement('dialog');d.className='panel ask';d.setAttribute('aria-labelledby','askT');d.innerHTML='<p id="askT"></p><div class="actions"><button type="button" data-a="">Отмена</button><button type="button" class="primary" data-a="1">Отправить</button></div>';d.querySelector('p').textContent=t;
    let v=false;d.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b){v=!!b.dataset.a;d.close();}else if(e.target===d)d.close();});d.addEventListener('close',()=>{d.remove();res(v);});document.body.append(d);d.showModal();});}
  function errorText(e){const m=String(e?.message||e||'Ошибка');if(m.includes('appeal_already_sent'))return 'Апелляция по этой санкции уже отправлена.';if(m.includes('sanction_not_active_or_not_owned'))return 'Санкция уже не действует или не относится к этому аккаунту.';if(m.includes('appeal_length'))return 'Текст должен содержать от 10 до 2000 символов.';if(m.includes('not_authenticated'))return 'Сначала войди в аккаунт.';return m;}
  async function rpc(name,args={}){const {data,error}=await client.rpc(name,args);if(error)throw error;return data;}
  function active(s){return !s.revoked_at&&(s.kind==='ban'||(s.ends_at&&new Date(s.ends_at)>new Date()));}
  function render(rows){
    if(!rows?.length){$('sanctions').innerHTML='<section class="panel"><p class="small">У этого аккаунта пока нет санкций.</p></section>';return;}
    $('sanctions').innerHTML=rows.map(s=>{
      const on=active(s),status=s.revoked_at?'Снята':on?'Действует':'Истекла';
      let appeal='';
      if(s.appeal_id){
        appeal='<div class="appeal-form"><b>'+esc(niceStatus(s.appeal_status))+'</b><p class="small">Отправлена: '+dt(s.appeal_created_at)+'</p>'+(s.review_note?'<p class="small">Ответ модерации: '+esc(s.review_note)+'</p>':'')+'</div>';
      }else if(on){
        appeal='<form class="appeal-form" data-appeal-form="'+s.sanction_id+'"><label for="appeal-'+s.sanction_id+'">Почему ты считаешь решение ошибочным?</label><textarea id="appeal-'+s.sanction_id+'" name="body" minlength="10" maxlength="2000" required placeholder="Опиши обстоятельства и укажи, что просишь пересмотреть…"></textarea><div class="small">От 10 до 2000 символов. Повторная отправка по этой санкции не предусмотрена.</div><div class="actions"><button class="primary" type="submit">Отправить апелляцию</button></div></form>';
      }else{
        appeal='<p class="small">Подать апелляцию можно только пока санкция действует.</p>';
      }
      const evidence=Array.isArray(s.evidence)?s.evidence:[];
      const evidenceHtml=evidence.length?'<div class="appeal-form"><b>Сообщение, ставшее основанием:</b>'+evidence.map(ev=>'<blockquote class="small" style="margin:8px 0;padding:9px 12px;border-left:3px solid var(--pink);background:#0d0a1b;border-radius:6px;white-space:pre-wrap">'+esc(ev.body_snapshot||'Текст не сохранён')+'</blockquote><p class="small">'+esc(niceSource(ev.source))+' · '+esc(({insult:'Оскорбление',spam:'Спам / флуд',other:'Другое'})[ev.violation_type]||ev.violation_type||'Нарушение')+' · '+dt(ev.created_at)+'</p>').join('')+'</div>':'<p class="small">Исходный текст сообщения не сохранён для этой санкции.</p>';
      return '<article class="item"><div class="item-head"><b>#'+s.sanction_id+' · '+esc(niceKind(s.kind))+'</b><span class="tag">'+status+'</span></div><p class="small">Игрок: '+esc(s.nickname||'Ник не найден')+'<br>Причина наказания: '+esc(s.reason||'Не указана')+'<br>Источник наказания: '+esc(niceSource(s.source))+'<br>Выдана: '+dt(s.sanction_created_at)+(s.kind==='ban'?'':'<br>До: '+dt(s.ends_at))+'</p>'+evidenceHtml+appeal+'</article>';
    }).join('');
  }
  async function load(){
    if(!session){$('sanctions').innerHTML='';return;}
    $('sanctions').innerHTML='<section class="panel small">Загрузка истории…</section>';
    try{render(await rpc('kapli_mod_my_appeals'));}
    catch(e){$('sanctions').innerHTML='<section class="panel status error">'+esc(errorText(e))+'</section>';}
  }
  async function setSession(s){
    session=s;
    if(!s){$('authPanel').textContent='Войди в тот же аккаунт, который получил мут или бан.';$('loginForm').hidden=false;$('sanctions').innerHTML='';return;}
    $('authPanel').textContent='Вход выполнен. Загружаем профиль игрока…';$('loginForm').hidden=true;
    try{const nickname=await rpc('kapli_mod_my_nickname');$('authPanel').textContent='Игрок: '+(nickname||'ник не указан');}
    catch(_){$('authPanel').textContent='Вход выполнен. Профиль игрока не удалось загрузить.';}
    await load();
  }
  $('loginForm').addEventListener('submit',async e=>{
    e.preventDefault();const b=e.submitter;b.disabled=true;
    try{const {data,error}=await client.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value});if(error)throw error;await setSession(data.session);}
    catch(err){message(errorText(err),'error');}finally{b.disabled=false;}
  });
  $('sanctions').addEventListener('submit',async e=>{
    const form=e.target.closest('[data-appeal-form]');if(!form||busy)return;e.preventDefault();
    const body=new FormData(form).get('body').trim();
    if(body.length<10||body.length>2000){message('Текст должен содержать от 10 до 2000 символов.','error');return;}
    if(!await ask('Отправить апелляцию по санкции #'+form.dataset.appealForm+'?'))return;
    busy=true;const b=form.querySelector('button');b.disabled=true;
    try{await rpc('kapli_mod_submit_appeal',{p_sanction_id:Number(form.dataset.appealForm),p_body:body});message('Апелляция отправлена. Ответ появится здесь после рассмотрения.','ok');await load();}
    catch(err){message(errorText(err),'error');b.disabled=false;}
    finally{busy=false;}
  });
  client.auth.getSession().then(({data})=>setSession(data.session)).catch(()=>setSession(null));
  client.auth.onAuthStateChange((event,s)=>{if(event==='SIGNED_OUT')setSession(null);else if(s)setSession(s);});
})();