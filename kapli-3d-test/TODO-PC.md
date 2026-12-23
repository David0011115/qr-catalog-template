# Отложено: сделать за компьютером

Записано 22.12.2026. Всё ниже — только для **TEST** Supabase (проект `kccwtpveezsrgwfnflhf`), SQL запускает владелец в SQL Editor. Боевую базу не трогать.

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
union all select 'мут администратора (043)', exists(select 1 from pg_proc where proname='kapli_mod_admin_mute_guard');
```

## 2. Инвентарь на сервере (пункт Б, этап 1)

Код уже в тесте. Пока SQL не запущен, покупки работают по-старому.

- [ ] Если кошелька нет — сначала `kapli-3d/sql/12-WALLET-MIGRATION.sql`, затем `21-WALLET-LIMIT-MIGRATION.sql`.
- [ ] `sql/039-inventory-core.sql`
- [ ] `sql/040-inventory-catalog.sql`
- [ ] Войти в аккаунт в тестовой игре и проверить, что монеты и предметы на месте.

## 3. Модерация 038

Файл и тексты ошибок для панели лежат в ветке `claude/kapli-038-license`, в `main` их пока нет.

- [ ] Сказать Claude залить 038 в тест.
- [ ] Запустить недостающее по порядку: 034 → 036 → 037 → 038. **035 не запускать** — её заменяет 038.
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

- [ ] `sql/041-moderator-mute-limit.sql` — модератор выдаёт мут не дольше 1 дня.
- [ ] `sql/043-admin-mute-protection.sql` — мут, выданный администратором, снимает только администратор, в том числе по апелляции.
- [ ] `sql/042-moderation-stats.sql` — «Статистика». Чем раньше запустить, тем раньше начнётся график посещений: прошлые дни восстановить нельзя.
- [ ] Открыть в панели «Ещё» → «Статистика» и проверить, что числа появились.

## 6. Панель модерации: что ещё потребует базы (не срочно, SQL не написан)

Защита сотрудников от наказаний уже есть в 038 (раздел 3). До запуска 038 её на сервере нет: панель не даёт наказать себя, но модератор может выдать мут администратору.

- [ ] Уведомления на телефон о новых делах, когда панель закрыта.
- [ ] Полная история игрока: сейчас сервер отдаёт последние 200 записей.
- [ ] Кнопка «Передать администратору».
- [ ] Кто и когда закрыл дело (сейчас в «Решённых» видно, кто вёл, и дата жалобы).
