# Портфолио Ильи Шаронова

Статический сайт без сборки: HTML, CSS и немного JavaScript. Адрес после включения GitHub Pages: https://iles007.github.io/Portfolio/

## Что где лежит

- `index.html` – главная: первый экран и карточки работ
- `finansapp/`, `renessans/`, `design-system/`, `laundry/`, `fitness/` – страницы работ
- `about/` – «Обо мне»
- `404.html` – страница для неверных адресов
- `assets/css/style.css` – все стили, `assets/js/main.js` – видео и размытый след за курсором, `assets/js/wave.js` – появление волной
- `assets/img/`, `assets/video/`, `assets/fonts/` – картинки, запись экрана и шрифт Geist (лицензия OFL)

## Посмотреть у себя

```
python3 -m http.server 8000
```

и открыть http://localhost:8000

## Добавить работу

1. Скопировать папку любой работы и поменять тексты и картинки.
2. Добавить карточку в `index.html`, в блок `works__grid`.
3. Поправить ссылку «Следующая работа» на соседней странице.
