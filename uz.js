// Тексты теста на узбекском (латиница) — основной язык.
// Строки с пометкой TODO uz пока на русском: замените текст в кавычках на узбекский и удалите пометку.
// {n}, {bmr} и т.п. — сюда подставляются цифры, их не трогайте.

var TEXTS_UZ = {
  "lang_name": "O‘zbekcha",
  "step": "Шаг {n} из 6",  // TODO uz
  "btn_next": "Продолжить",  // TODO uz
  "btn_result": "Посмотреть результат",  // TODO uz
  "btn_back": "Назад",  // TODO uz

  "err_required": "Заполни это поле",  // TODO uz
  "err_gender": "Выбери пол",  // TODO uz
  "err_age": "Возраст — от 14 до 80 лет, целым числом",  // TODO uz
  "err_height": "Рост — от 140 до 220 см",  // TODO uz
  "err_weight": "Вес — от 35 до 250 кг",  // TODO uz
  "err_choose": "Выбери один из вариантов",  // TODO uz
  "err_choose_both": "Ответь на оба вопроса",  // TODO uz
  "err_choose_any": "Отметь хотя бы один вариант",  // TODO uz

  "s1_title": "Твои параметры",  // TODO uz
  "s1_sub": "По этим данным посчитаем твою норму",  // TODO uz
  "gender_label": "Пол",  // TODO uz
  "gender_m": "Мужчина",  // TODO uz
  "gender_f": "Женщина",  // TODO uz
  "age_label": "Сколько тебе лет?",  // TODO uz
  "age_ph": "Например 25",  // TODO uz
  "height_label": "Какой у тебя рост? (см)",  // TODO uz
  "height_hint": "Например 176 или 176,5. Значение 1,76 будет переведено в 176 см",  // TODO uz
  "height_ph": "176",  // TODO uz
  "weight_label": "Какой у тебя вес сейчас? (кг)",  // TODO uz
  "weight_ph": "75",  // TODO uz
  "target_label": "Сколько ты хочешь весить? (кг)",  // TODO uz
  "target_ph": "70",  // TODO uz

  "s2_title": "Твой тип фигуры",  // TODO uz
  "s2_sub": "Выбери, что больше похоже на тебя сейчас",  // TODO uz
  "body_m_lean": "Худощавый",  // TODO uz
  "body_m_lean_desc": "Узкие плечи, тонкие руки и ноги, вес годами не растёт",  // TODO uz
  "body_m_skinnyfat": "Худой с животиком",  // TODO uz
  "body_m_skinnyfat_desc": "Руки и ноги тонкие, но есть живот",  // TODO uz
  "body_m_heavy": "Плотный",  // TODO uz
  "body_m_heavy_desc": "Широкое крупное тело, живот и бока",  // TODO uz
  "body_m_athletic": "Спортивный",  // TODO uz
  "body_m_athletic_desc": "Мышцы видны, жира немного",  // TODO uz
  "body_m_unknown": "Не знаю",  // TODO uz
  "body_m_unknown_desc": "Обычный, без ярко выраженных особенностей",  // TODO uz
  "body_f_lean": "Худощавая",  // TODO uz
  "body_f_lean_desc": "Узкие плечи, тонкие руки и ноги, вес годами не растёт",  // TODO uz
  "body_f_skinnyfat": "Худая с животиком",  // TODO uz
  "body_f_skinnyfat_desc": "Руки и ноги тонкие, но есть живот",  // TODO uz
  "body_f_heavy": "Плотная",  // TODO uz
  "body_f_heavy_desc": "Широкое крупное тело, живот и бока",  // TODO uz
  "body_f_athletic": "Спортивная",  // TODO uz
  "body_f_athletic_desc": "Мышцы видны, жира немного",  // TODO uz
  "body_f_unknown": "Не знаю",  // TODO uz
  "body_f_unknown_desc": "Обычная, без ярко выраженных особенностей",  // TODO uz

  "s3_title": "Твоя цель",  // TODO uz
  "goal_massa": "Massa",
  "goal_massa_desc": "Хочу набрать мышцы. Годами один вес",  // TODO uz
  "goal_ozish": "Ozish",
  "goal_ozish_desc": "Хочу убрать живот и сохранить мышцы",  // TODO uz
  "goal_forma": "Forma saqlash",
  "goal_forma_desc": "Вес устраивает, хочу держать форму",  // TODO uz
  "goal_recommended": "Подходит тебе",  // TODO uz
  "goal_weight_problem_massa": "Для набора массы желаемый вес обычно больше текущего. Проверь цифры или выбери другую цель",  // TODO uz
  "goal_weight_problem_ozish": "Чтобы убрать живот, желаемый вес обычно меньше текущего или равен ему. Проверь цифры или выбери другую цель",  // TODO uz
  "btn_fix_weight": "Исправить вес",  // TODO uz

  "s4_title": "Твоя нагрузка",  // TODO uz
  "trainings_label": "Сколько раз в неделю ты тренируешься?",  // TODO uz
  "trainings_0": "0",
  "trainings_1-2": "1–2",
  "trainings_3-4": "3–4",
  "trainings_5+": "5 и больше",  // TODO uz
  "trainings_note": "Считаются полноценные тренировки от 40 минут",  // TODO uz
  "work_label": "Какая у тебя работа?",  // TODO uz
  "work_sitting": "Сидячая",  // TODO uz
  "work_standing": "На ногах большую часть дня",  // TODO uz
  "work_physical": "Физическая",  // TODO uz

  "s5_title": "Твоё здоровье",  // TODO uz
  "s5_sub": "Отметь, если что-то из этого про тебя. Это важно для безопасного расчёта",  // TODO uz
  "health_kidney": "Болезнь почек",  // TODO uz
  "health_diabetes": "Диабет",  // TODO uz
  "health_chronic": "Другая хроническая болезнь",  // TODO uz
  "health_pregnancy": "Беременность или кормление грудью",  // TODO uz
  "health_none": "Ничего из этого",  // TODO uz

  "doctor_title": "Норму подберёт врач",  // TODO uz
  "doctor_text": "С такими условиями норму питания нужно подбирать вместе с врачом. Покажи ему результаты анализов и обсуди свою норму. Остальные уроки интенсива тебе подходят",  // TODO uz
  "doctor_btn": "Понятно",  // TODO uz

  "s6_title": "Как тебе удобнее следить за едой?",  // TODO uz
  "food_self": "Считать калории самому",  // TODO uz
  "food_self_desc": "Сверяешь съеденное со своей нормой в любом приложении-счётчике",  // TODO uz
  "food_plate": "По тарелке, без подсчёта",  // TODO uz
  "food_plate_desc": "Собираешь тарелку по простому правилу. Разберём во 2-й день",  // TODO uz
  "food_menu": "Готовые рационы",  // TODO uz
  "food_menu_desc": "Берёшь готовое меню на привычной еде. Будет в 3-й день",  // TODO uz
  "food_note": "Способ можно поменять в любой момент",  // TODO uz

  "res_title": "Твоя норма готова",  // TODO uz
  "res_goal": "Цель: {goal}",  // TODO uz
  "tile_kcal": "Калории",  // TODO uz
  "tile_kcal_value": "{n} ккал в сутки",  // TODO uz
  "tile_protein": "Белок",  // TODO uz
  "tile_carbs": "Углеводы",  // TODO uz
  "tile_fat": "Жиры",  // TODO uz
  "tile_g_value": "{n} г",  // TODO uz
  "how_title": "Как посчитано",  // TODO uz
  "how_bmr": "Базовый обмен: {bmr} ккал",  // TODO uz
  "how_maint": "× коэффициент активности {coef} = {maint} ккал — на этом вес стоит на месте",  // TODO uz
  "how_goal": "Цель: {pct} = {kcal} ккал",  // TODO uz
  "how_goal_floored": "Цель: {pct}, но не ниже базового обмена = {kcal} ккал",  // TODO uz
  "how_protein": "Белок: {g} г × {w} кг = {protein} г",  // TODO uz
  "how_fat_low": "Жиры: {g} г × {w} кг = {fat} г, чтобы углеводов хватало",  // TODO uz
  "weeks_title": "Примерный срок до цели",  // TODO uz
  "weeks_value": "{n} {word}",  // TODO uz
  "week_one": "неделя",  // TODO uz
  "week_few": "недели",  // TODO uz
  "week_many": "недель",  // TODO uz
  "weeks_long_minus": "Это больше года. Двигайся этапами: первая цель — минус 5 кг",  // TODO uz
  "weeks_long_plus": "Это больше года. Двигайся этапами: первая цель — плюс 5 кг",  // TODO uz
  "recomp_text": "Вес почти не будет меняться: жир уходит, мышцы растут. Следи за обхватом талии раз в неделю",  // TODO uz
  "forma_text": "Вес остаётся на месте, а форма становится лучше. Следи за обхватом талии раз в неделю",  // TODO uz
  "tip_lean": "Тебе важно не пропускать приёмы пищи. Ешь чаще, если нет аппетита",  // TODO uz
  "tip_skinnyfat": "Тебе не нужно сильно урезать еду. Главное — белок и тренировки",  // TODO uz
  "tip_heavy": "Живот уходит от питания, а не от пресса. Держись своей нормы",  // TODO uz
  "tip_athletic": "Ты на хорошей базе. Норма поможет довести форму до конца",  // TODO uz
  "res_note": "Ошибка в 100–150 ккал не страшна — важна не точность, а направление. Не опускай калории ниже базового обмена",  // TODO uz
  "btn_copy": "Скопировать отчёт",  // TODO uz
  "copied": "Скопировано, отправь в чат интенсива",  // TODO uz
  "btn_save": "Сохранить норму в боте",  // TODO uz
  "save_outside": "Чтобы норма сохранилась в боте, открой тест через кнопку в боте",  // TODO uz
  "btn_restart": "Пройти заново"  // TODO uz
};
