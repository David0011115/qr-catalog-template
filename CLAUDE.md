# Правила проекта

- **Переводы.** Любое изменение игры «Капли 3D» (режимы, награды, тексты, новости, кнопки) сразу переводится на все языки,
  которые есть в игре (`kapli-3d-test/js/i18n/*.js`). Перед заливкой в тест в `kapli-3d-test/tools/i18n` `node check.js` должен показать
  «everything translated», а `node check-cards.js` — «every item card translated» для каждого языка. Подробно: `kapli-3d-test/js/i18n/README.md`.
