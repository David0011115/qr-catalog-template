# Правила проекта

- **Переводы.** Любое изменение игры «Капли 3D» (режимы, награды, тексты, новости, кнопки) сразу переводится на все языки,
  которые есть в игре (`kapli-3d-test/js/i18n/*.js`). Перед заливкой в тест в `kapli-3d-test/tools/i18n` `node check.js` должен показать
  «everything translated», а `node check-cards.js` — «every item card translated» для каждого языка. Подробно: `kapli-3d-test/js/i18n/README.md`.
- **Спокойная тема.** Светлая тема меню («Спокойная» в настройках) — файл `kapli-3d-test/css/light.css`, его собирает скрипт. После любой правки `kapli-3d-test/css/01…06`
  запусти `node build.js` в `kapli-3d-test/tools/theme` (один раз перед этим `npm i`); перед заливкой `node build.js --check` должен показать
  «up to date». Ручные правки темы — в `tools/theme/light-fix.css`. Новые окна проверять в обеих темах; бой, пауза и итоги всегда тёмные.
