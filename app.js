// Логика теста «Моя норма»: экраны, проверки, результат.
// Тексты — в uz.js и ru.js, коэффициенты — в settings.js, формулы — в calc.js.

(function () {
  "use strict";

  var S = NORM_SETTINGS;
  var C = NormCalc;
  var TEXTS = { uz: TEXTS_UZ, ru: TEXTS_RU };
  var STORE_KEY = "norma_answers_v1";
  var tg = window.Telegram && window.Telegram.WebApp;
  var inTelegram = !!(tg && tg.platform && tg.platform !== "unknown");

  var BODY_TYPES = ["lean", "skinnyfat", "heavy", "athletic", "unknown"];
  var GOALS = ["massa", "ozish", "forma"];
  var TRAININGS = ["0", "1-2", "3-4", "5+"];
  var WORK = ["sitting", "standing", "physical"];
  var HEALTH = ["kidney", "diabetes", "pregnancy", "lactation", "none"];
  var FEMALE_ONLY = ["pregnancy", "lactation"];
  var FOOD = ["self", "plate", "menu"];

  // ---------- состояние ----------
  var state = {
    lang: pickLang(),
    screen: "step", // step | teen | result
    step: 1,
    a: loadAnswers(),
    health: [], // ответы о здоровье на телефоне не сохраняются, в бот уходят для расчёта
    errors: {},
    tried: false,
    result: null,
    copied: false,
  };

  function pickLang() {
    var q = new URLSearchParams(location.search).get("lang");
    if (q === "uz" || q === "ru") return q;
    try { var s = localStorage.getItem("norma_lang"); if (s === "uz" || s === "ru") return s; } catch (e) {}
    return "uz";
  }
  function loadAnswers() {
    var empty = { gender: "", age: "", height: "", weight: "", target: "", body: "", goal: "", trainings: "", work: "", food: "" };
    try {
      var saved = JSON.parse(localStorage.getItem(STORE_KEY) || "{}");
      Object.keys(empty).forEach(function (k) { if (typeof saved[k] === "string") empty[k] = saved[k]; });
    } catch (e) {}
    return empty;
  }
  function saveAnswers() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state.a)); } catch (e) {}
  }

  // ---------- помощники ----------
  function t(key, vars) {
    var s = TEXTS[state.lang][key];
    if (s === undefined) s = TEXTS.ru[key] || key;
    if (vars) Object.keys(vars).forEach(function (k) { s = s.split("{" + k + "}").join(vars[k]); });
    return s;
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function num(x) { return String(x).replace(".", ","); }
  function weekWord(n) {
    var m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return t("week_one");
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return t("week_few");
    return t("week_many");
  }
  function g() { return state.a.gender === "f" ? "f" : "m"; }

  // ---------- шаги: разметка ----------
  function header() {
    var bars = "";
    for (var i = 1; i <= 6; i++) bars += '<i class="' + (i <= state.step ? "on" : "") + '"></i>';
    return '<div class="topline"><div class="progress">' + bars + "</div>" + langSwitch() + "</div>" +
      '<span class="pill">' + esc(t("step", { n: state.step })) + "</span>";
  }
  function langSwitch() {
    return '<div class="lang">' +
      '<button data-lang="uz" class="' + (state.lang === "uz" ? "on" : "") + '">UZ</button>' +
      '<button data-lang="ru" class="' + (state.lang === "ru" ? "on" : "") + '">RU</button></div>';
  }
  function errLine(key) {
    var e = state.errors[key];
    return e ? '<div class="err">' + esc(t(e)) + "</div>" : "";
  }
  function input(name, labelKey, phKey, hintKey, mode) {
    return '<div class="field"><label class="label" for="f-' + name + '">' + esc(t(labelKey)) + "</label>" +
      (hintKey ? '<div class="hint">' + esc(t(hintKey)) + "</div>" : "") +
      '<input class="input' + (state.errors[name] ? " bad" : "") + '" id="f-' + name + '" data-field="' + name +
      '" inputmode="' + mode + '" autocomplete="off" placeholder="' + esc(t(phKey)) + '" value="' + esc(state.a[name]) + '">' +
      errLine(name) + "</div>";
  }
  function chip(group, value, label, extra) {
    var on = state.a[group] === value;
    return '<button class="chip ' + (on ? "on " : "") + (extra || "") + '" data-pick="' + group + '" data-value="' + value + '">' + esc(label) + "</button>";
  }
  function card(group, value, title, desc, opts) {
    opts = opts || {};
    var on = opts.multi ? state.health.indexOf(value) >= 0 : state.a[group] === value;
    return '<button class="card' + (on ? " on" : "") + '" data-' + (opts.multi ? "toggle" : "pick") + '="' + group + '" data-value="' + value + '">' +
      '<span class="' + (opts.multi ? "check" : "radio") + '"></span>' +
      '<span class="card-text"><span class="card-title">' + esc(title) + (opts.badge ? '<span class="badge">' + esc(opts.badge) + "</span>" : "") + "</span>" +
      (desc ? '<span class="card-desc">' + esc(desc) + "</span>" : "") + "</span>" +
      (opts.img ? '<img src="' + opts.img + '" alt="">' : "") + "</button>";
  }

  function step1() {
    return '<h1>' + esc(t("s1_title")) + '</h1><p class="sub">' + esc(t("s1_sub")) + "</p>" +
      '<div class="field"><span class="label">' + esc(t("gender_label")) + '</span><div class="grid2">' +
      chip("gender", "m", t("gender_m")) + chip("gender", "f", t("gender_f")) + "</div>" + errLine("gender") + "</div>" +
      input("age", "age_label", "age_ph", null, "numeric") +
      input("height", "height_label", "height_ph", "height_hint", "decimal") +
      input("weight", "weight_label", "weight_ph", null, "decimal") +
      input("target", "target_label", "target_ph", null, "decimal");
  }
  function step2() {
    var html = '<h1>' + esc(t("s2_title")) + '</h1><p class="sub">' + esc(t("s2_sub")) + "</p>";
    BODY_TYPES.forEach(function (b) {
      // картинки лежат рядом: male-lean.svg, female-heavy.svg, unknown.svg и т.д.
      var img = (b === "unknown" ? "unknown" : (g() === "f" ? "female-" : "male-") + b) + ".svg";
      html += card("body", b, t("body_" + g() + "_" + b), t("body_" + g() + "_" + b + "_desc"), { img: img });
    });
    return html + errLine("body");
  }
  function step3() {
    var rec = C.recommendedGoal(state.a.body);
    var html = '<h1>' + esc(t("s3_title")) + "</h1>";
    GOALS.forEach(function (goal) {
      html += card("goal", goal, t("goal_" + goal), t("goal_" + goal + "_desc"), { badge: goal === rec ? t("goal_recommended") : "" });
    });
    html += errLine("goal");
    if (state.errors.goalWeight) {
      html += '<div class="warn">' + esc(t("goal_weight_problem_" + state.a.goal)) +
        '<br><button data-go="1">' + esc(t("btn_fix_weight")) + "</button></div>";
    }
    return html;
  }
  function step4() {
    var html = '<h1>' + esc(t("s4_title")) + '</h1><div class="field"><span class="label">' + esc(t("trainings_label")) + '</span><div class="grid2">';
    TRAININGS.forEach(function (v) { html += chip("trainings", v, t("trainings_" + v)); });
    html += '</div><p class="note">*' + esc(t("trainings_note")) + '</p></div><hr class="sep">' +
      '<div class="field"><span class="label">' + esc(t("work_label")) + '</span><div class="grid2">';
    WORK.forEach(function (v) { html += chip("work", v, t("work_" + v), "wide"); });
    return html + "</div></div>" + errLine("load");
  }
  function step5() {
    var html = '<h1>' + esc(t("s5_title")) + '</h1><p class="sub">' + esc(t("s5_sub")) + "</p>";
    HEALTH.forEach(function (h) {
      if (FEMALE_ONLY.indexOf(h) >= 0 && g() !== "f") return;
      html += card("health", h, t("health_" + h), "", { multi: true });
    });
    return html + errLine("health");
  }
  function step6() {
    var html = '<h1>' + esc(t("s6_title")) + "</h1>";
    FOOD.forEach(function (f) { html += card("food", f, t("food_" + f), t("food_" + f + "_desc")); });
    return html + '<p class="note">*' + esc(t("food_note")) + "</p>" + errLine("food");
  }

  function stepScreen() {
    var body = [null, step1, step2, step3, step4, step5, step6][state.step]();
    return '<div class="content">' + header() + body + "</div>" +
      '<div class="bottom"><button class="btn-back' + (state.step === 1 ? " hidden" : "") + '" data-action="back" aria-label="' + esc(t("btn_back")) + '">←</button>' +
      '<button class="btn-main" data-action="next">' + esc(t(state.step === 6 ? "btn_result" : "btn_next")) + "</button></div>";
  }

  function teenScreen() {
    return '<div class="content"><div class="topline"><div></div>' + langSwitch() + '</div><div class="center-screen">' +
      "<h1>" + esc(t("teen_title")) + '</h1><p class="sub">' + esc(t("teen_text")) + "</p></div></div>" +
      '<div class="bottom"><button class="btn-main" data-action="teen-ok">' + esc(t("teen_btn")) + "</button></div>";
  }

  var ICONS = {
    kcal: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2c1 3.5 5 6 5 11a5 5 0 0 1-10 0c0-2.5 1.2-4 2.5-5.5.3 1.8 1.2 2.8 2.3 3C11 8 11.2 5 12 2z"/></svg>',
    protein: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M15.5 3a5.5 5.5 0 0 1 3.9 9.4c-1.6 1.6-3.6 2-5.4 1.6l-3.2 3.2a2.2 2.2 0 1 1-2.9 2.9 2.2 2.2 0 1 1 1.9-3.6L13 13.3c-.5-1.8-.1-3.8 1.4-5.3A5.5 5.5 0 0 1 15.5 3z"/></svg>',
    carbs: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 21c-.6-3.5-.4-6.4.6-8.7C14 9 17 7.5 21 7.5c0 4-1.7 7-5 8.3-1.2.5-2.5.6-3.6.4l.1 4.8H12zM3 6c3.2 0 5.6 1.2 6.8 3.7.6 1.3.8 2.8.6 4.4-2.4.2-4.4-.3-5.8-1.6C3.4 11.3 3 9.2 3 6z"/></svg>',
    fat: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5S5 10 5 14.5a7 7 0 0 0 14 0C19 10 12 2.5 12 2.5zm-2.5 13a1 1 0 0 1 1 1 2 2 0 0 0 2 2 1 1 0 1 1 0 2 4 4 0 0 1-4-4 1 1 0 0 1 1-1z"/></svg>',
  };
  function tile(icon, label, value, sub) {
    return '<div class="tile"><div class="tile-icon">' + ICONS[icon] + '</div><div><div class="tile-label">' + esc(label) +
      '</div><div class="tile-value">' + esc(value) + "</div>" +
      (sub ? '<div class="tile-sub">' + esc(sub) + "</div>" : "") + "</div></div>";
  }

  function resultScreen() {
    var a = state.a, r = state.result;
    var pct = r.pct > 0 ? "+" + r.pct + "%" : r.pct < 0 ? "−" + Math.abs(r.pct) + "%" : "0%";
    var goalLine;
    if (r.kcalRule === "pregnancy") goalLine = t("how_goal_pregnancy", { kcal: r.kcal });
    else if (r.kcalRule === "lactation_plus") goalLine = t("how_goal_lactation_plus", { add: S.lactation_add_kcal, kcal: r.kcal });
    else if (r.mode === "deficit") goalLine = t("how_goal_bmi", { pct: pct, bmi: num(r.bmi), kcal: r.kcal });
    else goalLine = t("how_goal", { pct: pct, kcal: r.kcal });
    if (r.lactationFloor) goalLine += " " + t("how_floor_lactation", { min: S.lactation_min_kcal });
    else if (r.floored) goalLine += " " + t("how_floor_bmr");
    var proteinLine;
    if (r.proteinRule === "kidney") proteinLine = t("how_protein_kidney", { g: num(r.proteinPerKg), w: num(r.macroWeight), protein: r.protein });
    else if (r.proteinRule === "pregnancy") proteinLine = t("how_protein_pregnancy", { g: num(r.proteinPerKg), w: num(r.macroWeight), protein: r.protein });
    else if (r.proteinMin !== null) proteinLine = t("how_protein_range", { g: num(r.proteinPerKg), w: num(r.macroWeight), protein: r.protein, m: num(r.proteinMinPerKg), min: r.proteinMin });
    else proteinLine = t("how_protein", { g: num(r.proteinPerKg), w: num(r.macroWeight), protein: r.protein });
    var how = "<li>" + esc(t("how_bmr", { bmr: r.bmr })) + "</li>" +
      "<li>" + esc(t("how_maint", { coef: num(r.coef), maint: r.maint })) + "</li>" +
      "<li>" + esc(goalLine) + "</li>" +
      "<li>" + esc(proteinLine) + "</li>" +
      (r.lowCarb ? "<li>" + esc(t("how_fat_low", { g: num(r.fatPerKg), w: num(r.macroWeight), fat: r.fat })) + "</li>" : "");
    var notes = r.notes.map(function (n) { return '<div class="tip">' + esc(t(n.key, n.vars)) + "</div>"; }).join("");

    var term;
    if (r.weeks) {
      term = '<div class="term"><div class="term-label">' + esc(t("weeks_title")) + ':</div><div class="term-value">' +
        esc(t("weeks_value", { n: r.weeks, word: weekWord(r.weeks) })) + "</div>" +
        (r.weeks > 52 ? '<div class="term-extra">' + esc(t(a.goal === "massa" ? "weeks_long_plus" : "weeks_long_minus")) + "</div>" : "") + "</div>";
    } else if (r.kcalRule === "pregnancy" || r.kcalRule === "lactation_plus") {
      term = "";
    } else {
      term = '<div class="term"><div class="term-text">' + esc(t(r.mode === "recomp" ? "recomp_text" : "forma_text")) + "</div></div>";
    }
    var tipKey = "tip_" + a.body;
    var tip = TEXTS.ru[tipKey] ? '<div class="tip">' + esc(t(tipKey)) + "</div>" : "";
    if (r.noTrainingWarning) tip = '<div class="warn">' + esc(t("warn_no_training")) + "</div>" + tip;

    return '<div class="content"><div class="topline"><div></div>' + langSwitch() + "</div>" +
      "<h1>" + esc(t("res_title")) + '</h1><p class="sub">' + esc(t("res_goal", { goal: t("goal_" + a.goal) })) + "</p>" +
      tile("kcal", t("tile_kcal"), t("tile_kcal_value", { n: r.kcal })) +
      tile("protein", t("tile_protein"), t("tile_g_value", { n: C.proteinText(r) }), r.proteinMin !== null ? t("protein_range_hint") : "") +
      tile("carbs", t("tile_carbs"), t("tile_g_value", { n: r.carbs })) +
      tile("fat", t("tile_fat"), t("tile_g_value", { n: r.fat })) +
      notes + term + tip +
      '<details class="how"><summary>' + esc(t("how_title")) + "</summary><ol>" + how + "</ol></details>" +
      '<p class="small">' + esc(t("res_note")) + "</p>" +
      '<div class="actions"><button class="btn-main" data-action="copy">' + esc(t("btn_copy")) + "</button>" +
      '<div class="toast" id="toast">' + (state.copied ? esc(t("copied")) : "") + "</div>" +
      '<button class="btn-main btn-accent" data-action="save">' + esc(t("btn_save")) + "</button>" +
      '<button class="btn-light" data-action="restart">' + esc(t("btn_restart")) + "</button></div></div>";
  }

  // ---------- отрисовка ----------
  var app = document.getElementById("app");
  function render(scrollTop) {
    document.documentElement.lang = state.lang;
    app.innerHTML = state.screen === "teen" ? teenScreen() : state.screen === "result" ? resultScreen() : stepScreen();
    if (scrollTop) window.scrollTo(0, 0);
  }

  // ---------- проверки шагов ----------
  function validate() {
    var a = state.a, e = {};
    if (state.step === 1) {
      var v = C.validateParams(a, S);
      Object.keys(v.errors).forEach(function (k) { if (v.errors[k]) e[k] = v.errors[k]; });
    }
    if (state.step === 2 && !a.body) e.body = "err_choose";
    if (state.step === 3) {
      if (!a.goal) e.goal = "err_choose";
      else {
        var p = C.validateParams(a, S).values;
        if (p && C.goalWeightProblem(a.goal, p.weight, p.target)) e.goalWeight = true;
      }
    }
    if (state.step === 4 && (!a.trainings || !a.work)) e.load = "err_choose_both";
    if (state.step === 5 && !state.health.length) e.health = "err_choose_any";
    if (state.step === 6 && !a.food) e.food = "err_choose";
    state.errors = e;
    return Object.keys(e).length === 0;
  }

  function next() {
    state.tried = true;
    if (!validate()) { render(false); scrollToError(); return; }
    state.tried = false;
    saveAnswers();
    if (state.step === 1 && C.isTeen(C.validateParams(state.a, S).values.age, S)) {
      state.screen = "teen"; render(true); return;
    }
    if (state.step === 6) { showResult(); return; }
    state.step += 1;
    render(true);
  }
  function scrollToError() {
    var el = app.querySelector(".err, .warn, .bad");
    if (el && el.scrollIntoView) el.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function showResult() {
    var v = C.validateParams(state.a, S).values;
    state.result = C.calculate({
      gender: v.gender, age: v.age, height: v.height, weight: v.weight, target: v.target,
      goal: state.a.goal, trainings: state.a.trainings, work: state.a.work, health: state.health,
    }, S);
    if (window.console) {
      if (state.result.carbsWarning) console.warn("Проверка углеводов: " + state.result.carbsWarning);
      if (state.result.diabetesWarning) console.warn(state.result.diabetesWarning);
    }
    state.copied = false;
    state.screen = "result";
    render(true);
  }

  function restart() {
    state.screen = "step"; state.step = 1; state.health = []; state.errors = {}; state.result = null;
    render(true);
  }

  // ---------- кнопки результата ----------
  function copyReport() {
    var text = C.reportLine(state.a.goal, state.result);
    var done = function () {
      state.copied = true;
      var el = document.getElementById("toast");
      if (el) el.textContent = t("copied");
      if (tg && tg.HapticFeedback) try { tg.HapticFeedback.notificationOccurred("success"); } catch (e) {}
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
    } else { fallbackCopy(text); done(); }
  }
  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "absolute"; ta.style.left = "-9999px";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta);
  }

  // В бот уходят ответы для расчёта, включая отметки шага 5 — без них бот не посчитает норму так же.
  function saveToBot() {
    var a = state.a, v = C.validateParams(a, S).values;
    var payload = {
      v: 1, lang: state.lang, gender: v.gender, age: String(v.age), height: String(v.height),
      weight: String(v.weight), target: String(v.target), body: a.body, goal: a.goal,
      trainings: a.trainings, work: a.work, food: a.food,
      health: C.cleanHealth(state.health, v.gender),
    };
    if (inTelegram && tg.sendData) {
      try { tg.sendData(JSON.stringify(payload)); return; } catch (e) {}
    }
    var el = document.getElementById("toast");
    if (el) el.textContent = t("save_outside");
  }

  // ---------- события ----------
  app.addEventListener("click", function (ev) {
    var b = ev.target.closest("button");
    if (!b) return;
    if (b.dataset.lang) {
      state.lang = b.dataset.lang;
      try { localStorage.setItem("norma_lang", state.lang); } catch (e) {}
      render(false); return;
    }
    if (b.dataset.pick) {
      var group = b.dataset.pick;
      state.a[group] = b.dataset.value;
      if (group === "gender" && b.dataset.value === "m") state.health = state.health.filter(function (h) { return FEMALE_ONLY.indexOf(h) < 0; });
      if (state.tried) validate(); else if (group === "goal") delete state.errors.goalWeight;
      if (group === "goal" || group === "body" || group === "food") delete state.errors[group];
      saveAnswers(); render(false); return;
    }
    if (b.dataset.toggle) {
      var h = b.dataset.value, list = state.health;
      if (h === "none") state.health = list.indexOf("none") >= 0 ? [] : ["none"];
      else {
        list = list.filter(function (x) { return x !== "none"; });
        if (list.indexOf(h) >= 0) list = list.filter(function (x) { return x !== h; });
        else {
          // беременность и кормление вместе выбрать нельзя
          if (FEMALE_ONLY.indexOf(h) >= 0) list = list.filter(function (x) { return FEMALE_ONLY.indexOf(x) < 0; });
          list = list.concat(h);
        }
        state.health = list;
      }
      delete state.errors.health; render(false); return;
    }
    if (b.dataset.go) { state.step = +b.dataset.go; state.errors = {}; render(true); return; }
    switch (b.dataset.action) {
      case "next": next(); break;
      case "back": state.errors = {}; state.step = Math.max(1, state.step - 1); render(true); break;
      case "teen-ok": if (inTelegram) tg.close(); else restart(); break;
      case "copy": copyReport(); break;
      case "save": saveToBot(); break;
      case "restart": restart(); break;
    }
  });

  app.addEventListener("input", function (ev) {
    var f = ev.target.dataset && ev.target.dataset.field;
    if (!f) return;
    state.a[f] = ev.target.value;
    if (state.errors[f]) {
      delete state.errors[f];
      ev.target.classList.remove("bad");
      var err = ev.target.parentNode.querySelector(".err");
      if (err) err.remove();
    }
    saveAnswers();
  });

  // ---------- старт ----------
  if (tg) {
    try { tg.ready(); tg.expand(); tg.setHeaderColor("#FFFFFF"); tg.setBackgroundColor("#FFFFFF"); } catch (e) {}
  }
  render(true);
})();
