# BLT Hub

[Открыть сайт · Open the site](https://xjonikx.github.io/BLTHub/)

Стартовая страница кабинета зрителя Bannerlord Twitch. Языки интерфейса — русский и английский. Оформление и иллюстрации взяты из Astra Studio.

## Настройка входа

1. В [Twitch Developers](https://dev.twitch.tv/console/apps) зарегистрируйте публичное приложение типа **Public**.
2. Укажите точный адрес возврата `https://xjonikx.github.io/BLTHub/`, включая завершающий слеш.
3. Сохраните публичный Client ID в `config.js`. Если поле пустое, кнопка входа отключена. Секрет приложения не требуется.
4. GitHub Pages публикует корень ветки `main`.

Вход использует [Authorization Code с PKCE](https://dev.twitch.tv/docs/authentication/getting-tokens-oauth/). Сайт получает профиль текущего пользователя, включая имя и аватар. Доступ к чату и данным игры не запрашивается. Временные данные проверки хранятся во вкладке, токен доступа — в памяти страницы. Выход отправляет запрос отзыва токена. При перезагрузке страницы нужно войти повторно.

## English

BLT Hub is a bilingual viewer portal for Bannerlord Twitch. Register a **Public** app at Twitch Developers with the exact callback URL `https://xjonikx.github.io/BLTHub/` and put its public Client ID in `config.js`. Sign-in remains disabled while the ID is empty. No client secret is needed. Publish the repository root from `main` via GitHub Pages.

The page requests the current Twitch profile only. The session ends on reload. Language and background preferences stay on the device.
