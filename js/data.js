'use strict';
// ===== Game data: items (4 rarity tiers), 20 quests, RU/EN strings =====
const RARITY = [
  { id: 0, col: '#a7a39a', ru: 'Частый', en: 'Common' },
  { id: 1, col: '#6cc04a', ru: 'Средний', en: 'Uncommon' },
  { id: 2, col: '#4aa2f0', ru: 'Редкий', en: 'Rare' },
  { id: 3, col: '#f2a83a', ru: 'Очень редкий', en: 'Very rare' },
];
const ITEMS = {
  can:        { r: 0, p: 2,  ru: 'Пустая банка', en: 'Empty can', dru: 'Хлам. Можно сдать торговцу.', den: 'Junk. A trader will take it.' },
  scrap:      { r: 0, p: 3,  ru: 'Металлолом', en: 'Scrap metal', dru: 'Ржавые обрезки металла.', den: 'Rusty bits of metal.' },
  boot:       { r: 0, p: 1,  ru: 'Старый ботинок', en: 'Old boot', dru: 'Без пары. Без шнурков.', den: 'No pair. No laces.' },
  phone:      { r: 0, p: 4,  ru: 'Разбитый телефон', en: 'Broken phone', dru: 'Сети всё равно нет.', den: 'No signal anyway.' },
  bottle:     { r: 0, p: 1,  ru: 'Пустая бутылка', en: 'Empty bottle', dru: 'Пригодится под воду.', den: 'Could hold water.' },
  tape:       { r: 0, p: 3,  ru: 'Изолента', en: 'Duct tape', dru: 'Чинит почти всё.', den: 'Fixes almost anything.' },
  battery:    { r: 1, p: 8,  ru: 'Батарейка', en: 'Battery', dru: 'Квестовый предмет.', den: 'Quest item.', q: 1 },
  book:       { r: 1, p: 6,  ru: 'Книга', en: 'Book', dru: 'Квестовый предмет.', den: 'Quest item.', q: 1 },
  matches:    { r: 1, p: 6,  ru: 'Спички', en: 'Matches', dru: 'Квестовый предмет.', den: 'Quest item.', q: 1 },
  mushrooms:  { r: 1, p: 5,  ru: 'Грибы', en: 'Mushrooms', dru: 'Собраны в лесу.', den: 'Picked in the forest.', q: 1 },
  water:      { r: 1, p: 7,  ru: 'Бутылка воды', en: 'Water bottle', dru: 'Чистая вода. +10 HP.', den: 'Clean water. +10 HP.', q: 1 },
  food:       { r: 1, p: 9,  ru: 'Консервы', en: 'Canned food', dru: 'Еда. +20 HP.', den: 'Food. +20 HP.', q: 1 },
  tomato:     { r: 1, p: 4,  ru: 'Помидор', en: 'Tomato', dru: 'С огорода. +5 HP.', den: 'From the garden. +5 HP.', q: 1 },
  fish:       { r: 1, p: 10, ru: 'Рыба', en: 'Fish', dru: 'Свежий улов из пруда.', den: 'Fresh catch from the pond.', q: 1 },
  clothes:    { r: 1, p: 12, ru: 'Одежда', en: 'Clothes', dru: 'Тёплая куртка.', den: 'A warm jacket.', q: 1 },
  feed:       { r: 1, p: 5,  ru: 'Корм для животных', en: 'Animal feed', dru: 'Выбери и подойди к животному.', den: 'Select it and go to an animal.', q: 1 },
  wateringcan:{ r: 1, p: 6,  ru: 'Лейка', en: 'Watering can', dru: 'Полей огород.', den: 'Water the garden.', q: 1 },
  flashlight: { r: 1, p: 14, ru: 'Фонарик', en: 'Flashlight', dru: 'Светит в пещерах.', den: 'Lights up caves.' },
  medkit:     { r: 2, p: 30, ru: 'Аптечка', en: 'Medkit', dru: 'Восстанавливает 60 HP.', den: 'Restores 60 HP.', q: 1 },
  rod:        { r: 2, p: 35, ru: 'Удочка', en: 'Fishing rod', dru: 'Подойди к воде, чтобы рыбачить.', den: 'Go to water to fish.' },
  bat:        { r: 2, p: 40, ru: 'Бейсбольная бита', en: 'Baseball bat', dru: 'Урон 15. Ближний бой.', den: 'Damage 15. Melee.', q: 1, w: 1 },
  pistol:     { r: 2, p: 90, ru: 'Пистолет', en: 'Pistol', dru: 'Урон 25. 12 патронов в комплекте.', den: 'Damage 25. Comes with 12 rounds.', q: 1, w: 1 },
  rifle:      { r: 2, p: 180,ru: 'Автомат', en: 'Assault rifle', dru: 'Урон 20, очередь. 30 патронов.', den: 'Damage 20, bursts. 30 rounds.', q: 1, w: 1 },
  ammo:       { r: 2, p: 20, ru: 'Патроны', en: 'Ammo', dru: 'Коробка патронов.', den: 'A box of rounds.' },
  cash:       { r: 2, p: 50, ru: 'Пачка денег', en: 'Cash bundle', dru: 'Обменивается на 50 монет.', den: 'Worth 50 coins.' },
  armor:      { r: 2, p: 120,ru: 'Бронежилет', en: 'Body armor', dru: 'Защита +30%.', den: 'Defense +30%.' },
  goldrifle:  { r: 3, p: 600,ru: 'Автомат «Двойной урон»', en: 'Rifle "Double Damage"', dru: 'Урон x2. Падает с босса.', den: 'Damage x2. Boss drop.', w: 1 },
  spikebat:   { r: 3, p: 300,ru: 'Бита с гвоздями', en: 'Spiked bat', dru: 'Урон x2 в ближнем бою.', den: 'x2 melee damage.', w: 1 },
  heavyarmor: { r: 3, p: 500,ru: 'Улучшенная броня', en: 'Upgraded armor', dru: 'Защита +60%.', den: 'Defense +60%.' },
  trophy:     { r: 3, p: 400,ru: 'Сердце Колосса', en: 'Colossus heart', dru: 'Трофей с босса. Дорого стоит.', den: 'Boss trophy. Very valuable.' },
};
// 20 quests from the client (type drives later gameplay logic)
const QUESTS = [
  { id: 1,  t: 'kill',  target: 'bandit',  reward: 25, ru: 'Устранить местного бандита', en: 'Eliminate the local bandit' },
  { id: 2,  t: 'fish',  target: 'fish',    reward: 15, ru: 'Поймать рыбу', en: 'Catch a fish' },
  { id: 3,  t: 'water', target: 'garden',  reward: 10, ru: 'Полить огород', en: 'Water the garden', give: 'wateringcan' },
  { id: 4,  t: 'feed',  target: 'cow',     reward: 10, ru: 'Покормить корову', en: 'Feed the cow', give: 'feed' },
  { id: 5,  t: 'feed',  target: 'dog',     reward: 8,  ru: 'Покормить собаку', en: 'Feed the dog', give: 'feed' },
  { id: 6,  t: 'feed',  target: 'cat',     reward: 8,  ru: 'Покормить кошку', en: 'Feed the cat', give: 'feed' },
  { id: 7,  t: 'kill',  target: 'animal',  reward: 20, ru: 'Устранить дикое животное', en: 'Eliminate a wild animal' },
  { id: 8,  t: 'kill',  target: 'monster', reward: 30, ru: 'Устранить монстра', en: 'Eliminate a monster' },
  { id: 9,  t: 'bring', target: 'battery', reward: 12, ru: 'Принести батарейку', en: 'Bring a battery' },
  { id: 10, t: 'bring', target: 'book',    reward: 10, ru: 'Принести книгу', en: 'Bring a book' },
  { id: 11, t: 'harvest', target: 'tomato', n: 5, reward: 12, ru: 'Собрать помидоры с грядки', en: 'Harvest tomatoes from the garden' },
  { id: 12, t: 'bring', target: 'matches', reward: 10, ru: 'Принести спички', en: 'Bring matches' },
  { id: 13, t: 'gather', target: 'mushrooms', n: 5, reward: 12, ru: 'Собрать грибы в лесу', en: 'Gather mushrooms in the forest' },
  { id: 14, t: 'bring', target: 'water',   reward: 10, ru: 'Принести воды', en: 'Bring water' },
  { id: 15, t: 'bring', target: 'food',    reward: 12, ru: 'Принести еды', en: 'Bring food' },
  { id: 16, t: 'bring', target: 'medkit',  reward: 25, ru: 'Принести аптечку', en: 'Bring a medkit' },
  { id: 17, t: 'bring', target: 'weapon',  reward: 40, ru: 'Принести оружие', en: 'Bring a weapon' },
  { id: 18, t: 'bring', target: 'clothes', reward: 15, ru: 'Принести одежду', en: 'Bring clothes' },
  { id: 19, t: 'clear', target: 'cave',    reward: 60, ru: 'Зачистить пещеру от монстров', en: 'Clear the cave of monsters' },
  { id: 20, t: 'clear', target: 'building',reward: 50, ru: 'Зачистить здание от бандитов', en: 'Clear the building of bandits' },
];
const STR = {
  ru: {
    title: 'DEAD SIGNAL', tagline: 'Выживание в мире без связи', start: 'Начать игру', cont: 'Продолжить', author: 'Автор идей: Дмитрий Стародымов',
    settings: 'Настройки', sound: 'Звук', on: 'Вкл', off: 'Выкл', reset: 'Сбросить прогресс', resetQ: 'Начать заново? Весь прогресс будет удалён.', yes: 'Да', no: 'Нет', lang: 'Язык', close: 'Закрыть',
    welcomeTitle: 'Добро пожаловать', welcome: 'Добро пожаловать в мир, где неизвестный вирус уничтожил мировую систему, где многие люди превратились в монстров. Теперь каждый сам за себя! Пришло время отправиться в путешествие, чтобы выжить! Удачи тебе!', go: 'В путь',
    objectives: 'Задания', inventory: 'Инвентарь', journal: 'Журнал заданий', active: 'Активные', allq: 'Все задания (20)', trader: 'Торговец', buy: 'Купить', sell: 'Продать', budget: 'Бюджет торговца', yourItems: 'Ваши предметы', goods: 'Товары',
    bestiary: 'Бестиарий', chars: 'Персонажи', animals: 'Животные', monsters: 'Монстры', items: 'Предметы', reward: 'Награда', del: 'Удалить', empty: 'Нет активных заданий',
    talk: 'Говорить', open: 'Открыть', fish: 'Рыбачить', feed: 'Покормить', waterG: 'Полить', pick: 'Взять', enter: 'Войти', tradeA: 'Торговать', hp: 'HP', coins: 'Монеты', ammo: 'Патроны', day: 'День',
    take: 'Взять задание', later: 'Позже', questTaken: 'Задание добавлено в журнал', caught: 'Поймана рыба!', looted: 'Найдено', fed: 'Животное накормлено', watered: 'Огород полит', paused: 'ПАУЗА',
    npcCiv: 'Марина', npcTrader: 'Семёныч', npcCivLine: 'Ты не из бандитов? Слава богу... Корова третий день некормленая, а я боюсь отходить от костра. Поможешь? Заплачу монетами.', npcTraderLine: 'Заходи, не стесняйся. Патроны, удочки, броня — всё есть. Хлам тоже беру, но недорого.',
    hint: 'WASD — ходить, Shift — бег, E — действие, Пробел — атака, I — инвентарь, J — журнал, B — бестиарий', locName: 'Заречье · окраина', showcase: 'Демо графики', sold: 'Продано', bought: 'Куплено', noMoney: 'Не хватает монет', noBudget: 'У торговца нет денег',
    tiers: 'Редкость', menu: 'Меню', resume: 'Продолжить', defense: 'Защита', dmg: 'Урон', price: 'Цена', cave: 'Пещера', boss: 'БОСС',
  },
  en: {
    title: 'DEAD SIGNAL', tagline: 'Survive in a world without signal', start: 'Start game', cont: 'Continue', author: 'Ideas by: Dmitry Starodymov',
    settings: 'Settings', sound: 'Sound', on: 'On', off: 'Off', reset: 'Reset progress', resetQ: 'Start over? All progress will be lost.', yes: 'Yes', no: 'No', lang: 'Language', close: 'Close',
    welcomeTitle: 'Welcome', welcome: 'Welcome to a world where an unknown virus has destroyed the world order and many people have turned into monsters. Now it is every man for himself! It is time to set out on a journey to survive! Good luck!', go: 'Let\'s go',
    objectives: 'Objectives', inventory: 'Inventory', journal: 'Quest journal', active: 'Active', allq: 'All quests (20)', trader: 'Trader', buy: 'Buy', sell: 'Sell', budget: 'Trader budget', yourItems: 'Your items', goods: 'Goods',
    bestiary: 'Bestiary', chars: 'Characters', animals: 'Animals', monsters: 'Monsters', items: 'Items', reward: 'Reward', del: 'Delete', empty: 'No active quests',
    talk: 'Talk', open: 'Open', fish: 'Fish', feed: 'Feed', waterG: 'Water', pick: 'Pick up', enter: 'Enter', tradeA: 'Trade', hp: 'HP', coins: 'Coins', ammo: 'Ammo', day: 'Day',
    take: 'Take quest', later: 'Later', questTaken: 'Quest added to journal', caught: 'Caught a fish!', looted: 'Found', fed: 'Animal fed', watered: 'Garden watered', paused: 'PAUSED',
    npcCiv: 'Marina', npcTrader: 'Semyonych', npcCivLine: 'You\'re not with the bandits? Thank god... The cow hasn\'t been fed in three days and I\'m scared to leave the fire. Will you help? I\'ll pay in coins.', npcTraderLine: 'Come in, don\'t be shy. Ammo, fishing rods, armor — I\'ve got it all. I take junk too, but cheap.',
    hint: 'WASD move, Shift run, E interact, Space attack, I inventory, J journal, B bestiary', locName: 'Zarechye · outskirts', showcase: 'Graphics demo', sold: 'Sold', bought: 'Bought', noMoney: 'Not enough coins', noBudget: 'Trader is out of money',
    tiers: 'Rarity', menu: 'Menu', resume: 'Resume', defense: 'Defense', dmg: 'Damage', price: 'Price', cave: 'Cave', boss: 'BOSS',
  },
};
let LANG = 'ru';
try { const l = localStorage.getItem('ds_lang'); if (l === 'en' || l === 'ru') LANG = l; } catch (e) {}
if (/[?&]lang=en/.test(location.search)) LANG = 'en';
const T = (k) => (STR[LANG][k] !== undefined ? STR[LANG][k] : k);
const NM = (o) => LANG === 'ru' ? o.ru : o.en;
