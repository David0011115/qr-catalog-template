(() => {
  'use strict';
  const SB_URL = 'https://kccwtpveezsrgwfnflhf.supabase.co';
  const SB_KEY = 'sb_publishable_oyO2ubBpXo3h1IBB-DPdsQ_gnYaO0Mf';
  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const dt = value => value ? new Date(value).toLocaleString('ru-RU', {dateStyle:'short',timeStyle:'short'}) : '—';
  const nice = value => ({pending:'Ожидает',in_review:'На проверке',resolved:'Решено',dismissed:'Отклонено',accepted:'Удовлетворена',rejected:'Отклонена',new:'Новое',reviewing:'Проверяется',cleared:'Не подтвердилось',confirmed:'Подтверждено',mute:'Мут',temp_ban:'Временный бан аккаунта',ban:'Перманентный бан',insult:'Оскорбления',spam:'Спам / флуд',impossible_move:'Невозможное перемещение',cooldown_abuse:'Нарушение перезарядки',resource_anomaly:'Аномалия ресурсов',result_anomaly:'Подозрительный результат',request_tampering:'Подмена запроса',repeated_anomaly:'Повторяющиеся аномалии',other:'Другое',low:'Низкая',medium:'Средняя',high:'Высокая',critical:'Критическая',chat:'Публичный чат',dm:'Личные сообщения',automatic:'Автоматическая модерация',admin:'Ручное решение сотрудника',system:'Система'})[value] || value || '—';
  const client = window.supabase.createClient(SB_URL, SB_KEY, {auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,storageKey:'kapli-admin-test-auth'}});
  // redraws a list only when it changed; what the employee is typing and the opened «Подробнее» survive the 10-second refresh
  function setList(id,html){
    const el=$(id);if(!el||el._html===html)return;
    const typed=[...el.querySelectorAll('input[id]')].filter(i=>i.value).map(i=>[i.id,i.value]);
    const focus=el.contains(document.activeElement)?document.activeElement.id:'',at=focus?document.activeElement.selectionStart:0;
    const key=d=>(d.closest('article')?.querySelector('b')?.textContent||'')+'|'+(d.querySelector('summary')?.textContent||'');
    const open=new Set([...el.querySelectorAll('details[open]')].map(key));
    el.innerHTML=html;el._html=html;
    el.querySelectorAll('details').forEach(d=>{if(open.has(key(d)))d.open=true;});
    typed.forEach(([i,v])=>{const n=$(i);if(n)n.value=v;});
    if(focus&&$(focus)){$(focus).focus();try{$(focus).setSelectionRange(at,at);}catch(_){}}
  }
  let bootedFor = null;
  let currentUser = null, isAdmin = false, isModerator = false;
  let moderationSettings = null;
  let queuePollTimer = null, queueKnownIds = null, queuePollBusy = false;
  let appealPollTimer = null, appealKnownIds = null, appealPollBusy = false;
  const rpc = async (name, args={}) => { const {data,error}=await client.rpc(name,args); if(error)throw error; return data; };
  function note(message,kind=''){const login=$('loginPanel'),loginNotice=$('loginNotice');const inLogin=login&&!login.classList.contains('hidden');const el=inLogin&&loginNotice?loginNotice:$('notice');if(!el)return;el.textContent=message;el.className='status'+(kind?' '+kind:'');if(el===loginNotice)el.classList.remove('hidden');clearTimeout(note.t);if(kind==='ok'&&el!==loginNotice)note.t=setTimeout(()=>{if(el.textContent===message)el.classList.add('hidden');},4000);}
  function errorText(e){const m=String(e?.message||e||'Ошибка');if(m.includes('invalid_moderation_settings'))return 'Проверь диапазоны: шаг мута 1–60; пороги должны возрастать от средней к критической.';if(m.includes('self_sanction'))return 'Нельзя выдать санкцию самому себе.';if(m.includes('admin_protected'))return 'Администратору нельзя выдать санкцию.';if(m.includes('staff_protected'))return 'Санкцию модератору может выдать только администратор.';if(m.includes('self_revoke'))return 'Нельзя снять санкцию с самого себя — это решает администратор.';if(m.includes('staff_only'))return 'У этого аккаунта нет прав сотрудника модерации.';if(m.includes('admin_ban_only')||m.includes('admin_only'))return 'Это действие доступно только администратору.';if(m.includes('unban_reason_required'))return 'Укажи причину снятия бана (не менее 3 символов).';if(m.includes('not_an_account_ban'))return 'Эта запись не является баном аккаунта.';if(m.includes('admin_role_protected'))return 'Нельзя изменить роль администратора.';if(/invalid login credentials/i.test(m))return 'Неверная почта или пароль.';if(/failed to fetch|networkerror|load failed/i.test(m))return 'Нет связи с сервером. Проверь интернет и нажми «Обновить».';return m;}
  function stopQueuePolling(){clearInterval(queuePollTimer);clearInterval(appealPollTimer);queuePollTimer=null;appealPollTimer=null;queueKnownIds=null;queuePollBusy=false;appealKnownIds=null;appealPollBusy=false;}
  function updateQueueState(rows,notifyNew=false){
    const list=Array.isArray(rows)?rows:[];
    const ids=new Set(list.map(x=>String(x.id)));
    if(notifyNew&&queueKnownIds){
      const added=list.filter(x=>!queueKnownIds.has(String(x.id)));
      if(added.length){const notice=$('queueNewNotice');if(notice){$('queueNewNoticeText').textContent='Поступило новых дел на проверку: '+added.length+'.';notice.hidden=false;}}
    }
    queueKnownIds=ids;
    const count=$('queueCount');if(count){count.textContent=String(list.length);count.hidden=list.length===0;}
    const tab=$('queueTabButton');if(tab)tab.setAttribute('aria-label','Очередь проверки, ожидают: '+list.length);
  }
  async function refreshQueue(){
    if(!isModerator||queuePollBusy||document.visibilityState!=='visible')return;
    queuePollBusy=true;
    try{const rows=await rpc('kapli_mod_admin_queue',{p_status:'pending'});setList('queueList',renderQueue(rows));updateQueueState(rows,true);await refreshAssigned();}
    catch(e){setList('queueList','<p class="small">'+esc(errorText(e))+'</p>');}
    finally{queuePollBusy=false;}
  }
  function startQueuePolling(){clearInterval(queuePollTimer);clearInterval(appealPollTimer);queuePollTimer=setInterval(refreshQueue,10000);appealPollTimer=setInterval(refreshAppeals,10000);}
  function showLoggedOut(){stopQueuePolling();bootedFor=null;currentUser=null;isAdmin=false;isModerator=false;$('loginPanel').classList.remove('hidden');$('appPanel').classList.add('hidden');$('logoutBtn').classList.add('hidden');}
  async function boot(session){
    if(!session?.user){showLoggedOut();return;}
    if(bootedFor===session.user.id)return;   // a refreshed token or a return to the tab is not a new sign-in: keep the open section and the typed text
    stopQueuePolling();bootedFor=session.user.id;
    currentUser=session.user;$('loginPanel').classList.add('hidden');$('appPanel').classList.remove('hidden');$('logoutBtn').classList.remove('hidden');
    $('who').textContent='Вход: '+(currentUser.email||currentUser.id);note('Проверяем роль аккаунта…');
    try{
      const role=await rpc('kapli_mod_my_role');
      isAdmin=role==='admin';isModerator=role==='moderator'||isAdmin;
      $('currentModeratorMark').classList.toggle('hidden',role!=='moderator');
      $('currentAdminMark').classList.toggle('hidden',role!=='admin');
      if(!isModerator)throw new Error('staff_only');
      const data=await rpc('kapli_mod_admin_dashboard');
      $('tabs').classList.remove('hidden');$('stats').classList.remove('hidden');
      $('matchesTab').classList.toggle('hidden',!isAdmin);$('eventsTab').classList.toggle('hidden',!isAdmin);   // the server gives these lists to the administrator only
      $('bansTab').classList.toggle('hidden',!isAdmin);
      $('rolesTab').classList.toggle('hidden',!isAdmin);
      showTab('overview');
      $('sanctionKind').querySelector('option[value="ban"]').hidden=!isAdmin;
      $('sanctionKind').querySelector('option[value="temp_ban"]').hidden=!isAdmin;
      if(!isAdmin&&$('sanctionKind').value!=='mute')$('sanctionKind').value='mute';
      $('minutesWrap').classList.toggle('hidden',$('sanctionKind').value!=='mute');
      $('tempDaysWrap').classList.toggle('hidden',$('sanctionKind').value!=='temp_ban');
      $('who').textContent=(isAdmin?'👑 Администратор':'🛡️ Модератор')+' · '+(currentUser.email||currentUser.id);
      note(isAdmin?'Доступ администратора подтверждён.':'Доступ модератора подтверждён.','ok');
      renderStats(data||{});await loadAll();startQueuePolling();
      const focusMatchId=new URLSearchParams(location.search).get('match_id');
      if(isAdmin&&focusMatchId){
        document.querySelector('[data-tab="matches"]').click();
        await loadMatchEvidence(focusMatchId);
        $('matchEvidenceList').scrollIntoView({behavior:'smooth',block:'start'});
      }
    }catch(e){
      isAdmin=false;isModerator=false;bootedFor=null;$('tabs').classList.add('hidden');$('stats').classList.add('hidden');
      note(errorText(e),'error');
      TABS.forEach(k=>$('tab-'+k).classList.add('hidden'));
    }
  }
  const TABS=['overview','permissions','players','queue','assigned','appeals','events','matches','bans','roles','settings'];
  function showTab(name){
    const btn=document.querySelector('[data-tab="'+name+'"]');
    if(!btn||btn.classList.contains('hidden'))name='overview';
    document.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('active',x.dataset.tab===name));
    TABS.forEach(k=>$('tab-'+k).classList.toggle('hidden',k!==name));
    if(name==='queue')$('queueNewNotice').hidden=true;
    if(name==='appeals')$('appealNewNotice').hidden=true;
    if(name==='bans')loadBannedPlayers();
    const active=document.querySelector('.side button.active');
    if(active&&active.scrollIntoView&&window.matchMedia('(max-width:599px)').matches)active.scrollIntoView({block:'nearest',inline:'center'});
  }
  // Compact card helpers: summary stays visible, everything else goes under «Подробнее».
  const more=(html,label='Подробнее')=>html?'<details class="more"><summary>'+label+'</summary><div class="body">'+html+'</div></details>':'';
  const kv=pairs=>{const rows=pairs.filter(p=>p&&p[1]!==undefined&&p[1]!==null&&p[1]!=='');return rows.length?'<dl class="kv">'+rows.map(([k,v])=>'<dt>'+k+'</dt><dd>'+v+'</dd>').join('')+'</dl>':'';};
  const meta=parts=>'<div class="meta">'+parts.filter(Boolean).map(x=>'<span>'+x+'</span>').join('')+'</div>';
  const quote=text=>text?'<div class="quote">'+esc(text)+'</div>':'';
  function renderStats(d){
    const tiles=[['queue_pending','Жалобы в очереди','queue','var(--orange)'],['appeals_pending','Апелляции','appeals','var(--cyan)'],['events_new','События античита','events','var(--pink)'],['active_mutes','Активные муты','players','var(--gold)'],['active_temp_bans','Временные баны','bans','var(--red)'],['active_bans','Перманентные баны','bans','#c23a59']];
    $('stats').innerHTML=tiles.filter(t=>isAdmin||(t[2]!=='bans'&&t[2]!=='events')).map(([k,t,tab,acc])=>{const n=Number(d[k]||0);return '<button type="button" class="stat'+(n?'':' zero')+'" data-goto="'+tab+'" style="--acc:'+acc+'"><b>'+n.toLocaleString('ru-RU')+'</b><span>'+t+'</span></button>';}).join('');
  }
  const demoInvestigation = {
    caseId:'TEST-DEMO-001', reporter:'Test01', reported:'Test02',
    reason:'Подозрение на нечестное перемещение',
    timeline:[
      {elapsedSeconds:0,stage:'Начало матча',detail:'Оба тестовых аккаунта подключены к серверной комнате.'},
      {elapsedSeconds:42,stage:'Первое столкновение',detail:'Игроки встретились на арене; сервер продолжил расчёт состояния.'},
      {elapsedSeconds:96,stage:'Учебный подозрительный эпизод',detail:'Демо-сигнал для проверки оформления. Это не реальное обнаружение чита и не серверное доказательство.'},
      {elapsedSeconds:163,stage:'Продолжение матча',detail:'После учебного сигнала матч продолжился; итог не менялся автоматически.'},
      {elapsedSeconds:248,stage:'Завершение матча',detail:'Матч завершён по условию режима. Победитель в демонстрационном примере — Test01.'}
    ]
  };
  const duration = seconds => {
    const n=Math.max(0,Math.floor(Number(seconds)||0));
    return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
  };
  function renderDemoInvestigation(){
    return '<article class="item"><div class="item-head"><b>Учебное дело '+esc(demoInvestigation.caseId)+'</b><span class="tag">НЕ РЕАЛЬНЫЕ ДАННЫЕ</span></div>'+
      '<p class="small">Заявитель: <b>Test01</b> · Проверяемый игрок: <b>Test02</b><br>Причина: '+esc(demoInvestigation.reason)+'<br>Матч: учебный · 04:08 · Захват территории</p>'+
      '<p class="severity-reason">Этот макет не создаёт запись в очереди, не отправляет уведомление и не влияет на санкции. Он нужен только для согласования вида карточки.</p>'+
      '<details class="compact-drawer" open><summary>Сводка и хронология учебного матча</summary><div class="drawer-content">'+
      demoInvestigation.timeline.map((item,i)=>'<div class="item"><b>'+duration(item.elapsedSeconds)+' · '+esc(item.stage)+'</b><p class="small">'+esc(item.detail)+'</p>'+(i===2?'<span class="severity-badge severity-medium">Учебный сигнал · не доказательство</span>':'')+'</div>').join('')+
      '<p class="small">Итог учебного матча: победитель Test01. Реальные итоги будут браться только из состояния Cloudflare Durable Object.</p>'+
      '<div class="item"><b>Предпросмотр постановления для Test01</b><p class="small">Обращение TEST-DEMO-001 рассмотрено. По учебным данным недостаточно оснований подтвердить использование запрещённых средств. Санкции не назначены. Это пример текста, а не отправленное системное сообщение.</p></div>'+
      '</div></details></article>';
  }
  function renderMatchEvidence(rows){
    const focusMatchId=new URLSearchParams(location.search).get('match_id');
    const list=Array.isArray(rows)?rows:[];
    const real=list.map(match=>{
      const players=Array.isArray(match.players)?match.players:[];
      const byRole=role=>players.find(p=>p.role===role)?.nickname||'Игрок';
      const result=match.result||{};
      const winner=match.match_mode==='territory'
        ? (result.winner==='host'?byRole('host'):result.winner==='guest'?byRole('guest'):'Ничья')
        : (result.won?'Команда победила':'Матч завершён без победы команды');
      const timeline=Array.isArray(match.timeline)?match.timeline:[];
      const samples=timeline.map((sample,index)=>{
        const people=Array.isArray(sample.players)?sample.players:[];
        const detail=people.map(person=>{
          const pos=person.position?(' · позиция '+Number(person.position.x||0).toFixed(1)+', '+Number(person.position.z||0).toFixed(1)):'';
          return '<li><b>'+esc(person.nickname||'Игрок')+'</b>: масса '+Number(person.mass||0).toLocaleString('ru-RU')+', клеток '+Number(person.cellCount||0)+pos+'</li>';
        }).join('');
        const mode=sample.modeState||{};
        const modeText=match.match_mode==='territory'
          ? 'Доля территории: '+(mode.share==null?'нет данных':(Number(mode.share)*100).toFixed(1)+'%')
          : 'Волна: '+Number(mode.wave||0)+' · боссы: '+Number(mode.team?.bosses||0)+' · боты: '+Number(mode.team?.bots||0);
        return '<div class="item"><b>'+duration(sample.elapsedSeconds)+' · Снимок '+(index+1)+'</b><p class="small">'+esc(modeText)+'</p><ul>'+detail+'</ul></div>';
      }).join('');
      return '<article class="item"><div class="item-head"><b>Матч '+esc(match.match_id)+'</b><span class="tag">СЕРВЕРНЫЕ ДАННЫЕ</span></div>'+
        '<p class="small">'+esc(match.match_mode==='territory'?'Захват территории':'Спина к спине')+' · '+duration(match.duration_seconds)+'<br>'+
        esc(byRole('host'))+' против '+esc(byRole('guest'))+'<br>Начало: '+dt(match.started_at)+' · Окончание: '+dt(match.ended_at)+'<br>Исход: '+esc(winner)+'</p>'+
        '<p class="severity-reason">Источник: Cloudflare Durable Object · '+esc(match.evidence_source||'server_verified')+'. Снимки фиксируют состояние сервера примерно каждые 5 секунд; это контекст матча, а не автоматический вывод о читерстве.</p>'+
        '<details class="compact-drawer"'+(focusMatchId===match.match_id?' open':'')+'><summary>Полный отчёт по этому бою · хронология ('+timeline.length+' снимков)</summary><div class="drawer-content">'+(samples||'<p class="small">Снимки хронологии отсутствуют.</p>')+'</div></details></article>';
    }).join('');
    return renderDemoInvestigation()+(real||'<p class="small">Реальных серверных сводок пока нет. Они появятся после завершения матча в сетевых режимах и успешной записи Worker в Supabase TEST.</p>');
  }
  async function loadMatchEvidence(matchId=null){
    if(!isAdmin)return;

    try{
      const rows=await rpc('kapli_mod_admin_match_evidence',{p_match_id:matchId||null,p_limit:matchId?1:30});
      $('matchEvidenceList').innerHTML=renderMatchEvidence(rows);
    }catch(e){
      $('matchEvidenceList').innerHTML=renderDemoInvestigation()+
        '<p class="status error">Реальные сводки пока недоступны. Проверь применение миграции 033 в Supabase TEST. '+esc(errorText(e))+'</p>';
    }
  }
  function updateAppealState(rows,notifyNew=false){
    const list=Array.isArray(rows)?rows:[];
    const ids=new Set(list.map(x=>String(x.id)));
    if(notifyNew&&appealKnownIds){
      const added=list.filter(x=>!appealKnownIds.has(String(x.id)));
      if(added.length){const box=$('appealNewNotice');if(box){$('appealNewNoticeText').textContent='Поступили новые апелляции: '+added.length+'.';box.hidden=false;}}
    }
    appealKnownIds=ids;
    const count=$('appealsCount');if(count){count.textContent=String(list.length);count.hidden=list.length===0;}
  }
  async function refreshAppeals(){
    if(!isModerator||appealPollBusy||document.visibilityState!=='visible')return;
    appealPollBusy=true;
    try{const rows=await rpc('kapli_mod_staff_appeals',{p_status:'pending'});setList('appealsList',renderAppeals(rows,false));updateAppealState(rows,true);await refreshAssigned();}
    catch(e){setList('appealsList','<p class="small">'+esc(errorText(e))+'</p>');}
    finally{appealPollBusy=false;}
  }
  async function refreshAssigned(){
    if(!isModerator)return;
    try{
      const [queueRows,appealRows]=await Promise.all([rpc('kapli_mod_admin_queue',{p_status:'in_review'}),rpc('kapli_mod_staff_appeals',{p_status:'in_review'})]);
      const mineQueue=(queueRows||[]).filter(x=>x.assigned_to===currentUser.id);
      const mineAppeals=(appealRows||[]).filter(x=>x.assigned_to===currentUser.id);
      setList('assignedQueueList',renderQueue(mineQueue,true));
      setList('assignedAppealsList',renderAppeals(mineAppeals,true));
      const count=mineQueue.length+mineAppeals.length;$('assignedCount').textContent=String(count);$('assignedCount').hidden=count===0;
      $('assignedTabButton').setAttribute('aria-label','В работе у меня: '+count);
    }catch(e){setList('assignedQueueList','<p class="small">'+esc(errorText(e))+'</p>');setList('assignedAppealsList','<p class="small">'+esc(errorText(e))+'</p>');}
  }
  async function loadAll(){
    if(!isModerator)return;
    const jobs=await Promise.allSettled([rpc('kapli_mod_admin_queue',{p_status:'pending'}),rpc('kapli_mod_staff_appeals',{p_status:'pending'}),isAdmin?rpc('kapli_mod_admin_events',{p_status:'new'}):Promise.resolve([]),rpc('kapli_mod_admin_sanctions',{p_user_id:null}),rpc('kapli_mod_admin_dashboard'),rpc('kapli_mod_admin_actions'),rpc('kapli_mod_admin_queue',{p_status:'in_review'}),rpc('kapli_mod_staff_appeals',{p_status:'in_review'})]);
    const [q,a,e,s,d,h,qi,ai]=jobs;
    setList('queueList',q.status==='fulfilled'?renderQueue(q.value):'<p class="small">'+esc(errorText(q.reason))+'</p>');
    if(q.status==='fulfilled')updateQueueState(q.value,true);
    setList('appealsList',a.status==='fulfilled'?renderAppeals(a.value):'<p class="small">'+esc(errorText(a.reason))+'</p>');
    if(a.status==='fulfilled')updateAppealState(a.value,false);
    if(qi.status==='fulfilled'&&ai.status==='fulfilled'){
      const mineQueue=(qi.value||[]).filter(x=>x.assigned_to===currentUser.id),mineAppeals=(ai.value||[]).filter(x=>x.assigned_to===currentUser.id);
      setList('assignedQueueList',renderQueue(mineQueue,true));setList('assignedAppealsList',renderAppeals(mineAppeals,true));
      const count=mineQueue.length+mineAppeals.length;$('assignedCount').textContent=String(count);$('assignedCount').hidden=count===0;
    }else{await refreshAssigned();}
    setList('eventsList',e.status==='fulfilled'?renderEvents(e.value):'<p class="small">'+esc(errorText(e.reason))+'</p>');
    if(isAdmin)await loadMatchEvidence();
    $('sanctionsList').innerHTML=s.status==='fulfilled'?renderSanctions(s.value):'<p class="small">'+esc(errorText(s.reason))+'</p>';
    if(isAdmin)await loadBannedPlayers();
    if(d.status==='fulfilled')renderStats(d.value||{});
    $('actionsList').innerHTML=h.status==='fulfilled'?renderActions(h.value):'<p class="small">'+esc(errorText(h.reason))+'</p>';
    if(isAdmin)await loadModerators();
    await loadSettings();
  }
  async function loadSettings(){
    if(!isModerator)return;
    const box=$('settingsNotice');
    try{
      const data=await rpc('kapli_mod_admin_get_settings');
      moderationSettings=data||{};
      $('settingMuteStep').value=String(data.mute_step_minutes??5);
      $('settingSeverityMedium').value=String(data.severity_medium_min??35);
      $('settingSeverityHigh').value=String(data.severity_high_min??60);
      $('settingSeverityCritical').value=String(data.severity_critical_min??80);
      const editable=!!isAdmin&&data.editable===true;
      ['settingMuteStep','settingSeverityMedium','settingSeverityHigh','settingSeverityCritical'].forEach(id=>$(id).disabled=!editable);
      $('saveSettings').hidden=!editable;
      $('settingsRoleHint').textContent=editable?'Вы вошли как администратор — редактирование доступно.':'Режим просмотра: изменять настройки может только администратор.';
      $('settingsAudit').innerHTML=editable&&Array.isArray(data.audit)&&data.audit.length?data.audit.map(a=>'<article class="item"><b>Изменение #'+esc(a.id)+'</b><p class="small">'+dt(a.created_at)+'</p><div class="evidence">До: '+esc(JSON.stringify(a.settings_before||{},null,2))+'\nПосле: '+esc(JSON.stringify(a.settings_after||{},null,2))+'</div></article>').join(''):(editable?'Записей об изменениях пока нет.':'Журнал изменений виден только администратору.');
      box.textContent='Настройки загружены. Последнее изменение: '+dt(data.updated_at)+'.';box.className='status ok';
    }catch(e){
      moderationSettings=null;
      box.textContent='Не удалось загрузить настройки. Проверь, что миграция 025 применена в Supabase TEST. '+errorText(e);box.className='status error';
      $('saveSettings').hidden=true;
      $('settingsAudit').textContent='История пока недоступна.';
    }
  }
  async function saveSettings(){
    if(!isAdmin){note('Изменять настройки может только администратор.','error');return;}
    const values={
      p_mute_step_minutes:Number($('settingMuteStep').value),
      p_severity_medium_min:Number($('settingSeverityMedium').value),
      p_severity_high_min:Number($('settingSeverityHigh').value),
      p_severity_critical_min:Number($('settingSeverityCritical').value)
    };
    if(Object.values(values).some(v=>!Number.isInteger(v))||values.p_mute_step_minutes<1||values.p_mute_step_minutes>60||values.p_severity_medium_min<1||values.p_severity_medium_min>=values.p_severity_high_min||values.p_severity_high_min>=values.p_severity_critical_min||values.p_severity_critical_min>100){
      $('settingsNotice').textContent='Проверь значения: шаг 1–60 минут, пороги должны возрастать и не превышать 100.';$('settingsNotice').className='status error';return;
    }
    if(!confirm('Сохранить новые настройки модерации? Очередь дел будет пересчитана, действующие санкции не изменятся.'))return;
    $('saveSettings').disabled=true;
    try{await rpc('kapli_mod_admin_update_settings',values);note('Настройки сохранены, очередь пересчитана.','ok');await loadSettings();await refreshQueue();}
    catch(e){$('settingsNotice').textContent=errorText(e);$('settingsNotice').className='status error';note(errorText(e),'error');}
    finally{$('saveSettings').disabled=false;}
  }
  function renderQueue(rows,assignedMode=false){
    if(!rows?.length)return '<p class="small">'+(assignedMode?'У вас пока нет обращений, принятых в работу.':'Очередь пока пуста. Новые обращения будут автоматически появляться здесь.')+'</p>';
    return rows.map(x=>{
      const reviewCase=x.evidence?.case_type==='ambiguous_message_review';
      const chatReport=x.category==='chat_report'||x.evidence?.case_type==='public_chat_report';
      const matchReport=x.evidence?.case_type==='match_player_report';
      const title=reviewCase?'Спорное сообщение · проверка контекста':chatReport?'Жалоба на публичный чат':matchReport?'Жалоба на соперника после матча':nice(x.category);
      const level=String(x.severity_level||'low');
      const label=x.severity_label||'Низкая';
      const score=Number(x.severity_score||0);
      const reason=x.severity_reason||'Оценка появится после применения миграции 024.';
      const ev=x.evidence||{};
      const reportReasons=Array.isArray(ev.report_reasons)?ev.report_reasons:[];
      const reasonLabels={insult:'Оскорбление или унижение',threats:'Угрозы или травля',spam:'Спам или флуд',inappropriate:'Неприемлемый контент',advertising:'Реклама или мошенничество',cheating:'Подозрение на читы или нечестную игру',harassment:'Преследование или токсичное поведение',other:'Другая причина'};
      const reportReasonsHtml=reportReasons.length?'<div class="evidence"><b>Причины жалоб ('+reportReasons.length+'):</b><br>'+reportReasons.map(r=>'<b>'+esc(reasonLabels[r.reason_category]||r.reason_category||'Другая причина')+'</b> · '+esc(r.reporter_nickname||'Игрок')+(r.reason_details?'<br><span>'+esc(r.reason_details)+'</span>':'')+'<br><span class="small">'+dt(r.reported_at)+'</span>').join('<br><br>')+'</div>':chatReport?'<div class="evidence"><b>Причина жалобы:</b> '+esc(ev.report_reason||'Не указана')+'<br><span class="small">Отправил: '+esc(ev.first_reporter_nickname||'Игрок')+'</span></div>':'';
      const chatMessageHtml=chatReport?'<div class="evidence"><b>Сообщение, на которое пожаловались:</b><br>'+esc(ev.message_body||'Текст сообщения не сохранён')+'<br><span class="small">Автор: '+esc(ev.message_nickname||x.reported_nickname||'—')+' · Сообщение #'+esc(ev.message_id||x.source_id||'—')+' · '+dt(ev.message_created_at)+'</span></div>':'';
      const matchReportHtml=matchReport?kv([['Участники',esc(ev.reporter_nickname||'Заявитель')+' → '+esc(ev.reported_nickname||x.reported_nickname||'Игрок')],['Режим',esc(ev.match_mode||'—')],['Матч','<span class="mono">'+esc(ev.match_id||'—')+'</span>'],['Дата матча',dt(ev.match_created_at)],['Причина',esc(reasonLabels[ev.reason_category]||ev.reason_label||'Другая причина')],['Пояснение',ev.reason_details?esc(ev.reason_details):''],['Итог по серверу',esc(ev.match_result?.winner||ev.match_result?.reason||'Запись результата матча')]])+'<p class="small">Участие обоих игроков проверено по серверному журналу. Жалоба — заявление игрока, а не установленное нарушение.</p>'+(isAdmin?'<p><a href="./?match_id='+encodeURIComponent(ev.match_id||'')+'#tab-matches" target="_blank" rel="noopener">🎮 Полный серверный отчёт по этому бою ↗</a></p>':'<p class="small">Полный серверный отчёт доступен администратору.</p>'):'';
      const technicalEvidenceHtml=!chatReport&&!matchReport?'<details class="evidence"><summary>Технические данные</summary><pre style="white-space:pre-wrap;overflow-wrap:anywhere;margin:6px 0 0">'+esc(JSON.stringify(ev,null,2))+'</pre></details>':'';
      const preview=chatReport?ev.message_body:matchReport?((reasonLabels[ev.reason_category]||ev.reason_label||'Жалоба')+(ev.reason_details?' — '+ev.reason_details:'')):(ev.body||ev.message_body||ev.body_snapshot||'');
      const reportsCount=chatReport?Number(ev.report_count||reportReasons.length||1):0;
      const assignmentInfo=assignedMode?'<span>📂 <b>'+esc(x.assigned_nickname||'Сотрудник')+'</b> · с '+dt(x.assigned_at)+'</span>':'';
      const details=kv([['UUID','<span class="mono">'+esc(x.reported_user_id||'—')+'</span>'],['Источник',esc(nice(x.source))+(x.source_id?' #'+esc(x.source_id):'')],['Оценка',esc(reason)],['Приоритет',esc(nice(x.priority))+' · оценка не является выводом о виновности']])+chatMessageHtml+matchReportHtml+reportReasonsHtml+technicalEvidenceHtml;
      const actions=assignedMode?'<div class="actions"><button class="good sm" data-action="queue-resolve" data-id="'+x.id+'">✓ Решено</button><button class="warn sm" data-action="queue-dismiss" data-id="'+x.id+'">✕ Отклонить</button></div>':'<div class="actions"><button class="primary sm" data-action="queue-review" data-id="'+x.id+'">Взять в работу</button></div>';
      return '<article class="item case sev-'+esc(level)+'"><div class="item-head"><b>#'+x.id+' · '+esc(title)+'</b><span class="pills"><span class="severity-badge severity-'+esc(level)+'">'+esc(label)+' · '+score+'</span><span class="tag">'+esc(nice(x.status))+'</span></span></div>'+
        meta(['👤 <b>'+esc(x.reported_nickname||'профиль не найден')+'</b>','🕘 '+dt(x.created_at),reportsCount>1?'⚑ жалоб: '+reportsCount:'',assignmentInfo])+quote(preview)+more(details)+actions+'</article>';
    }).join('');
  }
  function renderAppeals(rows,assignedMode=false){
    if(!rows?.length)return '<p class="small">'+(assignedMode?'У вас пока нет апелляций в работе.':'Новых апелляций нет.')+'</p>';
    return rows.map(x=>{
      const banAppeal=x.sanction_kind==='temp_ban'||x.sanction_kind==='ban';
      const accept=(!banAppeal||isAdmin)?'<button class="good" data-action="appeal-accept" data-id="'+x.id+'">✓ Удовлетворить</button>':'';
      const appealActions=assignedMode?'<div class="actions"><input id="appeal-note-'+x.id+'" maxlength="1000" placeholder="Комментарий к решению (необязательно)">'+accept.replace('class="good"','class="good sm"')+'<button class="warn sm" data-action="appeal-reject" data-id="'+x.id+'">Отклонить</button></div>':'<div class="actions"><button class="primary sm" data-action="appeal-review" data-id="'+x.id+'">Взять в работу</button></div>';
      const evidence=Array.isArray(x.evidence)?x.evidence:[];
      const issuer=x.issuer_role==='arbiter'?'⚖️ Арбитр чата':x.issuer_nickname?((x.issuer_role==='admin'?'👑 Администратор':x.issuer_role==='moderator'?'🛡️ Модератор':'Сотрудник')+' · '+x.issuer_nickname):x.sanction_source==='automatic'?'⚖️ Арбитр чата':x.sanction_source==='system'?'Система':'Автор не указан в записи';
      const evidenceHtml=evidence.length?'<div class="evidence"><b>Текст нарушения:</b><br>'+evidence.map(ev=>'['+esc(nice(ev.violation_type))+'] '+dt(ev.created_at)+' · '+esc(nice(ev.source))+'<br>'+esc(ev.body_snapshot||'Текст сообщения пуст')).join('<br><br>')+'</div>':'<div class="evidence">Исходный текст сообщения не сохранён для этой санкции.</div>';
      const assignmentInfo=assignedMode?'<span>📂 <b>'+esc(x.assigned_nickname||'Сотрудник')+'</b> · с '+dt(x.assigned_at)+'</span>':'';
      const details=kv([['UUID','<span class="mono">'+esc(x.user_id)+'</span>'],['Причина санкции',esc(x.sanction_reason||'—')],['Кто выдал',esc(issuer)],['Источник',esc(nice(x.sanction_source))],['Срок',x.ends_at?'до '+dt(x.ends_at):'бессрочно'],['Подана',dt(x.created_at)]])+evidenceHtml+(banAppeal&&!isAdmin?'<p class="small">Удовлетворить апелляцию по бану может только администратор.</p>':'');
      return '<article class="item case'+(banAppeal?' sev-high':' sev-medium')+'"><div class="item-head"><b>Апелляция #'+x.id+' · '+esc(nice(x.sanction_kind))+'</b><span class="pills"><span class="tag">санкция #'+x.sanction_id+'</span><span class="tag">'+esc(nice(x.status))+'</span></span></div>'+
        meta(['👤 <b>'+esc(x.nickname||'Игрок')+'</b>','⚖️ '+esc(x.sanction_reason||'—'),x.ends_at?'⏳ до '+dt(x.ends_at):'⏳ бессрочно',assignmentInfo])+quote(x.body)+more(details)+appealActions+'</article>';
    }).join('');
  }
  function renderEvents(rows){
    if(!rows?.length)return '<p class="small">Новых дел по подозрительным игровым событиям нет.</p>';
    const eventLabels={impossible_move:'Подозрение на невозможное перемещение',cooldown_abuse:'Подозрение на обход перезарядки',resource_anomaly:'Аномалия игровых ресурсов',result_anomaly:'Аномалия результата матча',request_tampering:'Аномалия игровых запросов',repeated_anomaly:'Повторяющиеся аномалии',other:'Другое подозрение'};
    const sourceLabel=x=>x.server_verified===true&&x.evidence_source==='server_verified'?'Подтверждённый источник: сервер матча':'Сигнал клиента · не является серверным доказательством';
    return rows.map(x=>{
      const ev=x.evidence&&typeof x.evidence==='object'?x.evidence:{};
      const samples=Array.isArray(ev.samples)?ev.samples:[];
      const signals=ev.signals&&typeof ev.signals==='object'?ev.signals:{};
      const sampleHtml=samples.slice(-12).map(s=>'<div class="small" style="padding:6px 0;border-bottom:1px solid var(--line,rgba(128,128,128,.18))"><b>Такт '+esc(s.tick??'—')+'</b> · '+esc(s.elapsed_ms??'—')+' мс · масса '+esc(s.mass??'—')+' · клеток '+esc(s.cell_count??'—')+' · скорость '+esc(s.max_cell_speed??'—')+'</div>').join('');
      const signalHtml=Object.keys(signals).length?'<div class="evidence"><b>Сигналы сервера</b><br>'+Object.entries(signals).map(([k,v])=>'<span>'+esc(k.replaceAll('_',' '))+': <b>'+esc(v)+'</b></span>').join('<br>')+'</div>':'';
      const sampleBlock=samples.length?'<div class="evidence"><b>Серверная хронология ('+samples.length+' точек)</b>'+sampleHtml+(samples.length>12?'<p class="small">Показаны последние 12 точек. Полная последовательность сохранена в доказательствах.</p>':'')+'</div>':'';
      const clientBlock=x.server_verified===true?'':'<div class="evidence">Данные поступили от клиента. Их можно использовать только как повод для проверки; координаты, скорость и описание не подтверждены сервером.</div>';
      const tech='<details class="evidence"><summary>Технические данные записи</summary><pre style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(JSON.stringify(ev,null,2))+'</pre></details>';
      const verified=x.server_verified===true&&x.evidence_source==='server_verified';
      const details=kv([['UUID','<span class="mono">'+esc(x.user_id)+'</span>'],['Матч','<span class="mono">'+esc(x.match_id||'—')+'</span>'],['Режим',esc(nice(x.match_mode)||'—')],['Причина формирования',ev.trigger?.reason?esc(ev.trigger.reason):'']])+signalHtml+sampleBlock+clientBlock+tech;
      return '<article class="item case '+(verified?'sev-high':'sev-low')+'"><div class="item-head"><b>Дело #'+esc(x.id)+' · '+esc(eventLabels[x.event_type]||nice(x.event_type))+'</b><span class="pills"><span class="'+(verified?'tag good':'tag')+'">'+(verified?'✓ сервер':'сигнал клиента')+'</span><span class="tag">'+esc(nice(x.review_status))+'</span></span></div>'+
        meta(['👤 <b>'+esc(x.nickname||'Игрок')+'</b>','🕘 '+dt(x.created_at),verified?'':esc(sourceLabel(x))])+quote(ev.summary||ev.description||'Сервер сохранил событие для ручной проверки.')+more(details)+
        '<div class="actions"><input id="event-note-'+x.id+'" maxlength="1000" placeholder="Заметка: что проверено, какой вывод"><button class="sm" data-action="event-review" data-id="'+x.id+'">На проверку</button><button class="good sm" data-action="event-clear" data-id="'+x.id+'">Не подтвердилось</button><button class="warn sm" data-action="event-confirm" data-id="'+x.id+'">Подтвердилось</button></div><p class="small">Подтверждение не выдаёт санкцию автоматически — её назначают отдельно.</p></article>';
    }).join('');
  }
  function renderSanctions(rows){
    if(!rows?.length)return '<p class="small">Санкций пока нет.</p>';
    return rows.map(x=>{
      const issuer=x.issuer_role==='arbiter'?'⚖️ Арбитр чата':(x.issuer_nickname?'Выдал: '+(x.issuer_role==='admin'?'👑 ':x.issuer_role==='moderator'?'🛡️ ':'')+esc(x.issuer_nickname):x.source==='admin'?'Сотрудник':'Система');
      const active=!x.revoked_at&&(x.kind==='ban'||new Date(x.ends_at)>new Date());
      const status=x.revoked_at?'Снята':x.kind==='ban'?'Без срока':active?'Активна':'Истекла';
      const evidence=Array.isArray(x.evidence)?x.evidence:[];
      const evidenceHtml=evidence.length?'<div class="evidence">'+evidence.map(ev=>'['+esc(nice(ev.violation_type))+'] '+dt(ev.created_at)+' · '+esc(nice(ev.source))+'\n'+esc(ev.body_snapshot||'Текст отсутствует')).join('\n\n')+'</div>':(x.source==='automatic'?'<div class="evidence">Доказательство не сохранено для этой старой санкции.</div>':'');
      const canRevoke=active&&x.kind==='mute';
      return '<article class="item case '+(active?(x.kind==='mute'?'sev-medium':'sev-critical'):'sev-low')+'"><div class="item-head"><b>#'+x.id+' · '+esc(nice(x.kind))+' · '+esc(x.nickname||x.user_id)+'</b><span class="pills"><span class="tag'+(active?' bad':'')+'">'+status+'</span></span></div>'+
        meta(['⚖️ '+esc(x.reason),issuer,'🕘 '+dt(x.created_at),x.kind==='ban'?'':'⏳ до '+dt(x.ends_at)])+more(kv([['UUID','<span class="mono">'+esc(x.user_id)+'</span>'],['Причина снятия',x.revoke_reason?esc(x.revoke_reason):'']])+evidenceHtml)+(canRevoke?'<div class="actions"><button class="warn sm" data-action="sanction-revoke" data-id="'+x.id+'">Снять санкцию</button></div>':'')+'</article>';
    }).join('');
  }
  function renderBannedPlayers(rows){
    if(!rows?.length)return '<p class="small">Банов пока нет.</p>';
    return rows.map(x=>{
      const permanent=x.kind==='ban';
      const revoked=!!x.revoked_at;
      const expiry=x.ends_at?dt(x.ends_at):'—';
      const active=!revoked&&(permanent||(x.ends_at&&new Date(x.ends_at)>new Date()));
      const status=revoked?'Снят досрочно':permanent?'Пожизненный бан':active?'Активен':'Срок истёк';
      const issuerRole=x.issuer_role==='admin'?'👑 Администратор':x.issuer_role==='moderator'?'🛡️ Модератор':x.issuer_role==='arbiter'?'⚖️ Арбитр чата':x.issuer_role==='system'?'Система':'Сотрудник';
      const issuer=issuerRole+(x.issuer_nickname?' · '+esc(x.issuer_nickname):'');
      const expiryLine=revoked?(permanent?'Пожизненный бан · снят досрочно':'Бан снят досрочно; первоначальный срок до: '+expiry):permanent?'Разблокировка: не предусмотрена (пожизненный бан)':(active?'Разблокировка: ':'Срок закончился: ')+expiry;
      const revokeInfo=revoked?'<div class="evidence">Снят: '+dt(x.revoked_at)+'<br>Кем снят: '+esc((x.revoked_by_role==='admin'?'👑 Администратор':x.revoked_by_role==='moderator'?'🛡️ Модератор':'Сотрудник')+(x.revoked_by_nickname?' · '+x.revoked_by_nickname:''))+'<br>Причина снятия: '+esc(x.revoke_reason||'Не указана')+'</div>':'';
      return '<article class="item case '+(active?'sev-critical':'sev-low')+'"><div class="item-head"><b>#'+x.id+' · '+esc(x.nickname||x.user_id)+'</b><span class="pills"><span class="tag'+(permanent?' bad':'')+'">'+(permanent?'Пожизненный':'Временный')+'</span><span class="tag'+(active?' bad':'')+'">'+status+'</span></span></div>'+
        meta(['⚖️ '+esc(x.reason||'—'),issuer,'🕘 '+dt(x.created_at)])+'<p class="small">'+expiryLine+'</p>'+more(kv([['UUID','<span class="mono">'+esc(x.user_id)+'</span>']])+revokeInfo)+(active?'<div class="actions"><button class="warn sm" data-action="ban-revoke" data-id="'+x.id+'">Снять бан</button></div>':'')+'</article>';
    }).join('');
  }
  async function loadBannedPlayers(){
    if(!isAdmin)return;
    const box=$('bannedPlayersList');if(!box)return;
    box.innerHTML='<p class="small">Загружаем список банов…</p>';
    try{const rows=await rpc('kapli_mod_admin_banned_players');box.innerHTML=renderBannedPlayers(rows);}
    catch(e){box.innerHTML='<p class="small">'+esc(errorText(e))+'</p>';}
  }
  function renderActions(rows){
    if(!rows?.length)return '<p class="small">Журнал пока пуст.</p>';
    return rows.map(x=>'<article class="item"><b style="font-size:.86rem">#'+x.id+' · '+(x.action==='sanction_issued'?'Выдана санкция':x.action==='sanction_revoked'?'Санкция снята':x.action==='automatic_mute_issued'?'Арбитр: мут выдан / продлён':'Апелляция удовлетворена')+' · '+esc(nice(x.sanction_kind))+'</b><p class="small">Игрок: '+esc(x.target_nickname||x.target_user_id||'—')+' · Сотрудник: '+(x.actor_role==='admin'?'👑 Администратор':x.actor_role==='arbiter'?'⚖️ Арбитр чата':'🛡️ Модератор')+' '+esc(x.actor_nickname||'')+'<br>'+dt(x.created_at)+' · '+esc(x.reason||'Без комментария')+'</p></article>').join('');
  }
  async function searchPlayers(){
    const q=$('playerQuery').value.trim();if(q.length<2){$('playerResults').innerHTML='<p class="small">Введи минимум 2 символа.</p>';return;}
    $('searchBtn').disabled=true;
    try{const rows=await rpc('kapli_mod_admin_find_players',{p_query:q});$('playerResults').innerHTML=rows?.length?rows.map(x=>'<article class="item"><div class="item-head"><b>👤 '+esc(x.nickname)+'</b><span class="pills"><span class="tag">ID '+esc(x.public_id)+'</span><button class="sm" data-action="choose-player" data-uid="'+esc(x.user_id)+'">Выбрать</button></span></div>'+meta(['<span class="mono">'+esc(x.user_id)+'</span>','создан '+dt(x.created_at)])+'</article>').join(''):'<p class="small">Игрок не найден.</p>';}
    catch(e){$('playerResults').innerHTML='<p class="small">'+esc(errorText(e))+'</p>';}
    finally{$('searchBtn').disabled=false;}
  }
  async function applySanction(){
    const uid=$('targetId').value.trim(),kind=$('sanctionKind').value,reason=$('reason').value.trim();
    const minutes=Number($('minutes').value),days=Number($('tempDays').value);
    if(!uid||!reason){note('Укажи UUID игрока и причину санкции.','error');return;}
    if(kind!=='mute'&&!isAdmin){note('Временный и перманентный бан может выдавать только администратор.','error');return;}
    if(!isModerator){note('Недостаточно прав для выдачи санкции.','error');return;}
    if(kind==='mute'&&(!Number.isInteger(minutes)||minutes<1||minutes>43200)){note('Длительность мута должна быть от 1 до 43 200 минут.','error');return;}
    if(kind==='temp_ban'&&(!Number.isInteger(days)||days<1||days>7)){note('Срок временного бана — от 1 до 7 дней.','error');return;}
    const duration=kind==='mute'?minutes+' минут':kind==='temp_ban'?days+' дн.':'без срока';
    const label=kind==='mute'?'мут':kind==='temp_ban'?'временный бан':'перманентный бан';
    if(!confirm('Выдать '+label+' ('+duration+') этому аккаунту?'))return;
    $('applySanction').disabled=true;
    try{await rpc('kapli_mod_admin_set_sanction',{p_user_id:uid,p_kind:kind,p_minutes:kind==='ban'?null:kind==='temp_ban'?days*1440:minutes,p_reason:reason});note('Санкция выдана.','ok');await loadAll();}
    catch(e){note(errorText(e),'error');}
    finally{$('applySanction').disabled=false;}
  }
  async function action(button){
    const id=Number(button.dataset.id),act=button.dataset.action;button.disabled=true;
    try{
      if(act==='choose-player'){$('targetId').value=button.dataset.uid;note('Игрок выбран. Теперь можно выдать санкцию.','ok');return;}
      if(act==='choose-role-player'){$('roleUserId').value=button.dataset.uid;$('roleSelected').textContent='Выбран: '+button.dataset.nick+' · UUID: '+button.dataset.uid;note('Игрок выбран для управления ролью.','ok');return;}
      if(act==='role-revoke'){const uid=button.dataset.uid;if(!confirm('Снять роль модератора у этого игрока?'))return;await rpc('kapli_mod_admin_set_moderator',{p_user_id:uid,p_on:false});note('Роль модератора снята.','ok');await loadModerators();return;}
      if(act==='sanction-revoke'){const reason=prompt('Причина снятия санкции (необязательно):','');if(reason===null)return;await rpc('kapli_mod_admin_revoke_sanction',{p_sanction_id:id,p_reason:reason});}
      if(act==='ban-revoke'){if(!isAdmin){note('Снимать баны может только администратор.','error');return;}const reason=prompt('Обязательно укажи причину снятия бана (от 3 до 500 символов):','');if(reason===null)return;const cleanReason=reason.trim();if(cleanReason.length<3||cleanReason.length>500){note('Причина снятия должна содержать от 3 до 500 символов.','error');return;}if(!confirm('Снять этот бан досрочно и сохранить указанную причину?'))return;const ok=await rpc('kapli_mod_admin_revoke_ban',{p_sanction_id:id,p_reason:cleanReason});if(ok===false){note('Бан уже снят или срок блокировки истёк. Список обновлён.','error');await loadAll();return;}}
      if(act==='queue-review'){const ok=await rpc('kapli_mod_admin_resolve_queue',{p_queue_id:id,p_status:'in_review',p_note:''});if(ok===false){note('Обращение уже принято другим сотрудником. Обнови список.','error');await loadAll();return;}note('Жалоба принята в работу. Заявителю отправлено уведомление Арбитра Суда.','ok');await loadAll();return;}
      if(act==='queue-resolve'||act==='queue-dismiss'){const status=act==='queue-resolve'?'resolved':'dismissed';const noteText=prompt('Комментарий к решению (необязательно):','');if(noteText===null)return;const ok=await rpc('kapli_mod_admin_resolve_queue',{p_queue_id:id,p_status:status,p_note:noteText});if(ok===false){note('Решение не сохранено: дело уже закрыто или его ведёт другой сотрудник. Список обновлён.','error');await loadAll();return;}}
      if(act==='appeal-review'){const ok=await rpc('kapli_mod_admin_claim_appeal',{p_appeal_id:id});if(ok===false){note('Апелляция уже принята другим сотрудником. Обнови список.','error');await loadAll();return;}note('Апелляция принята в работу. Заявителю отправлено уведомление Арбитра Суда.','ok');await loadAll();return;}
      if(act==='appeal-accept'||act==='appeal-reject'){const noteText=$('appeal-note-'+id)?.value||'';await rpc('kapli_mod_admin_review_appeal',{p_appeal_id:id,p_decision:act==='appeal-accept'?'accepted':'rejected',p_note:noteText}).then(async ok=>{if(ok===false)throw new Error('Решение не сохранено: апелляция уже рассмотрена или её ведёт другой сотрудник. Нажми «Обновить».');});}
      if(act==='event-review'||act==='event-clear'||act==='event-confirm'){const noteText=$('event-note-'+id)?.value||'';const status=act==='event-review'?'reviewing':act==='event-clear'?'cleared':'confirmed';await rpc('kapli_mod_admin_review_event',{p_event_id:id,p_status:status,p_note:noteText});}
      note('Изменения сохранены.','ok');await loadAll();
    }catch(e){note(errorText(e),'error');}
    finally{button.disabled=false;}
  }
  function renderModerators(rows){
    if(!rows?.length)return '<p class="small">Назначенных модераторов пока нет.</p>';
    return rows.map(x=>'<article class="item"><div class="item-head"><b>🛡️ '+esc(x.nickname||'Игрок без профиля')+'</b><span class="pills"><button class="warn sm" data-action="role-revoke" data-uid="'+esc(x.user_id)+'">Снять права</button></span></div>'+meta(['<span class="mono">'+esc(x.user_id)+'</span>','назначен '+dt(x.granted_at)])+'</article>').join('');
  }
  async function searchRolePlayers(){
    const q=$('roleSearch').value.trim();
    if(q.length<2){$('roleSearchResults').innerHTML='<p class="small">Введи минимум 2 символа ника.</p>';return;}
    $('roleSearchBtn').disabled=true;
    try{
      const rows=await rpc('kapli_mod_admin_find_players',{p_query:q});
      $('roleSearchResults').innerHTML=rows?.length?rows.map(x=>'<article class="item"><div class="item-head"><b>👤 '+esc(x.nickname)+'</b><span class="pills"><span class="tag">ID '+esc(x.public_id)+'</span><button class="sm" data-action="choose-role-player" data-uid="'+esc(x.user_id)+'" data-nick="'+esc(x.nickname)+'">Выбрать</button></span></div>'+meta(['<span class="mono">'+esc(x.user_id)+'</span>'])+'</article>').join(''):'<p class="small">Игрок не найден.</p>';
    }catch(e){$('roleSearchResults').innerHTML='<p class="small">'+esc(errorText(e))+'</p>';}
    finally{$('roleSearchBtn').disabled=false;}
  }
  async function loadModerators(){
    if(!isAdmin)return;
    try{$('moderatorsList').innerHTML=renderModerators(await rpc('kapli_mod_admin_list_moderators'));}
    catch(e){$('moderatorsList').innerHTML='<p class="small">'+esc(errorText(e))+'</p>';}
  }
  async function setModerator(on){
    if(!isAdmin){note('Назначать модераторов может только администратор.','error');return;}
    const uid=$('roleUserId').value.trim();
    if(!uid){note('Введи UUID аккаунта.','error');return;}
    const b=on?$('grantModerator'):$('revokeModerator');b.disabled=true;
    try{await rpc('kapli_mod_admin_set_moderator',{p_user_id:uid,p_on:on});note(on?'Модератор назначен.':'Роль модератора снята.','ok');await loadModerators();}
    catch(e){note(errorText(e),'error');}
    finally{b.disabled=false;}
  }
  $('loginForm').addEventListener('submit',async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;note('Входим…');try{const {data,error}=await client.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value});if(error)throw error;await boot(data.session);}catch(err){note(errorText(err),'error');}finally{b.disabled=false;}});
  $('logoutBtn').addEventListener('click',async()=>{await client.auth.signOut({scope:'local'});showLoggedOut();});
  $('refreshBtn').addEventListener('click',async()=>{if(!isModerator){const {data}=await client.auth.getSession();await boot(data.session);return;}try{const d=await rpc('kapli_mod_admin_dashboard');renderStats(d);await loadAll();note('Данные обновлены.','ok');}catch(e){note(errorText(e),'error');}});
  $('queueOpenBtn').addEventListener('click',()=>{ $('queueNewNotice').hidden=true; $('queueTabButton').click(); });
  $('appealOpenBtn').addEventListener('click',()=>{ $('appealNewNotice').hidden=true; document.querySelector('[data-tab="appeals"]').click(); });
  $('searchBtn').addEventListener('click',searchPlayers);
  $('playerQuery').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();searchPlayers();}});
  $('applySanction').addEventListener('click',applySanction);
  $('roleSearchBtn').addEventListener('click',searchRolePlayers);
  $('roleSearch').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();searchRolePlayers();}});
  $('saveSettings').addEventListener('click',saveSettings);
  $('grantModerator').addEventListener('click',()=>setModerator(true));
  $('revokeModerator').addEventListener('click',()=>setModerator(false));
  $('sanctionKind').addEventListener('change',()=>{const k=$('sanctionKind').value;$('minutesWrap').classList.toggle('hidden',k!=='mute');$('tempDaysWrap').classList.toggle('hidden',k!=='temp_ban');});
  $('refreshBansBtn').addEventListener('click',loadBannedPlayers);
  $('tabs').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(!b||b.classList.contains('hidden'))return;showTab(b.dataset.tab);if(window.scrollY>60)window.scrollTo({top:0,behavior:'smooth'});});
  document.addEventListener('click',e=>{const g=e.target.closest('[data-goto]');if(g)showTab(g.dataset.goto);});
  document.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(b)action(b);});
  client.auth.getSession().then(({data})=>boot(data.session)).catch(()=>showLoggedOut());
  client.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_OUT')showLoggedOut();else if(session)setTimeout(()=>boot(session),0);});
  // the panel is an app of its own: offline shell and «Установить»
  if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
  let installEvent=null;
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;$('installBtn').classList.remove('hidden');});
  $('installBtn').addEventListener('click',async()=>{if(!installEvent)return;installEvent.prompt();await installEvent.userChoice;installEvent=null;$('installBtn').classList.add('hidden');});
  addEventListener('appinstalled',()=>$('installBtn').classList.add('hidden'));
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&isModerator&&queuePollTimer){refreshQueue();refreshAppeals();}});
})();