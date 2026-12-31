/* ألعاب الأطفال — تطبيق صغير بألعاب أصلية */
(function () {
  "use strict";

  var screenEl = document.getElementById("screen");
  var titleEl = document.getElementById("title");
  var starsEl = document.getElementById("stars");
  var starCountEl = document.getElementById("starCount");
  var backBtn = document.getElementById("backBtn");

  var HOME_TITLE = "🧸 ألعاب الأطفال";
  var ROUNDS = target;

  var state = {
    stars: Number(localStorage.getItem("kids_stars") || 0),
  };
  var timers = [];
  var activeGame = null;

  /* ---------- Saved progress (on this device) ---------- */
  function loadProgress() {
    try {
      var raw = localStorage.getItem("kids_progress");
      var p = raw ? JSON.parse(raw) : null;
      if (!p || typeof p !== "object") p = {};
      if (!p.professions || typeof p.professions !== "object") p.professions = {};
      if (!p.best || typeof p.best !== "object") p.best = {};
      return p;
    } catch (e) {
      return { professions: {}, best: {} };
    }
  }
  var progress = loadProgress();
  function saveProgress() {
    try {
      localStorage.setItem("kids_progress", JSON.stringify(progress));
    } catch (e) {
      /* ignore storage errors */
    }
  }
  function getProfessionProgress(profName) {
    var rec = progress.professions[profName];
    if (!rec || typeof rec !== "object") rec = {};
    if (typeof rec.done !== "boolean") rec.done = false;
    if (typeof rec.best !== "number") rec.best = 0;
    if (!Array.isArray(rec.placed)) rec.placed = [];
    progress.professions[profName] = rec;
    return rec;
  }
  function countDoneProfessions() {
    return PROFESSIONS.filter(function (prof) {
      return getProfessionProgress(prof.name).done;
    }).length;
  }
  function recordBest(gameId, score) {
    if (!gameId || !score) return false;
    var prev = Number(progress.best[gameId] || 0);
    if (score > prev) {
      progress.best[gameId] = score;
      saveProgress();
      return true;
    }
    return false;
  }

  function resetAll() {
    state.stars = 0;
    try {
      localStorage.removeItem("kids_stars");
      localStorage.removeItem("kids_progress");
    } catch (e) {
      /* ignore storage errors */
    }
    progress = { professions: {}, best: {} };
    paintStars();
  }

  /* ---------- Helpers ---------- */
  function later(fn, ms) {
    var t = setTimeout(fn, ms);
    timers.push(t);
    return t;
  }
  function clearTimers() {
    timers.forEach(clearTimeout);
    timers = [];
  }
  function shuffle(list) {
    var arr = list.slice();
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }
  function pick(list) {
    return list[Math.floor(Math.random() * list.length)];
  }
  function setDisabled(list, value) {
    Array.prototype.forEach.call(list, function (el) {
      el.disabled = value;
    });
  }
  function flashClass(el, cls, ms) {
    el.classList.add(cls);
    later(function () {
      el.classList.remove(cls);
    }, ms);
  }

  /* ---------- Webhooks (Svix) ---------- */
  function notifyWebhook(type, data) {
    if (typeof fetch !== "function") return;
    try {
      fetch("/api/webhooks/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: type, data: data }),
        keepalive: true,
      }).catch(function () {
        /* webhook errors must not break the game */
      });
    } catch (e) {
      /* ignore network errors */
    }
  }

  /* ---------- Stars ---------- */
  function paintStars() {
    starCountEl.textContent = String(state.stars);
  }
  function addStar() {
    state.stars += 1;
    try {
      localStorage.setItem("kids_stars", String(state.stars));
    } catch (e) {
      /* ignore storage errors */
    }
    paintStars();
    notifyWebhook("star.earned", { totalStars: state.stars });
    starsEl.classList.add("pop");
    later(function () {
      starsEl.classList.remove("pop");
    }, 180);
  }

  /* ---------- Sounds ---------- */
  var audioCtx = null;
  function tone(freq, dur, type) {
    try {
      if (!audioCtx) {
        var Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        audioCtx = new Ctx();
      }
      if (audioCtx.state === "suspended") audioCtx.resume();
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      osc.type = type || "sine";
      osc.frequency.value = freq;
      gain.gain.value = 0.07;
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      var now = audioCtx.currentTime;
      osc.start(now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.stop(now + dur);
    } catch (e) {
      /* sound is optional */
    }
  }
  function soundClick() {
    tone(520, 0.08);
  }
  function soundGood() {
    tone(660, 0.12);
    later(function () {
      tone(880, 0.18);
    }, 110);
  }
  function soundBad() {
    tone(190, 0.22, "sawtooth");
  }

  /* ---------- Arabic speech (browser voice) ---------- */
  function pickArabicVoice() {
    if (!window.speechSynthesis || typeof window.SpeechSynthesisUtterance !== "function") return null;
    var voices = window.speechSynthesis.getVoices() || [];
    var arabic = voices.filter(function (v) {
      return /^ar([-_]|$)/i.test(v.lang || "");
    });
    if (!arabic.length) return null;
    var saudi = arabic.filter(function (v) {
      return /^ar[-_]SA/i.test(v.lang);
    })[0];
    return saudi || arabic[0];
  }
  function speakArabic(text) {
    try {
      if (!window.speechSynthesis || typeof window.SpeechSynthesisUtterance !== "function") return;
      window.speechSynthesis.cancel();
      var utter = new SpeechSynthesisUtterance(text);
      utter.lang = "ar-SA";
      var voice = pickArabicVoice();
      if (voice) utter.voice = voice;
      utter.rate = 0.85;
      utter.pitch = 1.1;
      window.speechSynthesis.speak(utter);
    } catch (e) {
      /* speech is optional */
    }
  }
  function stopSpeech() {
    try {
      if (window.speechSynthesis) window.speechSynthesis.cancel();
    } catch (e) {
      /* ignore speech errors */
    }
  }

  /* ---------- Generic quiz engine (count, letters, shapes and more) ---------- */
  function runQuiz(config) {
    clearTimers();
    titleEl.textContent = config.title;
    backBtn.hidden = false;

    var round = 0;
    var earned = 0;
    var seenAnswers = new Set();

    function nextRound() {
      clearTimers();
      if (round === ROUNDS) {
        winScreen(config.title, config.winMessage, earned, config.restart);
        return;
      }
      round++;
      var data = config.makeRound();
      for(var tries=0;tries<300&&seenAnswers.has(data.answer);tries++)data=config.makeRound();
      seenAnswers.add(data.answer);
      var opts = shuffle(data.options);

      screenEl.innerHTML =
        '<p class="hint">الجولة ' + round + " من " + ROUNDS + " — " + data.question + "</p>" +
        data.body +
        '<div class="options" id="opts"></div>';

      var optsEl = document.getElementById("opts");
      opts.forEach(function (value) {
        var b = document.createElement("button");
        b.className = "opt" + (config.optionClass ? " " + config.optionClass : "");
        b.textContent = value;
        b.addEventListener("click", function () {
          if (b.disabled) return;
          if (value === data.answer) {
            b.classList.add("good");
            addStar();
            earned++;
            soundGood();
            setDisabled(optsEl.children, true);
            later(nextRound, 700);
          } else {
            b.classList.add("bad");
            b.disabled = true;
            soundBad();
          }
        });
        optsEl.appendChild(b);
      });
    }

    nextRound();
  }

  function pickOptions(correct, pool, count) {
    count=cfg.level+2;
    pool=Array.from(new Set(pool));
    var set = [correct];
    var candidates = shuffle(pool.filter(function (x) {
      return x !== correct;
    }));
    for (var i = 0; i < candidates.length && set.length < count; i++) {
      set.push(candidates[i]);
    }
    return set;
  }

  /* ---------- Game 1: Memory ---------- */
  var MEMORY_EMOJIS = ["🦁", "🐘", "🍎", "🚗", "⭐", "🌸"];

  function startMemory() {
    clearTimers();
    titleEl.textContent = "🃏 لعبة الذاكرة";
    backBtn.hidden = false;

    var deck = shuffle(MEMORY_EMOJIS.concat(MEMORY_EMOJIS));
    var first = null;
    var lock = false;
    var matched = 0;
    var earned = 0;

    screenEl.innerHTML =
      '<p class="hint">اقلب بطاقتين واعثر على الزوج المتشابه.</p>' +
      '<div class="memory-grid" id="grid"></div>';

    var grid = document.getElementById("grid");
    deck.forEach(function (emoji) {
      var card = document.createElement("button");
      card.className = "mem-card";
      card.dataset.emoji = emoji;
      card.innerHTML = '<span class="mem-face">?</span>';
      card.addEventListener("click", function () {
        flip(card);
      });
      grid.appendChild(card);
    });

    function flip(card) {
      if (lock || card.classList.contains("open") || card.classList.contains("done")) return;
      card.classList.add("open");
      card.querySelector(".mem-face").textContent = card.dataset.emoji;
      soundClick();

      if (!first) {
        first = card;
        return;
      }

      lock = true;
      if (first.dataset.emoji === card.dataset.emoji) {
        first.classList.add("done");
        card.classList.add("done");
        first = null;
        matched++;
        earned++;
        addStar();
        soundGood();
        lock = false;
        if (matched === MEMORY_EMOJIS.length) {
          later(function () {
            winScreen("🃏 لعبة الذاكرة", "وجدت كل الأزواج المتشابهة!", earned, startMemory);
          }, 700);
        }
      } else {
        soundBad();
        var a = first;
        first = null;
        later(function () {
          a.classList.remove("open");
          card.classList.remove("open");
          a.querySelector(".mem-face").textContent = "?";
          card.querySelector(".mem-face").textContent = "?";
          lock = false;
        }, 800);
      }
    }
  }

  /* ---------- Game 2: Counting ---------- */
  var COUNT_EMOJIS = ["🍓", "🎈", "🐥", "🍪", "🐞", "🧁", "🚀", "🌟"];
  var NUMBER_POOL = Array.from({length:10+cfg.level*2},function(_,i){return i+1;});

  function startCount() {
    runQuiz({
      title: "🔢 لعبة العدّ",
      winMessage: "أحسنت! عدّدت كل المجموعات.",
      restart: startCount,
      optionClass: "",
      makeRound: function () {
        var n = 1 + Math.floor(Math.random() * (10+cfg.level*2));
        var emoji = pick(COUNT_EMOJIS);
        var body = '<div class="count-items">';
        for (var i = 0; i < n; i++) {
          body += '<span class="count-emoji">' + emoji + "</span>";
        }
        body += "</div>";
        return {
          question: "كم عدد العناصر؟",
          body: body,
          answer: String(n),
          options: pickOptions(String(n), NUMBER_POOL.map(String), 4),
        };
      },
    });
  }

  /* ---------- Game 3: Letters ---------- */
  var LETTER_ITEMS = [
    { emoji: "🍎", word: "تفاحة", letter: "ت" },
    { emoji: "🐘", word: "فيل", letter: "ف" },
    { emoji: "🚗", word: "سيارة", letter: "س" },
    { emoji: "🏠", word: "بيت", letter: "ب" },
    { emoji: "🌙", word: "قمر", letter: "ق" },
    { emoji: "☀️", word: "شمس", letter: "ش" },
    { emoji: "🍌", word: "موز", letter: "م" },
    { emoji: "🌸", word: "وردة", letter: "و" },
    { emoji: "🦁", word: "أسد", letter: "أ" },
    { emoji: "🍞", word: "خبز", letter: "خ" },
    { emoji: "🥛", word: "حليب", letter: "ح" },
    { emoji: "🐟", word: "سمكة", letter: "س" },
    { emoji: "🐄", word: "بقرة", letter: "ب" },
    { emoji: "🍇", word: "عنب", letter: "ع" },
    { emoji: "🐝", word: "نحلة", letter: "ن" },
    { emoji: "🐱", word: "قطة", letter: "ق" },
    { emoji: "🥚", word: "بيضة", letter: "ب" },
    { emoji: "🐦", word: "عصفور", letter: "ع" },
  ];
  var ALL_LETTERS = ["أ", "ب", "ت", "ح", "خ", "ر", "س", "ش", "ع", "ف", "ق", "م", "ن", "و"];

  function startLetters() {
    var queue = shuffle(LETTER_ITEMS);
    var used = 0;

    runQuiz({
      title: "🔤 لعبة الحروف",
      winMessage: "أحسنت! تعرف على الحروف الأولى للكلمات.",
      restart: startLetters,
      optionClass: "",
      makeRound: function () {
        var item = queue[used % queue.length];
        used++;
        return {
          question: "بأي حرف تبدأ الكلمة؟",
          body:
            '<div class="letter-word">' +
            '<span class="letter-emoji">' + item.emoji + "</span>" +
            '<span class="letter-text">' + item.word + "</span>" +
            "</div>",
          answer: item.letter,
          options: pickOptions(item.letter, ALL_LETTERS, 3),
        };
      },
    });
  }

  /* ---------- Game 4: Shapes ---------- */
  var SHAPES = [
    { name: "دائرة", svg: '<circle cx="50" cy="50" r="42"/>' },
    { name: "مربع", svg: '<rect x="10" y="10" width="80" height="80" rx="6"/>' },
    { name: "مثلث", svg: '<polygon points="50,8 94,90 6,90"/>' },
    {
      name: "نجمة",
      svg: '<polygon points="50,5 61,38 96,38 68,59 79,93 50,72 21,93 32,59 4,38 39,38"/>',
    },
    {
      name: "قلب",
      svg: '<path d="M50 88 C20 66 6 48 6 32 C6 18 17 8 30 8 C39 8 46 13 50 21 C54 13 61 8 70 8 C83 8 94 18 94 32 C94 48 80 66 50 88 Z"/>',
    },
    { name: "معيّن", svg: '<polygon points="50,6 94,50 50,94 6,50"/>' },
  ];
  SHAPES.push({name:"مستطيل",svg:'<rect x="8" y="28" width="84" height="44"/>'},{name:"بيضاوي",svg:'<ellipse cx="50" cy="50" rx="42" ry="28"/>'},{name:"خماسي",svg:'<polygon points="50,6 94,38 77,90 23,90 6,38"/>'},{name:"سداسي",svg:'<polygon points="25,8 75,8 97,50 75,92 25,92 3,50"/>'});
  var SHAPE_COLORS = ["#e63946", "#1d7fd6", "#2a9d8f", "#f4a261", "#8e44ad", "#f72585"];
  var SHAPE_NAMES = SHAPES.map(function (s) {
    return s.name;
  });

  function startShapes() {
    var queue = shuffle(SHAPES);
    var used = 0;

    runQuiz({
      title: "🔷 لعبة الأشكال",
      winMessage: "أحسنت! تعرف على الأشكال.",
      restart: startShapes,
      optionClass: "shape-opt",
      makeRound: function () {
        var shape = queue[used % queue.length];
        used++;
        var color = pick(SHAPE_COLORS);
        return {
          question: "ما اسم هذا الشكل؟",
          body:
            '<div class="shape-box">' +
            '<svg viewBox="0 0 100 100" role="img" aria-label="شكل" fill="' + color + '">' +
            shape.svg +
            "</svg></div>",
          answer: shape.name,
          options: pickOptions(shape.name, SHAPE_NAMES, 3),
        };
      },
    });
  }

  /* ---------- Game 5: Colors ---------- */
  var COLORS = [
    { name: "أحمر", hex: "#e63946" },
    { name: "أزرق", hex: "#1d7fd6" },
    { name: "أخضر", hex: "#2a9d8f" },
    { name: "أصفر", hex: "#f4c400" },
    { name: "برتقالي", hex: "#f77f00" },
    { name: "بنفسجي", hex: "#7b2cbf" },
    { name: "وردي", hex: "#ff70a6" },
    { name: "بني", hex: "#8b5e34" },
    { name: "أسود", hex: "#222222" },
    { name: "رمادي", hex: "#9aa0a6" },
  ];
  var COLOR_NAMES = COLORS.map(function (c) {
    return c.name;
  });

  function startColors() {
    var queue = shuffle(COLORS);
    var used = 0;

    runQuiz({
      title: "🎨 لعبة الألوان",
      winMessage: "أحسنت! تميّز الألوان جيداً.",
      restart: startColors,
      optionClass: "word-opt",
      makeRound: function () {
        var item = queue[used % queue.length];
        used++;
        return {
          question: "ما هذا اللون؟",
          body:
            '<div class="color-box">' +
            '<span class="color-swatch" style="background:' + item.hex + '"></span>' +
            "</div>",
          answer: item.name,
          options: pickOptions(item.name, COLOR_NAMES, 3),
        };
      },
    });
  }

  /* ---------- Game 6: Patterns ---------- */
  var PATTERN_EMOJIS = ["🍎", "🍌", "🍇", "⭐", "🚗", "🐟", "🌸", "⚽","🐝","🦋","🍓","🎁"];

  function startPatterns() {
    runQuiz({
      title: "🔁 لعبة الأنماط",
      winMessage: "أحسنت! اكتشفت الأنماط.",
      restart: startPatterns,
      optionClass: "emoji-opt",
      makeRound: function () {
        var three = shuffle(PATTERN_EMOJIS);
        var a = three[0];
        var b = three[1];
        var c = three[2];
        var types = ["abab", "aabb", "abc", "aab"];
        var type = pick(types);
        var seq;
        var answer;
        if (type === "abab") {
          seq = [a, b, a, b];
          answer = a;
        } else if (type === "aabb") {
          seq = [a, a, b, b, a];
          answer = a;
        } else if (type === "abc") {
          seq = [a, b, c, a, b];
          answer = c;
        } else {
          seq = [a, a, b, a, a];
          answer = b;
        }
        var body = '<div class="pattern-row">';
        seq.forEach(function (emoji) {
          body += '<span class="pattern-box">' + emoji + "</span>";
        });
        body += '<span class="pattern-box unknown">?</span></div>';
        return {
          question: "ما الشكل التالي في النمط؟",
          body: body,
          answer: answer,
          options: pickOptions(answer,PATTERN_EMOJIS,cfg.level+2),
        };
      },
    });
  }

  /* ---------- Game 7: Big and small ---------- */
  var SIZE_EMOJIS = ["🐻", "🍎", "🐟", "🚗", "⭐", "🐥", "🌸", "🎈","🐝","🦋"];

  function startBigSmall() {
    clearTimers();
    titleEl.textContent = "🐘 أكبر وأصغر";
    backBtn.hidden = false;

    var round = 0;
    var earned = 0;

    function nextRound() {
      clearTimers();
      if (round === ROUNDS) {
        winScreen("🐘 أكبر وأصغر", "قارنت بين الأحجام بشكل صحيح!", earned, startBigSmall);
        return;
      }
      round++;
      var mode = Math.random() < 0.5 ? "big" : "small";
      var emoji = pick(SIZE_EMOJIS);
      var sizes = shuffle(Array.from({length:cfg.level+2},function(_,i){return i;}));
      var correctSize=mode==="big"?cfg.level+1:0;

      screenEl.innerHTML =
        '<p class="hint">الجولة ' + round + " من " + ROUNDS + " — اختر العنصر " +
        (mode === "big" ? "الأكبر" : "الأصغر") + "</p>" +
        '<div class="sizes-row" id="sizes"></div>';

      var row = document.getElementById("sizes");
      var done = false;
      sizes.forEach(function (size) {
        var b = document.createElement("button");
        b.className = "size-item";b.style.fontSize=(22+size*7)+"px";b.style.minWidth="45px";
        b.dataset.size = size;
        b.textContent = emoji;
        b.addEventListener("click", function () {
          if (done) return;
          if (size === correctSize) {
            done = true;
            b.classList.add("good");
            addStar();
            earned++;
            soundGood();
            setDisabled(row.children, true);
            later(nextRound, 700);
          } else {
            soundBad();
            b.classList.add("bad");
            later(function () {
              b.classList.remove("bad");
            }, 400);
          }
        });
        row.appendChild(b);
      });
    }

    nextRound();
  }

  /* ---------- Game 8: Opposites ---------- */
  var OPPOSITE_PAIRS = [
    { word: "كبير", emoji: "🐘", opp: "صغير" },
    { word: "فوق", emoji: "⬆️", opp: "تحت" },
    { word: "نهار", emoji: "☀️", opp: "ليل" },
    { word: "حار", emoji: "🔥", opp: "بارد" },
    { word: "سعيد", emoji: "😀", opp: "حزين" },
    { word: "سريع", emoji: "🐆", opp: "بطيء" },
    { word: "مفتوح", emoji: "🚪", opp: "مغلق" },
    { word: "نظيف", emoji: "🧼", opp: "وسخ" },
    { word: "طويل", emoji: "📏", opp: "قصير" },
    { word: "ثقيل", emoji: "🪨", opp: "خفيف" },
  ];
  var OPPOSITE_WORDS = OPPOSITE_PAIRS.map(function (p) {
    return p.opp;
  });

  function startOpposites() {
    var queue = shuffle(OPPOSITE_PAIRS);
    var used = 0;

    runQuiz({
      title: "↔️ لعبة الأضداد",
      winMessage: "أحسنت! تعرف على الأضداد.",
      restart: startOpposites,
      optionClass: "word-opt",
      makeRound: function () {
        var item = queue[used % queue.length];
        used++;
        return {
          question: 'ما عكس كلمة "' + item.word + '"؟',
          body:
            '<div class="letter-word">' +
            '<span class="letter-emoji">' + item.emoji + "</span>" +
            '<span class="letter-text">' + item.word + "</span>" +
            "</div>",
          answer: item.opp,
          options: pickOptions(item.opp, OPPOSITE_WORDS, 3),
        };
      },
    });
  }

  /* ---------- Game 9: Simple addition ---------- */
  function startAddition() {
    runQuiz({
      title: "➕ لعبة الجمع",
      winMessage: "أحسنت! جمعت الأعداد بشكل صحيح.",
      restart: startAddition,
      optionClass: "",
      makeRound: function () {
        var a = 1 + Math.floor(Math.random() * (6+cfg.level));
        var b = 1 + Math.floor(Math.random() * (6+cfg.level));
        var emoji = pick(COUNT_EMOJIS);
        var sum = a + b;
        var groupA = "";
        for (var i = 0; i < a; i++) groupA += '<span class="count-emoji">' + emoji + "</span>";
        var groupB = "";
        for (var j = 0; j < b; j++) groupB += '<span class="count-emoji">' + emoji + "</span>";
        return {
          question: "كم مجموع العناصر؟",
          body:
            '<div class="addition-row">' +
            '<div class="add-group">' + groupA + "</div>" +
            '<span class="add-sign">+</span>' +
            '<div class="add-group">' + groupB + "</div>" +
            '<span class="add-sign">=</span>' +
            '<span class="add-sign">؟</span>' +
            "</div>",
          answer: String(sum),
          options: pickOptions(String(sum), Array.from({length:22},function(_,i){return String(i+1);}), cfg.level+2),
        };
      },
    });
  }

  /* ---------- Game 10: Shadow matching ---------- */
  var SHADOW_EMOJIS = ["🦁", "🐘", "🚗", "🌲", "🏠", "🐟", "⭐", "🦋", "🐰", "🌸", "🍎", "🚀"];

  function startShadow() {
    var queue = shuffle(SHADOW_EMOJIS);
    var used = 0;

    runQuiz({
      title: "👤 لعبة الظل",
      winMessage: "أحسنت! عرفت الصور من ظلها.",
      restart: startShadow,
      optionClass: "emoji-opt",
      makeRound: function () {
        var emoji = queue[used % queue.length];
        used++;
        return {
          question: "أي صورة تناسب هذا الظل؟",
          body:
            '<div class="shape-box shadow-box">' +
            '<span class="shadow-emoji">' + emoji + "</span>" +
            "</div>",
          answer: emoji,
          options: pickOptions(emoji, SHADOW_EMOJIS, 3),
        };
      },
    });
  }

  /* ---------- Game 11: Puzzle ---------- */
  var PUZZLE_PICS = ["🦁", "🍎", "🚗", "🌈", "🐘", "🦋", "🚀", "🌸"];

  function emojiSvgUri(emoji) {
    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 100 100">' +
      '<rect width="100" height="100" fill="#fff8e7"/>' +
      '<text x="50" y="54" font-size="72" text-anchor="middle" dominant-baseline="middle" ' +
      'font-family="Segoe UI Emoji, Apple Color Emoji, Noto Color Emoji, sans-serif">' +
      emoji +
      "</text></svg>";
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }

  function startPuzzle() {
    clearTimers();
    titleEl.textContent = "🧩 الصور المقطّعة";
    backBtn.hidden = false;

    var emoji = pick(PUZZLE_PICS);
    var uri = emojiSvgUri(emoji);
    var order = shuffle([0, 1, 2, 3]);
    var isSolved = order.every(function (v, i) {
      return v === i;
    });
    if (isSolved) order = [1, 0, 3, 2];

    var selected = null;
    var locked = false;

    screenEl.innerHTML =
      '<p class="hint">اضغط على قطعتين لتبديل مكانهما حتى تكتمل الصورة.</p>' +
      '<div class="puzzle-grid" id="puzzle"></div>' +
      '<div class="puzzle-preview">الصورة الكاملة: <span class="preview-emoji">' + emoji + "</span></div>";

    var grid = document.getElementById("puzzle");
    var tiles = [];

    function paintTile(btn, piece) {
      var col = piece % 2;
      var row = Math.floor(piece / 2);
      btn.dataset.piece = String(piece);
      btn.style.backgroundImage = "url('" + uri + "')";
      btn.style.backgroundSize = "200% 200%";
      btn.style.backgroundPosition = col * 100 + "% " + row * 100 + "%";
    }

    order.forEach(function (piece) {
      var b = document.createElement("button");
      b.className = "puzzle-tile";
      b.setAttribute("aria-label", "قطعة من الصورة");
      paintTile(b, piece);
      b.addEventListener("click", function () {
        tap(b);
      });
      grid.appendChild(b);
      tiles.push(b);
    });

    function checkSolved() {
      return tiles.every(function (t, i) {
        return Number(t.dataset.piece) === i;
      });
    }

    function tap(btn) {
      if (locked) return;
      if (selected === btn) {
        btn.classList.remove("selected");
        selected = null;
        return;
      }
      if (!selected) {
        selected = btn;
        btn.classList.add("selected");
        soundClick();
        return;
      }
      var a = selected;
      var b = btn;
      a.classList.remove("selected");
      selected = null;
      var pieceA = Number(a.dataset.piece);
      var pieceB = Number(b.dataset.piece);
      paintTile(a, pieceB);
      paintTile(b, pieceA);
      tone(600, 0.08);
      if (checkSolved()) {
        locked = true;
        soundGood();
        addStar();
        addStar();
        addStar();
        later(function () {
          winScreen("🧩 الصور المقطّعة", "أكملت الصورة المقطّعة!", 3, startPuzzle);
        }, 700);
      }
    }
  }

  /* ---------- Game 12: Differences ---------- */
  var SCENE_EMOJIS = [
    "🐱", "🐶", "🐭", "🐰", "🦊", "🐻", "🐼", "🐨", "🐯", "🦁", "🐸", "🐵",
    "🍎", "🍌", "🍇", "🍓", "🍒", "🥕", "🌳", "🌷", "🌻", "☀️", "☁️", "⭐",
    "🚗", "🚌", "🚲", "✈️", "🏠", "⚽", "🎈", "🎁",
  ];

  function startDifferences() {
    clearTimers();
    titleEl.textContent = "🔍 لعبة الفروق";
    backBtn.hidden = false;

    var round = 0;
    var earned = 0;
    var TOTAL = 3;

    function nextRound() {
      clearTimers();
      if (round === TOTAL) {
        winScreen("🔍 لعبة الفروق", "وجدت كل الفروق!", earned, startDifferences);
        return;
      }
      round++;

      var base = shuffle(SCENE_EMOJIS).slice(0, 9);
      var diffIdx = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, 3);
      var changed = base.slice();
      var usedEmojis = base.slice();
      diffIdx.forEach(function (i) {
        var candidates = SCENE_EMOJIS.filter(function (e) {
          return usedEmojis.indexOf(e) === -1;
        });
        var e = pick(candidates);
        usedEmojis.push(e);
        changed[i] = e;
      });

      var remaining = diffIdx.length;
      var html =
        '<p class="hint">الجولة ' + round + " من " + TOTAL + " — اضغط على الاختلاف في اللوحة الثانية.</p>" +
        '<div class="diff-wrap"><div class="diff-panel" id="panelA">';
      base.forEach(function (e) {
        html += '<span class="diff-cell">' + e + "</span>";
      });
      html += '</div><div class="diff-panel" id="panelB"></div></div>';
      screenEl.innerHTML = html;

      var panelB = document.getElementById("panelB");
      changed.forEach(function (e, i) {
        var btn = document.createElement("button");
        btn.className = "diff-cell diff-btn";
        btn.textContent = e;
        btn.setAttribute("aria-label", "عنصر في اللوحة الثانية");
        btn.addEventListener("click", function () {
          if (btn.disabled) return;
          if (diffIdx.indexOf(i) !== -1) {
            btn.classList.add("found");
            addStar();
            earned++;
            remaining--;
            soundGood();
            if (remaining === 0) {
              setDisabled(panelB.children, true);
              later(nextRound, 700);
            }
          } else {
            soundBad();
            flashClass(btn, "bad", 400);
          }
        });
        panelB.appendChild(btn);
      });
    }

    nextRound();
  }

  /* ---------- Game 13: Ordering steps ---------- */
  var ORDER_SCENES = [
    {
      title: "غسل اليدين",
      steps: [
        { emoji: "🚰", text: "افتح الماء" },
        { emoji: "🧼", text: "ضع الصابون" },
        { emoji: "🤲", text: "افرك يديك" },
        { emoji: "💧", text: "اشطف يديك" },
        { emoji: "🧻", text: "جفف يديك" },
      ],
    },
    {
      title: "ترتيب الغرفة",
      steps: [
        { emoji: "👕", text: "اجمع الملابس" },
        { emoji: "🧺", text: "ضعها في السلة" },
        { emoji: "🧸", text: "رتّب الألعاب" },
        { emoji: "📚", text: "رتّب الكتب" },
        { emoji: "✨", text: "الغرفة مرتبة" },
      ],
    },
    {
      title: "تحضير حقيبة المدرسة",
      steps: [
        { emoji: "📚", text: "ضع الكتب" },
        { emoji: "✏️", text: "ضع الأقلام" },
        { emoji: "🥪", text: "ضع الطعام" },
        { emoji: "💧", text: "ضع القارورة" },
        { emoji: "🎒", text: "أغلق الحقيبة" },
      ],
    },
  ];

  function startOrder() {
    clearTimers();
    titleEl.textContent = "🧼 الترتيب الصحيح";
    backBtn.hidden = false;

    var scene = pick(ORDER_SCENES);
    var steps = scene.steps;
    var items = shuffle(steps.map(function (step, i) {
      return { step: step, idx: i };
    }));
    var nextIdx = 0;
    var earned = 0;

    screenEl.innerHTML =
      '<p class="hint">اضغط على الخطوات بالترتيب الصحيح: ' + scene.title + "</p>" +
      '<div class="order-list" id="orderList"></div>';

    var list = document.getElementById("orderList");
    items.forEach(function (item) {
      var b = document.createElement("button");
      b.className = "order-step";
      b.dataset.idx = String(item.idx);
      b.innerHTML =
        '<span class="order-num">?</span>' +
        '<span class="order-emoji">' + item.step.emoji + "</span>" +
        '<span class="order-text">' + item.step.text + "</span>";
      b.addEventListener("click", function () {
        if (b.disabled) return;
        if (item.idx === nextIdx) {
          nextIdx++;
          earned++;
          addStar();
          soundGood();
          b.classList.add("done");
          b.disabled = true;
          b.querySelector(".order-num").textContent = String(nextIdx);
          if (nextIdx === steps.length) {
            later(function () {
              winScreen("🧼 الترتيب الصحيح", "رتّبت الخطوات بالترتيب الصحيح!", earned, startOrder);
            }, 700);
          }
        } else {
          soundBad();
          flashClass(b, "bad", 400);
        }
      });
      list.appendChild(b);
    });
  }

  /* ---------- Game 14: Sound memory ---------- */
  var PADS = [
    { name: "أحمر", color: "#e63946", freq: 262 },
    { name: "أزرق", color: "#1d7fd6", freq: 330 },
    { name: "أخضر", color: "#2a9d8f", freq: 392 },
    { name: "أصفر", color: "#f4c400", freq: 523 },
  ];

  function startSounds() {
    clearTimers();
    titleEl.textContent = "👂 لعبة الأصوات";
    backBtn.hidden = false;

    var round = 0;
    var earned = 0;
    var seq = [];
    var pos = 0;
    var mode = "idle";

    screenEl.innerHTML =
      '<p class="hint" id="simonHint">استمع للأصوات ثم اضغط عليها بالترتيب نفسه.</p>' +
      '<div class="simon-grid" id="pads"></div>';

    var padsEl = document.getElementById("pads");
    var padBtns = [];

    PADS.forEach(function (p, i) {
      var b = document.createElement("button");
      b.className = "pad";
      b.style.background = p.color;
      b.textContent = "★";
      b.setAttribute("aria-label", "زر " + p.name);
      b.addEventListener("click", function () {
        tap(i);
      });
      padsEl.appendChild(b);
      padBtns.push(b);
    });

    function flashPad(i, ms) {
      padBtns[i].classList.add("lit");
      tone(PADS[i].freq, 0.3);
      later(function () {
        padBtns[i].classList.remove("lit");
      }, ms || 380);
    }

    function playSeq() {
      clearTimers();
      mode = "play";
      padBtns.forEach(function (b) {
        b.classList.remove("lit", "bad");
      });
      seq.forEach(function (p, k) {
        later(function () {
          flashPad(p);
        }, 400 + k * 620);
      });
      later(function () {
        mode = "input";
        pos = 0;
      }, 400 + seq.length * 620 + 150);
    }

    function nextRound() {
      clearTimers();
      if (round === ROUNDS) {
        winScreen("👂 لعبة الأصوات", "تذكّرت كل الأصوات!", earned, startSounds);
        return;
      }
      round++;
      seq = [];
      for (var k = 0; k < round + 1; k++) seq.push(Math.floor(Math.random() * PADS.length));
      pos = 0;
      var hint = document.getElementById("simonHint");
      if (hint) {
        hint.textContent = "الجولة " + round + " من " + ROUNDS + " — استمع ثم كرّر الأصوات.";
      }
      playSeq();
    }

    function tap(i) {
      if (mode !== "input") return;
      if (i === seq[pos]) {
        flashPad(i);
        pos++;
        if (pos === seq.length) {
          mode = "idle";
          addStar();
          earned++;
          soundGood();
          later(nextRound, 800);
        }
      } else {
        mode = "idle";
        soundBad();
        padBtns[i].classList.add("bad");
        later(function () {
          padBtns[i].classList.remove("bad");
        }, 450);
        later(playSeq, 900);
      }
    }

    nextRound();
  }

  /* ---------- Game 15: Rahiq professions — original visual cut-and-place activity ---------- */
  var PROFESSIONS = JOB_ART.roles;
  var currentJobHero = "";
  var jobWaiting = false;
  var jobVisualReaction = function() {};
  var rolePairs = Array.from({length:6},function(_,i){return PROFESSIONS.slice(i*2,i*2+2);});
  function jobText(ar,eng){return en?eng:ar;}
  function roleName(role){return jobText(role.ar,role.en);}
  function itemName(item){return jobText(item.ar,item.en);}
  function jobSprite(key,rect,sourceWidth,sourceHeight,cls,label){
    var source=JOB_ART.images[key],x=rect[0],y=rect[1],w=rect[2],h=rect[3];
    if(!source)return '';
    return '<span class="'+cls+'" role="img" aria-label="'+label+'" style="aspect-ratio:'+w+'/'+h+';background-image:url('+source+');background-size:'+(sourceWidth/w*100)+'% '+(sourceHeight/h*100)+'%;background-position:'+(sourceWidth===w?0:x/(sourceWidth-w)*100)+'% '+(sourceHeight===h?0:y/(sourceHeight-h)*100)+'%"></span>';
  }
  function jobPortrait(role,cls){
    return jobSprite('atlas-'+role.atlas,[role.cell%3,Math.floor(role.cell/3),1,1],3,2,cls||'job-art-person',roleName(role));
  }
  function jobTool(item,cls){
    return jobSprite(item.image,item.rect,1362,2048,cls||'job-art-tool',itemName(item));
  }
  function startProfessions(){
    clearTimers();stopSpeech();jobWaiting=true;
    titleEl.textContent=jobText('رحيق المهن','Rahiq Professions');
    var selected=cfg.professionId&&PROFESSIONS.find(function(role){return role.id===cfg.professionId;});
    if(selected){jobWaiting=false;started=Date.now();deadline=Date.now()+budget*1000;refresh();startProfessionPair([selected]);return;}
    screenEl.innerHTML='<p class="hint">'+jobText('اختر مهنتين وأكمل أدواتهما.','Choose two professions and complete their tools.')+'</p><div class="job-pair-grid"></div>';
    var grid=screenEl.querySelector('.job-pair-grid');
    rolePairs.forEach(function(pair){
      var button=document.createElement('button');button.className='job-pair-card';
      button.setAttribute('aria-label',pair.map(roleName).join(jobText(' و',' and ')));
      button.innerHTML=pair.map(function(role){return '<span class="job-pair-role">'+jobPortrait(role,'job-art-preview')+'<strong>'+roleName(role)+'</strong></span>';}).join('');
      button.onclick=function(){soundClick();jobWaiting=false;started=Date.now();deadline=Date.now()+budget*1000;refresh();startProfessionPair(pair);};
      grid.appendChild(button);
    });
  }
  function startProfessionPair(pair){
    clearTimers();stopSpeech();
    var roleIndex=0,shown=[],roundItems=[],placed=0,locked=false;
    var roundsPerRole=pair.length===1?target:Math.ceil(target/2);
    function beginRole(){
      if(ended)return;
      var role=pair[roleIndex];currentJobHero=role.hero;emit("character");placed=0;shown=[];
      var shuffledItems=shuffle(role.items);
      roundItems=Array.from({length:roundsPerRole},function(_,i){return shuffledItems[i%shuffledItems.length];});
      titleEl.textContent=roleName(role);
      var totalSlots=pair.length===1?target:roleIndex===0?roundsPerRole:target-roundsPerRole;
      screenEl.innerHTML='<p class="hint job-role-description">'+jobText(role.benefitAr,role.benefitEn)+'</p>'+
        '<button class="speak-btn" id="speakJob" aria-label="'+jobText('استمع إلى اسم المهنة وشرحها','Listen to the profession')+'">🔊 '+jobText('استمع','Listen')+'</button>'+
        '<div class="job-stage job-stage-art"><div class="job-character" id="jobHeroArt">'+jobPortrait(role)+'</div>'+
        '<div class="job-slots" id="jobSlots">'+Array.from({length:totalSlots},function(){return '<span class="job-slot">?</span>';}).join('')+'</div></div>'+
        '<p class="job-question" id="jobQuestion"></p><div class="job-tray" id="jobTray"></div><small class="job-credit">'+jobText('الأدوات من أوراق النشاط المرفقة · Kids Activities','Tool illustrations from supplied Kids Activities worksheets')+'</small>';
      document.getElementById('speakJob').onclick=function(){soundClick();speakArabic(roleName(role)+'. '+jobText(role.benefitAr,role.benefitEn));};
      speakArabic(roleName(role)+'. '+jobText(role.benefitAr,role.benefitEn));
      renderQuestion();
    }
    function react(ok){
      var hero=document.getElementById('jobHeroArt');if(!hero)return;
      hero.classList.remove('job-happy','job-sad');void hero.offsetWidth;hero.classList.add(ok?'job-happy':'job-sad');
      var old=hero.querySelector('.job-reaction');if(old)old.remove();
      var badge=document.createElement('span');badge.className='job-reaction';badge.textContent=ok?'✨ ⭐':'💛';hero.appendChild(badge);
      later(function(){if(hero.isConnected){hero.classList.remove('job-happy','job-sad');badge.remove();}},650);
    }
    jobVisualReaction=react;
    function renderQuestion(){
      if(ended)return;locked=false;
      var role=pair[roleIndex],correctItem=roundItems[placed],tray=document.getElementById('jobTray');
      document.getElementById('jobQuestion').textContent=jobText('اختر أداة مناسبة لهذه المهنة.','Choose an item that belongs to this profession.');
      // Keep related occupations out of the wrong answers, so shared tools are never marked wrong.
      var related={teacher:['student'],student:['teacher'],doctor:['nurse'],nurse:['doctor'],chef:['farmer'],farmer:['chef'],dancer:['singer'],singer:['dancer'],builder:['farmer'],police:['firefighter'],firefighter:['police'],tailor:['dancer','singer']};
      var excluded=[role.id].concat(related[role.id]||[]);
      var pool=PROFESSIONS.filter(function(p){return excluded.indexOf(p.id)===-1;}).flatMap(function(p){return p.items;}).filter(function(item){return item.en!==correctItem.en&&item.ar!==correctItem.ar;});
      var opts=[correctItem],seen=new Set([correctItem.en]),seenAr=new Set([correctItem.ar]);
      shuffle(pool).some(function(item){if(!seen.has(item.en)&&!seenAr.has(item.ar)){opts.push(item);seen.add(item.en);seenAr.add(item.ar);}return opts.length>=cfg.level+2;});
      tray.innerHTML='';
      shuffle(opts).forEach(function(item){
        var b=document.createElement('button');b.className='job-item job-item-art';b.setAttribute('aria-label',itemName(item));
        b.innerHTML=jobTool(item)+'<span class="item-name">'+itemName(item)+'</span>';
        b.onclick=function(){
          if(locked||ended||b.disabled)return;
          if(item.id===correctItem.id){
            locked=true;setDisabled(tray.children,true);b.classList.add('used');soundGood();react(true);
            var slot=document.getElementById('jobSlots').children[placed];slot.classList.add('filled');slot.innerHTML=jobTool(item,'job-art-slot')+'<span class="slot-name">'+itemName(item)+'</span>';placed++;
            addStar();
            if(ended)return;
            // Preserve the cut-and-place slots and the shared timer/score/heart mechanism.
            later(function(){if(placed>=document.getElementById('jobSlots').children.length){roleIndex++;beginRole();}else renderQuestion();},420);
          }else{
            soundBad();react(false);b.disabled=true;flashClass(b,'bad',400);
          }
        };tray.appendChild(b);
      });
    }
    beginRole();
  }

  /* ---------- Game 16: Focus pattern (أكمل النمط) ---------- */
  var FOCUS_COLORS = { y: "#FFB300", r: "#E50914", g: "#4E9A06", b: "#0B66C3" };
  var FOCUS_COLOR_NAMES = { y: "أصفر", r: "أحمر", g: "أخضر", b: "أزرق" };
  var FOCUS_SHAPES = { circle: "دائرة", square: "مربع", triangle: "مثلث" };
  var FOCUS_LEVELS = [
    {
      full: [["circle", "y"], ["square", "r"], ["circle", "y"], ["square", "r"], ["circle", "y"], ["square", "r"], ["circle", "y"], ["square", "r"]],
      given: 3,
      hint: "أصفر... أحمر... أصفر... أحمر! 🟡🔴",
    },
    {
      full: [["square", "g"], ["square", "b"], ["square", "g"], ["square", "b"], ["square", "g"], ["square", "b"], ["square", "g"], ["square", "b"]],
      given: 3,
      hint: "أخضر... أزرق... أخضر... أزرق! 🟩🟦",
    },
    {
      full: [["square", "b"], ["circle", "r"], ["circle", "r"], ["square", "b"], ["circle", "r"], ["circle", "r"], ["square", "b"], ["circle", "r"]],
      given: 4,
      hint: "أزرق، أحمر، أحمر... ثم يتكرر! 🟦🔴🔴",
    },
    {
      full: [["square", "y"], ["square", "g"], ["square", "g"], ["square", "y"], ["square", "g"], ["square", "g"], ["square", "y"], ["square", "g"]],
      given: 4,
      hint: "أصفر، أخضر، أخضر... ثم يتكرر! 🟨🟩🟩",
    },
    {
      full: [["square", "r"], ["triangle", "b"], ["circle", "g"], ["square", "r"], ["triangle", "b"], ["circle", "g"], ["square", "r"], ["triangle", "b"]],
      given: 3,
      hint: "مربع أحمر، مثلث أزرق، دائرة خضراء! 🔴🔺🟢",
    },
    {
      full: [["square", "b"], ["square", "g"], ["square", "y"], ["square", "b"], ["square", "g"], ["square", "y"], ["square", "b"], ["square", "g"]],
      given: 4,
      hint: "أزرق، أخضر، أصفر... ثم يتكرر! 🟦🟩🟨",
    },
  ];

  function focusKey(item) {
    return item[0] + "-" + item[1];
  }
  function focusSvg(shape, color) {
    var s = "#111", w = 4, f = color || "#fff";
    if (shape === "circle") {
      return '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" fill="' + f + '" stroke="' + s + '" stroke-width="' + w + '"/></svg>';
    }
    if (shape === "square") {
      return '<svg viewBox="0 0 100 100"><rect x="9" y="9" width="82" height="82" rx="3" fill="' + f + '" stroke="' + s + '" stroke-width="' + w + '"/></svg>';
    }
    return '<svg viewBox="0 0 100 100"><polygon points="50,10 92,88 8,88" fill="' + f + '" stroke="' + s + '" stroke-width="' + w + '" stroke-linejoin="round"/></svg>';
  }

  function startFocus() {
    clearTimers();
    stopSpeech();
    titleEl.textContent = "🚂 لعبة التركيز";
    backBtn.hidden = false;

    var levelIdx = 0;
    var selected = null;
    var placed = [];
    var earned = 0;
    var locked = false;

    screenEl.innerHTML =
      '<p class="hint">انظر للأول، ثم أكمل القطار بالشكل واللون الصحيحين</p>' +
      '<div class="fz-dots" id="fzDots"></div>' +
      '<div class="fz-train" id="fzTrain"></div>' +
      '<div class="fz-msg" id="fzMsg">اختر شكلاً من الصندوق 👇</div>' +
      '<div class="fz-box">' +
      '<div class="fz-box-title">🧰 صندوق الأشكال</div>' +
      '<div class="fz-palette" id="fzPalette"></div>' +
      "</div>" +
      '<div class="fz-controls">' +
      '<button class="btn" id="fzHintBtn">💡 مساعدة</button>' +
      '<button class="btn" id="fzResetBtn">🔄 إعادة</button>' +
      "</div>";

    var dotsEl = document.getElementById("fzDots");
    var trainEl = document.getElementById("fzTrain");
    var msgEl = document.getElementById("fzMsg");
    var paletteEl = document.getElementById("fzPalette");

    function renderDots() {
      dotsEl.innerHTML = FOCUS_LEVELS.map(function (_, i) {
        return (
          '<button class="fz-dot' +
          (i === levelIdx ? " now" : "") +
          (i < levelIdx ? " done" : "") +
          '" data-i="' + i + '">' + (i < levelIdx ? "✓" : i + 1) + "</button>"
        );
      }).join("");
      Array.prototype.forEach.call(dotsEl.querySelectorAll(".fz-dot"), function (b) {
        b.addEventListener("click", function () {
          if (locked) return;
          levelIdx = Number(b.dataset.i);
          load();
        });
      });
    }

    function load() {
      var lv = FOCUS_LEVELS[levelIdx];
      locked = false;
      placed = lv.full.map(function (it, i) {
        return i < lv.given ? it : null;
      });
      selected = null;
      msgEl.textContent = "اختر شكلاً من الصندوق 👇";
      renderDots();

      var uniq = [];
      lv.full.forEach(function (it) {
        if (!uniq.some(function (u) { return focusKey(u) === focusKey(it); })) uniq.push(it);
      });
      paletteEl.innerHTML = uniq.map(function (it) {
        return (
          '<button class="fz-tool" data-k="' + focusKey(it) + '" aria-label="' +
          FOCUS_SHAPES[it[0]] + " " + FOCUS_COLOR_NAMES[it[1]] + '">' +
          focusSvg(it[0], FOCUS_COLORS[it[1]]) +
          "<span>" + FOCUS_SHAPES[it[0]] + " " + FOCUS_COLOR_NAMES[it[1]] + "</span>" +
          "</button>"
        );
      }).join("");
      Array.prototype.forEach.call(paletteEl.querySelectorAll(".fz-tool"), function (b) {
        b.addEventListener("click", function () {
          if (locked) return;
          soundClick();
          selected = uniq.filter(function (u) { return focusKey(u) === b.dataset.k; })[0];
          speakArabic(FOCUS_SHAPES[selected[0]] + " " + FOCUS_COLOR_NAMES[selected[1]]);
          Array.prototype.forEach.call(paletteEl.querySelectorAll(".fz-tool"), function (x) {
            x.classList.remove("active");
          });
          b.classList.add("active");
          msgEl.textContent = "الآن اضغط على الفراغ المناسب 👆";
          renderSlots();
        });
      });
      renderSlots();
    }

    function levelDone() {
      locked = true;
      var last = levelIdx === FOCUS_LEVELS.length - 1;
      if (last) {
        msgEl.textContent = "أكملت كل الأنماط! 🏆";
        later(function () {
          winScreen("🚂 لعبة التركيز", "أكملت الأنماط الستة كلها! أنت بطل التركيز.", earned, startFocus, "العب مرة أخرى");
        }, 700);
      } else {
        msgEl.textContent = "رائع! أكملت النموذج ⭐";
        later(function () {
          levelIdx++;
          load();
        }, 900);
      }
    }

    function renderSlots() {
      var lv = FOCUS_LEVELS[levelIdx];
      var html = lv.full.map(function (expect, i) {
        var isGiven = i < lv.given;
        var item = isGiven ? expect : placed[i];
        var cls = "fz-slot " + (isGiven ? "locked" : item ? "filled" : "empty") +
          (selected && !isGiven && !item ? " selected-tool" : "");
        return (
          '<div class="' + cls + '" data-i="' + i + '" aria-label="الخانة ' + (i + 1) + '">' +
          focusSvg(item ? item[0] : "square", item ? FOCUS_COLORS[item[1]] : null) +
          "</div>"
        );
      }).join("");
      trainEl.innerHTML = html;

      Array.prototype.forEach.call(trainEl.querySelectorAll(".fz-slot"), function (el) {
        el.addEventListener("click", function () {
          if (locked) return;
          var i = Number(el.dataset.i);
          if (i < lv.given) {
            soundBad();
            el.classList.add("bad");
            later(function () { el.classList.remove("bad"); }, 400);
            msgEl.textContent = "هذه ثابتة… انظر بعدها 😊";
            return;
          }
          if (!selected) {
            msgEl.textContent = "اختر شكلاً من الصندوق أولاً 👇";
            return;
          }
          if (placed[i] && focusKey(placed[i]) === focusKey(selected)) {
            placed[i] = null;
            renderSlots();
            msgEl.textContent = "مسحتها، حاول مجدداً ✨";
            return;
          }
          if (focusKey(selected) === focusKey(lv.full[i])) {
            placed[i] = selected;
            earned++;
            addStar();
            soundGood();
            renderSlots();
            var fresh = trainEl.querySelector('.fz-slot[data-i="' + i + '"]');
            fresh.classList.add("pop");
            if (placed.every(function (p, j) { return p && focusKey(p) === focusKey(lv.full[j]); })) {
              levelDone();
            } else {
              msgEl.textContent = "رائع! أكمل باقي القطار ⭐";
            }
          } else {
            soundBad();
            el.classList.add("bad");
            later(function () { el.classList.remove("bad"); }, 420);
            msgEl.textContent = "انظر للنمط من البداية 👀 " + lv.hint;
            for (var k = 0; k < lv.given; k++) {
              var s = trainEl.querySelector('.fz-slot[data-i="' + k + '"]');
              if (s) {
                s.classList.add("hint");
                later(function (node) {
                  return function () { node.classList.remove("hint"); };
                }(s), 2000);
              }
            }
          }
        });
      });
    }

    document.getElementById("fzHintBtn").addEventListener("click", function () {
      soundClick();
      var lv = FOCUS_LEVELS[levelIdx];
      msgEl.textContent = "💡 " + lv.hint;
      for (var k = 0; k < lv.given; k++) {
        (function (s) {
          if (!s) return;
          s.classList.add("hint");
          later(function () { s.classList.remove("hint"); }, 2100);
        })(trainEl.querySelector('.fz-slot[data-i="' + k + '"]'));
      }
    });
    document.getElementById("fzResetBtn").addEventListener("click", function () {
      if (locked) return;
      soundClick();
      load();
    });

    load();
  }

  /* ---------- Game 17: Dino body match (رحيق الحيوانات) ---------- */
  var DINOS = [
    {
      id: "g", name: "الأخضر", color: "#3cb371", belly: "#d8f3dc", bg: "#e6f7ea", leg: "2-wide", join: { cx: 20, cy: 32, s: 0.85 },
      tail: '<path d="M70 44 Q95 26 91 12 Q83 32 66 38Z" fill="#3cb371"/>',
      pat: '<path d="M22 46l8 5M36 46l8 5M50 47l8 5" stroke="#e9fff0" stroke-width="4" stroke-linecap="round"/>',
      hpat: '<path d="M34 30l7 4M47 28l7 4" stroke="#e9fff0" stroke-width="3" stroke-linecap="round"/>',
      face: '<path d="M62 50l4 6 4-6 4 6 4-6" fill="#fff"/>',
    },
    {
      id: "o", name: "البرتقالي", color: "#f28c38", belly: "#ffe0bd", bg: "#fff1e3", leg: "4-short", join: { cx: 20, cy: 36, s: 0.85 },
      tail: '<path d="M72 48 Q95 44 96 56 Q84 52 70 54Z" fill="#f28c38"/>',
      pat: '<circle cx="34" cy="38" r="3" fill="#c85a17"/><circle cx="48" cy="34" r="3.5" fill="#c85a17"/><circle cx="58" cy="42" r="3" fill="#c85a17"/>',
      hpat: '<circle cx="40" cy="26" r="2.5" fill="#c85a17"/>',
      horn: '<path d="M24 34Q14 20 20 13Q30 21 36 30Z M38 28Q35 12 43 10Q48 20 48 28Z M51 28Q57 12 65 16Q61 24 57 30Z" fill="#fff3df" stroke="#c85a17" stroke-width="1.5"/>',
      face: '<path d="M66 48q6 3 10 0" stroke="#c85a17" stroke-width="2" fill="none"/>',
    },
    {
      id: "b", name: "الأزرق طويل الرقبة", color: "#2e9be6", belly: "#fff3d6", bg: "#e3f4ff", leg: "4-spread", join: { cx: 26, cy: 20, s: 0.8 },
      tail: '<path d="M72 50 Q96 54 94 62 Q82 56 70 56Z" fill="#2e9be6"/>',
      pat: '<circle cx="36" cy="38" r="3" fill="#0b5fa5"/><circle cx="50" cy="34" r="3" fill="#0b5fa5"/><circle cx="58" cy="44" r="2.5" fill="#0b5fa5"/>',
      neck: '<path d="M44 48 L40 80 L58 80 L60 48Z" fill="#2e9be6"/><path d="M49 50 L47 80 L53 80 L54 50Z" fill="#fff3d6"/>',
      hpat: '<circle cx="68" cy="42" r="2" fill="#0b5fa5"/>',
    },
    {
      id: "y", name: "الأصفر بالألواح", color: "#f7c948", belly: "#fff3c4", bg: "#fff8dc", leg: "4-thick", join: { cx: 20, cy: 34, s: 0.85 },
      tail: '<path d="M72 48 Q95 48 98 58 Q84 54 70 54Z" fill="#f7c948"/><path d="M88 50l7 3-5 5Z" fill="#e63946"/>',
      plates: '<path d="M22 28l6-14 8 12 8-15 8 14 8-12 6 13Z" fill="#e63946"/>',
      pat: '<circle cx="36" cy="46" r="2.5" fill="#e09f1f"/><circle cx="50" cy="44" r="2.5" fill="#e09f1f"/><circle cx="60" cy="48" r="2.5" fill="#e09f1f"/>',
      hplates: '<path d="M30 24l5-11 7 9 7-11 7 10Z" fill="#e63946"/>',
      face: '<circle cx="76" cy="46" r="2" fill="#b87d14"/>',
    },
    {
      id: "p", name: "البنفسجي بالخطوط", color: "#9b5de5", belly: "#e0c3fc", bg: "#f3e8ff", leg: "2-curve", join: { cx: 20, cy: 30, s: 0.85 },
      tail: '<path d="M72 46 Q95 34 93 46 Q82 48 70 52Z" fill="#9b5de5"/>',
      pat: '<path d="M30 34l6 14M44 32l6 14M58 34l6 14" stroke="#6a1fb5" stroke-width="4" stroke-linecap="round"/>',
      neck: '<path d="M42 48 Q32 64 38 80 L54 80 Q48 62 58 48Z" fill="#9b5de5"/>',
      hpat: '<path d="M34 28l6 14M48 26l6 14" stroke="#6a1fb5" stroke-width="3.5" stroke-linecap="round"/>',
      face: '<circle cx="70" cy="44" r="2.2" fill="#4a148c"/>',
    },
    {
      id: "r", name: "الأحمر بالأشواك", color: "#e63946", belly: "#ffd6c9", bg: "#ffeaea", leg: "4-club", join: { cx: 20, cy: 34, s: 0.85 },
      tail: '<path d="M72 50 Q96 46 96 58 Q84 54 70 56Z" fill="#e63946"/><circle cx="94" cy="56" r="6" fill="#f4e2c8"/>',
      plates: '<path d="M20 30l5-11 7 10 7-12 7 11 7-10 6 11Z" fill="#f4e2c8"/>',
      pat: '<circle cx="34" cy="44" r="3.5" fill="#f4e2c8"/><circle cx="48" cy="42" r="3.5" fill="#f4e2c8"/><circle cx="60" cy="46" r="3.5" fill="#f4e2c8"/>',
      hplates: '<path d="M28 24l4-11 7 9 7-11 6 10Z" fill="#f4e2c8"/>',
      hpat: '<circle cx="38" cy="26" r="3" fill="#f4e2c8"/><circle cx="50" cy="24" r="3" fill="#f4e2c8"/>',
      face: '<path d="M70 48l8 4-8 4Z" fill="#f4e2c8"/>',
    },
    {
      id: "c", name: "السماوي بالشراع", color: "#00b4d8", belly: "#d8f3ff", bg: "#e0f7ff", leg: "2-slim", join: { cx: 20, cy: 32, s: 0.85 },
      tail: '<path d="M72 48 Q96 40 97 52 Q84 50 70 54Z" fill="#00b4d8"/>',
      sail: '<path d="M32 28 Q52 -4 72 26Z" fill="#f77f00"/><path d="M39 26 Q52 4 66 24" stroke="#fcbf49" stroke-width="2" fill="none"/>',
      hplates: '<path d="M36 22 Q52 2 66 22Z" fill="#f77f00"/>',
      face: '<path d="M64 50l3 5 3-5 3 5" fill="#fff"/>',
    },
    {
      id: "n", name: "البني بالنقاط", color: "#8d7b68", belly: "#d7ccc8", bg: "#f0ebe6", leg: "4-dots", join: { cx: 20, cy: 36, s: 0.85 },
      tail: '<path d="M72 50 Q96 52 95 62 Q82 56 70 56Z" fill="#8d7b68"/>',
      pat: '<circle cx="34" cy="38" r="3" fill="#efe5d5"/><circle cx="48" cy="34" r="3" fill="#efe5d5"/><circle cx="58" cy="44" r="3" fill="#efe5d5"/><circle cx="42" cy="48" r="2.5" fill="#efe5d5"/>',
      hpat: '<circle cx="40" cy="26" r="2.8" fill="#efe5d5"/><circle cx="52" cy="24" r="2.8" fill="#efe5d5"/>',
      face: '<circle cx="76" cy="46" r="2" fill="#5d4c3c"/>',
    },
  ];
  var DN_LEVELS = {
    easy: { time: 90, rot: 0, hints: 3, penalty: 0, maxCombo: 2 },
    medium: { time: 80, rot: [4, 9], hints: 0, penalty: 1, maxCombo: 3 },
    hero: { time: 120, rot: [10, 30], hints: 0, penalty: 2, maxCombo: 4 },
  };
  var DN_PART_LABELS = { body: "جسم", head: "رأس", tail: "ذيل", torso: "جذع" };
  var dnActiveZoomClose = null;
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && dnActiveZoomClose) dnActiveZoomClose();
  });

  function dnSvgWrap(inner, vb) {
    return '<svg viewBox="' + (vb || "-26 -18 132 100") + '" xmlns="http://www.w3.org/2000/svg">' + inner + "</svg>";
  }
  function dnLegs(d) {
    var c = d.color, k = d.leg;
    if (k === "2-wide") return '<rect x="20" y="52" width="13" height="22" rx="6" fill="' + c + '"/><rect x="56" y="52" width="13" height="22" rx="6" fill="' + c + '"/><path d="M17 73h19M53 73h19" stroke="' + c + '" stroke-width="4" stroke-linecap="round"/>';
    if (k === "2-curve") return '<path d="M24 52 q-4 12 2 22 h11 q-3-10 2-22Z" fill="' + c + '"/><path d="M52 52 q-4 12 2 22 h11 q-3-10 2-22Z" fill="' + c + '"/>';
    if (k === "2-slim") return '<rect x="26" y="52" width="10" height="22" rx="5" fill="' + c + '"/><rect x="54" y="52" width="10" height="22" rx="5" fill="' + c + '"/>';
    if (k === "4-short") return '<rect x="16" y="54" width="11" height="20" rx="5" fill="' + c + '"/><rect x="32" y="55" width="10" height="19" rx="5" fill="' + c + '" opacity=".9"/><rect x="52" y="55" width="10" height="19" rx="5" fill="' + c + '" opacity=".9"/><rect x="66" y="54" width="11" height="20" rx="5" fill="' + c + '"/>';
    if (k === "4-thick") return '<rect x="14" y="52" width="14" height="22" rx="5" fill="' + c + '"/><rect x="30" y="54" width="12" height="20" rx="5" fill="' + c + '" opacity=".9"/><rect x="50" y="54" width="12" height="20" rx="5" fill="' + c + '" opacity=".9"/><rect x="66" y="52" width="14" height="22" rx="5" fill="' + c + '"/>';
    if (k === "4-spread") return '<rect x="12" y="52" width="11" height="22" rx="5" fill="' + c + '"/><rect x="30" y="54" width="10" height="20" rx="5" fill="' + c + '" opacity=".9"/><rect x="54" y="54" width="10" height="20" rx="5" fill="' + c + '" opacity=".9"/><rect x="70" y="52" width="11" height="22" rx="5" fill="' + c + '"/>';
    if (k === "4-club") return '<rect x="16" y="54" width="11" height="19" rx="5" fill="' + c + '"/><rect x="32" y="55" width="10" height="18" rx="5" fill="' + c + '" opacity=".9"/><rect x="52" y="55" width="10" height="18" rx="5" fill="' + c + '" opacity=".9"/><rect x="66" y="54" width="11" height="19" rx="5" fill="' + c + '"/><circle cx="21" cy="73" r="4" fill="#f4e2c8"/><circle cx="37" cy="73" r="3.5" fill="#f4e2c8"/><circle cx="57" cy="73" r="3.5" fill="#f4e2c8"/><circle cx="71" cy="73" r="4" fill="#f4e2c8"/>';
    if (k === "4-dots") return '<rect x="16" y="54" width="11" height="20" rx="5" fill="' + c + '"/><rect x="32" y="55" width="10" height="19" rx="5" fill="' + c + '" opacity=".9"/><rect x="52" y="55" width="10" height="19" rx="5" fill="' + c + '" opacity=".9"/><rect x="66" y="54" width="11" height="20" rx="5" fill="' + c + '"/><circle cx="21" cy="64" r="2" fill="#efe5d5"/><circle cx="37" cy="65" r="2" fill="#efe5d5"/><circle cx="57" cy="65" r="2" fill="#efe5d5"/><circle cx="71" cy="64" r="2" fill="#efe5d5"/>';
    return '<rect x="24" y="52" width="13" height="22" rx="6" fill="' + c + '"/><rect x="52" y="52" width="13" height="22" rx="6" fill="' + c + '"/>';
  }
  function dnTorso(d) {
    return (
      (d.plates || "") + (d.sail || "") +
      '<ellipse cx="48" cy="46" rx="32" ry="20" fill="' + d.color + '"/>' +
      '<ellipse cx="44" cy="52" rx="20" ry="10" fill="' + d.belly + '"/>' +
      dnLegs(d) + (d.pat || "") +
      '<ellipse cx="50" cy="73" rx="40" ry="5" fill="#8fd694" opacity=".6"/>'
    );
  }
  function dnBody(d) {
    return (d.tail || "") + dnTorso(d);
  }
  function dnHead(d) {
    return (
      (d.neck || "") + (d.horn || "") + (d.hplates || "") +
      '<ellipse cx="50" cy="42" rx="26" ry="19" fill="' + d.color + '"/>' +
      '<ellipse cx="70" cy="46" rx="13" ry="9" fill="' + d.color + '"/>' +
      (d.face || "") +
      '<circle cx="58" cy="36" r="5" fill="#fff"/><circle cx="60" cy="36" r="2.5" fill="#222"/>' +
      (d.hpat || "")
    );
  }
  function dnHeadFrag(d) {
    var j = d.join || { cx: 20, cy: 34, s: 0.85 };
    var tx = j.cx + 50 * j.s, ty = j.cy - 42 * j.s;
    return '<g transform="translate(' + tx.toFixed(1) + ',' + ty.toFixed(1) + ') scale(' + (-j.s).toFixed(2) + ',' + j.s + ')">' + dnHead(d) + "</g>";
  }
  function dnAssembled(d) {
    return dnSvgWrap(dnBody(d) + dnHeadFrag(d));
  }
  function dnParts(d, set) {
    var s = "";
    if (set.tail) s += d.tail || "";
    if (set.torso) s += dnTorso(d);
    if (set.head) s += dnHeadFrag(d);
    return dnSvgWrap(s);
  }
  function dnLegsIcon(d) {
    return dnSvgWrap(dnLegs(d) + '<path d="M8 76h88" stroke="#0002" stroke-width="2"/>', "8 46 88 34");
  }
  function dnConfetti() {
    var c = document.createElement("canvas");
    c.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:99";
    c.width = window.innerWidth;
    c.height = window.innerHeight;
    document.body.appendChild(c);
    var x = c.getContext("2d"), cols = ["#e63946", "#f4a261", "#2a9d8f", "#e9c46a", "#9b5de5", "#0077b6"];
    var p = [], i;
    for (i = 0; i < 110; i++) {
      p.push({
        x: Math.random() * c.width, y: -20 - Math.random() * c.height,
        w: 6 + Math.random() * 8, h: 8 + Math.random() * 6,
        vy: 2 + Math.random() * 4, vx: (Math.random() - 0.5) * 2,
        r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.2,
        col: cols[(Math.random() * cols.length) | 0],
      });
    }
    var n = 0;
    (function loop() {
      x.clearRect(0, 0, c.width, c.height);
      p.forEach(function (q) {
        q.x += q.vx; q.y += q.vy; q.r += q.vr;
        x.save(); x.translate(q.x, q.y); x.rotate(q.r);
        x.fillStyle = q.col; x.fillRect(-q.w / 2, -q.h / 2, q.w, q.h); x.restore();
      });
      if (++n < 160) requestAnimationFrame(loop); else c.remove();
    })();
  }

  function startDino() {
    clearTimers();
    stopSpeech();
    titleEl.textContent = "🦕 ركّب الديناصورات";
    backBtn.hidden = false;

    var level = "medium";
    var score = 0, pts = 0, combo = 1, time = 80, finished = false;
    var selected = null, hintsLeft = 0, earned = 0, partsDone = 0;
    var placed = {}, placed2 = {};

    screenEl.innerHTML =
      '<div class="dn-hud">' +
      '<span>⭐ <span id="dnPts">0</span></span>' +
      '<span>✅ <span id="dnDone">0</span>/8</span>' +
      '<span id="dnPartsHold" style="display:none">🧩 <span id="dnPartsTotal">0</span>/<span id="dnPartMax">16</span></span>' +
      '<span>🔥 <span id="dnCombo">1</span></span>' +
      '<span>⏱️ <span id="dnTime">80</span> ث</span>' +
      '<button id="dnHintBtn" class="dn-hint-btn">💡 <span id="dnHints">0</span></button>' +
      "</div>" +
      '<div class="dn-msg" id="dnMsg"></div>' +
      '<div class="dn-levels" id="dnLevels">' +
      '<button data-lv="easy">مبتدئ</button><button data-lv="medium" class="on">متوسط</button><button data-lv="hero">🏆 بطل</button>' +
      "</div>" +
      '<div class="dn-rule" id="dnMediumRule">🦵 متوسط: ١٦ قطعة (٨ أجسام + ٨ رؤوس)… ركّب الجزأين بمقارنة اللون + شكل الأرجل 🎨🦵</div>' +
      '<div class="dn-legend" id="dnLegLegend"><span>لوحة الأرجل — قارن شكل الأرجل قبل التركيب:</span><div class="dn-chips" id="dnLegChips"></div></div>' +
      '<div class="dn-rule" id="dnHeroRule">🎨 بطل: ركّب ٣ أجزاء (ذيل + جذع + رأس)… طابق اللون والذيل</div>' +
      '<div class="dn-legend" id="dnColorLegend"><span>لوحة الألوان — اضغط لوناً لإبراز أجزائه:</span><div class="dn-chips" id="dnColorChips"></div></div>' +
      '<div class="dn-board" id="dnBoard"></div>' +
      '<div class="dn-tray" id="dnTray"></div>' +
      '<div class="dn-actions">' +
      '<button class="dn-act" id="dnAgain">🔄 العب مجدداً</button>' +
      '<button class="dn-act verify" id="dnVerifyBtn">👀 تأكّد من الكل</button>' +
      "</div>" +
      '<div id="dnVerifyBar"><h3>👀 الديناصورات الكاملة — بنفس ترتيب الورقة ✅</h3><div class="dn-gallery" id="dnGallery"></div></div>' +
      '<div class="dn-note">💡 اضغط على أي ديناصور مكتمل لتكبيره 🔍</div>' +
      '<div class="dn-zoom" id="dnZoom"><div class="dn-zbox">' +
      '<button class="dn-zclose" id="dnZClose">✕</button>' +
      '<div class="dn-zimg" id="dnZImg"></div>' +
      '<div class="dn-zname" id="dnZName"></div>' +
      '<div class="dn-zhint">اضغط في أي مكان أو Esc للإغلاق • 🔍 اضغط على أي ديناصور لتكبيره</div>' +
      "</div></div>";

    var boardEl = document.getElementById("dnBoard");
    var trayEl = document.getElementById("dnTray");
    var msgEl = document.getElementById("dnMsg");
    var ptsEl = document.getElementById("dnPts");
    var doneEl = document.getElementById("dnDone");
    var comboEl = document.getElementById("dnCombo");
    var timeEl = document.getElementById("dnTime");
    var verifyBar = document.getElementById("dnVerifyBar");
    var galleryEl = document.getElementById("dnGallery");
    var zoomEl = document.getElementById("dnZoom");
    var hintBtn = document.getElementById("dnHintBtn");

    function setMsg(t) {
      msgEl.textContent = t;
    }
    function shake(el) {
      if (el.animate) {
        el.animate(
          [{ transform: "translateX(0)" }, { transform: "translateX(-7px)" }, { transform: "translateX(7px)" }, { transform: "translateX(0)" }],
          { duration: 240 }
        );
      }
    }
    function dnBravo() {
      tone(523, 0.12);
      tone(659, 0.12);
      tone(784, 0.14);
      tone(1046, 0.26, "triangle");
    }
    function clearPicked() {
      Array.prototype.forEach.call(trayEl.querySelectorAll(".dn-head"), function (x) {
        x.classList.remove("picked");
      });
      selected = null;
    }
    function openZoom(d) {
      document.getElementById("dnZImg").innerHTML = dnAssembled(d);
      document.getElementById("dnZName").textContent = "✅ " + d.name;
      zoomEl.classList.add("show");
      speakArabic(d.name);
      dnActiveZoomClose = closeZoom;
    }
    function closeZoom() {
      zoomEl.classList.remove("show");
      stopSpeech();
      dnActiveZoomClose = null;
    }
    document.getElementById("dnZClose").addEventListener("click", closeZoom);
    zoomEl.addEventListener("click", function (e) {
      if (e.target === zoomEl || e.target.classList.contains("dn-zbox")) closeZoom();
    });

    function buildLegLegend() {
      var box = document.getElementById("dnLegChips");
      box.innerHTML = "";
      DINOS.forEach(function (d) {
        var c = document.createElement("div");
        c.className = "dn-chip leg";
        c.style.borderColor = d.color;
        c.title = d.name;
        c.innerHTML = dnLegsIcon(d);
        c.addEventListener("click", function () {
          c.classList.remove("dn-pulse"); void c.offsetWidth; c.classList.add("dn-pulse");
          Array.prototype.forEach.call(trayEl.querySelectorAll('.dn-head[data-id="' + d.id + '"]'), function (p) {
            p.classList.remove("dn-pulse"); void p.offsetWidth; p.classList.add("dn-pulse");
          });
          setMsg("🦵 أرجل " + d.name + " — قارنها بالجسم الذي اخترته");
          tone(660, 0.07);
        });
        box.appendChild(c);
      });
    }
    function buildColorLegend() {
      var box = document.getElementById("dnColorChips");
      box.innerHTML = "";
      DINOS.forEach(function (d) {
        var c = document.createElement("div");
        c.className = "dn-chip";
        c.style.background = d.color;
        c.title = d.name;
        c.textContent = "●";
        c.addEventListener("click", function () {
          Array.prototype.forEach.call(box.querySelectorAll(".dn-chip"), function (x) { x.classList.remove("hi"); });
          c.classList.add("hi");
          Array.prototype.forEach.call(trayEl.querySelectorAll('.dn-head[data-id="' + d.id + '"]'), function (p) {
            p.classList.remove("dn-pulse"); void p.offsetWidth; p.classList.add("dn-pulse");
          });
          setMsg("🎨 " + d.name);
        });
        box.appendChild(c);
      });
    }

    function renderGallery() {
      galleryEl.innerHTML = "";
      DINOS.forEach(function (d) {
        var card = document.createElement("div");
        card.className = "dn-gcard";
        card.innerHTML = '<b>✅</b><div class="dn-gpart">' + dnAssembled(d) + "</div><span>" + d.name + "</span>";
        card.addEventListener("click", function () {
          openZoom(d);
        });
        galleryEl.appendChild(card);
      });
    }
    function showVerify() {
      renderGallery();
      verifyBar.classList.add("show");
    }

    function showLose() {
      recordBest(activeGame, earned);
      screenEl.innerHTML =
        '<section class="win">' +
        '<div class="win-emoji">⏰</div>' +
        "<h2>انتهى الوقت!</h2>" +
        "<p>حاول من جديد 💪</p>" +
        '<p class="win-stars">' + "⭐".repeat(Math.min(earned, 5)) + "</p>" +
        '<div class="win-buttons">' +
        '<button class="btn primary" id="dnLoseAgain">العب مرة أخرى</button>' +
        '<button class="btn" id="dnLoseHome">كل الألعاب</button>' +
        "</div></section>";
      document.getElementById("dnLoseAgain").addEventListener("click", startDino);
      document.getElementById("dnLoseHome").addEventListener("click", renderHome);
    }

    function completeOne(d) {
      selected = null;
      score++;
      pts += 10 * combo;
      combo = Math.min(combo + 1, DN_LEVELS[level].maxCombo);
      ptsEl.textContent = pts;
      doneEl.textContent = score;
      comboEl.textContent = combo;
      earned++;
      addStar();
      var ok = ["أحسنت! 🎉", "رائع! 🔥", "مذهل! ⭐", "بطل! 🏆"];
      setMsg(ok[Math.min(score - 1, 3)]);
      speakArabic(d.name);
      dnBravo();
      if (score === 8) {
        finished = true;
        setMsg("🏆 فزت! ركّبت كل الديناصورات!");
        dnConfetti();
        showVerify();
        later(function () {
          winScreen("🦕 ركّب الديناصورات", "ركّبت الديناصورات الثمانية كلها!", earned, startDino, "العب مرة أخرى");
        }, 1700);
      }
    }

    function wrong(slot) {
      combo = 1;
      comboEl.textContent = 1;
      var pen = DN_LEVELS[level].penalty;
      if (pen) {
        time = Math.max(0, time - pen);
        timeEl.textContent = time;
      }
      stopSpeech();
      soundBad();
      shake(slot);
      setMsg(level === "easy" ? "ليس هذا لونه.. حاول مجدداً 🎨🤔" : "انتبه للأرجل! طابق اللون وشكل الأرجل 🎨🦵");
      if (time <= 0) {
        finished = true;
        showLose();
      }
    }

    function countKeys(set) {
      var n = 0;
      for (var k in set) if (set[k]) n++;
      return n;
    }
    function mediumSlotHtml(d, set) {
      if (countKeys(set) >= 2) return dnAssembled(d);
      return set.body ? dnSvgWrap(dnBody(d)) : dnSvgWrap(dnHead(d));
    }

    function tryMatch(id, part, slot) {
      if (finished || !id) return;
      var d = DINOS.filter(function (x) { return x.id === id; })[0];
      if (!d) return;
      if (level === "medium") {
        if (slot.dataset.done === "1") return;
        if (id !== slot.dataset.id) { wrong(slot); return; }
        var set = placed2[id] || (placed2[id] = {});
        if (set[part]) {
          setMsg("هذا الجزء مركّب بالفعل 🧩");
          soundBad();
          shake(slot);
          return;
        }
        set[part] = true;
        partsDone++;
        document.getElementById("dnPartsTotal").textContent = partsDone;
        var th = trayEl.querySelector('.dn-head[data-id="' + id + '"][data-part="' + part + '"]');
        if (th) th.remove();
        slot.querySelector(".dn-stack").innerHTML = mediumSlotHtml(d, set);
        slot.querySelector(".dn-cnt").textContent = countKeys(set) + "/2";
        if (countKeys(set) < 2) {
          tone(620, 0.1);
          setMsg("جزء مركّب! 🧩 ركّب الجزء الآخر 💪");
          clearPicked();
          return;
        }
        slot.dataset.done = "1";
        slot.classList.add("assembled");
        slot.classList.remove("pop"); void slot.offsetWidth; slot.classList.add("pop");
        slot.querySelector(".dn-cnt").textContent = "2/2 ✅";
        slot.querySelector(".dn-dname").textContent = d.name;
        clearPicked();
        completeOne(d);
      } else if (level === "hero") {
        if (slot.dataset.done === "1") return;
        if (id !== slot.dataset.id) { wrong(slot); return; }
        var hset = placed[id] || (placed[id] = {});
        if (hset[part]) {
          setMsg("هذا الجزء مركّب بالفعل 🧩");
          soundBad();
          shake(slot);
          return;
        }
        hset[part] = true;
        partsDone++;
        document.getElementById("dnPartsTotal").textContent = partsDone;
        var th2 = trayEl.querySelector('.dn-head[data-id="' + id + '"][data-part="' + part + '"]');
        if (th2) th2.remove();
        slot.querySelector(".dn-stack").innerHTML = dnParts(d, hset);
        var hn = countKeys(hset);
        slot.querySelector(".dn-cnt").textContent = hn + "/3";
        if (hn < 3) {
          tone(620 + hn * 120, 0.1);
          setMsg("جزء مركّب! 🧩 أكمل الأجزاء الثلاثة 💪");
          clearPicked();
          return;
        }
        slot.dataset.done = "1";
        slot.classList.add("assembled");
        slot.classList.remove("pop"); void slot.offsetWidth; slot.classList.add("pop");
        slot.querySelector(".dn-cnt").textContent = "3/3 ✅";
        slot.querySelector(".dn-dname").textContent = d.name;
        clearPicked();
        completeOne(d);
      } else {
        if (slot.classList.contains("assembled")) return;
        if (id !== slot.dataset.id) { wrong(slot); return; }
        slot.querySelector(".dn-part").innerHTML = dnAssembled(d);
        slot.classList.add("assembled");
        slot.classList.remove("pop"); void slot.offsetWidth; slot.classList.add("pop");
        slot.querySelector(".dn-dname").textContent = d.name;
        var th3 = trayEl.querySelector('.dn-head[data-id="' + id + '"]');
        if (th3) th3.remove();
        clearPicked();
        completeOne(d);
      }
    }

    function ghostHtml() {
      return '<div class="dn-ghost"></div>';
    }

    function startRound() {
      clearTimers();
      stopSpeech();
      if (dnActiveZoomClose) dnActiveZoomClose();
      var cfg = DN_LEVELS[level];
      var isEasy = level === "easy", isMedium = level === "medium", isHero = level === "hero";
      score = 0; pts = 0; combo = 1; time = cfg.time; finished = false;
      selected = null; hintsLeft = cfg.hints; earned = 0; partsDone = 0;
      placed = {}; placed2 = {};
      ptsEl.textContent = "0";
      doneEl.textContent = "0";
      comboEl.textContent = "1";
      timeEl.textContent = time;
      document.getElementById("dnPartsTotal").textContent = "0";
      document.getElementById("dnPartMax").textContent = isHero ? "24" : isMedium ? "16" : "1";
      document.getElementById("dnPartsHold").style.display = (isMedium || isHero) ? "" : "none";
      document.getElementById("dnMediumRule").classList.toggle("show", isMedium);
      document.getElementById("dnLegLegend").classList.toggle("show", isMedium);
      document.getElementById("dnHeroRule").classList.toggle("show", isHero);
      document.getElementById("dnColorLegend").classList.toggle("show", isHero);
      hintBtn.style.display = isEasy ? "" : "none";
      document.getElementById("dnHints").textContent = hintsLeft;
      hintBtn.style.opacity = hintsLeft ? 1 : 0.45;
      boardEl.innerHTML = "";
      trayEl.innerHTML = "";
      verifyBar.classList.remove("show");
      setMsg(isHero ? "🎨 اسحب الأجزاء الثلاثة… أو اضغط جزءاً ثم اضغط بطاقته 👆" : isMedium ? "🦵 متوسط: اسحب الجسم والرأس (جزآن منفصلان)… طابق اللون والأرجل 👆" : "🦕 مبتدئ: طابق الرأس باللون… ثم انتقل للمتوسط والبطل 👆");
      if (isMedium) buildLegLegend();
      if (isHero) buildColorLegend();
      function rnd() {
        return cfg.rot ? (cfg.rot[0] + Math.random() * (cfg.rot[1] - cfg.rot[0])) * (Math.random() < 0.5 ? -1 : 1) : 0;
      }

      DINOS.forEach(function (d) {
        var s = document.createElement("div");
        s.className = "dn-slot" + (isHero ? " three" : isMedium ? " two" : "");
        s.dataset.id = d.id;
        s.dataset.done = "0";
        s.style.background = d.bg;
        if (isHero || isMedium) {
          s.innerHTML =
            '<div class="dn-stack">' + ghostHtml() + '</div>' +
            '<span class="dn-cnt">0/' + (isHero ? "3" : "2") + "</span>" +
            '<span class="dn-okbadge">✅</span><span class="dn-dname"></span>' +
            (isMedium ? '<span class="dn-legmark">' + dnLegsIcon(d) + "</span>" : "");
        } else {
          s.innerHTML = '<div class="dn-part">' + dnSvgWrap(dnBody(d)) + '</div><span class="dn-okbadge">✅</span><span class="dn-dname"></span>';
        }
        s.addEventListener("dragover", function (e) { if (finished) return; e.preventDefault(); s.classList.add("over"); });
        s.addEventListener("dragleave", function () { s.classList.remove("over"); });
        s.addEventListener("drop", function (e) {
          e.preventDefault();
          s.classList.remove("over");
          tryMatch(e.dataTransfer.getData("text"), e.dataTransfer.getData("part") || "head", s);
          clearPicked();
        });
        s.addEventListener("click", function () {
          if (finished) return;
          if ((isHero || isMedium) ? s.dataset.done === "1" : s.classList.contains("assembled")) {
            openZoom(d);
            return;
          }
          if (!selected) {
            setMsg("اختر جزءاً أولاً 🙂");
            return;
          }
          tryMatch(selected.id, selected.part, s);
          clearPicked();
        });
        boardEl.appendChild(s);
      });

      var pool = [];
      if (isHero) {
        DINOS.forEach(function (d) { ["tail", "torso", "head"].forEach(function (part) { pool.push({ d: d, part: part }); }); });
      } else if (isMedium) {
        DINOS.forEach(function (d) { pool.push({ d: d, part: "body" }); pool.push({ d: d, part: "head" }); });
      } else {
        DINOS.forEach(function (d) { pool.push({ d: d, part: "head" }); });
      }
      shuffle(pool).forEach(function (item) {
        var d = item.d, part = item.part;
        var h = document.createElement("div");
        h.className = "dn-head";
        h.draggable = true;
        h.dataset.id = d.id;
        h.dataset.part = part;
        h.style.background = d.bg;
        h.style.border = "3px solid " + d.color;
        h.style.setProperty("--rot", rnd().toFixed(1) + "deg");
        if (isHero) {
          var frag = part === "tail" ? (d.tail || "") : part === "torso" ? dnTorso(d) : dnHeadFrag(d);
          h.innerHTML = dnSvgWrap(frag);
        } else if (isMedium) {
          h.innerHTML = part === "body" ? dnSvgWrap(dnBody(d)) : dnSvgWrap(dnHead(d));
        } else {
          h.innerHTML = dnSvgWrap(dnHead(d));
        }
        h.title = DN_PART_LABELS[part] + " — " + d.name;
        if (isMedium) {
          var tg = document.createElement("span");
          tg.className = "dn-tag";
          tg.textContent = DN_PART_LABELS[part];
          h.appendChild(tg);
        }
        h.addEventListener("dragstart", function (e) {
          e.dataTransfer.setData("text", d.id);
          e.dataTransfer.setData("part", part);
        });
        h.addEventListener("click", function () {
          if (finished) return;
          var same = selected && selected.id === d.id && selected.part === part;
          Array.prototype.forEach.call(trayEl.querySelectorAll(".dn-head"), function (x) { x.classList.remove("picked"); });
          selected = same ? null : { id: d.id, part: part };
          if (selected) h.classList.add("picked");
          setMsg(selected ? "الآن اضغط على بطاقته 👆" : "اختر جزءاً أولاً 🙂");
          soundClick();
        });
        trayEl.appendChild(h);
      });

      function tick() {
        if (finished) return;
        time--;
        timeEl.textContent = time;
        if (time <= 0) {
          finished = true;
          setMsg("⏰ انتهى الوقت! حاول من جديد 💪");
          soundBad();
          showLose();
          return;
        }
        later(tick, 1000);
      }
      later(tick, 1000);
    }

    hintBtn.addEventListener("click", function () {
      if (finished || !hintsLeft) {
        setMsg("لا تلميحات في هذا المستوى 🏆");
        return;
      }
      var h = trayEl.querySelector(".dn-head");
      if (!h) return;
      var s = boardEl.querySelector('.dn-slot[data-id="' + h.dataset.id + '"]');
      if (s && !s.classList.contains("assembled")) {
        s.classList.remove("dn-pulse"); void s.offsetWidth; s.classList.add("dn-pulse");
        hintsLeft--;
        document.getElementById("dnHints").textContent = hintsLeft;
        hintBtn.style.opacity = hintsLeft ? 1 : 0.45;
        tone(880, 0.12);
        setMsg("تلميح 💡");
      }
    });
    Array.prototype.forEach.call(document.querySelectorAll("#dnLevels button"), function (b) {
      b.addEventListener("click", function () {
        level = b.dataset.lv;
        Array.prototype.forEach.call(document.querySelectorAll("#dnLevels button"), function (x) { x.classList.remove("on"); });
        b.classList.add("on");
        soundClick();
        startRound();
      });
    });
    document.getElementById("dnAgain").addEventListener("click", function () {
      soundClick();
      startRound();
    });
    document.getElementById("dnVerifyBtn").addEventListener("click", showVerify);

    startRound();
  }

  /* ---------- Game 18: Animal body match (رحيق الحيوانات) ---------- */
  var ANIMALS = [
    {
      id: "cat", name: "القطة", color: "#e58a6b", belly: "#ffe9df", bg: "#fff0ea", join: { cx: 24, cy: 36, s: 0.86 },
      legs: '<rect x="22" y="58" width="10" height="18" rx="5" fill="#e58a6b"/><rect x="36" y="59" width="9" height="17" rx="4.5" fill="#e58a6b"/><rect x="54" y="59" width="9" height="17" rx="4.5" fill="#e58a6b"/><rect x="66" y="58" width="10" height="18" rx="5" fill="#e58a6b"/><path d="M20 76h14M64 76h14" stroke="#e58a6b" stroke-width="4" stroke-linecap="round"/>',
      tail: '<path d="M72 48 Q98 46 96 18 Q90 38 68 42Z" fill="#e58a6b"/>',
      pat: '<path d="M28 44l6 11M42 41l6 11M56 44l6 11" stroke="#b85c3e" stroke-width="4" stroke-linecap="round"/>',
      ears: '<path d="M30 30 L24 6 L46 20 Z" fill="#e58a6b"/><path d="M52 20 L68 6 L68 30 Z" fill="#e58a6b"/><path d="M34 24 L31 13 L41 19 Z" fill="#ffd0bb"/><path d="M57 19 L65 13 L64 24 Z" fill="#ffd0bb"/>',
      hpat: '<path d="M46 17l3 8M55 15l3 8" stroke="#b85c3e" stroke-width="3" stroke-linecap="round"/>',
      face: '<path d="M70 42l6 0-3 4Z" fill="#d95d7c"/><path d="M73 46q-2 5-7 4M73 46q2 5 7 4" stroke="#6b3a26" stroke-width="2" fill="none"/><path d="M80 48l9-3M80 52l9 2" stroke="#6b3a26" stroke-width="1.6" stroke-linecap="round"/>',
    },
    {
      id: "dog", name: "الكلب", color: "#b9773d", belly: "#ffe8cc", bg: "#f7ede2", join: { cx: 24, cy: 38, s: 0.86 },
      legs: '<rect x="20" y="58" width="12" height="18" rx="6" fill="#b9773d"/><rect x="35" y="59" width="11" height="17" rx="5.5" fill="#b9773d"/><rect x="52" y="59" width="11" height="17" rx="5.5" fill="#b9773d"/><rect x="65" y="58" width="12" height="18" rx="6" fill="#b9773d"/>',
      tail: '<path d="M74 46 Q96 42 97 26 Q88 40 70 40Z" fill="#b9773d"/>',
      pat: '<ellipse cx="40" cy="42" rx="7" ry="9" fill="#8a5226"/>',
      ears: '<path d="M28 30 Q16 34 20 52 Q30 46 34 34Z" fill="#8a5226"/><path d="M52 20 Q68 14 70 30 Q64 36 54 30Z" fill="#8a5226"/>',
      hpat: '<circle cx="44" cy="33" r="8" fill="#8a5226"/>',
      face: '<ellipse cx="77" cy="44" rx="5" ry="4" fill="#3b2a1e"/><path d="M77 48q-2 5-7 5M77 48q2 5 7 5" stroke="#3b2a1e" stroke-width="2" fill="none"/><path d="M73 55q5 5 9 1" stroke="#e06d8a" stroke-width="3" fill="none" stroke-linecap="round"/>',
    },
    {
      id: "rabbit", name: "الأرنب", color: "#e3c9a8", belly: "#fff7ec", bg: "#fdf6ec", join: { cx: 22, cy: 34, s: 0.78 },
      legs: '<ellipse cx="26" cy="68" rx="13" ry="8" fill="#e3c9a8"/><ellipse cx="62" cy="68" rx="13" ry="8" fill="#e3c9a8"/><rect x="34" y="56" width="9" height="16" rx="4" fill="#e3c9a8"/><rect x="50" y="56" width="9" height="16" rx="4" fill="#e3c9a8"/>',
      tail: '<circle cx="80" cy="48" r="10" fill="#fff7ec" stroke="#d9c3a3" stroke-width="2"/>',
      pat: "",
      ears: '<ellipse cx="34" cy="12" rx="7" ry="21" fill="#e3c9a8"/><ellipse cx="62" cy="10" rx="7" ry="22" fill="#e3c9a8"/><ellipse cx="34" cy="13" rx="3.5" ry="15" fill="#f6b8c8"/><ellipse cx="62" cy="11" rx="3.5" ry="16" fill="#f6b8c8"/>',
      hpat: "",
      face: '<path d="M71 42l6 0-3 4Z" fill="#ef8fa8"/><path d="M74 46q-2 5-6 4M74 46q2 5 6 4" stroke="#9c7a55" stroke-width="2" fill="none"/><path d="M81 48l8-2M81 52l8 2" stroke="#9c7a55" stroke-width="1.5" stroke-linecap="round"/>',
    },
    {
      id: "lion", name: "الأسد", color: "#e9b44c", belly: "#fff0cf", bg: "#fff6dc", join: { cx: 26, cy: 40, s: 0.82 },
      legs: '<rect x="18" y="58" width="12" height="18" rx="6" fill="#e9b44c"/><rect x="34" y="59" width="11" height="17" rx="5.5" fill="#e9b44c"/><rect x="52" y="59" width="11" height="17" rx="5.5" fill="#e9b44c"/><rect x="65" y="58" width="12" height="18" rx="6" fill="#e9b44c"/><circle cx="23" cy="74" r="5" fill="#e9b44c"/><circle cx="71" cy="74" r="5" fill="#e9b44c"/>',
      tail: '<path d="M74 48 Q94 52 93 32" stroke="#e9b44c" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="93" cy="28" r="6.5" fill="#c46a1b"/>',
      pat: "",
      ears: '<circle cx="50" cy="43" r="34" fill="#c46a1b"/><circle cx="32" cy="15" r="8" fill="#e9b44c"/><circle cx="68" cy="14" r="8" fill="#e9b44c"/>',
      hpat: "",
      face: '<path d="M68 41l8 0-4 5Z" fill="#7a3b12"/><path d="M72 46q-2 5-7 4M72 46q2 5 7 4" stroke="#7a3b12" stroke-width="2" fill="none"/>',
    },
    {
      id: "elephant", name: "الفيل", color: "#9aa5b1", belly: "#dfe6ee", bg: "#eef2f7", join: { cx: 30, cy: 32, s: 0.8 }, muzzle: false,
      legs: '<rect x="18" y="56" width="14" height="21" rx="6" fill="#9aa5b1"/><rect x="34" y="57" width="13" height="20" rx="6" fill="#9aa5b1"/><rect x="52" y="57" width="13" height="20" rx="6" fill="#9aa5b1"/><rect x="67" y="56" width="14" height="21" rx="6" fill="#9aa5b1"/>',
      tail: '<path d="M76 48 Q92 50 92 60" stroke="#9aa5b1" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M90 60l7 4-7 4Z" fill="#6f7b8a"/>',
      pat: "",
      ears: '<ellipse cx="28" cy="40" rx="19" ry="23" fill="#8794a3"/><ellipse cx="68" cy="36" rx="15" ry="19" fill="#8794a3"/>',
      hpat: "",
      face: '<path d="M78 46 q15 3 12 19 q-2 8 -11 6" stroke="#9aa5b1" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M73 50 q5 7 2 12" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>',
    },
    {
      id: "frog", name: "الضفدع", color: "#57cc99", belly: "#d8f3dc", bg: "#e6f9ee", join: { cx: 24, cy: 40, s: 0.84 }, muzzle: false, eyes: false,
      legs: '<path d="M20 64 q-10 8 0 12 h16 q-8 -6 0 -12Z" fill="#3fa97a"/><path d="M54 64 q-10 8 0 12 h16 q-8 -6 0 -12Z" fill="#3fa97a"/><rect x="36" y="60" width="8" height="12" rx="4" fill="#3fa97a"/><rect x="52" y="60" width="8" height="12" rx="4" fill="#3fa97a"/>',
      tail: '<path d="M74 50 Q93 48 95 58 Q82 54 72 54Z" fill="#57cc99"/>',
      pat: '<circle cx="32" cy="44" r="4.5" fill="#3fa97a"/><circle cx="48" cy="40" r="3.5" fill="#3fa97a"/><circle cx="58" cy="46" r="3" fill="#3fa97a"/>',
      ears: "",
      hpat: "",
      face: '<path d="M60 46 q12 2 18 8" stroke="#2d6a4f" stroke-width="2.5" fill="none" stroke-linecap="round"/><circle cx="40" cy="16" r="11" fill="#57cc99"/><circle cx="62" cy="14" r="11" fill="#57cc99"/><circle cx="40" cy="16" r="6" fill="#fff"/><circle cx="62" cy="14" r="6" fill="#fff"/><circle cx="40" cy="16" r="3" fill="#222"/><circle cx="62" cy="14" r="3" fill="#222"/>',
    },
    {
      id: "panda", name: "الباندا", color: "#e8eaed", outline: "#c3cbd3", belly: "#ffffff", bg: "#eef3ef", join: { cx: 24, cy: 38, s: 0.86 }, eyes: false,
      legs: '<rect x="18" y="57" width="14" height="19" rx="6" fill="#2b2b2b"/><rect x="34" y="58" width="13" height="18" rx="6" fill="#2b2b2b"/><rect x="52" y="58" width="13" height="18" rx="6" fill="#2b2b2b"/><rect x="66" y="57" width="14" height="19" rx="6" fill="#2b2b2b"/>',
      tail: '<circle cx="80" cy="50" r="7" fill="#e8eaed" stroke="#c3cbd3" stroke-width="2"/>',
      pat: '<ellipse cx="30" cy="50" rx="8" ry="10" fill="#2b2b2b"/>',
      ears: '<circle cx="32" cy="16" r="10" fill="#2b2b2b"/><circle cx="70" cy="14" r="10" fill="#2b2b2b"/>',
      hpat: "",
      face: '<ellipse cx="41" cy="35" rx="9" ry="11" fill="#2b2b2b"/><ellipse cx="63" cy="34" rx="8" ry="10" fill="#2b2b2b"/><circle cx="42" cy="35" r="4" fill="#fff"/><circle cx="43" cy="35" r="2.2" fill="#222"/><circle cx="63" cy="34" r="3.6" fill="#fff"/><circle cx="64" cy="34" r="2" fill="#222"/><ellipse cx="76" cy="45" rx="5" ry="3.5" fill="#2b2b2b"/><path d="M76 49q-2 4-6 3M76 49q2 4 6 3" stroke="#2b2b2b" stroke-width="1.8" fill="none"/>',
    },
    {
      id: "duck", name: "البطة", color: "#ffd166", belly: "#fff3c4", bg: "#fffbe6", join: { cx: 28, cy: 38, s: 0.84 }, muzzle: false,
      legs: '<path d="M34 58v14M34 72l-8 4M34 72l8 4" stroke="#f77f00" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M56 58v14M56 72l-8 4M56 72l8 4" stroke="#f77f00" stroke-width="5" fill="none" stroke-linecap="round"/>',
      tail: '<path d="M74 46l18-8-6 12Z" fill="#ffd166"/>',
      pat: '<ellipse cx="44" cy="46" rx="16" ry="10" fill="#ffe08a"/><path d="M34 46q10 6 20 2" stroke="#e0a800" stroke-width="2" fill="none"/>',
      ears: '<path d="M46 22q4-10 10-8" stroke="#ffd166" stroke-width="5" fill="none" stroke-linecap="round"/>',
      hpat: "",
      face: '<path d="M76 43q14 0 14 6q0 5-14 4Z" fill="#f77f00"/><path d="M77 49h12" stroke="#c85a00" stroke-width="1.5"/>',
    },
  ];

  function anHead(d) {
    var st = d.outline ? ' stroke="' + d.outline + '" stroke-width="2.5"' : "";
    return (
      (d.ears || "") + (d.hpat || "") +
      '<ellipse cx="50" cy="42" rx="25" ry="22" fill="' + d.color + '"' + st + "/>" +
      (d.muzzle === false ? "" : '<ellipse cx="66" cy="48" rx="15" ry="11" fill="' + d.belly + '"/>') +
      (d.face || "") +
      (d.eyes === false ? "" : '<circle cx="54" cy="34" r="5" fill="#fff"/><circle cx="56" cy="34" r="2.6" fill="#222"/>')
    );
  }
  function anHeadFrag(d) {
    var j = d.join || { cx: 24, cy: 36, s: 0.85 };
    var tx = j.cx + 50 * j.s, ty = j.cy - 42 * j.s;
    return '<g transform="translate(' + tx.toFixed(1) + ',' + ty.toFixed(1) + ') scale(' + (-j.s).toFixed(2) + ',' + j.s + ')">' + anHead(d) + "</g>";
  }
  function anTorso(d) {
    var st = d.outline ? ' stroke="' + d.outline + '" stroke-width="2.5"' : "";
    return (
      '<ellipse cx="48" cy="48" rx="30" ry="19" fill="' + d.color + '"' + st + "/>" +
      '<ellipse cx="46" cy="54" rx="18" ry="9" fill="' + d.belly + '"/>' +
      (d.legs || "") + (d.pat || "") +
      '<ellipse cx="48" cy="76" rx="38" ry="4.5" fill="#8fd694" opacity=".5"/>'
    );
  }
  function anBody(d) {
    return (d.tail || "") + anTorso(d);
  }
  function anAssembled(d) {
    return dnSvgWrap(anBody(d) + anHeadFrag(d));
  }
  function anParts(d, set) {
    var s = "";
    if (set.tail) s += d.tail || "";
    if (set.torso) s += anTorso(d);
    if (set.head) s += anHeadFrag(d);
    return dnSvgWrap(s);
  }
  function anLegsIcon(d) {
    return dnSvgWrap((d.legs || "") + '<path d="M8 76h88" stroke="#0002" stroke-width="2"/>', "8 46 88 34");
  }

  function startAnimals() {
    clearTimers();
    stopSpeech();
    titleEl.textContent = "🐾 ركّب الحيوانات";
    backBtn.hidden = false;

    var level = "medium";
    var score = 0, pts = 0, combo = 1, time = 80, finished = false;
    var selected = null, hintsLeft = 0, earned = 0, partsDone = 0;
    var placed = {}, placed2 = {};

    screenEl.innerHTML =
      '<div class="dn-hud">' +
      '<span>⭐ <span id="dnPts">0</span></span>' +
      '<span>✅ <span id="dnDone">0</span>/8</span>' +
      '<span id="dnPartsHold" style="display:none">🧩 <span id="dnPartsTotal">0</span>/<span id="dnPartMax">16</span></span>' +
      '<span>🔥 <span id="dnCombo">1</span></span>' +
      '<span>⏱️ <span id="dnTime">80</span> ث</span>' +
      '<button id="dnHintBtn" class="dn-hint-btn">💡 <span id="dnHints">0</span></button>' +
      "</div>" +
      '<div class="dn-msg" id="dnMsg"></div>' +
      '<div class="dn-levels" id="dnLevels">' +
      '<button data-lv="easy">مبتدئ</button><button data-lv="medium" class="on">متوسط</button><button data-lv="hero">🏆 بطل</button>' +
      "</div>" +
      '<div class="dn-rule" id="dnMediumRule">🦵 متوسط: ١٦ قطعة (٨ أجسام + ٨ رؤوس)… ركّب الجزأين بمقارنة اللون + شكل الأرجل 🎨🦵</div>' +
      '<div class="dn-legend" id="dnLegLegend"><span>لوحة الأرجل — قارن شكل الأرجل قبل التركيب:</span><div class="dn-chips" id="dnLegChips"></div></div>' +
      '<div class="dn-rule" id="dnHeroRule">🎨 بطل: ركّب ٣ أجزاء (ذيل + جذع + رأس)… طابق اللون والذيل</div>' +
      '<div class="dn-legend" id="dnColorLegend"><span>لوحة الألوان — اضغط لوناً لإبراز أجزائه:</span><div class="dn-chips" id="dnColorChips"></div></div>' +
      '<div class="dn-board" id="dnBoard"></div>' +
      '<div class="dn-tray" id="dnTray"></div>' +
      '<div class="dn-actions">' +
      '<button class="dn-act" id="dnAgain">🔄 العب مجدداً</button>' +
      '<button class="dn-act verify" id="dnVerifyBtn">👀 تأكّد من الكل</button>' +
      "</div>" +
      '<div id="dnVerifyBar"><h3>👀 الحيوانات الكاملة ✅</h3><div class="dn-gallery" id="dnGallery"></div></div>' +
      '<div class="dn-note">💡 اضغط على أي حيوان مكتمل لتكبيره 🔍</div>' +
      '<div class="dn-zoom" id="dnZoom"><div class="dn-zbox">' +
      '<button class="dn-zclose" id="dnZClose">✕</button>' +
      '<div class="dn-zimg" id="dnZImg"></div>' +
      '<div class="dn-zname" id="dnZName"></div>' +
      '<div class="dn-zhint">اضغط في أي مكان أو Esc للإغلاق • 🔍 اضغط على أي حيوان لتكبيره</div>' +
      "</div></div>";

    var boardEl = document.getElementById("dnBoard");
    var trayEl = document.getElementById("dnTray");
    var msgEl = document.getElementById("dnMsg");
    var ptsEl = document.getElementById("dnPts");
    var doneEl = document.getElementById("dnDone");
    var comboEl = document.getElementById("dnCombo");
    var timeEl = document.getElementById("dnTime");
    var verifyBar = document.getElementById("dnVerifyBar");
    var galleryEl = document.getElementById("dnGallery");
    var zoomEl = document.getElementById("dnZoom");
    var hintBtn = document.getElementById("dnHintBtn");

    function setMsg(t) {
      msgEl.textContent = t;
    }
    function shake(el) {
      if (el.animate) {
        el.animate(
          [{ transform: "translateX(0)" }, { transform: "translateX(-7px)" }, { transform: "translateX(7px)" }, { transform: "translateX(0)" }],
          { duration: 240 }
        );
      }
    }
    function animalBravo() {
      tone(523, 0.12);
      tone(659, 0.12);
      tone(784, 0.14);
      tone(1046, 0.26, "triangle");
    }
    function clearPicked() {
      Array.prototype.forEach.call(trayEl.querySelectorAll(".dn-head"), function (x) {
        x.classList.remove("picked");
      });
      selected = null;
    }
    function openZoom(d) {
      document.getElementById("dnZImg").innerHTML = anAssembled(d);
      document.getElementById("dnZName").textContent = "✅ " + d.name;
      zoomEl.classList.add("show");
      speakArabic(d.name);
      dnActiveZoomClose = closeZoom;
    }
    function closeZoom() {
      zoomEl.classList.remove("show");
      stopSpeech();
      dnActiveZoomClose = null;
    }
    document.getElementById("dnZClose").addEventListener("click", closeZoom);
    zoomEl.addEventListener("click", function (e) {
      if (e.target === zoomEl || e.target.classList.contains("dn-zbox")) closeZoom();
    });

    function buildLegLegend() {
      var box = document.getElementById("dnLegChips");
      box.innerHTML = "";
      ANIMALS.forEach(function (d) {
        var c = document.createElement("div");
        c.className = "dn-chip leg";
        c.style.borderColor = d.color;
        c.title = d.name;
        c.innerHTML = anLegsIcon(d);
        c.addEventListener("click", function () {
          c.classList.remove("dn-pulse"); void c.offsetWidth; c.classList.add("dn-pulse");
          Array.prototype.forEach.call(trayEl.querySelectorAll('.dn-head[data-id="' + d.id + '"]'), function (p) {
            p.classList.remove("dn-pulse"); void p.offsetWidth; p.classList.add("dn-pulse");
          });
          setMsg("🦵 أرجل " + d.name + " — قارنها بالجسم الذي اخترته");
          tone(660, 0.07);
        });
        box.appendChild(c);
      });
    }
    function buildColorLegend() {
      var box = document.getElementById("dnColorChips");
      box.innerHTML = "";
      ANIMALS.forEach(function (d) {
        var c = document.createElement("div");
        c.className = "dn-chip";
        c.style.background = d.color;
        c.title = d.name;
        c.textContent = "●";
        c.addEventListener("click", function () {
          Array.prototype.forEach.call(box.querySelectorAll(".dn-chip"), function (x) { x.classList.remove("hi"); });
          c.classList.add("hi");
          Array.prototype.forEach.call(trayEl.querySelectorAll('.dn-head[data-id="' + d.id + '"]'), function (p) {
            p.classList.remove("dn-pulse"); void p.offsetWidth; p.classList.add("dn-pulse");
          });
          setMsg("🎨 " + d.name);
        });
        box.appendChild(c);
      });
    }

    function renderGallery() {
      galleryEl.innerHTML = "";
      ANIMALS.forEach(function (d) {
        var card = document.createElement("div");
        card.className = "dn-gcard";
        card.innerHTML = '<b>✅</b><div class="dn-gpart">' + anAssembled(d) + "</div><span>" + d.name + "</span>";
        card.addEventListener("click", function () {
          openZoom(d);
        });
        galleryEl.appendChild(card);
      });
    }
    function showVerify() {
      renderGallery();
      verifyBar.classList.add("show");
    }

    function showLose() {
      recordBest(activeGame, earned);
      screenEl.innerHTML =
        '<section class="win">' +
        '<div class="win-emoji">⏰</div>' +
        "<h2>انتهى الوقت!</h2>" +
        "<p>حاول من جديد 💪</p>" +
        '<p class="win-stars">' + "⭐".repeat(Math.min(earned, 5)) + "</p>" +
        '<div class="win-buttons">' +
        '<button class="btn primary" id="dnLoseAgain">العب مرة أخرى</button>' +
        '<button class="btn" id="dnLoseHome">كل الألعاب</button>' +
        "</div></section>";
      document.getElementById("dnLoseAgain").addEventListener("click", startAnimals);
      document.getElementById("dnLoseHome").addEventListener("click", renderHome);
    }

    function completeOne(d) {
      selected = null;
      score++;
      pts += 10 * combo;
      combo = Math.min(combo + 1, DN_LEVELS[level].maxCombo);
      ptsEl.textContent = pts;
      doneEl.textContent = score;
      comboEl.textContent = combo;
      earned++;
      addStar();
      var ok = ["أحسنت! 🎉", "رائع! 🔥", "مذهل! ⭐", "بطل! 🏆"];
      setMsg(ok[Math.min(score - 1, 3)]);
      speakArabic(d.name);
      animalBravo();
      if (score === 8) {
        finished = true;
        setMsg("🏆 فزت! ركّبت كل الحيوانات!");
        dnConfetti();
        showVerify();
        later(function () {
          winScreen("🐾 ركّب الحيوانات", "ركّبت الحيوانات الثمانية كلها!", earned, startAnimals, "العب مرة أخرى");
        }, 1700);
      }
    }

    function wrong(slot) {
      combo = 1;
      comboEl.textContent = 1;
      var pen = DN_LEVELS[level].penalty;
      if (pen) {
        time = Math.max(0, time - pen);
        timeEl.textContent = time;
      }
      stopSpeech();
      soundBad();
      shake(slot);
      setMsg(level === "easy" ? "ليس هذا لونه.. حاول مجدداً 🎨🤔" : "انتبه للأرجل! طابق اللون وشكل الأرجل 🎨🦵");
      if (time <= 0) {
        finished = true;
        showLose();
      }
    }

    function countKeys(set) {
      var n = 0;
      for (var k in set) if (set[k]) n++;
      return n;
    }
    function mediumSlotHtml(d, set) {
      if (countKeys(set) >= 2) return anAssembled(d);
      return set.body ? dnSvgWrap(anBody(d)) : dnSvgWrap(anHead(d), "14 -14 82 78");
    }

    function tryMatch(id, part, slot) {
      if (finished || !id) return;
      var d = ANIMALS.filter(function (x) { return x.id === id; })[0];
      if (!d) return;
      if (level === "medium") {
        if (slot.dataset.done === "1") return;
        if (id !== slot.dataset.id) { wrong(slot); return; }
        var set = placed2[id] || (placed2[id] = {});
        if (set[part]) {
          setMsg("هذا الجزء مركّب بالفعل 🧩");
          soundBad();
          shake(slot);
          return;
        }
        set[part] = true;
        partsDone++;
        document.getElementById("dnPartsTotal").textContent = partsDone;
        var th = trayEl.querySelector('.dn-head[data-id="' + id + '"][data-part="' + part + '"]');
        if (th) th.remove();
        slot.querySelector(".dn-stack").innerHTML = mediumSlotHtml(d, set);
        slot.querySelector(".dn-cnt").textContent = countKeys(set) + "/2";
        if (countKeys(set) < 2) {
          tone(620, 0.1);
          setMsg("جزء مركّب! 🧩 ركّب الجزء الآخر 💪");
          clearPicked();
          return;
        }
        slot.dataset.done = "1";
        slot.classList.add("assembled");
        slot.classList.remove("pop"); void slot.offsetWidth; slot.classList.add("pop");
        slot.querySelector(".dn-cnt").textContent = "2/2 ✅";
        slot.querySelector(".dn-dname").textContent = d.name;
        clearPicked();
        completeOne(d);
      } else if (level === "hero") {
        if (slot.dataset.done === "1") return;
        if (id !== slot.dataset.id) { wrong(slot); return; }
        var hset = placed[id] || (placed[id] = {});
        if (hset[part]) {
          setMsg("هذا الجزء مركّب بالفعل 🧩");
          soundBad();
          shake(slot);
          return;
        }
        hset[part] = true;
        partsDone++;
        document.getElementById("dnPartsTotal").textContent = partsDone;
        var th2 = trayEl.querySelector('.dn-head[data-id="' + id + '"][data-part="' + part + '"]');
        if (th2) th2.remove();
        slot.querySelector(".dn-stack").innerHTML = anParts(d, hset);
        var hn = countKeys(hset);
        slot.querySelector(".dn-cnt").textContent = hn + "/3";
        if (hn < 3) {
          tone(620 + hn * 120, 0.1);
          setMsg("جزء مركّب! 🧩 أكمل الأجزاء الثلاثة 💪");
          clearPicked();
          return;
        }
        slot.dataset.done = "1";
        slot.classList.add("assembled");
        slot.classList.remove("pop"); void slot.offsetWidth; slot.classList.add("pop");
        slot.querySelector(".dn-cnt").textContent = "3/3 ✅";
        slot.querySelector(".dn-dname").textContent = d.name;
        clearPicked();
        completeOne(d);
      } else {
        if (slot.classList.contains("assembled")) return;
        if (id !== slot.dataset.id) { wrong(slot); return; }
        slot.querySelector(".dn-part").innerHTML = anAssembled(d);
        slot.classList.add("assembled");
        slot.classList.remove("pop"); void slot.offsetWidth; slot.classList.add("pop");
        slot.querySelector(".dn-dname").textContent = d.name;
        var th3 = trayEl.querySelector('.dn-head[data-id="' + id + '"]');
        if (th3) th3.remove();
        clearPicked();
        completeOne(d);
      }
    }

    function ghostHtml() {
      return '<div class="dn-ghost"></div>';
    }

    function startRound() {
      clearTimers();
      stopSpeech();
      if (dnActiveZoomClose) dnActiveZoomClose();
      var cfg = DN_LEVELS[level];
      var isEasy = level === "easy", isMedium = level === "medium", isHero = level === "hero";
      score = 0; pts = 0; combo = 1; time = cfg.time; finished = false;
      selected = null; hintsLeft = cfg.hints; earned = 0; partsDone = 0;
      placed = {}; placed2 = {};
      ptsEl.textContent = "0";
      doneEl.textContent = "0";
      comboEl.textContent = "1";
      timeEl.textContent = time;
      document.getElementById("dnPartsTotal").textContent = "0";
      document.getElementById("dnPartMax").textContent = isHero ? "24" : isMedium ? "16" : "1";
      document.getElementById("dnPartsHold").style.display = (isMedium || isHero) ? "" : "none";
      document.getElementById("dnMediumRule").classList.toggle("show", isMedium);
      document.getElementById("dnLegLegend").classList.toggle("show", isMedium);
      document.getElementById("dnHeroRule").classList.toggle("show", isHero);
      document.getElementById("dnColorLegend").classList.toggle("show", isHero);
      hintBtn.style.display = isEasy ? "" : "none";
      document.getElementById("dnHints").textContent = hintsLeft;
      hintBtn.style.opacity = hintsLeft ? 1 : 0.45;
      boardEl.innerHTML = "";
      trayEl.innerHTML = "";
      verifyBar.classList.remove("show");
      setMsg(isHero ? "🎨 اسحب الأجزاء الثلاثة… أو اضغط جزءاً ثم اضغط بطاقته 👆" : isMedium ? "🦵 متوسط: اسحب الجسم والرأس (جزآن منفصلان)… طابق اللون والأرجل 👆" : "🐾 مبتدئ: طابق الرأس باللون… ثم انتقل للمتوسط والبطل 👆");
      if (isMedium) buildLegLegend();
      if (isHero) buildColorLegend();
      function rnd() {
        return cfg.rot ? (cfg.rot[0] + Math.random() * (cfg.rot[1] - cfg.rot[0])) * (Math.random() < 0.5 ? -1 : 1) : 0;
      }

      ANIMALS.forEach(function (d) {
        var s = document.createElement("div");
        s.className = "dn-slot" + (isHero ? " three" : isMedium ? " two" : "");
        s.dataset.id = d.id;
        s.dataset.done = "0";
        s.style.background = d.bg;
        if (isHero || isMedium) {
          s.innerHTML =
            '<div class="dn-stack">' + ghostHtml() + '</div>' +
            '<span class="dn-cnt">0/' + (isHero ? "3" : "2") + "</span>" +
            '<span class="dn-okbadge">✅</span><span class="dn-dname"></span>' +
            (isMedium ? '<span class="dn-legmark">' + anLegsIcon(d) + "</span>" : "");
        } else {
          s.innerHTML = '<div class="dn-part">' + dnSvgWrap(anBody(d)) + '</div><span class="dn-okbadge">✅</span><span class="dn-dname"></span>';
        }
        s.addEventListener("dragover", function (e) { if (finished) return; e.preventDefault(); s.classList.add("over"); });
        s.addEventListener("dragleave", function () { s.classList.remove("over"); });
        s.addEventListener("drop", function (e) {
          e.preventDefault();
          s.classList.remove("over");
          tryMatch(e.dataTransfer.getData("text"), e.dataTransfer.getData("part") || "head", s);
          clearPicked();
        });
        s.addEventListener("click", function () {
          if (finished) return;
          if ((isHero || isMedium) ? s.dataset.done === "1" : s.classList.contains("assembled")) {
            openZoom(d);
            return;
          }
          if (!selected) {
            setMsg("اختر جزءاً أولاً 🙂");
            return;
          }
          tryMatch(selected.id, selected.part, s);
          clearPicked();
        });
        boardEl.appendChild(s);
      });

      var pool = [];
      if (isHero) {
        ANIMALS.forEach(function (d) { ["tail", "torso", "head"].forEach(function (part) { pool.push({ d: d, part: part }); }); });
      } else if (isMedium) {
        ANIMALS.forEach(function (d) { pool.push({ d: d, part: "body" }); pool.push({ d: d, part: "head" }); });
      } else {
        ANIMALS.forEach(function (d) { pool.push({ d: d, part: "head" }); });
      }
      shuffle(pool).forEach(function (item) {
        var d = item.d, part = item.part;
        var h = document.createElement("div");
        h.className = "dn-head";
        h.draggable = true;
        h.dataset.id = d.id;
        h.dataset.part = part;
        h.style.background = d.bg;
        h.style.border = "3px solid " + d.color;
        h.style.setProperty("--rot", rnd().toFixed(1) + "deg");
        if (isHero) {
          var frag = part === "tail" ? (d.tail || "") : part === "torso" ? anTorso(d) : anHeadFrag(d);
          var pvb = part === "tail" ? "62 8 46 58" : part === "torso" ? "6 16 86 66" : "-18 -14 80 86";
          h.innerHTML = dnSvgWrap(frag, pvb);
        } else if (isMedium) {
          h.innerHTML = part === "body" ? dnSvgWrap(anBody(d)) : dnSvgWrap(anHead(d), "14 -14 82 78");
        } else {
          h.innerHTML = dnSvgWrap(anHead(d), "14 -14 82 78");
        }
        h.title = DN_PART_LABELS[part] + " — " + d.name;
        if (isMedium) {
          var tg = document.createElement("span");
          tg.className = "dn-tag";
          tg.textContent = DN_PART_LABELS[part];
          h.appendChild(tg);
        }
        h.addEventListener("dragstart", function (e) {
          e.dataTransfer.setData("text", d.id);
          e.dataTransfer.setData("part", part);
        });
        h.addEventListener("click", function () {
          if (finished) return;
          var same = selected && selected.id === d.id && selected.part === part;
          Array.prototype.forEach.call(trayEl.querySelectorAll(".dn-head"), function (x) { x.classList.remove("picked"); });
          selected = same ? null : { id: d.id, part: part };
          if (selected) h.classList.add("picked");
          setMsg(selected ? "الآن اضغط على بطاقته 👆" : "اختر جزءاً أولاً 🙂");
          soundClick();
        });
        trayEl.appendChild(h);
      });

      function tick() {
        if (finished) return;
        time--;
        timeEl.textContent = time;
        if (time <= 0) {
          finished = true;
          setMsg("⏰ انتهى الوقت! حاول من جديد 💪");
          soundBad();
          showLose();
          return;
        }
        later(tick, 1000);
      }
      later(tick, 1000);
    }

    hintBtn.addEventListener("click", function () {
      if (finished || !hintsLeft) {
        setMsg("لا تلميحات في هذا المستوى 🏆");
        return;
      }
      var h = trayEl.querySelector(".dn-head");
      if (!h) return;
      var s = boardEl.querySelector('.dn-slot[data-id="' + h.dataset.id + '"]');
      if (s && !s.classList.contains("assembled")) {
        s.classList.remove("dn-pulse"); void s.offsetWidth; s.classList.add("dn-pulse");
        hintsLeft--;
        document.getElementById("dnHints").textContent = hintsLeft;
        hintBtn.style.opacity = hintsLeft ? 1 : 0.45;
        tone(880, 0.12);
        setMsg("تلميح 💡");
      }
    });
    Array.prototype.forEach.call(document.querySelectorAll("#dnLevels button"), function (b) {
      b.addEventListener("click", function () {
        level = b.dataset.lv;
        Array.prototype.forEach.call(document.querySelectorAll("#dnLevels button"), function (x) { x.classList.remove("on"); });
        b.classList.add("on");
        soundClick();
        startRound();
      });
    });
    document.getElementById("dnAgain").addEventListener("click", function () {
      soundClick();
      startRound();
    });
    document.getElementById("dnVerifyBtn").addEventListener("click", showVerify);

    startRound();
  }

  /* ---------- Color by number game (لوّن بالأرقام) ---------- */
  var CBN_COLORS = {
    1: { name: "أخضر", hex: "#3db552", ink: "#0d3b16" },
    2: { name: "أصفر", hex: "#ffd21f", ink: "#4a3600" },
    3: { name: "برتقالي", hex: "#ff8a1e", ink: "#3a1c00" },
    4: { name: "أزرق", hex: "#3aa0e3", ink: "#ffffff" },
    5: { name: "أحمر", hex: "#e94b43", ink: "#ffffff" },
    6: { name: "بني", hex: "#a86b3c", ink: "#ffffff" },
    7: { name: "بنفسجي", hex: "#9b5de5", ink: "#ffffff" },
    8: { name: "وردي", hex: "#ff7eb6", ink: "#4a0f2a" },
  };
  var CBN_PICTURES = [
    {
      id: "house", name: "البيت", icon: "🏠",
      regions: [
        { n: 4, d: "M0 0H400V300H0Z", x: 30, y: 28 },
        { n: 2, cx: 150, cy: 44, r: 24, x: 150, y: 44 },
        { n: 1, d: "M0 252H400V300H0Z", x: 44, y: 276 },
        { n: 6, d: "M42 252L50 148H74L82 252Z", x: 62, y: 204 },
        { n: 1, d: "M62 62C32 62 18 90 34 106C18 128 34 156 62 152C90 156 106 128 90 106C106 90 92 62 62 62Z", x: 62, y: 108 },
        { n: 6, d: "M312 58H344V112H312Z", x: 328, y: 80 },
        { n: 2, d: "M168 132H348V252H168Z", x: 196, y: 232 },
        { n: 5, d: "M150 136L258 52L366 136Z", x: 258, y: 110 },
        { n: 3, d: "M236 252V198Q236 174 258 174Q280 174 280 198V252Z", x: 258, y: 210 },
        { n: 4, d: "M184 158H224V196H184Z", x: 204, y: 177 },
        { n: 4, d: "M292 158H332V196H292Z", x: 312, y: 177 },
      ],
      deco:
        '<path d="M181 44H193M172 66L180 74M150 75V87M128 66L120 74M119 44H107M128 22L120 14M150 13V2M172 22L180 14"/>' +
        '<path d="M204 158V196M184 177H224M312 158V196M292 177H332"/>' +
        '<circle cx="272" cy="222" r="4.5" fill="#222222" stroke="none"/>',
    },
    {
      id: "butterfly", name: "الفراشة", icon: "🦋",
      regions: [
        { n: 4, d: "M0 0H400V300H0Z", x: 30, y: 28 },
        { n: 7, d: "M190 126C160 72 92 46 58 70C28 92 42 140 92 158C128 170 170 160 190 150Z", x: 94, y: 142 },
        { n: 7, d: "M210 126C240 72 308 46 342 70C372 92 358 140 308 158C272 170 230 160 210 150Z", x: 306, y: 142 },
        { n: 2, d: "M186 164C150 168 102 176 84 208C68 238 96 266 130 250C158 236 178 204 186 180Z", x: 136, y: 214 },
        { n: 2, d: "M214 164C250 168 298 176 316 208C332 238 304 266 270 250C242 236 222 204 214 180Z", x: 264, y: 214 },
        { n: 8, cx: 96, cy: 102, r: 21, x: 96, y: 102 },
        { n: 8, cx: 304, cy: 102, r: 21, x: 304, y: 102 },
        { n: 1, d: "M0 268H400V300H0Z", x: 200, y: 284 },
        { n: 8, cx: 50, cy: 250, r: 18, x: 50, y: 250 },
        { n: 8, cx: 350, cy: 250, r: 18, x: 350, y: 250 },
        { n: 6, cx: 200, cy: 164, rx: 13, ry: 58, x: 200, y: 164 },
        { n: 6, cx: 200, cy: 96, r: 18, x: 200, y: 96 },
      ],
      deco:
        '<path d="M193 80C188 60 172 50 160 48M207 80C212 60 228 50 240 48"/>' +
        '<circle cx="160" cy="48" r="6" fill="#222222" stroke="none"/><circle cx="240" cy="48" r="6" fill="#222222" stroke="none"/>',
    },
    {
      id: "fish", name: "السمكة", icon: "🐟",
      regions: [
        { n: 4, d: "M0 0H400V300H0Z", x: 30, y: 28 },
        { n: 2, d: "M0 262C60 248 120 266 200 260C280 254 330 264 400 256V300H0Z", x: 310, y: 282 },
        { n: 1, d: "M24 266C12 218 42 192 54 164C66 196 72 232 62 266Z", x: 47, y: 224 },
        { n: 1, d: "M376 266C388 222 358 196 346 168C334 200 328 234 338 266Z", x: 353, y: 224 },
        { n: 5, d: "M96 140L36 92Q58 140 36 188Z", x: 68, y: 140 },
        { n: 2, d: "M142 88Q184 20 228 86Z", x: 184, y: 68 },
        { n: 2, d: "M150 198Q182 256 220 198Z", x: 183, y: 212 },
        { n: 3, cx: 182, cy: 140, rx: 94, ry: 60, x: 206, y: 164 },
        { n: 8, cx: 140, cy: 112, r: 17, x: 140, y: 112 },
        { n: 8, cx: 140, cy: 170, r: 17, x: 140, y: 170 },
      ],
      deco:
        '<circle cx="300" cy="70" r="13" fill="#ffffff"/><circle cx="328" cy="104" r="9" fill="#ffffff"/><circle cx="304" cy="126" r="7" fill="#ffffff"/>' +
        '<circle cx="234" cy="118" r="14" fill="#ffffff"/><circle cx="238" cy="118" r="6.5" fill="#222222" stroke="none"/>' +
        '<path d="M252 158q9 6 0 12"/>',
    },
    {
      id: "sun", name: "الشمس", icon: "🌞",
      regions: [
        { n: 4, d: "M0 0H400V300H0Z", x: 30, y: 28 },
        { n: 1, d: "M0 258H400V300H0Z", x: 40, y: 282 },
        { n: 2, cx: 200, cy: 150, r: 78, x: 200, y: 150 },
        { n: 7, d: "M40 62C40 44 62 38 72 50C80 34 108 36 112 54C130 54 132 74 116 78H56C46 78 40 70 40 62Z", x: 76, y: 58 },
        { n: 8, d: "M288 58C288 40 310 34 320 46C328 30 356 32 360 50C378 50 380 70 364 74H304C294 74 288 66 288 58Z", x: 324, y: 54 },
      ],
      deco:
        '<path d="M282 150H304M274 224L258 208M200 232V254M126 224L142 208M118 150H96M126 76L142 92M200 68V46M274 76L258 92"/>' +
        '<circle cx="174" cy="132" r="12" fill="#ffffff"/><circle cx="174" cy="132" r="6" fill="#222222" stroke="none"/>' +
        '<circle cx="226" cy="132" r="12" fill="#ffffff"/><circle cx="226" cy="132" r="6" fill="#222222" stroke="none"/>' +
        '<path d="M170 172Q200 202 230 172"/>',
    },
    {
      id: "cat", name: "القطة", icon: "🐱",
      regions: [
        { n: 4, d: "M0 0H400V300H0Z", x: 30, y: 28 },
        { n: 1, cx: 200, cy: 278, rx: 150, ry: 20, x: 90, y: 278 },
        { n: 5, d: "M292 250C336 244 340 200 316 180C308 174 298 180 304 190C318 206 316 228 288 230Z", x: 316, y: 208 },
        { n: 3, d: "M140 262C132 218 152 174 200 168C248 174 268 218 260 262Z", x: 160, y: 232 },
        { n: 8, cx: 204, cy: 232, rx: 28, ry: 24, x: 204, y: 232 },
        { n: 2, cx: 164, cy: 258, rx: 28, ry: 18, x: 164, y: 258 },
        { n: 2, cx: 236, cy: 258, rx: 28, ry: 18, x: 236, y: 258 },
        { n: 3, cx: 200, cy: 118, r: 64, x: 200, y: 158 },
        { n: 3, d: "M132 88L124 26L184 60Z", x: 148, y: 58 },
        { n: 3, d: "M268 88L276 26L216 60Z", x: 252, y: 58 },
        { n: 5, cx: 330, cy: 252, r: 30, x: 330, y: 252 },
      ],
      deco:
        '<ellipse cx="200" cy="278" rx="110" ry="10" fill="rgba(0,0,0,0.12)" stroke="none"/>' +
        '<path d="M148 84L142 44L174 64Z" fill="#ff7eb6" stroke="none"/><path d="M252 84L258 44L226 64Z" fill="#ff7eb6" stroke="none"/>' +
        '<circle cx="176" cy="110" r="10" fill="#ffffff"/><circle cx="176" cy="110" r="5" fill="#222222" stroke="none"/>' +
        '<circle cx="224" cy="110" r="10" fill="#ffffff"/><circle cx="224" cy="110" r="5" fill="#222222" stroke="none"/>' +
        '<path d="M200 128L194 140L206 140Z" fill="#ff7eb6" stroke="none"/>' +
        '<path d="M200 140Q192 150 188 144M200 140Q208 150 212 144"/>' +
        '<path d="M312 236Q330 252 312 268M316 238Q332 252 316 266"/>',
    },
    {
      id: "tree", name: "الشجرة", icon: "🌳",
      regions: [
        { n: 4, d: "M0 0H400V300H0Z", x: 30, y: 28 },
        { n: 1, d: "M0 258H400V300H0Z", x: 40, y: 282 },
        { n: 6, d: "M182 150H218V278H182Z", x: 200, y: 214 },
        { n: 1, cx: 200, cy: 118, r: 62, x: 200, y: 118 },
        { n: 5, cx: 172, cy: 104, r: 12, x: 172, y: 104 },
        { n: 5, cx: 228, cy: 126, r: 12, x: 228, y: 126 },
        { n: 2, cx: 340, cy: 46, r: 24, x: 340, y: 46 },
      ],
      deco:
        '<path d="M190 150V118M210 150V118M200 118V60"/>' +
        '<path d="M282 150H304M274 224L258 208M200 232V254M126 224L142 208M118 150H96M126 76L142 92M274 76L258 92"/>' +
        '<circle cx="172" cy="104" r="4" fill="#ffffff" stroke="none"/><circle cx="228" cy="126" r="4" fill="#ffffff" stroke="none"/>',
    },
    {
      id: "apple", name: "التفاحة", icon: "🍎",
      regions: [
        { n: 4, d: "M0 0H400V300H0Z", x: 30, y: 28 },
        { n: 2, d: "M0 258H400V300H0Z", x: 200, y: 279 },
        { n: 5, cx: 200, cy: 148, r: 82, x: 200, y: 148 },
        { n: 6, d: "M186 54H214V86H186Z", x: 200, y: 70 },
        { n: 1, cx: 232, cy: 72, rx: 30, ry: 18, x: 232, y: 72 },
      ],
      deco:
        '<path d="M200 86V54"/>' +
        '<path d="M150 120Q200 90 250 120" />',
    },
  ];

  function startColorByNumber() {
    clearTimers();
    stopSpeech();
    titleEl.textContent = "🖍️ لوّن بالأرقام";
    backBtn.hidden = false;

    var picIdx = 0;
    var selected = null;
    var donePics = {};
    var states = {};
    CBN_PICTURES.forEach(function (p) {
      states[p.id] = { colored: {} };
    });

    screenEl.innerHTML =
      '<p class="hint">اختر اللون، ثم اضغط على الأجزاء التي تحمل الرقم نفسه</p>' +
      '<div class="cbn-tabs" id="cbnTabs"></div>' +
      '<div class="cbn-stage">' +
      '<div class="cbn-paper" id="cbnPaper"></div>' +
      '<div class="cbn-done" id="cbnDone"></div>' +
      "</div>" +
      '<div class="cbn-bar">' +
      '<span class="cbn-msg" id="cbnMsg">اختر لوناً من الأسفل 👇</span>' +
      '<span class="cbn-prog" id="cbnProg"></span>' +
      "</div>" +
      '<div class="cbn-palette" id="cbnPalette"></div>' +
      '<div class="cbn-controls">' +
      '<button class="btn" id="cbnClear">🔄 امسح التلوين</button>' +
      "</div>";

    var tabsEl = document.getElementById("cbnTabs");
    var paperEl = document.getElementById("cbnPaper");
    var doneEl = document.getElementById("cbnDone");
    var msgEl = document.getElementById("cbnMsg");
    var progEl = document.getElementById("cbnProg");
    var paletteEl = document.getElementById("cbnPalette");

    function pic() {
      return CBN_PICTURES[picIdx];
    }
    function countColored(st) {
      return Object.keys(st.colored).length;
    }
    function usedNums(p) {
      var set = {};
      p.regions.forEach(function (r) { set[r.n] = true; });
      return Object.keys(set).map(Number).sort(function (a, b) { return a - b; });
    }
    function colorLeft(p, st, n) {
      return p.regions.filter(function (r, i) {
        return r.n === n && !st.colored[i];
      }).length;
    }
    function nextUndone() {
      for (var i = 0; i < CBN_PICTURES.length; i++) {
        if (!donePics[CBN_PICTURES[i].id]) return i;
      }
      return -1;
    }

    function renderTabs() {
      tabsEl.innerHTML = CBN_PICTURES.map(function (p, i) {
        return (
          '<button class="cbn-tab' + (i === picIdx ? " on" : "") + (donePics[p.id] ? " done" : "") + '" data-i="' + i + '">' +
          p.icon + " " + p.name + (donePics[p.id] ? " ✓" : "") +
          "</button>"
        );
      }).join("");
      Array.prototype.forEach.call(tabsEl.querySelectorAll(".cbn-tab"), function (b) {
        b.addEventListener("click", function () {
          if (Number(b.dataset.i) === picIdx) return;
          soundClick();
          picIdx = Number(b.dataset.i);
          selected = null;
          msgEl.textContent = "اختر لوناً من الأسفل 👇";
          doneEl.classList.remove("show");
          loadPicture();
        });
      });
    }

    function paperHtml(p, st) {
      var regions = p.regions.map(function (r, i) {
        var done = !!st.colored[i];
        var common = ' class="cbn-region' + (done ? " done" : "") + '" data-i="' + i + '" data-n="' + r.n +
          '" fill="' + (done ? CBN_COLORS[r.n].hex : "#ffffff") +
          '" stroke="#222222" stroke-width="4.5" stroke-linejoin="round"';
        if (r.r) return "<circle" + common + ' cx="' + r.cx + '" cy="' + r.cy + '" r="' + r.r + '"/>';
        if (r.rx) return "<ellipse" + common + ' cx="' + r.cx + '" cy="' + r.cy + '" rx="' + r.rx + '" ry="' + r.ry + '"/>';
        return "<path" + common + ' d="' + r.d + '"/>';
      }).join("");
      var deco = '<g class="cbn-deco" fill="none" stroke="#222222" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round">' + (p.deco || "") + "</g>";
      var badges = p.regions.map(function (r) {
        return (
          '<g class="cbn-badge"><circle cx="' + r.x + '" cy="' + r.y + '" r="11.5" fill="#ffffff" stroke="#222222" stroke-width="2.4"/>' +
          '<text x="' + r.x + '" y="' + r.y + '" text-anchor="middle" dy="0.36em">' + r.n + "</text></g>"
        );
      }).join("");
      return (
        '<svg viewBox="0 0 400 300" role="img" aria-label="' + p.name + '">' +
        '<rect x="0" y="0" width="400" height="300" fill="#ffffff"/>' +
        regions + deco + badges +
        "</svg>"
      );
    }

    function renderPalette() {
      var p = pic(), st = states[p.id];
      paletteEl.innerHTML = usedNums(p).map(function (n) {
        var c = CBN_COLORS[n];
        var left = colorLeft(p, st, n);
        return (
          '<button class="cbn-swatch' + (selected === n ? " on" : "") + (left ? "" : " done") + '" data-n="' + n +
          '" style="--c:' + c.hex + ';--ink:' + c.ink + '" aria-label="' + c.name + '">' +
          '<span class="cbn-check">✓</span>' +
          '<span class="cbn-dot">' + n + "</span>" +
          '<span class="cbn-cname">' + c.name + "</span>" +
          "</button>"
        );
      }).join("");
    }

    function renderProg() {
      var p = pic(), st = states[p.id];
      progEl.textContent = "🎨 " + countColored(st) + " من " + p.regions.length + " جزء";
    }

    function loadPicture() {
      var p = pic(), st = states[p.id];
      renderTabs();
      paperEl.innerHTML = paperHtml(p, st);
      renderPalette();
      renderProg();
      doneEl.classList.remove("show");
      paperEl.classList.remove("pop");
      void paperEl.offsetWidth;
      paperEl.classList.add("pop");
    }

    function clearPicture() {
      var p = pic();
      states[p.id] = { colored: {} };
      selected = null;
      msgEl.textContent = "اختر لوناً من الأسفل 👇";
      loadPicture();
    }

    function finishPicture(p) {
      var already = !!donePics[p.id];
      donePics[p.id] = true;
      if (!already) {
        for (var k = 0; k < 5; k++) addStar();
      }
      soundGood();
      dnConfetti();
      renderTabs();
      if (nextUndone() === -1) {
        msgEl.textContent = "أكملت كل الصور! 🏆";
        later(function () {
          winScreen("🖍️ لوّن بالأرقام", "لوّنت جميع الصور! أنت فنان صغير.", Object.keys(donePics).length * 5, startColorByNumber, "العب مرة أخرى");
        }, 1100);
        return;
      }
      msgEl.textContent = "أحسنت! لوّنت " + p.name + " كله ⭐";
      var nextIdx = nextUndone();
      doneEl.innerHTML =
        '<div class="cbn-donecard">' +
        '<div class="cbn-doneemoji">🎉</div>' +
        "<h3>أحسنت! لوّنت " + p.name + " كله</h3>" +
        '<p class="cbn-donestars">⭐⭐⭐⭐⭐</p>' +
        '<div class="cbn-donebtns">' +
        '<button class="btn primary" id="cbnNext">' + CBN_PICTURES[nextIdx].icon + " " + CBN_PICTURES[nextIdx].name + " ▶</button>" +
        '<button class="btn" id="cbnReplay">🔄 أعد تلوينها</button>' +
        "</div></div>";
      doneEl.classList.add("show");
      document.getElementById("cbnNext").addEventListener("click", function () {
        soundClick();
        doneEl.classList.remove("show");
        picIdx = nextIdx;
        selected = null;
        msgEl.textContent = "اختر لوناً من الأسفل 👇";
        loadPicture();
      });
      document.getElementById("cbnReplay").addEventListener("click", function () {
        soundClick();
        doneEl.classList.remove("show");
        clearPicture();
      });
    }

    function onRegion(i, el) {
      var p = pic(), st = states[p.id], r = p.regions[i];
      if (st.colored[i]) return;
      if (selected === null) {
        soundClick();
        msgEl.textContent = "اختر لوناً أولاً من الأسفل 👇";
        paletteEl.classList.remove("cbn-need");
        void paletteEl.offsetWidth;
        paletteEl.classList.add("cbn-need");
        return;
      }
      var c = CBN_COLORS[r.n];
      if (selected === r.n) {
        st.colored[i] = true;
        el.setAttribute("fill", c.hex);
        el.classList.add("done", "pop");
        el.classList.remove("hint");
        soundGood();
        var left = colorLeft(p, st, r.n);
        if (left === 0 && selected === r.n) {
          selected = null;
          msgEl.textContent = "أحسنت! انتهى اللون " + c.name + ". اختر لوناً آخر.";
        } else {
          msgEl.textContent = "أحسنت! الجزء رقم " + r.n + " أصبح " + c.name;
        }
        renderPalette();
        renderProg();
        if (countColored(st) === p.regions.length) finishPicture(p);
      } else {
        soundBad();
        el.classList.remove("bad");
        void el.getBoundingClientRect();
        el.classList.add("bad");
        msgEl.textContent = "هذا الجزء رقم " + r.n + ". اختر اللون " + c.name + ".";
        Array.prototype.forEach.call(paletteEl.querySelectorAll(".cbn-swatch"), function (b) {
          b.classList.remove("hint");
          if (Number(b.dataset.n) === r.n) b.classList.add("hint");
        });
        later(function () {
          Array.prototype.forEach.call(paletteEl.querySelectorAll(".cbn-swatch.hint"), function (b) {
            b.classList.remove("hint");
          });
        }, 1200);
      }
    }

    paletteEl.addEventListener("click", function (e) {
      var b = e.target;
      while (b && b !== paletteEl && !(b.classList && b.classList.contains("cbn-swatch"))) b = b.parentNode;
      if (!b || b === paletteEl) return;
      if (b.classList.contains("done")) {
        soundClick();
        msgEl.textContent = "انتهت كل أجزاء اللون " + CBN_COLORS[Number(b.dataset.n)].name + ". اختر لوناً آخر.";
        return;
      }
      var n = Number(b.dataset.n);
      var c = CBN_COLORS[n];
      var p = pic(), st = states[p.id];
      soundClick();
      selected = n;
      speakArabic(c.name);
      msgEl.textContent = "اللون " + c.name + " — اضغط على أجزاء الرقم " + n;
      renderPalette();
      Array.prototype.forEach.call(paperEl.querySelectorAll(".cbn-region"), function (el) {
        el.classList.remove("hint");
        if (!el.classList.contains("done") && Number(el.dataset.n) === n) el.classList.add("hint");
      });
      later(function () {
        Array.prototype.forEach.call(paperEl.querySelectorAll(".cbn-region.hint"), function (el) {
          el.classList.remove("hint");
        });
      }, 1200);
    });

    paperEl.addEventListener("click", function (e) {
      var t = e.target;
      while (t && t !== paperEl && !(t.classList && t.classList.contains("cbn-region"))) t = t.parentNode;
      if (!t || t === paperEl) return;
      onRegion(Number(t.dataset.i), t);
    });

    document.getElementById("cbnClear").addEventListener("click", function () {
      soundClick();
      clearPicture();
    });

    loadPicture();
  }

  /* ---------- Win screen ---------- */
  function winScreen(gameTitle, message, earned, replayFn, replayLabel) {
    clearTimers();
    stopSpeech();
    titleEl.textContent = gameTitle;
    backBtn.hidden = false;
    recordBest(activeGame, earned);
    var shownStars = Math.min(earned, 5);
    notifyWebhook("game.completed", {
      game: gameTitle,
      message: message,
      starsEarned: earned,
      totalStars: state.stars,
    });

    screenEl.innerHTML =
      '<section class="win">' +
      '<div class="win-emoji">🎉</div>' +
      "<h2>أحسنت!</h2>" +
      "<p>" + message + "</p>" +
      '<p class="win-stars">' + "⭐".repeat(shownStars) + "</p>" +
      '<div class="win-buttons">' +
      '<button class="btn primary" id="again">' + (replayLabel || "العب مرة أخرى") + "</button>" +
      '<button class="btn" id="toHome">كل الألعاب</button>' +
      "</div></section>";

    document.getElementById("again").addEventListener("click", replayFn);
    document.getElementById("toHome").addEventListener("click", renderHome);
  }

  /* ---------- Home screen ---------- */
  var GAMES = [
    {
      id: "jobs",
      name: "رحيق المهن",
      desc: "تعرّف على المهنة وركّب أدواتها",
      icon: "🧑‍🏫",
      accent: "#ff9f1c",
      start: startProfessions,
    },
    {
      id: "dino",
      name: "ركّب الديناصورات",
      desc: "ركّب الجسم الصحيح لكل ديناصور",
      icon: "🦕",
      accent: "#2d6a4f",
      start: startDino,
    },
    {
      id: "animals",
      name: "ركّب الحيوانات",
      desc: "ركّب الجسم الصحيح لكل حيوان",
      icon: "🐾",
      accent: "#f77f00",
      start: startAnimals,
    },
    {
      id: "memory",
      name: "لعبة الذاكرة",
      desc: "اعثر على البطاقات المتشابهة",
      icon: "🃏",
      accent: "#ffb703",
      start: startMemory,
    },
    {
      id: "count",
      name: "لعبة العدّ",
      desc: "عدّ العناصر واختر الرقم الصحيح",
      icon: "🔢",
      accent: "#4cc9f0",
      start: startCount,
    },
    {
      id: "letters",
      name: "لعبة الحروف",
      desc: "بأي حرف تبدأ الكلمة؟",
      icon: "🔤",
      accent: "#f72585",
      start: startLetters,
    },
    {
      id: "shapes",
      name: "لعبة الأشكال",
      desc: "اختر اسم الشكل الصحيح",
      icon: "🔷",
      accent: "#80b918",
      start: startShapes,
    },
    {
      id: "colors",
      name: "لعبة الألوان",
      desc: "اختر اسم اللون الصحيح",
      icon: "🎨",
      accent: "#e63946",
      start: startColors,
    },
    {
      id: "colorbynum",
      name: "لوّن بالأرقام",
      desc: "اختر اللون ولوّن كل جزء برقمه",
      icon: "🖍️",
      accent: "#7b2cbf",
      start: startColorByNumber,
    },
    {
      id: "patterns",
      name: "لعبة الأنماط",
      desc: "ما الشكل التالي في النمط؟",
      icon: "🔁",
      accent: "#9b5de5",
      start: startPatterns,
    },
    {
      id: "focus",
      name: "لعبة التركيز",
      desc: "أكمل النمط بالشكل واللون الصحيحين",
      icon: "🚂",
      accent: "#e50914",
      start: startFocus,
    },
    {
      id: "bigsmall",
      name: "أكبر وأصغر",
      desc: "اختر العنصر الأكبر أو الأصغر",
      icon: "🐘",
      accent: "#f4a261",
      start: startBigSmall,
    },
    {
      id: "opposites",
      name: "لعبة الأضداد",
      desc: "اختر عكس الكلمة",
      icon: "↔️",
      accent: "#00a8e8",
      start: startOpposites,
    },
    {
      id: "addition",
      name: "لعبة الجمع",
      desc: "اجمع المجموعتين واختر الناتج",
      icon: "➕",
      accent: "#2a9d8f",
      start: startAddition,
    },
    {
      id: "shadow",
      name: "لعبة الظل",
      desc: "اعرف الصورة من ظلها",
      icon: "👤",
      accent: "#6c757d",
      start: startShadow,
    },
    {
      id: "puzzle",
      name: "الصور المقطّعة",
      desc: "بدّل القطع حتى تكتمل الصورة",
      icon: "🧩",
      accent: "#ff70a6",
      start: startPuzzle,
    },
    {
      id: "differences",
      name: "لعبة الفروق",
      desc: "اعثر على الاختلاف بين اللوحتين",
      icon: "🔍",
      accent: "#f77f00",
      start: startDifferences,
    },
    {
      id: "order",
      name: "الترتيب الصحيح",
      desc: "رتّب خطوات العمل بالترتيب",
      icon: "🧼",
      accent: "#3a86ff",
      start: startOrder,
    },
    {
      id: "sounds",
      name: "لعبة الأصوات",
      desc: "استمع وكرّر الأصوات بالترتيب",
      icon: "👂",
      accent: "#8e44ad",
      start: startSounds,
    },
  ];

  function renderHome() {
    clearTimers();
    stopSpeech();
    if (dnActiveZoomClose) dnActiveZoomClose();
    titleEl.textContent = HOME_TITLE;
    backBtn.hidden = true;

    var doneJobs = countDoneProfessions();
    function cardHtml(g) {
      var desc = g.desc;
      if (g.id === "jobs" && doneJobs > 0) {
        desc = "أكملت " + doneJobs + " من " + PROFESSIONS.length + " مهنة";
      }
      var best = Number(progress.best[g.id] || 0);
      var bestHtml = best > 0
        ? '<span class="best">أفضل نتيجة: ' + "⭐".repeat(Math.min(5, best)) + "</span>"
        : "";
      return (
        '<button class="game-card" data-id="' + g.id + '" style="--accent:' + g.accent + '">' +
        '<span class="icon">' + g.icon + "</span>" +
        '<span class="name">' + g.name + "</span>" +
        '<span class="desc">' + desc + "</span>" +
        bestHtml +
        "</button>"
      );
    }
    var familyIds = ["jobs", "dino", "animals", "colorbynum"];
    var animalIds = ["dino", "animals"];
    var colorIds = ["colorbynum"];
    var otherGames = GAMES.filter(function (g) { return familyIds.indexOf(g.id) === -1; });
    var familyGames = GAMES.filter(function (g) { return g.id === "jobs"; });
    var animalGames = GAMES.filter(function (g) { return animalIds.indexOf(g.id) !== -1; });
    var colorGames = GAMES.filter(function (g) { return colorIds.indexOf(g.id) !== -1; });

    var html = '<p class="welcome">اختر لعبة وابدأ اللعب!</p>';
    html += '<div class="games-grid">' + otherGames.map(cardHtml).join("") + "</div>";
    html +=
      '<section class="family-section">' +
      '<h2 class="section-title">ألعاب رحيق والعائلة</h2>' +
      '<div class="games-grid family-grid">' + familyGames.map(cardHtml).join("") + "</div>" +
      '<h3 class="sub-title">رحيق الحيوانات</h3>' +
      '<div class="games-grid family-grid">' + animalGames.map(cardHtml).join("") + "</div>" +
      '<h3 class="sub-title colors-title">رحيق الألوان</h3>' +
      '<div class="games-grid family-grid">' + colorGames.map(cardHtml).join("") + "</div>" +
      "</section>";
    html +=
      '<div class="home-tools">' +
      '<button id="resetBtn" class="reset-btn">🔄 ابدأ من جديد</button>' +
      "</div>";
    screenEl.innerHTML = html;

    screenEl.querySelector("#resetBtn").addEventListener("click", function () {
      if (window.confirm("هل تريد حذف النجوم والتقدم المحفوظ والبدء من جديد؟")) {
        soundClick();
        resetAll();
        renderHome();
      }
    });

    Array.prototype.forEach.call(screenEl.querySelectorAll(".game-card"), function (card) {
      card.addEventListener("click", function () {
        var game = GAMES.filter(function (g) {
          return g.id === card.dataset.id;
        })[0];
        soundClick();
        if (game) {
          activeGame = game.id;
          game.start();
        }
      });
    });
  }

  backBtn.addEventListener("click", renderHome);

  paintStars();
  renderHome();
})();
