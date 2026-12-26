# Отложено: сделать за компьютером

Записано 22.12.2026. Всё ниже — только для **TEST** Supabase (проект `kccwtpveezsrgwfnflhf`), SQL запускает владелец в SQL Editor. Боевую базу не трогать.

Что уже запущено и что менять при переносе в боевую: `sql/README.md`.

## 1. Проверка: что уже применено

Запрос ничего не меняет. Результат (таблицу) прислать Claude, дальше идти по нему.

```sql
-- Kapli-3D TEST: что уже применено. ТОЛЬКО ЧТЕНИЕ.
select 'кошелёк (12)'               as obj, to_regclass('public.kapli_wallet') is not null as ok
union all select 'кошелёк: функция синхронизации', exists(select 1 from pg_proc where proname='kapli_wallet_sync')
union all select 'инвентарь (039)',      to_regclass('public.kapli_inventory') is not null
union all select 'каталог (040)',        to_regclass('public.kapli_catalog') is not null
union all select 'review_phrases (019)', to_regclass('public.kapli_review_phrases') is not null
union all select 'server_evidence (032)', exists(select 1 from pg_proc where proname='kapli_mod_submit_server_evidence')
union all select 'match_evidence (033)', to_regclass('public.kapli_match_evidence') is not null
union all select 'match_reports (034)',  to_regclass('public.kapli_match_player_reports') is not null
union all select 'claim_appeal (036)',   exists(select 1 from pg_proc where proname='kapli_mod_admin_claim_appeal')
union all select 'banned_players (037)', exists(select 1 from pg_proc where proname='kapli_mod_admin_banned_players')
union all select 'защита сотрудников (038)', exists(select 1 from pg_proc where proname='kapli_mod_sanction_self_revoke_guard')
union all select 'потолок мута (041)',   exists(select 1 from pg_proc where proname='kapli_mod_mute_limit_guard')
union all select 'статистика (042)',     exists(select 1 from pg_proc where proname='kapli_mod_admin_stats')
union all select 'мут администратора (043)', exists(select 1 from pg_proc where proname='kapli_mod_admin_mute_guard')
union all select 'передача дел (044)',  exists(select 1 from pg_proc where proname='kapli_mod_admin_release_case')
union all select 'заметки (045)',       exists(select 1 from pg_proc where proname='kapli_mod_admin_add_note')
union all select 'уведомления (046)',   exists(select 1 from pg_proc where proname='kapli_mod_push_subscribe')
union all select 'жалобы из лички (047)', exists(select 1 from pg_proc where proname='kapli_mod_queue_dm_report')
union all select 'сроки хранения (048)', exists(select 1 from pg_proc where proname='kapli_privacy_cleanup')
union all select 'политика 1.1 (049)',  coalesce((select prosrc like '%''1.1''%' from pg_proc where proname='kapli_has_privacy_consent'), false)
union all select 'метка телефона (050)', exists(select 1 from pg_proc where proname='kapli_device_seen')
union all select 'Хранитель аккаунтов (051)', exists(select 1 from pg_proc where proname='kapli_recover_state')
union all select 'обращения в поддержку (052)', exists(select 1 from pg_proc where proname='kapli_support_list')
union all select 'компенсация монетами (053)', exists(select 1 from pg_proc where proname='kapli_coins_admin_give')
union all select 'порядок сообщений (054)', exists(select 1 from pg_proc where proname='kapli_chat_order')
union all select 'общение с 14 лет (057)', exists(select 1 from pg_proc where proname='kapli_age_chat_guard')
union all select 'общие отметки (059)', to_regclass('public.kapli_hub_marks') is not null
union all select 'таблицы промокодов (060)', to_regclass('public.kapli_promo') is not null
union all select 'чат для 054 (006)', to_regclass('public.kapli_chat') is not null;
```

## 2. Инвентарь на сервере (пункт Б, этап 1)

Код уже в тесте. Пока SQL не запущен, покупки работают по-старому.

- [ ] `sql/060-promo-tables-test.sql`: пустые таблицы промокодов, без них 12 не запускается.
- [ ] Если кошелька нет — сначала `kapli-3d/sql/12-WALLET-MIGRATION.sql`, затем `21-WALLET-LIMIT-MIGRATION.sql`.
- [ ] `sql/039-inventory-core.sql`
- [ ] `sql/040-inventory-catalog.sql`
- [ ] Войти в аккаунт в тестовой игре и проверить, что монеты и предметы на месте.

## 3. Модерация 038

034, 036 и 037 применены (проверено 23.12.2026). **035 не запускать**, её заменяет 038.

- [x] `sql/038-merged-decisions-and-staff-protection.sql`
- [ ] Проверить в панели модерации:
  - жалоба на соперника: «взять в работу» и решение, ответ Арбитра приходит заявителю;
  - модератор не может наказать себя, другого модератора или администратора;
  - модератор не может снять мут с самого себя.

## 4. Авторство

- [ ] Сохранить у себя архив `kapli-3d-authorship-2026-12-22.zip` (прислан в чат 22.12).
- [ ] По желанию — релиз на GitHub: Releases → Draft a new release → приложить архив.
- [ ] Лицензия и строка «©» в боевой версии — только после отдельного «заливай» для боевой.

## 5. Панель модерации: потолок мута и статистика

Файлы проверены на локальной базе. Порядок между собой и с 038 не важен, повторный запуск ничего не портит.

- [x] `sql/041-moderator-mute-limit.sql` — модератор выдаёт мут не дольше 1 дня.
- [x] `sql/043-admin-mute-protection.sql` — мут, выданный администратором, снимает только администратор, в том числе по апелляции.
- [x] `sql/042-moderation-stats.sql` — «Статистика». Чем раньше запустить, тем раньше начнётся график посещений: прошлые дни восстановить нельзя.
- [ ] Открыть в панели «Ещё» → «Статистика» и проверить, что числа появились.

## 6. Панель модерации: передача дел, заметки, уведомления

SQL проверен на локальной базе. Повторный запуск ничего не портит. Нужна 036 (раздел 3), порядок с 038, 041–043 не важен.

- [x] `sql/044-case-handover.sql` — «Передать администратору» и «Вернуть в новые».
- [x] `sql/045-player-notes.sql` — заметки об игроке, их видят только сотрудники.
- [ ] Уведомления на телефон, строго по порядку:
  1. ✅ `sql/046-push-notifications.sql` — применён 23.12.2026.
  2. Supabase → Edge Functions → Deploy a new function → Via Editor. Имя: `mod-push`. Вставить весь файл `server/mod-push/index.ts`, нажать Deploy.
  3. В настройках функции `mod-push` выключить проверку JWT («Verify JWT»). Функция сама проверяет вызывающего: база приходит со своим секретом, сотрудник со своим входом.
  4. На телефоне открыть панель: «Ещё» → «Уведомления» → «Включить на этом телефоне» → «Прислать пробное», свернуть панель и дождаться. На iPhone сначала добавить панель на экран «Домой».
  5. Отправить из игры жалобу со второго аккаунта, пока панель закрыта: должно прийти «Новое дело».

**Отложено 23.12.2026.** Панель пишет «Уведомления на сервере ещё не включены»: ответа от функции нет. Продолжить так: открыть в браузере `https://kccwtpveezsrgwfnflhf.supabase.co/functions/v1/mod-push`.
- `NOT_FOUND` — функции нет или другое имя (переименование адрес не меняет, нужна новая с именем `mod-push`);
- `401` — включён Verify JWT;
- `BOOT_ERROR` или `503` — код вставлен не целиком;
- `{"error":"method"}` — функция работает, смотреть Logs.

Ключи уведомлений функция создаёт сама и хранит в закрытой таблице, вводить их нигде не нужно.

## 7. Личные сообщения: жалобы, сроки хранения, политика 1.1

SQL проверен на локальной базе. Повторный запуск ничего не портит.

- [x] `sql/047-dm-reports-queue.sql` — жалоба ⚑ на личное сообщение приходит в панель. Сейчас она остаётся в `kapli_dm_reports`, и её никто не видит. Жалобы за последние 7 дней файл добавит в панель сам. **Запустить до 048.**
- [ ] `sql/048-privacy-retention.sql` — удаление по срокам из политики, раз в сутки в 03:20 по Алматы. Это безвозвратно, поэтому сначала:
  1. Посмотреть, нет ли уже своей очистки: `select jobname, schedule, command from cron.job;` (если ошибка «relation does not exist», значит, её нет).
  2. Запустить 048. Сам файл ничего не удаляет, первая очистка будет ночью.
  3. Посмотреть, что она удалит: `select * from public.kapli_privacy_cleanup(true);`
  4. Если числа смущают, выключить: `select cron.unschedule('kapli-privacy-cleanup');`
- [ ] `sql/049-privacy-policy-1-1.sql` — игра один раз попросит каждого игрока принять политику 1.1. До согласия облачное сохранение и сетевая игра ждут.
- [ ] `sql/050-device-mark.sql` — случайная метка телефона для «Забытого пароля». Запускать после 049: до согласия с политикой 1.1 ничего не запоминает.
- [ ] `sql/051-account-requests.sql` — заявки «Забыл пароль», секретное слово, «Хранитель аккаунтов». После 050.
- [ ] `sql/052-support-requests.sql` — обращения в поддержку прямо в игре. После 051.
- [ ] `sql/053-coins.sql` — компенсация монетами и записи о наградах за бои. После 052.
- [ ] Функция `kapli-recover` (ставит новый пароль по одобренной заявке). После 051:
  1. Supabase, тестовый проект → Edge Functions → Deploy a new function → Via Editor.
  2. Имя точно `kapli-recover`, вставить весь код из `server/kapli-recover/index.ts`, нажать Deploy.
  3. В настройках функции выключить «Verify JWT»: игрок без пароля не вошёл. Кому можно менять пароль, решает база.
  4. Проверка: открыть адрес функции в браузере. `{"error":"method"}` значит, что она работает.
  Ключи вводить не нужно: Supabase сам передаёт их функции.
- [ ] Проверить: пожаловаться ⚑ на личное сообщение со второго аккаунта, дело «Жалоба на личное сообщение» появилось в панели, ответ Арбитра пришёл.
- [ ] Перед релизом владелец читает и согласовывает политику 1.1 (юрист позже, см. «Вопросы юристу» в планах). В основной игре политика пока 1.0, перенос только после отдельного «заливай» для боевой.

## 8. Панель модерации: что ещё потребует базы (не срочно, SQL не написан)

Защита сотрудников от наказаний уже есть в 038 (раздел 3). До запуска 038 её на сервере нет: панель не даёт наказать себя, но модератор может выдать мут администратору.

- [ ] Полная история игрока: сейчас сервер отдаёт последние 200 записей.
- [ ] Кто и когда закрыл дело (сейчас в «Решённых» видно, кто вёл, и дата жалобы).
- [ ] Когда игрок последний раз заходил (карточка игрока).
- [ ] Сколько жалоб этого заявителя отклонили (видно тех, кто жалуется попусту).
