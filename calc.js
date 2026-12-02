// Расчёт нормы по формулам урока 1. Коэффициенты — в settings.js.
// Этот же расчёт повторён в боте (norm.py) и проверяется одними и теми же автотестами.

(function (root) {
  "use strict";

  // Округление «как в школе»: 0,5 и больше — вверх
  function roundHalfUp(x) {
    return Math.floor(Math.round(x * 1e6) / 1e6 + 0.5);
  }
  function round10(x) {
    return roundHalfUp(x / 10) * 10;
  }
  function ceilSafe(x) {
    return Math.ceil(Math.round(x * 1e6) / 1e6);
  }

  // «176,5» → 176.5; пусто или не число → null
  function parseNumber(value) {
    if (value === null || value === undefined) return null;
    var s = String(value).trim().replace(",", ".");
    if (!/^\d+(\.\d+)?$/.test(s)) return null;
    return parseFloat(s);
  }

  // Рост меньше 3 — это метры: 1,82 → 182
  function normalizeHeight(h) {
    return h < 3 ? roundHalfUp(h * 1000) / 10 : h;
  }

  // Проверка шага 1. Возвращает ошибки по полям: null — всё хорошо.
  function validateParams(raw, S) {
    var err = {};
    var age = parseNumber(raw.age);
    var height = parseNumber(raw.height);
    var weight = parseNumber(raw.weight);
    var target = parseNumber(raw.target);
    err.gender = raw.gender === "m" || raw.gender === "f" ? null : "err_gender";
    if (age === null) err.age = "err_required";
    else if (age !== Math.floor(age) || age < S.age_min || age > S.age_max) err.age = "err_age";
    else err.age = null;
    if (height === null) err.height = "err_required";
    else {
      height = normalizeHeight(height);
      err.height = height < S.height_min_cm || height > S.height_max_cm ? "err_height" : null;
    }
    [["weight", weight], ["target", target]].forEach(function (p) {
      if (p[1] === null) err[p[0]] = "err_required";
      else err[p[0]] = p[1] < S.weight_min_kg || p[1] > S.weight_max_kg ? "err_weight" : null;
    });
    var ok = !err.gender && !err.age && !err.height && !err.weight && !err.target;
    return {
      ok: ok,
      errors: err,
      values: ok ? { gender: raw.gender, age: age, height: height, weight: weight, target: target } : null,
    };
  }

  // Шаг 3: желаемый вес не подходит к цели?
  function goalWeightProblem(goal, weight, target) {
    if (goal === "massa") return target < weight;
    if (goal === "ozish") return target > weight;
    return false;
  }

  // Шаг 5: нужно к врачу? (что-то отмечено, кроме «ничего», или младше 18)
  function needsDoctor(age, health, S) {
    var flagged = (health || []).some(function (h) { return h !== "none"; });
    return flagged || age < S.adult_age;
  }

  // Шаг 2 → какую цель подсветить на шаге 3 (одинаково для мужчин и женщин)
  function recommendedGoal(body) {
    if (body === "lean") return "massa";
    if (body === "skinnyfat" || body === "heavy") return "ozish";
    return null;
  }

  function activityCoef(trainings, work, S) {
    var base = S.activity_by_trainings[trainings];
    var bonus = S.work_bonus[work];
    if (base === undefined || bonus === undefined) throw new Error("bad activity");
    return Math.min(roundHalfUp((base + bonus) * 1000) / 1000, S.max_activity);
  }

  // Главный расчёт. input: gender, age, height (см или м), weight, target, goal, trainings, work
  function calculate(input, S) {
    var height = normalizeHeight(input.height);
    var w = input.weight, t = input.target;
    var bmr = 10 * w + 6.25 * height - 5 * input.age + (input.gender === "m" ? 5 : -161);
    var coef = activityCoef(input.trainings, input.work, S);
    var maint = bmr * coef;

    var mode, mult;
    if (input.goal === "massa") { mode = "massa"; mult = S.massa_multiplier; }
    else if (input.goal === "ozish") {
      if (w - t <= S.ozish_recomposition_kg) { mode = "recomp"; mult = 1; }
      else { mode = "deficit"; mult = S.ozish_multiplier; }
    } else if (input.goal === "forma") { mode = "forma"; mult = S.forma_multiplier; }
    else throw new Error("bad goal");

    var raw = maint * mult;
    var floored = false;
    if (mode === "deficit" && raw < bmr) { raw = bmr; floored = true; }
    var kcal = round10(raw);
    if (floored && kcal < bmr) kcal = Math.ceil(bmr / 10) * 10; // не ниже базового обмена

    var macroWeight = input.goal === "ozish" && t < w ? t : w;
    var protein = roundHalfUp(S.protein_g_per_kg * macroWeight);
    var fatPerKg = S.fat_g_per_kg;
    var fat = roundHalfUp(fatPerKg * macroWeight);
    var carbs = roundHalfUp((kcal - 4 * protein - 9 * fat) / 4);
    var lowCarb = false;
    if (carbs < S.min_carbs_g) {
      lowCarb = true;
      fatPerKg = S.fat_g_per_kg_low_carb;
      fat = roundHalfUp(fatPerKg * macroWeight);
      carbs = roundHalfUp((kcal - 4 * protein - 9 * fat) / 4);
    }

    var weeks = null;
    if (mode === "massa" && t > w) weeks = ceilSafe((t - w) / S.massa_kg_per_week);
    if (mode === "deficit") {
      var perWeek = (maint - kcal) * 7 / S.kcal_per_kg;
      if (perWeek > 0) weeks = ceilSafe((w - t) / perWeek);
    }

    return {
      height: height,
      bmr: roundHalfUp(bmr),
      coef: coef,
      maint: roundHalfUp(maint),
      mode: mode,
      pct: roundHalfUp((mult - 1) * 100),
      floored: floored,
      kcal: kcal,
      macroWeight: macroWeight,
      proteinPerKg: S.protein_g_per_kg,
      protein: protein,
      fatPerKg: fatPerKg,
      fat: fat,
      carbs: carbs,
      lowCarb: lowCarb,
      weeks: weeks,
    };
  }

  // Строка для чата интенсива
  var GOAL_REPORT = { massa: "Massa", ozish: "Ozish", forma: "Forma saqlash" };
  function reportLine(goal, result) {
    return "#kun1 · " + GOAL_REPORT[goal] + " · norma " + result.kcal + " kkal · oqsil " + result.protein + " g";
  }

  var api = {
    roundHalfUp: roundHalfUp,
    parseNumber: parseNumber,
    normalizeHeight: normalizeHeight,
    validateParams: validateParams,
    goalWeightProblem: goalWeightProblem,
    needsDoctor: needsDoctor,
    recommendedGoal: recommendedGoal,
    activityCoef: activityCoef,
    calculate: calculate,
    reportLine: reportLine,
    GOAL_REPORT: GOAL_REPORT,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.NormCalc = api;
})(this);
