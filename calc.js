// Расчёт нормы по формулам урока 1. Коэффициенты — в settings.js.
// Этот же расчёт повторён в боте (norm.py) и проверяется одними и теми же автотестами.

(function (root) {
  "use strict";

  // Округление до целого как в таблице ТЗ: ровно ,5 — к чётному (388,5 → 388; 215,5 → 216),
  // всё остальное — к ближайшему. Так же округляет Python, на котором считались примеры ТЗ.
  function roundTZ(x) {
    var r = Math.round(x * 1e6) / 1e6;
    var f = Math.floor(r), d = r - f;
    if (d > 0.5) return f + 1;
    if (d < 0.5) return f;
    return f % 2 === 0 ? f : f + 1;
  }
  function round10(x) {
    return roundTZ(x / 10) * 10;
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
    return h < 3 ? roundTZ(h * 1000) / 10 : h;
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
    return Math.min(roundTZ((base + bonus) * 1000) / 1000, S.max_activity);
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

    // Режим для белка и жиров: Набор / Поддержание / Снижение
    var macroMode = mode === "massa" ? "gain" : mode === "deficit" ? "cut" : "maintain";
    var macroWeight = input.goal === "ozish" && t < w ? t : w;

    var proteinPerKg = S.protein_g_per_kg[macroMode][input.trainings];
    var protein = roundTZ(proteinPerKg * macroWeight);

    var fatMinKg = S.fat_min_g_per_kg[macroMode];
    var fatMaxKg = S.fat_max_g_per_kg[macroMode];
    var fatRaw = kcal * S.fat_percent_of_kcal / 100 / 9;
    var fatLimit = null; // "min" или "max", если упёрлись в границу
    if (fatRaw < fatMinKg * macroWeight) { fatRaw = fatMinKg * macroWeight; fatLimit = "min"; }
    if (fatMaxKg !== null && fatMaxKg !== undefined && fatRaw > fatMaxKg * macroWeight) {
      fatRaw = fatMaxKg * macroWeight; fatLimit = "max";
    }
    var fat = roundTZ(fatRaw);
    var carbs = roundTZ((kcal - 4 * protein - 9 * fat) / 4);
    var lowCarb = false;
    if (carbs < S.min_carbs_g) {
      lowCarb = true;
      fatLimit = "min";
      fat = roundTZ(fatMinKg * macroWeight);
      carbs = roundTZ((kcal - 4 * protein - 9 * fat) / 4);
    }

    // Проверка углеводов — только предупреждение для журнала, расчёт не меняем
    var carbsWarning = null;
    var guide = S.carbs_guide_g_per_kg[input.trainings];
    if (guide) {
      var perKg = carbs / macroWeight;
      if (perKg < guide[0] || perKg > guide[1]) {
        carbsWarning = "углеводы " + carbs + " г = " + (Math.round(perKg * 10) / 10) + " г/кг, ориентир " + guide[0] + "–" + guide[1] + " г/кг";
      }
    }
    // Massa без тренировок — показать предупреждение на экране результата
    var noTrainingWarning = mode === "massa" && input.trainings === "0";

    var weeks = null;
    if (mode === "massa" && t > w) weeks = ceilSafe((t - w) / S.massa_kg_per_week);
    if (mode === "deficit") {
      var perWeek = (maint - kcal) * 7 / S.kcal_per_kg;
      if (perWeek > 0) weeks = ceilSafe((w - t) / perWeek);
    }

    return {
      height: height,
      bmr: roundTZ(bmr),
      coef: coef,
      maint: roundTZ(maint),
      mode: mode,
      pct: roundTZ((mult - 1) * 100),
      floored: floored,
      kcal: kcal,
      macroMode: macroMode,
      macroWeight: macroWeight,
      proteinPerKg: proteinPerKg,
      protein: protein,
      fatLimit: fatLimit,
      fatPerKg: fatMinKg,
      fat: fat,
      carbs: carbs,
      lowCarb: lowCarb,
      carbsWarning: carbsWarning,
      noTrainingWarning: noTrainingWarning,
      weeks: weeks,
    };
  }

  // Строка для чата интенсива
  var GOAL_REPORT = { massa: "Massa", ozish: "Ozish", forma: "Forma saqlash" };
  function reportLine(goal, result) {
    return "#kun1 · " + GOAL_REPORT[goal] + " · norma " + result.kcal + " kkal · oqsil " + result.protein + " g";
  }

  var api = {
    roundTZ: roundTZ,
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
