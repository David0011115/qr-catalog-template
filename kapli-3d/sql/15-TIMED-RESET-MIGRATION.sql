-- Карточка SQL
-- Название: Сброс рекордов «На время»
-- Тема: Рейтинг и рекорды
-- Что делает: Стирает рекорды режима: раунд стал длиннее, старые нельзя сравнивать.
-- Где используется: Делался для версии 2.7.
-- Повтор: нельзя, сотрёт нынешние рекорды режима
-- Обратим: нет, стёртые рекорды не вернуть
-- По записи: тестовая не проверить, основная не проверить

-- Kapli 3D 2.7: «На время» lasts 5 minutes instead of 3, so the old records are not comparable — they start again.
-- Run once in SQL Editor when 2.7 goes out (running it again removes the new records too, so only once).
delete from public.kapli_records where mode = 'timed';
