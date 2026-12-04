// Расчёт нормы по формулам урока 1. Коэффициенты — в settings.js.
// Этот же расчёт повторён в боте (norm.py) и проверяется одними и теми же автотестами.

(function (root) {
  "use strict";

  // Округление до целого как в Excel (функция ОКРУГЛ): ,5 и больше — вверх (342,5 → 343).
  function roundTZ(x) {
    return Math.floor(Math.round(x * 1e6) / 1e6 + 0.5);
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

  // Младше 18 — экран «Для подростков…», расчёт не показываем
  function isTeen(age, S) {
    return age < S.adult_age;
  }

  // Шаг 5: оставляем только допустимые отметки. Беременность и кормление — только у женщин
  // и не вместе; «Ничего из этого» снимает остальное.
  var HEALTH_KEYS = ["kidney", "diabetes", "pregnancy", "lactation"];
  function cleanHealth(health, gender) {
    var list = (health || []).filter(function (h) { return HEALTH_KEYS.indexOf(h) >= 0; });
    if (gender !== "f") list = list.filter(function (h) { return h !== "pregnancy" && h !== "lactation"; });
    if (list.indexOf("pregnancy") >= 0 && list.indexOf("lactation") >= 0) {
      list = list.filter(function (h) { return h !== "lactation"; });
    }
    return list;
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

  function deficitByBmi(bmi, S) {
    if (bmi >= S.bmi_obese_from) return S.deficit_bmi_obese;
    if (bmi >= S.bmi_overweight_from) return S.deficit_bmi_overweight;
    return S.deficit_bmi_normal;
  }

  // Главный расчёт.
  // input: gender, age, height (см или м), weight, target, goal, trainings, work, health (список отметок шага 5)
  function calculate(input, S) {
    var g = input.gender === "f" ? "f" : "m";
    var height = normalizeHeight(input.height);
    var w = input.weight, t = input.target;
    var health = cleanHealth(input.health, g);
    var has = function (h) { return health.indexOf(h) >= 0; };
    var pregnant = has("pregnancy"), lactating = has("lactation");
    var diabetes = has("diabetes"), kidney = has("kidney");

    var bmr = 10 * w + 6.25 * height - 5 * input.age + (g === "m" ? 5 : -161);
    var coef = activityCoef(input.trainings, input.work, S);
    var maint = bmr * coef;
    var bmi = w / Math.pow(height / 100, 2);

    // 1) Обычный режим по цели
    var mode, mult;
    if (input.goal === "massa") { mode = "massa"; mult = S.massa_multiplier; }
    else if (input.goal === "ozish") {
      // рекомпозиция — только при сбросе ≤ 5 кг И хотя бы 1 тренировке
      if (w - t <= S.ozish_recomposition_kg && input.trainings !== "0") { mode = "recomp"; mult = 1; }
      else { mode = "deficit"; mult = deficitByBmi(bmi, S); }
    } else if (input.goal === "forma") { mode = "forma"; mult = S.forma_multiplier; }
    else throw new Error("bad goal");

    // 2) Калории с учётом особых случаев
    var kcalRule = "normal"; // normal | pregnancy | lactation_plus | lactation_capped
    var raw;
    if (pregnant) {
      kcalRule = "pregnancy"; mult = 1; raw = maint;
    } else if (lactating && mode !== "deficit") {
      kcalRule = "lactation_plus"; raw = maint + S.lactation_add_kcal;
    } else {
      if (lactating && mult < S.lactation_max_deficit_multiplier) {
        mult = S.lactation_max_deficit_multiplier; kcalRule = "lactation_capped";
      }
      raw = maint * mult;
    }
    var floored = false;
    if (raw < bmr) { raw = bmr; floored = true; }
    var kcal = round10(raw);
    if (kcal < bmr) { kcal = Math.ceil(bmr / 10) * 10; floored = true; } // никогда не ниже базового обмена
    var lactationFloor = false;
    if (lactating && kcal < S.lactation_min_kcal) { kcal = S.lactation_min_kcal; lactationFloor = true; }

    // 3) Режим и вес для белка и жиров
    var macroMode = mode === "massa" ? "gain" : mode === "deficit" ? "cut" : "maintain";
    if (pregnant || kcalRule === "lactation_plus") macroMode = "maintain";
    var macroWeight = input.goal !== "massa" && t < w ? t : w;
    if (pregnant) macroWeight = w; // при беременности — от текущего веса

    // 4) Белок: цель по таблице и минимум коридора
    var proteinRule = "table"; // table | pregnancy | kidney
    var proteinPerKg = S.protein_g_per_kg[g][macroMode][input.trainings];
    if (pregnant) { proteinRule = "pregnancy"; proteinPerKg = S.pregnancy_protein_g_per_kg; }
    if (kidney) { proteinRule = "kidney"; proteinPerKg = S.kidney_protein_g_per_kg; } // почки строже — побеждают
    var protein = roundTZ(proteinPerKg * macroWeight);
    var proteinMin = null, proteinMinPerKg = null;
    if (proteinRule === "table" && proteinPerKg > S.protein_min_g_per_kg[g]) {
      proteinMinPerKg = S.protein_min_g_per_kg[g];
      proteinMin = roundTZ(proteinMinPerKg * macroWeight);
    }

    // 5) Жиры: % калорий, затем границы на вес для расчёта
    var fr = S.fat[g][macroMode];
    var fatMax = fr.max === null || fr.max === undefined ? null : fr.max * macroWeight;
    var fatRaw = kcal * fr.percent / 100 / 9;
    var fatLimit = null; // "min" или "max", если упёрлись в границу
    if (fatRaw < fr.min * macroWeight) { fatRaw = fr.min * macroWeight; fatLimit = "min"; }
    if (fatMax !== null && fatRaw > fatMax) { fatRaw = fatMax; fatLimit = "max"; }
    var fat = roundTZ(fatRaw);

    // 6) Углеводы — остаток; меньше порога → жиры на нижнюю границу
    var carbs = roundTZ((kcal - 4 * protein - 9 * fat) / 4);
    var lowCarb = false;
    if (carbs < S.min_carbs_g) {
      lowCarb = true; fatLimit = "min";
      fat = roundTZ(fr.min * macroWeight);
      carbs = roundTZ((kcal - 4 * protein - 9 * fat) / 4);
    }

    // 7) Диабет: углеводы не больше 45% калорий — лишнее переносим в жиры (с потолками)
    var diabetesWarning = null;
    if (diabetes) {
      var maxCarbKcal = kcal * S.diabetes_max_carbs_percent / 100;
      var carbKcal = kcal - 4 * protein - 9 * fat;
      if (carbKcal > maxCarbKcal) {
        var fatWanted = fat + (carbKcal - maxCarbKcal) / 9;
        var fatCap = kcal * S.diabetes_max_fat_percent / 100 / 9;
        if (fatMax !== null) fatCap = Math.min(fatCap, fatMax);
        fat = roundTZ(Math.min(fatWanted, fatCap));
        if (fatWanted > fatCap) fatLimit = fatMax !== null && fatMax <= fatCap ? "max" : "diabetes";
        carbs = roundTZ((kcal - 4 * protein - 9 * fat) / 4);
        if (carbs * 4 > maxCarbKcal + 2) {
          diabetesWarning = "диабет: углеводы " + carbs + " г = " + roundTZ(carbs * 400 / kcal) +
            "% калорий, опустить до " + S.diabetes_max_carbs_percent + "% не дали границы жиров";
        }
      }
    }

    // 8) Проверка углеводов по ориентиру — только для журнала
    var carbsWarning = null;
    var guide = S.carbs_guide_g_per_kg[input.trainings];
    if (guide) {
      var perKg = roundTZ(carbs / macroWeight * 10) / 10;
      if (perKg < guide[0] || perKg > guide[1]) {
        carbsWarning = "углеводы " + carbs + " г = " + perKg + " г/кг, ориентир " + guide[0] + "–" + guide[1] + " г/кг";
      }
    }
    var noTrainingWarning = input.goal === "massa" && input.trainings === "0";

    // 9) Срок до цели
    var weeks = null;
    if (!pregnant && kcalRule !== "lactation_plus") {
      if (mode === "massa" && t > w) weeks = ceilSafe((t - w) / S.massa_kg_per_week);
      if (mode === "deficit") {
        var perWeek = (maint - kcal) * 7 / S.kcal_per_kg;
        if (perWeek > 0) weeks = ceilSafe((w - t) / perWeek);
      }
    }

    // 10) Строки под нормой
    var notes = [];
    if (pregnant) notes.push({ key: "note_pregnancy", vars: { k2: S.pregnancy_add_kcal_2nd_trimester, k3: S.pregnancy_add_kcal_3rd_trimester } });
    if (lactating) notes.push({ key: "note_lactation", vars: { x: round10(maint + S.lactation_add_kcal) } });
    if (diabetes) notes.push({ key: "note_diabetes", vars: {} });

    return {
      height: height,
      bmi: roundTZ(bmi * 10) / 10,
      bmr: roundTZ(bmr),
      coef: coef,
      maint: roundTZ(maint),
      mode: mode,
      kcalRule: kcalRule,
      pct: roundTZ((mult - 1) * 100),
      floored: floored,
      lactationFloor: lactationFloor,
      kcal: kcal,
      health: health,
      macroMode: macroMode,
      macroWeight: macroWeight,
      proteinRule: proteinRule,
      proteinPerKg: proteinPerKg,
      protein: protein,
      proteinMinPerKg: proteinMinPerKg,
      proteinMin: proteinMin,
      fatLimit: fatLimit,
      fatPerKg: fr.min,
      fat: fat,
      carbs: carbs,
      lowCarb: lowCarb,
      carbsWarning: carbsWarning,
      diabetesWarning: diabetesWarning,
      noTrainingWarning: noTrainingWarning,
      weeks: weeks,
      notes: notes,
    };
  }

  // Белок для показа: «99–112» или «84»
  function proteinText(result) {
    return result.proteinMin !== null ? result.proteinMin + "–" + result.protein : String(result.protein);
  }

  // Строка для чата интенсива
  var GOAL_REPORT = { massa: "Mushak yig‘ish", ozish: "Ozish", forma: "Forma saqlash" };
  function reportLine(goal, result) {
    return "#kun1 · " + GOAL_REPORT[goal] + " · norma " + result.kcal + " kkal · oqsil " + proteinText(result) + " g";
  }

  var api = {
    roundTZ: roundTZ,
    parseNumber: parseNumber,
    normalizeHeight: normalizeHeight,
    validateParams: validateParams,
    goalWeightProblem: goalWeightProblem,
    isTeen: isTeen,
    cleanHealth: cleanHealth,
    recommendedGoal: recommendedGoal,
    deficitByBmi: deficitByBmi,
    proteinText: proteinText,
    activityCoef: activityCoef,
    calculate: calculate,
    reportLine: reportLine,
    GOAL_REPORT: GOAL_REPORT,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.NormCalc = api;
})(this);
