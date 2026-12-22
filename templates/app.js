(function(){
  "use strict";
  var DATA = JSON.parse(document.getElementById('qbank').textContent);
  var G = DATA.groups, ALL = [], QMAP = {};
  for (var gi = 0; gi < G.length; gi++){
    var g = G[gi];
    for (var qi = 0; qi < g.questions.length; qi++){
      var q = g.questions[qi];
      var item = {q:q, gid:g.id, chapter:g.chapter, session:g};
      ALL.push(item); QMAP[q.id] = item;
    }
  }

  var LS = 'dqkt-v3', LS_OLD = 'dqkt-v2';
  var ST = {
    view: 'home', tab: 'todo', mode: 'normal',
    sel: {}, pickMode: 'random', startAt: 1, endAt: null, shuffleOpts: true, shuffleQ: false,
    limit: null, paperMode: true,
    queue: [], pos: 0, ans: [], submitted: false, review: false,
    log: [], clearedTip: false, navOpen: false, unsureOnly: false,
    lang: 'zh', searchKw: '',
    sessionSaved: false, replay: false,
    src: { todo: true, history: false, unsure: false },
    store: { wrongHistory: {}, wrongTodo: {}, fav: {}, unsure: {}, sessions: [], progress: null }
  };

  function save(){
    try{
      localStorage.setItem(LS, JSON.stringify({
        sel: ST.sel, pickMode: ST.pickMode, startAt: ST.startAt, endAt: ST.endAt,
        shuffleOpts: ST.shuffleOpts, shuffleQ: ST.shuffleQ, limit: ST.limit,
        paperMode: ST.paperMode, src: ST.src,
        wrongHistory: ST.store.wrongHistory, wrongTodo: ST.store.wrongTodo,
        fav: ST.store.fav, unsure: ST.store.unsure, sessions: ST.store.sessions,
        progress: ST.store.progress
      }));
    }catch(e){}
  }
  function load(){
    try{
      var raw = localStorage.getItem(LS) || localStorage.getItem(LS_OLD) || '{}';
      var d = JSON.parse(raw);
      if (d.sel && typeof d.sel === 'object') ST.sel = d.sel;
      if (d.pickMode === 'order' || d.pickMode === 'random') ST.pickMode = d.pickMode;
      else if (typeof d.shuffle === 'boolean') ST.pickMode = d.shuffle ? 'random' : 'order';
      if (d.startAt > 0) ST.startAt = d.startAt;
      if (d.endAt > 0) ST.endAt = d.endAt;
      if (typeof d.shuffleOpts === 'boolean') ST.shuffleOpts = d.shuffleOpts;
      if (typeof d.shuffleQ === 'boolean') ST.shuffleQ = d.shuffleQ;
      if (typeof d.paperMode === 'boolean') ST.paperMode = d.paperMode;
      if (d.limit && d.limit > 0) ST.limit = d.limit;
      if (d.src && typeof d.src === 'object') ST.src = d.src;
      if (d.wrongHistory) ST.store.wrongHistory = d.wrongHistory;
      if (d.wrongTodo) ST.store.wrongTodo = d.wrongTodo;
      if (d.fav) ST.store.fav = d.fav;
      if (d.unsure) ST.store.unsure = d.unsure;
      if (Array.isArray(d.sessions)) ST.store.sessions = d.sessions;
      if (d.progress && typeof d.progress === 'object') ST.store.progress = d.progress;
    }catch(e){}
  }
  load();
  try { var _lg = localStorage.getItem('dqkt-lang'); if (_lg) ST.lang = _lg; } catch (e) {}

  var view = document.getElementById('view');
  var bar = document.getElementById('bar');
  var subtitle = document.getElementById('subtitle');
  var btnBack = document.getElementById('btnBack');
  var logo = document.getElementById('logo');

  function esc(s){
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }
  function typeName(t){ return t === '多选题' ? '多选题' : (t === '判断题' ? '判断题' : '单选题'); }
  // 分组单位：docx 题库是「作业」，Excel 题库按知识点分组时传 meta.unit='个知识点'
  function metaUnit(){ return DATA.meta.unit || '次作业'; }
  function sessLabel(g){
    if (!g) return '';
    if (g.label) return g.label;
    return '第 ' + g.id + ' ' + (DATA.meta.unit === '个知识点' ? '个知识点' : '次作业');
  }
  function sessShort(gid){
    var g = null;
    for (var i = 0; i < G.length; i++) if (G[i].id === gid) { g = G[i]; break; }
    if (g && g.label) return g.label;
    return '第' + gid + '次';
  }
  function letters(a){ return a ? a.split('') : []; }
  function sameSet(a, b){
    if (a.length !== b.length) return false;
    return a.slice().sort().join('') === b.slice().sort().join('');
  }
  function shuffleArr(arr){
    for (var i = arr.length - 1; i > 0; i--){
      var j = Math.floor(Math.random() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }
  function dispLetter(i){ return String.fromCharCode(65 + i); }
  function fmtDate(ts){
    if (!ts) return '—';
    var d = new Date(ts);
    function p(n){ return (n < 10 ? '0' : '') + n; }
    return (d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  function storageOK(){
    try{
      var k = '__dqkt_probe__';
      localStorage.setItem(k, '1');
      localStorage.removeItem(k);
      return true;
    }catch(e){ return false; }
  }
  function flash(msg){
    var d = document.createElement('div');
    d.textContent = msg;
    d.style.cssText = 'position:fixed;left:50%;bottom:96px;transform:translateX(-50%);background:#111;color:#fff;'
      + 'padding:9px 16px;border-radius:999px;font-size:13.5px;z-index:99;opacity:.94';
    document.body.appendChild(d);
    setTimeout(function(){ d.remove(); }, 1500);
  }

  /* ---------- 统计/列表 ---------- */
  function selCount(){
    var n = 0, q = 0, chs = {};
    for (var i = 0; i < G.length; i++){
      if (ST.sel[G[i].id]) { n++; q += G[i].count; chs[G[i].chapter] = 1; }
    }
    return { sessions:n, questions:q, chapters:Object.keys(chs).length };
  }
  function idsBy(map){
    var out = [];
    for (var id in map) if (QMAP[id]) out.push(id);
    out.sort(function(a,b){
      var x = (ST.store.wrongHistory[a] || {}), y = (ST.store.wrongHistory[b] || {});
      var xa = (ST.store.unsure[a] || {}).last || x.last || 0;
      var ya = (ST.store.unsure[b] || {}).last || y.last || 0;
      return ya - xa;
    });
    return out;
  }
  function todoIds(){ return idsBy(ST.store.wrongTodo); }
  function historyIds(){ return idsBy(ST.store.wrongHistory); }
  function unsureIds(){ return idsBy(ST.store.unsure); }
  function favIds(){
    var out = [];
    for (var id in ST.store.fav) if (QMAP[id]) out.push(id);
    out.sort(function(a,b){ return (ST.store.fav[b] || 0) - (ST.store.fav[a] || 0); });
    return out;
  }
  function toggleFav(qid){
    if (ST.store.fav[qid]) delete ST.store.fav[qid]; else ST.store.fav[qid] = Date.now();
    save();
  }
  function markUnsure(q){
    var u = ST.store.unsure[q.id];
    if (!u) u = ST.store.unsure[q.id] = { times:0, first:Date.now(), last:Date.now() };
    u.times = (u.times || 0) + 1;
    u.last = Date.now();
    save();
  }

  /* ---------- 首页 ---------- */

  /* ---------- 界面多语言（题库内容不翻译） ---------- */
  var LANGS = [
    { code: 'zh', name: '中文' },
    { code: 'en', name: 'English' },
    { code: 'fr', name: 'Français' },
    { code: 'ru', name: 'Русский' },
    { code: 'ja', name: '日本語' }
  ];
  var DICT = {
 "en": {
  "返回": "Back",
  "刷题": "Quiz",
  "题目总数": "Questions",
  "待刷错题": "To redo",
  "不确定": "Unsure",
  "已收藏": "Starred",
  "按章节 / 作业刷题": "Practice by chapter / session",
  "错题本": "Wrong book",
  "我的收藏": "My stars",
  "练习回顾": "History",
  "怎么发到手机上刷？": "How to open it on a phone",
  "选要刷的内容": "Choose what to practice",
  "全选全部": "Select all",
  "清空选择": "Clear",
  "打乱选项": "Shuffle options",
  "交卷后批改": "Grade after submit",
  "题目范围": "Question range",
  "从第": "From No.",
  "到第": "to No.",
  "整个范围": "Whole range",
  "按顺序数": "counted in order",
  "当前": "Current",
  "限量抽取": "Limit count",
  "范围内全部": "All in range",
  "自定义": "Custom",
  "范围内随机取": "random in range",
  "不限量，范围内": "no limit, all in range",
  "题全上": "questions",
  "出题方式": "Order",
  "按顺序": "In order",
  "随机抽取": "Random",
  "打乱出题顺序": "Shuffle order",
  "范围内按题库原顺序取题": "take in original order",
  "范围内随机抽题，题目顺序天然打乱": "random pick, order shuffled",
  "开始刷": "Start",
  "已选": "Selected",
  "个章节": "chapters",
  "次作业": "session",
  "共": "Total",
  "第": "No.",
  "所属章节": "Chapter",
  "单选": "Single",
  "多选": "Multi",
  "判断": "True/False",
  "单选题": "Single choice",
  "多选题": "Multiple choice",
  "判断题": "True / False",
  "提交答案": "Submit",
  "下一题": "Next",
  "上一题": "Prev",
  "跳过": "Skip",
  "查看结果": "Results",
  "交卷批改": "Submit & grade",
  "答对了": "Correct",
  "答错了": "Wrong",
  "未作答": "No answer",
  "正确答案": "Answer",
  "你的选择": "Your answer",
  "解析": "Explanation",
  "题目导航": "Question map",
  "已答": "Answered",
  "只看不确定": "Unsure only",
  "继续做题": "Keep going",
  "关闭": "Close",
  "清空历史": "Clear history",
  "练习完成": "Finished",
  "正确率": "Accuracy",
  "答对": "Correct",
  "得分": "Score",
  "查看本次全部题目": "Review all",
  "重做错题": "Redo wrong",
  "回看本次题目（只读）": "Review (read-only)",
  "搜题": "Search",
  "搜索题干或选项里的关键词": "Search in questions or options",
  "没有找到相关题目": "No matching question",
  "搜到": "Found",
  "开始刷这道题": "Practice this one",
  "语言": "Language"
 },
 "fr": {
  "返回": "Retour",
  "刷题": "Révision",
  "题目总数": "Questions",
  "待刷错题": "À refaire",
  "不确定": "Incertain",
  "已收藏": "Favoris",
  "按章节 / 作业刷题": "Réviser par chapitre / séance",
  "错题本": "Cahier d'erreurs",
  "我的收藏": "Mes favoris",
  "练习回顾": "Historique",
  "怎么发到手机上刷？": "Comment l'ouvrir sur mobile",
  "选要刷的内容": "Choisir le contenu",
  "全选全部": "Tout sélectionner",
  "清空选择": "Effacer",
  "打乱选项": "Mélanger les options",
  "交卷后批改": "Correction après envoi",
  "题目范围": "Plage de questions",
  "从第": "Du n°",
  "到第": "au n°",
  "整个范围": "Toute la plage",
  "按顺序数": "compté dans l'ordre",
  "当前": "Actuel",
  "限量抽取": "Limiter le nombre",
  "范围内全部": "Tout dans la plage",
  "自定义": "Personnalisé",
  "范围内随机取": "aléatoire dans la plage",
  "不限量，范围内": "sans limite, tout",
  "题全上": "questions",
  "出题方式": "Ordre",
  "按顺序": "Dans l'ordre",
  "随机抽取": "Aléatoire",
  "打乱出题顺序": "Mélanger l'ordre",
  "范围内按题库原顺序取题": "prendre dans l'ordre",
  "范围内随机抽题，题目顺序天然打乱": "tirage aléatoire",
  "开始刷": "Commencer",
  "已选": "Sélectionné",
  "个章节": "chapitres",
  "次作业": "séance",
  "共": "Total",
  "第": "N°",
  "所属章节": "Chapitre",
  "单选": "Unique",
  "多选": "Multiple",
  "判断": "Vrai/Faux",
  "单选题": "Choix unique",
  "多选题": "Choix multiple",
  "判断题": "Vrai / Faux",
  "提交答案": "Valider",
  "下一题": "Suivant",
  "上一题": "Précédent",
  "跳过": "Passer",
  "查看结果": "Résultats",
  "交卷批改": "Envoyer",
  "答对了": "Correct",
  "答错了": "Faux",
  "未作答": "Sans réponse",
  "正确答案": "Réponse",
  "你的选择": "Votre réponse",
  "解析": "Explication",
  "题目导航": "Carte des questions",
  "已答": "Répondu",
  "只看不确定": "Incertains seulement",
  "继续做题": "Continuer",
  "关闭": "Fermer",
  "清空历史": "Effacer l'historique",
  "练习完成": "Terminé",
  "正确率": "Précision",
  "答对": "Juste",
  "得分": "Score",
  "查看本次全部题目": "Tout revoir",
  "重做错题": "Refaire les erreurs",
  "回看本次题目（只读）": "Revoir (lecture seule)",
  "搜题": "Rechercher",
  "搜索题干或选项里的关键词": "Chercher dans les questions",
  "没有找到相关题目": "Aucun résultat",
  "搜到": "Trouvé",
  "开始刷这道题": "Réviser cette question",
  "语言": "Langue"
 },
 "ru": {
  "返回": "Назад",
  "刷题": "Тренировка",
  "题目总数": "Вопросы",
  "待刷错题": "К повтору",
  "不确定": "Не уверен",
  "已收藏": "Избранное",
  "按章节 / 作业刷题": "По главам / занятиям",
  "错题本": "Ошибки",
  "我的收藏": "Избранное",
  "练习回顾": "История",
  "怎么发到手机上刷？": "Как открыть на телефоне",
  "选要刷的内容": "Выберите материал",
  "全选全部": "Выбрать всё",
  "清空选择": "Очистить",
  "打乱选项": "Перемешать варианты",
  "交卷后批改": "Проверка после сдачи",
  "题目范围": "Диапазон вопросов",
  "从第": "С №",
  "到第": "по №",
  "整个范围": "Весь диапазон",
  "按顺序数": "по порядку",
  "当前": "Текущий",
  "限量抽取": "Ограничить число",
  "范围内全部": "Всё в диапазоне",
  "自定义": "Своё",
  "范围内随机取": "случайно в диапазоне",
  "不限量，范围内": "без лимита, всё",
  "题全上": "вопросов",
  "出题方式": "Порядок",
  "按顺序": "По порядку",
  "随机抽取": "Случайно",
  "打乱出题顺序": "Перемешать порядок",
  "范围内按题库原顺序取题": "в исходном порядке",
  "范围内随机抽题，题目顺序天然打乱": "случайная выборка",
  "开始刷": "Начать",
  "已选": "Выбрано",
  "个章节": "глав",
  "次作业": "занятие",
  "共": "Всего",
  "第": "№",
  "所属章节": "Глава",
  "单选": "Один",
  "多选": "Несколько",
  "判断": "Верно/Неверно",
  "单选题": "Один ответ",
  "多选题": "Несколько ответов",
  "判断题": "Верно / Неверно",
  "提交答案": "Ответить",
  "下一题": "Далее",
  "上一题": "Назад",
  "跳过": "Пропустить",
  "查看结果": "Результаты",
  "交卷批改": "Сдать",
  "答对了": "Верно",
  "答错了": "Неверно",
  "未作答": "Без ответа",
  "正确答案": "Ответ",
  "你的选择": "Ваш ответ",
  "解析": "Объяснение",
  "题目导航": "Навигация",
  "已答": "Отвечено",
  "只看不确定": "Только неуверенные",
  "继续做题": "Продолжить",
  "关闭": "Закрыть",
  "清空历史": "Очистить историю",
  "练习完成": "Готово",
  "正确率": "Точность",
  "答对": "Верно",
  "得分": "Баллы",
  "查看本次全部题目": "Все вопросы",
  "重做错题": "Повторить ошибки",
  "回看本次题目（只读）": "Просмотр",
  "搜题": "Поиск",
  "搜索题干或选项里的关键词": "Поиск по вопросам и вариантам",
  "没有找到相关题目": "Ничего не найдено",
  "搜到": "Найдено",
  "开始刷这道题": "Отработать этот вопрос",
  "语言": "Язык"
 },
 "ja": {
  "返回": "戻る",
  "刷题": "クイズ",
  "题目总数": "問題数",
  "待刷错题": "要復習",
  "不确定": "不確か",
  "已收藏": "お気に入り",
  "按章节 / 作业刷题": "章・回ごとに演習",
  "错题本": "間違いノート",
  "我的收藏": "お気に入り",
  "练习回顾": "履歴",
  "怎么发到手机上刷？": "スマホで開く方法",
  "选要刷的内容": "演習内容を選ぶ",
  "全选全部": "すべて選択",
  "清空选择": "クリア",
  "打乱选项": "選択肢をシャッフル",
  "交卷后批改": "提出後に採点",
  "题目范围": "出題範囲",
  "从第": "第",
  "到第": "〜第",
  "整个范围": "全範囲",
  "按顺序数": "順番に数えて",
  "当前": "現在",
  "限量抽取": "問題数を制限",
  "范围内全部": "範囲内すべて",
  "自定义": "カスタム",
  "范围内随机取": "範囲内でランダム",
  "不限量，范围内": "制限なし、範囲内",
  "题全上": "問すべて",
  "出题方式": "出題方法",
  "按顺序": "順番どおり",
  "随机抽取": "ランダム",
  "打乱出题顺序": "出題順をシャッフル",
  "范围内按题库原顺序取题": "元の順で出題",
  "范围内随机抽题，题目顺序天然打乱": "ランダムに出題",
  "开始刷": "開始",
  "已选": "選択中",
  "个章节": "章",
  "次作业": "回",
  "共": "全",
  "第": "第",
  "所属章节": "章",
  "单选": "単一",
  "多选": "複数",
  "判断": "正誤",
  "单选题": "単一選択",
  "多选题": "複数選択",
  "判断题": "正誤問題",
  "提交答案": "解答する",
  "下一题": "次へ",
  "上一题": "前へ",
  "跳过": "スキップ",
  "查看结果": "結果を見る",
  "交卷批改": "提出して採点",
  "答对了": "正解",
  "答错了": "不正解",
  "未作答": "未回答",
  "正确答案": "正解",
  "你的选择": "あなたの解答",
  "解析": "解説",
  "题目导航": "問題一覧",
  "已答": "回答済み",
  "只看不确定": "不確かだけ",
  "继续做题": "続ける",
  "关闭": "閉じる",
  "清空历史": "履歴を消去",
  "练习完成": "完了",
  "正确率": "正答率",
  "答对": "正解",
  "得分": "得点",
  "查看本次全部题目": "全問を見直す",
  "重做错题": "間違いをやり直す",
  "回看本次题目（只读）": "見直し（閲覧のみ）",
  "搜题": "検索",
  "搜索题干或选项里的关键词": "問題文・選択肢を検索",
  "没有找到相关题目": "該当なし",
  "搜到": "見つかった",
  "开始刷这道题": "この問題を解く",
  "语言": "言語"
 }
};

  /* ---------- 补充词条（卡片副标题 / 动态后缀 / 空态提示） ---------- */
  (function(){
    var EXTRA = {
    "电气设备题库": { en: "Electrical Equipment Bank", fr: "Banque de matériel électrique", ru: "База электрооборудования", ja: "電気設備問題集" },
    " 题": { en: " questions", fr: " questions", ru: " вопросов", ja: " 問" },
    " 次": { en: " times", fr: " fois", ru: " раз", ja: " 回" },
    "待刷": { en: "To redo", fr: "À refaire", ru: "К повтору", ja: "要復習" },
    "历史": { en: "History", fr: "Historique", ru: "История", ja: "履歴" },
    "已过关": { en: "Passed", fr: "Réussi", ru: "Пройдено", ja: "クリア" },
    "选章节定题数，随机抽题乱序刷": { en: "Pick chapters, set the count, practise in random order", fr: "Choisissez les chapitres et le nombre, révisez au hasard", ru: "Выберите главы и число вопросов, тренируйтесь в случайном порядке", ja: "章を選び、問題数を決めてランダムに演習" },
    "收藏的题目可随时单独刷": { en: "Practise your starred questions anytime", fr: "Révisez vos favoris à tout moment", ru: "Повторяйте избранные вопросы в любое время", ja: "お気に入りの問題をいつでも演習" },
    "题干和选项里都能搜，命中就列出来": { en: "Search stems and options — every hit is listed", fr: "Recherchez dans les questions et les options", ru: "Поиск по вопросам и вариантам", ja: "問題文と選択肢を検索" },
    "每次练习的历史记录，点进去逐题看对错": { en: "History of every practice — open one to review each answer", fr: "Historique de chaque séance : ouvrez pour tout revoir", ru: "История каждой тренировки — откройте и просмотрите", ja: "演習の履歴。開くと1問ずつ確認できます" },
    "本地记录可用：错题本、不确定、收藏、进度都会保存在这台设备这个浏览器里（清浏览器数据会丢）": { en: "Local storage works: wrong book, unsure, stars and progress stay in this browser on this device (clearing browser data will erase them)", fr: "Stockage local actif : cahier d'erreurs, incertains, favoris et progression restent dans ce navigateur sur cet appareil (effacer les données du navigateur les supprime)", ru: "Локальное хранилище работает: ошибки, неуверенные, избранное и прогресс хранятся в этом браузере на этом устройстве (очистка данных браузера их удалит)", ja: "ローカル保存が使えます：間違いノート・不確か・お気に入り・進捗はこの端末のこのブラウザに保存されます（ブラウザデータを消すと失われます）" },
    "待刷错题本是空的": { en: "Your to-redo list is empty", fr: "Aucune erreur à refaire", ru: "Список к повтору пуст", ja: "要復習はありません" },
    "刷题时答错或跳过的题会自动进来": { en: "Questions you get wrong or skip land here automatically", fr: "Les questions ratées ou passées arrivent ici automatiquement", ru: "Неверные и пропущенные вопросы попадают сюда", ja: "間違えた問題やスキップした問題がここに入ります" },
    "历史错题本是空的": { en: "Your history is empty", fr: "L'historique est vide", ru: "История пуста", ja: "履歴はありません" },
    "答错过的题会永久记在这里": { en: "Every question you once got wrong stays here forever", fr: "Chaque question ratée reste ici pour toujours", ru: "Каждый неверный вопрос остаётся здесь навсегда", ja: "一度間違えた問題はここに残ります" },
    "还没有不确定题": { en: "No unsure questions yet", fr: "Aucune question incertaine", ru: "Неуверенных пока нет", ja: "不確かな問題はまだありません" },
    "做题时点「🚩 不确定」就会记在这里，交卷后也能回看": { en: "Tap the 🚩 unsure button while practising and it is kept here", fr: "Appuyez sur 🚩 pendant la révision, la question est conservée ici", ru: "Нажмите 🚩 во время тренировки — вопрос сохранится здесь", ja: "演習中に🚩を押すとここに記録されます" },
    "题干命中": { en: "Stem hit", fr: "Question trouvée", ru: "Совпадение в вопросе", ja: "問題文に一致" },
    "题干": { en: "Stem", fr: "Énoncé", ru: "Вопрос", ja: "問題文" },
    "命中": { en: "hit", fr: "trouvé", ru: "совпадение", ja: "一致" },
    "次": { en: "times", fr: "fois", ru: "раз", ja: "回" },
    "乱序刷题": { en: "Random practice", fr: "Révision aléatoire", ru: "Случайная тренировка", ja: "ランダム演習" },
    "收藏": { en: "Stars", fr: "Favoris", ru: "Избранное", ja: "お気に入り" },
    "只刷这题": { en: "This one", fr: "Cette question", ru: "Только этот", ja: "この問題だけ" },
    "全选": { en: "Select all", fr: "Tout", ru: "Все", ja: "すべて" },
    "清空": { en: "Clear", fr: "Vider", ru: "Очистить", ja: "クリア" },
    "点题目可多选": { en: "tap questions to multi-select", fr: "touchez pour sélectionner", ru: "нажмите для выбора", ja: "問題をタップで複数選択" },
    "点题目可取消": { en: "tap again to deselect", fr: "touchez pour désélectionner", ru: "нажмите ещё раз", ja: "もう一度タップで解除" },
    "先选题": { en: "Pick first", fr: "Choisir d'abord", ru: "Сначала выберите", ja: "まず選択" }
    };
    for (var zh in EXTRA){
      var m = EXTRA[zh];
      var per = { en: {}, fr: {}, ru: {}, ja: {} };
      for (var l in per) per[l][zh] = m[l];
      for (var l2 in per){
        DICT[l2] = DICT[l2] || {};
        for (var k in per[l2]) DICT[l2][k] = per[l2][k];
      }
    }
  })();
  var I18N_KEYS = (function(){
    var keys = {};
    for (var l in DICT) for (var k in DICT[l]) keys[k] = 1;
    return Object.keys(keys).sort(function(a, b){ return b.length - a.length; });
  })();

  function applyI18n(root){
    if (!ST.lang || ST.lang === 'zh') return;
    var d = DICT[ST.lang];
    if (!d || !root) return;
    var walker = document.createTreeWalker(root, 4, null, false);
    var n;
    while ((n = walker.nextNode())){
      var s = n.nodeValue;
      if (!s || !/[\u4e00-\u9fa5]/.test(s)) continue;
      var out = s;
      for (var i = 0; i < I18N_KEYS.length; i++){
        var k = I18N_KEYS[i];
        if (out.indexOf(k) !== -1 && d[k]) out = out.split(k).join(d[k]);
      }
      if (out !== s) n.nodeValue = out;
    }
  }

  function applyI18nPage(){
    applyI18n(view);
    applyI18n(bar);
    var top = document.querySelector('.top-in');
    if (top) applyI18n(top);
  }

  function setLang(code){
    ST.lang = code;
    try { localStorage.setItem('dqkt-lang', code); } catch (e) {}
    renderHome();
  }

  /* ---------- 搜题：题干 + 选项全文匹配 ---------- */
  function searchQuestions(kw){
    var q = (kw || '').trim().toLowerCase();
    if (!q) return [];
    var out = [];
    for (var i = 0; i < ALL.length; i++){
      var it = ALL[i], item = it.q;
      var inStem = item.stem.toLowerCase().indexOf(q) !== -1;
      var hitOpts = [];
      for (var j = 0; j < item.opts.length; j++){
        if (item.opts[j].t.toLowerCase().indexOf(q) !== -1) hitOpts.push(item.opts[j].k);
      }
      if (inStem || hitOpts.length){
        out.push({ item: it, inStem: inStem, hitOpts: hitOpts });
      }
    }
    return out;
  }

  function renderSearch(){
    ST.view = 'search';
    btnBack.style.display = '';
    subtitle.textContent = '搜题 · Search';
    var kw = ST.searchKw || '';
    var hits = searchQuestions(kw);
    var keepY = ST.searchScroll || 0;
    var sel = ST.searchSel || (ST.searchSel = {});
    var pickedAll = 0;
    for (var z in sel) if (sel[z]) pickedAll++;

    var html = '<div class="hero" style="padding-top:14px"><h1>搜题</h1>'
      + '<p>搜索范围：题干 + 全部选项。命中选项也算；点题目可多选，再一起刷。</p></div>';
    html += '<div class="searchbar">'
      + '<input id="kw" type="search" placeholder="搜索题干或选项里的关键词" value="' + esc(kw) + '">'
      + '<button class="btn" id="doSearch">搜题</button></div>';

    if (kw){
      html += '<div class="toolbar" style="margin-top:4px"><span class="hint-inline">搜到 <b>'
        + hits.length + '</b> 道题（题干命中 ' + hits.filter(function(h){ return h.inStem; }).length
        + ' · 仅选项命中 ' + hits.filter(function(h){ return !h.inStem; }).length + '）</span>'
        + '<div class="sp"></div>'
        + '<button class="btn sm sec" id="pickAll">全选</button>'
        + '<button class="btn sm sec" id="pickNone">清空</button>'
        + '</div>';
      if (!hits.length){
        html += '<div class="empty"><b>没有找到相关题目</b>换个关键词试试，比如只输两个字</div>';
      } else {
        for (var i = 0; i < hits.length; i++){
          var h = hits[i], it = h.item, q = it.q;
          var on = !!sel[q.id];
          var tagTxt = h.inStem ? '题干命中' : '选项 ' + h.hitOpts.join('/') + ' 命中';
          html += '<div class="qitem search-hit' + (on ? ' picked' : '') + '" data-id="' + esc(q.id) + '">'
            + '<div class="pick">' + (on ? '✓' : '') + '</div>'
            + '<div class="qi-main"><div class="qi-t">' + esc(q.stem) + '</div>'
            + '<div class="qi-m"><span class="badge">' + esc(tagTxt) + '</span>'
            + '<span class="badge gray">' + esc(typeName(q.type)) + '</span>'
            + '<span class="badge gray">' + esc(sessLabel(it.session)) + '</span>'
            + '</div>';
          if (h.hitOpts.length){
            html += '<div class="qi-m" style="margin-top:4px">';
            for (var k = 0; k < q.opts.length; k++){
              var o = q.opts[k];
              if (o.t.toLowerCase().indexOf(kw.trim().toLowerCase()) !== -1){
                html += '<span class="badge ok">' + o.k + '. ' + esc(o.t) + '</span>';
              }
            }
            html += '</div>';
          }
          html += '</div>'
            + '<button class="mini-btn" data-only="' + esc(q.id) + '">只刷这题</button>'
            + '</div>';
        }
      }
    }
    view.innerHTML = html;
    applyI18nPage();

    var inp = view.querySelector('#kw');
    if (inp){
      inp.addEventListener('input', function(){
        ST.searchKw = inp.value;
        ST.searchScroll = window.scrollY;
        renderSearch();
        var again = view.querySelector('#kw');
        if (again){ again.focus(); again.setSelectionRange(again.value.length, again.value.length); }
      });
      inp.addEventListener('keydown', function(e){
        if (e.key === 'Enter'){ ST.searchKw = inp.value; renderSearch(); }
      });
    }
    view.querySelectorAll('.search-hit').forEach(function(el){
      el.addEventListener('click', function(e){
        if (e.target && e.target.getAttribute && e.target.getAttribute('data-only')) return;
        var id = el.getAttribute('data-id');
        if (!id || !QMAP[id]) return;
        ST.searchScroll = window.scrollY;
        if (ST.searchSel[id]) delete ST.searchSel[id]; else ST.searchSel[id] = 1;
        renderSearch();
      });
    });
    view.querySelectorAll('[data-only]').forEach(function(el){
      el.addEventListener('click', function(e){
        e.stopPropagation();
        var it = QMAP[el.getAttribute('data-only')];
        if (it) begin('search', [it]);
      });
    });
    var pa = view.querySelector('#pickAll');
    if (pa) pa.addEventListener('click', function(){
      for (var i = 0; i < hits.length; i++) ST.searchSel[hits[i].item.q.id] = 1;
      ST.searchScroll = window.scrollY;
      renderSearch();
    });
    var pn = view.querySelector('#pickNone');
    if (pn) pn.addEventListener('click', function(){
      ST.searchSel = {};
      ST.searchScroll = window.scrollY;
      renderSearch();
    });

    // 底部：已选 → 一起刷
    bar.innerHTML = '';
    var selIds = [], seen = {};
    for (var id2 in ST.searchSel){
      if (ST.searchSel[id2] && QMAP[id2] && !seen[id2]){ seen[id2] = 1; selIds.push(id2); }
    }
    var n = selIds.length;
    bar.innerHTML = '<div class="bar-in">'
      + '<div class="bar-info">已选 <b>' + n + '</b> 题' + (n ? '（点题目可取消）' : '（点题目可多选）') + '</div>'
      + '<button class="btn" id="goSel"' + (n ? '' : ' disabled') + '>'
      + (n ? '开始刷这 ' + n + ' 题' : '先选题') + '</button></div>';
    var go = bar.querySelector('#goSel');
    if (go) go.addEventListener('click', function(){
      var qs = [];
      for (var i = 0; i < selIds.length; i++) if (QMAP[selIds[i]]) qs.push(QMAP[selIds[i]]);
      if (!qs.length) return;
      if (ST.shuffle) shuffleArr(qs);
      begin('search', qs);
    });

    ST.searchScroll = keepY;
    window.scrollTo(0, keepY);
  }

  function renderHome(){
    ST.view = 'home';
    subtitle.textContent = '错题本 · 不确定 · 收藏 · 乱序刷题';
    btnBack.style.display = 'none';
    var tN = todoIds().length, hN = historyIds().length, fN = favIds().length, uN = unsureIds().length;
    var hCnt = (ST.store.sessions || []).length;
    var html = '<div class="hero"><h1>电气设备题库</h1><p>'
      + DATA.meta.sessions + ' ' + metaUnit() + ' · ' + DATA.meta.chapters + ' 个章节 · 共 ' + DATA.meta.total + ' 题</p></div>';
    if (hasProgress()){
      var gp = ST.store.progress;
      html += '<button class="resume-card" id="resumeBtn">▶ 继续上次练习　第 '
        + (Math.min(gp.pos + 1, gp.queue.length)) + ' / ' + gp.queue.length + ' 题</button>';
    }
    html += '<div class="stats">'
      + '<div class="stat"><b>' + DATA.meta.total + '</b><span>题目总数</span></div>'
      + '<div class="stat"><b>' + tN + '</b><span>待刷错题</span></div>'
      + '<div class="stat"><b>' + uN + '</b><span>不确定</span></div>'
      + '<div class="stat"><b>' + fN + '</b><span>已收藏</span></div></div>';
    var sOK = storageOK();
    html += '<div class="stobox ' + (sOK ? 'ok' : 'bad') + '">'
      + (sOK
          ? '✅ 本地记录可用：错题本、不确定、收藏、进度都会保存在这台设备这个浏览器里（清浏览器数据会丢）'
          : '⚠️ 当前打开方式（' + location.protocol + '）不允许本地存储：可以做题，但错题本/收藏/进度不会保存。'
            + '请改用局域网地址（启动手机刷题.bat）或 https 链接打开')
      + '</div>';
    html += '<div class="menu">'
      + '<button class="mcard" data-go="select"><div class="mi">📋</div>'
      +   '<div><b>按章节 / 作业刷题</b><small>选章节定题数，随机抽题乱序刷</small></div>'
      +   '<div class="cnt">' + DATA.meta.total + ' 题</div></button>'
      + '<button class="mcard red" data-go="wrong"><div class="mi">📕</div>'
      +   '<div><b>错题本</b><small>待刷 ' + tN + ' · 历史 ' + hN + ' · 不确定 ' + uN + '</small></div>'
      +   '<div class="cnt"><b>' + tN + '</b></div></button>'
      + '<button class="mcard gold" data-go="fav"><div class="mi">⭐</div>'
      +   '<div><b>我的收藏</b><small>收藏的题目可随时单独刷</small></div>'
      +   '<div class="cnt"><b>' + fN + '</b></div></button>'
      + '<button class="mcard" data-go="search"><div class="mi" style="background:var(--brand-soft)">🔍</div>'
      +   '<div><b>搜题</b><small>题干和选项里都能搜，命中就列出来</small></div>'
      +   '<div class="cnt">' + DATA.meta.total + ' 题</div></button>'
      + '<button class="mcard" data-go="history" style="--x:0"><div class="mi" style="background:var(--warn-soft)">🕘</div>'
      +   '<div><b>练习回顾</b><small>每次练习的历史记录，点进去逐题看对错</small></div>'
      +   '<div class="cnt"><b>' + hCnt + '</b> 次</div></button>'
      + '</div>';

    html += '<div class="langrow"><span class="qlabel">语言</span>';
    for (var li = 0; li < LANGS.length; li++){
      html += '<button class="chip' + (ST.lang === LANGS[li].code ? ' on' : '') + '" data-lang="'
        + LANGS[li].code + '">' + LANGS[li].name + '</button>';
    }
    html += '</div>';
    view.innerHTML = html;
    applyI18nPage();
    view.querySelectorAll('[data-lang]').forEach(function(el){
      el.addEventListener('click', function(){ setLang(el.getAttribute('data-lang')); });
    });
    var rb = view.querySelector('#resumeBtn');
    if (rb) rb.addEventListener('click', function(){ resumeProgress(); });
    view.querySelectorAll('.mcard').forEach(function(el){
      el.addEventListener('click', function(){
        var go = el.getAttribute('data-go');
        if (go === 'select') renderSelect();
        else if (go === 'wrong') { ST.tab = 'todo'; renderWrong(); }
        else if (go === 'history') renderHistory();
        else if (go === 'search') { ST.searchKw = ''; ST.searchScroll = 0; renderSearch(); }
        else renderFav();
      });
    });
    bar.innerHTML = '';
  }

  /* ---------- 选章节/作业 ---------- */
  function renderSelect(){
    ST.view = 'select';
    subtitle.textContent = '按章节 / 作业选择，可随机抽题';
    btnBack.style.display = '';
    var html = '<div class="hero"><h1>选要刷的内容</h1>'
      + '<p>点章节可整章选中，也可以只勾某几次作业；设定题数会从已选范围里随机抽题。'
      + '共 ' + DATA.meta.sessions + ' ' + metaUnit() + ' · ' + DATA.meta.total + ' 题 · ' + DATA.meta.chapters + ' 个章节。</p></div>';
    html += '<div class="toolbar">'
      + '<button class="btn sm sec" data-act="all">全选全部</button>'
      + '<button class="btn sm sec" data-act="none">清空选择</button>'
      + '<div class="sp"></div>'
      + '<label class="switch sm' + (ST.shuffleOpts ? ' on' : '') + '" id="swopt">'
      + '<span class="track"></span><span>打乱选项</span></label>'
      + '<label class="switch sm' + (ST.paperMode ? ' on' : '') + '" id="swpaper">'
      + '<span class="track"></span><span>交卷后批改</span></label>'
      + '</div>';
    var chs = [], selTotal = 0;
    for (var ci = 0; ci < G.length; ci++){
      if (ST.sel[G[ci].id]){
        selTotal += G[ci].count;
        if (chs.indexOf(G[ci].chapter) < 0) chs.push(G[ci].chapter);
      }
    }
    var singleCh = chs.length === 1 ? chs[0] : '';
    var rt = rangeText(selTotal);
    var scopeTxt = singleCh ? '《' + esc(singleCh) + '》' : (chs.length ? '已选 ' + chs.length + ' 个章节' : '还没选章节');
    html += '<div class="quickbar"><span class="qlabel">题目范围</span>'
      + '<label class="limit">从第 <input id="startAt" type="number" min="1" placeholder="1"> 题</label>'
      + '<label class="limit">到第 <input id="endAt" type="number" min="1" placeholder="' + (selTotal || '') + '"> 题</label>'
      + '<button class="btn sm sec" id="rangeAll">整个范围</button>'
      + '<span class="hint-inline" id="rtHint">' + scopeTxt + ' 按顺序数 · 当前 <b>' + rt.text + '</b></span>'
      + '</div>';
    html += '<div class="quickbar"><span class="qlabel">限量抽取</span>'
      + '<button class="chip' + (!ST.limit ? ' on' : '') + '" data-q="0">范围内全部</button>'
      + '<button class="chip' + (ST.limit === 20 ? ' on' : '') + '" data-q="20">20 题</button>'
      + '<button class="chip' + (ST.limit === 50 ? ' on' : '') + '" data-q="50">50 题</button>'
      + '<button class="chip' + (ST.limit === 100 ? ' on' : '') + '" data-q="100">100 题</button>'
      + '<label class="limit">自定义 <input id="lim" type="number" min="1" max="' + DATA.meta.total + '" placeholder="题数"> 题</label>'
      + '<span class="hint-inline" id="limHint">' + (ST.limit
          ? '范围内' + (ST.pickMode === 'random' ? '随机' : '按顺序') + '取 ' + pickCount(selTotal) + ' 题'
          : '不限量，范围内 ' + rt.n + ' 题全上') + '</span>'
      + '</div>';
    html += '<div class="quickbar"><span class="qlabel">出题方式</span>'
      + '<span class="seg">'
      + '<button class="segbtn' + (ST.pickMode === 'order' ? ' on' : '') + '" data-pick="order">按顺序</button>'
      + '<button class="segbtn' + (ST.pickMode === 'random' ? ' on' : '') + '" data-pick="random">随机抽取</button>'
      + '</span>'
      + '<label class="switch sm' + (ST.shuffleQ ? ' on' : '') + '" id="swqord">'
      + '<span class="track"></span><span>打乱出题顺序</span></label>'
      + '<span class="hint-inline">' + (ST.pickMode === 'order'
          ? '范围内按题库原顺序取题' + (ST.shuffleQ ? '，取完再打乱做题顺序' : '')
          : '范围内随机抽题，题目顺序天然打乱') + '</span>'
      + '</div>';

    var byChapter = {}, order = [];
    for (var i = 0; i < G.length; i++){
      var g = G[i];
      if (!byChapter[g.chapter]) { byChapter[g.chapter] = { idx:g.chapterIndex, list:[] }; order.push(g.chapter); }
      byChapter[g.chapter].list.push(g);
    }
    for (var oi = 0; oi < order.length; oi++){
      var c = order[oi], item = byChapter[c], total = 0, onN = 0;
      for (var k = 0; k < item.list.length; k++){
        total += item.list[k].count;
        if (ST.sel[item.list[k].id]) onN++;
      }
      var chState = onN === 0 ? '' : (onN === item.list.length ? ' on' : ' half');
      html += '<section class="chapter"><div class="ch-head' + chState + '" data-ch="' + esc(c) + '">'
           + '<div class="cb">' + (onN === item.list.length ? '✓' : '') + '</div>'
           + '<div class="ch-idx">' + item.idx + '</div>'
           + '<div class="ch-name">' + esc(c) + '</div>'
           + '<div class="ch-meta">' + item.list.length + ' ' + metaUnit() + ' · ' + total + ' 题</div></div>';
      for (var j = 0; j < item.list.length; j++){
        var gg = item.list[j], on = !!ST.sel[gg.id];
        var tt = {单选题:0, 多选题:0, 判断题:0};
        for (var z = 0; z < gg.questions.length; z++) tt[gg.questions[z].type]++;
        html += '<div class="sess' + (on ? ' on' : '') + '" data-gid="' + gg.id + '">'
             + '<div class="cb">' + (on ? '✓' : '') + '</div>'
             + '<div class="sess-main">'
             +   '<div class="sess-t">' + esc(sessLabel(gg))
             +     (gg.hw ? '<span class="pill">' + esc(gg.hw) + '</span>' : '') + '</div>'
             +   '<div class="sess-s">' + (gg.chapter === sessLabel(gg) ? '' : '所属章节：' + esc(gg.chapter) + '　·　')
           +   '单选 ' + tt['单选题']
             +     ' / 多选 ' + tt['多选题'] + ' / 判断 ' + tt['判断题'] + '</div></div>'
             + '<div class="sess-n">共 <b>' + gg.count + '</b> 题</div></div>';
      }
      html += '</section>';
    }
    view.innerHTML = html;
    applyI18nPage();

    view.querySelectorAll('.sess').forEach(function(el){
      el.addEventListener('click', function(){
        var gid = el.getAttribute('data-gid');
        if (ST.sel[gid]) delete ST.sel[gid]; else ST.sel[gid] = true;
        save(); renderSelect();
      });
    });
    view.querySelector('[data-act="all"]').addEventListener('click', function(){
      for (var i = 0; i < G.length; i++) ST.sel[G[i].id] = true;
      save(); renderSelect();
    });
    view.querySelector('[data-act="none"]').addEventListener('click', function(){
      ST.sel = {}; save(); renderSelect();
    });
    view.querySelector('#swopt').addEventListener('click', function(){
      ST.shuffleOpts = !ST.shuffleOpts; save(); renderSelect();
    });
    view.querySelector('#swpaper').addEventListener('click', function(){
      ST.paperMode = !ST.paperMode; save(); renderSelect();
    });
    view.querySelectorAll('.ch-head').forEach(function(el){
      el.addEventListener('click', function(){
        var ch = el.getAttribute('data-ch'), list = [];
        for (var i = 0; i < G.length; i++) if (G[i].chapter === ch) list.push(G[i]);
        var on = 0;
        for (var j = 0; j < list.length; j++) if (ST.sel[list[j].id]) on++;
        var allOn = (on === list.length);
        for (var k = 0; k < list.length; k++){
          if (allOn) delete ST.sel[list[k].id]; else ST.sel[list[k].id] = true;
        }
        save(); renderSelect();
      });
    });
    view.querySelectorAll('.chip').forEach(function(el){
      el.addEventListener('click', function(){
        var q = parseInt(el.getAttribute('data-q'), 10);
        ST.limit = q > 0 ? q : null;
        save(); renderSelect();
      });
    });
    view.querySelectorAll('[data-pick]').forEach(function(el){
      el.addEventListener('click', function(){
        ST.pickMode = el.getAttribute('data-pick');
        save(); renderSelect();
      });
    });
    var sa = view.querySelector('#startAt');
    function refreshRangeUI(){
      var total = selCount().questions;
      var r = rangeText(total);
      var h1 = view.querySelector('#rtHint');
      if (h1) h1.innerHTML = scopeTxt + ' 按顺序数 · 当前 <b>' + r.text + '</b>';
      var h2 = view.querySelector('#limHint');
      if (h2) h2.innerHTML = ST.limit
        ? '范围内' + (ST.pickMode === 'random' ? '随机' : '按顺序') + '取 ' + pickCount(total) + ' 题'
        : '不限量，范围内 ' + r.n + ' 题全上';
      renderBar();
    }
    if (sa){
      if (ST.startAt > 1) sa.value = ST.startAt;
      sa.addEventListener('input', function(){
        var v = parseInt(sa.value, 10);
        ST.startAt = (v > 0) ? v : 1;
        save(); refreshRangeUI();
      });
    }
    var ea = view.querySelector('#endAt');
    if (ea){
      if (ST.endAt) ea.value = ST.endAt;
      ea.addEventListener('input', function(){
        var v = parseInt(ea.value, 10);
        ST.endAt = (v > 0) ? v : null;
        save(); refreshRangeUI();
      });
    }
    var ra = view.querySelector('#rangeAll');
    if (ra) ra.addEventListener('click', function(){
      ST.startAt = 1; ST.endAt = null; save(); renderSelect();
    });
    var sq = view.querySelector('#swqord');
    if (sq) sq.addEventListener('click', function(){
      ST.shuffleQ = !ST.shuffleQ; save(); renderSelect();
    });
    var lim = view.querySelector('#lim');
    if (lim){
      if (ST.limit) lim.value = ST.limit;
      lim.addEventListener('input', function(){
        var v = parseInt(lim.value, 10);
        ST.limit = (v > 0) ? v : null;
        save();
        view.querySelectorAll('.chip').forEach(function(c){
          var q = parseInt(c.getAttribute('data-q'), 10);
          var on = (q === 0 && !ST.limit) || (q > 0 && ST.limit === q);
          c.classList.toggle('on', on);
        });
        refreshRangeUI();
      });
    }
    renderBar();
  }

  function renderBar(){
    if (ST.view !== 'select'){ bar.innerHTML = ''; return; }
    var c = selCount();
    var rt = rangeText(c.questions);
    var willQ = pickCount(c.questions);
    var modeTxt = ST.pickMode === 'order' ? '按顺序' : '随机抽取';
    var scopeTxt2 = (c.chapters === c.sessions)
      ? '已选 <b>' + c.sessions + '</b> ' + metaUnit()
      : '已选 <b>' + c.chapters + '</b> 个章节 · <b>' + c.sessions + '</b> ' + metaUnit();
    bar.innerHTML = '<div class="bar-in">'
      + '<div class="bar-info">' + scopeTxt2 + ' · 共 <b>'
      + c.questions + '</b> 题<br>范围 <b>' + rt.text + '</b> · 本次 <b>' + modeTxt + '</b>'
      + ' 取 <b>' + willQ + '</b> 题' + (ST.pickMode === 'order' && ST.shuffleQ ? '（做题顺序已打乱）' : '')
      + '</div>'
      + '<button class="btn" id="go"' + (willQ ? '' : ' disabled') + '>'
      + (willQ ? '开始刷 ' + willQ + ' 题' : '没有题目') + '</button></div>';
    var go = bar.querySelector('#go');
    if (go) go.addEventListener('click', startNormal);
  }

  /* ---------- 错题本 ---------- */
  function renderWrong(){
    ST.view = 'wrong';
    subtitle.textContent = '错题本 · 答对后只从待刷移除';
    btnBack.style.display = '';
    var tIds = todoIds(), hIds = historyIds(), uIds = unsureIds();
    var ids = ST.tab === 'todo' ? tIds : (ST.tab === 'history' ? hIds : uIds);
    var html = '<div class="hero" style="padding-top:14px"><h1>错题本</h1>'
      + '<p>刷对一道错题后，它只从「待刷」消失，「历史」里永久保留；不确定的题单独存一栏。</p></div>';
    html += '<div class="tabs">'
      + '<button class="tab' + (ST.tab === 'todo' ? ' on' : '') + '" data-tab="todo">待刷 ' + tIds.length + '</button>'
      + '<button class="tab' + (ST.tab === 'history' ? ' on' : '') + '" data-tab="history">历史 ' + hIds.length + '</button>'
      + '<button class="tab' + (ST.tab === 'unsure' ? ' on' : '') + '" data-tab="unsure">不确定 ' + uIds.length + '</button>'
      + '</div>';
    html += '<div class="toolbar" style="margin-top:2px">'
      + '<span class="seg">'
      + '<button class="segbtn' + (ST.pickMode === 'order' ? ' on' : '') + '" data-pick="order">按顺序</button>'
      + '<button class="segbtn' + (ST.pickMode === 'random' ? ' on' : '') + '" data-pick="random">随机抽取</button>'
      + '</span>'
      + '<label class="switch sm' + (ST.shuffleOpts ? ' on' : '') + '" id="swopt">'
      + '<span class="track"></span><span>打乱选项</span></label>'
      + '<label class="switch sm' + (ST.shuffleQ ? ' on' : '') + '" id="swqord2">'
      + '<span class="track"></span><span>打乱出题顺序</span></label>'
      + '<label class="switch sm' + (ST.paperMode ? ' on' : '') + '" id="swpaper">'
      + '<span class="track"></span><span>交卷后批改</span></label>'
      + (ST.tab === 'history' && hIds.length
          ? '<button class="btn sm sec" id="clearHist" style="margin-left:auto">清空历史</button>' : '')
      + '</div>';
    var curCh = '', chSet = {};
    for (var ci2 = 0; ci2 < ids.length; ci2++){
      var cc = QMAP[ids[ci2]].chapter;
      if (!chSet[cc]) chSet[cc] = 1;
    }
    var chArr = Object.keys(chSet);
    curCh = chArr.length === 1 ? chArr[0] : '';
    html += '<div class="quickbar"><span class="qlabel">题目范围</span>'
      + '<label class="limit">从第 <input id="startAt2" type="number" min="1" placeholder="1"> 题</label>'
      + '<label class="limit">到第 <input id="endAt2" type="number" min="1" placeholder="' + (ids.length || '') + '"> 题</label>'
      + '<button class="btn sm sec" id="rangeAll2">整个范围</button>'
      + '<span class="hint-inline">' + (curCh ? '《' + esc(curCh) + '》' : (chArr.length ? chArr.length + ' 个章节' : '本范围'))
      + ' 共 ' + ids.length + ' 题，按入库顺序数（留空＝全部）</span>'
      + '</div>';

    if (!ids.length){
      var tips = {
        todo: ['待刷错题本是空的', '刷题时答错或跳过的题会自动进来'],
        history: ['历史错题本是空的', '答错过的题会永久记在这里'],
        unsure: ['还没有不确定题', '做题时点「🚩 不确定」就会记在这里，交卷后也能回看']
      };
      html += '<div class="empty"><b>' + tips[ST.tab][0] + '</b>' + tips[ST.tab][1] + '</div>';
    } else {
      for (var i = 0; i < ids.length; i++){
        var id = ids[i], it = QMAP[id], q = it.q;
        var h = ST.store.wrongHistory[id] || {}, u = ST.store.unsure[id] || {};
        var inTodo = !!ST.store.wrongTodo[id], fav = !!ST.store.fav[id];
        html += '<div class="qitem"><div class="qi-main"><div class="qi-t">' + esc(q.stem) + '</div>'
          + '<div class="qi-m"><span class="badge">' + esc(sessShort(it.gid)) + '</span>'
          + '<span class="badge gray">' + typeName(q.type) + '</span>'
          + (inTodo ? '<span class="badge bad">待刷</span>' : (h.wrong ? '<span class="badge ok">已过关</span>' : ''))
          + (h.wrong ? '<span>错 ' + h.wrong + ' 次' + (h.cleared ? ' · 过关 ' + h.cleared + ' 次' : '') + '</span>' : '')
          + (u.times ? '<span>不确定 ' + u.times + ' 次</span>' : '')
          + '<span>' + fmtDate(u.last || h.last) + '</span></div></div>'
          + (ST.tab === 'unsure'
              ? '<button class="star" data-del="' + esc(id) + '" title="移出不确定">✕</button>'
              : '<button class="star' + (fav ? ' on' : '') + '" data-fav="' + esc(id) + '" title="收藏">' + (fav ? '★' : '☆') + '</button>'
                + '<button class="star" data-del="' + esc(id) + '" title="' + (ST.tab === 'history' ? '从历史错题本删除' : '移出待刷') + '">✕</button>')
          + '</div>';
      }
    }
    view.innerHTML = html;
    applyI18nPage();

    view.querySelectorAll('.tab').forEach(function(el){
      el.addEventListener('click', function(){
        ST.tab = el.getAttribute('data-tab');
        if (ST.tab === 'todo') ST.src.todo = true;
        if (ST.tab === 'history') ST.src.history = true;
        if (ST.tab === 'unsure') ST.src.unsure = true;
        save(); renderWrong();
      });
    });
    view.querySelectorAll('[data-fav]').forEach(function(el){
      el.addEventListener('click', function(){ toggleFav(el.getAttribute('data-fav')); renderWrong(); });
    });
    view.querySelectorAll('[data-del]').forEach(function(el){
      el.addEventListener('click', function(){
        var id = el.getAttribute('data-del');
        if (ST.tab === 'unsure'){
          delete ST.store.unsure[id];
        } else if (ST.tab === 'history'){
          if (!confirm('从历史错题本里删除这道题？（不会影响收藏）')) return;
          delete ST.store.wrongHistory[id];
          delete ST.store.wrongTodo[id];
        } else {
          delete ST.store.wrongTodo[id];
        }
        save(); renderWrong();
      });
    });
    var ch = view.querySelector('#clearHist');
    if (ch) ch.addEventListener('click', function(){
      if (!confirm('清空全部历史错题（' + historyIds().length + ' 题）？此操作不可撤销。')) return;
      ST.store.wrongHistory = {};
      ST.store.wrongTodo = {};
      save(); renderWrong();
    });
    function poolIdsOf(){
      var pool = {};
      if (ST.src.todo) todoIds().forEach(function(x){ pool[x] = 1; });
      if (ST.src.history) historyIds().forEach(function(x){ pool[x] = 1; });
      if (ST.src.unsure) unsureIds().forEach(function(x){ pool[x] = 1; });
      return Object.keys(pool);
    }
    function refreshBar2(){
      var n0 = poolIdsOf().length;
      var r = rangeText(n0), n = pickCount(n0);
      var info = bar.querySelector('.bar-info');
      if (info) info.innerHTML = '抽题范围：待刷 ' + (ST.src.todo ? todoIds().length : 0)
        + ' + 历史 ' + (ST.src.history ? historyIds().length : 0)
        + ' + 不确定 ' + (ST.src.unsure ? unsureIds().length : 0)
        + ' = <b>' + n0 + '</b> 题<br>范围 <b>' + r.text + '</b> · 本次 <b>'
        + (ST.pickMode === 'order' ? '按顺序' : '随机抽取') + '</b> 取 <b>' + n + '</b> 题'
        + (ST.pickMode === 'order' && ST.shuffleQ ? '（做题顺序已打乱）' : '');
      var go = bar.querySelector('#go');
      if (go) go.textContent = '开刷 ' + n + ' 题';
    }
    var sa2 = view.querySelector('#startAt2');
    if (sa2){
      if (ST.startAt > 1) sa2.value = ST.startAt;
      sa2.addEventListener('input', function(){
        var v = parseInt(sa2.value, 10);
        ST.startAt = (v > 0) ? v : 1;
        save(); refreshBar2();
      });
    }
    var ea2 = view.querySelector('#endAt2');
    if (ea2){
      if (ST.endAt) ea2.value = ST.endAt;
      ea2.addEventListener('input', function(){
        var v = parseInt(ea2.value, 10);
        ST.endAt = (v > 0) ? v : null;
        save(); refreshBar2();
      });
    }
    var ra2 = view.querySelector('#rangeAll2');
    if (ra2) ra2.addEventListener('click', function(){
      ST.startAt = 1; ST.endAt = null; save(); renderWrong();
    });
    var sq2 = view.querySelector('#swqord2');
    if (sq2) sq2.addEventListener('click', function(){ ST.shuffleQ = !ST.shuffleQ; save(); renderWrong(); });
    view.querySelector('#swopt').addEventListener('click', function(){ ST.shuffleOpts = !ST.shuffleOpts; save(); renderWrong(); });
    view.querySelectorAll('[data-pick]').forEach(function(el){
      el.addEventListener('click', function(){ ST.pickMode = el.getAttribute('data-pick'); save(); renderWrong(); });
    });
    view.querySelector('#swpaper').addEventListener('click', function(){ ST.paperMode = !ST.paperMode; save(); renderWrong(); });

    bar.innerHTML = '';
    var poolIds = poolIdsOf();
    if (poolIds.length){
      bar.innerHTML = '<div class="bar-in">'
        + '<div class="bar-info"></div>'
        + '<button class="btn" id="go">开刷</button></div>';
      refreshBar2();
      bar.querySelector('#go').addEventListener('click', function(){ startWrongPool(poolIds); });
    } else {
      bar.innerHTML = '<div class="bar-in"><div class="bar-info">还没有勾选抽题来源：勾上「待刷 / 历史 / 不确定」任意一项即可开刷</div></div>';
    }
    // 抽题来源复选与题数选择放在列表上方（仅在 pages 顶部渲染）
    var srcbar = document.createElement('div');
    srcbar.className = 'srcbar';
    srcbar.innerHTML = '<span class="qlabel">抽题来源</span>'
      + '<label class="srcchk' + (ST.src.todo ? ' on' : '') + '" data-src="todo">待刷 ' + tIds.length + '</label>'
      + '<label class="srcchk' + (ST.src.history ? ' on' : '') + '" data-src="history">历史 ' + hIds.length + '</label>'
      + '<label class="srcchk' + (ST.src.unsure ? ' on' : '') + '" data-src="unsure">不确定 ' + uIds.length + '</label>'
      + '<span class="quickbar" style="margin:0"><span class="qlabel">随机抽</span>'
      + '<button class="chip' + (!ST.limit ? ' on' : '') + '" data-q="0">全部</button>'
      + '<button class="chip' + (ST.limit === 20 ? ' on' : '') + '" data-q="20">20</button>'
      + '<button class="chip' + (ST.limit === 50 ? ' on' : '') + '" data-q="50">50</button>'
      + '<label class="limit"><input id="lim2" type="number" min="1" placeholder="自定义"> 题</label></span>';
    var anchor = view.querySelector('.toolbar');
    anchor.parentNode.insertBefore(srcbar, anchor.nextSibling);
    srcbar.querySelectorAll('[data-src]').forEach(function(el){
      el.addEventListener('click', function(){
        var k = el.getAttribute('data-src');
        ST.src[k] = !ST.src[k];
        save(); renderWrong();
      });
    });
    srcbar.querySelectorAll('.chip').forEach(function(el){
      el.addEventListener('click', function(){
        var q = parseInt(el.getAttribute('data-q'), 10);
        ST.limit = q > 0 ? q : null;
        save(); renderWrong();
      });
    });
    var lim2 = srcbar.querySelector('#lim2');
    if (ST.limit) lim2.value = ST.limit;
    lim2.addEventListener('input', function(){
      var v = parseInt(lim2.value, 10);
      ST.limit = (v > 0) ? v : null;
      save();
      srcbar.querySelectorAll('.chip').forEach(function(c){
        var q = parseInt(c.getAttribute('data-q'), 10);
        var on = (q === 0 && !ST.limit) || (q > 0 && ST.limit === q);
        c.classList.toggle('on', on);
      });
      refreshBar2();
    });
  }

  /* ---------- 收藏 ---------- */
  function renderFav(){
    ST.view = 'fav';
    subtitle.textContent = '我的收藏';
    btnBack.style.display = '';
    var ids = favIds();
    var html = '<div class="hero" style="padding-top:14px"><h1>我的收藏</h1>'
      + '<p>刷题时点题目上的 ☆ 即可收藏，这里可以单独刷。</p></div>';
    html += '<div class="toolbar" style="margin-top:10px">'
      + '<span class="seg">'
      + '<button class="segbtn' + (ST.pickMode === 'order' ? ' on' : '') + '" data-pick="order">按顺序</button>'
      + '<button class="segbtn' + (ST.pickMode === 'random' ? ' on' : '') + '" data-pick="random">随机抽取</button>'
      + '</span>'
      + '<label class="switch sm' + (ST.shuffleOpts ? ' on' : '') + '" id="swopt">'
      + '<span class="track"></span><span>打乱选项</span></label>'
      + '<label class="switch sm' + (ST.shuffleQ ? ' on' : '') + '" id="swqord3">'
      + '<span class="track"></span><span>打乱出题顺序</span></label>'
      + '<label class="switch sm' + (ST.paperMode ? ' on' : '') + '" id="swpaper">'
      + '<span class="track"></span><span>交卷后批改</span></label>'
      + '<div class="sp"></div><span style="font-size:12.5px;color:var(--sub)">共 ' + ids.length + ' 题</span></div>';
    if (!ids.length){
      html += '<div class="empty"><b>还没有收藏的题</b>刷题时点右上角 ☆ 就能收藏</div>';
    } else {
      for (var i = 0; i < ids.length; i++){
        var id = ids[i], it = QMAP[id], q = it.q;
        html += '<div class="qitem"><div class="qi-main"><div class="qi-t">' + esc(q.stem) + '</div>'
          + '<div class="qi-m"><span class="badge">' + esc(sessShort(it.gid)) + '</span>'
          + '<span class="badge gray">' + typeName(q.type) + '</span>'
          + '<span>' + esc(it.chapter) + '</span>'
          + (ST.store.wrongHistory[id] ? '<span class="badge bad">曾做错</span>' : '')
          + (ST.store.unsure[id] ? '<span class="badge gold">不确定</span>' : '')
          + '</div></div><button class="star on" data-fav="' + esc(id) + '" title="取消收藏">★</button></div>';
      }
    }
    view.innerHTML = html;
    applyI18nPage();
    view.querySelectorAll('[data-fav]').forEach(function(el){
      el.addEventListener('click', function(){ toggleFav(el.getAttribute('data-fav')); renderFav(); });
    });
    view.querySelector('#swopt').addEventListener('click', function(){ ST.shuffleOpts = !ST.shuffleOpts; save(); renderFav(); });
    view.querySelector('#swqord3').addEventListener('click', function(){ ST.shuffleQ = !ST.shuffleQ; save(); renderFav(); });
    view.querySelectorAll('[data-pick]').forEach(function(el){
      el.addEventListener('click', function(){ ST.pickMode = el.getAttribute('data-pick'); save(); renderFav(); });
    });
    view.querySelector('#swpaper').addEventListener('click', function(){ ST.paperMode = !ST.paperMode; save(); renderFav(); });
    bar.innerHTML = '';
    if (ids.length){
      bar.innerHTML = '<div class="bar-in"><div class="bar-info">收藏 <b>' + ids.length + '</b> 题</div>'
        + '<button class="btn" id="go">开始刷收藏的题</button></div>';
      bar.querySelector('#go').addEventListener('click', function(){ startList('fav', ids); });
    }
  }

  /* ---------- 出题 ---------- */
  // 题目区间 [startAt, endAt]：1 起算，留空＝从头 / 到末尾，越界自动夹取
  function rangeOf(total){
    total = Math.max(0, total);
    var from = (ST.startAt > 1) ? Math.min(ST.startAt - 1, Math.max(0, total - 1)) : 0;
    var to = (ST.endAt && ST.endAt > 0) ? Math.min(ST.endAt, total) : total;
    if (to <= from) to = Math.min(total, from + 1);
    return { from: from, to: Math.max(to, from) };
  }
  function rangeSize(total){ var r = rangeOf(total); return Math.max(0, r.to - r.from); }
  function rangeText(total){
    var r = rangeOf(total), n = Math.max(0, r.to - r.from);
    var full = (ST.startAt <= 1) && (!ST.endAt || ST.endAt >= total);
    return { full: full, n: n, text: full ? '全部 ' + total + ' 题' : ('第 ' + (r.from + 1) + '–' + r.to + ' 题，共 ' + n + ' 题') };
  }
  function pickCount(total){
    var n = rangeSize(total);
    return ST.limit ? Math.min(ST.limit, n) : n;
  }
  function pickPool(qs, useStart){
    var arr = qs.slice();
    if (useStart){
      var r = rangeOf(arr.length);
      arr = arr.slice(r.from, r.to);
    }
    if (ST.pickMode === 'random'){
      shuffleArr(arr);                                   // 区间内随机抽取
      if (ST.limit) arr = arr.slice(0, ST.limit);        // 再按限量截断
    } else {
      if (ST.limit) arr = arr.slice(0, ST.limit);        // 顺序：区间内从头取 limit 题
      if (ST.shuffleQ) shuffleArr(arr);                  // 仅打乱出题顺序，抽取范围不变
    }
    return arr;
  }
  function startNormal(){
    var qs = [];
    for (var i = 0; i < G.length; i++){
      var g = G[i];
      if (!ST.sel[g.id]) continue;
      for (var j = 0; j < g.questions.length; j++) qs.push(QMAP[g.questions[j].id]);
    }
    if (!qs.length) return;
    begin('normal', pickPool(qs, true));
  }
  function startWrongPool(poolIds){
    var qs = [];
    for (var i = 0; i < poolIds.length; i++) if (QMAP[poolIds[i]]) qs.push(QMAP[poolIds[i]]);
    if (!qs.length) return;
    var m = (ST.src.todo && !ST.src.history && !ST.src.unsure) ? 'todo'
          : (ST.src.unsure && !ST.src.todo && !ST.src.history) ? 'unsure'
          : 'history';
    begin(m, pickPool(qs, true));
  }
  function startList(mode, ids){
    var qs = [];
    for (var i = 0; i < ids.length; i++) if (QMAP[ids[i]]) qs.push(QMAP[ids[i]]);
    if (!qs.length) return;
    begin(mode, pickPool(qs, false));
  }
  /* ---------- 断点续做 ---------- */
  function saveProgress(){
    if (ST.view !== 'quiz' || ST.review || ST.replay || !ST.queue.length) return;
    ST.store.progress = {
      mode: ST.mode, returnTo: ST.returnTo, pos: ST.pos,
      queue: ST.queue.map(function(it){ return it.q.id; }),
      ans: ST.ans.map(function(a){
        return { order: a.order.slice(), picked: a.picked.slice(), flagged: !!a.flagged, locked: !!a.locked, ok: a.ok };
      }),
      submitted: !!ST.submitted, paperMode: !!ST.paperMode, at: Date.now()
    };
    save();
  }
  function clearProgress(){
    if (ST.store.progress){ ST.store.progress = null; save(); }
  }
  function hasProgress(){
    var p = ST.store.progress;
    return !!(p && p.queue && p.queue.length && !p.submitted);
  }
  function resumeProgress(){
    var p = ST.store.progress;
    if (!p || !p.queue || !p.queue.length) return false;
    var qs = [];
    for (var i = 0; i < p.queue.length; i++){
      var it = QMAP[p.queue[i]];
      if (it) qs.push(it);
    }
    if (!qs.length){ clearProgress(); return false; }
    ST.mode = p.mode || 'normal';
    ST.returnTo = p.returnTo || ST.returnTo || 'select';
    ST.queue = qs;
    ST.pos = Math.max(0, Math.min(p.pos || 0, qs.length - 1));
    ST.ans = (p.ans && p.ans.length === qs.length) ? p.ans.map(function(a){
      return { order: a.order, picked: a.picked, flagged: !!a.flagged, locked: !!a.locked, ok: a.ok };
    }) : qs.map(function(it){ return { order: buildOrder(it.q), picked: [], flagged: false, locked: false, ok: null }; });
    ST.log = [];
    ST.submitted = !!p.submitted;
    ST.review = false; ST.replay = false; ST.backTo = null;
    ST.navOpen = false; ST.unsureOnly = false; ST.sessionSaved = false;
    ST.paperMode = (typeof p.paperMode === 'boolean') ? p.paperMode : ST.paperMode;
    renderQuiz();
    flash('已恢复上次进度：第 ' + (ST.pos + 1) + ' / ' + qs.length + ' 题');
    return true;
  }

  function begin(mode, qs){
    if (['select', 'search', 'wrong', 'fav', 'history'].indexOf(ST.view) >= 0) ST.returnTo = ST.view;
    ST.backTo = null;
    // 同一套题有未完成进度 → 自动续做
    var p = ST.store.progress;
    if (p && !p.submitted && p.queue && p.queue.length === qs.length && ST.view !== 'quiz'){
      var same = true;
      for (var si = 0; si < qs.length; si++) if (p.queue[si] !== qs[si].q.id){ same = false; break; }
      if (same && resumeProgress()) return;
    }
    ST.mode = mode;
    ST.queue = qs;
    ST.pos = 0;
    ST.log = [];
    ST.submitted = false;
    ST.review = false;
    ST.navOpen = false;
    ST.unsureOnly = false;
    ST.sessionSaved = false;
    ST.replay = false;
    ST.ans = qs.map(function(it){ return { order: buildOrder(it.q), picked: [], flagged: false, locked: false, ok: null }; });
    renderQuiz();
  }
  function buildOrder(q){
    var idx = [];
    for (var i = 0; i < q.opts.length; i++) idx.push(i);
    if (ST.shuffleOpts) shuffleArr(idx);
    return idx;
  }
  function correctDisp(q, order){
    var out = [];
    for (var i = 0; i < order.length; i++){
      if (q.ans.indexOf(q.opts[order[i]].k) >= 0) out.push(i);
    }
    return out;
  }

  /* ---------- 做题 ---------- */
  function qstrip(){
    var out = '<div class="qstrip">';
    for (var i = 0; i < ST.queue.length; i++){
      var a = ST.ans[i], cls = 'qdot';
      if (a.flagged) cls += ' flag';
      if (a.ok === true) cls += ' right';
      else if (a.ok === false) cls += ' wrong';
      if (i === ST.pos) cls += ' cur';
      out += '<button class="' + cls + '" data-i="' + i + '">' + (i + 1) + '</button>';
    }
    return out + '</div>';
  }

  function renderQuiz(keepScroll){
    ST.view = 'quiz';
    btnBack.style.display = '';
    bar.innerHTML = '';
    var y = window.scrollY;
    var it = ST.queue[ST.pos], q = it.q, a = ST.ans[ST.pos];
    var reviewing = ST.review;
    var showFb = reviewing || a.locked;
    subtitle.textContent = reviewing ? '回看本次题目（只读）'
      : (ST.mode === 'todo' ? '待刷错题本' : ST.mode === 'history' ? '历史错题本'
        : ST.mode === 'unsure' ? '不确定题' : ST.mode === 'fav' ? '我的收藏' : '按章节 / 作业刷题')
        + ' · 共 ' + ST.queue.length + ' 题' + (ST.shuffleQ ? ' · 顺序已打乱' : '')
        + (ST.paperMode ? ' · 交卷后批改' : '');

    var doneN = 0, flagN = 0, okN = 0, noN = 0;
    for (var i = 0; i < ST.ans.length; i++){
      if (ST.ans[i].picked.length) doneN++;
      if (ST.ans[i].flagged) flagN++;
      if (ST.ans[i].ok === true) okN++;
      if (ST.ans[i].ok === false) noN++;
    }
    var pct = Math.max(2, Math.round(doneN / ST.queue.length * 100));
    var fav = !!ST.store.fav[q.id];

    var html = '<div class="qhead">'
      + '<div class="idx">第 <b>' + (ST.pos + 1) + '</b> / ' + ST.queue.length + ' 题</div>'
      + '<div class="prog"><i style="width:' + pct + '%"></i></div>'
      + '<div class="score-mini">' + (reviewing || a.locked ? '<span class="ok">✓' + okN + '</span> <span class="no">✗' + noN + '</span>'
          : '已答 ' + doneN) + '</div></div>';

    html += '<div class="navrow">'
      + '<button class="nbtn" id="prev"' + (ST.pos === 0 ? ' disabled' : '') + '>◀ 上一题</button>'
      + '<button class="nbtn" id="openNav">第 ' + (ST.pos + 1) + ' / ' + ST.queue.length + ' 题 ▾</button>'
      + '<button class="nbtn" id="nextBtn"' + (ST.pos === ST.queue.length - 1 ? ' disabled' : '') + '>下一题 ▶</button>'
      + '<span style="flex:1 1 auto"></span>'
      + (!reviewing ? '<button class="nbtn flag' + (a.flagged ? ' on' : '') + '" id="flag">' + (a.flagged ? '🚩 已标记' : '🚩 不确定') + '</button>' : '')
      + (reviewing ? '<span class="nbtn" style="cursor:default;opacity:.85">本题' + (a.ok ? ' 答对' : ' 答错') + '</span>' : '')
      + '</div>';

    if (reviewing) html += qstrip();

    html += '<div class="qcard"><div class="tags">'
      + '<span class="tag">' + esc(typeName(q.type)) + '</span>'
      + '<span class="tag t2">' + q.score + ' 分</span>'
      + '<span class="tag t2">' + esc(sessLabel(it.session)) + '</span>'
      + (it.chapter === sessLabel(it.session) ? '' : '<span class="tag t2">' + esc(it.chapter) + '</span>')
      + '<button class="star' + (fav ? ' on' : '') + '" id="fav" title="收藏这道题">' + (fav ? '★' : '☆') + '</button>'
      + '</div><div class="stem">' + esc(q.stem) + '</div><div class="opts">';

    var order = a.order;
    for (var d = 0; d < order.length; d++){
      var opt = q.opts[order[d]];
      var isAns = q.ans.indexOf(opt.k) >= 0;
      var picked = a.picked.indexOf(d) >= 0;
      var cls = 'opt';
      if (showFb){
        if (isAns && picked) cls += ' ok';
        else if (isAns) cls += ' miss';
        else if (picked) cls += ' bad';
        else cls += ' dim';
      } else if (picked) cls += ' sel';
      html += '<button class="' + cls + '" data-d="' + d + '"' + (showFb ? ' disabled' : '') + '>'
           + '<span class="k">' + dispLetter(d) + '</span><span class="v">' + esc(opt.t) + '</span></button>';
    }
    html += '</div>';

    if (showFb){
      var cDisp = correctDisp(q, order).map(dispLetter);
      var pDisp = a.picked.slice().sort(function(x,z){ return x - z; }).map(dispLetter);
      html += '<div class="fb ' + (a.ok ? 'good' : 'evil') + '">'
           + (a.ok ? '<b>答对了</b>' : (a.picked.length ? '<b>答错了</b>' : '<b>未作答</b>'))
           + '　正确答案：<span class="ans">' + cDisp.join(' ') + '</span>'
           + '　你的选择：<span class="ans">' + (pDisp.length ? pDisp.join(' ') : '未作答') + '</span>'
           + (q.exp ? '<span class="exp">解析：' + esc(q.exp) + '</span>' : '')
           + (a.flagged ? '<span class="note">🚩 本题已加入「不确定」，交卷后会记录到不确定错题栏</span>' : '')
           + (ST.clearedTip ? '<span class="note">✓ 已从「待刷错题本」移除，历史错题本里仍然保留</span>' : '')
           + '</div>';
    }
    html += '</div>';

    var isLast = ST.pos === ST.queue.length - 1;
    html += '<div class="act">';
    if (reviewing){
      html += '<button class="btn" id="nextBtn2">' + (isLast ? (ST.replay ? '返回历史' : '返回结果') : '下一题') + '</button>';
      html += '<button class="btn sec" id="backResult">' + (ST.replay ? '返回历史' : '返回结果') + '</button>';
    } else if (ST.paperMode){
      html += '<button class="btn" id="nextBtn2">' + (isLast ? '交卷批改' : '下一题（提交后统一批改）') + '</button>';
      html += '<button class="btn sec" id="openNav2">题号</button>';
    } else {
      if (!a.locked){
        html += '<button class="btn" id="submit">提交答案</button>';
        html += '<button class="btn sec" id="skip">跳过</button>';
      } else {
        html += '<button class="btn" id="nextBtn2">' + (isLast ? '查看结果' : '下一题') + '</button>';
        html += '<button class="btn sec" id="openNav2">题号</button>';
      }
    }
    html += '</div>';

    if (ST.navOpen) html += navSheet(doneN, flagN);
    view.innerHTML = html;
    applyI18nPage();

    view.querySelectorAll('.opt').forEach(function(el){
      el.addEventListener('click', function(){
        if (showFb || reviewing) return;
        var d = parseInt(el.getAttribute('data-d'), 10);
        if (q.type === '多选题'){
          var k = a.picked.indexOf(d);
          if (k >= 0) a.picked.splice(k, 1); else a.picked.push(d);
          a.picked.sort(function(x,z){ return x - z; });
        } else {
          a.picked = [d];
        }
        renderQuiz(true);
      });
    });
    var pf = view.querySelector('#fav');
    if (pf) pf.addEventListener('click', function(){ toggleFav(q.id); renderQuiz(true); });
    var fl = view.querySelector('#flag');
    if (fl) fl.addEventListener('click', function(){
      a.flagged = !a.flagged;
      if (a.flagged) flash('已标记为不确定（交卷后进入不确定栏）');
      renderQuiz(true);
    });
    var pv = view.querySelector('#prev');
    if (pv) pv.addEventListener('click', function(){ if (ST.pos > 0){ ST.pos--; ST.clearedTip = false; renderQuiz(); } });
    var nb = view.querySelector('#nextBtn');
    if (nb) nb.addEventListener('click', function(){ goNext(); });
    var on = view.querySelector('#openNav');
    if (on) on.addEventListener('click', function(){ ST.navOpen = true; ST.unsureOnly = false; renderQuiz(true); });
    var on2 = view.querySelector('#openNav2');
    if (on2) on2.addEventListener('click', function(){ ST.navOpen = true; ST.unsureOnly = false; renderQuiz(true); });
    var sb = view.querySelector('#submit');
    if (sb) sb.addEventListener('click', submit);
    var sk = view.querySelector('#skip');
    if (sk) sk.addEventListener('click', skip);
    var n2 = view.querySelector('#nextBtn2');
    if (n2) n2.addEventListener('click', function(){
      if (reviewing){
        if (isLast){ if (ST.replay) renderHistory(); else renderResult(); }
        else { ST.pos++; renderQuiz(); }
        return;
      }
      if (ST.paperMode){
        if (isLast) gradeAll();
        else { ST.pos++; ST.clearedTip = false; renderQuiz(); }
        return;
      }
      if (isLast) renderResult();
      else { ST.pos++; ST.clearedTip = false; renderQuiz(); }
    });
    var br = view.querySelector('#backResult');
    if (br) br.addEventListener('click', function(){ if (ST.replay) renderHistory(); else renderResult(); });

    view.querySelectorAll('.qdot').forEach(function(el){
      el.addEventListener('click', function(){
        var i = parseInt(el.getAttribute('data-i'), 10);
        if (!isNaN(i)){ ST.pos = i; ST.clearedTip = false; renderQuiz(); }
      });
    });

    // 导航面板事件
    if (ST.navOpen){
      var ov = view.querySelector('#navOverlay');
      if (ov) ov.addEventListener('click', function(e){ if (e.target === ov){ ST.navOpen = false; renderQuiz(true); } });
      var cl = view.querySelector('#navClose');
      if (cl) cl.addEventListener('click', function(){ ST.navOpen = false; renderQuiz(true); });
      var so = view.querySelector('#onlyUnsure');
      if (so) so.addEventListener('click', function(){ ST.unsureOnly = !ST.unsureOnly; renderQuiz(true); });
      var gb = view.querySelector('#gradeBtn');
      if (gb) gb.addEventListener('click', gradeAll);
      view.querySelectorAll('.gcell').forEach(function(el){
        el.addEventListener('click', function(){
          var i = parseInt(el.getAttribute('data-i'), 10);
          if (!isNaN(i)){ ST.pos = i; ST.navOpen = false; renderQuiz(); }
        });
      });
    }

    if (keepScroll) window.scrollTo(0, y); else window.scrollTo({top:0, behavior:'instant'});
    saveProgress();
  }

  function navSheet(doneN, flagN){
    var cells = '', rightN = 0, wrongN = 0;
    var graded = !!(ST.review || ST.submitted);
    for (var i = 0; i < ST.queue.length; i++){
      var a = ST.ans[i];
      if (a.ok === true) rightN++;
      if (a.ok === false) wrongN++;
      if (ST.unsureOnly && !a.flagged) continue;
      var cls = 'gcell';
      if (a.flagged) cls += ' flag';                    // 绿底：不确定
      if (a.ok === true) cls += ' right';               // 蓝：答对
      else if (a.ok === false) cls += ' wrong';         // 红：答错
      else if (a.picked.length) cls += ' done';
      if (i === ST.pos) cls += ' cur';
      cells += '<button class="' + cls + '" data-i="' + i + '">' + (i + 1) + '</button>';
    }
    var un = 0;
    for (var j = 0; j < ST.ans.length; j++) if (!ST.ans[j].picked.length) un++;
    var head = graded
      ? '答对 ' + rightN + ' · 答错 ' + wrongN + ' · 🚩不确定 ' + flagN
      : '已答 ' + doneN + '/' + ST.queue.length + ' · 🚩不确定 ' + flagN;
    var legend = graded
      ? '<div class="legend">'
        + '<span><i class="d right"></i>答对</span>'
        + '<span><i class="d wrong"></i>答错</span>'
        + '<span><i class="d flaggreen"></i>不确定</span>'
        + '<span><i class="d wronggreen"></i>答错+不确定</span>'
        + '<span><i class="d cur"></i>当前</span>'
        + '<button class="chip' + (ST.unsureOnly ? ' on' : '') + '" id="onlyUnsure" style="margin-left:auto">只看不确定</button></div>'
      : '<div class="legend"><span><i class="d done"></i>已答</span><span><i class="d"></i>未答</span>'
        + '<span><i class="d flag"></i>不确定</span><span><i class="d cur"></i>当前</span>'
        + '<button class="chip' + (ST.unsureOnly ? ' on' : '') + '" id="onlyUnsure" style="margin-left:auto">只看不确定</button></div>';
    return '<div class="overlay" id="navOverlay"><div class="sheet">'
      + '<h3>题目导航<span>　' + head + '</span></h3>'
      + legend
      + '<div class="grid">' + (cells || '<div class="empty" style="grid-column:1/-1;padding:20px">本次还没有标记不确定的题</div>') + '</div>'
      + (!ST.review && !ST.submitted
          ? '<div style="display:flex;gap:10px;margin-top:16px">'
            + '<button class="btn" id="gradeBtn">交卷批改' + (un ? '（还剩 ' + un + ' 题）' : '') + '</button>'
            + '<button class="btn sec" id="navClose">继续做题</button></div>'
          : '<div style="margin-top:16px"><button class="btn sec" id="navClose" style="width:100%">关闭</button></div>')
      + '</div></div>';
  }

  function goNext(){
    if (ST.pos < ST.queue.length - 1){ ST.pos++; ST.clearedTip = false; renderQuiz(); }
    else if (ST.paperMode && !ST.review) gradeAll();
    else renderResult();
  }

  function submit(){
    var i = ST.pos, it = ST.queue[i], q = it.q, a = ST.ans[i];
    if (a.locked || ST.paperMode) return;
    if (!a.picked.length){ flash('先选一个答案'); return; }
    var keys = a.picked.map(function(d){ return q.opts[a.order[d]].k; });
    var ok = sameSet(keys, q.ans.split(''));
    a.locked = true; a.ok = ok;
    ST.log.push({ qid:q.id, idx:i, ok:ok, pickedKeys:keys });
    ST.clearedTip = false;
    applyResult(q, ok);
    if (a.flagged) markUnsure(q);
    renderQuiz();
  }
  function skip(){
    var i = ST.pos, it = ST.queue[i], q = it.q, a = ST.ans[i];
    if (a.locked || ST.paperMode) return;
    a.locked = true; a.ok = false; a.picked = [];
    ST.log.push({ qid:q.id, idx:i, ok:false, pickedKeys:[], skipped:true });
    ST.clearedTip = false;
    applyResult(q, false);
    if (a.flagged) markUnsure(q);
    renderQuiz();
  }

  function applyResult(q, ok){
    var now = Date.now();
    if (!ok){
      var h = ST.store.wrongHistory[q.id];
      if (!h) h = ST.store.wrongHistory[q.id] = { wrong:0, first:now, last:now, cleared:0 };
      h.wrong = (h.wrong || 0) + 1;
      h.last = now;
      ST.store.wrongTodo[q.id] = true;
    } else if (ST.mode === 'todo' || ST.mode === 'history' || ST.mode === 'unsure'){
      if (ST.store.wrongTodo[q.id]){
        delete ST.store.wrongTodo[q.id];
        ST.clearedTip = true;
      }
      var hh = ST.store.wrongHistory[q.id];
      if (hh) hh.cleared = (hh.cleared || 0) + 1;
    }
    save();
  }

  function gradeAll(){
    if (ST.submitted) return;
    var un = 0;
    for (var i = 0; i < ST.ans.length; i++) if (!ST.ans[i].picked.length) un++;
    if (un > 0 && !confirm('还有 ' + un + ' 题没作答，未作答将按答错记录。确定交卷？')) return;
    ST.log = [];
    for (var i2 = 0; i2 < ST.queue.length; i2++){
      var it = ST.queue[i2], q = it.q, a = ST.ans[i2];
      var keys = a.picked.map(function(d){ return q.opts[a.order[d]].k; });
      var ok = a.picked.length > 0 && sameSet(keys, q.ans.split(''));
      a.ok = ok; a.locked = true;
      ST.log.push({ qid:q.id, idx:i2, ok:ok, pickedKeys:keys, skipped:!a.picked.length });
      applyResult(q, ok);
      if (a.flagged) markUnsure(q);
    }
    ST.submitted = true;
    ST.navOpen = false;
    renderResult();
  }

  /* ---------- 结果 ---------- */
  function modeName(m){
    return m === 'todo' ? '错题本 · 待刷' : m === 'history' ? '错题本 · 历史'
         : m === 'unsure' ? '错题本 · 不确定' : m === 'fav' ? '我的收藏' : '按章节 / 作业练习';
  }
  function recordSession(ok, total, pct, score, full, flagN){
    if (ST.sessionSaved) return;
    ST.sessionSaved = true;
    var items = [];
    for (var i = 0; i < ST.log.length; i++){
      var r = ST.log[i];
      items.push({ q: r.qid, ok: !!r.ok, picked: r.pickedKeys || [], flag: !!(ST.ans[r.idx] && ST.ans[r.idx].flagged) });
    }
    var s = {
      id: 'S' + Date.now(), at: Date.now(), mode: ST.mode, title: modeName(ST.mode),
      total: total, ok: ok, pct: pct, score: Math.round(score * 10) / 10, full: Math.round(full * 10) / 10,
      flagged: flagN, items: items
    };
    if (!Array.isArray(ST.store.sessions)) ST.store.sessions = [];
    ST.store.sessions.unshift(s);
    if (ST.store.sessions.length > 60) ST.store.sessions.length = 60;
    save();
  }
  function replaySession(s){
    var qs = [], ans = [];
    for (var i = 0; i < (s.items || []).length; i++){
      var it = QMAP[s.items[i].q];
      if (!it) continue;
      var q = it.q, order = [], picked = [];
      for (var k = 0; k < q.opts.length; k++) order.push(k);
      (s.items[i].picked || []).forEach(function(letter){
        for (var z = 0; z < order.length; z++) if (q.opts[order[z]].k === letter) picked.push(z);
      });
      qs.push(it);
      ans.push({ order: order, picked: picked, flagged: !!s.items[i].flag, locked: true, ok: !!s.items[i].ok });
    }
    if (!qs.length){ flash('这次记录里的题目已不在题库中'); return; }
    ST.mode = s.mode || 'normal';
    ST.queue = qs; ST.pos = 0; ST.ans = ans;
    ST.log = s.items.map(function(x, i){ return { qid: x.q, idx: i, ok: !!x.ok, pickedKeys: x.picked || [] }; });
    ST.submitted = true; ST.review = true; ST.replay = true;
    ST.sessionSaved = true; ST.navOpen = false; ST.clearedTip = false;
    renderQuiz();
  }

  function renderHistory(){
    ST.view = 'history';
    subtitle.textContent = '练习回顾 · 历史记录';
    btnBack.style.display = '';
    var list = ST.store.sessions || [];
    var html = '<div class="hero" style="padding-top:14px"><h1>练习回顾</h1>'
      + '<p>每次做完的练习都会留一条记录，点进去能逐题看对错（最近 60 次）。</p></div>';
    html += '<div class="toolbar" style="margin-top:6px">'
      + '<span class="hint-inline">共 <b>' + list.length + '</b> 条记录</span>'
      + '<div class="sp"></div>'
      + (list.length ? '<button class="btn sm sec" id="clearHist2">清空记录</button>' : '')
      + '</div>';
    if (!list.length){
      html += '<div class="empty"><b>还没有练习记录</b>做完一次练习（交卷或逐题提交到结果页）后就会自动记一条</div>';
    } else {
      for (var i = 0; i < list.length; i++){
        var s = list[i];
        var d = new Date(s.at);
        var pad = function(n){ return (n < 10 ? '0' : '') + n; };
        var when = (d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
        var color = s.pct >= 80 ? 'var(--ok)' : (s.pct >= 60 ? 'var(--warn)' : 'var(--bad)');
        html += '<div class="hist" data-sid="' + esc(s.id) + '">'
          + '<div class="h-pct" style="color:' + color + '">' + s.pct + '%</div>'
          + '<div class="h-main"><div class="h-t">' + esc(s.title) + '</div>'
          + '<div class="h-m"><span>' + when + '</span>'
          + '<span>' + s.total + ' 题 · 对 ' + s.ok + ' · 错 ' + (s.total - s.ok) + '</span>'
          + (s.flagged ? '<span class="badge ok">不确定 ' + s.flagged + '</span>' : '')
          + '<span>得分 ' + s.score + ' / ' + s.full + '</span></div></div>'
          + '<div class="h-go">查看 ›</div></div>';
      }
    }
    view.innerHTML = html;
    applyI18nPage();
    view.querySelectorAll('.hist').forEach(function(el){
      el.addEventListener('click', function(){
        var sid = el.getAttribute('data-sid');
        for (var i = 0; i < ST.store.sessions.length; i++){
          if (ST.store.sessions[i].id === sid) { replaySession(ST.store.sessions[i]); return; }
        }
      });
    });
    var ch = view.querySelector('#clearHist2');
    if (ch) ch.addEventListener('click', function(){
      if (!confirm('清空全部练习记录？（不影响错题本和收藏）')) return;
      ST.store.sessions = []; save(); renderHistory();
    });
    bar.innerHTML = '';
  }

  function snapshotResult(){
    return {
      mode: ST.mode,
      queue: ST.queue.slice(),
      ans: ST.ans.map(function(a){
        return { order: a.order.slice(), picked: a.picked.slice(), flagged: !!a.flagged, locked: !!a.locked, ok: a.ok };
      }),
      log: ST.log.map(function(x){
        return { qid: x.qid, idx: x.idx, ok: !!x.ok, pickedKeys: (x.pickedKeys || []).slice() };
      })
    };
  }
  function restoreResult(s){
    ST.mode = s.mode; ST.queue = s.queue; ST.ans = s.ans; ST.log = s.log;
    ST.submitted = true; ST.review = false; ST.replay = false; ST.backTo = null;
    renderResult();
  }
  function backLabel(){
    var t = ST.returnTo;
    if (t === 'search') return '回搜题';
    if (t === 'wrong') return '回错题本';
    if (t === 'fav') return '回收藏';
    if (t === 'history') return '回练习回顾';
    return '重新选卷';
  }
  function goReturn(){
    var t = ST.backTo || ST.returnTo || 'select';
    ST.backTo = null;
    if (t === 'search') return renderSearch();
    if (t === 'wrong') return renderWrong();
    if (t === 'fav') return renderFav();
    if (t === 'history') return renderHistory();
    if (t === 'home') return renderHome();
    return renderSelect();
  }

  function renderResult(){
    ST.view = 'result';
    clearProgress();
    btnBack.style.display = '';
    bar.innerHTML = '';
    ST.navOpen = false;
    var total = ST.log.length, ok = 0, score = 0, full = 0, wrong = [], flagN = 0;
    for (var i = 0; i < ST.log.length; i++){
      var r = ST.log[i], q = QMAP[r.qid].q;
      full += q.score;
      if (r.ok){ ok++; score += q.score; } else wrong.push(r);
    }
    for (var j = 0; j < ST.ans.length; j++) if (ST.ans[j].flagged) flagN++;
    var pct = total ? Math.round(ok / total * 100) : 0;
    recordSession(ok, total, pct, score, full, flagN);
    subtitle.textContent = '本次练习结果';
    var html = '<div class="hero" style="padding-top:18px"><h1>练习完成</h1>'
      + '<p>共 ' + total + ' 题，答对 ' + ok + ' 题' + (wrong.length ? '，错 ' + wrong.length + ' 题' : '，全对')
      + (flagN ? '，其中不确定 ' + flagN + ' 题' : '') + '。</p></div>';
    html += '<div class="ring"><div class="circle" style="--p:' + pct + '%">'
      + '<div class="in"><b>' + pct + '%</b><span>正确率</span></div></div>'
      + '<div class="rsum">答对 <b>' + ok + '</b> / ' + total + ' 题<br>'
      + '按原卷分值：<b>' + (Math.round(score * 10) / 10) + '</b> / ' + (Math.round(full * 10) / 10) + ' 分<br>'
      + '待刷错题本 <b>' + todoIds().length + '</b> 题 · 不确定栏 <b>' + unsureIds().length + '</b> 题</div></div>';

    html += '<div class="act" style="margin-top:16px">'
      + '<button class="btn" id="reviewAll">查看本次全部题目</button>'
      + (wrong.length ? '<button class="btn sec" id="redo">重做错题</button>' : '')
      + '</div>';
    html += '<div class="act" style="margin-top:-6px">'
      + '<button class="btn sec" id="back">' + backLabel() + '</button>'
      + (ST.prevResult ? '<button class="btn sec" id="prevRes">回看上一轮</button>' : '')
      + (flagN ? '<button class="btn sec" id="toUnsure">看不确定 ' + flagN + ' 题</button>' : '')
      + '</div>';

    if (wrong.length){
      html += '<div class="h2">错题回顾<span class="ln"></span></div><div class="rlist">';
      for (var k = 0; k < wrong.length; k++){
        var w = wrong[k], qq = QMAP[w.qid].q, gid = QMAP[w.qid].gid;
        var isFlag = !!(ST.ans[w.idx] && ST.ans[w.idx].flagged);
        html += '<div class="ritem clickable" data-i="' + w.idx + '"><div class="rs">'
          + '<span class="badge bad">错</span> '
          + (isFlag ? '<span class="badge ok">不确定</span> ' : '')
          + '<span class="qt">第' + gid + '次·' + esc(typeName(qq.type)) + '</span>'
          + esc(qq.stem) + '</div><div class="ra">你的答案：<span class="y">'
          + (w.pickedKeys.length ? esc(w.pickedKeys.join(' ')) : '未作答')
          + '</span>　正确答案：<span class="c">' + esc(letters(qq.ans).join(' ')) + '</span>'
          + '<span class="hint-inline">　点击查看这道题 ›</span></div></div>';
      }
      html += '</div>';
    }
    view.innerHTML = html;
    applyI18nPage();

    view.querySelector('#reviewAll').addEventListener('click', function(){
      ST.replay = false; ST.review = true; ST.pos = 0; renderQuiz();
    });
    view.querySelectorAll('.ritem.clickable').forEach(function(el){
      el.addEventListener('click', function(){
        var i = parseInt(el.getAttribute('data-i'), 10);
        if (isNaN(i)) return;
        ST.replay = false; ST.review = true; ST.pos = i; renderQuiz();
      });
    });
    var rd = view.querySelector('#redo');
    if (rd) rd.addEventListener('click', function(){
      ST.prevResult = snapshotResult();       // 重做前留一份，可回看
      var qs = [];
      for (var i = 0; i < wrong.length; i++) qs.push(QMAP[wrong[i].qid]);
      begin(ST.mode, pickPool(qs));
    });
    var pr = view.querySelector('#prevRes');
    if (pr) pr.addEventListener('click', function(){
      var cur = snapshotResult();
      var prev = ST.prevResult;
      ST.prevResult = cur;
      restoreResult(prev);
    });
    view.querySelector('#back').addEventListener('click', goReturn);
    var tu = view.querySelector('#toUnsure');
    if (tu) tu.addEventListener('click', function(){
      ST.backTo = 'result'; ST.tab = 'unsure'; renderWrong();
    });
    window.scrollTo({top:0, behavior:'instant'});
  }

  /* ---------- 全局 ---------- */
  function goBack(){
    if (ST.backTo === 'result'){ ST.backTo = null; return renderResult(); }
    if (ST.view === 'home') return;
    if (ST.view === 'quiz'){
      if (ST.review){ return ST.replay ? renderHistory() : renderResult(); }
      saveProgress();
      return goReturn();
    }
    if (ST.view === 'result') return goReturn();
    if (ST.view === 'select') return renderHome();
    return renderHome();
  }
  btnBack.addEventListener('click', goBack);
  logo.addEventListener('click', function(){ if (ST.view !== 'home' && ST.view !== 'quiz') renderHome(); });

  document.addEventListener('keydown', function(e){
    if (ST.view !== 'quiz' || ST.review) return;
    var a = ST.ans[ST.pos], q = ST.queue[ST.pos].q;
    if (/^[A-H]$/.test(e.key.toUpperCase())){
      if (a.locked) return;
      var d = e.key.toUpperCase().charCodeAt(0) - 65;
      if (d >= a.order.length) return;
      if (q.type === '多选题'){
        var k = a.picked.indexOf(d);
        if (k >= 0) a.picked.splice(k, 1); else a.picked.push(d);
        a.picked.sort(function(x,z){ return x - z; });
      } else a.picked = [d];
      renderQuiz(true);
      e.preventDefault();
    } else if (e.key === 'Enter'){
      if (ST.paperMode){ if (ST.pos === ST.queue.length - 1) gradeAll(); else goNext(); }
      else if (!a.locked) submit(); else goNext();
      e.preventDefault();
    } else if (e.key === 'ArrowLeft'){ if (ST.pos > 0){ ST.pos--; renderQuiz(); } }
    else if (e.key === 'ArrowRight'){ if (ST.pos < ST.queue.length - 1){ ST.pos++; renderQuiz(); } }
  });

  renderHome();
})();