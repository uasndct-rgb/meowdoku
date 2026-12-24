# Мяудоку

Игра-головоломка с котиками: по одной кошке на каждый цвет, строку и столбец, и кошки не касаются друг друга.

Работает в браузере и как Telegram Mini App. Вся игра в одном файле `index.html`.

## Рейтинг

Сервер лежит в `worker/`: Cloudflare Workers и база D1. GitHub Actions выкладывает его при изменениях в этой папке. Нужны два секрета репозитория:

- `CLOUDFLARE_API_TOKEN`: ключ с правами Workers Scripts Edit, D1 Edit и Account Settings Read;
- `BOT_ID`: номер бота, цифры до двоеточия в его токене.

Проверка: `node worker/test.mjs`.
