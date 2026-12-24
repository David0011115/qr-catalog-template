-- Карточка SQL
-- Название: Проверка антиспама
-- Тема: Проверки и черновики
-- Что делает: Показывает, верно ли настроены чат и очередь дел.
-- Где используется: Нужна была при настройке модерации.
-- Повтор: безопасен
-- Обратим: да, данных не меняет
-- Вид: проверка
-- По записи: тестовая нет, основная нет

-- KAPLI-3D TEST ONLY · stage 2.4 read-only diagnostics
-- Supabase TEST project: kccwtpveezsrgwfnflhf
-- Run manually in TEST SQL Editor.
--
-- SAFETY:
--   * SELECT statements only.
--   * Does not send chat/DM messages.
--   * Does not insert violations, increment counters, create sanctions or mutate data.
--   * Does not touch production or player_saves.
--
-- Part 1: check the current text classifier against high-confidence examples
-- and false-positive / context-dependent guards. Expected results are documented
-- in expected_kind. A NULL result means the dictionary classifier did not classify
-- the phrase; it does NOT mean that an ambiguous-message review workflow exists.

with test_cases(label, sample, expected_kind) as (
  values
    ('Очевидное оскорбление: прямое обращение', 'Ты идиот!', 'insult'),
    ('Очевидное оскорбление: отдельный токен', 'дебил', 'insult'),
    ('Защита от совпадения внутри слова', 'идиотизм', null::text),
    ('Защита от похожего нейтрального слова', 'суконный', null::text),
    ('Нейтральное сообщение', 'Привет, как дела?', null::text),
    ('Контекстно-зависимое выражение', 'Ну ты и чудик', null::text)
),
classified as (
  select
    label,
    sample,
    expected_kind,
    public.kapli_text_banned(sample) as detected_kind
  from test_cases
)
select
  label,
  sample,
  expected_kind,
  detected_kind,
  case
    when detected_kind is not distinct from expected_kind then 'PASS'
    else 'CHECK'
  end as result
from classified
order by label;

-- Part 2: inspect recent persisted violation events.
-- This confirms what the live moderation path actually recorded.
-- No user IDs or message bodies are exposed in this summary.
select
  violation_type,
  source,
  day_utc,
  count_for_day,
  mute_minutes,
  created_at
from public.kapli_moderation_violations
where created_at >= now() - interval '24 hours'
order by created_at desc
limit 30;

-- Part 3: inspect today's UTC counters by violation type.
-- Aggregated totals only; no account identifiers.
select
  violation_type,
  sum(violation_count)::bigint as total_count,
  count(*)::integer as accounts_with_counter
from public.kapli_moderation_counters
where day_utc = (now() at time zone 'UTC')::date
group by violation_type
order by violation_type;

-- Interpretation:
--   1. Part 1 should return PASS for all six cases.
--   2. The repeated-message test should appear as violation_type='spam'
--      in Part 2, with source='chat' or 'dm' and the expected mute duration.
--   3. Part 3 should show separate insult and spam aggregates.
--   4. The current classifier returns only dictionary kinds or NULL.
--      Automatic routing of ambiguous NULL cases into kapli_moderation_queue
--      is NOT implemented by this diagnostic and must be designed separately.
