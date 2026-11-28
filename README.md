# Кот-хранитель (GuardianCat)

Lane defense про кота, который ночью защищает сон хозяйки от кошмаров и старается при этом не шуметь.

- Спецификация: [docs/DESIGN.md](docs/DESIGN.md)
- Прототип: [prototype/index.html](prototype/index.html). Откройте файл в браузере, сборка не нужна.

Управление: клик по полю — удар лапой, W/S или клик слева — сменить линию, Q — рык, E — чутьё, P — пауза. M — звук, N — музыка. Язык RU/EN и звук переключаются под игровым полем.

Трейлер (вертикальный 1080×1920, ~34 с): [media/trailer-ru.mp4](media/trailer-ru.mp4), [media/trailer-en.mp4](media/trailer-en.mp4).
Пересобрать: `./tools/trailer/make.sh` (нужны node + playwright, python3 + numpy, ffmpeg).

Вступительный мультфильм (1080×1080, ~30 с): [media/intro-ru.mp4](media/intro-ru.mp4), [media/intro-en.mp4](media/intro-en.mp4).
Пересобрать: `./tools/intro/make.sh`.
