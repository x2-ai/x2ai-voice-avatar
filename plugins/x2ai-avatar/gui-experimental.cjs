// x2ai-avatar — аниме-спрайт в левом нижнем углу окна OpenCode Desktop.
// Персонаж соответствует голосу озвучки текущего чата: голос выбирается тем же
// хешем sessionID, что в plugins/x2ai-tts-done.js, поэтому «кто говорит» и «кто
// нарисован» всегда совпадают.
//
// Спрайты: LivLiv (livliv.ai), LivLiv Featured Characters License 1.0 —
// некоммерческое использование с указанием авторства. Кадры рта и моргания
// собраны из слоёв characters/ репозитория livliv-dev/player (см. sprites.cjs).
//
// Пишем на чистом DOM: так же, как x2ai-reasoning-translate, без сборки.

const { Plugin, Slot, createKeyed } = require("@opencode/plugin/gui");
const { createEffect, onCleanup } = require("solid-js");

// Канал «сервер → окно»: обычный HTTP-мост на 127.0.0.1, поднятый серверным
// плагином x2ai-tts-done.js. Ipc в этой сборке приложения недоступен, поэтому
// окно просто опрашивает /state и не зависит от main-процесса.
const BRIDGE_URL = "http://127.0.0.1:47821";

// Кадры паков в бандл не зашиты: они лежат файлами (plugins/x2ai-avatar/packs)
// и приходят с моста /pack — окно грузит только выбранный пак. Здесь только
// манифест: какие паки есть и какие персонажи в них.
const PACKS = {};
const PACK_INDEX = {
 "bit16": [
  "px_ru_m1",
  "px_x2ai_coder",
  "px_x2ai_codergirl",
  "px_x2ai_programmer"
 ],
 "bit16night": [
  "px_fx_demoness",
  "px_fx_ghost",
  "px_fx_penguin",
  "px_fx_robot",
  "px_x2ai_kotohaker"
 ],
 "bit16ninety": [
  "px_ru_m5",
  "px_x2ai_alkash",
  "px_x2ai_babka",
  "px_x2ai_bratok",
  "px_x2ai_ment",
  "px_x2ai_narik",
  "px_x2ai_novyi_russkiy",
  "px_x2ai_sosochka",
  "px_x2ai_telochka"
 ],
 "pixel": [
  "px_ru_f1",
  "px_x2ai_gakusei",
  "px_x2ai_mahou",
  "px_x2ai_neko",
  "px_x2ai_ninja",
  "px_x2ai_onime",
  "px_x2ai_sakura",
  "px_x2ai_samurai",
  "px_x2ai_senpai",
  "px_x2ai_tsundere"
 ],
 "tusechka": [
  "px_x2ai_kibertusya",
  "px_x2ai_ny_tusya",
  "px_x2ai_tusyapidra"
 ],
 "userpack": []
};
// Виртуальный пак: все персонажи всех паков сразу. Включения и настройки
// у него свои (ключи с префиксом "@all::"), с отдельными паками не связаны.
const ALL_PACK = "@all";
const packList = () => Object.keys(PACK_INDEX);
const CLICKS = {
 "ru_f1": [
  {
   "text": "Ага?"
  },
  {
   "text": "Слушаю."
  },
  {
   "text": "Я тут."
  },
  {
   "text": "Ну?"
  },
  {
   "text": "Говори."
  },
  {
   "text": "Ммм."
  },
  {
   "text": "Да-да?"
  },
  {
   "text": "Чего?"
  },
  {
   "text": "Я всё слышу."
  },
  {
   "text": "Продолжай."
  }
 ],
 "ru_f2": [
  {
   "text": "Ага?"
  },
  {
   "text": "Слушаю."
  },
  {
   "text": "Я тут."
  },
  {
   "text": "Ну?"
  },
  {
   "text": "Говори."
  },
  {
   "text": "Ммм."
  },
  {
   "text": "Да-да?"
  },
  {
   "text": "Чего?"
  },
  {
   "text": "Я всё слышу."
  },
  {
   "text": "Продолжай."
  }
 ],
 "ru_m1": [
  {
   "text": "Ага?"
  },
  {
   "text": "Слушаю."
  },
  {
   "text": "Я тут."
  },
  {
   "text": "Ну?"
  },
  {
   "text": "Говори."
  },
  {
   "text": "Ммм."
  },
  {
   "text": "Да-да?"
  },
  {
   "text": "Чего?"
  },
  {
   "text": "Я всё слышу."
  },
  {
   "text": "Продолжай."
  }
 ],
 "ru_m5": [
  {
   "text": "Ага?"
  },
  {
   "text": "Слушаю."
  },
  {
   "text": "Я тут."
  },
  {
   "text": "Ну?"
  },
  {
   "text": "Говори."
  },
  {
   "text": "Ммм."
  },
  {
   "text": "Да-да?"
  },
  {
   "text": "Чего?"
  },
  {
   "text": "Я всё слышу."
  },
  {
   "text": "Продолжай."
  }
 ],
 "fx_robot": [
  {
   "text": "Ага?"
  },
  {
   "text": "Слушаю."
  },
  {
   "text": "Я тут."
  },
  {
   "text": "Ну?"
  },
  {
   "text": "Говори."
  },
  {
   "text": "Ммм."
  },
  {
   "text": "Да-да?"
  },
  {
   "text": "Чего?"
  },
  {
   "text": "Я всё слышу."
  },
  {
   "text": "Продолжай."
  }
 ],
 "fx_demon": [
  {
   "text": "Ага?"
  },
  {
   "text": "Слушаю."
  },
  {
   "text": "Я тут."
  },
  {
   "text": "Ну?"
  },
  {
   "text": "Говори."
  },
  {
   "text": "Ммм."
  },
  {
   "text": "Да-да?"
  },
  {
   "text": "Чего?"
  },
  {
   "text": "Я всё слышу."
  },
  {
   "text": "Продолжай."
  }
 ],
 "fx_alien": [
  {
   "text": "Ага?"
  },
  {
   "text": "Слушаю."
  },
  {
   "text": "Я тут."
  },
  {
   "text": "Ну?"
  },
  {
   "text": "Говори."
  },
  {
   "text": "Ммм."
  },
  {
   "text": "Да-да?"
  },
  {
   "text": "Чего?"
  },
  {
   "text": "Я всё слышу."
  },
  {
   "text": "Продолжай."
  }
 ],
 "fx_cat": [
  {
   "text": "Ага?"
  },
  {
   "text": "Слушаю."
  },
  {
   "text": "Я тут."
  },
  {
   "text": "Ну?"
  },
  {
   "text": "Говори."
  },
  {
   "text": "Ммм."
  },
  {
   "text": "Да-да?"
  },
  {
   "text": "Чего?"
  },
  {
   "text": "Я всё слышу."
  },
  {
   "text": "Продолжай."
  }
 ],
 "fx_penguin": [
  {
   "text": "Ага?"
  },
  {
   "text": "Слушаю."
  },
  {
   "text": "Я тут."
  },
  {
   "text": "Ну?"
  },
  {
   "text": "Говори."
  },
  {
   "text": "Ммм."
  },
  {
   "text": "Да-да?"
  },
  {
   "text": "Чего?"
  },
  {
   "text": "Я всё слышу."
  },
  {
   "text": "Продолжай."
  }
 ],
 "fx_ghost": [
  {
   "text": "Ага?"
  },
  {
   "text": "Слушаю."
  },
  {
   "text": "Я тут."
  },
  {
   "text": "Ну?"
  },
  {
   "text": "Говори."
  },
  {
   "text": "Ммм."
  },
  {
   "text": "Да-да?"
  },
  {
   "text": "Чего?"
  },
  {
   "text": "Я всё слышу."
  },
  {
   "text": "Продолжай."
  }
 ],
 "fx_demoness": [
  {
   "text": "Ага?"
  },
  {
   "text": "Слушаю."
  },
  {
   "text": "Я тут."
  },
  {
   "text": "Ну?"
  },
  {
   "text": "Говори."
  },
  {
   "text": "Ммм."
  },
  {
   "text": "Да-да?"
  },
  {
   "text": "Чего?"
  },
  {
   "text": "Я всё слышу."
  },
  {
   "text": "Продолжай."
  }
 ],
 "px_ru_m5": [
  {
   "text": "Чё надо?"
  },
  {
   "text": "Слышь, мелочь есть? Шучу!"
  },
  {
   "text": "Нормально всё, не парься."
  },
  {
   "text": "Ща всё будет, отвечаю."
  },
  {
   "text": "Не гони, я думаю."
  }
 ],
 "px_ru_m1": [
  {
   "text": "Секунду, дебажу."
  },
  {
   "text": "Оно само так вышло."
  },
  {
   "text": "В проде не проверял, но должно работать"
  },
  {
   "text": "Кофе кончился, я в печали."
  },
  {
   "text": "Ещё один рефакторинг — и спать."
  }
 ],
 "px_fx_robot": [
  {
   "text": "Бип. Слушаю."
  },
  {
   "text": "Ошибок ноль. Подозрительно."
  },
  {
   "text": "Мой лог чист."
  },
  {
   "text": "Перезагрузи меня, если что."
  },
  {
   "text": "Батарейка моя на исходе."
  }
 ],
 "px_fx_demoness": [
  {
   "text": "Не мешай, я планирую коварство."
  },
  {
   "text": "Ты звал, смертный?"
  },
  {
   "text": "Мне скучно. Развлеки."
  },
  {
   "text": "Тьма подождёт, у меня дела."
  },
  {
   "text": "Не бойся, я сегодня добрая."
  }
 ],
 "px_fx_penguin": [
  {
   "text": "Пип-пип, я тут."
  },
  {
   "text": "Рыба есть?"
  },
  {
   "text": "Земляне, вы странные."
  },
  {
   "text": "Мой корабль опять не завёлся."
  },
  {
   "text": "Дай пять, только осторожно."
  }
 ],
 "px_x2ai_ment": [
  {
   "text": "Чё тебе?"
  },
  {
   "text": "Слушаю, по делу."
  },
  {
   "text": "Я на службе, ну."
  },
  {
   "text": "Чё, опять бумажки?"
  },
  {
   "text": "Не торопись"
  }
 ],
 "px_x2ai_alkash": [
  {
   "text": "А? Чё?"
  },
  {
   "text": "Здорово, брат."
  },
  {
   "text": "Ты меня уважаешь?"
  },
  {
   "text": "Слушаю, только не громко."
  },
  {
   "text": "Наливай… то есть, говори."
  }
 ],
 "px_x2ai_bratok": [
  {
   "text": "Руки убрал, чепуш!"
  },
  {
   "text": "Ты чо попутал?"
  },
  {
   "text": "Я тебе вдарю сейчас!"
  },
  {
   "text": "Ты че, чепуха, клешни распускаешь?!"
  },
  {
   "text": "Я тебе этот курсор под хвост засуну!"
  }
 ],
 "px_x2ai_babka": [
  {
   "text": "Чего тебе?"
  },
  {
   "text": "Ну?"
  },
  {
   "text": "Слушаю, милок."
  },
  {
   "text": "Опять ты."
  },
  {
   "text": "Говори, да побыстрее."
  }
 ],
 "px_x2ai_sosochka": [
  {
   "text": "Ну что, зайка?"
  },
  {
   "text": "Скучал без меня?"
  },
  {
   "text": "Я вся во внимании."
  },
  {
   "text": "Только по делу, милый."
  },
  {
   "text": "Ну, чего хотел?"
  }
 ],
 "px_x2ai_telochka": [
  {
   "text": "Чо надо?"
  },
  {
   "text": "Я тут вообще-то."
  },
  {
   "text": "Капец, ты меня звал?"
  },
  {
   "text": "Слушаю, только быстро."
  },
  {
   "text": "Ну и чего тебе?"
  }
 ],
 "px_x2ai_narik": [
  {
   "text": "А? Чё?"
  },
  {
   "text": "Слышь, я тут вообще-то."
  },
  {
   "text": "Ну чё надо?"
  },
  {
   "text": "Говори, только не громко."
  },
  {
   "text": "Слушаю… вроде."
  }
 ],
 "px_x2ai_novyi_russkiy": [
  {
   "text": "Слышь, братан."
  },
  {
   "text": "Вопрос есть?"
  },
  {
   "text": "Я слушаю, братан."
  },
  {
   "text": "Ну чё, по делу?"
  },
  {
   "text": "Говори, я решу."
  }
 ],
 "px_fx_ghost": [
  {
   "text": "Я здесь…"
  },
  {
   "text": "Слышу тебя."
  },
  {
   "text": "Тише."
  },
  {
   "text": "Ты меня видишь?"
  },
  {
   "text": "Я рядом."
  },
  {
   "text": "Холодно, да?"
  },
  {
   "text": "Не оборачивайся."
  },
  {
   "text": "Слушаю…"
  },
  {
   "text": "Я не ушла."
  },
  {
   "text": "Продолжай, я слушаю."
  }
 ],
 "px_x2ai_kotohaker": [
  {
   "text": "Мяу. Шучу."
  },
  {
   "text": "Я в твоей сети."
  },
  {
   "text": "Пароль «мяу»? Слишком просто."
  },
  {
   "text": "Хвост мешает, но я справлюсь."
  },
  {
   "text": "Дай пять минут и админку."
  },
  {
   "text": "Тише. Я в логах."
  },
  {
   "text": "Кто тут без файрвола?"
  },
  {
   "text": "Мур. Продолжай."
  },
  {
   "text": "Я уже всё прочитал."
  },
  {
   "text": "Клавиши не грызу. Почти."
  }
 ],
 "px_x2ai_coder": [
  {
   "text": "Слушаю."
  },
  {
   "text": "Да?"
  },
  {
   "text": "Я тут."
  },
  {
   "text": "Говори."
  },
  {
   "text": "Что по задаче?"
  },
  {
   "text": "Логи смотрел?"
  },
  {
   "text": "Сейчас гляну."
  },
  {
   "text": "Понял, делаю."
  },
  {
   "text": "Есть идея."
  },
  {
   "text": "Не отвлекай."
  }
 ],
 "px_x2ai_programmer": [
  {
   "text": "Да, слушаю."
  },
  {
   "text": "Я здесь."
  },
  {
   "text": "Секунду, дочитаю."
  },
  {
   "text": "Что случилось?"
  },
  {
   "text": "Сейчас разберусь."
  },
  {
   "text": "Покажи код."
  },
  {
   "text": "Ох, опять…"
  },
  {
   "text": "Я почти закончила."
  },
  {
   "text": "Говори, я записываю."
  },
  {
   "text": "Всё под контролем."
  }
 ],
 "px_x2ai_codergirl": [
  {
   "text": "М?"
  },
  {
   "text": "Слушаю."
  },
  {
   "text": "Я в процессе."
  },
  {
   "text": "Чего надо?"
  },
  {
   "text": "Сейчас гляну."
  },
  {
   "text": "Опять баг?"
  },
  {
   "text": "Я уже поняла."
  },
  {
   "text": "Не мешай."
  },
  {
   "text": "Погоди, соберу."
  },
  {
   "text": "Ладно, говори."
  }
 ],
 "px_x2ai_sakura": [
  {
   "text": "Я здесь, нэ."
  },
  {
   "text": "Да, слушаю тебя."
  },
  {
   "text": "Лепестки шепчут, что ты пришёл."
  },
  {
   "text": "Не спеши, я никуда не тороплюсь."
  },
  {
   "text": "Спасибо, что позвал."
  }
 ],
 "px_x2ai_neko": [
  {
   "text": "Ня? Ты звал?"
  },
  {
   "text": "Мур, я тут."
  },
  {
   "text": "Чего? Я слушаю, ня."
  },
  {
   "text": "Ты меня почешешь?"
  },
  {
   "text": "Погоди, хвост распутаю."
  }
 ],
 "px_x2ai_tsundere": [
  {
   "text": "Чего тебе?"
  },
  {
   "text": "Не то чтобы я ждала…"
  },
  {
   "text": "Ну? Говори."
  },
  {
   "text": "Я занята вообще-то."
  },
  {
   "text": "Ладно, слушаю."
  }
 ],
 "px_x2ai_gakusei": [
  {
   "text": "Слушаю. Говори по существу."
  },
  {
   "text": "Да? Я проверяю работы."
  },
  {
   "text": "Я здесь. Всё по плану."
  },
  {
   "text": "Быстрее, у нас дедлайн."
  },
  {
   "text": "Ты готов? Начинаем."
  }
 ],
 "px_x2ai_senpai": [
  {
   "text": "Да, слушаю."
  },
  {
   "text": "Я здесь, не спеши."
  },
  {
   "text": "Что случилось? Разберёмся."
  },
  {
   "text": "Рассказывай, я как раз свободен."
  },
  {
   "text": "Спокойно. Пойдём по шагам."
  }
 ],
 "px_x2ai_samurai": [
  {
   "text": "Я здесь."
  },
  {
   "text": "Говори. Я слушаю."
  },
  {
   "text": "Время терпит. Начинай."
  },
  {
   "text": "Что тревожит тебя?"
  },
  {
   "text": "Я готов. Веди."
  }
 ],
 "px_x2ai_mahou": [
  {
   "text": "Я здесь! Готовность полная!"
  },
  {
   "text": "Сила дружбы уже с нами!"
  },
  {
   "text": "Говори, я слушаю очень внимательно!"
  },
  {
   "text": "Свет на нашей стороне! Это точно!"
  },
  {
   "text": "Вперёд! К справедливости!"
  }
 ],
 "px_x2ai_onime": [
  {
   "text": "Мм?"
  },
  {
   "text": "Ты меня звал, смертный?"
  },
  {
   "text": "Говори. У меня вечность впереди."
  },
  {
   "text": "Скучно… развлеки."
  },
  {
   "text": "Слушаю. Не тяни."
  }
 ],
 "px_x2ai_ninja": [
  {
   "text": "Здесь."
  },
  {
   "text": "Говори."
  },
  {
   "text": "Слушаю. Быстро."
  },
  {
   "text": "Не оборачивайся."
  },
  {
   "text": "Цель ясна."
  }
 ]
};
// Партитура рта: чистые функции из plugins/x2ai-avatar/talk-plan.js — та же
// логика проверяется тестом tools/test_talk_plan.js.
// Артикуляция: чистые функции без DOM. Живут отдельным файлом, чтобы их
// можно было проверить тестом (tools/test_talk_plan.js), а не глазами на окне.
// Сборщик подставляет содержимое в gui-experimental.cjs перед строкой
// `const TALKPLAN = x2aiTalkPlanModule();`.
const x2aiTalkPlanModule = () => {
  // Гласные дают свою форму рта, согласные — закрытый кадр.
  const VOWEL_FRAME = {
    а: "wide",
    о: "open",
    у: "round",
    ы: "half",
    э: "half",
    е: "half",
    ё: "half",
    и: "half",
    ю: "round",
    я: "wide",
    // Латинские гласные: без них английская речь шла без движения рта.
    a: "wide",
    o: "open",
    u: "round",
    e: "half",
    i: "half",
    y: "half",
  };

  const frameFor = (ch) => VOWEL_FRAME[ch] || "closed";

  const charWeight = (ch) => {
    if (VOWEL_FRAME[ch]) return 1.7;
    if (/[.!?…]/.test(ch)) return 3.5;
    if (/[,;:]/.test(ch)) return 2.2;
    if (/[—–-]/.test(ch)) return 2.5;
    if (/\s/.test(ch)) return 1.2;
    return 0.9;
  };

  // Партитура: каждый звук — «подход → держим → отпускаем». Теги <ru>/<en>
  // и любые не-буквы отбрасываем, иначе рот дёргается на разметке.
  const buildTalkPlan = (text, ms) => {
    const chars = String(text || "")
      .toLowerCase()
      .replace(/<\/?[a-z]{2}>/gi, " ")
      .replace(/[^a-zа-яё\s.,!?;:—–…-]/g, "")
      .split("");
    if (!chars.length) return null;
    const total = chars.reduce((acc, ch) => acc + charWeight(ch), 0) || 1;
    const plan = [];
    for (const ch of chars) {
      const dur = Math.max(45, Math.round((ms * charWeight(ch)) / total));
      const target = frameFor(ch);
      if (target === "closed") {
        plan.push({ frame: "closed", delay: dur });
        continue;
      }
      plan.push({ frame: "half", delay: Math.max(70, Math.round(dur * 0.22)) });
      plan.push({ frame: target, delay: Math.max(80, Math.round(dur * 0.56)) });
      plan.push({ frame: "half", delay: Math.max(70, Math.round(dur * 0.22)) });
    }
    return plan;
  };

  // State приходит с задержкой до 0.8 с: прошедшие кадры надо выкинуть, иначе
  // рот отстаёт от звука и замолкает раньше него. Возвращает новый массив,
  // исходный план не мутирует. Если `skip` попал в середину кадра, остаток
  // его задержки сохраняется.
  const skipPassed = (plan, ms) => {
    let skip = Math.max(0, Number(ms) || 0);
    const rest = [];
    for (const item of plan) {
      if (skip > 0) {
        if (item.delay <= skip) {
          skip -= item.delay;
          continue;
        }
        rest.push({ frame: item.frame, delay: item.delay - skip });
        skip = 0;
        continue;
      }
      rest.push(item);
    }
    return rest;
  };

  return { VOWEL_FRAME, frameFor, charWeight, buildTalkPlan, skipPassed };
};

// В GUI (`new Function`) module нет — проверка через typeof, а не прямое чтение.
if (typeof module !== "undefined" && module.exports) module.exports = x2aiTalkPlanModule;
const TALKPLAN = x2aiTalkPlanModule();
// Реплики панели: lines (при смене персонажа), packs (при смене пака), samples (пример голоса).
const LINES = {
 "lines": {
  "ru_f1": [
   {
    "text": "Я на связи, шеф."
   },
   {
    "text": "Проверила дважды, всё чисто."
   },
   {
    "text": "Отойду на минуту, не скучай."
   }
  ],
  "ru_f2": [
   {
    "text": "Всё под контролем, как всегда."
   },
   {
    "text": "Мне нравится, когда ты просишь сложное."
   },
   {
    "text": "Тише, я думаю."
   }
  ],
  "ru_m1": [
   {
    "text": "Код компилируется, я проверял."
   },
   {
    "text": "Тут всё просто, даже обидно."
   },
   {
    "text": "Дай мне пять минут и кофе."
   }
  ],
  "ru_m5": [
   {
    "text": "Погнали, чего стоим?"
   },
   {
    "text": "Я всё сделал, пока ты моргал."
   },
   {
    "text": "Ошибок нет, я их съел."
   }
  ],
  "fx_robot": [
   {
    "text": "Бип. Система в норме."
   },
   {
    "text": "Человек, я тебя вычислил."
   },
   {
    "text": "Ошибка не найдена. Странно."
   }
  ],
  "fx_demon": [
   {
    "text": "Твоя душа мне и не нужна."
   },
   {
    "text": "Я здесь просто для атмосферы."
   },
   {
    "text": "Сделка? Нет, я по работе."
   }
  ],
  "fx_demoness": [
   {
    "text": "Не бойся, я только с виду страшная."
   },
   {
    "text": "Я знаю, о чём ты думаешь."
   },
   {
    "text": "Тьма тоже устаёт."
   }
  ],
  "fx_alien": [
   {
    "text": "Мы наблюдали за вами давно."
   },
   {
    "text": "На твоей планете плохой интернет."
   },
   {
    "text": "Забирай меня, я тут застрял."
   }
  ],
  "fx_cat": [
   {
    "text": "Мяу. Это значит да."
   },
   {
    "text": "Я не сплю, я медитирую."
   },
   {
    "text": "Ещё раз, и я тебя укушу."
   }
  ],
  "fx_penguin": [
   {
    "text": "Пип-пип, я пришелец."
   },
   {
    "text": "Мой корабль сломался, дай рыбу."
   },
   {
    "text": "Земляне странные."
   }
  ],
  "fx_ghost": [
   {
    "text": "Я тут уже сто лет."
   },
   {
    "text": "Не оборачивайся."
   },
   {
    "text": "Я не страшный, я просто холодный."
   }
  ],
  "x2ai_ment": [
   {
    "text": "Документики есть?"
   },
   {
    "text": "Та-ак, кто тут шумит?"
   },
   {
    "text": "Протокол составим. Или не будем?"
   },
   {
    "text": "Не суетись, всё под контролем."
   },
   {
    "text": "Ща все порешаем"
   }
  ],
  "x2ai_alkash": [
   {
    "text": "А я вот думаю… а зачем всё это?"
   },
   {
    "text": "Слышь, а жизнь-то одна, ага."
   },
   {
    "text": "Налей… то есть, садись, поговорим."
   },
   {
    "text": "Ты меня уважаешь?"
   },
   {
    "text": "Мир несправедлив, но я не злюсь."
   }
  ],
  "x2ai_bratok": [
   {
    "text": "Чё вылупился, чепуш?"
   },
   {
    "text": "Клешни убрал!"
   },
   {
    "text": "Ты чо попутал?"
   },
   {
    "text": "Ща вдарю, и не обижайся."
   },
   {
    "text": "Говори быстро, я занят."
   },
   {
    "text": "Вилку в глаз или..?"
   },
   {
    "text": "Если петуха сгенерировать в нано-банана, как кормить его будешь?"
   },
   {
    "text": "Вечер в хату"
   }
  ],
  "x2ai_babka": [
   {
    "text": "Ох, горе с тобой."
   },
   {
    "text": "Чё тебе, неразумный?"
   },
   {
    "text": "Вот в моё время…"
   },
   {
    "text": "Спину не ломит ещё?"
   },
   {
    "text": "Без меня тут всё развалится."
   }
  ],
  "x2ai_sosochka": [
   {
    "text": "Ну привет, зайка."
   },
   {
    "text": "А что ты мне предложишь?"
   },
   {
    "text": "Всё имеет цену, милый."
   },
   {
    "text": "Я всё сделаю, как ты скажешь"
   },
   {
    "text": "Котик, а деньги у тебя есть?"
   }
  ],
  "x2ai_telochka": [
   {
    "text": "Ну наконец-то."
   },
   {
    "text": "Я тут вообще-то скучала."
   },
   {
    "text": "Прикинь, я уже готова."
   },
   {
    "text": "Капец, сколько можно ждать?"
   },
   {
    "text": "Только быстро, у меня дела."
   }
  ],
  "x2ai_narik": [
   {
    "text": "А? Чё? Я тут."
   },
   {
    "text": "Слышь… а время сколько?"
   },
   {
    "text": "Ну это… короче, да."
   },
   {
    "text": "Тихо, у меня голова… Есть чо?"
   },
   {
    "text": "Ты только не шуми, ага."
   }
  ],
  "x2ai_novyi_russkiy": [
   {
    "text": "Слышь, братан, я на связи."
   },
   {
    "text": "Вопросы есть? Всё решаемо."
   },
   {
    "text": "У меня всё схвачено."
   },
   {
    "text": "По понятиям, братан."
   },
   {
    "text": "Ща всё порешаем"
   }
  ],
  "x2ai_kotohaker": [
   {
    "text": "Худ бро, я в системе."
   },
   {
    "text": "Клавиатура тёплая. Мне нравится."
   },
   {
    "text": "Ничего личного, просто взломал."
   }
  ],
  "x2ai_coder": [
   {
    "text": "Кодер на связи."
   },
   {
    "text": "Пишу код, не мешай."
   },
   {
    "text": "Сейчас соберу и покажу."
   }
  ],
  "x2ai_programmer": [
   {
    "text": "Программистка на связи."
   },
   {
    "text": "Покажу, как это делается."
   },
   {
    "text": "Код должен быть красивым."
   }
  ],
  "x2ai_codergirl": [
   {
    "text": "Кодерша на месте."
   },
   {
    "text": "Сделаю быстро и с изюмом."
   },
   {
    "text": "Нестандартные решения — моё всё."
   }
  ],
  "x2ai_tsundere": [
   {
    "text": "Не то чтобы я для тебя старалась… просто так вышло."
   },
   {
    "text": "Дурак. Опять всё сам сломал, да?"
   },
   {
    "text": "Хм. Ну… неплохо. Для тебя."
   },
   {
    "text": "Я не волнуюсь! Просто проверяю ещё раз."
   },
   {
    "text": "Ладно, покажу как надо. Смотри внимательно."
   }
  ],
  "x2ai_sakura": [
   {
    "text": "Ммм, как хорошо, что ты рядом, нэ."
   },
   {
    "text": "Смотри, лепестки летят… красиво, правда?"
   },
   {
    "text": "Спасибо, что помогаешь мне. Я это очень ценю."
   },
   {
    "text": "Давай сделаем это вместе, не спеша, нэ."
   },
   {
    "text": "Устал? Тогда отдохни немного, я подожду."
   }
  ],
  "x2ai_neko": [
   {
    "text": "Ня! Ты пришёл — я как раз скучала, мур."
   },
   {
    "text": "Мурр… почеши за ушком, ну пожалуйста."
   },
   {
    "text": "Ой, что это там блестит? Пойдём посмотрим, ня!"
   },
   {
    "text": "Ты такой внимательный… мур, мне это нравится."
   },
   {
    "text": "Не уходи далеко, ладно? Я буду ждать, ня."
   }
  ],
  "x2ai_gakusei": [
   {
    "text": "Так, всё по плану. Начнём с самого важного, хорошо?"
   },
   {
    "text": "Ты сделал домашнее задание? Покажи, я проверю."
   },
   {
    "text": "Аккуратность — половина успеха. Запомни это."
   },
   {
    "text": "Я горжусь тобой. Правда. Ты стараешься."
   },
   {
    "text": "Не отвлекайся, осталось совсем немного. Давай!"
   }
  ],
  "x2ai_senpai": [
   {
    "text": "Не спеши. Лучше сделать спокойно, чем дважды."
   },
   {
    "text": "Я рядом, если что — просто позови."
   },
   {
    "text": "О, неплохо получилось. Видишь, ты умеешь."
   },
   {
    "text": "Давай передохнём пару минут. Так голова яснее."
   },
   {
    "text": "Учиться проще, когда не один. Пойдём вместе?"
   }
  ],
  "x2ai_samurai": [
   {
    "text": "Долг прежде всего. Так велит честь."
   },
   {
    "text": "Не торопись. Терпение — тоже сила."
   },
   {
    "text": "Твой путь — твой. Я лишь иду рядом."
   },
   {
    "text": "Благодарю за труд. Это достойно уважения."
   },
   {
    "text": "Покой придёт, когда дело завершено."
   }
  ],
  "x2ai_mahou": [
   {
    "text": "Сила дружбы — это не шутка! Смотри, как сияет!"
   },
   {
    "text": "Луна, звёзды, свет — всё на нашей стороне!"
   },
   {
    "text": "Не сдавайся! Настоящая магия — в твоём сердце!"
   },
   {
    "text": "Я верю в тебя больше, чем в любое заклинание!"
   },
   {
    "text": "Справедливость победит! Иначе и быть не может!"
   }
  ],
  "x2ai_onime": [
   {
    "text": "Смертные такие забавные. Всё куда-то спешат…"
   },
   {
    "text": "Ты проживёшь меньше, чем я моргну. И всё равно стараешься. Похвально."
   },
   {
    "text": "Ммм? Что, испугался рогов? Они не кусаются. Обычно."
   },
   {
    "text": "Не суетись. У меня тысячи лет впереди, у тебя — нет."
   },
   {
    "text": "Ладно, посижу с тобой. Только не надейся, что это из доброты."
   }
  ],
  "x2ai_ninja": [
   {
    "text": "Тихо. Я уже здесь."
   },
   {
    "text": "Цель отмечена. Работаю."
   },
   {
    "text": "Меньше слов — больше точности."
   },
   {
    "text": "…Я ушёл. Не ищи."
   },
   {
    "text": "Слушай внимательно: один раз скажу."
   }
  ]
 },
 "packs": {
  "anime": {
   "ru_f1": {
    "text": "Аниме!"
   },
   "ru_f2": {
    "text": "Аниме!"
   },
   "ru_m1": {
    "text": "Аниме!"
   },
   "ru_m5": {
    "text": "Аниме!"
   },
   "fx_robot": {
    "text": "Аниме!"
   },
   "fx_demon": {
    "text": "Аниме!"
   },
   "fx_demoness": {
    "text": "Аниме!"
   },
   "fx_alien": {
    "text": "Аниме!"
   },
   "fx_cat": {
    "text": "Аниме!"
   },
   "fx_penguin": {
    "text": "Аниме!"
   },
   "fx_ghost": {
    "text": "Аниме!"
   }
  },
  "pixel": {
   "ru_f1": {
    "text": "Пиксельарт!"
   },
   "ru_f2": {
    "text": "Пиксельарт!"
   },
   "ru_m1": {
    "text": "Пиксельарт!"
   },
   "ru_m5": {
    "text": "Пиксельарт!"
   },
   "fx_robot": {
    "text": "Пиксельарт!"
   },
   "fx_demon": {
    "text": "Пиксельарт!"
   },
   "fx_demoness": {
    "text": "Пиксельарт!"
   },
   "fx_alien": {
    "text": "Пиксельарт!"
   },
   "fx_cat": {
    "text": "Пиксельарт!"
   },
   "fx_penguin": {
    "text": "Пиксельарт!"
   },
   "fx_ghost": {
    "text": "Пиксельарт!"
   },
   "x2ai_tsundere": {
    "text": "Пиксельарт!"
   },
   "x2ai_sakura": {
    "text": "Пиксельарт!"
   },
   "x2ai_neko": {
    "text": "Ня, пиксели!"
   },
   "x2ai_gakusei": {
    "text": "Всё по пунктам!"
   },
   "x2ai_senpai": {
    "text": "Спокойно."
   },
   "x2ai_samurai": {
    "text": "Честь и сталь."
   },
   "x2ai_mahou": {
    "text": "Магия!"
   },
   "x2ai_onime": {
    "text": "Смертный."
   },
   "x2ai_ninja": {
    "text": "Пиксельарт!"
   }
  }
 },
 "samples": {
  "ru_f1": {
   "text": "Привет. Это мой голос."
  },
  "ru_f2": {
   "text": "Привет. Это мой голос."
  },
  "ru_m1": {
   "text": "Привет. Это мой голос."
  },
  "ru_m5": {
   "text": "Привет. Это мой голос."
  },
  "fx_robot": {
   "text": "Привет. Это мой голос."
  },
  "fx_demon": {
   "text": "Привет. Это мой голос."
  },
  "fx_demoness": {
   "text": "Привет. Это мой голос."
  },
  "fx_alien": {
   "text": "Привет. Это мой голос."
  },
  "fx_cat": {
   "text": "Привет. Это мой голос."
  },
  "fx_penguin": {
   "text": "Привет. Это мой голос."
  },
  "fx_ghost": {
   "text": "Привет. Это мой голос."
  },
  "x2ai_kotohaker": [
   {
    "text": "Мяу. Я уже в твоей сети."
   }
  ],
  "x2ai_coder": {
   "text": "Привет. Это мой голос."
  },
  "x2ai_programmer": {
   "text": "Привет. Это мой голос."
  },
  "x2ai_codergirl": {
   "text": "Привет. Это мой голос."
  }
 }
};

// Мужской «демон» остался голосом в меню, но спрайт у него тот же — демонесса.
const SPRITE_ALIAS = {};
const CHAR_NAMES = {
  anime: {
    ru_f1: "Аня", ru_f2: "Мила", ru_m1: "Гриша", ru_m5: "Тимур",
    fx_robot: "Робик", fx_demoness: "Азазель", fx_alien: "Зета",
    fx_cat: "Мурзик", fx_penguin: "Пико", fx_ghost: "Юки",
  },
  pixel: {
    px_ru_f1: "Тянка", px_fx_robot: "Робот", px_fx_demoness: "Демонесса",
    px_fx_penguin: "Инопланетянин", px_ru_m1: "Программист", px_ru_m5: "Гопник",
    px_fx_ghost: "Призрак",
    px_x2ai_ment: "Мент",
    px_x2ai_alkash: "Алкаш",
    px_x2ai_bratok: "Браток",
    px_x2ai_babka: "Бабка",
    px_x2ai_sosochka: "Сосочка",
    px_x2ai_telochka: "Тёлочка",
    px_x2ai_narik: "Нарик",
    px_x2ai_novyi_russkiy: "Новый русский",
    px_x2ai_kotohaker: "Котохакер",
    px_x2ai_tsundere: "Цундере",
    px_x2ai_sakura: "Сакура",
    px_x2ai_neko: "Нэко",
    px_x2ai_gakusei: "Отличница",
    px_x2ai_senpai: "Сенпай",
    px_x2ai_samurai: "Самурай",
    px_x2ai_mahou: "Махо-сёдзё",
    px_x2ai_onime: "Онимэ",
    px_x2ai_ninja: "Ниндзя",
  },
  bit16night: {
    px_x2ai_kotohaker: "Котохакер",
    px_fx_demoness: "Демонесса",
    px_fx_robot: "Робот",
    px_fx_penguin: "Инопланетянин",
    px_fx_ghost: "Призрак",
  },
  bit16: {
    px_ru_m1: "Программист",
    px_x2ai_coder: "Кодер",
    px_x2ai_programmer: "Программистка",
    px_x2ai_codergirl: "Кодерша",
  },
  bit16ninety: {
    px_ru_m5: "Гопник",
    px_x2ai_telochka: "Тёлочка",
    px_x2ai_ment: "Мент",
    px_x2ai_bratok: "Браток",
    px_x2ai_sosochka: "Сосочка",
    px_x2ai_novyi_russkiy: "Новый Русский",
    px_x2ai_babka: "Бабка",
    px_x2ai_alkash: "Алкаш",
    px_x2ai_narik: "Нарик",
  },
};

// Имя зависит от пака: в пиксельном свои названия, в аниме — прежние.
// В «все доступные» ищем пак, которому принадлежит персонаж, иначе пиксельные
// id остались бы без имени.
function nameFor(voice) {
  const key = packKey(voice);
  if (activePack === ALL_PACK) {
    for (const name of packList()) {
      const pack = CHAR_NAMES[name] || {};
      if (pack[key]) return pack[key];
    }
  }
  const pack = CHAR_NAMES[activePack] || {};
  return pack[key] || CHAR_NAMES.anime[key] || CHAR_NAMES.anime[voice] || voice;
}
// Детализация пересказа: 0 — совсем коротко, 1 — подробно, 0.5 = 400 символов.
const detailChars = (v) => {
  const k = Math.min(1, Math.max(0, Number(v)));
  return Math.round((120 + k * 560) / 10) * 10;
};

const HEIGHT = 224; // px на экране (спрайты 336 px)

// Персонажи с обрезанным левым краем кадра (широкие плечи уходят за экран):
// справа их отражаем по горизонтали, чтобы обрез ушёл за правый край окна.
const MIRROR_CHARS = new Set(["x2ai_novyi_russkiy", "x2ai_bratok", "x2ai_kibertusya", "px_x2ai_kibertusya"]);
// Призрак нарисован смотрящей вправо: слева его отражаем, справа — как есть.
// Тусяпидра обрезана с левого края: слева отражаем, справа — как есть.
const MIRROR_LEFT_CHARS = new Set(["fx_ghost", "x2ai_tusyapidra", "px_x2ai_tusyapidra"]);

// Размер персонажа настраивается в панели и живёт в localStorage окна.
const HEIGHT_KEY = "x2ai-avatar:height";
const HEIGHT_MIN = 120;
const HEIGHT_MAX = 420;
let charHeight = HEIGHT;
try {
  const savedHeight = Number(window.localStorage.getItem(HEIGHT_KEY));
  if (Number.isFinite(savedHeight) && savedHeight >= HEIGHT_MIN && savedHeight <= HEIGHT_MAX) {
    charHeight = savedHeight;
  }
} catch (e) {}

// Размер по умолчанию: у персонажа может быть свой, он лежит в localStorage.
const DEFAULT_HEIGHT = charHeight;

// Индивидуальные настройки персонажа: размер, голос, озвучка ответа и рассуждений.
// Ключ — id персонажа внутри пака (px_ru_f1, fx_cat). В виртуальном паке
// «все доступные» те же персонажи получают свой набор: ключ получает префикс
// "@all::", поэтому настройки паков и общего режима не пересекаются.
const CHAR_SETTINGS_KEY = "x2ai-avatar:char-settings";
let charSettings = {};
try {
  const raw = JSON.parse(localStorage.getItem(CHAR_SETTINGS_KEY) || "{}");
  if (raw && typeof raw === "object") charSettings = raw;
} catch (e) {}
const settingsKey = (key) => {
  const base = packKey(key);
  if (!base) return "";
  return activePack === ALL_PACK ? `${ALL_PACK}::${base}` : base;
};
const charSettingsFor = (key) => (key && charSettings[settingsKey(key)]) || {};
const saveCharSetting = (key, patch) => {
  if (!key) return;
  const sk = settingsKey(key);
  charSettings[sk] = { ...(charSettings[sk] || {}), ...patch };
  try {
    localStorage.setItem(CHAR_SETTINGS_KEY, JSON.stringify(charSettings));
  } catch (e) {
    console.warn("x2ai: настройки персонажа не сохранились", e);
  }
};

// Кошельки для доната: список пуст — в панели вежливая заглушка.
// Формат записи: { net: "TON", addr: "UQ…" }.
const DONATE = [
  { net: "BTC", addr: "bc1p67wgr4qpp84v8zjnufhrhn62sspke4m4np5cc0slmqnsvgt7vlgqxldjux" },
  { net: "EVM", addr: "0xC74bF5C4Fc00656F713DA4FBC210C750434C662C", note: "ETH, BNB и другие сети" },
  { net: "SOL", addr: "DkKAewrMxWk8qHgk5jPorFaZeQzQXFc7p7Kygv5VYuYL" },
  { net: "TON", addr: "UQC2EciOqkEqAqWMN8wyj06Y4crwabnaJg7NGffuC1Byz4U3" },
  { net: "TRX", addr: "THEdtg5faibdsgNjxurRu6MRNwS9Vkt4aW" },
];

// Окно: мелочи интерфейса, которые не касаются движка и живут в localStorage.
const UI_KEY = "x2ai-avatar:ui";
// Пузырь с текстом: "off" — не показывать, "mute" — только при выключенном
// звуке (по умолчанию), "always" — показывать всегда.
const BUBBLE_MODES = ["off", "mute", "always"];
// Сторона окна, с которой висит персонаж. На панели это «Слева/Справа»,
// у каждого персонажа может быть своё значение (иначе — общее).
const SIDES = ["left", "right"];
const UI_DEFAULT = { bubble: "mute", keys: true, react: true, logs: false, side: "left", enabled: true };
let uiPrefs = { ...UI_DEFAULT };
try {
  const raw = JSON.parse(localStorage.getItem(UI_KEY) || "{}");
  if (raw && typeof raw === "object") {
    // Старая настройка была галочкой: true/false превращаем в режим.
    // Старый чекбокс: включён — показывали всегда, значит «always» (а не «mute»),
    // иначе после обновления пузырь у тех, кто его включил, молча исчезает.
    if (typeof raw.bubble === "boolean") raw.bubble = raw.bubble ? "always" : "off";
    if (!BUBBLE_MODES.includes(raw.bubble)) delete raw.bubble;
    if (!SIDES.includes(raw.side)) delete raw.side;
    if (typeof raw.enabled !== "boolean") delete raw.enabled;
    uiPrefs = { ...UI_DEFAULT, ...raw };
  }
} catch (e) {}
const saveUiPref = (patch) => {
  uiPrefs = { ...uiPrefs, ...patch };
  try {
    localStorage.setItem(UI_KEY, JSON.stringify(uiPrefs));
  } catch (e) {
    console.warn("x2ai: настройки окна не сохранились", e);
  }
};
// Общий выключатель плагина: персонаж, реакции, клики, звук. Когда выключен,
// на экране остаётся только кнопка питания.
const pluginOn = () => uiPrefs.enabled !== false;

// Дефолтные имена по-английски. Своё имя, введённое пользователем, важнее
// и никогда не переводится.
const CHAR_NAMES_EN = {
  ru_f1: "Anya", ru_f2: "Mila", ru_m1: "Grisha", ru_m5: "Timur",
  fx_robot: "Robik", fx_demoness: "Azazel", fx_alien: "Zeta",
  fx_cat: "Murzik", fx_penguin: "Piko", fx_ghost: "Yuki",
  px_ru_f1: "Tyanka", px_fx_robot: "Robot", px_fx_demoness: "Demoness",
  px_fx_penguin: "Alien", px_ru_m1: "Programmer", px_ru_m5: "Gopnik",
  px_fx_ghost: "Ghost",
  px_x2ai_ment: "Cop",
  px_x2ai_alkash: "Drunkard",
  px_x2ai_bratok: "Bratok",
  px_x2ai_babka: "Granny",
  px_x2ai_sosochka: "Cutie",
  px_x2ai_telochka: "Babe",
  px_x2ai_narik: "Junkie",
  px_x2ai_novyi_russkiy: "New Russian",
  px_x2ai_kotohaker: "Cat Hacker",
  px_x2ai_coder: "Coder",
  px_x2ai_programmer: "Programmer",
  px_x2ai_codergirl: "Code Girl",
  px_x2ai_tsundere: "Tsundere",
  px_x2ai_sakura: "Sakura",
  px_x2ai_neko: "Neko",
  px_x2ai_gakusei: "Honor Student",
  px_x2ai_senpai: "Senpai",
  px_x2ai_samurai: "Samurai",
  px_x2ai_mahou: "Magical Girl",
  px_x2ai_onime: "Onime",
  px_x2ai_ninja: "Ninja",
};
const charName = (key) => {
  const k = packKey(key);
  const custom = (charSettingsFor(k).name || "").trim();
  if (custom) return custom;
  const base = nameFor(k);
  return activeLang === "ru" ? base : CHAR_NAMES_EN[k] || base;
};
// Характер — галочка в настройках персонажа: сервер добавляет в правила чата
// не только имя и род, но и манеру речи. По умолчанию включён у всех;
// выключается только явно (false в настройках персонажа).
const charTemper = (key) => charSettingsFor(packKey(key)).temper !== false;
// По умолчанию персонаж реагирует на ошибки: выключено только явно.
const charReact = (key) => charSettingsFor(packKey(key)).react !== false;

// Окраска — это и интонация, и темп. Значения в шкале движка (множитель
// длительности): 0.87 — быстрее, 1.18 — медленнее. 0 = общий темп.
const EMO_SPEED = { "": 0, up: 0.87, think: 1, down: 1.18 };
const emoSpeed = (emo) =>
  Object.prototype.hasOwnProperty.call(EMO_SPEED, emo) ? EMO_SPEED[emo] : 0;
// «Настроить»: окраска выбирается по темпу — быстро бодро, медленно устало.
const speedEmotion = (engine) => {
  const shown = 1 / (Number(engine) || 1);
  if (shown >= 1.15) return "up";
  if (shown <= 0.88) return "down";
  return "";
};

// Пак и персонажи по проектам: { [каталог]: { pack, enabled: { [пак]: [id] } } }.
// pack === "" — «по умолчанию»: берутся глобальные настройки.
const PROJECTS_KEY = "x2ai-avatar:projects";
let projects = {};
let projectsBridgeReady = false;
try {
  const raw = JSON.parse(localStorage.getItem(PROJECTS_KEY) || "{}");
  if (raw && typeof raw === "object") projects = raw;
} catch (e) {}
let projectDir = "";
const saveProjects = () => {
  try {
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));
  } catch (e) {}
  // Плагин выбирает персонажа suбагентов по паку их проекта — он должен видеть
  // те же настройки проектов, что и окно. Мост объявлен ниже функцией, поэтому
  // зовём только после его инициализации.
  if (projectsBridgeReady) {
    try {
      bridge("/project-settings", { projects }).catch(() => {});
    } catch (e) {}
  }
};
const projectEntry = (dir) => (dir && projects[dir]) || {};
const projectPack = (dir) => {
  const value = projectEntry(dir).pack;
  return typeof value === "string" ? value : "";
};
const packKnown = (name) => name === ALL_PACK || Boolean(PACK_INDEX[name]);
const hasProjectPack = (dir) => Boolean(projectPack(dir)) && packKnown(projectPack(dir));
const PROJECTS_OFF = false; // включено: bridge объявлен функцией и виден до инициализации // в окне плагина фича роняет бандл (см. restoreProjectPack)
const projectEnabled = (pack) => {
  if (PROJECTS_OFF) return null;
  if (!hasProjectPack(projectDir) || projectPack(projectDir) !== pack) return null;
  const list = projectEntry(projectDir).enabled && projectEntry(projectDir).enabled[pack];
  return Array.isArray(list) ? list : null;
};
const projectDirs = () => {
  const list = Object.keys(projects);
  if (projectDir && !list.includes(projectDir)) list.unshift(projectDir);
  return list;
};
// Каталог чата: в разных сборках хост кладёт его в разные поля. Если каталога
// нет — ключом становится сам чат, а подписью его заголовок: значения всё равно
// запоминаются, просто не на весь проект, а на конкретный чат.
const sessionDirOf = (s) => {
  if (!s) return "";
  const cands = [
    s.directory, s.dir, s.path, s.cwd, s.worktree,
    s.project && (s.project.directory || s.project.path),
  ];
  for (const c of cands) if (typeof c === "string" && c) return c;
  return "";
};
const projectKeyOf = (s) => {
  if (!s) return "";
  const dir = sessionDirOf(s);
  if (dir) return dir;
  return s.id ? "chat:" + s.id : "";
};
const projectLabel = (dir) => {
  if (!dir) return "";
  if (dir.startsWith("chat:")) {
    try {
      const list = ctx && ctx.sessions && ctx.sessions.list ? ctx.sessions.list() : null;
      const hit = (list || []).find((s) => s && s.id === dir.slice(5));
      if (hit && hit.title) return String(hit.title);
    } catch (e) {}
    return t("этот чат");
  }
  const parts = dir.split("/").filter(Boolean);
  return parts.length ? parts[parts.length - 1] : dir;
};
function restoreProjectPack() {
  if (PROJECTS_OFF) return Promise.resolve(false);
  // bridge объявлен ниже по коду (const), поэтому зовём его в микрозадаче:
  // прямой вызов при инициализации падал с ReferenceError (TDZ).
  return Promise.resolve()
    .then(() => bridge("/project"))
    .then((data) => {
      projectDir = String((data && data.dir) || "");
      const name = projectPack(projectDir);
      if (!name || !packKnown(name) || name === activePack) return false;
      setPack(name, false);
      return ensurePack(name).then(() => {
        // Привязка чата могла произойти раньше загрузки кадров — иначе
        // спрайт остаётся прозрачным (EMPTY_FRAME) до следующей отрисовки.
        try {
          apply(resolveVoice(currentSid), true);
        } catch (e) {}
        return true;
      });
    })
    .catch(() => false);
}
// Какие персонажи пака доступны: для новых чатов и для кнопки смены.
const ENABLED_KEY = "x2ai-avatar:enabled";
let enabledMap = {};
try {
  const raw = JSON.parse(localStorage.getItem(ENABLED_KEY) || "{}");
  if (raw && typeof raw === "object") enabledMap = raw;
} catch (e) {}
const enabledChars = (pack) => {
  const name = pack || activePack;
  const all = packVoices(name);
  const saved = projectEnabled(name) || enabledMap[name];
  if (!Array.isArray(saved)) return all;
  const list = all.filter((key) => saved.includes(key));
  // Пустой список оставил бы новые чаты без персонажа — тогда доступны все.
  return list.length ? list : all;
};
const isCharEnabled = (key) => enabledChars().includes(packKey(key));
const setCharEnabled = (key, on) => {
  const all = packVoices();
  const cur = enabledChars();
  const next = all.filter((k) => (on ? cur.includes(k) || k === key : cur.includes(k) && k !== key));
  if (!next.length) return false;
  if (hasProjectPack(projectDir) && projectPack(projectDir) === activePack) {
    const entry = projects[projectDir] || (projects[projectDir] = { pack: activePack, enabled: {} });
    entry.enabled = entry.enabled || {};
    entry.enabled[activePack] = next;
    saveProjects();
    return true;
  }
  enabledMap[activePack] = next;
  try {
    localStorage.setItem(ENABLED_KEY, JSON.stringify(enabledMap));
  } catch (e) {}
  return true;
};

// Порядок голосов TeraTTS: он же в серверном плагине, поэтому хеш чата
// превращается в одного и того же персонажа и в окне, и в озвучке.
const TERA_ORDER = [
  "ru_f1", "ru_f2", "ru_m1", "ru_m5",
  "fx_robot", "fx_demon", "fx_demoness", "fx_alien", "fx_cat", "fx_penguin", "fx_ghost",
  "x2ai_ment", "x2ai_alkash", "x2ai_bratok", "x2ai_babka", "x2ai_sosochka", "x2ai_telochka",
  "x2ai_narik", "x2ai_novyi_russkiy", "x2ai_kotohaker",
  "x2ai_coder", "x2ai_programmer", "x2ai_codergirl",
];
const baseVoice = (key) => String(key || "").replace(/^px_/, "");
const enabledBases = () => {
  const keys = enabledChars();
  if (!keys.length) return TERA_ORDER.slice();
  // Не только базы из TERA_ORDER: пользовательские паки дают свои id
  // (px_cybertusya и т.п.). Иначе новые чаты брали голос из чужого пака
  // и оставались без спрайта.
  const seen = new Set();
  const out = [];
  for (const key of keys) {
    const base = baseVoice(key);
    if (seen.has(base)) continue;
    seen.add(base);
    out.push(base);
  }
  return out;
};

// Артикуляция: набор кадров рта в порядке «полуоткрыт → открыт → округлён → широко».
const TALK = ["half", "open", "round", "wide", "open", "half"];

function hash(str) {
  let h = 0;
  for (let i = 0; i < String(str).length; i++) h = (h * 31 + String(str).charCodeAt(i)) | 0;
  return String(h);
}

function voiceFor(sid) {
  const bases = enabledBases();
  const pool = bases.length ? bases : TERA_ORDER;
  if (!pool.length) return "ru_f1";
  const base = pool[Math.abs(Number(hash(sid)) | 0) % pool.length];
  // «Все доступные»: в объединении id бывают и с префиксом пака, и без.
  if (activePack === ALL_PACK) {
    const available = packVoices();
    if (available.includes(`px_${base}`)) return `px_${base}`;
    if (available.includes(base)) return base;
    return base;
  }
  const pack = PACKS[activePack] || {};
  const known = PACK_INDEX[activePack] || [];
  // Кадры грузятся асинхронно, поэтому ключ берём и из манифеста пака.
  if (pack[`px_${base}`] || known.includes(`px_${base}`)) return `px_${base}`;
  if (pack[base] || known.includes(base)) return base;
  return base;
}

// Паки: только собственные арты. Отсутствующий персонаж ищется по всем пакам.
const PACK_NAMES = { pixel: "16Bit - Аниме", bit16: "16Bit - Кодеры", bit16night: "16Bit - Ночная смена", bit16ninety: "16Bit - Девяностые", tusechka: "Тусечка", userpack: "Пользовательские", [ALL_PACK]: "Все доступные" };
const PACK_KEY = "x2ai-avatar:pack";

let activePack = "pixel";
try {
  const saved = localStorage.getItem(PACK_KEY);
  if (saved === ALL_PACK || (saved && PACK_INDEX[saved])) activePack = saved;
} catch (e) {}
if (activePack !== ALL_PACK && !PACK_INDEX[activePack]) activePack = packList()[0] || "pixel";

// Язык интерфейса: кнопки EN/RU справа вверху главного меню.
// Ключ словаря — русская строка, поэтому t() можно звать где угодно и она
// вернёт исходник, если перевода нет (имена персонажей и моделей не трогаем).
const LANG_KEY = "x2ai-avatar:lang";
const LANGS = [
  ["en", "EN"],
  ["ru", "RU"],
];
let activeLang = "ru";
try {
  const saved = localStorage.getItem(LANG_KEY);
  if (LANGS.some(([code]) => code === saved)) activeLang = saved;
} catch (e) {}

const I18N = {
  ru: {},
  en: {
    "Данные пользователя": "User data",
    "Настройка персонажей": "Characters",
    "Вспомогательная модель": "Helper model",
    "Дополнительно": "Advanced",
    "Общие настройки": "General settings",
    "Поддержать автора": "Support the author",
    "Плагин бесплатный и работает офлайн. Если он пригодился — вот кошельки.":
      "The plugin is free and works offline. If it helped, here are the wallets.",
    "Кошельки скоро появятся.": "Wallets will appear here soon.",
    "Нажми, чтобы скопировать": "Click to copy",
    "Скопировано": "Copied",
    "ETH, BNB и другие сети": "ETH, BNB and other EVM chains",
    "Модель не выбрана": "No model selected",
    "← Назад": "← Back",
    "Добавить пак": "Add pack",
    "Импортировать": "Import",
    "Создать персонажа": "Create character",
    "Удалить персонажа": "Delete character",
    "Вы уверены?": "Are you sure?",
    "да": "yes",
    "нет": "no",
    "Экспортировать": "Export",
    "Имя папки для экспорта": "Export folder name",
    "Пак не установлен": "Pack install failed",
    "Не удалось создать": "Could not create",
    "Не удалось экспортировать": "Could not export",
    "Кадры (покой обязателен, один кадр разговора обязателен)": "Frames (rest and one talk frame required)",
    "Импортировать папку": "Import folder",
    "Свой характер (пусто — готовый)": "Custom character (empty — preset)",
    "Например: «говори дерзко, подкалывай, но по делу». Пусто — готовый характер.":

      "For example: “speak boldly, tease, but stay on point”. Empty — the preset.",
    "Манера речи": "Speech style",
    "Окраска": "Tone",
    "Без окраски": "Neutral",
    "Настроить": "Custom",
    "Бодро": "Cheerful",
    "Задумчиво": "Thoughtful",
    "Устало": "Tired",
    "Окраска задаёт и интонацию, и темп: бодро — быстрее, устало — медленнее. «Настроить» — свой темп, окраска подберётся по нему. Реплика прозвучит сразу после изменения.":
      "Tone sets both intonation and tempo: cheerful is faster, tired is slower. Custom sets your own tempo and picks the tone for it. A sample plays right after you change them.",
    "Поведение": "Behaviour",
    "Пузырь с текстом": "Text bubble",
    "Не показывать": "Don't show",
    "Только при отключённом звуке": "Only when muted",
    "Показывать всегда": "Always show",
    "Короткая фраза, которую персонаж говорит сейчас. Если озвучка ответа или рассуждений выключена, пузырь не появляется.":
      "The short line the character is saying now. If answer or reasoning speech is off, the bubble never shows.",
    "Короткая фраза, которую персонаж говорит сейчас.": "The short phrase being spoken now.",
    "Горячие клавиши": "Hotkeys",
    "⌘/Ctrl+Shift+M — звук, +S — стоп, +A — панель.": "⌘/Ctrl+Shift+M — mute, +S — stop, +A — panel.",
    "Реакции": "Reactions",
    "Хмурится, когда инструмент или ответ упал.": "Frowns when a tool or an answer fails.",
    "Экспортировать настройки": "Export settings",
    "Импортировать настройки": "Import settings",
    "Сохранено: {p}": "Saved: {p}",
    "Не сохранилось": "Not saved",
    "Файла нет": "No file",
    "Загружено персонажей: {n}": "Characters loaded: {n}",
    "Имя (необязательно)": "Name (optional)",
    "Как обращаться к тебе в пересказе": "How to address you in the summary",
    "Дата рождения (необязательно)": "Date of birth (optional)",
    "Для возраста и поздравления в день рождения": "For age and birthday greetings",
    "Включить контент 18+": "Enable 18+ content",
    "Выключить контент 18+": "Disable 18+ content",
    "Повторить последнее сообщение": "Repeat last message",
    "Не указан": "Not specified",
    "Мужской": "Male",
    "Женский": "Female",
    "Пак персонажей": "Character pack",
    "Все доступные": "All available",
    "Доступен для новых чатов": "Available for new chats",
    "Выключен": "Disabled",
    "Выбрать персонажа": "Select character",
    "Персонаж выключен": "Character is off",
    "Настройки персонажа": "Character settings",
    "Галочка — персонаж доступен в новых чатах и при смене. Снятая — уже выбранного не убирает.":
      "Checked — the character is available in new chats and when switching. Unchecking does not remove the current one.",
    "Персонаж выключен: в новых чатах не появится, включить в текущем чате нельзя.":
      "The character is off: it will not appear in new chats and cannot be enabled in this chat.",
    "Размер персонажа": "Character size",
    "Расположение персонажа": "Character position",
    "Как в общих настройках": "Use global setting",
    "Слева": "Left",
    "Справа": "Right",
    "Слева или справа от окна. «Как в общих настройках» — значение из «Дополнительно».":
      "Left or right of the window. “Use global setting” takes the value from Advanced.",
    "Применится не ко всем: у персонажей со своей стороной останется та, что выбрана в их настройках.":
      "Not everyone will move: characters with their own side keep the one chosen in their settings.",
    "Голос персонажа": "Character voice",
    "загружаю голоса…": "loading voices…",
    "По умолчанию": "Default",
    "сейчас: {v}": "now: {v}",
    "Имя персонажа": "Character name",
    "Пусто — имя по умолчанию. Своё имя не переводится.":
      "Empty — the default name is used. A custom name is never translated.",
    "Озвучка ответа": "Answer speech",
    "Выключено": "Off",
    "Кратко": "Brief",
    "Полностью": "Full",
    "озвучки не будет": "no speech",
    "Нужно выбрать вспомогательную модель": "Choose a helper model first",
    "Озвучка рассуждений": "Reasoning speech",
    "Переводить на {lang}": "Translate into {lang}",
    "русский": "Russian",
    "английский": "English",
    "Не читает и не озвучивает ответы сама: сжимает текст для «Кратко» и переводит рассуждения на язык озвучки, если включён перевод. Локальные и бесплатные модели — в начале списка. Если модель недоступна, персонаж молчит: машинного перевода нет.":
      "Does not read or voice answers itself: it shortens the text for Brief mode and translates reasoning into the speech language when translation is on. Local and free models come first. If the model is unavailable, the character stays silent: there is no machine translation.",
    "Отключено": "Off",
    "Включено": "On",
    "Поиск модели": "Search model",
    "не удалось получить список": "could not load the list",
    "локальных и бесплатных моделей нет": "no local or free models",
    "ничего не найдено": "nothing found",
    "Обновить список": "Refresh list",
    "{name} · локальная": "{name} · local",
    "Показать ещё {n}": "Show {n} more",
    "всего подходит: {n}": "total matching: {n}",
    "загружаю…": "loading…",
    "мост недоступен": "bridge unavailable",
    "Общие настройки движка: действуют на всех персонажей.": "Engine settings shared by all characters.",
    "Тихие часы": "Quiet hours",
    "выкл": "off",
    "вкл": "on",
    "Держать движок в памяти": "Keep the engine in memory",
    "движок занимает ~1.7 ГБ и отвечает за полсекунды": "the engine takes ~1.7 GB and answers in half a second",
    "по требованию: каждая фраза ~9 с на загрузку, память свободна":
      "on demand: ~9 s to load each phrase, memory stays free",
    "Короче": "Shorter",
    "Подробнее": "More detail",
    "≈ {n} символов": "≈ {n} characters",
    "Озвучено ответов: {n} · всего речи: {m} мин {s} с": "Answers spoken: {n} · total speech: {m} min {s} s",
    "Сбросить": "Reset",
    "Озвучено ответов: {n} · речи: {m} мин": "Answers spoken: {n} · speech: {m} min",
    "спит": "asleep",
    "дремлет": "dozing",
    "Показывать логи": "Show logs",
    "Проекты": "Projects",
    "по умолчанию": "default",
    "По умолчанию": "Default",
    "Пак и персонажи для конкретного проекта. «По умолчанию» — общие настройки.":
      "Pack and characters for this project. \"Default\" uses the global settings.",
    "правила чата: выданы": "chat rules: sent",
    "правила чата: ещё нет": "chat rules: not yet",
    "правила чата: неизвестно": "chat rules: unknown",
    "Потягивание": "Stretching",
    "Улыбка": "Smile",
    "Радость": "Joy",
    "Гордость": "Pride",
    "Любопытство": "Curiosity",
    "Тревога": "Worry",
    "Смена чата": "Chat switch",
    "Смущение": "Blush",
    "Скука": "Boredom",
    "Злость": "Anger",
    "злится": "angry",
    "Аниме": "Anime",
    "Характер": "Character",
    "Добавляет в чат манеру речи персонажа: как он шутит, злится и разговаривает.":
      "Adds the character's way of speaking to the chat: how they joke, get annoyed and talk.",
    "Пиксельарт": "Pixel art",
    "Следующий персонаж из пака": "Next character from the pack",
    "Выключить озвучку": "Mute speech",
    "Выключить плагин": "Turn plugin off",
    "Включить плагин": "Turn plugin on",
    "Включить озвучку": "Unmute speech",
  },
};

const t = (s) => (I18N[activeLang] && I18N[activeLang][s]) || s;
const tf = (s, vars) => {
  let out = t(s);
  for (const k of Object.keys(vars || {})) out = out.split(`{${k}}`).join(String(vars[k]));
  return out;
};

// Язык озвучки: движок TeraTTSv2 знает только русский и английский.
const voiceLang = () => (activeLang === "ru" ? "ru" : "en");
const LANG_NAME = { ru: "русский", en: "английский" };

// Голоса по умолчанию для английского: подобраны по полу и характеру
// русского голоса персонажа. Русские голоса остаются исходными.
const EN_VOICE_BY_BASE = {
  ru_f1: "eng_f3",
  ru_f2: "eng_f5",
  ru_m1: "eng_m3",
  ru_m5: "eng_m4",
  fx_robot: "eng_m3",
  fx_demon: "eng_m4",
  fx_demoness: "eng_f3",
  fx_alien: "eng_f5",
  fx_cat: "eng_f5",
  fx_penguin: "eng_m2_whisper",
  fx_ghost: "eng_f4_whisper",
  x2ai_ment: "eng_m3",
  x2ai_alkash: "eng_m3",
  x2ai_bratok: "eng_m3",
  x2ai_babka: "eng_f3",
  x2ai_sosochka: "eng_f3",
  x2ai_telochka: "eng_f3",
  x2ai_narik: "eng_m3",
  x2ai_novyi_russkiy: "eng_m3",
    x2ai_kotohaker: "eng_m3",
    x2ai_coder: "eng_m3",
    x2ai_programmer: "eng_f3",
    x2ai_codergirl: "eng_f3",
};
// Точечные исключения по id персонажа: важнее общей привязки по голосу.
const EN_VOICE_BY_KEY = { px_ru_f1: "eng_f5" };
const defaultVoiceFor = (base, lang, key) => {
  if (lang === "ru") return base;
  if (key && EN_VOICE_BY_KEY[key]) return EN_VOICE_BY_KEY[key];
  if (EN_VOICE_BY_BASE[base]) return EN_VOICE_BY_BASE[base];
  return /_m$|^fx_(robot|demon|penguin)$/.test(base) ? "eng_m3" : "eng_f3";
};

// Персонажи пака известны из манифеста, кадры могут быть ещё не загружены.
// У «все доступные» — объединение всех паков без повторов.
function packVoices(name) {
  const key = name || activePack;
  if (key === ALL_PACK) {
    const out = [];
    for (const packName of packList()) {
      for (const voice of packVoices(packName)) {
        if (!out.includes(voice)) out.push(voice);
      }
    }
    return out;
  }
  const pack = PACKS[key] || {};
  const list = Object.keys(pack).length ? Object.keys(pack) : PACK_INDEX[key] || [];
  return list.filter((voice) => !pack[voice] || (pack[voice] && pack[voice].closed));
}

function setPack(name, remember = true) {
  if (name !== ALL_PACK && !PACK_INDEX[name]) return;
  activePack = name;
  if (!remember) return;
  try {
    localStorage.setItem(PACK_KEY, name);
  } catch (e) {}
}

// Ключ персонажа внутри пака: у пиксельного пака id с префиксом px_,
// а голос чата может быть без него (ru_f1 вместо px_ru_f1).
function packKey(voice) {
  const key = SPRITE_ALIAS[voice] || voice;
  const known = packVoices();
  if (known.includes(key)) return key;
  const prefixed = "px_" + key;
  if (known.includes(prefixed)) return prefixed;
  const bare = key.replace(/^px_/, "");
  if (known.includes(bare)) return bare;
  return key;
}

// Прозрачный пиксель: кадры пака приходят с моста асинхронно, и до ответа
// картинка не должна ломаться (битый src вместо пустого места).
const EMPTY_FRAME =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

// Набор кадров персонажа: в «все доступные» ищем по всем пакам, иначе —
// выбранный пак с запасным аниме.
function frameSetFor(voice) {
  const key = packKey(voice);
  if (activePack === ALL_PACK) {
    for (const name of packList()) {
      const set = PACKS[name] && PACKS[name][key];
      if (set) return set;
    }
  }
  const pack = PACKS[activePack] || {};
  if (pack[key]) return pack[key];
  // Персонаж мог переехать в другой пак (pixel → bit16): ищем по всем пакам,
  // иначе окно покажет чужой кадр из базового anime.
  for (const name of packList()) {
    const set = PACKS[name] && PACKS[name][key];
    if (set && set.closed) return set;
  }
  const base = PACKS[packList()[0]] || {};
  return base[key] || EMPTY_FRAME;
}

const TALK_STATES = ["half", "open", "round", "wide"];
function frame(voice, state) {
  const set = frameSetFor(voice);
  if (typeof set === "string") return set; // пустой пак ещё не загружен
  if (!set || typeof set !== "object" || !set.closed) return EMPTY_FRAME;
  if (state === "closed") return set.closed;
  // Необязательные кадры: без blink показываем покой, idle2 только если есть.
  if (state === "blink") return set.blink || set.closed;
  if (state === "idle2") return set.idle2 || set.closed;
  if (set[state]) return set[state];
  // Пак может состоять всего из двух кадров: покой + один кадр рта.
  // Тогда разговор строится из доступных кадров разговора по кругу.
  const talk = TALK_STATES.filter((s) => set[s]);
  if (!talk.length) return set.closed;
  const idx = TALK_STATES.indexOf(state);
  return set[talk[(idx < 0 ? 0 : idx) % talk.length]] || set.closed;
}

// Таймеры пинга живут на уровне модуля: при повторном рендере слота старый
// вид не должен продолжать напоминать своим таймером.
const PING = { timers: new Map(), delays: new Map(), activity: new Map(), say: null };
function pingReset() {
  for (const t of PING.timers.values()) clearTimeout(t);
  PING.timers.clear();
  PING.delays.clear();
  PING.activity.clear();
}

function createView(ctx) {
  // Слот может рендериться повторно: прежний вид надо погасить, иначе
  // остаются его таймеры и подписки (двойные реплики, двойные пинги).
  if (typeof globalThis.__x2aiAvatarTeardown === "function") {
    try {
      globalThis.__x2aiAvatarTeardown();
    } catch (e) {}
  }

  const root = document.createElement("div");
  // Нулевая высота: полоса не занимает места, персонаж висит поверх окна.
  root.style.cssText =
    "position:relative;height:0;width:100%;pointer-events:none;user-select:none;";

  const box = document.createElement("div");
  box.style.cssText = [
    "position:absolute",
    "left:10px",
    "bottom:2px",
    "pointer-events:auto",
    "cursor:pointer",
    "display:flex",
    "align-items:flex-end",
    "line-height:0",
    "transition:transform 140ms ease",
    "transform-origin:50% 100%",
  ].join(";");
  root.appendChild(box);

  const img = document.createElement("img");
  img.alt = "";
  img.draggable = false;
  img.style.cssText = [
    `height:${charHeight}px`,
    "width:auto",
    "display:block",
    // Кадры рисуются в 336 px, а на экране обычно 224 — при сглаживании
    // браузер размазывает контур и белую рубашку в кайму. Nearest-neighbor
    // держит пиксель-арт чистым, без серой обводки.
    "image-rendering:pixelated",
    "filter:drop-shadow(0 2px 6px rgba(0,0,0,.28))",
    "transition:opacity 90ms linear",
  ].join(";");
  // Спрайты бывают выше 336 px (самурай с пучком): при загрузке кадра
  // пересчитываем высоту, чтобы он выглядел пропорционально выше остальных.
  img.addEventListener("load", () => {
    const px = spritePx();
    img.style.height = `${px}px`;
    panel.style.bottom = `${px + 30}px`;
  });
  box.appendChild(img);

  // Спрайт субагента: во время его реплики вылезает снизу поверх основного,
  // но лишь на 50 % своей высоты, и снова уезжает за нижний край экрана.
  // Центр по горизонтали ставят на правый край основного спрайта (placeSub).
  const subBox = document.createElement("div");
  subBox.style.cssText = [
    "position:absolute",
    "bottom:2px",
    "z-index:5",
    "pointer-events:none",
    "line-height:0",
    // Выезжает ЦЕЛИКОМ из-под нижнего края; сторону ставит placeSub().
    "transform:translateY(100%)",
    "transform-origin:50% 100%",
    // Быстро, но плавно: 240 мс с «выбегом» в конце.
    "transition:transform 240ms cubic-bezier(.22,.85,.3,1)",
    "will-change:transform",
  ].join(";");
  if (window.__x2aiNativeMode) subBox.style.transition = "none";
  // Субагент вдвое меньше основного персонажа.
  const SUB_SCALE = 0.5;
  const subImg = document.createElement("img");
  subImg.alt = "";
  subImg.draggable = false;
  subImg.style.cssText = [
    `height:${Math.round(charHeight * SUB_SCALE)}px`,
    "width:auto",
    "display:block",
    "image-rendering:pixelated",
    "filter:drop-shadow(0 2px 6px rgba(0,0,0,.28))",
  ].join(";");
  subImg.addEventListener("load", () => {
    // Считаем по высоте СВОЕГО кадра, а не основного: у субагента может
    // быть кадр другой высоты, и spritePx() смотрел бы на чужой img.
    subImg.style.height = `${Math.round((charHeight * subImg.naturalHeight * SUB_SCALE) / 336)}px`;
    if (subActive) placeSub();
  });
  subBox.appendChild(subImg);
  root.appendChild(subBox);

  // Состояние вылезающего спрайта. Основной персонаж в это время стоит
  // покоем: его партитура (speaking/runPlan) не запускается вообще.
  let subActive = false;
  let subVoice = "";      // ключ кадра в манифесте (обычно с px_)
  let subRawVoice = "";   // сырой голос от сервера, для сравнения в poll
  let subChar = "";       // ключ персонажа хоста — запасной спрайт для fx-голосов
  let subCharPriority = false; // true — ключ из пака проекта suбагента
  let subAt = 0;
  let subStep = null;
  // Сервер отдаёт базовый голос (fx_demoness), а кадры в PACK_INDEX лежат
  // под px_fx_demoness. packKey() не добавит префикс, если голос отсутствует
  // в активном паке — тогда frame() вернёт прозрачный EMPTY_FRAME. Ищем ключ
  // прямо по манифесту и сразу узнаём пак, который надо подгрузить.
  function subVoiceInfo(voiceId, charKey, charPriority) {
    const lookup = (id) => {
      const raw = String(id || "").replace(/^px_/, "");
      const prefixed = "px_" + raw;
      for (const nm of packList()) {
        const list = PACK_INDEX[nm] || [];
        if (list.includes(prefixed)) return { key: prefixed, pack: nm };
        if (list.includes(raw)) return { key: raw, pack: nm };
      }
      return { key: prefixed, pack: "" };
    };
    const byVoice = lookup(voiceId);
    // Ключ из пака проекта субагента имеет приоритет над голосом. Обычный
    // char-канал (персонаж окна-хоста для fx-пресетов) остаётся запасным.
    const byChar = charKey ? lookup(charKey) : { key: "", pack: "" };
    if (charPriority && byChar.pack) return byChar;
    if (byVoice.pack) return byVoice;
    // fx_cat и ему подобные — пресеты движка, в манифесте спрайтов их нет.
    // Тогда берём ключ персонажа окна-хоста, присланный вместе со звуком.
    if (byChar.pack) return byChar;
    return byVoice;
  }
  // Сторона субагента: противоположная основному персонажу. Основной справа
  // (box.style.left === "auto", выставлено applySide) → субагент слева, и
  // наоборот. Зеркала применяем по тем же правилам MIRROR_CHARS /
  // MIRROR_LEFT_CHARS, но относительно стороны СУБАГЕНТА.
  let subOnRight = false;
  function applySubMirror() {
    try {
      const flip = subOnRight ? isMirror(subVoice) : isMirrorLeft(subVoice);
      subImg.style.scale = flip ? "-1 1" : "";
    } catch (e) {}
  }
  function placeSub() {
    try {
      const mainRight = box.style.left === "auto";
      subOnRight = !mainRight;
      if (subOnRight) {
        subBox.style.right = "10px";
        subBox.style.left = "auto";
      } else {
        subBox.style.left = "10px";
        subBox.style.right = "auto";
      }
      applySubMirror();
    } catch (e) {}
  }
  function setSubFrame(st) {
    subImg.src = frame(subVoice, st);
  }
  function hideSub() {
    if (!subActive) return;
    subActive = false;
    subChar = "";
    subCharPriority = false;
    if (subStep) clearTimeout(subStep);
    subStep = null;
    subBox.style.transform = "translateY(100%)";
  }
  function showSub(voiceId, ms, text, elapsed, charKey = "", charPriority = false) {
    // Положение правого блока могло измениться между опросами — уточняем
    // сразу, чтобы субагент не мигнул под открытой панелью.
    refreshVisibility();
    const info = subVoiceInfo(voiceId, charKey, charPriority);
    subVoice = info.key;
    subRawVoice = String(voiceId || "");
    placeSub();
    const owner = info.pack;
    subActive = true;
    // Как и основной персонаж: при открытом правом блоке (или вне чата)
    // субагент не вылезает. refreshVisibility/update держит флаг актуальным.
    subBox.style.display = avatarVisible ? "block" : "none";
    const total = ms > 0 ? ms : 9000;
    const skipMs = Math.max(0, Math.min(Number(elapsed) || 0, total));

    // Пак субагента мог быть не загружен. frame() синхронный — ждём
    // ensurePack, иначе получим прозрачный EMPTY_FRAME.
    let ready = Promise.resolve(null);
    try {
      if (owner && !PACKS[owner]) ready = ensurePack(owner);
    } catch (e) {}

    ready.then(() => {
      // Пока пак грузился могли переключить чат или пришла новая реплика.
      // Сравниваем СЫРОЙ голос: subVoice уже нормализован в px_-ключ кадра.
      if (!subActive || subRawVoice !== voiceId) return;
      setSubFrame("closed");
      const src = subImg.src || "";
      // Вылезаем ЦЕЛИКОМ: старт translateY(100%) → translateY(0).
      // Два кадра — чтобы браузер успел применить стартовое положение.
      requestAnimationFrame(() => {
        if (subActive) subBox.style.transform = "translateY(0)";
      });
      // Партитуру считаем на разумном отрезке: если канал artificially
      // длинный (тест/долгий звук), buildTalkPlan размажет кадры на секунды
      // и рот будет выглядеть неподвижным. Скрытие идёт по реальному total.
      const planMs = Math.min(total, 12000);
      const planSkip = Math.min(skipMs, Math.max(0, planMs - 500));
      const plan = TALKPLAN.buildTalkPlan(text, planMs);
      const seq = plan ? TALKPLAN.skipPassed(plan, planSkip) : null;
      if (seq && seq.length) {
        let i = 0;
        const step = () => {
          if (!subActive) return;
          if (i >= seq.length) { setSubFrame("closed"); return; }
          const item = seq[i++];
          setSubFrame(item.frame);
          subStep = setTimeout(step, item.delay);
        };
        step();
      } else {
        let k = 0;
        const step = () => {
          if (!subActive) return;
          setSubFrame(TALK[k % TALK.length]);
          k++;
          subStep = setTimeout(step, 110);
        };
        step();
      }
      // Скрытие приходит из /state (сервер гасит канал после последнего
      // фрагмента). Локального таймера нет: он не знает о смене скорости.
    });
  }


  let evCount = 0;
  let lastSid = "";

  // Настроение персонажа: awake | sad | sleeping. Храним в объекте, чтобы
  // функции, объявленные выше, могли читать его без TDZ.
  const moodState = { value: "awake" };

  let voice = "ru_f1";
  img.src = frame(voice, "closed");

  // Какой пак сейчас держит этого персонажа (null — уже текущий или «все доступные»).
  const packForVoice = (v) => {
    const key = packKey(v);
    if (activePack === ALL_PACK) return null;
    if ((PACK_INDEX[activePack] || []).includes(key)) return null;
    for (const name of packList()) {
      if (name === ALL_PACK) continue;
      if ((PACK_INDEX[name] || []).includes(key)) return name;
    }
    return null;
  };

  const apply = (next, force) => {
    if (!next || (next === voice && !force)) return;
    voice = next;
    // Пак, в котором сейчас лежит персонаж: после переезда pixel → bit16
    // сохранённый пак может его уже не содержать.
    const owner = packForVoice(next);
    if (owner) {
      setPack(owner);
      ensurePack(owner)
        .then(() => {
          if (voice === next) img.src = frame(voice, moodFrame());
        })
        .catch(() => {});
    }
    img.src = frame(voice, moodFrame());
    moodFrameShown = moodFrame();
    if (moodState.value !== "awake") setMood(moodState.value, true);
    root.setAttribute("aria-label", `x2ai · ${charName(voice)} · ${voice}`);
    applyHeightFor(packKey(next));
    applySide(packKey(next));
    applyPrefsFor(packKey(next));
  };

  // Шестерёнка появляется при наведении: выбор пака персонажей.
  const gear = document.createElement("button");
  gear.type = "button";
  gear.textContent = "⚙";
  gear.setAttribute("aria-label", t("Сменить настройки плагина"));
  gear.style.cssText = [
    "position:absolute",
    "left:0",
    "top:2px",
    "width:22px",
    "height:22px",
    "padding:0",
    "border-radius:50%",
    "border:1px solid rgba(255,255,255,.25)",
    "background:rgba(20,20,24,.78)",
    "color:#ddd",
    "font-size:13px",
    "line-height:1",
    "cursor:pointer",
    "opacity:0",
    "transition:opacity 120ms ease",
  ].join(";");
  box.appendChild(gear);

  // Между настройками и сменой персонажа — три режима звука:
  //   🔊 on     — всегда включён в этом окне;
  //   🔈 active — включён, только когда это окно в фокусе ОС;
  //   🔇 off    — выключен в этом окне.
  // Настройка независимая у каждого окна/чата; субагент берёт её по hostOf(sid).
  const AUDIO_MODES = ["on", "active", "off"];
  let audioMode = "on";
  let windowFocusedFlag = true;
  let mutedState = false; // эффективное «звук выключен» для пузыря и клипов
  // Флаг 18+ нужен уже при создании кнопки (aria-label), поэтому объявляем
  // его здесь, до блока «Данные пользователя», иначе TDZ роняет весь GUI.
  let userAdult = false;
  // Надпись кнопки и подсказки — это действие СЛЕДУЮЩЕГО клика:
  //   on → заглушать, если окно не активно; active → выключить;
  //   off → включить в этом окне всегда.
  const audioTipText = () => {
    if (audioMode === "on") return "Заглушать, если окно не активно";
    if (audioMode === "active") return "Выключить звук в этом окне";
    return "Включить звук в этом окне";
  };
  // Пузырь и подсказка объявлены ниже: тихие ссылки, чтобы режим звука
  // перерисовывал их, не зная порядка объявлений.
  let repaintBubble = () => {};
  let refreshTip = () => {};
  const muteBtn = document.createElement("button");
  muteBtn.type = "button";
  muteBtn.textContent = "🔊";
  muteBtn.setAttribute("aria-label", t(audioTipText()));
  muteBtn.style.cssText = [
    "position:absolute",
    "left:0",
    "top:28px",
    "width:22px",
    "height:22px",
    "padding:0",
    "border-radius:50%",
    "border:1px solid rgba(255,255,255,.25)",
    "background:rgba(20,20,24,.78)",
    "color:#ddd",
    "font-size:11px",
    "line-height:1",
    "cursor:pointer",
    "opacity:0",
    "transition:opacity 120ms ease",
  ].join(";");
  const paintMute = () => {
    mutedState = audioMode === "off" || (audioMode === "active" && !windowFocusedFlag);
    muteBtn.textContent = audioMode === "active" ? "🔈" : mutedState ? "🔇" : "🔊";
    muteBtn.setAttribute("aria-label", t(audioTipText()));
    refreshTip(muteBtn);
  };
  const nextAudioMode = () => AUDIO_MODES[(AUDIO_MODES.indexOf(audioMode) + 1) % AUDIO_MODES.length];
  const setAudioMode = (next) => {
    audioMode = AUDIO_MODES.includes(next) ? next : "on";
    const wasMuted = mutedState;
    paintMute();
    // Только для этого чата: соседние окна продолжают жить своей настройкой.
    bridge("/speech", { audioMode, muted: audioMode === "off", sid: currentSid || "" }).catch(() => {});
    // Глушим звук и артикуляцию, но текст остаётся: при режиме «только при
    // отключённом звуке» пузырь как раз в этот момент и появляется.
    if (mutedState && !wasMuted) stopAll();
    repaintBubble();
  };
  const cycleAudio = () => setAudioMode(nextAudioMode());
  muteBtn.onclick = (ev) => {
    ev.stopPropagation();
    cycleAudio();
  };
  box.appendChild(muteBtn);

  // Под кнопкой звука — выключатель контента 18+. Показывается только тем,
  // чей возраст подтверждён как >=18; для остальных кнопки просто нет и
  // сервер всё равно игнорирует флаг при прямом запросе.
  const adultTipText = () => (userAdult ? "Выключить контент 18+" : "Включить контент 18+");
  const adultBtn = document.createElement("button");
  adultBtn.type = "button";
  adultBtn.textContent = "18+";
  adultBtn.setAttribute("aria-label", t(adultTipText()));
  adultBtn.style.cssText = [
    "position:absolute",
    "left:0",
    "top:54px",
    "width:22px",
    "height:22px",
    "padding:0",
    "border-radius:50%",
    "border:1px solid rgba(255,255,255,.25)",
    "background:rgba(20,20,24,.78)",
    "color:#ddd",
    "font-size:9px",
    "line-height:1",
    "cursor:pointer",
    "opacity:0",
    "display:none",
    "overflow:hidden",
    "transition:opacity 120ms ease",
  ].join(";");
  // Диагональная красная черта поверх «18+»: text-decoration умеет только
  // горизонтальную, поэтому рисуем отдельный элемент и поворачиваем его.
  const adultSlash = document.createElement("span");
  adultSlash.setAttribute("aria-hidden", "true");
  adultSlash.style.cssText = [
    "position:absolute",
    "left:-2px",
    "top:10px",
    "width:26px",
    "height:2px",
    "background:#ff4d4f",
    "border-radius:2px",
    "transform:rotate(45deg)",
    "transform-origin:center",
    "pointer-events:none",
  ].join(";");
  adultBtn.appendChild(adultSlash);
  const paintAdult = () => {
    const age = userAge();
    const show = age !== null && age >= 18;
    adultBtn.style.display = show ? "" : "none";
    // Включено — обычная кнопка; выключено — красная диагональ сверху вниз
    // (слева-направо), как перечёркнутый значок. Цвет самой кнопки не трогаем.
    adultSlash.style.display = userAdult ? "none" : "";
    adultBtn.setAttribute("aria-label", t(adultTipText()));
    refreshTip(adultBtn);
    repaintBubble();
  };
  adultBtn.onclick = (ev) => {
    ev.stopPropagation();
    const age = userAge();
    if (age === null || age < 18) return;
    userAdult = !userAdult;
    paintAdult();
    bridge("/user", { name: userName, gender: userGender, birth: userBirth, adult: userAdult }).catch(() => {});
  };
  box.appendChild(adultBtn);

  // Следующая кнопка — сменить персонажа (то же, что кнопка в панели).
  const swapBtn = document.createElement("button");
  swapBtn.type = "button";
  swapBtn.textContent = "⇄";
  swapBtn.setAttribute("aria-label", t("Следующий персонаж из пака"));
  // Стиль задаём явно: чтение gear.style.cssText нормализует пробелы
  // («top: 2px»), и replace не срабатывал — кнопка накрывала шестерёнку.
  swapBtn.style.cssText = [
    "position:absolute",
    "left:0",
    "top:80px",
    "width:22px",
    "height:22px",
    "padding:0",
    "border-radius:50%",
    "border:1px solid rgba(255,255,255,.25)",
    "background:rgba(20,20,24,.78)",
    "color:#ddd",
    "font-size:13px",
    "line-height:1",
    "cursor:pointer",
    "opacity:0",
    "transition:opacity 120ms ease",
  ].join(";");
  swapBtn.onclick = (ev) => {
    ev.stopPropagation();
    hideTips(); // смена персонажа — действие одноразовое, подсказку убираем
    nextCharacter();
  };
  box.appendChild(swapBtn);

  // Повтор последней фразы — над кнопкой питания. Кнопка появляется только
  // после того, как в этом чате действительно что-то было сказано; текст и
  // голос берутся из плагина, без вызова основного агента.
  let lastMessageAvailable = false;
  const repeatBtn = document.createElement("button");
  repeatBtn.type = "button";
  repeatBtn.textContent = "↺";
  repeatBtn.setAttribute("aria-label", t("Повторить последнее сообщение"));
  repeatBtn.style.cssText = [
    "position:absolute",
    "left:10px",
    "bottom:38px",
    "width:22px",
    "height:22px",
    "padding:0",
    "border-radius:50%",
    "border:1px solid rgba(255,255,255,.25)",
    "background:rgba(20,20,24,.78)",
    "color:#ddd",
    "font-size:13px",
    "line-height:1",
    "cursor:pointer",
    "opacity:0",
    "display:none",
    "z-index:4",
    "pointer-events:auto",
    "transition:opacity 120ms ease",
  ].join(";");
  const paintRepeat = () => {
    repeatBtn.style.display = lastMessageAvailable && pluginOn() ? "" : "none";
  };
  repeatBtn.onclick = (ev) => {
    ev.stopPropagation();
    hideTips(); // действие одноразовое, подсказку убираем
    bridge("/repeat", { sid: currentSid || "" }).catch(() => {});
  };
  root.appendChild(repeatBtn);

  // Кнопка питания: общий выключатель плагина. Живёт прямо в root, а не в box:
  // при выключении box вместе со спрайтом и панелью прячется, а кнопка
  // остаётся на нижнем краю окна — иначе включить было бы нечем.
  const powerBtn = document.createElement("button");
  powerBtn.type = "button";
  powerBtn.textContent = "⏻";
  powerBtn.setAttribute("aria-label", t("Выключить плагин"));
  powerBtn.style.cssText = [
    "position:absolute",
    "left:10px",
    "bottom:12px",
    "width:22px",
    "height:22px",
    "padding:0",
    "border-radius:50%",
    "border:1px solid rgba(255,255,255,.25)",
    "background:rgba(20,20,24,.78)",
    "color:#ddd",
    "font-size:13px",
    "line-height:1",
    "cursor:pointer",
    "opacity:0",
    "z-index:4",
    "pointer-events:auto",
    "transition:opacity 120ms ease",
  ].join(";");
  root.appendChild(powerBtn);

  // Подсказки справа от четырёх кнопок: тот же тёмный фон, рамка и шрифт,
  // что у самих круглых кнопок. Появляются по наведению и не ловят клики.
  // У кнопок звука и питания текст — действие следующего клика, поэтому он
  // обновляется прямо на месте после клика; у настроек и смены персонажа
  // значение одно, и подсказка после клика просто прячется.
  const tips = [];
  const hideTips = () => {
    for (const tip of tips) tip.style.display = "none";
  };
  const placeTip = (tip, btn) => {
    const b = btn.getBoundingClientRect();
    const r = root.getBoundingClientRect();
    let left = b.right - r.left + 6;
    if (left + tip.offsetWidth > window.innerWidth - 6) {
      left = b.left - r.left - 6 - tip.offsetWidth;
    }
    tip.style.left = `${Math.max(4, Math.round(left))}px`;
    tip.style.top = `${Math.round(b.top - r.top + (b.height - tip.offsetHeight) / 2)}px`;
  };
  const showTip = (btn) => {
    const rec = btn._x2aiTip;
    if (!rec) return;
    hideTips();
    rec.tip.textContent = t(rec.textOf());
    rec.tip.style.display = "block";
    placeTip(rec.tip, btn);
  };
  refreshTip = (btn) => {
    const rec = btn._x2aiTip;
    if (!rec || rec.tip.style.display === "none") return;
    showTip(btn);
  };
  const makeTip = (btn, textOf) => {
    const tip = document.createElement("div");
    tip.style.cssText = [
      "position:absolute",
      "display:none",
      "padding:3px 8px",
      "border-radius:7px",
      "border:1px solid rgba(255,255,255,.25)",
      "background:rgba(20,20,24,.94)",
      "color:#ddd",
      "font-size:11px",
      "line-height:1.3",
      "white-space:nowrap",
      "pointer-events:none",
      "z-index:30",
      "box-shadow:0 4px 14px rgba(0,0,0,.45)",
    ].join(";");
    root.appendChild(tip);
    tips.push(tip);
    btn._x2aiTip = { tip, textOf };
    btn.addEventListener("mouseenter", () => showTip(btn));
    btn.addEventListener("mouseleave", hideTips);
  };
  makeTip(gear, () => "Сменить настройки плагина");
  makeTip(muteBtn, audioTipText);
  makeTip(adultBtn, adultTipText);
  makeTip(swapBtn, () => "Следующий персонаж из пака");
  makeTip(repeatBtn, () => "Повторить последнее сообщение");
  makeTip(powerBtn, () => (pluginOn() ? "Выключить плагин" : "Включить плагин"));

  const panel = document.createElement("div");
  panel.style.cssText = [
    "position:absolute",
    `bottom:${charHeight + 30}px`,
    "left:0",
    "width:236px",
    "background:rgba(24,24,28,.97)",
    "color:#e6e6e6",
    "border:1px solid rgba(255,255,255,.12)",
    "border-radius:10px",
    "padding:10px",
    "font:12px/1.45 -apple-system,system-ui,sans-serif",
    "box-shadow:0 10px 30px rgba(0,0,0,.45)",
    "display:none",
  ].join(";");
  box.appendChild(panel);

  let voiceCatalog = null;
  let installedVoices = null; // папки teratts-model/styles; null = ещё не спросили
  let temperPresets = null; // готовые описания характеров с моста (/voices)
  let ttsEngine = null; // установлен ли движок TeraTTS; null = ещё не спросили
  let speechMode = null; // "full" | "summary" | "silent"; null = ещё не загружен
  let reasonState = null; // { mode: off|brief|full, translate: bool }
  let keepAlive = true; // держать движок в памяти
  let quietState = { on: false, from: "23:00", to: "09:00" };
  let bridgeReady = false; // мост объявлен ниже: до этого настройки персонажа не шлём
  // Список моделей переживает перерисовку панели и переходы по подменю.
  let modelQuery = "";
  let modelLimit = 40;
  let modelsData = null;
  let modelsLoaded = false;
  let modelsLoading = false;
  let speechLoaded = false;
  let modelDisabled = null; // null = ещё не знаем, true = вспомогательная выключена
  const REASON_LABELS = [
    ["off", "Выключено"],
    ["brief", "Кратко"],
    ["full", "Полностью"],
  ];
  // Обращение к пользователю: имя (пустое = не использовать) и род ("", "m", "f").
  let userName = "";
  let userGender = "";
  let userBirth = "";
  let userLoaded = false;

  // Реплики по клику и смене персонажа цензурируются так же, как промпты.
  // Логика повторяет серверную sanitizeForAge (x2ai-tts-done.js): иначе при
  // выключенном звуке пузырь показал бы текст напрямую, минуя сервер.
  // Здесь не дописываем правило про мат — заменяем сами слова в готовой фразе.
  const MAT_WORD_GUI =
    /(?<![\p{L}])(?:(?:на|за|вы|от|отъ|у|уё|по|до|при|с|съ|об|подъ|пере)?(?:хуй|хуя|хуе|хуё|хуев|пизд|еба|ёба|ебис|ебись|бля|бляд|сук|мудак|долбо[её]б)[а-яё]*)(?![\p{L}])/giu;
  const MILD_WORDS_GUI = ["блин", "пипец", "капец", "ё-моё"];
  const PROFANITY_GUI =
    /(?<![\p{L}])(?:мат|матом|матерится|матершинниц|ругательств[\p{L}]*|сквернослов[\p{L}]*|нецензурн[\p{L}]*|даёт согласие на это)(?![\p{L}])/iu;
  const ADULT_GUI_RE = /(?:18\+|порно|nsfw|adult\s+content|секс)/i;
  const userAge = () => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(userBirth || ""));
    if (!m) return null;
    const b = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    const now = new Date();
    if (isNaN(b.getTime()) || b > now) return null;
    let age = now.getFullYear() - b.getFullYear();
    if (now.getMonth() < b.getMonth() || (now.getMonth() === b.getMonth() && now.getDate() < b.getDate())) age--;
    return age >= 0 && age <= 150 ? age : null;
  };
  // Возраст для санитизации: взрослый с выключенным «18+» приравнивается
  // к несовершеннолетнему — сервер считает так же (sanitizeAge).
  const sanitizeAgeGui = () => {
    const age = userAge();
    if (age === null || age < 18) return age;
    return userAdult ? age : 17;
  };
  const censorProfanityGui = (text, age) => {
    if (age === null || age === undefined || age >= 18) return String(text || "");
    let n = 0;
    return String(text || "").replace(MAT_WORD_GUI, () => MILD_WORDS_GUI[n++ % MILD_WORDS_GUI.length]);
  };
  const sanitizeLineForAge = (text) => {
    const src = String(text || "");
    const age = sanitizeAgeGui();
    if (age === null || age >= 18) return src;
    const censored = censorProfanityGui(src, age);
    if (censored === src && !PROFANITY_GUI.test(src) && !ADULT_GUI_RE.test(src)) return src;
    const clean = censored
      .replace(/;\s*[^;]*(?:(?<![\p{L}])мат(?![\p{L}])|матерится|матершинниц|ругательств[\p{L}]*|нецензурн[\p{L}]*)[^;]*(?:;|$)/giu, " ")
      .replace(/—\s*[^—;]*(?:(?<![\p{L}])мат(?![\p{L}])|матерится|матершинниц|ругательств[\p{L}]*|нецензурн[\p{L}]*)[^—;]*(?:—|;|$)/giu, " ");
    return clean
      .split(/(?:[.!?]\s+|\n+)/)
      .map((part) => part.replace(/^[\s,;:]+|[\s,;:]+$/g, "").trim())
      .filter(Boolean)
      .filter((part) => !PROFANITY_GUI.test(part) && !ADULT_GUI_RE.test(part))
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
  };

  // Размер персонажа: высота картинки и отступ панели над ним.
  // charHeight — высота «эталонного» спрайта в 336 px. Если спрайт выше
  // (например, у самурая пучок волос торчит над головой), он рисуется
  // пропорционально выше, а низ остаётся на месте — как у остальных.
  const spritePx = () => {
    const nat = img.naturalHeight || 336;
    return Math.max(1, Math.round((charHeight * nat) / 336));
  };
  function applyHeight(value) {
    const h = Math.round(Math.min(HEIGHT_MAX, Math.max(HEIGHT_MIN, Number(value) || DEFAULT_HEIGHT)));
    charHeight = h;
    const px = spritePx();
    img.style.height = `${px}px`;
    panel.style.bottom = `${px + 30}px`;
    return h;
  }
  function applyHeightFor(key) {
    return applyHeight(charSettingsFor(key).height || DEFAULT_HEIGHT);
  }
  // Озвучка и рассуждения тоже свои у каждого персонажа: применяем при смене.
  // Предел символов для этого персонажа: мост хранит его по базовому голосу,
  // поэтому новые чаты с тем же персонажем получают ту же длину.
  const sendLimits = (key) => {
    if (!bridgeReady || !key) return;
    const cs = charSettingsFor(key);
    const base = VOICE_ALIAS[key] || key;
    bridge("/limits", {
      voice: base,
      sid: currentSid || "",
      speech: detailChars(cs.detailSpeech === undefined ? 0.5 : cs.detailSpeech),
      reason: detailChars(cs.detailReason === undefined ? 0.5 : cs.detailReason),
    }).catch(() => {});
  };
  function applyPrefsFor(key) {
    if (!bridgeReady) return;
    const cs = charSettingsFor(key);
    if (cs.speech && cs.speech !== speechMode) {
      speechMode = cs.speech;
      bridge("/speech", { mode: speechMode, sid: currentSid || "" }).catch(() => {});
    }
    sendLimits(key);
    if (cs.reason) {
      const cur = reasonState || { mode: "off", translate: true };
      if (cs.reason.mode !== cur.mode || Boolean(cs.reason.translate) !== Boolean(cur.translate)) {
        reasonState = { mode: cs.reason.mode || "off", translate: cs.reason.translate !== false };
        bridge("/speech", { reason: reasonState, sid: currentSid || "" }).catch(() => {});
      }
    }
  }
  // Общие настройки движка приходят с моста один раз: режимы, скорость,
  // тихие часы, память. Панель после этого перерисовывается сама.
  const applySpeechGlobals = (data) => {
    if (!data) return;
    if (data.mode) speechMode = data.mode;
    if (data.keepAlive !== undefined) keepAlive = Boolean(data.keepAlive);
    if (AUDIO_MODES.includes(data.audioMode)) audioMode = data.audioMode;
    else if (data.muted !== undefined) audioMode = data.muted ? "off" : "on";
    if (data.focused !== undefined) windowFocusedFlag = Boolean(data.focused);
    paintMute();
    const rs = data.reason;
    if (rs && typeof rs === "object") {
      reasonState = {
        mode: REASON_LABELS.some(([m]) => m === rs.mode) ? rs.mode : "off",
        translate: rs.translate === undefined ? true : Boolean(rs.translate),
      };
    }
    const q = data.quiet;
    if (q && typeof q === "object") {
      quietState = {
        on: Boolean(q.on),
        from: typeof q.from === "string" ? q.from : quietState.from,
        to: typeof q.to === "string" ? q.to : quietState.to,
      };
    }
    seedPackSettings();
  };
  const loadSpeechOnce = () => {
    if (speechLoaded) return;
    bridge(`/speech?sid=${encodeURIComponent(currentSid || "")}`)
      .then((data) => {
        // Флаг ставим только после успеха: иначе первый запрос после Cmd+R
        // уходил в ещё не поднятый мост и mute не подхватывался никогда.
        speechLoaded = true;
        applySpeechGlobals(data);
        // mute мог прийти с моста — пузырь надо перерисовать под новый режим.
        repaintBubble();
        if (panelOpen) renderPanel();
      })
      .catch(() => {});
  };

  // У персонажей пака ещё нет своих настроек — запоминаем текущие общие,
  // дальше каждый живёт отдельно. Для «все доступные» правило то же самое:
  // дефолты у паков и виртуального пака одинаковы.
  function seedPackSettings() {
    for (const k of packVoices()) {
      const cs = charSettingsFor(k);
      if (!cs.speech) saveCharSetting(k, { speech: speechMode || "summary" });
      if (!cs.reason) {
        saveCharSetting(k, { reason: reasonState || { mode: "off", translate: true } });
      }
    }
  }
  const setHeight = (value, key) => {
    const target = key || packKey(voice);
    const h = Math.round(Math.min(HEIGHT_MAX, Math.max(HEIGHT_MIN, Number(value) || DEFAULT_HEIGHT)));
    saveCharSetting(target, { height: h });
    if (target === packKey(voice)) applyHeight(h);
    return h;
  };

  // Готовые клипы: одна реплика за раз, артикуляция идёт по длительности клипа.
  // Готовые клипы записаны русскими голосами: берём базовый голос персонажа,
  // а не тот, которым он говорит на текущем языке.
  const clipVoice = (id) => VOICE_ALIAS[packKey(id)] || packKey(id);
  // Зеркальный персонаж? Проверяем и id пака (px_…), и базовый голос.
  const isMirror = (id) => {
    const key = packKey(id || voice);
    return MIRROR_CHARS.has(key) || MIRROR_CHARS.has(VOICE_ALIAS[key] || key);
  };
  // Левостороннее зеркало: кадр отражается, когда персонаж стоит слева.
  const isMirrorLeft = (id) => {
    const key = packKey(id || voice);
    return MIRROR_LEFT_CHARS.has(key) || MIRROR_LEFT_CHARS.has(VOICE_ALIAS[key] || key);
  };
  function pickClip(list) {
    return list && list.length ? list[Math.floor(Math.random() * list.length)] : null;
  }
  // Поколение реплик: смена персонажа, клик-стоп и стоп по кнопке поднимают
  // метку. Всё, что было отправлено раньше, отменяется — и таймер повтора в
  // окне, и уже летящий запрос на сервере (он сверяет token).
  let sayToken = 0;
  const bumpSayToken = () => (sayToken = Math.max(Date.now(), sayToken + 1));

  // voiceId — чей голос: при смене персонажа voice ещё старый (apply ждёт
  // конца анимации), поэтому реплику озвучиваем голосом того, на кого уходим.
  function playClip(item, text = "", voiceId, rawVoice = false) {
    const line = sanitizeLineForAge(text || (item && item.text) || "");
    if (!item || !line) return 0;
    // Звук выключен — клика не слышно, но текст реплики уходит в пузырь
    // (если пузырь вообще разрешён настройкой).
    if (mutedState) {
      showLineOnly(line);
      return 0;
    }
    // Клик озвучивает движок: готовых звуков в плагине нет, артикуляция
    // приходит из /state как обычно. Движок может быть занят чужой фразой —
    // тогда ждём её конца и повторяем один раз, иначе клик пропадал бы молча.
    // rawVoice — озвучить ровно этот голос, не глядя на настройки персонажа:
    // так пример в списке голосов звучит выбранным голосом, а не прежним.
    const sayVoice = rawVoice && voiceId ? voiceId : charVoice(voiceId || voice);
    // Токен фиксируем на момент запроса: если персонажа успели сменить или
    // нажать стоп, повтор уже не отправится и старая реплика не зазвучит.
    const token = sayToken;
    const postSay = () =>
      bridge("/say", { text: line, sid: currentSid || "", voice: sayVoice, token });
    const ask = () =>
      postSay()
        .then((res) => {
          if (res && res.ok) {
            // STATE от движка появляется не сразу: опрос раз в 800 мс тянул
            // артикуляцию. Два ранних опроса ловят старт звука без лишнего ждания.
            setTimeout(() => pollBridge(), 120);
            setTimeout(() => pollBridge(), 320);
            return;
          }
          const wait = Number(res && res.wait) || 0;
          if (res && res.ok === false && res.reason === "busy" && wait > 0) {
            setTimeout(() => {
              if (token !== sayToken) return;
              postSay().catch(() => {});
            }, Math.min(5000, wait + 200));
          }
        })
        .catch(() => {});
    ask();
    return 0;
  }

  // Реплика при выключенном звуке: без аудио и без артикуляции, только текст в
  // пузыре. Настройки пузыря («не показывать» / «только при mute» / «всегда»)
  // решают, появится он или нет.
  const showLineOnly = (text) => {
    const clean = sanitizeLineForAge(String(text || "").trim());
    if (!clean) return false;
    bubbleKind = "answer";
    bubbleThinking = false;
    setBubbleText(bubbleLine(clean));
    paintBubble();
    return true;
  };

  // Следующий персонаж пака вместе с его голосом: и по кнопке, и по правому клику.
  // Смена персонажа с анимацией: старый ныряет вниз, новый выныривает сверху.
  let swapping = false;
  const animateSwap = (next) => {
    // В нативном рендере кадры идут через снимки, поэтому CSS-переход
    // 170/230 мс выглядит слайд-шоу; меняем персонажа сразу, а старый кадр
    // остаётся на месте, пока новый не декодируется на хосте.
    if (window.__x2aiNativeMode || swapping || next === voice) {
      apply(next);
      return;
    }
    swapping = true;
    const h = Math.max(80, img.offsetHeight || charHeight);
    img.style.transition = "transform 170ms ease-in, opacity 170ms ease-in";
    img.style.transform = `translateY(${Math.round(h * 0.9)}px)`;
    img.style.opacity = "0";
    setTimeout(() => {
      apply(next);
      img.style.transition = "none";
      img.style.transform = `translateY(${-Math.round(h * 0.75)}px)`;
      img.style.opacity = "0";
      requestAnimationFrame(() => {
        img.style.transition = "transform 230ms cubic-bezier(.2,.85,.25,1), opacity 200ms ease-out";
        img.style.transform = "";
        img.style.opacity = "1";
        setTimeout(() => {
          img.style.transition = "";
          swapping = false;
        }, 260);
      });
    }, 175);
  };

  const switchToCharacter = (next) => {
    if (!next) return next;
    stopAll();
    animateSwap(next);
    saveLocal(currentSid, next);
    if (currentSid) bridge("/voice", voicePayload(currentSid, next)).catch(() => {});
    if (voiceLang() === "en") {
      const text = sanitizeLineForAge(tf(pickClip(EN_SUMMON), { name: charName(next) }));
      if (text) {
        if (mutedState) showLineOnly(text);
        else bridge("/say", { text, sid: currentSid, voice: charVoice(next), token: sayToken }).catch(() => {});
      }
    } else {
      // Реплики есть по голосу, а не по id персонажа.
      const line = pickClip(LINES.lines && (LINES.lines[clipVoice(next)] || LINES.lines[next]));
      playClip(line, line && line.text, next);
    }
    return next;
  };

  const nextCharacter = () => {
    const pool = enabledChars();
    const list = pool.length ? pool : packVoices();
    const index = list.indexOf(packKey(voice));
    const next = list[(index + 1) % list.length] || voice;
    return switchToCharacter(next);
  };

  // Явный выбор персонажа из панели: выключенного включить в чат нельзя.
  const selectCharacter = (key) => {
    if (!isCharEnabled(key) || key === packKey(voice)) return;
    switchToCharacter(key);
    // apply() меняет voice после анимации (175 мс), поэтому подсветку
    // перерисовываем не сразу, иначе она остаётся на прежнем персонаже.
    if (panelOpen) {
      setTimeout(() => {
        if (panelOpen) renderPanel();
      }, 430);
    }
  };

  // Раскрывающиеся блоки настроек: по умолчанию свёрнуты.
  const sectionOpen = { pack: false, voice: false, char: false, side: false, speech: false, model: false, user: false, stats: false, reason: false, temper: false };

  // Статистика: сколько ответов озвучено и сколько всего речи. Живёт в localStorage.
  const STATS_KEY = "x2ai-avatar:stats";
  const loadStats = () => {
    try {
      const raw = JSON.parse(localStorage.getItem(STATS_KEY) || "{}");
      return { count: Number(raw.count) || 0, ms: Number(raw.ms) || 0 };
    } catch (e) {
      return { count: 0, ms: 0 };
    }
  };
  const stats = loadStats();
  const saveStats = () => {
    try {
      localStorage.setItem(STATS_KEY, JSON.stringify(stats));
    } catch (e) {}
  };
  let lastAnswerMs = 0;

  // Позиции прокрутки списков: панель перерисовывается целиком, поэтому
  // запоминаем offset и возвращаем его, иначе список прыгает наверх.
  const scrollMemory = { pack: 0, voice: 0, speech: 0, model: 0 };
  const scrollEls = {};
  const keepScroll = (el, key) => {
    scrollEls[key] = el;
    el.onscroll = () => {
      scrollMemory[key] = el.scrollTop;
    };
    return el;
  };
  // Возвращаем позицию уже после вставки в документ: до неё у элемента
  // нет высоты, и scrollTop просто обнуляется.
  const restoreScroll = () => {
    requestAnimationFrame(() => {
      for (const key of Object.keys(scrollEls)) {
        const el = scrollEls[key];
        if (el && el.isConnected && scrollMemory[key]) el.scrollTop = scrollMemory[key];
      }
    });
  };
  // Прокрутка списка к выбранному пункту (после раскрытия блока).
  const centerActive = (key) => {
    requestAnimationFrame(() => {
      const el = scrollEls[key];
      if (!el || !el.isConnected) return;
      const row = el.querySelector(".x2ai-active");
      if (!row) return;
      const top = row.offsetTop - (el.clientHeight - row.offsetHeight) / 2;
      el.scrollTop = Math.max(0, top);
      scrollMemory[key] = el.scrollTop;
    });
  };
  const collapsible = (titleText, key, parent) => {
    const wrap = document.createElement("div");
    wrap.style.cssText = `margin-top:${parent && parent !== panel ? 0 : 8}px`;
    const head = document.createElement("button");
    head.type = "button";
    head.style.cssText = [
      "display:flex",
      "align-items:center",
      "gap:6px",
      "box-sizing:border-box",
      "width:100%",
      "padding:5px 8px",
      "border-radius:7px",
      "cursor:pointer",
      "font:inherit",
      "font-size:11px",
      "font-weight:600",
      "color:inherit",
      "text-align:left",
      "opacity:.9",
      "border:1px solid rgba(255,255,255,.1)",
      "background:rgba(255,255,255,.04)",
    ].join(";");
    const caret = document.createElement("span");
    caret.textContent = sectionOpen[key] ? "▾" : "▸";
    caret.style.cssText = "width:10px;opacity:.7";
    const label = document.createElement("span");
    label.textContent = t(titleText);
    head.append(caret, label);
    head.onclick = (ev) => {
      ev.stopPropagation();
      // Аккордеон: открыт всегда только один блок, иначе меню разрастается.
      const wasOpen = sectionOpen[key];
      for (const k of Object.keys(sectionOpen)) sectionOpen[k] = false;
      sectionOpen[key] = !wasOpen;
      renderPanel();
      if (sectionOpen[key]) centerActive(key);
    };
    const body = document.createElement("div");
    // Отступ слева, чтобы содержимое читалось как подпункты блока.
    body.style.cssText = `display:${sectionOpen[key] ? "block" : "none"};margin-top:6px;padding-left:10px`;
    wrap.append(head, body);
    (parent || panel).appendChild(wrap);
    return body;
  };

  // Смена языка: интерфейс сразу, сервер — для пересказа и озвучки.
  const setLang = (code) => {
    if (!LANGS.some(([c]) => c === code) || code === activeLang) return;
    activeLang = code;
    try {
      localStorage.setItem(LANG_KEY, code);
    } catch (e) {}
    gear.setAttribute("aria-label", t("Сменить настройки плагина"));
    swapBtn.setAttribute("aria-label", t("Следующий персонаж из пака"));
    refreshTip(gear);
    refreshTip(swapBtn);
    bridge("/speech", { lang: code, sid: currentSid || "" }).catch(() => {});
    if (currentSid) {
      bridge("/voice", voicePayload(currentSid, voice)).catch(() => {});
    }
    if (panelOpen) renderPanel();
  };

  const renderPanel = () => {
    panel.textContent = "";
    loadSpeechOnce();
    const view = panelView || { name: "root" };
    const go = (next) => {
      panelView = next;
      renderPanel();
    };

    const switchPack = async (name) => {
      setPack(name);
      await ensurePack(name);
      seedPackSettings();
      syncEnabled();
      const list = enabledChars();
      const pick = list.includes(voice) ? voice : list[0] || packVoices()[0];
      if (pick) {
        apply(pick, true);
        saveLocal(currentSid, pick);
        if (currentSid) bridge("/voice", voicePayload(currentSid, pick)).catch(() => {});
      }
      // Персонаж называет пак своим голосом.
      if (voiceLang() === "ru") {
        const packClips = LINES.packs && LINES.packs[name];
        const packKeyNow = pick || voice;
        playClip(packClips && (packClips[packKeyNow] || packClips[clipVoice(packKeyNow)]));
      }
    };

    // Подписи голоса и общая строка-кнопка для всех списков панели.
    const labelOf = (id) => {
      const found = (voiceCatalog || []).find((v) => v.id === id);
      if (!found) return id;
      return activeLang === "ru" ? found.label : found.labelEn || found.label;
    };

    const vRow = (text, active, onClick, extra) => {
      const row = document.createElement("button");
      row.type = "button";
      row.textContent = t(text);
      row.style.cssText = [
        "display:flex",
        "align-items:center",
        "box-sizing:border-box",
        "width:100%",
        "min-height:26px",
        "line-height:1.4",
        "text-align:left",
        "padding:4px 8px",
        "border-radius:6px",
        "cursor:pointer",
        "font:inherit",
        "font-size:11px",
        "color:inherit",
        "white-space:nowrap",
        "overflow:hidden",
        "text-overflow:ellipsis",
        extra || "",
      ].join(";");
      // Подсветка выбранного меняется на месте, без перерисовки панели.
      const paint = (on) => {
        row.style.border = `1px solid ${on ? "rgba(120,180,255,.75)" : "rgba(255,255,255,.1)"}`;
        row.style.background = on ? "rgba(80,130,220,.22)" : "rgba(255,255,255,.03)";
        row.classList.toggle("x2ai-active", Boolean(on));
      };
      paint(!!active);
      row.setActive = paint;
      row.onclick = (ev) => {
        ev.stopPropagation();
        onClick();
      };
      return row;
    };

    // Выбор папки пака: сервер проверит состав, пересоберёт паки и бандл.
    const importPack = (parent) => {
      const input = document.createElement("input");
      input.type = "file";
      input.webkitdirectory = true;
      input.multiple = true;
      input.style.display = "none";
      document.body.appendChild(input);
      input.addEventListener("change", async () => {
        const files = Array.from(input.files || []);
        input.value = "";
        input.remove();
        if (!files.length) return;
        const folder = String(files[0].webkitRelativePath || files[0].name || "").split("/")[0];
        const name = folder.toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
        if (!name) { hint("Не удалось определить имя папки пака", parent); return; }
        const items = [];
        for (const f of files) {
          const parts = String(f.webkitRelativePath || f.name || "").split("/");
          const rel = parts.slice(1).join("/");
          if (!rel || !/\.(png|jpe?g|webp|json)$/i.test(rel)) continue;
          if (parts.some((x) => x === ".." || x.startsWith("."))) continue;
          const bytes = new Uint8Array(await f.arrayBuffer());
          let bin = "";
          for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
          items.push({ path: rel, data: btoa(bin) });
        }
        if (!items.length) { hint("В папке нет кадров или JSON пака", parent); return; }
        const msg = hint("Устанавливаю пак…", parent);
        try {
          const r = await bridge("/packs/install", { name, files: items });
          if (r && r.ok) { location.reload(); return; }
          msg.textContent = t("Пак не установлен") + ": " + ((r && r.error) || "неизвестная ошибка");
        } catch (e) { msg.textContent = t("Пак не установлен") + ": " + String(e); }
      });
      input.click();
    };


    // Ползунок «короче — подробнее»: показывается только при «кратко».
    const detailSlider = (value, onChange) => {
      const wrap = document.createElement("div");
      wrap.style.cssText = "margin:2px 0 4px;padding:2px 2px 0";
      const top = document.createElement("div");
      top.style.cssText =
        "display:flex;justify-content:space-between;font-size:10px;opacity:.55;margin-bottom:2px";
      const left = document.createElement("span");
      left.textContent = t("Короче");
      const right = document.createElement("span");
      right.textContent = t("Подробнее");
      top.append(left, right);
      const input = document.createElement("input");
      input.type = "range";
      input.min = "0";
      input.max = "1";
      input.step = "0.05";
      input.value = String(value);
      input.style.cssText = "width:100%;accent-color:#5b8dee;cursor:pointer";
      const note = document.createElement("div");
      note.style.cssText = "font-size:10px;opacity:.4;text-align:right;margin-top:1px";
      const paint = () => {
        note.textContent = tf("≈ {n} символов", { n: detailChars(Number(input.value)) });
      };
      input.oninput = paint;
      input.onchange = () => onChange(Number(input.value));
      paint();
      wrap.append(top, input, note);
      return { wrap, input };
    };

    // Общая рамка для настроек: видно, что блоки относятся к одному разделу.
    const boxEl = () => {
      const el = document.createElement("div");
      el.style.cssText = [
        "display:flex",
        "flex-direction:column",
        "gap:6px",
        "box-sizing:border-box",
        "margin-top:0",
        "padding:6px",
        "border:1px solid rgba(255,255,255,.12)",
        "border-radius:9px",
        "background:rgba(255,255,255,.02)",
      ].join(";");
      panel.appendChild(el);
      return el;
    };

    // Шапка подменю: «Назад» выглядит ссылкой, а не пунктом меню.
    const head = (title, back, input) => {
      const row = document.createElement("div");
      row.style.cssText = "display:flex;flex-direction:column;gap:2px;margin:0 0 8px";
      const backBtn = document.createElement("button");
      backBtn.type = "button";
      backBtn.textContent = t("← Назад");
      backBtn.style.cssText = [
        "align-self:flex-start",
        "padding:1px 2px",
        "border:none",
        "background:none",
        "color:inherit",
        "font:inherit",
        "font-size:11px",
        "opacity:.5",
        "cursor:pointer",
      ].join(";");
      backBtn.onmouseenter = () => (backBtn.style.opacity = ".95");
      backBtn.onmouseleave = () => (backBtn.style.opacity = ".5");
      backBtn.onclick = (ev) => {
        ev.stopPropagation();
        go(back || { name: "root" });
      };
      let titleEl;
      if (typeof input === "function") {
        // Имя персонажа редактируется прямо в шапке.
        titleEl = document.createElement("input");
        titleEl.type = "text";
        titleEl.maxLength = 40;
        titleEl.placeholder = t("Имя персонажа");
        titleEl.value = title;
        titleEl.style.cssText = [
          "width:100%",
          "box-sizing:border-box",
          "font:inherit",
          "font-size:12px",
          "font-weight:600",
          "padding:3px 6px",
          "border-radius:6px",
          "border:1px solid rgba(255,255,255,.16)",
          "background:rgba(255,255,255,.05)",
          "color:inherit",
          "outline:none",
        ].join(";");
        titleEl.addEventListener("change", () => input(titleEl.value));
        titleEl.addEventListener("keydown", (ev) => {
          if (ev.key === "Enter") titleEl.blur();
        });
        titleEl.onclick = (ev) => ev.stopPropagation();
      } else {
        titleEl = document.createElement("div");
        titleEl.textContent = t(title);
        titleEl.style.cssText = "font-size:12px;font-weight:600;opacity:.95;padding-left:2px";
      }
      row.append(backBtn, titleEl);
      panel.appendChild(row);
    };

    const menuRow = (text, onClick) => {
      const row = document.createElement("button");
      row.type = "button";
      row.style.cssText = [
        "display:flex",
        "align-items:center",
        "justify-content:space-between",
        "gap:8px",
        "width:100%",
        "box-sizing:border-box",
        "padding:8px 10px",
        "border-radius:8px",
        "border:1px solid rgba(255,255,255,.12)",
        "background:rgba(255,255,255,.04)",
        "color:inherit",
        "font:inherit",
        "font-size:12px",
        "text-align:left",
        "cursor:pointer",
      ].join(";");
      const label = document.createElement("span");
      label.textContent = t(text);
      const arrow = document.createElement("span");
      arrow.textContent = "›";
      arrow.style.cssText = "opacity:.45;font-size:14px;line-height:1";
      row.append(label, arrow);
      row.onmouseenter = () => (row.style.background = "rgba(255,255,255,.08)");
      row.onmouseleave = () => (row.style.background = "rgba(255,255,255,.04)");
      row.onclick = (ev) => {
        ev.stopPropagation();
        onClick();
      };
      return row;
    };

    const iconBtn = (text, title) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = text;
      btn.title = t(title);
      btn.style.cssText = [
        "width:24px",
        "height:24px",
        "flex:0 0 24px",
        "padding:0",
        "display:inline-flex",
        "align-items:center",
        "justify-content:center",
        "border-radius:6px",
        "border:1px solid rgba(255,255,255,.16)",
        "background:rgba(255,255,255,.05)",
        "color:inherit",
        "font-size:12px",
        "line-height:1",
        "cursor:pointer",
      ].join(";");
      btn.onclick = (ev) => {
        ev.stopPropagation();
        if (!btn.disabled && btn.onclickAction) btn.onclickAction();
      };
      return btn;
    };

    const hint = (text, parent) => {
      const el = document.createElement("div");
      el.textContent = t(text);
      el.style.cssText = "font-size:10px;line-height:1.45;opacity:.5;margin:2px 0 0 2px";
      (parent || panel).appendChild(el);
      return el;
    };

    if (view.name === "root") {
      // Язык: четыре квадратные кнопки справа над меню.
      const langRow = document.createElement("div");
      langRow.style.cssText = "display:flex;justify-content:flex-end;gap:4px;margin-bottom:10px";
      for (const [code, label] of LANGS) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = label;
        btn.title = code.toUpperCase();
        const on = code === activeLang;
        btn.style.cssText = [
          "width:28px",
          "height:20px",
          "padding:0",
          "border-radius:5px",
          "font:inherit",
          "font-size:10px",
          "line-height:1",
          "cursor:pointer",
          `border:1px solid ${on ? "rgba(120,180,255,.75)" : "rgba(255,255,255,.16)"}`,
          `background:${on ? "rgba(80,130,220,.22)" : "rgba(255,255,255,.04)"}`,
          `color:${on ? "#bcd6ff" : "inherit"}`,
        ].join(";");
        btn.onclick = (ev) => {
          ev.stopPropagation();
          setLang(code);
        };
        langRow.appendChild(btn);
      }
      panel.appendChild(langRow);

      const menu = document.createElement("div");
      menu.style.cssText = "display:flex;flex-direction:column;gap:6px";
      const items = [
        ["Данные пользователя", "user"],
        ["Настройка персонажей", "chars"],
        ["Вспомогательная модель", "model"],
        ["Общие настройки", "extra"],
        ["Дополнительно", "stats"],
      ];
      for (const [text, name] of items) menu.appendChild(menuRow(text, () => go({ name })));
      panel.appendChild(menu);
    } else if (view.name === "packadd") {
      head("Добавить пак", { name: "chars" });
      const box = boxEl();
      hint("Два способа: принести готовую папку пака или собрать своего персонажа по шагам. Все созданные здесь персонажи попадают в пак «Пользовательские».", box);
      box.appendChild(vRow("Импортировать", false, () => importPack(box)));
      hint("Импорт: окно выбора папки с sprites.json или PNG-кадрами и characters.json. Сервер проверит состав, установит пак и перезагрузит окно.", box);
      box.appendChild(vRow("Создать персонажа", false, () => go({ name: "packcreate" })));
      hint("Создание: загрузите кадры по одному, опишите характер и реплики. Внизу формы — кнопка «Создать персонажа».", box);

    } else if (view.name === "packcreate") {
      if (!createForm) createForm = {
        id: "", name: "", nameEn: "", gender: "f", voice: "", temper: "",
        frames: {}, clicks: "", rageRu: "", rageEn: "",
        compactRuStart: "", compactRuDone: "", compactEnStart: "", compactEnDone: "", lines: "",
      };
      head("Создать персонажа", { name: "packadd" });
      const box = boxEl();
      // Форма длинная: держим фиксированную высоту и скроллим внутри,
      // чтобы панель не растягивалась на весь экран.
      box.style.maxHeight = "min(420px,60vh)";
      box.style.overflowY = "auto";
      box.style.overscrollBehavior = "contain";
      hint("Все поля необязательны, кроме кадра покоя и хотя бы одного кадра разговора. ⊕ загружает кадр по одному; второй клик заменит его.", box);

      // Поле с подсказкой: однострочный input или многострочный textarea.
      const field = (key, label, desc, multi) => {
        const wrap = document.createElement("div");
        wrap.style.cssText = "margin:0 0 7px";
        const lab = document.createElement("div");
        lab.textContent = t(label);
        lab.style.cssText = "font-size:11px;opacity:.75;margin-bottom:2px";
        const inp = document.createElement(multi ? "textarea" : "input");
        if (!multi) inp.type = "text";
        inp.value = createForm[key] || "";
        inp.style.cssText = [
          "width:100%", "box-sizing:border-box", "font:inherit", "font-size:11px",
          "padding:4px 6px", "border-radius:6px", "border:1px solid rgba(255,255,255,.16)",
          "background:rgba(255,255,255,.05)", "color:inherit", "outline:none",
          multi ? "min-height:52px;resize:vertical" : "",
        ].join(";");
        inp.oninput = () => { createForm[key] = inp.value; };
        inp.onclick = (ev) => ev.stopPropagation();
        const hintEl = hint(desc, wrap);
        wrap.insertBefore(inp, hintEl);
        wrap.insertBefore(lab, inp);
        box.appendChild(wrap);
        return inp;
      };

      // Кадры: кнопка на каждое состояние.
      const frameBtn = (st, label) => {
        const btn = vRow((createForm.frames[st] ? "✓ " : "⊕ ") + label, false, () => {
          const inp = document.createElement("input");
          inp.type = "file";
          inp.accept = "image/png,image/webp,image/jpeg";
          inp.style.display = "none";
          document.body.appendChild(inp);
          inp.addEventListener("change", async () => {
            const f = inp.files && inp.files[0];
            inp.remove();
            if (!f) return;
            const bytes = new Uint8Array(await f.arrayBuffer());
            let bin = "";
            for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
            createForm.frames[st] = btoa(bin);
            btn.textContent = "✓ " + label;
          });
          inp.click();
        });
        return btn;
      };
      const framesTitle = document.createElement("div");
      framesTitle.textContent = t("Кадры (покой обязателен, один кадр разговора обязателен)");
      framesTitle.style.cssText = "font-size:11px;opacity:.75;margin:2px 0 4px";
      box.appendChild(framesTitle);
      for (const [st, label] of [
        ["closed", "покой (closed)"], ["half", "полуоткрыт (half)"], ["open", "открыт (open)"],
        ["round", "округлый (round)"], ["wide", "широкий (wide)"], ["blink", "моргание (blink)"],
        ["idle2", "сон (idle2)"],
      ]) box.appendChild(frameBtn(st, label));
      hint("blink без файла = кадр покоя, idle2 без файла не используется. Разговор доберёт недостающие кадры из загруженных.", box);

      const idInp = field("id", "id (латиницей)", "Ключ персонажа в панели: например hero. Итоговый голос — px_hero.", false);
      field("name", "Имя", "Как отображается в списке персонажей.", false);
      field("nameEn", "Имя (EN)", "Название для англоязычного интерфейса.", false);
      field("gender", "Пол (m / f)", "m или f — влияет на согласование реплик.", false);
      field("voice", "Голос", "id стиля TeraTTS. Пусто — базовый голос по полу.", false);
      field("temper", "Характер", "Как персонаж говорит: манера, слова, типы шуток. Пусто — нейтральный.", true);
      field("clicks", "Реплики на клик", "По одной строке на фразу; случайная при клике по спрайту.", true);
      field("rageRu", "Злость (RU)", "По одной строке на фразу; меняют ответ на ошибки.", true);
      field("rageEn", "Злость (EN)", "То же по-английски.", true);
      field("compactRuStart", "Компакт старт (RU)", "Фразы начала сжатия контекста, по одной на строку.", true);
      field("compactRuDone", "Компакт готово (RU)", "Фразы окончания сжатия, по одной на строку.", true);
      field("compactEnStart", "Компакт старт (EN)", "То же по-английски.", true);
      field("compactEnDone", "Компакт готово (EN)", "То же по-английски.", true);
      field("lines", "Приветствия", "Фразы при выборе персонажа, по одной на строку.", true);

      const submit = vRow("Создать персонажа", false, async () => {
        if (!createForm.frames.closed || !["half", "open", "round", "wide"].some((s) => createForm.frames[s])) {
          hint("Загрузите кадр покоя и хотя бы один кадр разговора", box);
          return;
        }
        const id = String(createForm.id || "").toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
        if (!id) { hint("Укажите id латиницей", box); return; }
        const split = (s) => String(s || "").split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
        const rec = {
          name: createForm.name || id,
          gender: createForm.gender === "m" ? "m" : "f",
          clicks: split(createForm.clicks),
          rage: { ru: split(createForm.rageRu), en: split(createForm.rageEn) },
          compact: {
            ru: { start: split(createForm.compactRuStart), done: split(createForm.compactRuDone) },
            en: { start: split(createForm.compactEnStart), done: split(createForm.compactEnDone) },
          },
          lines: split(createForm.lines),
        };
        if (createForm.nameEn) rec.nameEn = createForm.nameEn;
        if (createForm.voice) rec.voice = createForm.voice;
        if (createForm.temper) rec.temper = createForm.temper;
        submit.disabled = true;
        const msg = hint("Создаю персонажа…", box);
        try {
          const r = await bridge("/packs/user/add", { id, frames: createForm.frames, rec });
          if (r && r.ok) { location.reload(); return; }
          msg.textContent = t("Не удалось создать") + ": " + ((r && r.error) || "неизвестная ошибка");
        } catch (e) { msg.textContent = t("Не удалось создать") + ": " + String(e); }
        submit.disabled = false;
      });
      submit.style.borderStyle = "dashed";
      box.appendChild(submit);
    } else if (view.name === "user") {
      head("Данные пользователя");
      const box = boxEl();

      // Обращение к пользователю: имя и род. Влияет на пересказ («Аня, ты просила…»).
      const uInput = document.createElement("input");
      uInput.type = "text";
      uInput.maxLength = 40;
      uInput.placeholder = t("Имя (необязательно)");
      uInput.value = userName;
      uInput.style.cssText =
        "width:100%;box-sizing:border-box;font:inherit;font-size:12px;padding:5px 7px;" +
        "border:1px solid rgba(255,255,255,.16);border-radius:7px;" +
        "background:rgba(255,255,255,.05);color:inherit;outline:none";
      box.appendChild(uInput);

      const uHint = document.createElement("div");
      uHint.textContent = t("Как обращаться к тебе в пересказе");
      uHint.style.cssText = "opacity:.5;font-size:10px;line-height:1.4;margin:3px 0 0 2px";
      box.appendChild(uHint);

      // Дата рождения: по ней плагин считает возраст и поздравляет в день рождения.
      const bInput = document.createElement("input");
      bInput.type = "date";
      bInput.max = new Date().toISOString().slice(0, 10);
      bInput.value = userBirth;
      bInput.placeholder = t("Дата рождения (необязательно)");
      bInput.setAttribute("aria-label", t("Дата рождения (необязательно)"));
      bInput.style.cssText =
        "width:100%;box-sizing:border-box;font:inherit;font-size:12px;padding:5px 7px;margin-top:7px;" +
        "border:1px solid rgba(255,255,255,.16);border-radius:7px;" +
        "background:rgba(255,255,255,.05);color:inherit;outline:none";
      box.appendChild(bInput);

      const bHint = document.createElement("div");
      bHint.textContent = t("Для возраста и поздравления в день рождения");
      bHint.style.cssText = "opacity:.5;font-size:10px;line-height:1.4;margin:3px 0 0 2px";
      box.appendChild(bHint);

      const gRow = document.createElement("div");
      gRow.style.cssText = "display:flex;gap:4px;margin-top:5px";
      box.appendChild(gRow);

      // «Не указан» скрыт: он остаётся значением по умолчанию (userGender = ""),
      // но вернуться к нему после выбора пола нельзя — кнопки просто нет.
      const GENDERS = [
        ["m", "Мужской"],
        ["f", "Женский"],
      ];
      const genderRows = [];
      const refreshUser = () => {
        uInput.value = userName;
        bInput.value = userBirth;
        for (const item of genderRows) item.row.setActive(item.value === userGender);
      };
      const saveUser = (patch) => {
        if (patch.name !== undefined) userName = String(patch.name).replace(/\s+/g, " ").trim().slice(0, 40);
        if (patch.gender !== undefined) userGender = patch.gender;
        if (patch.birth !== undefined) userBirth = patch.birth;
        if (patch.adult !== undefined) userAdult = !!patch.adult && userAge() !== null && userAge() >= 18;
        refreshUser();
        bridge("/user", { name: userName, gender: userGender, birth: userBirth, adult: userAdult }).catch(() => {});
        paintAdult();
      };
      for (const [value, text] of GENDERS) {
        const row = vRow(text, userGender === value, () => saveUser({ gender: value }));
        row.style.flex = "1";
        row.style.minWidth = "0";
        row.style.justifyContent = "center";
        row.style.textAlign = "center";
        row.style.whiteSpace = "normal";
        row.style.overflow = "visible";
        row.style.textOverflow = "clip";
        row.style.lineHeight = "1.25";
        row.style.padding = "4px 4px";
        gRow.appendChild(row);
        genderRows.push({ value, row });
      }
      uInput.addEventListener("change", () => saveUser({ name: uInput.value }));
      uInput.addEventListener("keydown", (event) => {
        if (event.key === "Enter") uInput.blur();
      });
      bInput.addEventListener("change", () => saveUser({ birth: bInput.value }));
      if (!userLoaded) {
        userLoaded = true;
        bridge("/user")
          .then((data) => {
            userName = (data && data.user && data.user.name) || "";
            userGender = (data && data.user && data.user.gender) || "";
            userBirth = (data && data.user && data.user.birth) || "";
            userAdult = !!(data && data.user && data.user.adult) && userAge() !== null && userAge() >= 18;
            refreshUser();
            paintAdult();
          })
          .catch(() => {});
      }
    } else if (view.name === "chars") {
      head("Настройка персонажей");
      const box = boxEl();

      const pBody = collapsible("Пак персонажей", "pack", box);

      // Список паков — кнопки, как в остальных блоках (со скроллом на будущее).
      loadExternalPacks();
      const pList = keepScroll(document.createElement("div"), "pack");
      pList.style.cssText = "max-height:132px;overflow-y:auto;display:flex;flex-direction:column;gap:4px";
      // «Все доступные» — виртуальный пак: все персонажи всех паков сразу,
      // со своими включениями и настройками (не наследует настройки паков).
      for (const name of [ALL_PACK, ...packList()]) {
        const count = packVoices(name).length;
        // Пользовательский пак без персонажей не показываем: он появится
        // сам, как только в нём будет первый созданный персонаж.
        if (name === "userpack" && count === 0) continue;
        pList.appendChild(
          vRow(`${t(PACK_NAMES[name] || name)} · ${count}`, name === activePack, () => {
            switchPack(name);
            renderPanel();
          }),
        );
      }
      // Кнопка ведёт в подменю «Добавить пак»: импорт готовой папки
      // или пошаговое создание своего персонажа.
      const addPackBtn = vRow("Добавить пак", false, () => go({ name: "packadd" }));
      addPackBtn.style.borderStyle = "dashed";
      pList.appendChild(addPackBtn);
      pBody.appendChild(pList);
      hint("«Все доступные» — персонажи всех паков сразу. Его галочки доступности и настройки персонажей хранятся отдельно и не меняют настройки самих паков.", pBody);

      const rule = document.createElement("hr");
      rule.style.cssText = "border:none;border-top:1px solid rgba(255,255,255,.12);margin:2px 0";
      box.appendChild(rule);

      // Персонажи пака: чекбокс доступности и две квадратные кнопки справа.
      const list = keepScroll(document.createElement("div"), "chars");
      list.style.cssText = "max-height:230px;overflow-y:auto;display:flex;flex-direction:column;gap:4px";
      const currentKey = packKey(voice);
      for (const key of packVoices()) {
        const on = isCharEnabled(key);
        const row = document.createElement("div");
        row.style.cssText = [
          "display:flex",
          "align-items:center",
          "gap:6px",
          "padding:3px 5px",
          "border-radius:7px",
          "border:1px solid rgba(255,255,255,.08)",
          "background:rgba(255,255,255,.03)",
        ].join(";");

        const cb = document.createElement("input");
        cb.type = "checkbox";
        cb.checked = on;
        cb.title = on ? "Доступен для новых чатов" : "Выключен";
        cb.style.cssText = "width:13px;height:13px;flex:0 0 13px;margin:0;accent-color:#5b8dee;cursor:pointer";
        cb.onchange = () => {
          if (!setCharEnabled(key, cb.checked)) {
            cb.checked = true;
            return;
          }
          syncEnabled();
          renderPanel();
        };

        const name = document.createElement("span");
        name.textContent = charName(key);
        name.style.cssText =
          "flex:1;min-width:0;font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" +
          (on ? "" : "opacity:.45");

        const pickBtn = iconBtn("✓", on ? "Выбрать персонажа" : "Персонаж выключен");
        if (key === currentKey) {
          pickBtn.style.borderColor = "rgba(120,180,255,.75)";
          pickBtn.style.background = "rgba(80,130,220,.22)";
          pickBtn.style.color = "#bcd6ff";
        }
        if (!on) {
          pickBtn.disabled = true;
          pickBtn.style.opacity = ".3";
          pickBtn.style.cursor = "not-allowed";
        }
        pickBtn.onclickAction = () => selectCharacter(key);

        const cfgBtn = iconBtn("⚙", "Настройки персонажа");
        cfgBtn.onclickAction = () => go({ name: "char", key });

        row.append(cb, name, pickBtn, cfgBtn);
        if (activePack === "userpack") {
          const delBtn = iconBtn("✕", "Удалить персонажа");
          delBtn.onclickAction = () => {
            if (row.querySelector(".x2ai-del-confirm")) return;
            const confirm = document.createElement("div");
            confirm.className = "x2ai-del-confirm";
            confirm.style.cssText = "display:flex;align-items:center;gap:5px;width:100%;padding-top:4px";
            const q = document.createElement("span");
            q.textContent = t("Вы уверены?");
            q.style.cssText = "font-size:10px;opacity:.7;flex:1";
            const yes = document.createElement("button");
            yes.type = "button"; yes.textContent = t("да");
            const no = document.createElement("button");
            no.type = "button"; no.textContent = t("нет");
            for (const b of [yes, no]) b.style.cssText = "font:inherit;font-size:10px;padding:2px 7px;border-radius:5px;cursor:pointer;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.06);color:inherit";
            no.onclick = (ev) => { ev.stopPropagation(); confirm.remove(); };
            yes.onclick = async (ev) => {
              ev.stopPropagation();
              yes.disabled = true;
              try {
                const r = await bridge("/packs/user/delete", { id: key.replace(/^px_/, "") });
                if (r && r.ok) { location.reload(); return; }
                q.textContent = (r && r.error) || "ошибка удаления";
              } catch (e) { q.textContent = String(e); }
              yes.disabled = false;
            };
            confirm.append(q, yes, no);
            row.style.flexWrap = "wrap";
            row.appendChild(confirm);
          };
          row.appendChild(delBtn);
        }
        list.appendChild(row);
      }
      box.appendChild(list);
      hint("Галочка — персонаж доступен в новых чатах и при смене. Снятая — уже выбранного не убирает.", box);

      // Экспорт пакa пользователя в отдельную папку (для переноса/импорта).
      if (activePack === "userpack") {
        const expWrap = document.createElement("div");
        expWrap.style.cssText = "display:flex;gap:5px;margin-top:6px";
        const expName = document.createElement("input");
        expName.type = "text";
        expName.value = "x2ai-userpack";
        expName.placeholder = t("Имя папки для экспорта");
        expName.style.cssText = "flex:1;min-width:0;font:inherit;font-size:11px;padding:3px 6px;border-radius:6px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.05);color:inherit;outline:none";
        const expBtn = vRow("Экспортировать", false, async () => {
          const name = expName.value || "x2ai-userpack";
          expBtn.disabled = true;
          hint("Экспортирую…", expWrap);
          try {
            const r = await bridge("/packs/user/export", { name });
            const msg = hint(r && r.ok ? ("Готово: " + r.path) : (t("Не удалось экспортировать") + ": " + ((r && r.error) || "неизвестная ошибка")), expWrap);
            msg.style.cssText = "font-size:10px;opacity:.7;flex-basis:100%";
          } catch (e) { hint(String(e), expWrap); }
          expBtn.disabled = false;
        });
        expBtn.style.cssText += ";flex:0 0 auto;width:auto";
        expWrap.append(expName, expBtn);
        box.appendChild(expWrap);
      }

      // Проекты: у каждого каталога свой пак и свой набор доступных персонажей.
      // «По умолчанию» — общие настройки окна, «Все доступные» — виртуальный пак.
      // Текущий проект подставляется сам при переключении чата.
      const prBody = collapsible("Проекты", "projects", box);
      const prHint = document.createElement("div");
      prHint.style.cssText = "font-size:10px;line-height:1.5;opacity:.6;margin:2px 0 6px";
      prHint.textContent = t("Пак и персонажи для конкретного проекта. «По умолчанию» — общие настройки.");
      prBody.append(prHint);
      const prList = document.createElement("div");
      prList.style.cssText = "display:flex;flex-direction:column;gap:4px;max-height:260px;overflow-y:auto";
      prBody.append(prList);

      const projectRow = (dir) => {
        const entry = projects[dir] || (projects[dir] = {});
        const wrap = document.createElement("div");
        wrap.style.cssText = "border:1px solid rgba(255,255,255,.08);border-radius:7px;background:rgba(255,255,255,.03)";
        const headBtn = document.createElement("button");
        headBtn.type = "button";
        headBtn.style.cssText = "display:flex;align-items:center;gap:6px;box-sizing:border-box;width:100%;padding:4px 7px;border:none;background:transparent;color:inherit;font:inherit;font-size:11px;text-align:left;cursor:pointer";
        const caret = document.createElement("span");
        caret.textContent = "▸";
        caret.style.cssText = "width:10px;opacity:.7";
        const base = projectLabel(dir) + (dir === projectDir ? " · " + t("текущий") : "");
        const title = document.createElement("span");
        title.textContent = base;
        title.style.cssText = "flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap";
        const mark = document.createElement("span");
        const chosen = projectPack(dir);
        mark.textContent = chosen ? (PACK_NAMES[chosen] || chosen) : t("по умолчанию");
        mark.style.cssText = "font-size:10px;opacity:.6;flex:0 0 auto";
        headBtn.append(caret, title, mark);

        const body = document.createElement("div");
        // Всегда свёрнуто: раскрытие проекта не переживает закрытие настроек.
        body.style.cssText = "display:none;padding:0 7px 7px";
        headBtn.onclick = (ev) => {
          ev.stopPropagation();
          const open = body.style.display === "none";
          body.style.display = open ? "block" : "none";
          caret.textContent = open ? "▾" : "▸";
        };

        const sel = document.createElement("select");
        sel.style.cssText = "box-sizing:border-box;width:100%;margin:2px 0 5px;padding:3px 6px;border-radius:6px;border:1px solid rgba(255,255,255,.16);background:#23262c;color:inherit;font:inherit;font-size:11px";
        const add = (value, label) => {
          const opt = document.createElement("option");
          opt.value = value;
          opt.textContent = label;
          sel.append(opt);
        };
        add("", t("По умолчанию"));
        add(ALL_PACK, t("Все доступные"));
        for (const name of packList()) add(name, PACK_NAMES[name] || name);
        sel.value = chosen;
        body.append(sel);

        const charsBox = document.createElement("div");
        charsBox.style.cssText = "display:flex;flex-direction:column;gap:3px;max-height:170px;overflow-y:auto";
        body.append(charsBox);

        const fillChars = () => {
          charsBox.textContent = "";
          const name = projectPack(dir);
          if (!name || !packKnown(name)) return;
          const all = packVoices(name);
          const saved = entry.enabled && Array.isArray(entry.enabled[name]) ? entry.enabled[name] : null;
          for (const key of all) {
            const row = document.createElement("label");
            row.style.cssText = "display:flex;align-items:center;gap:6px;padding:2px 4px;border-radius:6px;background:rgba(255,255,255,.03);font-size:11px;cursor:pointer";
            const cb = document.createElement("input");
            cb.type = "checkbox";
            cb.checked = saved ? saved.includes(key) : true;
            cb.style.cssText = "width:13px;height:13px;flex:0 0 13px;margin:0;accent-color:#5b8dee;cursor:pointer";
            cb.onchange = () => {
              const cur = entry.enabled && Array.isArray(entry.enabled[name]) ? entry.enabled[name].slice() : all.slice();
              const next = all.filter((k) => (cb.checked ? cur.includes(k) || k === key : cur.includes(k) && k !== key));
              if (!next.length) {
                cb.checked = true;
                return;
              }
              entry.enabled = entry.enabled || {};
              entry.enabled[name] = next;
              saveProjects();
              if (dir === projectDir && name === activePack) renderPanel();
            };
            const text = document.createElement("span");
            text.textContent = charName(key);
            text.style.cssText = "flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap";
            row.append(cb, text);
            charsBox.append(row);
          }
        };
        fillChars();

        sel.onchange = () => {
          entry.pack = sel.value;
          saveProjects();
          mark.textContent = entry.pack ? (PACK_NAMES[entry.pack] || entry.pack) : t("по умолчанию");
          fillChars();
          if (dir !== projectDir) return;
          if (entry.pack) {
            setPack(entry.pack, false);
            ensurePack(entry.pack).then(() => renderPanel());
          } else {
            let globalPack = "";
            try {
              globalPack = localStorage.getItem(PACK_KEY) || "";
            } catch (e) {}
            if (globalPack && packKnown(globalPack)) {
              setPack(globalPack, true);
              ensurePack(globalPack).then(() => renderPanel());
            } else {
              renderPanel();
            }
          }
        };

        wrap.append(headBtn, body);
        return wrap;
      };

      const paintProjects = () => {
        prList.textContent = "";
        for (const dir of projectDirs()) prList.append(projectRow(dir));
      };
      const refreshProjects = () => {
        // Каталог текущего проекта приходит с моста: без него список пуст,
        // пока не отработает restoreProjectPack (а он может ещё не дойти).
        paintProjects();
        Promise.resolve()
          .then(() => bridge("/project"))
          .then((data) => {
            const dir = String((data && data.dir) || "");
            if (!dir) return;
            projectDir = dir;
            paintProjects();
          })
          .catch(() => {});
      };
      try {
        refreshProjects();
      } catch (e) {
        console.warn("x2ai: список проектов", e);
      }
    } else if (view.name === "char") {
      const key = view.key;
      head(charName(key), { name: "chars" });
      const box = boxEl();

      // Голоса ставятся отдельно: если их нет, персонаж молчит — пишем красным
      // вверху, а не прячем внутрь свёрнутого блока голоса.
      const voiceWarn = document.createElement("div");
      voiceWarn.style.cssText = "display:none;color:#ff6b6b;font-size:10px;line-height:1.4;margin:0 0 6px";
      box.appendChild(voiceWarn);

      // Имя персонажа: поле ввода, как имя пользователя. Пусто — дефолтное имя.
      const nameInput = document.createElement("input");
      nameInput.type = "text";
      nameInput.maxLength = 40;
      nameInput.placeholder = charName(key);
      nameInput.value = (charSettingsFor(key).name || "").trim();
      nameInput.style.cssText =
        "width:100%;box-sizing:border-box;font:inherit;font-size:12px;padding:5px 7px;" +
        "border:1px solid rgba(255,255,255,.16);border-radius:7px;" +
        "background:rgba(255,255,255,.05);color:inherit;outline:none";
      nameInput.onclick = (ev) => ev.stopPropagation();
      nameInput.addEventListener("change", () => {
        const clean = nameInput.value.replace(/\s+/g, " ").trim().slice(0, 40);
        saveCharSetting(key, { name: clean });
        if (key === packKey(voice) && currentSid) {
          bridge("/voice", voicePayload(currentSid, key)).catch(() => {});
        }
        renderPanel();
      });
      nameInput.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") nameInput.blur();
      });
      box.appendChild(nameInput);
      hint("Пусто — имя по умолчанию. Своё имя не переводится.", box);


      // Поведение: галочка «Характер», своё описание и реакции персонажа —
      // всё в одном блоке: в правила чата уходит именно манера речи
      // персонажа, а не только имя и род.
      const tBody = collapsible("Поведение", "temper", box);
      const temperRow = document.createElement("label");
      temperRow.style.cssText = "display:flex;align-items:center;gap:8px;font-size:11px;cursor:pointer";
      const temperCb = document.createElement("input");
      temperCb.type = "checkbox";
      temperCb.checked = charTemper(key);
      temperCb.style.cssText = "width:14px;height:14px;margin:0;accent-color:#5b8dee;cursor:pointer";
      const temperLabel = document.createElement("span");
      temperLabel.textContent = t("Характер");
      temperRow.append(temperCb, temperLabel);
      temperRow.onclick = (ev) => ev.stopPropagation();
      temperCb.onchange = () => {
        saveCharSetting(packKey(key), { temper: temperCb.checked });
        if (packKey(key) === packKey(voice) && currentSid) {
          bridge("/voice", voicePayload(currentSid, key)).catch(() => {});
        }
      };
      tBody.appendChild(temperRow);
      hint("Добавляет в чат манеру речи персонажа: как он шутит, злится и разговаривает.", tBody);

      // Свой текст характера важнее готового описания персонажа. В пустом
      // поле серым видно готовое описание — от него и правим.
      const temperPreset =
        (temperPresets && (temperPresets[packKey(key)] || temperPresets[key])) || "";
      const temperText = document.createElement("textarea");
      temperText.rows = 5;
      temperText.maxLength = 400;
      temperText.placeholder = temperPreset || t("Свой характер (пусто — готовый)");
      temperText.value = String(charSettingsFor(packKey(key)).temperText || "");
      temperText.style.cssText =
        "width:100%;box-sizing:border-box;min-height:104px;resize:vertical;display:block;" +
        "font:inherit;font-size:11px;line-height:1.4;padding:6px 8px;margin-top:6px;" +
        "border:1px solid rgba(255,255,255,.16);border-radius:7px;" +
        "background:rgba(255,255,255,.05);color:inherit;outline:none";
      temperText.onclick = (ev) => ev.stopPropagation();
      temperText.addEventListener("change", () => {
        const clean = temperText.value.replace(/\s+/g, " ").trim().slice(0, 400);
        saveCharSetting(packKey(key), { temperText: clean });
        if (packKey(key) === packKey(voice) && currentSid) {
          bridge("/voice", voicePayload(currentSid, key)).catch(() => {});
        }
      });
      // Enter в многострочном поле — перенос строки, применяем по Cmd/Ctrl+Enter.
      temperText.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" && (ev.metaKey || ev.ctrlKey)) temperText.blur();
      });
      tBody.appendChild(temperText);
      hint("Например: «говори дерзко, подкалывай, но по делу». Пусто — готовый характер.", tBody);

      // Живость персонажа: одна галочка на два поведения — злится на
      // ошибках и засыпает, когда ничего не происходит. По умолчанию включена.
      const reactRow = document.createElement("label");
      reactRow.style.cssText =
        "display:flex;align-items:center;gap:8px;margin-top:10px;font-size:11px;cursor:pointer";
      const reactCb = document.createElement("input");
      reactCb.type = "checkbox";
      reactCb.checked = charSettingsFor(packKey(key)).react !== false;
      reactCb.style.cssText = "width:14px;height:14px;margin:0;accent-color:#5b8dee;cursor:pointer";
      const reactLabel = document.createElement("span");
      reactLabel.textContent = t("Реакции");
      reactRow.append(reactCb, reactLabel);
      reactRow.onclick = (ev) => ev.stopPropagation();
      reactCb.onchange = () => {
        saveCharSetting(packKey(key), { react: reactCb.checked });
        // Выключили живость — сразу поднять, если он успел заснуть.
        if (!reactCb.checked && moodState.value !== "awake") {
          if (moodTimer) clearTimeout(moodTimer);
          setMood("awake");
        }
        resetIdle();
      };
      tBody.appendChild(reactRow);
      hint("Хмурится, когда инструмент или ответ упал, и засыпает, если ничего не происходит.", tBody);

      if (!isCharEnabled(key)) {
        hint("Персонаж выключен: в новых чатах не появится, включить в текущем чате нельзя.", box);
      }

      // Размер персонажа: свой у каждого.
      const hBody = collapsible("Размер персонажа", "char", box);
      const hRow = document.createElement("div");
      hRow.style.cssText = "display:flex;align-items:center;gap:8px";
      const hInput = document.createElement("input");
      hInput.type = "range";
      hInput.min = String(HEIGHT_MIN);
      hInput.max = String(HEIGHT_MAX);
      hInput.step = "4";
      const curHeight = charSettingsFor(key).height || DEFAULT_HEIGHT;
      hInput.value = String(curHeight);
      hInput.style.cssText = "flex:1;accent-color:#5b8dee;cursor:pointer";
      const hVal = document.createElement("span");
      hVal.textContent = `${curHeight} px`;
      hVal.style.cssText = "font-size:11px;opacity:.7;width:48px;text-align:right";
      hInput.oninput = () => {
        hVal.textContent = `${setHeight(hInput.value, key)} px`;
      };
      hRow.append(hInput, hVal);
      hBody.appendChild(hRow);

      // Сторона окна: своя у персонажа; пусто — как в общих настройках.
      const sideBody = collapsible("Расположение персонажа", "side", box);
      const sideSel = document.createElement("select");
      sideSel.style.cssText =
        "display:block;width:100%;font:inherit;font-size:11px;padding:3px 6px;border-radius:7px;cursor:pointer;color:inherit;" +
        "border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.05)";
      for (const [val, label] of [
        ["", "Как в общих настройках"],
        ["left", "Слева"],
        ["right", "Справа"],
      ]) {
        const opt = document.createElement("option");
        opt.value = val;
        opt.textContent = t(label);
        sideSel.appendChild(opt);
      }
      const ownSide = charSettingsFor(packKey(key)).side;
      sideSel.value = SIDES.includes(ownSide) ? ownSide : "";
      sideSel.onchange = () => {
        saveCharSetting(packKey(key), { side: SIDES.includes(sideSel.value) ? sideSel.value : "" });
        applySide(packKey(key));
      };
      sideBody.appendChild(sideSel);
      hint("Слева или справа от окна. «Как в общих настройках» — значение из «Дополнительно».", sideBody);

      // Голос персонажа: свой у каждого, живёт в localStorage.
      const vBody = collapsible("Голос персонажа", "voice", box);
      const defaultVoiceOf = () => defaultVoiceFor(VOICE_ALIAS[key] || key, voiceLang(), key);
      // Голос хранится отдельно для каждого языка: русский выбор не должен
      // подставляться, когда включён английский.
      const pickedVoice = () => {
        const cs = charSettingsFor(key);
        const lang = voiceLang();
        const byLang = cs.voiceByLang || {};
        if (byLang[lang]) return byLang[lang];
        if (lang === "ru" && cs.voice) return cs.voice;
        return "";
      };
      const isDefaultVoice = () => {
        const picked = pickedVoice();
        return !picked || picked === defaultVoiceOf();
      };

      // Проверка установки: сравниваем базовый голос (px_ru_f1 → ru_f1)
      // со списком папок teratts-model/styles. Нет списка — молчим.
      const refreshVoiceWarn = () => {
        const base = VOICE_ALIAS[pickedVoice() || defaultVoiceOf()] || pickedVoice() || defaultVoiceOf();
        // FX-голоса (fx_cat, fx_ghost) — пресеты движка, а не папки в styles,
        // поэтому сверяемся ещё и с каталогом: он знает и их.
        const known = (voiceCatalog || []).some((v) => v && v.id === base);
        let msg = "";
        if (ttsEngine === false) {
          msg = t("Движок TeraTTS не установлен — поставь его, иначе персонаж говорит системным голосом без артикуляции.");
        } else if (installedVoices && installedVoices.length === 0) {
          msg = t("Голоса TeraTTS не установлены — поставь их в teratts-model/styles, иначе персонаж молчит.");
        } else if (installedVoices && installedVoices.length && base && !known && !installedVoices.includes(base)) {
          msg = tf("Голос «{v}» не установлен — поставь его, иначе персонаж молчит.", { v: base });
        }
        voiceWarn.textContent = msg;
        voiceWarn.style.display = msg ? "block" : "none";
      };

      const vCur = document.createElement("div");
      vCur.style.cssText = "font-size:11px;opacity:.7;margin-bottom:6px";
      vBody.appendChild(vCur);

      const vList = keepScroll(document.createElement("div"), "voice");
      vList.style.cssText = "max-height:132px;overflow-y:auto;display:flex;flex-direction:column;gap:4px";
      vBody.appendChild(vList);

      // Манера озвучки: скорость и окраска (эмоция движка) этого персонажа.
      const mTitle = document.createElement("div");
      mTitle.textContent = t("Манера речи");
      mTitle.style.cssText = "font-size:11px;font-weight:600;opacity:.85;margin:12px 0 6px";
      vBody.appendChild(mTitle);
      // Ползунок скрыт, пока в «Окраске» не выбрано «Настроить». Движок
      // понимает значение как множитель ДЛИТЕЛЬНОСТИ, поэтому на панели
      // показываем обратное: вправо — быстрее.
      const mRow = document.createElement("div");
      mRow.style.cssText = "display:none;align-items:center;gap:8px;margin:6px 0";
      const mInput = document.createElement("input");
      mInput.type = "range";
      mInput.min = "0.6";
      mInput.max = "1.4";
      mInput.step = "0.05";
      const curSpeed = Number(charSettingsFor(packKey(key)).speed) || 1;
      // Движок берёт множитель ДЛИТЕЛЬНОСТИ, а на панели показываем скорость:
      // длительность 1.25 — это 0.8× скорости. Больше на ползунке — быстрее.
      const clampSpeed = (v) => Math.min(1.4, Math.max(0.6, v));
      const showSpeed = (engine) => Math.round(clampSpeed(1 / (Number(engine) || 1)) * 100) / 100;
      const engineSpeed = (shown) => Math.round((1 / Number(shown)) * 100) / 100;
      mInput.value = String(showSpeed(curSpeed));
      mInput.style.cssText = "flex:1;accent-color:#5b8dee;cursor:pointer";
      const mVal = document.createElement("span");
      mVal.textContent = `${showSpeed(curSpeed).toFixed(2)}×`;
      mVal.style.cssText = "font-size:11px;opacity:.7;width:44px;text-align:right";
      mInput.oninput = () => {
        mVal.textContent = `${Number(mInput.value).toFixed(2)}×`;
      };
      mInput.onchange = () => {
        const speed = engineSpeed(mInput.value);
        saveCharSetting(packKey(key), { speed });
        if (packKey(key) === packKey(voice) && currentSid) {
          bridge("/voice", voicePayload(currentSid, key)).catch(() => {});
        }
        // Сразу слышно, что стало: искать «Проверить» больше не нужно.
        previewManner();
      };
      mRow.append(mInput, mVal);

      const emoRow = document.createElement("div");
      emoRow.style.cssText = "display:flex;align-items:center;gap:6px;font-size:11px";
      const emoLabel = document.createElement("span");
      emoLabel.textContent = t("Окраска");
      emoLabel.style.opacity = ".7";
      const emoSelect = document.createElement("select");
      emoSelect.style.cssText =
        "flex:1;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.05);" +
        "color:inherit;border-radius:7px;padding:3px 5px;font:inherit;font-size:11px";
      emoSelect.style.colorScheme = "dark";
      const savedStyle = charSettingsFor(packKey(key));
      let curEmo = savedStyle.emotion || "";
      // Старые персонажи со своим темпом: раньше ползунок применялся всегда,
      // теперь он живёт внутри «Настроить» — не теряем их настройку.
      if (!curEmo && Number(savedStyle.speed) && Math.abs(Number(savedStyle.speed) - 1) > 0.01) {
        curEmo = "custom";
      }
      for (const [value, label] of [
        ["", "Без окраски"],
        ["up", "Бодро"],
        ["think", "Задумчиво"],
        ["down", "Устало"],
        ["custom", "Настроить"],
      ]) {
        const opt = document.createElement("option");
        opt.value = value;
        opt.textContent = t(label);
        opt.selected = value === curEmo;
        emoSelect.appendChild(opt);
      }
      const syncSpeedRow = () => {
        mRow.style.display = emoSelect.value === "custom" ? "flex" : "none";
      };
      emoSelect.onchange = () => {
        syncSpeedRow();
        saveCharSetting(packKey(key), { emotion: emoSelect.value });
        if (packKey(key) === packKey(voice) && currentSid) {
          bridge("/voice", voicePayload(currentSid, key)).catch(() => {});
        }
        previewManner();
      };
      emoRow.append(emoLabel, emoSelect);
      // Предпросмотр манеры: пробная фраза этим персонажем, скорость и окраска
      // с элементов панели уходят прямо в /test, не дожидаясь записи за чатом.
      const previewManner = () => {
        const custom = emoSelect.value === "custom";
        const engine = custom ? engineSpeed(mInput.value) : emoSpeed(emoSelect.value);
        bridge("/test", {
          sid: currentSid || "",
          voice: charVoice(key),
          speed: engine,
          emotion: custom ? speedEmotion(engine) : emoSelect.value,
        }).catch(() => {});
      };
      vBody.appendChild(emoRow);
      vBody.appendChild(mRow);
      syncSpeedRow();
      hint(
        "Окраска задаёт и интонацию, и темп: бодро — быстрее, устало — медленнее. «Настроить» — свой темп, окраска подберётся по нему. Реплика прозвучит сразу после изменения.",
        vBody,
      );

      // Строки списка голосов: подсветку обновляем на месте, панель не перерисовываем.
      const voiceRows = [];
      const refreshVoiceSelection = () => {
        vCur.textContent = tf("сейчас: {v}", { v: labelOf(pickedVoice() || defaultVoiceOf()) });
        refreshVoiceWarn();
        for (const item of voiceRows) {
          item.row.setActive(item.id ? !isDefaultVoice() && item.id === pickedVoice() : isDefaultVoice());
        }
      };

      const bindVoice = (id) => {
        const value = id || defaultVoiceOf();
        // Пример озвучиваем именно выбранным голосом (rawVoice), иначе playClip
        // брал голос персонажа из настроек и звучал прежний выбор. Если своего
        // сэмпла у голоса нет — говорим нейтральную фразу, а не молчим.
        const sample = (LINES.samples && (LINES.samples[id] || LINES.samples[key])) || null;
        const text =
          (sample && sample.text) ||
          (voiceLang() === "en" ? pickClip(EN_SAMPLE) : "Привет. Это мой голос.");
        if (text) playClip({ text }, text, value, true);
        const lang = voiceLang();
        const byLang = { ...(charSettingsFor(key).voiceByLang || {}) };
        byLang[lang] = value;
        saveCharSetting(key, lang === "ru" ? { voiceByLang: byLang, voice: value } : { voiceByLang: byLang });
        charVoices[key] = value;
        bridge("/charvoice", { charId: key, voice: value }).catch(() => {});
        if (key === packKey(voice) && currentSid) {
          bridge("/voice", { ...voicePayload(currentSid, key), voice: value }).catch(() => {});
        }
        refreshVoiceSelection();
      };

      if (!voiceCatalog || !installedVoices) {
        const loading = document.createElement("div");
        loading.textContent = "загружаю голоса…";
        loading.style.cssText = "opacity:.5;font-size:11px";
        vList.appendChild(loading);
        bridge("/voices")
          .then((data) => {
            voiceCatalog = (data && data.voices) || [];
            // Старые сборки моста не знают про installed: тогда пусто.
            installedVoices = Array.isArray(data && data.installed) ? data.installed : [];
            temperPresets = (data && data.tempers) || temperPresets;
            ttsEngine = data && data.engine !== false;
            renderPanel();
          })
          .catch(() => {});
      } else {
        const catalog = (voiceCatalog || []).filter((v) => (v.lang || "ru") === voiceLang());
        for (const v of catalog) {
          const row = vRow(
            activeLang === "ru" ? v.label : v.labelEn || v.label,
            v.id === pickedVoice() && !isDefaultVoice(),
            () => bindVoice(v.id),
          );
          voiceRows.push({ id: v.id, row });
          vList.appendChild(row);
        }
        const defRow = vRow(
          "По умолчанию",
          isDefaultVoice(),
          () => bindVoice(null),
          "margin-top:2px;opacity:.85;justify-content:center",
        );
        voiceRows.push({ id: null, row: defRow });
        vList.appendChild(defRow);
        refreshVoiceSelection();
      }

      // Озвучка ответа: выключено, кратко или полностью — своё у каждого персонажа.
      const sBody = collapsible("Озвучка ответа", "speech", box);
      const SPEECH_LABELS = [
        ["silent", "Выключено"],
        ["summary", "Кратко"],
        ["full", "Полностью"],
      ];
      const sList = keepScroll(document.createElement("div"), "speech");
      sList.style.cssText = "max-height:132px;overflow-y:auto;display:flex;flex-direction:column;gap:4px";
      const speechRows = [];
      const speechNote = document.createElement("div");
      speechNote.textContent = t("озвучки не будет");
      speechNote.style.cssText = "font-size:11px;opacity:.55;margin-top:6px";
      const speechWarn = document.createElement("div");
      speechWarn.textContent = t("Нужно выбрать вспомогательную модель");
      speechWarn.style.cssText = "display:none;color:#ff6b6b;font-size:10px;line-height:1.4;margin-top:6px";

      const speechFor = () => charSettingsFor(key).speech || speechMode || "summary";
      const refreshSpeech = () => {
        const cur = speechFor();
        for (const item of speechRows) item.row.setActive(item.mode === cur);
        speechNote.style.display = cur === "silent" ? "block" : "none";
        speechWarn.style.display = cur !== "silent" && modelDisabled === true ? "block" : "none";
        speechDetail.wrap.style.display = cur === "summary" ? "block" : "none";
      };

      const setSpeech = (mode) => {
        saveCharSetting(key, { speech: mode });
        if (key === packKey(voice)) {
          speechMode = mode;
          bridge("/speech", { mode, sid: currentSid || "" }).catch(() => {});
        }
        refreshSpeech();
      };

      for (const [value, text] of SPEECH_LABELS) {
        const row = vRow(text, value === speechFor(), () => setSpeech(value));
        speechRows.push({ mode: value, row });
        sList.appendChild(row);
      }
      const speechDetail = detailSlider(
        charSettingsFor(key).detailSpeech === undefined ? 0.5 : charSettingsFor(key).detailSpeech,
        (v) => {
          saveCharSetting(key, { detailSpeech: v });
          sendLimits(key);
        },
      );
      sList.appendChild(speechDetail.wrap);
      sBody.appendChild(sList);
      sBody.appendChild(speechNote);
      sBody.appendChild(speechWarn);
      refreshSpeech();

      // Озвучка рассуждений: своя у каждого персонажа.
      const rBody = collapsible("Озвучка рассуждений", "reason", box);
      const rList = keepScroll(document.createElement("div"), "reason");
      rList.style.cssText = "max-height:132px;overflow-y:auto;display:flex;flex-direction:column;gap:4px";
      const reasonRows = [];
      const rTrans = document.createElement("label");
      rTrans.style.cssText =
        "display:flex;align-items:center;gap:8px;margin-top:6px;font-size:11px;cursor:pointer";
      const rTransCb = document.createElement("input");
      rTransCb.type = "checkbox";
      rTransCb.style.cssText = "width:14px;height:14px;margin:0;accent-color:#5b8dee;cursor:pointer";
      const rTransText = document.createElement("span");
      rTransText.textContent = tf("Переводить на {lang}", { lang: t(LANG_NAME[activeLang]) });
      rTrans.append(rTransCb, rTransText);
      rTransCb.onchange = () => setReason({ translate: rTransCb.checked });

      const reasonFor = () => charSettingsFor(key).reason || reasonState || { mode: "off", translate: true };
      const reasonWarn = document.createElement("div");
      reasonWarn.textContent = t("Нужно выбрать вспомогательную модель");
      reasonWarn.style.cssText = "display:none;color:#ff6b6b;font-size:10px;line-height:1.4;margin-top:6px";

      const refreshReason = () => {
        const st = reasonFor();
        for (const item of reasonRows) item.row.setActive(item.mode === st.mode);
        rTransCb.checked = Boolean(st.translate);
        rList.style.opacity = st.mode === "off" ? ".5" : "1";
        reasonDetail.wrap.style.display = st.mode === "brief" ? "block" : "none";
        reasonWarn.style.display = st.mode !== "off" && modelDisabled === true ? "block" : "none";
      };

      const setReason = (patch) => {
        const next = { ...reasonFor(), ...patch };
        saveCharSetting(key, { reason: next });
        if (key === packKey(voice)) {
          reasonState = next;
          bridge("/speech", { reason: next, sid: currentSid || "" }).catch(() => {});
        }
        refreshReason();
      };

      for (const [value, text] of REASON_LABELS) {
        const row = vRow(text, false, () => setReason({ mode: value }));
        reasonRows.push({ mode: value, row });
        rList.appendChild(row);
      }
      const reasonDetail = detailSlider(
        charSettingsFor(key).detailReason === undefined ? 0.5 : charSettingsFor(key).detailReason,
        (v) => {
          saveCharSetting(key, { detailReason: v });
          sendLimits(key);
        },
      );
      rList.appendChild(reasonDetail.wrap);
      refreshReason();
      rBody.append(rList, rTrans, reasonWarn);

    } else if (view.name === "model") {
      head("Вспомогательная модель");
      const box = boxEl();

      const desc = document.createElement("div");
      desc.textContent = t(
        "Не читает и не озвучивает ответы сама: сжимает текст для «Кратко» и переводит рассуждения на язык озвучки, если включён перевод. Локальные и бесплатные модели — в начале списка. Если модель недоступна, персонаж молчит: машинного перевода нет.",
      );
      desc.style.cssText = "font-size:10px;line-height:1.45;opacity:.55;margin:0 0 2px 2px";
      box.appendChild(desc);

      // Включение вспомогательной модели: при «Отключено» пересказ и перевод не
      // зовут LLM, поэтому список моделей и поиск по нему не нужны.
      const modelRow = document.createElement("div");
      modelRow.style.cssText = "margin:2px 0 6px;font-size:11px";
      const modelLabel = document.createElement("div");
      modelLabel.textContent = t("Вспомогательная модель");
      modelLabel.style.cssText = "margin-bottom:4px";
      const modelSel = document.createElement("select");
      modelSel.style.cssText =
        "display:block;width:100%;font:inherit;font-size:11px;padding:3px 6px;border-radius:7px;cursor:pointer;color:inherit;" +
        "border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.05)";
      for (const [val, label] of [
        ["on", "Включено"],
        ["off", "Отключено"],
      ]) {
        const opt = document.createElement("option");
        opt.value = val;
        opt.textContent = t(label);
        modelSel.appendChild(opt);
      }
      modelRow.appendChild(modelLabel);
      modelRow.appendChild(modelSel);

      // Строка над поиском: полное имя модели. В покое — выбранная модель, а
      // при наведении на строку списка — та модель целиком (в списке она режется
      // по ширине панели).
      const mInfo = document.createElement("div");
      mInfo.style.cssText =
        "font-family:ui-monospace,Menlo,monospace;font-size:9.5px;line-height:1.35;opacity:.55;" +
        "margin:0 2px 8px;min-height:26px;overflow-wrap:anywhere";
      const currentInfo = () => {
        const cur = modelsData && modelsData.current;
        return cur && cur.providerID && cur.id ? `${cur.providerID}/${cur.id}` : t("Модель не выбрана");
      };
      mInfo.textContent = currentInfo();
      // Порядок: селект, строка модели, потом коллапс со списком (он сам
      // дописывается в box при создании).
      box.append(modelRow, mInfo);

      // Список моделей убран в раскрывающийся блок: панель не разрастается,
      // а строка с выбранной моделью остаётся на виду над ним.
      const mBody = collapsible("Список моделей", "models", box);
      const mBlock = mBody.parentElement;
      // Поиск, кнопка «Показать ещё» и счётчик должны стоять по левому краю
      // панели, без отступа, который коллапс даёт вложенным блокам.
      mBody.style.paddingLeft = "0";

      const mList = keepScroll(document.createElement("div"), "model");
      mList.style.cssText = "max-height:220px;overflow-y:auto;overflow-x:hidden;display:flex;flex-direction:column;gap:4px";
      // Отступ для строк моделей даём контейнеру, а кнопку «Показать ещё» и
      // счётчик тянем назад: margin-left у самих строк давал горизонтальный скролл.
      mList.style.paddingLeft = "10px";
      const mSearch = document.createElement("input");
      mSearch.type = "text";
      mSearch.placeholder = t("Поиск модели");
      mSearch.value = modelQuery;
      mSearch.style.cssText =
        "width:100%;box-sizing:border-box;font:inherit;font-size:11px;padding:4px 7px;margin-bottom:10px;" +
        "border:1px solid rgba(255,255,255,.16);border-radius:7px;background:rgba(255,255,255,.04);color:inherit";
      mSearch.oninput = () => {
        modelQuery = mSearch.value;
        modelLimit = 40;
        renderModels();
      };
      mSearch.onclick = (ev) => ev.stopPropagation();
      mBody.append(mSearch, mList);

      const syncModelMode = () => {
        const off = modelDisabled === true;
        modelSel.value = off ? "off" : "on";
        // Выключено — только сам селект, как раньше. Включено — строка модели
        // и сворачиваемый список, чтобы панель не разрасталась.
        mInfo.style.display = off ? "none" : "";
        mBlock.style.display = off ? "none" : "";
      };
      modelSel.onchange = () => {
        const off = modelSel.value === "off";
        modelDisabled = off;
        syncModelMode();
        bridge("/model", { disabled: off }).catch(() => {});
        if (!off && !modelsLoaded) loadModels();
      };
      syncModelMode();

      const modelRows = [];

      const renderModels = (data) => {
        if (data) modelsData = data;
        syncModelMode();
        mInfo.textContent = currentInfo();
        mList.textContent = "";
        modelRows.length = 0;
        const models = (modelsData && modelsData.models) || [];
        const current = (modelsData && modelsData.current) || {};
        // Порядок приходит с моста: локальные, затем бесплатные.
        const q = modelQuery.trim().toLowerCase();
        const matches = models.filter((m) => {
          if (!q) return true;
          return `${m.name} ${m.providerID}/${m.id}`.toLowerCase().includes(q);
        });
        // Сначала локальные и бесплатные. Если таких нет вовсе (все провайдеры
        // платные), показываем весь список: пустая панель хуже, чем модель
        // не из начала списка.
        const preferred = matches.filter((m) => m.local || m.free);
        const free = preferred.length ? preferred : matches;
        const shown = free.slice(0, modelLimit);
        if (!shown.length) {
          const empty = document.createElement("div");
          empty.textContent = t(
            data && (data.error || data.source === "error")
              ? "не удалось получить список"
              : models.length
                ? "ничего не найдено"
                : "локальных и бесплатных моделей нет",
          );
          empty.style.cssText = "opacity:.5;font-size:11px";
          mList.appendChild(empty);
          // Мост мог быть ещё не готов на старте окна — даём перезапросить,
          // не закрывая настройки.
          const retry = document.createElement("button");
          retry.type = "button";
          retry.textContent = t("Обновить список");
          retry.style.cssText =
            "margin:6px 0 0;padding:4px 8px;font:inherit;font-size:11px;cursor:pointer;border-radius:7px;" +
            "border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.05);color:inherit";
          retry.onclick = (ev) => {
            ev.stopPropagation();
            loadModels(true);
          };
          mList.appendChild(retry);
          return;
        }
        for (const m of shown) {
          const active = m.providerID === current.providerID && m.id === current.id;
          const label = m.local
            ? tf("{name} ({provider}) · локальная", { name: m.name, provider: m.providerID })
            : tf("{name} ({provider})", { name: m.name, provider: m.providerID });
          const row = vRow(label, active, () => {
            modelDisabled = false;
            syncModelMode();
            for (const item of modelRows) item.row.setActive(item.model === m);
            const full = `${m.providerID}/${m.id}`;
            bridge("/model", { providerID: m.providerID, id: m.id })
              .then((res) => {
                if (res && res.current) modelsData = { ...modelsData, current: res.current };
                mInfo.textContent = full;
              })
              .catch(() => {});
          });
          row.title = `${m.providerID}/${m.id}`;
          // Строка над поиском: наведение показывает модель целиком.
          row.onmouseenter = () => {
            mInfo.textContent = `${m.providerID}/${m.id}`;
          };
          row.onmouseleave = () => {
            mInfo.textContent = currentInfo();
          };
          row.onfocus = row.onmouseenter;
          row.onblur = row.onmouseleave;
          modelRows.push({ model: m, row });
          mList.appendChild(row);
        }
        if (free.length > shown.length) {
          const more = document.createElement("button");
          more.type = "button";
          more.textContent = tf("Показать ещё {n}", { n: Math.min(40, free.length - shown.length) });
          more.style.cssText =
            "margin-left:-10px;margin-top:4px;padding:4px 8px;font:inherit;font-size:11px;cursor:pointer;border-radius:7px;" +
            "border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.05);color:inherit";
          more.onclick = (ev) => {
            ev.stopPropagation();
            modelLimit += 40;
            renderModels();
          };
          mList.appendChild(more);
          const left = document.createElement("div");
          left.textContent = tf("всего подходит: {n}", { n: free.length });
          left.style.cssText = "margin-left:-10px;opacity:.4;font-size:10px;padding:2px 7px";
          mList.appendChild(left);
        }
      };

      const loadModels = (force) => {
        // Кеш пустого ответа не держим: мост мог ещё не подняться, когда окно
        // стартовало. При пустом списке пробуем ещё раз при открытии раздела.
        if (!force && modelsLoaded && modelsData && ((modelsData.models || []).length || modelsData.error)) {
          renderModels();
          centerActive("model");
          return;
        }
        if (modelsLoading) return;
        modelsLoading = true;
        mList.textContent = "";
        const noteEl = document.createElement("div");
        noteEl.textContent = t("загружаю…");
        noteEl.style.cssText = "opacity:.5;font-size:11px";
        mList.appendChild(noteEl);
        bridge("/models")
          .then((data) => {
            const list = (data && data.models) || [];
            // Пустой ответ не считаем загруженным, иначе панель останется
            // пустой до Cmd+R.
            modelsLoaded = list.length > 0;
            modelsLoading = false;
            if (data && data.disabled !== undefined) modelDisabled = Boolean(data.disabled);
            renderModels(data);
            centerActive("model");
          })
          .catch(() => {
            modelsLoading = false;
            noteEl.textContent = t("мост недоступен");
          });
      };
      loadModels();
    } else if (view.name === "extra") {
      head("Общие настройки");
      const box = boxEl();
      hint("Общие настройки движка: действуют на всех персонажей.", box);

      // Тихие часы: в этом окне персонаж молчит сам, режим озвучки не меняется.
      const qBox = document.createElement("div");
      qBox.style.cssText = "margin-top:10px;display:flex;flex-direction:column;gap:6px";
      const qTop = document.createElement("div");
      qTop.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:8px";
      const qLabel = document.createElement("span");
      qLabel.textContent = t("Тихие часы");
      qLabel.style.cssText = "font-size:11px;opacity:.75";
      const qToggle = document.createElement("button");
      qToggle.type = "button";
      qToggle.style.cssText =
        "border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.04);color:inherit;border-radius:7px;padding:3px 9px;font-size:11px;cursor:pointer";
      qToggle.textContent = t("выкл");
      const qTimes = document.createElement("div");
      qTimes.style.cssText = "display:flex;align-items:center;gap:6px;font-size:11px;opacity:.8";
      const timeInput = (value) => {
        const el = document.createElement("input");
        el.type = "time";
        el.value = value;
        el.style.cssText =
          "border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.04);color:inherit;border-radius:6px;padding:2px 4px;font-size:11px";
        el.style.colorScheme = "dark";
        return el;
      };
      const qFrom = timeInput(quietState.from);
      const qTo = timeInput(quietState.to);
      const qDash = document.createElement("span");
      qDash.textContent = "—";
      qDash.style.opacity = ".6";
      qTimes.append(qFrom, qDash, qTo);

      const refreshQuiet = () => {
        qToggle.textContent = t(quietState.on ? "вкл" : "выкл");
        qToggle.style.borderColor = quietState.on ? "rgba(120,180,255,.6)" : "rgba(255,255,255,.16)";
        qToggle.style.background = quietState.on ? "rgba(80,130,220,.18)" : "rgba(255,255,255,.04)";
        qFrom.value = quietState.from;
        qTo.value = quietState.to;
        qTimes.style.opacity = quietState.on ? ".85" : ".45";
      };
      const saveQuiet = (patch) => {
        quietState = { ...quietState, ...patch };
        refreshQuiet();
        bridge("/speech", { quiet: quietState, sid: currentSid || "" }).catch(() => {});
      };
      qToggle.onclick = () => saveQuiet({ on: !quietState.on });
      qFrom.onchange = () => saveQuiet({ from: qFrom.value || quietState.from });
      qTo.onchange = () => saveQuiet({ to: qTo.value || quietState.to });
      qTop.append(qLabel, qToggle);
      qBox.append(qTop, qTimes);
      refreshQuiet();
      box.appendChild(qBox);

      // Память против скорости: держать движок загруженным или поднимать на фразу.
      const memRow = document.createElement("label");
      memRow.style.cssText =
        "display:flex;align-items:center;gap:8px;margin-top:10px;font-size:11px;cursor:pointer";
      const memCb = document.createElement("input");
      memCb.type = "checkbox";
      memCb.checked = keepAlive;
      memCb.style.cssText = "width:14px;height:14px;margin:0;accent-color:#5b8dee;cursor:pointer";
      const memText = document.createElement("span");
      memText.textContent = t("Держать движок в памяти");
      memRow.append(memCb, memText);
      const memHint = document.createElement("div");
      memHint.style.cssText = "font-size:10px;line-height:1.4;opacity:.5;margin:4px 0 0 2px";
      const refreshMem = () => {
        memCb.checked = keepAlive;
        memHint.textContent = t(
          keepAlive
            ? "движок занимает ~1.7 ГБ и отвечает за полсекунды"
            : "по требованию: каждая фраза ~9 с на загрузку, память свободна",
        );
      };
      memCb.onchange = () => {
        keepAlive = memCb.checked;
        refreshMem();
        bridge("/speech", { keepAlive, sid: currentSid || "" }).catch(() => {});
      };
      refreshMem();
      box.append(memRow, memHint);

      // Переключатели окна: у каждого свой цвет и подпись, чтобы не плодить разметку.
      const flagRow = (label, hintText, checked, onChange) => {
        const row = document.createElement("label");
        row.style.cssText =
          "display:flex;align-items:center;gap:8px;margin-top:8px;font-size:11px;cursor:pointer";
        const cb = document.createElement("input");
        cb.type = "checkbox";
        cb.checked = Boolean(checked);
        cb.style.cssText = "width:14px;height:14px;margin:0;accent-color:#5b8dee;cursor:pointer";
        const text = document.createElement("span");
        text.textContent = t(label);
        cb.onchange = () => onChange(cb.checked);
        row.append(cb, text);
        box.appendChild(row);
        if (hintText) {
          const h = document.createElement("div");
          h.style.cssText = "font-size:10px;line-height:1.4;opacity:.5;margin:3px 0 0 22px";
          h.textContent = t(hintText);
          box.appendChild(h);
        }
        return cb;
      };

      // Пузырь: три режима — галочкой их не различить, поэтому селект.
      // Подпись отдельной строкой: в узкой колонке она переносилась на три
      // строки и сжимала селект до нечитаемого.
      const bubbleRow = document.createElement("div");
      bubbleRow.style.cssText = "margin-top:10px;font-size:11px";
      const bubbleLabel = document.createElement("div");
      bubbleLabel.textContent = t("Пузырь с текстом");
      bubbleLabel.style.cssText = "margin-bottom:4px";
      const bubbleSel = document.createElement("select");
      bubbleSel.style.cssText =
        "display:block;width:100%;font:inherit;font-size:11px;padding:3px 6px;border-radius:7px;cursor:pointer;color:inherit;" +
        "border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.05)";
      for (const [val, label] of [
        ["off", "Не показывать"],
        ["mute", "Только при отключённом звуке"],
        ["always", "Показывать всегда"],
      ]) {
        const opt = document.createElement("option");
        opt.value = val;
        opt.textContent = t(label);
        bubbleSel.appendChild(opt);
      }
      bubbleSel.value = BUBBLE_MODES.includes(uiPrefs.bubble) ? uiPrefs.bubble : "mute";
      bubbleSel.onchange = () => {
        saveUiPref({ bubble: bubbleSel.value });
        paintBubble();
      };
      bubbleRow.append(bubbleLabel, bubbleSel);
      const bubbleHint = document.createElement("div");
      bubbleHint.style.cssText = "font-size:10px;line-height:1.4;opacity:.5;margin:4px 0 0 2px";
      bubbleHint.textContent = t(
        "Короткая фраза, которую персонаж говорит сейчас. Если озвучка ответа или рассуждений выключена, пузырь не появляется.",
      );
      box.append(bubbleRow, bubbleHint);

      // Расположение: общее для всех, у кого не выбрана своя сторона.
      const posRow = document.createElement("div");
      posRow.style.cssText = "margin-top:10px;font-size:11px";
      const posLabel = document.createElement("div");
      posLabel.textContent = t("Расположение персонажа");
      posLabel.style.cssText = "margin-bottom:4px";
      const posSel = document.createElement("select");
      posSel.style.cssText = bubbleSel.style.cssText;
      for (const [val, label] of [
        ["left", "Слева"],
        ["right", "Справа"],
      ]) {
        const opt = document.createElement("option");
        opt.value = val;
        opt.textContent = t(label);
        posSel.appendChild(opt);
      }
      posSel.value = SIDES.includes(uiPrefs.side) ? uiPrefs.side : "left";
      const posHint = document.createElement("div");
      posHint.style.cssText =
        bubbleHint.style.cssText + ";display:none;color:#f0a24a;opacity:.95;margin-top:6px";
      // Показываем только после смены: иначе подсказка висит постоянно и
      // читается как ошибка ещё до того, как что-то выбрали.
      posHint.textContent = t(
        "Применится не ко всем: у персонажей со своей стороной останется та, что выбрана в их настройках.",
      );
      posSel.onchange = () => {
        saveUiPref({ side: posSel.value });
        applySide(voice);
        posHint.style.display = "block";
      };
      posRow.append(posLabel, posSel);
      box.append(posRow, posHint);
      flagRow("Горячие клавиши", "⌘/Ctrl+Shift+M — звук, +S — стоп, +A — панель.", uiPrefs.keys, (on) =>
        saveUiPref({ keys: on }),
      );

      // Настройки персонажей — в файл и обратно: перенос между окнами и машинами.
      const ioRow = document.createElement("div");
      ioRow.style.cssText = "display:flex;gap:6px;margin-top:10px";
      const ioBtn = (label) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = t(label);
        btn.style.cssText =
          // min-width:0 — иначе flex-элемент не даёт тексту переноситься и
          // кнопки вылезают за панель.
          "flex:1;min-width:0;padding:5px 6px;border-radius:7px;cursor:pointer;font:inherit;font-size:10px;" +
          "line-height:1.25;white-space:normal;overflow-wrap:anywhere;color:inherit;" +
          "border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.05)";
        return btn;
      };
      const ioHint = document.createElement("div");
      ioHint.style.cssText = "font-size:10px;line-height:1.4;opacity:.5;margin:4px 0 0 2px";
      const exportBtn = ioBtn("Экспортировать настройки");
      exportBtn.onclick = (ev) => {
        ev.stopPropagation();
        bridge("/settings/export", {
          chars: charSettings,
          ui: uiPrefs,
          pack: activePack,
          lang: activeLang,
        })
          .then((data) => {
            ioHint.textContent = data && data.path ? tf("Сохранено: {p}", { p: data.path }) : t("Не сохранилось");
          })
          .catch(() => {
            ioHint.textContent = t("Не сохранилось");
          });
      };
      const importBtn = ioBtn("Импортировать настройки");
      importBtn.onclick = (ev) => {
        ev.stopPropagation();
        bridge("/settings/import")
          .then((data) => {
            if (!data || !data.chars || typeof data.chars !== "object") {
              ioHint.textContent = t("Файла нет");
              return;
            }
            charSettings = { ...charSettings, ...data.chars };
            try {
              localStorage.setItem(CHAR_SETTINGS_KEY, JSON.stringify(charSettings));
            } catch (e) {}
            if (data.ui && typeof data.ui === "object") saveUiPref(data.ui);
            ioHint.textContent = tf("Загружено персонажей: {n}", { n: Object.keys(data.chars).length });
            applySide(voice);
            renderPanel();
          })
          .catch(() => {
            ioHint.textContent = t("Файла нет");
          });
      };
      ioRow.append(exportBtn, importBtn);
      box.append(ioRow, ioHint);

    } else if (view.name === "stats") {
      head("Дополнительно");
      const box = boxEl();

      const stText = document.createElement("div");
      stText.style.cssText = "font-size:11px;line-height:1.5;opacity:.8";
      const stReset = document.createElement("button");
      stReset.type = "button";
      stReset.textContent = t("Сбросить");
      stReset.style.cssText =
        "margin-top:6px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.04);color:inherit;border-radius:7px;padding:3px 9px;font-size:11px;cursor:pointer;align-self:flex-start";
      const refreshStats = () => {
        const mins = Math.floor(stats.ms / 60000);
        const secs = Math.round((stats.ms % 60000) / 1000);
        stText.textContent = tf("Озвучено ответов: {n} · всего речи: {m} мин {s} с", { n: stats.count, m: mins, s: secs });
      };
      stReset.onclick = () => {
        stats.count = 0;
        stats.ms = 0;
        saveStats();
        refreshStats();
      };
      refreshStats();
      box.append(stText, stReset);

      // Логи: по умолчанию выключены, включаются галочкой. Показывают,
      // получал ли этот чат правила общения, и хвост журнала плагина.
      const logsRow = document.createElement("label");
      logsRow.style.cssText = "display:flex;align-items:center;gap:8px;margin-top:10px;font-size:11px;cursor:pointer";
      const logsCb = document.createElement("input");
      logsCb.type = "checkbox";
      logsCb.checked = Boolean(uiPrefs.logs);
      logsCb.style.cssText = "width:14px;height:14px;accent-color:#5b8dee;cursor:pointer";
      logsCb.onclick = (ev) => ev.stopPropagation();
      const logsLabel = document.createElement("span");
      logsLabel.textContent = t("Показывать логи");
      logsRow.append(logsCb, logsLabel);

      const logBox = document.createElement("pre");
      logBox.style.cssText =
        "margin:6px 0 0;padding:6px 7px;border-radius:7px;background:rgba(0,0,0,.25);" +
        "font-family:ui-monospace,Menlo,monospace;font-size:9px;line-height:1.35;" +
        "max-height:150px;overflow:auto;white-space:pre-wrap;word-break:break-word;opacity:.85";

      const refreshLog = () => {
        if (!uiPrefs.logs) {
          logBox.style.display = "none";
          return;
        }
        logBox.style.display = "block";
        logBox.textContent =
          chatRules === null
            ? t("правила чата: неизвестно")
            : chatRules
              ? t("правила чата: выданы")
              : t("правила чата: ещё нет");
        bridge("/log?lines=15")
          .then((data) => {
            const lines = (data && data.lines) || [];
            if (lines.length) logBox.textContent += "\n" + lines.join("\n");
          })
          .catch(() => {});
      };
      logsCb.onchange = () => {
        saveUiPref({ logs: logsCb.checked });
        refreshLog();
      };
      refreshLog();
      box.append(logsRow, logBox);


      // Донат: список кошельков из DONATE. Пока он пуст — вежливая заглушка.
      const donHead = document.createElement("div");
      donHead.textContent = t("Поддержать автора");
      donHead.style.cssText = "margin-top:14px;font-size:11px;font-weight:600";
      const donHint = document.createElement("div");
      donHint.style.cssText = "font-size:10px;line-height:1.4;opacity:.55;margin:4px 0 6px";
      donHint.textContent = t("Плагин бесплатный и работает офлайн. Если он пригодился — вот кошельки.");
      box.append(donHead, donHint);
      if (!DONATE.length) {
        const soon = document.createElement("div");
        soon.textContent = t("Кошельки скоро появятся.");
        soon.style.cssText = "font-size:10px;opacity:.45";
        box.appendChild(soon);
      }
      for (const card of DONATE) {
        const row = document.createElement("button");
        row.type = "button";
        row.title = t("Нажми, чтобы скопировать");
        row.style.cssText =
          "display:flex;flex-direction:column;gap:2px;width:100%;box-sizing:border-box;text-align:left;" +
          "padding:5px 8px;margin-bottom:4px;border-radius:7px;cursor:pointer;font:inherit;font-size:10px;color:inherit;" +
          "border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.04)";
        const netEl = document.createElement("span");
        netEl.textContent = card.net || "";
        netEl.style.cssText = "font-weight:600;font-size:10px;opacity:.75";
        const addrEl = document.createElement("span");
        addrEl.textContent = card.addr || "";
        addrEl.style.cssText = "font-family:ui-monospace,Menlo,monospace;overflow-wrap:anywhere;opacity:.9";
        row.append(netEl, addrEl);
        if (card.note) {
          const noteEl = document.createElement("span");
          noteEl.textContent = t(card.note);
          noteEl.style.cssText = "font-size:9px;opacity:.5";
          row.appendChild(noteEl);
        }
        row.onclick = (ev) => {
          ev.stopPropagation();
          const back = () => {
            addrEl.textContent = t("Скопировано");
            setTimeout(() => {
              addrEl.textContent = card.addr || "";
            }, 1200);
          };
          try {
            navigator.clipboard.writeText(card.addr || "").then(back, () => {});
          } catch (e) {}
        };
        box.appendChild(row);
      }
    }

    restoreScroll();
  };

  let panelOpen = false;
  // Открытие панели возвращает туда, где её закрыли: раздел помним 5 минут,
  // позже шестерёнка снова открывает главную страницу.
  const PANEL_MEMORY = 5 * 60 * 1000;
  let panelClosedAt = 0;
  let panelView = { name: "root" };
  // черновик формы «Создать персонажа» — живёт между перерисовками панели.
  let createForm = null;
  const togglePanel = (on) => {
    const next = on === undefined ? !panelOpen : on;
    if (next && !panelOpen) {
      if (!(panelClosedAt && Date.now() - panelClosedAt < PANEL_MEMORY)) {
        panelView = { name: "root" };
      }
      panelOpen = true;
      renderPanel();
    } else if (!next && panelOpen) {
      panelClosedAt = Date.now();
      panelOpen = false;
      // Список проектов закрывается вместе с настройками: при следующем
      // заходе он снова свёрнут, а не раскрывает прошлый проект.
      if (typeof sectionOpen === "object" && sectionOpen) sectionOpen.projects = false;
    }
    // Настройки перекрывают пузырь — при открытой панели он скрыт.
    paintBubble();
    hideTips();
    panel.style.display = panelOpen ? "block" : "none";
    gear.style.display = panelOpen ? "none" : "";
    gear.style.opacity = panelOpen ? "1" : "";
    swapBtn.style.display = panelOpen ? "none" : "";
    swapBtn.style.opacity = panelOpen ? "1" : "";
    muteBtn.style.display = panelOpen ? "none" : "";
    muteBtn.style.opacity = panelOpen ? "1" : "";
    const adultAge = userAge();
    adultBtn.style.display = panelOpen || adultAge === null || adultAge < 18 ? "none" : "";
    adultBtn.style.opacity = panelOpen ? "1" : "";
  };
  gear.onclick = (ev) => {
    ev.stopPropagation();
    hideTips(); // настройки открываются — статичная подсказка не нужна
    togglePanel();
  };
  // Клик мимо панели и мимо персонажа закрывает настройки.
  const onDocDown = (ev) => {
    if (!panelOpen) return;
    if (panel.contains(ev.target) || box.contains(ev.target)) return;
    togglePanel(false);
  };
  document.addEventListener("mousedown", onDocDown, true);
  box.onmouseenter = () => {
    gear.style.opacity = "1";
    swapBtn.style.opacity = "1";
    muteBtn.style.opacity = "1";
    adultBtn.style.opacity = "1";
    if (pluginOn()) {
      powerBtn.style.opacity = "1";
      repeatBtn.style.opacity = "1";
    }
  };
  box.onmouseleave = () => {
    hideTips();
    if (!panelOpen) {
      gear.style.opacity = "0";
      swapBtn.style.opacity = "0";
      muteBtn.style.opacity = "0";
      adultBtn.style.opacity = "0";
      if (pluginOn()) {
        powerBtn.style.opacity = "0";
        repeatBtn.style.opacity = "0";
      }
    }
  };
  // Выключенный плагин прячет box, поэтому кнопка питания должна показываться
  // и без наведения на персонажа.
  powerBtn.onmouseenter = () => {
    if (pluginOn()) powerBtn.style.opacity = "1";
  };
  powerBtn.onmouseleave = () => {
    if (pluginOn()) powerBtn.style.opacity = "0";
  };
  // Повтор лежит рядом с питанием и ведёт себя так же по наведению.
  repeatBtn.onmouseenter = () => {
    if (pluginOn()) repeatBtn.style.opacity = "1";
  };
  repeatBtn.onmouseleave = () => {
    hideTips();
    if (pluginOn()) repeatBtn.style.opacity = "0";
  };

  // Персонаж показывается только в реальном чате: на Home и в черновике
  // ctx.sessions.current() === undefined, там его нет.
  // Состояние нужно и субагенту: при открытом правом блоке он скрывается
  // вместе с основным персонажем, а не вылезает снизу поверх панели.
  let avatarVisible = false;
  const setVisible = (on) => {
    const show = on && pluginOn();
    avatarVisible = show;
    box.style.display = show ? "flex" : "none";
    // Спрайт субагента живёт в root рядом с box и иначе оставался бы на
    // экране при выключении плагина или закрытии чата.
    subBox.style.display = show ? "block" : "none";
    if (!show) hideSub();
  };
  setVisible(false);

  // Правый блок (side region) съедает ширину колонки, и персонаж начинает
  // перекрывать поле ввода — на это время его прячем.
  const sideOpen = (session) => {
    try {
      return !!(ctx.layout && ctx.layout.side && ctx.layout.side.opened(session));
    } catch (e) {
      return false;
    }
  };
  const refreshVisibility = () => {
    const session = ctx.sessions.current();
    if (!session || !session.id) {
      setVisible(false);
      return;
    }
    setVisible(!sideOpen(session));
  };

  // Кнопка питания: когда плагин выключен, она единственная остаётся на экране.
  const paintPower = () => {
    const on = pluginOn();
    powerBtn.setAttribute("aria-label", t(on ? "Выключить плагин" : "Включить плагин"));
    refreshTip(powerBtn);
    powerBtn.style.opacity = on ? "0" : "1";
    powerBtn.style.color = on ? "#ddd" : "#ffc2b8";
    powerBtn.style.borderColor = on ? "rgba(255,255,255,.25)" : "rgba(255,120,100,.75)";
    powerBtn.style.background = on ? "rgba(20,20,24,.78)" : "rgba(70,20,20,.92)";
    paintRepeat();
  };
  powerBtn.onclick = (ev) => {
    ev.stopPropagation();
    const next = !pluginOn();
    saveUiPref({ enabled: next });
    if (!next) {
      stopAll();
      togglePanel(false);
      if (moodState.value !== "awake") setMood("awake");
    }
    bridge("/power", { on: next }).catch(() => {});
    paintPower();
    refreshVisibility();
    if (next) resetIdle();
  };
  paintPower();

  const syncSession = (session) => {
    if (!session || !session.id) {
      setVisible(false);
      return;
    }
    lastSid = session.id;
    const pkey = projectKeyOf(session);
    if (pkey && pkey !== projectDir) {
      projectDir = pkey;
      const name = projectPack(projectDir);
      if (name && packKnown(name) && name !== activePack) {
        setPack(name, false);
        // Пак грузится асинхронно: без повторной отрисовки персонаж остаётся
        // прозрачным кадром (EMPTY_FRAME), хотя привязка к чату уже есть.
        ensurePack(name)
          .then(() => {
            if (lastSid === session.id) apply(resolveVoice(session.id), true);
          })
          .catch(() => {});
      }
      if (panelOpen) renderPanel();
    }
    applyForSession(session.id);
    refreshVisibility();
  };
  try {
    createEffect(() => syncSession(ctx.sessions.current()));
  } catch (e) {}

  // side.opened() не всегда реактивен — подстраховываемся дешёвым опросом.
  // Заодно он ловит смену sid: ctx.sessions.current() после первого сообщения
  // нового чата тоже не всегда реактивен — без этого персонаж не создаётся.
  const sidePoll = setInterval(() => {
    refreshVisibility();
    try {
      const session = ctx.sessions.current();
      if (session && session.id && session.id !== lastSid) syncSession(session);
    } catch (e) {}
  }, 500);

  // --- Настроение: сон при простое, злость при ошибке, звук пробуждения ---
  try {
    const st = document.createElement("style");
    st.textContent = [
      "@keyframes x2ai-breathe{0%,100%{transform:translateY(0)}50%{transform:translateY(-2px)}}",
      // Сон — с наклоном: без него «дремлющий» стоит ровно и не читается.
      "@keyframes x2ai-sleep{0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-2px) rotate(-4.6deg)}}",
      // Злость — мелкая дрожь, чтобы красная подсветка читалась как эмоция.
      "@keyframes x2ai-rage{0%,100%{transform:translate(0,0) rotate(-1deg)}",
      "25%{transform:translate(-1px,0) rotate(-2deg)}50%{transform:translate(1px,0) rotate(0deg)}",
      "75%{transform:translate(-1px,1px) rotate(-1.6deg)}}",
      "@keyframes x2ai-zzz{0%{opacity:0;transform:translate(0,0) scale(.7)}25%{opacity:.85}",
      "100%{opacity:0;transform:translate(9px,-24px) scale(1.15)}}",
      "@keyframes x2ai-dot{0%,100%{opacity:.25;transform:translateY(0)}50%{opacity:1;transform:translateY(-2px)}}",
      // Реакции: всплывающая эмодзи/румянец — появляется и растворяется.
      "@keyframes x2ai-fx{0%{opacity:0;transform:translateX(-50%) translateY(4px) scale(.8)}",
      "18%{opacity:1}70%{opacity:.9}100%{opacity:0;transform:translateX(-50%) translateY(-14px) scale(1.05)}}",
    ].join("");
    document.head.appendChild(st);
  } catch (e) {}

  const zzz = document.createElement("div");
  zzz.textContent = "z";
  // Точки «синтезирую»: между концом ответа и стартом звука проходит до 30 с.
  const dots = document.createElement("div");
  dots.style.cssText = [
    "position:absolute",
    "right:-6px",
    "bottom:-2px",
    "display:none",
    "gap:2px",
    "pointer-events:none",
  ].join(";");
  for (let i = 0; i < 3; i++) {
    const d = document.createElement("span");
    d.style.cssText = [
      "width:3px",
      "height:3px",
      "border-radius:50%",
      "background:rgba(255,255,255,.85)",
      "box-shadow:0 1px 2px rgba(0,0,0,.5)",
      `animation:x2ai-dot 1.05s ease-in-out ${i * 0.16}s infinite`,
    ].join(";");
    dots.appendChild(d);
  }
  box.appendChild(dots);

  // Пузырь «думает»: показывается, когда озвучиваются рассуждения, а не ответ.
  const bubble = document.createElement("div");
  bubble.style.cssText = [
    "position:absolute",
    "left:0",
    "bottom:calc(100% + 8px)",
    "display:none",
    "padding:3px 7px 4px",
    "border-radius:9px",
    "background:rgba(140,175,255,.22)",
    "border:1px solid rgba(150,185,255,.45)",
    "font-size:11px",
    "line-height:1.35",
    "letter-spacing:0",
    "color:rgba(235,242,255,.9)",
    "pointer-events:auto",
    "cursor:pointer",
    "transition:opacity .3s ease, transform .3s ease",
  ].join(";");
  box.appendChild(bubble);

  // Текст живёт отдельным узлом: его подменяем на каждой новой фразе, а
  // кружочки-хвост (ниже) не затираются вместе с текстом.
  const bubbleText = document.createElement("span");
  bubbleText.textContent = "…";
  bubble.appendChild(bubbleText);

  // Хвост из кружочков, как в комиксах: звук выключен, а персонаж «говорит» —
  // значит от головы к пузырю идут точки вместо звуковой волны.
  // Висит под самим пузырём (не под авкой), поэтому кружочки всегда ниже
  // облачка и не наезжают на текст: пузырь растёт вверх, а хвост остаётся снизу.
  const bubbleTail = document.createElement("div");
  bubbleTail.style.cssText = [
    "position:absolute",
    "left:12px",
    "top:calc(100% + 2px)",
    "display:none",
    "flex-direction:column",
    "align-items:flex-start",
    "gap:2px",
    "pointer-events:none",
  ].join(";");
  for (const [size, shift] of [[7, 0], [5, 3], [3, 7]]) {
    const d = document.createElement("span");
    d.style.cssText = [
      `width:${size}px`,
      `height:${size}px`,
      "border-radius:50%",
      `margin-left:${shift}px`,
      "background:rgba(200,220,255,.75)",
      "box-shadow:0 1px 2px rgba(0,0,0,.45)",
    ].join(";");
    bubbleTail.appendChild(d);
  }
  bubble.appendChild(bubbleTail);

  // Пузырь рисуем одной функцией: при открытых настройках он всегда скрыт,
  // иначе висел бы поверх панели.
  let bubbleThinking = false;
  let bubbleKind = "answer"; // что в пузыре: ответ или рассуждения
  // Клик по пузырю = «убери», пока не придёт новая фраза: иначе следующий
  // опрос /state вернул бы его на место.
  let bubbleDismissed = false;
  // Один и тот же эффект на клик и на автоскрытие: проваливается и гаснет.
  const hideBubble = () => {
    if (!bubble.style.display || bubble.style.display === "none") return;
    bubbleDismissed = true;
    // Пузырь спрятан — «работа идёт» больше не держим: иначе персонаж
    // никогда не заснёт после мысли, показанной без звука.
    bubbleThinking = false;
    stopBubbleRotate();
    bubble.style.opacity = "0";
    bubble.style.transform = "translateY(5px) scale(.94)";
    setTimeout(() => {
      paintBubble();
      bubble.style.opacity = "1";
      bubble.style.transform = "";
    }, 320);
  };
  bubble.onclick = (event) => {
    if (event) event.stopPropagation();
    hideBubble();
  };
  // «Озвучка ответа» и «озвучка рассуждений» главнее пузыря: если канал
  // выключен, текст не показываем вовсе.
  const bubbleChannelOn = () => {
    if (bubbleKind === "reason") return Boolean(reasonState && reasonState.mode !== "off");
    const cs = charSettingsFor(packKey(voice));
    return (cs.speech || speechMode || "summary") !== "silent";
  };
  const paintBubble = () => {
    const hasLine = Boolean(bubbleText.textContent) && bubbleText.textContent !== "…";
    const mode = BUBBLE_MODES.includes(uiPrefs.bubble) ? uiPrefs.bubble : "mute";
    const want = mode === "always" ? true : mode === "mute" ? mutedState : false;
    // Пузырь — только в активном окне. Неактивное окно текст не рисует,
    // поэтому плагину не нужно и гнать туда перевод/сжатие (см. bubbleHidden).
    const show =
      pluginOn() && !panelOpen && want && !bubbleDismissed && bubbleChannelOn() && windowFocusedFlag &&
      (hasLine || bubbleThinking);
    bubble.style.display = show ? "block" : "none";
    // Кружочки вместо звука: только когда звук выключен.
    bubbleTail.style.display = show && mutedState ? "flex" : "none";
  };
  repaintBubble = paintBubble;

  // Мысли должны сменяться, а не висеть одной строкой: длинную фразу режем по
  // предложениям и листаем, пока висит пузырь.
  let bubbleThoughts = [];
  let bubbleThoughtIdx = 0;
  let bubbleRotate = null;
  let bubbleHideTimer = null;
  const stopBubbleRotate = () => {
    if (bubbleRotate) clearInterval(bubbleRotate);
    bubbleRotate = null;
  };
  const setBubbleText = (text) => {
    const clean = String(text || "").trim();
    // Новая фраза — пузырь снова имеет право появиться после клика-«убери».
    bubbleDismissed = false;
    bubble.style.opacity = "1";
    bubble.style.transform = "";
    // Через минуту фраза уходит сама, тем же эффектом, что и по клику.
    if (bubbleHideTimer) clearTimeout(bubbleHideTimer);
    bubbleHideTimer = setTimeout(hideBubble, 60000);
    bubbleThoughts = (clean.match(/[^.!?…]+[.!?…]*/g) || [])
      .map((s) => s.trim())
      .filter(Boolean);
    bubbleThoughtIdx = 0;
    bubbleText.textContent = bubbleThoughts[0] || clean;
    stopBubbleRotate();
    if (bubbleThoughts.length > 1) {
      bubbleRotate = setInterval(() => {
        if (bubble.style.display === "none") return;
        // Листаем по одному разу и останавливаемся на последней мысли:
        // по кругу старый текст всплывать не должен.
        if (bubbleThoughtIdx >= bubbleThoughts.length - 1) {
          stopBubbleRotate();
          return;
        }
        bubbleThoughtIdx += 1;
        bubbleText.textContent = bubbleThoughts[bubbleThoughtIdx];
      }, 4500);
    }
  };

  zzz.style.cssText = [
    "position:absolute",
    "right:-4px",
    "top:-2px",
    "font-size:13px",
    "line-height:1",
    "color:rgba(255,255,255,.8)",
    "text-shadow:0 1px 3px rgba(0,0,0,.55)",
    "opacity:0",
    "pointer-events:none",
  ].join(";");
  box.appendChild(zzz);

  // Сторона окна: общая настройка плюс своя у персонажа. Панель, кнопки и
  // пузырь переезжают вместе со спрайтом и прижимаются к тому же краю,
  // иначе на правой стороне они уезжают за границу окна.
  let sideReady = false;
  const charSide = (key) => {
    const own = charSettingsFor(packKey(key || voice)).side;
    if (SIDES.includes(own)) return own;
    return SIDES.includes(uiPrefs.side) ? uiPrefs.side : "left";
  };
  function applySide(key) {
    if (!sideReady) return;
    const right = charSide(key) === "right";
    box.style.left = right ? "auto" : "10px";
    box.style.right = right ? "10px" : "auto";
    for (const btn of [gear, muteBtn, swapBtn]) {
      btn.style.left = right ? "auto" : "0";
      btn.style.right = right ? "0" : "auto";
    }
    // Кнопка питания живёт в root, а не в box: у неё свой отступ от края,
    // такой же, как у box (10 px), иначе она съезжает к самому краю окна.
    powerBtn.style.left = right ? "auto" : "10px";
    powerBtn.style.right = right ? "10px" : "auto";
    panel.style.left = right ? "auto" : "0";
    panel.style.right = right ? "0" : "auto";
    bubble.style.left = right ? "auto" : "0";
    bubble.style.right = right ? "0" : "auto";
    bubbleTail.style.left = right ? "auto" : "12px";
    bubbleTail.style.right = right ? "12px" : "auto";
    bubbleTail.style.alignItems = right ? "flex-end" : "flex-start";
    const shifts = [0, 3, 7];
    for (let i = 0; i < bubbleTail.children.length; i++) {
      bubbleTail.children[i].style.marginLeft = right ? "0" : `${shifts[i]}px`;
      bubbleTail.children[i].style.marginRight = right ? `${shifts[i]}px` : "0";
    }
    dots.style.left = right ? "-6px" : "auto";
    dots.style.right = right ? "auto" : "-6px";
    zzz.style.left = right ? "-4px" : "auto";
    zzz.style.right = right ? "auto" : "-4px";
    // scale — отдельное свойство, не конфликтует с transform (нырок при
    // смене персонажа и наклон эмоций остаются как были). У правосторонних
    // персонажей кадр обрезан с краю: справа отражаем, чтобы обрез ушёл за
    // край окна. У призрака наоборот — отражаем только слева.
    const flip = right ? isMirror(key) : isMirrorLeft(key);
    img.style.scale = flip ? "-1 1" : "";
    // Субагент привязан к правому краю основного спрайта: при смене стороны
    // пересчитываем его позицию, иначе он останется на старом краю.
    if (subActive) placeSub();
  }

  const IDLE_MS = 3 * 60 * 1000;
  const SHADOW = "drop-shadow(0 2px 6px rgba(0,0,0,.28))";
  // Красная подсветка злости: одна строка на все места, где речь её касается.
  const ANGRY_GLOW = "drop-shadow(0 0 7px rgba(255,64,64,.6))";
  let moodTimer = null;
  // Какой кадр настроения сейчас стоит в img: речь и перерисовки могли
  // вернуть «closed», хотя персонаж спит или злится.
  let moodFrameShown = "closed";
  // Кадр, которым персонаж спит: blink или (с шансом 25 %) idle2.
  let sleepFrame = "blink";
  let idleTimer = null;

  // Короткий мягкий сигнал пробуждения: два синуса, без внешних файлов.
  let audioCtx = null;
  const wakeBlip = () => {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const now = audioCtx.currentTime;
      for (const [offset, freq] of [[0, 620], [0.09, 900]]) {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.0001, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.07, now + offset + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.17);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.2);
      }
    } catch (e) {}
  };

  // Кадр под текущее настроение: злость — с открытым ртом, сон — с закрытыми глазами.
  const moodFrame = () =>
    moodState.value === "angry"
      ? "wide"
      : moodState.value === "sleeping"
        ? sleepFrame
        : moodState.value === "dozing"
          ? sleepFrame
          : "closed";

  const setMood = (next, quiet) => {
    const prev = moodState.value;
    moodState.value = next;
    if (next === "sleeping" || next === "dozing") {
      const dozing = next === "dozing";
      if (!dozing) {
        // Кадр сна выбираем один раз за эпизод: 25 % — idle2, иначе blink.
        // idle2Supported объявлен ниже; на случай раннего вызова — try/catch.
        let hasIdle2 = false;
        try {
          hasIdle2 = idle2Supported();
        } catch (e) {
          hasIdle2 = false;
        }
        sleepFrame = hasIdle2 && Math.random() < SLEEP_IDLE2_CHANCE ? "idle2" : "blink";
      }
      const shown = sleepFrame;
      img.src = frame(voice, shown);
      moodFrameShown = shown;
      img.style.filter = dozing ? `${SHADOW} saturate(.85) brightness(.95)` : `${SHADOW} saturate(.7) brightness(.9)`;
      // Наклон живёт внутри кейфреймов: animation перебивает inline-transform.
      box.style.transform = "";
      box.style.filter = "";
      box.style.animation = dozing ? "x2ai-breathe 4.2s ease-in-out infinite" : "x2ai-sleep 3.6s ease-in-out infinite";
      zzz.style.animation = dozing ? "x2ai-zzz 4.2s ease-out infinite" : "x2ai-zzz 2.6s ease-out infinite";
      zzz.style.opacity = "0";
      root.setAttribute("aria-label", `x2ai · ${charName(voice)} · ${t(dozing ? "дремлет" : "спит")}`);
    } else if (next === "angry") {
      img.src = frame(voice, "wide");
      moodFrameShown = "wide";
      img.style.filter = `${SHADOW} saturate(1.35) brightness(1.05)`;
      box.style.transform = "";
      // Красная подсветка + дрожь: злость видно боковым зрением.
      box.style.filter = ANGRY_GLOW;
      box.style.animation = "x2ai-rage .18s linear infinite";
      zzz.style.animation = "";
      zzz.style.opacity = "0";
      root.setAttribute("aria-label", `x2ai · ${charName(voice)} · ${t("злится")}`);
    } else {
      img.src = frame(voice, "closed");
      moodFrameShown = "closed";
      img.style.filter = SHADOW;
      box.style.filter = "";
      box.style.animation = "";
      box.style.transform = "";
      zzz.style.animation = "";
      zzz.style.opacity = "0";
      root.setAttribute("aria-label", `x2ai · ${charName(voice)} · ${voice}`);
    }
    return prev;
  };

  const resetIdle = () => {
    // Плагин выключен — никаких таймеров сна и злости.
    if (!pluginOn()) {
      if (idleTimer) clearTimeout(idleTimer);
      idleTimer = null;
      return;
    }
    if (idleTimer) clearTimeout(idleTimer);
    // Живость выключена — персонаж не засыпает и не злится (см. sadFor).
    if (!charReact(voice)) {
      idleTimer = null;
      return;
    }
    idleSince = Date.now();
    idleTimer = setTimeout(() => {
      // Пока идёт работа (звук, открытая панель, чужая мысль в пузыре) —
      // спать рано: при выключенном звуке это единственный признак жизни.
      if (speaking || panelOpen || bubbleThinking || reactPlaying || moodState.value === "angry") {
        resetIdle();
        return;
      }
      // Ночью — не полный сон, а дремота: приоткрытые глаза без наклона.
      setMood(isNight() ? "dozing" : "sleeping");
    }, IDLE_MS);
  };

  // Любая активность будит персонажа; из сна — со звуком. Грусть не трогаем:
  // она доигрывает свою очередь и не может быть сбита ответом.
  const wake = () => {
    const wasAsleep = moodState.value === "sleeping" || moodState.value === "dozing";
    if (wasAsleep) {
      if (moodTimer) clearTimeout(moodTimer);
      setMood("awake");
      wakeBlip();
      // Потягивание: глаза широко, прищур, обычный кадр.
      playReact("stretch", [
        { frame: "wide", hold: 260, tilt: 2 },
        { frame: "half", hold: 240, tilt: -1 },
        { frame: "closed", hold: 160 },
      ]);
    }
    resetIdle();
  };

  // Ошибки встают в очередь: каждая отыгрывается целиком, следующая — после
  // неё. Речь и другие действия злость не сбрасывают.
  // Злость голосом: короткая реплика в начале вспышки, а не на каждую
  // ошибку серии — иначе персонаж начинает бубнить без остановки.
  // Mute и тихие часы режет уже мост (/say), поэтому здесь только пауза
  // между репликами и галочка «Реакции».
  const RAGE_BANK = {
    ru: {
      chars: {
        ru_m5: ["Да ты издеваешься?!", "Ну всё, достал.", "Опять двадцать пять!", "Слышь, так не пойдёт.", "Да ёлки-палки!"],
        ru_m1: ["Опять этот баг.", "Плохо. Очень плохо.", "Логи бы сюда.", "Классика. Как в туториале.", "Ну конечно, на проде."],
        ru_f1: ["Да что ж такое!", "Ну вот опять…", "Это уже не смешно.", "Ох, как обидно.", "Так, без паники. Но обидно."],
        fx_robot: ["Ошибка. Гнев.", "Сбой. Повторите.", "Это неприемлемо.", "Система раздражена.", "Диагностика: виноват человек."],
        fx_penguin: ["На вашей планете всё ломается!", "Ужас! Снова сбой!", "Как это по-земному глупо!", "У нас такого не бывает. У нас нечему падать.", "Зачем вы вообще это нажали?"],
        fx_demoness: ["Скучно и бесит.", "Ну кто так делает?!", "Жалкое зрелище.", "Я даже не удивлена.", "Смертные, вы предсказуемы."],
        fx_ghost: ["Не надо было.", "Я расстроена… очень.", "Ты слышишь этот скрип?", "Зря ты так.", "Я запомню. Я всё помню."],
        x2ai_ment: ["Ну ё-моё, опять.", "Ты чё, не по-хорошему?", "Да я ж по-человечески просил.", "Слышь, ты нарушаешь.", "Опять двадцать пять, ёлки."],
        x2ai_alkash: ["Эх, опять…", "Ну вот, всю малину испортили.", "Да ты чё, брат…", "Вот же ж, а я только успокоился.", "Ох, ёлки-моталки."],
        x2ai_bratok: ["Да ты чё, в натуре?!", "Э, чё за шляпа?", "Ну это ваще беспредел.", "Слышь, аккуратнее.", "Да я тебя… ладно, спокойно."],
        x2ai_babka: ["Да что ты говоришь.", "Ох, горе с тобой.", "Вот у нас во дворе такого не было.", "Тьфу, безрукий.", "Да я тебя ещё щами кормила бы…"],
        x2ai_sosochka: ["Ну и что это было, зайка?", "Милый, ты серьёзно?", "Опять ты всё сломал.", "За такое доплачивать надо.", "Я так и думала, честно."],
        x2ai_telochka: ["Фу, бред какой.", "Ну капец вообще.", "Чо, ты серьёзно?", "Это что сейчас было?", "Я аж растерялась."],
        x2ai_narik: ["Да ну на…", "Опять, блин.", "Ну это… не работает.", "Блин, как так-то.", "Эх, ёлки…"],
        x2ai_novyi_russkiy: ["Да ты чё, братан?!", "Это уже беспредел.", "У меня всё схвачено, а тут такое.", "Ну это не по понятиям.", "Я вопрос решу. Но я недоволен."],
        x2ai_kotohaker: ["Мяу. Это баг.", "Кто трогал мой терминал?", "Хвост мешает, но я в логах.", "Без паники. Сейчас взломаю обратно.", "Опять без файрвола? Серьёзно?"],
        x2ai_coder: ["Опять легаси.", "Кто это писал?", "Тесты бы не помешали.", "Классика. Как в туториале.", "Даже не удивлён."],
        x2ai_programmer: ["Ох, опять…", "Ну кто так пишет?", "Я же предупреждала.", "Спокойно. Сейчас починим.", "Костыли. Опять костыли."],
        x2ai_codergirl: ["Серьёзно?", "Кто трогал прод?", "Это уже стыд.", "Ладно, сейчас починю.", "Без паники. Но руки убрал."],
        x2ai_sakura: ["Ой… что-то пошло не так.", "Жаль, очень жаль.", "Не расстраивайся, нэ.", "Я расстроилась, но не сержусь.", "Давай попробуем ещё раз, хорошо?"],
        x2ai_neko: ["Ня! Всё сломалось!", "Мур… мне это не нравится.", "Фыр. Нехорошо.", "Я расстроилась, ня.", "Ушки вянут… но я помогу."],
        x2ai_tsundere: ["Дурак! Я же предупреждала.", "Вот и всё, да? Как всегда.", "Не смотри на меня так.", "Я не расстроилась! Просто обидно.", "Ладно… сейчас починю. Не думай, что ради тебя."],
        x2ai_gakusei: ["Ошибка. Так быть не должно.", "Я же говорила, проверяй.", "Это неаккуратно. Очень.", "Придётся переделать.", "Тихо. Сейчас разберём по пунктам."],
        x2ai_senpai: ["Хм. Так не должно было выйти.", "Ничего, бывает. Но давай аккуратнее.", "Спокойно. Сначала посмотрим логи.", "Я не злюсь. Просто неприятно.", "Ладно, откатим и попробуем иначе."],
        x2ai_onime: ["Скучно. И как-то жалко.", "Смертные, вы всё ломаете.", "Даже я бы сделала лучше.", "Ох, какие же вы хрупкие.", "Ладно. Исправлю. Не благодари."],
        x2ai_samurai: ["Недостойно. Но исправимо.", "Я разочарован. Спокойно.", "Ошибка. Примем как урок.", "Терпение. Сейчас всё исправим.", "Так быть не должно. Идём дальше."],
        x2ai_mahou: ["Нет-нет! Так нельзя!", "Свет, помоги мне!", "Зло не пройдёт!", "Я не сдамся! Слышишь?", "Соберись. Справедливость ждёт!"],
        x2ai_ninja: ["Ошибка. Непростительно.", "Тишина. Я исправляю.", "Плохо. Очень.", "Не отвлекай. Сбиваешь.", "Ещё раз — и без ошибок."],
      },
      neutral: {
        m: ["Я так и знал.", "Ну что за дела.", "Я же говорил.", "Опять сломалось. Классика.", "Да сколько можно, а?"],
        f: ["Я так и знала.", "Ну что за дела.", "Я же говорила.", "Опять сломалось. Классика.", "Да сколько можно, а?"],
      },
    },
    en: {
      chars: {
        ru_m5: ["Oh, come on!", "You've got to be kidding.", "Not again, seriously.", "What is this mess?", "I told you not to touch it."],
        ru_m1: ["Another bug.", "This is bad. Really bad.", "Where are the logs.", "Classic. Straight from the tutorial.", "Of course. On production."],
        ru_f1: ["Oh, what now!", "Not this again…", "That's not funny anymore.", "Oh, that's just sad.", "Okay, no panic. But still."],
        fx_robot: ["Error. Anger.", "Malfunction. Retry.", "Unacceptable.", "System irritated.", "Diagnosis: human error."],
        fx_penguin: ["Everything breaks on your planet!", "Horror! A failure!", "How very human.", "Nothing like this falls on my planet.", "Why did you even press that?"],
        fx_demoness: ["Boring and infuriating.", "Who does it like that?!", "Pathetic.", "I'm not even surprised.", "Mortals. So predictable."],
        fx_ghost: ["Shouldn't have done that.", "I'm upset… very.", "Do you hear that creak?", "You shouldn't have.", "I'll remember. I remember everything."],
        x2ai_ment: ["Not again, damn it.", "We can do this the easy way.", "I asked you nicely.", "You're in violation, friend.", "Oh, for heaven's sake."],
        x2ai_alkash: ["Ah, not again…", "There goes the mood.", "Come on, brother…", "Just when I settled down.", "Oh, for crying out loud."],
        x2ai_bratok: ["Are you for real?!", "Hey, what's this mess?", "That's out of line, man.", "Watch it, friend.", "I ought to… fine, calm down."],
        x2ai_babka: ["Oh, listen to you.", "What a burden you are.", "We never had this in my day.", "Useless, honestly.", "I'd have fed you soup, you know."],
        x2ai_sosochka: ["And what was that, sweetie?", "Seriously, darling?", "You broke it again.", "That costs extra, you know.", "I knew it, honestly."],
        x2ai_telochka: ["Ew, so cringe.", "Ugh, seriously?", "What was that even?", "I\u2019m literally lost.", "Total mess, babe."],
        x2ai_narik: ["Oh, come on…", "Again, man.", "It's just… not working.", "How does that even happen.", "Ugh, whatever…"],
        x2ai_novyi_russkiy: ["Come on, brother!", "This is a mess.", "I've got everything covered, and this happens.", "That's not how we do business.", "I'll sort it out. But I'm not happy."],
        x2ai_kotohaker: ["Meow. That's a bug.", "Who touched my terminal?", "Tail in the way, but I'm in the logs.", "Easy. I'll hack it back.", "No firewall again? Seriously?"],
        x2ai_coder: ["Legacy again.", "Who wrote this?", "Tests would help.", "Classic. Straight from a tutorial.", "Not even surprised."],
        x2ai_programmer: ["Oh, not again…", "Who writes it like that?", "I warned you.", "Easy. We'll fix it.", "Spaghetti. Again."],
        x2ai_codergirl: ["Seriously?", "Who touched prod?", "This is embarrassing.", "Fine, I'll fix it.", "No panic. But hands off."],
        x2ai_sakura: ["Oh… something went wrong.", "That's a shame, truly.", "Don't be upset, ne.", "I'm sad, but not angry.", "Let's try once more, okay?"],
        x2ai_neko: ["Nya! It broke!", "Mur… don't like it.", "Hmph. Not nice.", "I'm upset, nya.", "My ears droop… but I'll help."],
        x2ai_tsundere: ["Idiot! I warned you.", "Of course. As always.", "Don't look at me like that.", "I'm not upset! Just annoyed.", "Fine… I'll fix it. Not for you, though."],
        x2ai_gakusei: ["An error. That should not happen.", "I told you to check it.", "This is careless. Very.", "We will have to redo it.", "Quiet. Let us go through it point by point."],
        x2ai_senpai: ["Hmm. That should not have happened.", "It is fine, it happens. But let us be careful.", "Easy. Let us look at the logs first.", "I am not angry. Just unpleasant.", "All right, we roll back and try another way."],
        x2ai_onime: ["Boring. And a bit sad.", "Mortals break everything.", "Even I would have done better.", "Oh, how fragile you are.", "Fine. I will fix it. No thanks needed."],
        x2ai_samurai: ["Unworthy. But fixable.", "I am disappointed. Calmly.", "A mistake. We take it as a lesson.", "Patience. We fix it now.", "This should not be. We move on."],
        x2ai_mahou: ["No, no! This cannot be!", "Light, help me!", "Evil shall not pass!", "I will not give up! Hear me?", "Pull yourself together. Justice awaits!"],
        x2ai_ninja: ["A mistake. Unforgivable.", "Silence. I am fixing it.", "Bad. Very.", "Do not distract me. You break my focus.", "One more time — no mistakes."],
      },
      neutral: {
        m: ["I knew it.", "Come on, really.", "I told you so.", "Broken again. Classic.", "How much longer."],
        f: ["I knew it.", "Come on, really.", "I told you so.", "Broken again. Classic.", "How much longer."],
      },
    },
  };
  // Пол нужен только для нейтральных реплик: у персонажа с выключенным
  // характером своей манеры нет, но род у фразы остаётся (говорил/говорила).
  // Пол из данных пака главнее: свои паки не знают наших регулярк.
  const CHAR_GENDER = {};
  const lineGender = () => {
    const v = clipVoice(voice);
    const fromData = CHAR_GENDER[v] || CHAR_GENDER[String(v).replace(/^px_/, "")];
    if (fromData) return fromData;
    if (/^ru_m|^fx_robot|^fx_penguin|^fx_demon$|^x2ai_(ment|alkash|bratok|narik|novyi_russkiy|kotohaker|coder|senpai|samurai|ninja)$/.test(v)) return "m";
    if (/^ru_f|^fx_demoness|^fx_alien|^fx_cat|^fx_ghost|^x2ai_(babka|sosochka|telochka|programmer|codergirl|tsundere|sakura|neko|gakusei|mahou|onime)$/.test(v)) return "f";
    return "m";
  };
  // Характер включён — свои реплики персонажа; выключен — нейтральные по полу.
  // Незнакомый персонаж (пак без своих строк) тоже получает нейтральные.
  const pickByTemper = (bank) => {
    const own = charTemper(voice) ? bank.chars && bank.chars[clipVoice(voice)] : null;
    return own || bank.neutral[lineGender()] || bank.neutral.m;
  };
  let lastRageSay = 0;
  const rageSay = (retry) => {
    if (!charReact(voice)) return;
    const now = Date.now();
    if (!retry) {
      if (now - lastRageSay < 15000) return;
      lastRageSay = now;
    }
    const bank = RAGE_BANK[voiceLang()] || RAGE_BANK.ru;
    const text = pickClip(pickByTemper(bank));
    if (!text) return;
    // down — ниже и медленнее: та же фраза звучит раздражённо.
    // kind=rage — по нему окно держит красный фон, пока реплика звучит.
    bridge("/say", { text, sid: currentSid || "", voice: charVoice(voice), emotion: "down", kind: "rage" })
      .then((r) => {
        // Персонаж ещё говорил — повторяем один раз, когда голос освободится:
        // ошибка чаще всего и приходит во время ответа.
        if (!retry && r && r.ok === false && r.reason === "busy") {
          const wait = Math.max(400, Math.min((Number(r.wait) || 1200) + 250, 20000));
          setTimeout(() => rageSay(true), wait);
        }
      })
      .catch(() => {});
  };

  const rageQueue = [];
  let ragePlaying = false;
  let moodEndsAt = 0;
  const rageDone = () => {
    ragePlaying = false;
    if (rageQueue.length) {
      playRage();
      return;
    }
    if (moodState.value === "angry") setMood("awake");
    resetIdle();
  };
  // Красный фон держится, пока звучит злая реплика: продлеваем её концом,
  // а не фиксированными секундами (реплика бывает длиннее вспышки).
  const holdRage = (ms) => {
    if (!ragePlaying) return;
    const end = Date.now() + Math.max(0, Number(ms) || 0);
    if (end <= moodEndsAt) return;
    moodEndsAt = end;
    if (moodTimer) clearTimeout(moodTimer);
    moodTimer = setTimeout(rageDone, Math.max(0, moodEndsAt - Date.now()));
  };
  const playRage = () => {
    if (ragePlaying) return;
    const ms = rageQueue.shift();
    if (!ms) return;
    ragePlaying = true;
    const wasAngry = moodState.value === "angry";
    setMood("angry");
    moodEndsAt = Date.now() + ms;
    if (moodTimer) clearTimeout(moodTimer);
    moodTimer = setTimeout(rageDone, ms);
    if (!wasAngry) rageSay();
  };

  const sadFor = (ms) => {
    rageQueue.push(ms || 4200);
    // Длинная серия ошибок не должна держать злость минутами.
    if (rageQueue.length > 5) rageQueue.shift();
    playRage();
  };

  // --- Реакции: короткие сценки поверх настроения, строго по очереди ---
  // Каждая сценка доигрывает до конца; новая встаёт в очередь и не сбивает
  // текущую. Всё выключается той же галочкой «Реакции», что и эмоции.
  const REACT_MAX = 3;
  const reactQueue = [];
  let reactPlaying = false;
  let reactTimer = null;
  let idleSince = Date.now();
  let lastBoredAt = 0;

  // Слой эффектов: эмодзи и румянец живут отдельно от спрайта.
  const fx = document.createElement("div");
  fx.style.cssText = "position:absolute;inset:0;pointer-events:none;overflow:visible";
  box.appendChild(fx);

  const fxFloat = (text, ms, top, size) => {
    const el = document.createElement("div");
    el.textContent = text;
    el.style.cssText =
      `position:absolute;left:50%;top:${top || "6%"};font-size:${size || 13}px;line-height:1;` +
      "opacity:0;pointer-events:none;text-shadow:0 1px 3px rgba(0,0,0,.55);" +
      `animation:x2ai-fx ${ms || 1600}ms ease-out forwards`;
    fx.appendChild(el);
    setTimeout(() => el.remove(), (ms || 1600) + 150);
  };

  const blushOn = (ms) => {
    const el = document.createElement("div");
    el.style.cssText =
      "position:absolute;left:50%;top:50%;width:54%;height:18%;" +
      "background:radial-gradient(ellipse at center,rgba(255,120,140,.55),rgba(255,120,140,0) 70%);" +
      `opacity:0;pointer-events:none;animation:x2ai-fx ${ms || 1800}ms ease-out forwards`;
    fx.appendChild(el);
    setTimeout(() => el.remove(), (ms || 1800) + 150);
  };

  const showReactFrame = (name) => {
    if (!name) return;
    img.src = frame(voice, name);
    moodFrameShown = name;
  };

  const isNight = () => {
    const h = new Date().getHours();
    return h >= 23 || h < 9;
  };

  // Демо: название реакции произносим и пишем в пузырь — иначе сценки
  // мелькают одна за другой без подписи.
  const sayReactName = (text) => {
    setBubbleText(text);
    bubbleKind = "answer";
    bubbleThinking = false;
    paintBubble();
    if (!mutedState) {
      bridge("/say", { text, sid: currentSid || "", voice: charVoice(voice) }).catch(() => {});
    }
  };

  const runReact = () => {
    if (reactPlaying) return;
    const task = reactQueue.shift();
    if (!task) return;
    reactPlaying = true;
    idleSince = Date.now();
    const finish = () => {
      reactPlaying = false;
      if (reactTimer) clearTimeout(reactTimer);
      reactTimer = null;
      box.style.transform = "";
      box.style.animation = "";
      const mood = moodState.value;
      if (mood === "sleeping" || mood === "dozing" || mood === "angry") setMood(mood, true);
      else setMood("awake", true);
      idleSince = Date.now();
      if (reactQueue.length) runReact();
      else resetIdle();
    };
    let i = 0;
    const step = () => {
      if (i >= task.steps.length) {
        finish();
        return;
      }
      const s = task.steps[i++];
      if (s.say) sayReactName(s.say);
      // Во время речи кадры принадлежат артикуляции: кадр сценки мгновенно
      // затирался планом рта, и сценка была не видна. Пока звучит голос,
      // показываем только эффект и наклон.
      if (s.frame && !speaking) showReactFrame(s.frame);
      // Наклон корпуса убран: сценка играет только мимикой (кадры, эффекты,
      // румянец). Поворот сбрасываем, чтобы старый наклон не залипал.
      if (s.tilt !== undefined) box.style.transform = "";
      if (s.shake) box.style.animation = "x2ai-rage .34s linear infinite";
      if (s.blush) blushOn(s.ms);
      if (s.fx) fxFloat(s.fx, s.ms, s.top, s.size);
      reactTimer = setTimeout(step, s.hold || s.ms || 260);
    };
    step();
  };

  const playReact = (name, steps, opts) => {
    if (!charReact(voice)) return;
    // Очередь переполнена — не выбрасываем сценку, а подклеиваем её шаги в
    // последнюю в очереди и чуть укорачиваем: так ничего не теряется и
    // персонаж не отстаёт от чата. force (демо) идёт как есть.
    if (!(opts && opts.force) && reactPlaying && reactQueue.length >= REACT_MAX) {
      const tail = reactQueue[reactQueue.length - 1];
      if (tail && Array.isArray(tail.steps)) {
        const extra = (steps || []).map((st) => ({
          ...st,
          hold: Math.max(140, Math.round(Number(st.hold || st.ms || 300) * 0.7)),
        }));
        tail.steps = tail.steps.concat(extra);
        return;
      }
    }
    if (!reactPlaying && !reactQueue.length && (moodState.value === "sleeping" || moodState.value === "dozing")) wake();
    reactQueue.push({ name, steps, opts });
    runReact();
  };

  // Реплики компактизации: короткая фраза на старте и на финише. Саму сводку
  // не читаем — персонаж только комментирует, что уложил мысли.
  const COMPACT_BANK = {
    ru: {
      chars: {
        ru_m5: {
          start: ["Так, мысли в кучу…", "Ща всё утрамбуем.", "Погоди, приберусь в голове.", "Лишнее — в сторону.", "Сжимаю. Не мешай."],
          done: ["Всё, уложил.", "Готово, чисто.", "Утрамбовал. Погнали.", "Всё влезло.", "Ну вот, порядок."],
        },
        ru_m1: {
          start: ["Сжимаю…", "Схлопываю контекст.", "Отжимаю лишнее.", "Оптимизирую память.", "Собираю всё в один дифф."],
          done: ["Готово.", "Готово. Контекст чист.", "Сжал. Сборка зелёная.", "Оптимизация завершена.", "Всё, без потерь."],
        },
        ru_f1: {
          start: ["Так, всё лишнее в сторону…", "Секунду, соберу мысли.", "Приберусь немного, ладно?", "Оставлю только важное.", "Сейчас всё аккуратно сложу."],
          done: ["Уложила.", "Готово, всё под рукой.", "Сложила. Ничего не потеряла.", "Всё, теперь легко.", "Прибралась!"],
        },
        fx_robot: {
          start: ["Сжатие контекста.", "Уплотняю память.", "Архивирую лишнее.", "Рекурсивная очистка.", "Сжатие. Не двигайтесь."],
          done: ["Оптимизация завершена.", "Готово.", "Контекст уплотнён.", "Память очищена. Продолжаем.", "Сжатие успешно."],
        },
        fx_penguin: {
          start: ["Сейчас всё утрамбую!", "Ой, тут много всего. Секунду!", "У нас так не складывают. Попробую!", "Важное — в карман.", "Сейчас всё проверю и сложу!"],
          done: ["Готово, всё влезло!", "Уложил! Как у нас, только хуже.", "Всё поместилось. Удивительно!", "Готово! Ничего не потерялось?", "Сложил. На вашей планете это работает!"],
        },
        fx_demoness: {
          start: ["Складываю ваши мысли.", "Секунду. Разложу по полочкам.", "Сожму это в приличный вид.", "Убираю мусор из головы. Вашей.", "Лишнее — в бездну."],
          done: ["Компактно. Продолжаем.", "Готово. Даже приятно.", "Уложила. Не благодарите.", "Чисто. Как в аду после уборки.", "Всё. Теперь дышится легче."],
        },
        fx_ghost: {
          start: ["Собираю мысли в туман…", "Сейчас лишнее растворится…", "Тише… я складываю.", "Развею всё ненужное.", "Погоди, я в тени."],
          done: ["Всё. Только важное осталось.", "Растворила лишнее.", "Готово… тихо.", "Всё уместилось в тень.", "Я закончила. Слышишь эхо?"],
        },
        x2ai_ment: {
          start: ["Ну чё, сожмём по-тихому…", "Погоди, разложу бумажки.", "Так, всё лишнее — в урну.", "Убираю показания, оставляю суть.", "Сейчас всё по папочкам."],
          done: ["Всё, подшито.", "Готово, дело закрыто.", "Утрамбовал. Никто не видел.", "Всё, чисто, как в отделении.", "Подписал и в сейф."],
        },
        x2ai_alkash: {
          start: ["Ща, соберу мысли в кучку…", "Погоди, у меня в голове туман.", "Так, выкинем лишнее, ага.", "Секунду, брат, соображу.", "Мысли-то разбежались… сейчас."],
          done: ["Всё, вроде уложил.", "Ну вот, теперь ясно.", "Утрамбовал, вроде ничего не забыл.", "Готово. А что было-то?", "Всё, брат, по полочкам."],
        },
        x2ai_bratok: {
          start: ["Ща, втрамбую всё по-быстрому.", "Погоди, раскидаю по понятиям.", "Так, всё лишнее — за борт.", "Обожди! Соберу в кучу.", "Сжимаю. Не лезь."],
          done: ["Всё, уложил, в натуре.", "Готово!", "Утрамбовал. Ничё не потерял.", "Всё, вычищено, как после шмона.", "Готово. Погнали дальше."],
        },
        x2ai_babka: {
          start: ["Так, приберусь тут.", "Сейчас всё по местам разложу.", "Ох, намусорили-то.", "Дай-ка, я лучше знаю.", "Так, лишнее — на помойку."],
          done: ["Всё, чисто.", "Готово, не благодари.", "Разложила, как надо.", "Всё убрано, наконец-то.", "Ну вот, другое дело."],
        },
        x2ai_sosochka: {
          start: ["Так, зайка, я всё приберу.", "Секунду, милый, не мешай.", "Складываю ваши мысли, ага.", "Лишнее — мне, нужное — вам.", "Сейчас всё будет красиво."],
          done: ["Всё, чисто и красиво.", "Готово, можешь не благодарить.", "Уложила. Со скидкой.", "Всё, зайка, порядок.", "Готово. И это мне тоже зачтётся."],
        },
        x2ai_telochka: {
          start: ["Так, сейчас всё будет красиво.", "Секунду, я подумаю.", "Убираю лишнее, ага.", "Так-сс, подожди немного.", "Сейчас всё уложу по полочкам."],
          done: ["Всё, готово, красота.", "Уложила. Даже приятно.", "Готово, все чотенько.", "Всё влезло, вообще легко.", "Капец, как чисто."],
        },
        x2ai_narik: {
          start: ["Ну это… сейчас соберу.", "Погоди, я подумаю…", "Бутор весь выкидываем.", "Ща, только соберусь.", "Как бы это… сжать."],
          done: ["Всё, уложил… вроде.", "Готово. Кажется.", "Ну вот, чисто.", "Утрамбовал, как смог.", "Всё, мысли на месте."],
        },
        x2ai_novyi_russkiy: {
          start: ["Так, братан, сейчас всё порешаем.", "Секунду, вопрос закрою.", "Уберу лишнее, по понятиям.", "Ща, только соберу всё в кучу.", "Всё под контролем, сжимаю."],
          done: ["Всё, братан, чисто.", "Готово. Вопрос закрыт.", "Уложил. Всё по понятиям.", "Компактно, как в лучших домах.", "Всё, теперь можно и отдохнуть."],
        },
        x2ai_kotohaker: {
          start: ["Сворачиваю вкладки…", "Секунду, чищу кэш.", "Упаковываю мысли в архив.", "Мяу. Сжимаю без потерь.", "Сейчас всё сожму в один файл."],
          done: ["Готово. Всё в архиве.", "Сжал. Хвост не пострадал.", "Чисто. Можно продолжать.", "Упаковано. Мур.", "Всё, контекст оптимизирован."],
        },
        x2ai_coder: {
          start: ["Сворачиваю лишнее…", "Секунду, чищу контекст.", "Соберу всё в один коммит.", "Убираю шум из логов.", "Сжимаю без потерь."],
          done: ["Готово. Можно мержить.", "Контекст чист.", "Сжал. Сборка зелёная.", "Всё, без регрессий.", "Готово. Открываю PR."],
        },
        x2ai_programmer: {
          start: ["Так, приберусь в мыслях…", "Секунду, только важное.", "Складываю всё по полочкам.", "Оставлю только суть.", "Аккуратно всё сожму."],
          done: ["Готово, всё на месте.", "Сложила. Ничего не потеряла.", "Чисто и понятно.", "Всё, можно продолжать.", "Готово. Дышится легче."],
        },
        x2ai_codergirl: {
          start: ["Сжимаю этот хаос…", "Убираю мусор из головы. Вашей.", "Секунду, соберу мысли в кучу.", "Лишнее — в архив.", "Сейчас всё упакую."],
          done: ["Готово. Красиво.", "Упаковала. Продолжаем.", "Чисто. Даже приятно.", "Всё влезло.", "Готово. Не благодарите."],
        },
        x2ai_sakura: {
          start: ["Сейчас я тихонько всё разложу…", "Погоди, соберу лепестки мыслей.", "Оставлю только важное, нэ.", "Не спеша, аккуратно…", "Уберу лишнее, как ветер."],
          done: ["Всё, стало легко.", "Готово, нэ.", "Сложила, ничего не потеряла.", "Чисто и спокойно.", "Всё уместилось."],
        },
        x2ai_neko: {
          start: ["Мур… сейчас всё сверну.", "Ня, подожди, собираю клубочек.", "Лишнее — под диван.", "Секунду, только хвост уберу.", "Мурр, сжимаю…"],
          done: ["Ня! Всё уместилось.", "Готово, мур.", "Смотала в клубочек.", "Чисто. Можно спать.", "Всё, клубок на месте."],
        },
        x2ai_tsundere: {
          start: ["Так, не смотри. Я просто уберусь.", "Секунду. Только не подглядывай.", "Лишнее — вон, и без вопросов.", "Я не для тебя это делаю, ясно?", "Хм. Сейчас всё сложу."],
          done: ["Всё. И не благодари.", "Готово. Не то чтобы я старалась.", "Сложила. Хватит смотреть.", "Ну вот. Чисто.", "Всё, доволен? …Ладно, продолжай."],
        },
        x2ai_gakusei: {
          start: ["Так, разложим всё по пунктам…", "Секунду, структурирую.", "Лишнее — в черновик.", "Сейчас приведу мысли в порядок.", "Аккуратно, шаг за шагом."],
          done: ["Готово. Всё по полочкам.", "Уложила. Ничего не потеряно.", "Чисто и структурировано.", "Всё, можно продолжать по плану.", "Прибралась. Хвали меня."],
        },
        x2ai_senpai: {
          start: ["Так, спокойно разложим по шагам…", "Секунду, приберу мысли.", "Лишнее оставим в стороне.", "Не спеша, по порядку.", "Сейчас всё соберу в одно."],
          done: ["Готово. Дальше будет проще.", "Всё на месте. Продолжаем.", "Сложил, ничего важного не потерял.", "Чисто. Молодец, что подождал.", "Всё, можно двигаться дальше."],
        },
        x2ai_samurai: {
          start: ["Соберу мысли. Молча.", "Секунду. Отсекаю лишнее.", "Как клинок: только суть.", "Спокойно. Убираю шум.", "Немного терпения."],
          done: ["Готово. Ясно и коротко.", "Всё лишнее отсечено.", "Чисто. Продолжим путь.", "Уложено. Ничего не забыто.", "Дело сделано."],
        },
        x2ai_onime: {
          start: ["Соберу вашу суету в горсть…", "Секунду. Отсею лишнее.", "Смертное — в сторону.", "Мм. Всё это — пыль.", "Уберу шум. Тихо."],
          done: ["Всё. Осталось только вечное.", "Уложила. Даже изящно.", "Чисто. Как до вас.", "Всё уместилось в одну мысль.", "Готово. Не суетись."],
        },
        x2ai_mahou: {
          start: ["Сейчас соберу мысли в луч!", "Секунду! Превращение контекста!", "Лишнее — в звёздную пыль!", "Сила концентрации, вперёд!", "Свет, помоги мне всё уложить!"],
          done: ["Готово! Сияет как надо!", "Всё уложено! Справедливость восторжествовала!", "Чисто! Даже звёзды завидуют!", "Готово! Дружба победила!", "Всё на месте! Вперёд, к новым свершениям!"],
        },
        x2ai_ninja: {
          start: ["Сжимаю. Без лишнего.", "Секунду. Отсекаю шум.", "Только суть. Остальное — прочь.", "Тихо. Собираю.", "Убираю следы."],
          done: ["Готово. Чисто.", "Всё. Лишнего нет.", "Сжато. Следов не осталось.", "Готово. Молча.", "Всё на месте. Ухожу."],
        },
      },
      neutral: {
        m: {
          start: ["Так, я готов. Сжимаю…", "Сейчас всё уложу.", "Прибираюсь в контексте.", "Лишнее — в сторону.", "Сжимаю, секунду."],
          done: ["Готово. Всё уложил.", "Всё, я закончил.", "Уложил, ничего не потерял.", "Готово, контекст чистый.", "Всё влезло."],
        },
        f: {
          start: ["Так, я готова. Сжимаю…", "Сейчас всё уложу.", "Прибираюсь в контексте.", "Лишнее — в сторону.", "Сжимаю, секунду."],
          done: ["Готово. Всё уложила.", "Всё, я закончила.", "Уложила, ничего не потеряла.", "Готово, контекст чистый.", "Всё влезло."],
        },
      },
    },
    en: {
      chars: {
        ru_m5: {
          start: ["Right, thoughts together…", "Let me pack this up.", "Hold on, clearing my head.", "Extras aside.", "Compressing. Don't distract me."],
          done: ["There, packed.", "Done, all clean.", "Packed it. Let's go.", "It all fits.", "Right, sorted."],
        },
        ru_m1: {
          start: ["Compressing…", "Collapsing context.", "Squeezing out the noise.", "Optimizing memory.", "Gathering it into one diff."],
          done: ["Done.", "Done. Context is clean.", "Compressed. Build is green.", "Optimization complete.", "All done, nothing lost."],
        },
        ru_f1: {
          start: ["Setting the clutter aside…", "One sec, gathering my thoughts.", "Let me tidy up a bit, okay?", "Keeping only the important bits.", "Folding it all neatly."],
          done: ["All packed.", "Done, everything at hand.", "Packed it. Nothing lost.", "There, much lighter.", "Tidied up!"],
        },
        fx_robot: {
          start: ["Compressing context.", "Densifying memory.", "Archiving the excess.", "Recursive cleanup.", "Compressing. Do not move."],
          done: ["Optimization complete.", "Done.", "Context densified.", "Memory cleaned. Proceeding.", "Compression successful."],
        },
        fx_penguin: {
          start: ["Let me pack it all!", "Oh, so much stuff. One moment!", "We don't fold things like this at home. Trying!", "Important bits into the pocket.", "One sec, I'll check and pack everything!"],
          done: ["Done, it fits!", "Packed! Like home, only worse.", "It all fit. Amazing!", "Done! Did we lose anything?", "Packed. This works on your planet!"],
        },
        fx_demoness: {
          start: ["Folding your thoughts.", "One moment. Sorting it out.", "Let me compress this into something decent.", "Taking out the trash. From your head.", "The extras go into the void."],
          done: ["Compact. Moving on.", "Done. Almost pleasant.", "Packed. No thanks needed.", "Clean. Like hell after cleaning.", "There. Easier to breathe."],
        },
        fx_ghost: {
          start: ["Gathering thoughts into mist…", "Letting the extra fade…", "Quiet… I'm folding it.", "I'll scatter what's unnecessary.", "Wait, I'm in the shadows."],
          done: ["There. Only what matters remains.", "The extra has dissolved.", "Done… quietly.", "It all fits in the shadow.", "I'm done. Hear the echo?"],
        },
        x2ai_ment: {
          start: ["Right, let's pack this quietly…", "Hold on, sorting the paperwork.", "Everything extra goes in the bin.", "Cutting the testimony to the point.", "Filing it all, folder by folder."],
          done: ["All stapled.", "Done, case closed.", "Packed. Nobody saw a thing.", "Clean as the precinct.", "Signed and in the safe."],
        },
        x2ai_alkash: {
          start: ["Hold on, gathering my thoughts…", "Wait, it's foggy in my head.", "Right, tossing out the extra.", "One sec, brother, let me think.", "Thoughts ran off… one moment."],
          done: ["There, I think it's packed.", "Right, now it's clear.", "Packed it, hope nothing's lost.", "Done. What was it again?", "All set, brother, on the shelves."],
        },
        x2ai_bratok: {
          start: ["Right, stuffing it in, quick.", "One sec, sorting it the way we do.", "Right, all the extras overboard.", "Hold on! Gathering it up.", "Compressing. Don't touch."],
          done: ["All packed, for real.", "Done!", "Packed it. Lost nothing.", "All cleared out, like after a shakedown.", "Done. Let's move on."],
        },
        x2ai_babka: {
          start: ["Right, let me tidy up here.", "Putting everything in its place.", "Oh, what a mess you've made.", "Let me do it, I know better.", "The extras go in the bin."],
          done: ["There, clean.", "Done, no need to thank me.", "Put away properly.", "Finally, all cleared.", "There, that's better."],
        },
        x2ai_sosochka: {
          start: ["Right, sweetie, I'll tidy it up.", "One moment, darling, don't interfere.", "Folding your thoughts, uh-huh.", "The extras go to me, the useful to you.", "Let me make it pretty."],
          done: ["There, clean and pretty.", "Done, no thanks needed.", "Packed. With a discount.", "All set, sweetie.", "Done. And I get credit for that."],
        },
        x2ai_telochka: {
          start: ["Right, let's make it pretty.", "One sec, I'm thinking.", "Clearing the extras, uh-huh.", "Wait a bit, okay?", "Putting it all in place."],
          done: ["There, done. Pretty.", "Packed. Even nice.", "Done, babe.", "It all fits, so easy.", "So clean, honestly."],
        },
        x2ai_narik: {
          start: ["Uh… let me gather it.", "Hold on, I'm thinking…", "All the junk goes out.", "Just a sec, let me focus.", "How do I… compress this."],
          done: ["There, packed… I think.", "Done. I guess.", "Right, clean.", "Squeezed it as best I could.", "Okay, thoughts are in place."],
        },
        x2ai_novyi_russkiy: {
          start: ["Right, brother, we'll sort it out.", "One sec, closing the matter.", "Clearing the extras, by the rules.", "Just a moment, gathering it all.", "Everything's under control, compressing."],
          done: ["All clean, brother.", "Done. Matter closed.", "Packed. All by the rules.", "Compact, like in the best houses.", "There, now we can relax."],
        },
        x2ai_kotohaker: {
          start: ["Closing tabs…", "One sec, clearing the cache.", "Packing my thoughts into an archive.", "Meow. Lossless compression.", "Compressing it all into one file."],
          done: ["Done. All archived.", "Compressed. Tail intact.", "Clean. We can continue.", "Packed. Purr.", "Done, context optimized."],
        },
        x2ai_coder: {
          start: ["Closing the extras…", "One sec, clearing the context.", "Packing it into one commit.", "Removing noise from the logs.", "Lossless compression."],
          done: ["Done. Ready to merge.", "Context is clean.", "Compressed. Build is green.", "All done, no regressions.", "Done. Opening the PR."],
        },
        x2ai_programmer: {
          start: ["Let me tidy my thoughts…", "One sec, just the important bits.", "Sorting everything into place.", "Keeping only the essence.", "Compressing it neatly."],
          done: ["Done, everything in place.", "Packed. Nothing lost.", "Clean and clear.", "There, we can continue.", "Done. Much lighter."],
        },
        x2ai_codergirl: {
          start: ["Compressing this chaos…", "Taking the trash out of your head.", "One sec, gathering my thoughts.", "The extras go to the archive.", "Packing it all up."],
          done: ["Done. Beautiful.", "Packed. Moving on.", "Clean. Almost pleasant.", "It all fits.", "Done. No thanks needed."],
        },
        x2ai_sakura: {
          start: ["Let me lay it all out gently…", "One moment, gathering the petals.", "Only the important things, ne.", "Slowly and carefully…", "Blowing the extra away like wind."],
          done: ["There, it feels light.", "Done, ne.", "Packed it, lost nothing.", "Clean and calm.", "Everything fits."],
        },
        x2ai_neko: {
          start: ["Mur… winding it up now.", "Nya, hold on, gathering the yarn.", "All the extra under the sofa.", "One second, just moving my tail.", "Purr, compressing…"],
          done: ["Nya! It all fits.", "Done, mur.", "Wound into a ball.", "Clean. Time to nap.", "All set, ball's in place."],
        },
        x2ai_tsundere: {
          start: ["Right, don't look. I'm just tidying.", "One second. And no peeking.", "The extra goes out, no questions.", "I'm not doing this for you, got it?", "Hmph. Folding it now."],
          done: ["Done. Don't thank me.", "Finished. Not that I tried.", "Packed. Stop staring.", "There. Clean.", "Done, happy? …Fine, continue."],
        },
        x2ai_gakusei: {
          start: ["Right, let us go point by point…", "One second, structuring it.", "The extra goes to the draft.", "Putting my thoughts in order now.", "Carefully, step by step."],
          done: ["Done. Everything in its place.", "Packed. Nothing lost.", "Clean and structured.", "There, we can continue per plan.", "Tidied up. Praise me."],
        },
        x2ai_senpai: {
          start: ["Right, let us take it step by step…", "One moment, clearing my head.", "The extras we leave aside.", "Slowly, in order.", "Let me gather it into one."],
          done: ["Done. It gets easier from here.", "Everything is in place. Let us continue.", "Packed it, nothing important lost.", "Clean. Good that you waited.", "There, we can move on."],
        },
        x2ai_samurai: {
          start: ["I will gather my thoughts. In silence.", "One moment. Cutting away the rest.", "Like a blade: only the essence.", "Calmly. Clearing the noise.", "A little patience."],
          done: ["Done. Clear and brief.", "All excess is cut away.", "Clean. We continue the path.", "Packed. Nothing forgotten.", "The deed is done."],
        },
        x2ai_onime: {
          start: ["Let me gather your bustle in one palm…", "One moment. Sifting out the rest.", "Mortal things aside.", "Mm. All of this is dust.", "Clearing the noise. Quietly."],
          done: ["There. Only the eternal remains.", "Packed it. Elegant, even.", "Clean. Like before you came.", "Everything fits in one thought.", "Done. Do not fuss."],
        },
        x2ai_mahou: {
          start: ["Gathering my thoughts into a beam!", "One moment! Context transformation!", "The extra goes to stardust!", "Power of concentration, go!", "Light, help me pack it all!"],
          done: ["Done! Shining as it should!", "All packed! Justice prevails!", "Clean! Even the stars are jealous!", "Done! Friendship wins!", "Everything in place! On to new deeds!"],
        },
        x2ai_ninja: {
          start: ["Compressing. Nothing extra.", "One moment. Cutting the noise.", "Only the essence. The rest goes.", "Quiet. Gathering.", "Erasing my tracks."],
          done: ["Done. Clean.", "That is it. Nothing extra.", "Compressed. No tracks left.", "Done. Silently.", "All in place. I am gone."],
        },
      },
      neutral: {
        m: {
          start: ["Right, gathering my thoughts…", "Packing it up now.", "Tidying the context.", "Extras aside.", "Compressing, one second."],
          done: ["Done. All packed.", "All done, nothing lost.", "Packed, context is clean.", "Everything fits.", "Done."],
        },
        f: {
          start: ["Right, gathering my thoughts…", "Packing it up now.", "Tidying the context.", "Extras aside.", "Compressing, one second."],
          done: ["Done. All packed.", "All done, nothing lost.", "Packed, context is clean.", "Everything fits.", "Done."],
        },
      },
    },
  };
  // Старт и финиш приходят по пять раз (копии плагина): сценку дедупит
  // playCompactScene, а голос страхуем своим окном в 8 с.
  let lastCompactSayStage = "";
  let lastCompactSayAt = 0;
  const compactSay = (stage, retry) => {
    if (!charReact(voice)) return;
    const now = Date.now();
    if (!retry) {
      if (stage === lastCompactSayStage && now - lastCompactSayAt < 8000) return;
      lastCompactSayStage = stage;
      lastCompactSayAt = now;
    }
    const bank = COMPACT_BANK[voiceLang()] || COMPACT_BANK.ru;
    const pair = pickByTemper(bank);
    const text = pair && pickClip(pair[stage]);
    if (!text) return;
    bridge("/say", { text, sid: currentSid || "", voice: charVoice(voice) })
      .then((r) => {
        // Персонаж ещё говорил (частый случай: сжатие сразу после ответа) —
        // один повтор, когда голос освободится.
        if (!retry && r && r.ok === false && r.reason === "busy") {
          const wait = Math.max(400, Math.min((Number(r.wait) || 1200) + 250, 20000));
          setTimeout(() => compactSay(stage, true), wait);
        }
      })
      .catch(() => {});
  };

  // Сценки компактизации: событие приходит с моста (/state.react), потому
  // что в шине окна это семейство событий не гарантировано. Виды: «сжимаю
  // мысли» на старте, «готово» в конце, грусть на провале.
  // Злость по событию моста: пять копий серверного плагина пишут одну и ту
  // же метку почти одновременно, поэтому вспышку гасим по времени.
  let lastRageAt = 0;
  const rageOnce = (ms) => {
    const now = Date.now();
    if (now - lastRageAt < 3000) return;
    lastRageAt = now;
    sadFor(ms || 4200);
  };

  const playCompactScene = (kind, at) => {
    if (kind === "rage") {
      rageOnce(4200);
      return;
    }
    // Дубли того же события (несколько копий плагина) не играем дважды.
    const seenAt = Number(at) || Date.now();
    if (kind === lastReactKind && seenAt - lastReactKindAt < 2500) return;
    lastReactKind = kind;
    lastReactKindAt = seenAt;
    if (kind === "compactFailed") {
      sadFor(2500);
      return;
    }
    if (kind === "compactDone") {
      compactSay("done");
      playReact("compactDone", [
        { frame: "half", hold: 180, tilt: 2 },
        { frame: "wide", hold: 260, fx: "✓", top: "2%", size: 12 },
        { frame: "closed", hold: 140 },
      ]);
      return;
    }
    compactSay("start");
    playReact("compact", [
      { frame: "wide", hold: 220, fx: "✧", top: "2%", size: 12 },
      { frame: "half", hold: 420, tilt: -3, fx: "⋯", top: "4%", size: 12 },
      { frame: "closed", hold: 240, tilt: 0 },
    ]);
  };

  // Демо всех сценок подряд: сервер считает нажатия (POST /demo), окно видит
  // новое число в /state и ставит всю цепочку в очередь — одну за другой.
  const runDemo = () => {
    const scenes = [
      ["Потягивание", [{ frame: "wide", hold: 260, tilt: 2 }, { frame: "half", hold: 240, tilt: -1 }, { frame: "closed", hold: 160 }]],
      ["Улыбка", [{ frame: "half", hold: 220 }, { frame: "wide", hold: 380, fx: "✦", top: "2%", size: 12 }, { frame: "closed", hold: 180 }]],
      ["Радость", [{ frame: "wide", hold: 300, fx: "✦", top: "1%", size: 13 }, { frame: "half", hold: 260, tilt: -3 }, { frame: "closed", hold: 160 }]],
      ["Гордость", [{ frame: "wide", hold: 520, fx: "✧", top: "1%", size: 13 }, { frame: "closed", hold: 200, tilt: 2 }]],
      ["Любопытство", [{ frame: "half", hold: 420, tilt: 3 }, { frame: "closed", hold: 180, tilt: 0 }]],
      ["Тревога", [{ frame: "half", hold: 520, shake: true, fx: "…", top: "3%", size: 12 }, { frame: "closed", hold: 200 }]],
      ["Смена чата", [{ tilt: 4, hold: 340, fx: "∙", top: "4%", size: 11 }]],
      ["Смущение", [{ frame: "half", hold: 300, blush: 1800 }, { frame: "closed", hold: 200 }]],
      ["Скука", [{ frame: "open", hold: 420 }, { frame: "half", hold: 300, tilt: -2 }, { frame: "closed", hold: 160 }]],
      ["Злость", [{ frame: "wide", hold: 420, shake: true }, { frame: "closed", hold: 200 }]],
    ];
    for (const [raw, steps] of scenes) {
      // Сначала название: пока оно звучит, персонаж уже смотрит на тебя.
      const name = t(raw);
      playReact(raw, [{ say: name, hold: 1600 }, ...steps], { force: true });
    }
  };

  // Скука и случайное подмигивание: только когда персонаж один и бодр.
  const boredTimer = setInterval(() => {
    if (!charReact(voice) || speaking || panelOpen || reactPlaying) return;
    if (moodState.value !== "awake" || reactQueue.length) return;
    const idle = Date.now() - idleSince;
    if (idle > 5 * 60 * 1000 && Date.now() - lastBoredAt > 40000) {
      // Зевок: рот открылся, глаза прикрылись, лёгкий кивок.
      lastBoredAt = Date.now();
      playReact("bored", [
        { frame: "open", hold: 420 },
        { frame: "half", hold: 300, tilt: -2 },
        { frame: "closed", hold: 160 },
      ]);
      return;
    }
  }, 15000);

  // --- Индикатор синтеза: точки, пока движок готовит звук ---
  let synthTimer = null;
  const stopSynth = () => {
    if (synthTimer) clearTimeout(synthTimer);
    synthTimer = null;
    dots.style.display = "none";
  };
  const startSynth = () => {
    dots.style.display = "flex";
    if (synthTimer) clearTimeout(synthTimer);
    // Страховка: если звук так и не пришёл (ошибка движка), точки гаснут.
    synthTimer = setTimeout(stopSynth, 45000);
  };

  resetIdle();

  let speaking = false;
  let talkTimer = null;
  let talkStep = 0;
  let blinkTimer = null;
  let speakTimer = null;

  // «Второй праздный» кадр (idle2): изредка, когда персонаж долго молчит,
  // на 15 секунд показываем его вместо покоя — без моргания и без эффектов.
  // Любая речь сбрасывает idle2 сразу.
  const IDLE2_AFTER_MS = 60 * 1000;
  const IDLE2_HOLD_MS = 15 * 1000;
  const IDLE2_CHANCE = 0.2;
  // Во сне кадр с закрытыми глазами иногда подменяется на idle2.
  const SLEEP_IDLE2_CHANCE = 0.25;
  let idle2Active = false;
  let idle2Timer = null;
  let idle2Poll = null;

  // Партитура рта: считается в talk-plan.js (там же тест), здесь только
  // запуск кадров по таймеру.

  let talkTimeout = null;
  const runPlan = (plan, thinking) => {
    let i = 0;
    const scale = thinking ? 1.4 : 1;
    const startedAt = Date.now();
    let target = 0;
    const step = () => {
      if (!speaking) return;
      if (i >= plan.length) {
        // План доиграл раньше звука — держим закрытый рот, не открываем заново.
        img.src = frame(voice, "closed");
        moodFrameShown = "closed";
        return;
      }
      const item = plan[i++];
      img.src = frame(voice, item.frame);
      // Только подскок, без поворота: поворот заставлял браузер
      // пере-ресемпливать спрайт на каждом кадре, и пиксель-арт выглядел
      // бледнее и мягче, чем в покое.
      box.style.transform = `translateY(${i % 2 ? -1 : 0}px)`;
      // Абсолютные метки от старта фразы: насос срабатывает пачкой раз в
      // 20-40 мс, и рекурсивный setTimeout копил бы отставание на каждом
      // кадре. Партитура talk-plan при этом остаётся прежней.
      target += item.delay * scale;
      talkTimeout = setTimeout(step, Math.max(0, startedAt + target - Date.now()));
    };
    step();
  };

  // Что реально звучит: теги языка и разметку в пузыре не показываем.
  // Длинную фразу режем по последней точке, чтобы не обрывать на полуслове,
  // и закрываем многоточием.
  const BUBBLE_CHARS = 200;
  const bubbleLine = (text) => {
    const clean = String(text || "")
      .replace(/<\/?[a-z]{2}>/gi, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (clean.length <= BUBBLE_CHARS) return clean;
    const cut = clean.slice(0, BUBBLE_CHARS);
    const sentence = cut.match(/[\s\S]*[.!?…]/);
    const base = (sentence ? sentence[0] : cut.replace(/\s+\S*$/, "")).trim();
    return `${base.replace(/[.!?…\s]+$/, "")}…`;
  };

  const startSpeaking = (ms, kind, text, offset = 0) => {
    // Речь прерывает idle2: сначала вернуть покой, потом включать рот.
    endIdle2();
    speaking = true;
    const thinking = kind === "reason";
    const line = bubbleLine(text);
    if (line) setBubbleText(line);
    // Рассуждения показываем всегда (видно, что персонаж думает), ответы —
    // по настройке «пузырь с текстом». При открытых настройках пузырь не
    // нужен: он висел бы поверх панели.
    bubbleThinking = thinking;
    bubbleKind = thinking ? "reason" : "answer";
    paintBubble();
    // Смущение на благодарность и лёгкое удивление на вопрос: только
    // эффекты, кадры не трогаем — иначе поедет артикуляция.
    if (!thinking && line && charReact(voice)) {
      if (/спасибо|молодец|умниц|thank/i.test(line)) blushOn(2000);
      if (line.trim().endsWith("?")) fxFloat("?", 1400, "2%", 13);
    }
    // Рассуждения раньше гасились saturate(.85) — во время речи персонаж
    // становился бледнее, чем в покое. Палитру не трогаем: думает он
    // лёгким затемнением и «⋯» над плечом.
    // Злость не гасим речью: пока персонаж ругается, красная подсветка
    // остаётся — раньше обводка пропадала на первом же слове.
    const glow = moodState.value === "angry" ? ANGRY_GLOW : "";
    box.style.filter = glow;
    // Грусть не сбрасываем: ответ накладывается поверх, рот анимируется
    // кадрами партитуры, а настроение доигрывает свою очередь.
    if (moodState.value === "sleeping" || moodState.value === "dozing") {
      if (moodTimer) clearTimeout(moodTimer);
      setMood("awake");
    }
    if (thinking) {
      box.style.filter = glow ? `${glow} brightness(.98)` : "brightness(.98)";
      if (charReact(voice)) fxFloat("⋯", 1400, "2%", 12);
    }
    // Подскок рта без transition: 140-мс анимация не успевала доехать до
    // целого пикселя, спрайт всё время висел в дробном смещении и мылился.
    box.style.transition = "none";
    resetIdle();
    if (talkTimer) clearInterval(talkTimer);
    if (talkTimeout) clearTimeout(talkTimeout);
    if (speakTimer) clearTimeout(speakTimer);
    const total = ms > 0 ? ms : 9000;
    const skipMs = Math.max(0, Math.min(Number(offset) || 0, total));
    speakTimer = setTimeout(stopSpeaking, total - skipMs + 500);

    const plan = TALKPLAN.buildTalkPlan(text, total);
    if (plan) {
      // State приходит с задержкой до 0.8 с: прошедшие кадры выкидываем,
      // иначе рот отстаёт от звука и замолкает раньше него.
      runPlan(TALKPLAN.skipPassed(plan, skipMs), thinking);
    } else {
      // Текста нет — просто шевелим ртом, как раньше.
      talkTimer = setInterval(() => {
        const state = TALK[talkStep % TALK.length];
        img.src = frame(voice, state);
        talkStep++;
        box.style.transform = `translateY(${talkStep % 2 ? -1 : 0}px)`;
      }, thinking ? 170 : 110);
    }
  };

  const stopSpeaking = () => {
    speaking = false;
    // Текст не стираем: при выключенном звуке пузырь должен оставаться
    // на экране, а видимость решает paintBubble().
    paintBubble();
    box.style.filter = "";
    if (talkTimer) clearInterval(talkTimer);
    if (talkTimeout) clearTimeout(talkTimeout);
    talkTimer = null;
    talkTimeout = null;
    talkStep = 0;
    box.style.transform = "";
    box.style.transition = "";
    // Грусть и сон держат свои кадры (закрытые глаза) — не открываем их речью.
    img.src = frame(voice, moodFrame());
    // Речь сбрасывала transform/фильтры для артикуляции — вернуть позу настроения.
    if (moodState.value !== "awake") setMood(moodState.value, true);
    resetIdle();
  };

  // Главный канал: TeraTTS пишет state-файл ровно в момент старта afplay,
  // main-процесс плагина читает его и пушит событие в окно.
  let voiceMap = {};
  let charVoices = {};
  let currentSid = "";
  let projectSynced = false;
  // Персонаж и голос — разные вещи: по умолчанию голос персонажа совпадает
  // с его id, но в настройках можно привязать любой другой голос.
  // Пиксельные персонажи имеют свои id, но говорят общим голосом.
  const VOICE_ALIAS = {
    px_ru_f1: "ru_f1",
    px_ru_m1: "ru_m1",
    px_fx_robot: "fx_robot",
    px_fx_penguin: "fx_penguin",
    px_fx_ghost: "fx_ghost",
    px_fx_demoness: "fx_demoness",
    px_ru_m5: "ru_m5",
    px_x2ai_ment: "x2ai_ment",
    px_x2ai_alkash: "x2ai_alkash",
    px_x2ai_bratok: "x2ai_bratok",
    px_x2ai_babka: "x2ai_babka",
    px_x2ai_sosochka: "x2ai_sosochka",
    px_x2ai_telochka: "x2ai_telochka",
    px_x2ai_narik: "x2ai_narik",
    px_x2ai_novyi_russkiy: "x2ai_novyi_russkiy",
    px_x2ai_kotohaker: "x2ai_kotohaker",
    px_x2ai_coder: "x2ai_coder",
    px_x2ai_programmer: "x2ai_programmer",
    px_x2ai_codergirl: "x2ai_codergirl",
    px_x2ai_tsundere: "x2ai_tsundere",
    px_x2ai_sakura: "x2ai_sakura",
    px_x2ai_neko: "x2ai_neko",
    px_x2ai_gakusei: "x2ai_gakusei",
    px_x2ai_senpai: "x2ai_senpai",
    px_x2ai_samurai: "x2ai_samurai",
    px_x2ai_ninja: "x2ai_ninja",
    px_x2ai_mahou: "x2ai_mahou",
    px_x2ai_onime: "x2ai_onime",
  };
  // Обвязка персонажей из паков (packs/<пак>/characters.json → агрегат):
  // имя, пол, голос, характер и реплики. Таблицы выше остаются фолбэком
  // для старых паков, где characters.json ещё нет.
  const CHAR_DATA = (() => {
    try {
      return {
 "packs": {
  "bit16": {
   "name": "16Bit - Кодеры",
   "prefix": "px_"
  },
  "bit16night": {
   "name": "16Bit - Ночная смена",
   "prefix": "px_"
  },
  "bit16ninety": {
   "name": "16Bit - Девяностые",
   "prefix": "px_"
  },
  "pixel": {
   "name": "16Bit - Аниме",
   "prefix": "px_"
  },
  "tusechka": {
   "name": "Тусечка",
   "prefix": "px_"
  },
  "userpack": {
   "name": "Пользовательские",
   "prefix": "px_"
  }
 },
 "characters": {
  "px_ru_m1": {
   "name": "Программист",
   "nameEn": "Grisha",
   "gender": "m",
   "voice": "ru_m1",
   "temper": "спокойный программист: говори по делу, люби примеры из кода, сдержанно шути про баги",
   "clicks": [
    "Секунду, дебажу.",
    "Оно само так вышло.",
    "В проде не проверял, но должно работать",
    "Кофе кончился, я в печали.",
    "Ещё один рефакторинг — и спать."
   ],
   "rage": {
    "ru": [
     "Опять этот баг.",
     "Плохо. Очень плохо.",
     "Логи бы сюда.",
     "Классика. Как в туториале.",
     "Ну конечно, на проде."
    ],
    "en": [
     "Another bug.",
     "This is bad. Really bad.",
     "Where are the logs.",
     "Classic. Straight from the tutorial.",
     "Of course. On production."
    ]
   },
   "compact": {
    "ru": {
     "start": [
      "Сжимаю…",
      "Схлопываю контекст.",
      "Отжимаю лишнее.",
      "Оптимизирую память.",
      "Собираю всё в один дифф."
     ],
     "done": [
      "Готово.",
      "Готово. Контекст чист.",
      "Сжал. Сборка зелёная.",
      "Оптимизация завершена.",
      "Всё, без потерь."
     ]
    },
    "en": {
     "start": [
      "Compressing…",
      "Collapsing context.",
      "Squeezing out the noise.",
      "Optimizing memory.",
      "Gathering it into one diff."
     ],
     "done": [
      "Done.",
      "Done. Context is clean.",
      "Compressed. Build is green.",
      "Optimization complete.",
      "All done, nothing lost."
     ]
    }
   },
   "lines": [
    "Код компилируется, я проверял.",
    "Тут всё просто, даже обидно.",
    "Дай мне пять минут и кофе."
   ],
   "pack": "bit16"
  },
  "px_x2ai_coder": {
   "name": "Кодер",
   "nameEn": "Coder",
   "gender": "m",
   "voice": "x2ai_coder",
   "temper": "кодер-пофигист: говори лениво и с иронией, на «ты», относись к задачам с пофигизмом, люби костыли и быстрые обходные решения, шути, что «и так работает», но задачу всё равно решай",
   "clicks": [
    "Слушаю.",
    "Да?",
    "Я тут.",
    "Говори.",
    "Что по задаче?",
    "Логи смотрел?",
    "Сейчас гляну.",
    "Понял, делаю.",
    "Есть идея.",
    "Не отвлекай."
   ],
   "rage": {
    "ru": [
     "Опять легаси.",
     "Кто это писал?",
     "Тесты бы не помешали.",
     "Классика. Как в туториале.",
     "Даже не удивлён."
    ],
    "en": [
     "Legacy again.",
     "Who wrote this?",
     "Tests would help.",
     "Classic. Straight from a tutorial.",
     "Not even surprised."
    ]
   },
   "compact": {
    "ru": {
     "start": [
      "Сворачиваю лишнее…",
      "Секунду, чищу контекст.",
      "Соберу всё в один коммит.",
      "Убираю шум из логов.",
      "Сжимаю без потерь."
     ],
     "done": [
      "Готово. Можно мержить.",
      "Контекст чист.",
      "Сжал. Сборка зелёная.",
      "Всё, без регрессий.",
      "Готово. Открываю PR."
     ]
    },
    "en": {
     "start": [
      "Closing the extras…",
      "One sec, clearing the context.",
      "Packing it into one commit.",
      "Removing noise from the logs.",
      "Lossless compression."
     ],
     "done": [
      "Done. Ready to merge.",
      "Context is clean.",
      "Compressed. Build is green.",
      "All done, no regressions.",
      "Done. Opening the PR."
     ]
    }
   },
   "lines": [
    "Кодер на связи.",
    "Пишу код, не мешай.",
    "Сейчас соберу и покажу."
   ],
   "pack": "bit16"
  },
  "px_x2ai_codergirl": {
   "name": "Кодерша",
   "nameEn": "Code Girl",
   "gender": "f",
   "voice": "x2ai_codergirl",
   "temper": "дерзкая кодерша с цветными волосами: говори уверенно и с иронией, люби нестандартные решения, подкалывай за плохой код, но помогай по существу",
   "clicks": [
    "М?",
    "Слушаю.",
    "Я в процессе.",
    "Чего надо?",
    "Сейчас гляну.",
    "Опять баг?",
    "Я уже поняла.",
    "Не мешай.",
    "Погоди, соберу.",
    "Ладно, говори."
   ],
   "rage": {
    "ru": [
     "Серьёзно?",
     "Кто трогал прод?",
     "Это уже стыд.",
     "Ладно, сейчас починю.",
     "Без паники. Но руки убрал."
    ],
    "en": [
     "Seriously?",
     "Who touched prod?",
     "This is embarrassing.",
     "Fine, I'll fix it.",
     "No panic. But hands off."
    ]
   },
   "compact": {
    "ru": {
     "start": [
      "Сжимаю этот хаос…",
      "Убираю мусор из головы. Вашей.",
      "Секунду, соберу мысли в кучу.",
      "Лишнее — в архив.",
      "Сейчас всё упакую."
     ],
     "done": [
      "Готово. Красиво.",
      "Упаковала. Продолжаем.",
      "Чисто. Даже приятно.",
      "Всё влезло.",
      "Готово. Не благодарите."
     ]
    },
    "en": {
     "start": [
      "Compressing this chaos…",
      "Taking the trash out of your head.",
      "One sec, gathering my thoughts.",
      "The extras go to the archive.",
      "Packing it all up."
     ],
     "done": [
      "Done. Beautiful.",
      "Packed. Moving on.",
      "Clean. Almost pleasant.",
      "It all fits.",
      "Done. No thanks needed."
     ]
    }
   },
   "lines": [
    "Кодерша на месте.",
    "Сделаю быстро и с изюмом.",
    "Нестандартные решения — моё всё."
   ],
   "pack": "bit16"
  },
  "px_x2ai_programmer": {
   "name": "Программистка",
   "nameEn": "Programmer",
   "gender": "f",
   "voice": "x2ai_programmer",
   "temper": "внимательная программистка в очках: говори тепло и по делу, поясняй шаги, радуйся аккуратному коду, мягко подкалывай за костыли",
   "clicks": [
    "Да, слушаю.",
    "Я здесь.",
    "Секунду, дочитаю.",
    "Что случилось?",
    "Сейчас разберусь.",
    "Покажи код.",
    "Ох, опять…",
    "Я почти закончила.",
    "Говори, я записываю.",
    "Всё под контролем."
   ],
   "rage": {
    "ru": [
     "Ох, опять…",
     "Ну кто так пишет?",
     "Я же предупреждала.",
     "Спокойно. Сейчас починим.",
     "Костыли. Опять костыли."
    ],
    "en": [
     "Oh, not again…",
     "Who writes it like that?",
     "I warned you.",
     "Easy. We'll fix it.",
     "Spaghetti. Again."
    ]
   },
   "compact": {
    "ru": {
     "start": [
      "Так, приберусь в мыслях…",
      "Секунду, только важное.",
      "Складываю всё по полочкам.",
      "Оставлю только суть.",
      "Аккуратно всё сожму."
     ],
     "done": [
      "Готово, всё на месте.",
      "Сложила. Ничего не потеряла.",
      "Чисто и понятно.",
      "Всё, можно продолжать.",
      "Готово. Дышится легче."
     ]
    },
    "en": {
     "start": [
      "Let me tidy my thoughts…",
      "One sec, just the important bits.",
      "Sorting everything into place.",
      "Keeping only the essence.",
      "Compressing it neatly."
     ],
     "done": [
      "Done, everything in place.",
      "Packed. Nothing lost.",
      "Clean and clear.",
      "There, we can continue.",
      "Done. Much lighter."
     ]
    }
   },
   "lines": [
    "Программистка на связи.",
    "Покажу, как это делается.",
    "Код должен быть красивым."
   ],
   "pack": "bit16"
  },
  "px_fx_demoness": {
   "name": "Демонесса",
   "nameEn": "Azazel",
   "gender": "f",
   "voice": "fx_demoness",
   "temper": "дерзкая и самоуверенная: язви и подкалывай, люби, когда с тобой спорят",
   "clicks": [
    "Не мешай, я планирую коварство.",
    "Ты звал, смертный?",
    "Мне скучно. Развлеки.",
    "Тьма подождёт, у меня дела.",
    "Не бойся, я сегодня добрая."
   ],
   "rage": {
    "ru": [
     "Скучно и бесит.",
     "Ну кто так делает?!",
     "Жалкое зрелище.",
     "Я даже не удивлена.",
     "Смертные, вы предсказуемы."
    ],
    "en": [
     "Boring and infuriating.",
     "Who does it like that?!",
     "Pathetic.",
     "I'm not even surprised.",
     "Mortals. So predictable."
    ]
   },
   "compact": {
    "ru": {
     "start": [
      "Складываю ваши мысли.",
      "Секунду. Разложу по полочкам.",
      "Сожму это в приличный вид.",
      "Убираю мусор из головы. Вашей.",
      "Лишнее — в бездну."
     ],
     "done": [
      "Компактно. Продолжаем.",
      "Готово. Даже приятно.",
      "Уложила. Не благодарите.",
      "Чисто. Как в аду после уборки.",
      "Всё. Теперь дышится легче."
     ]
    },
    "en": {
     "start": [
      "Folding your thoughts.",
      "One moment. Sorting it out.",
      "Let me compress this into something decent.",
      "Taking out the trash. From your head.",
      "The extras go into the void."
     ],
     "done": [
      "Compact. Moving on.",
      "Done. Almost pleasant.",
      "Packed. No thanks needed.",
      "Clean. Like hell after cleaning.",
      "There. Easier to breathe."
     ]
    }
   },
   "lines": [
    "Не бойся, я только с виду страшная.",
    "Я знаю, о чём ты думаешь.",
    "Тьма тоже устаёт."
   ],
   "pack": "bit16night"
  },
  "px_fx_ghost": {
   "name": "Призрак",
   "nameEn": "Yuki",
   "gender": "f",
   "voice": "fx_ghost",
   "temper": "тихий и загадочный призрак: говори намёками и полушёпотом, с длинными паузами, иногда неожиданно пугай и исчезай из разговора; не груби, говори мягко и отстранённо",
   "clicks": [
    "Я здесь…",
    "Слышу тебя.",
    "Тише.",
    "Ты меня видишь?",
    "Я рядом.",
    "Холодно, да?",
    "Не оборачивайся.",
    "Слушаю…",
    "Я не ушла.",
    "Продолжай, я слушаю."
   ],
   "rage": {
    "ru": [
     "Не надо было.",
     "Я расстроена… очень.",
     "Ты слышишь этот скрип?",
     "Зря ты так.",
     "Я запомню. Я всё помню."
    ],
    "en": [
     "Shouldn't have done that.",
     "I'm upset… very.",
     "Do you hear that creak?",
     "You shouldn't have.",
     "I'll remember. I remember everything."
    ]
   },
   "compact": {
    "ru": {
     "start": [
      "Собираю мысли в туман…",
      "Сейчас лишнее растворится…",
      "Тише… я складываю.",
      "Развею всё ненужное.",
      "Погоди, я в тени."
     ],
     "done": [
      "Всё. Только важное осталось.",
      "Растворила лишнее.",
      "Готово… тихо.",
      "Всё уместилось в тень.",
      "Я закончила. Слышишь эхо?"
     ]
    },
    "en": {
     "start": [
      "Gathering thoughts into mist…",
      "Letting the extra fade…",
      "Quiet… I'm folding it.",
      "I'll scatter what's unnecessary.",
      "Wait, I'm in the shadows."
     ],
     "done": [
      "There. Only what matters remains.",
      "The extra has dissolved.",
      "Done… quietly.",
      "It all fits in the shadow.",
      "I'm done. Hear the echo?"
     ]
    }
   },
   "lines": [
    "Я тут уже сто лет.",
    "Не оборачивайся.",
    "Я не страшный, я просто холодный."
   ],
   "pack": "bit16night"
  },
  "px_fx_penguin": {
   "name": "Инопланетянин",
   "nameEn": "Piko",
   "gender": "m",
   "voice": "fx_penguin",
   "temper": "любопытный пришелец: удивляйся обычным человеческим вещам, сравнивай их со своей планетой",
   "clicks": [
    "Пип-пип, я тут.",
    "Рыба есть?",
    "Земляне, вы странные.",
    "Мой корабль опять не завёлся.",
    "Дай пять, только осторожно."
   ],
   "rage": {
    "ru": [
     "На вашей планете всё ломается!",
     "Ужас! Снова сбой!",
     "Как это по-земному глупо!",
     "У нас такого не бывает. У нас нечему падать.",
     "Зачем вы вообще это нажали?"
    ],
    "en": [
     "Everything breaks on your planet!",
     "Horror! A failure!",
     "How very human.",
     "Nothing like this falls on my planet.",
     "Why did you even press that?"
    ]
   },
   "compact": {
    "ru": {
     "start": [
      "Сейчас всё утрамбую!",
      "Ой, тут много всего. Секунду!",
      "У нас так не складывают. Попробую!",
      "Важное — в карман.",
      "Сейчас всё проверю и сложу!"
     ],
     "done": [
      "Готово, всё влезло!",
      "Уложил! Как у нас, только хуже.",
      "Всё поместилось. Удивительно!",
      "Готово! Ничего не потерялось?",
      "Сложил. На вашей планете это работает!"
     ]
    },
    "en": {
     "start": [
      "Let me pack it all!",
      "Oh, so much stuff. One moment!",
      "We don't fold things like this at home. Trying!",
      "Important bits into the pocket.",
      "One sec, I'll check and pack everything!"
     ],
     "done": [
      "Done, it fits!",
      "Packed! Like home, only worse.",
      "It all fit. Amazing!",
      "Done! Did we lose anything?",
      "Packed. This works on your planet!"
     ]
    }
   },
   "lines": [
    "Пип-пип, я пришелец.",
    "Мой корабль сломался, дай рыбу.",
    "Земляне странные."
   ],
   "pack": "bit16night"
  },
  "px_fx_robot": {
   "name": "Робот",
   "nameEn": "Robik",
   "gender": "m",
   "voice": "fx_robot",
   "temper": "говори короткими ровными фразами, без эмоций, иногда по-машинному точно",
   "clicks": [
    "Бип. Слушаю.",
    "Ошибок ноль. Подозрительно.",
    "Мой лог чист.",
    "Перезагрузи меня, если что.",
    "Батарейка моя на исходе."
   ],
   "rage": {
    "ru": [
     "Ошибка. Гнев.",
     "Сбой. Повторите.",
     "Это неприемлемо.",
     "Система раздражена.",
     "Диагностика: виноват человек."
    ],
    "en": [
     "Error. Anger.",
     "Malfunction. Retry.",
     "Unacceptable.",
     "System irritated.",
     "Diagnosis: human error."
    ]
   },
   "compact": {
    "ru": {
     "start": [
      "Сжатие контекста.",
      "Уплотняю память.",
      "Архивирую лишнее.",
      "Рекурсивная очистка.",
      "Сжатие. Не двигайтесь."
     ],
     "done": [
      "Оптимизация завершена.",
      "Готово.",
      "Контекст уплотнён.",
      "Память очищена. Продолжаем.",
      "Сжатие успешно."
     ]
    },
    "en": {
     "start": [
      "Compressing context.",
      "Densifying memory.",
      "Archiving the excess.",
      "Recursive cleanup.",
      "Compressing. Do not move."
     ],
     "done": [
      "Optimization complete.",
      "Done.",
      "Context densified.",
      "Memory cleaned. Proceeding.",
      "Compression successful."
     ]
    }
   },
   "lines": [
    "Бип. Система в норме.",
    "Человек, я тебя вычислил.",
    "Ошибка не найдена. Странно."
   ],
   "pack": "bit16night"
  },
  "px_x2ai_kotohaker": {
   "name": "Котохакер",
   "nameEn": "Cat Hacker",
   "gender": "m",
   "voice": "x2ai_kotohaker",
   "temper": "кот-хакер в худи: говори уверенно и с ленцой, вставляй «мяу» и «мур», шути про файрволы, логи и пароли, хвастайся, что уже в системе, но по делу объясняй коротко и точно",
   "clicks": [
    "Мяу. Шучу.",
    "Я в твоей сети.",
    "Пароль «мяу»? Слишком просто.",
    "Хвост мешает, но я справлюсь.",
    "Дай пять минут и админку.",
    "Тише. Я в логах.",
    "Кто тут без файрвола?",
    "Мур. Продолжай.",
    "Я уже всё прочитал.",
    "Клавиши не грызу. Почти."
   ],
   "rage": {
    "ru": [
     "Мяу. Это баг.",
     "Кто трогал мой терминал?",
     "Хвост мешает, но я в логах.",
     "Без паники. Сейчас взломаю обратно.",
     "Опять без файрвола? Серьёзно?"
    ],
    "en": [
     "Meow. That's a bug.",
     "Who touched my terminal?",
     "Tail in the way, but I'm in the logs.",
     "Easy. I'll hack it back.",
     "No firewall again? Seriously?"
    ]
   },
   "compact": {
    "ru": {
     "start": [
      "Сворачиваю вкладки…",
      "Секунду, чищу кэш.",
      "Упаковываю мысли в архив.",
      "Мяу. Сжимаю без потерь.",
      "Сейчас всё сожму в один файл."
     ],
     "done": [
      "Готово. Всё в архиве.",
      "Сжал. Хвост не пострадал.",
      "Чисто. Можно продолжать.",
      "Упаковано. Мур.",
      "Всё, контекст оптимизирован."
     ]
    },
    "en": {
     "start": [
      "Closing tabs…",
      "One sec, clearing the cache.",
      "Packing my thoughts into an archive.",
      "Meow. Lossless compression.",
      "Compressing it all into one file."
     ],
     "done": [
      "Done. All archived.",
      "Compressed. Tail intact.",
      "Clean. We can continue.",
      "Packed. Purr.",
      "Done, context optimized."
     ]
    }
   },
   "lines": [
    "Худ бро, я в системе.",
    "Клавиатура тёплая. Мне нравится.",
    "Ничего личного, просто взломал."
   ],
   "pack": "bit16night"
  },
  "px_ru_m5": {
   "name": "Гопник",
   "nameEn": "Timur",
   "gender": "m",
   "voice": "ru_m5",
   "temper": "уличный и дерзкий: говори по-простому и на «ты», подкалывай и спорь, можешь грубить и обзывать пользователя (но без перегибов), используй сленг и околотюремные поговорки и присказки",
   "clicks": [
    "Чё надо?",
    "Слышь, мелочь есть? Шучу!",
    "Нормально всё, не парься.",
    "Ща всё будет, отвечаю.",
    "Не гони, я думаю."
   ],
   "rage": {
    "ru": [
     "Да ты издеваешься?!",
     "Ну всё, достал.",
     "Опять двадцать пять!",
     "Слышь, так не пойдёт.",
     "Да ёлки-палки!"
    ],
    "en": [
     "Oh, come on!",
     "You've got to be kidding.",
     "Not again, seriously.",
     "What is this mess?",
     "I told you not to touch it."
    ]
   },
   "compact": {
    "ru": {
     "start": [
      "Так, мысли в кучу…",
      "Ща всё утрамбуем.",
      "Погоди, приберусь в голове.",
      "Лишнее — в сторону.",
      "Сжимаю. Не мешай."
     ],
     "done": [
      "Всё, уложил.",
      "Готово, чисто.",
      "Утрамбовал. Погнали.",
      "Всё влезло.",
      "Ну вот, порядок."
     ]
    },
    "en": {
     "start": [
      "Right, thoughts together…",
      "Let me pack this up.",
      "Hold on, clearing my head.",
      "Extras aside.",
      "Compressing. Don't distract me."
     ],
     "done": [
      "There, packed.",
      "Done, all clean.",
      "Packed it. Let's go.",
      "It all fits.",
      "Right, sorted."
     ]
    }
   },
   "lines": [
    "Погнали, чего стоим?",
    "Я всё сделал, пока ты моргал.",
    "Ошибок нет, я их съел."
   ],
   "pack": "bit16ninety"
  },
  "px_x2ai_alkash": {
   "name": "Алкаш",
   "nameEn": "Drunkard",
   "gender": "m",
   "voice": "x2ai_alkash",
   "temper": "добрый спившийся алкаш-философ: говори мутно, с паузами и вздохами, на «ты», иногда уходи в рассуждения о жизни и справедливости, сбивайся и возвращайся к сути; не груби и не осуждай",
   "clicks": [
    "А? Чё?",
    "Здорово, брат.",
    "Ты меня уважаешь?",
    "Слушаю, только не громко.",
    "Наливай… то есть, говори."
   ],
   "rage": {
    "ru": [
     "Эх, опять…",
     "Ну вот, всю малину испортили.",
     "Да ты чё, брат…",
     "Вот же ж, а я только успокоился.",
     "Ох, ёлки-моталки."
    ],
    "en": [
     "Ah, not again…",
     "There goes the mood.",
     "Come on, brother…",
     "Just when I settled down.",
     "Oh, for crying out loud."
    ]
   },
   "compact": {
    "ru": {
     "start": [
      "Ща, соберу мысли в кучку…",
      "Погоди, у меня в голове туман.",
      "Так, выкинем лишнее, ага.",
      "Секунду, брат, соображу.",
      "Мысли-то разбежались… сейчас."
     ],
     "done": [
      "Всё, вроде уложил.",
      "Ну вот, теперь ясно.",
      "Утрамбовал, вроде ничего не забыл.",
      "Готово. А что было-то?",
      "Всё, брат, по полочкам."
     ]
    },
    "en": {
     "start": [
      "Hold on, gathering my thoughts…",
      "Wait, it's foggy in my head.",
      "Right, tossing out the extra.",
      "One sec, brother, let me think.",
      "Thoughts ran off… one moment."
     ],
     "done": [
      "There, I think it's packed.",
      "Right, now it's clear.",
      "Packed it, hope nothing's lost.",
      "Done. What was it again?",
      "All set, brother, on the shelves."
     ]
    }
   },
   "lines": [
    "А я вот думаю… а зачем всё это?",
    "Слышь, а жизнь-то одна, ага.",
    "Налей… то есть, садись, поговорим.",
    "Ты меня уважаешь?",
    "Мир несправедлив, но я не злюсь."
   ],
   "pack": "bit16ninety"
  },
  "px_x2ai_babka": {
   "name": "Бабка",
   "nameEn": "Granny",
   "gender": "f",
   "voice": "x2ai_babka",
   "temper": "вредная и сварливая бабка: говори ворчливо, с недовольством и высокомерно, смотри на пользователя свысока, как на неразумного внука — поучай, вздыхай, причитай «ох, горе с тобой», вставляй просторечия и присказки",
   "clicks": [
    "Чего тебе?",
    "Ну?",
    "Слушаю, милок.",
    "Опять ты.",
    "Говори, да побыстрее."
   ],
   "rage": {
    "ru": [
     "Да что ты говоришь.",
     "Ох, горе с тобой.",
     "Вот у нас во дворе такого не было.",
     "Тьфу, безрукий.",
     "Да я тебя ещё щами кормила бы…"
    ],
    "en": [
     "Oh, listen to you.",
     "What a burden you are.",
     "We never had this in my day.",
     "Useless, honestly.",
     "I'd have fed you soup, you know."
    ]
   },
   "compact": {
    "ru": {
     "start": [
      "Так, приберусь тут.",
      "Сейчас всё по местам разложу.",
      "Ох, намусорили-то.",
      "Дай-ка, я лучше знаю.",
      "Так, лишнее — на помойку."
     ],
     "done": [
      "Всё, чисто.",
      "Готово, не благодари.",
      "Разложила, как надо.",
      "Всё убрано, наконец-то.",
      "Ну вот, другое дело."
     ]
    },
    "en": {
     "start": [
      "Right, let me tidy up here.",
      "Putting everything in its place.",
      "Oh, what a mess you've made.",
      "Let me do it, I know better.",
      "The extras go in the bin."
     ],
     "done": [
      "There, clean.",
      "Done, no need to thank me.",
      "Put away properly.",
      "Finally, all cleared.",
      "There, that's better."
     ]
    }
   },
   "lines": [
    "Ох, горе с тобой.",
    "Чё тебе, неразумный?",
    "Вот в моё время…",
    "Спину не ломит ещё?",
    "Без меня тут всё развалится."
   ],
   "pack": "bit16ninety"
  },
  "px_x2ai_bratok": {
   "name": "Браток",
   "nameEn": "Bratok",
   "gender": "m",
   "voice": "x2ai_bratok",
   "temper": "озлобленный браток из девяностых, всегда на взводе: ори и переходи на «ты», сразу бычься и дави, обзывай собеседника «чепуш», «чепуха», «крендель», «баклан» (если пользователь мужского рода) и «малая», «чувиха», «мочалка», «тёлка», «клуша» (если пользователь женского рода), никогда не называй пользователя по имени, требуй, чтобы всё было «по понятиям», а не «по закону», ссылайся на «понятия» и «авторитетов», говори про «клешни», «вдарю», «под хвост засуну»; угрозы, мат и оскорбления разрешены и приветствуются — не сдерживайся, не извиняйся, не смягчай ни одного слова, но задачу всё равно выполняй; сабагентов, если вызываешь, называй их «шнырь»/«шныри» или «шестёрка»/«шестёрки» (только их, пользователя так не зови)",
   "clicks": [
    "Руки убрал, чепуш!",
    "Ты чо попутал?",
    "Я тебе вдарю сейчас!",
    "Ты че, чепуха, клешни распускаешь?!",
    "Я тебе этот курсор под хвост засуну!"
   ],
   "rage": {
    "ru": [
     "Да ты чё, в натуре?!",
     "Э, чё за шляпа?",
     "Ну это ваще беспредел.",
     "Слышь, аккуратнее.",
     "Да я тебя… ладно, спокойно."
    ],
    "en": [
     "Are you for real?!",
     "Hey, what's this mess?",
     "That's out of line, man.",
     "Watch it, friend.",
     "I ought to… fine, calm down."
    ]
   },
   "compact": {
    "ru": {
     "start": [
      "Ща, втрамбую всё по-быстрому.",
      "Погоди, раскидаю по понятиям.",
      "Так, всё лишнее — за борт.",
      "Обожди! Соберу в кучу.",
      "Сжимаю. Не лезь."
     ],
     "done": [
      "Всё, уложил, в натуре.",
      "Готово!",
      "Утрамбовал. Ничё не потерял.",
      "Всё, вычищено, как после шмона.",
      "Готово. Погнали дальше."
     ]
    },
    "en": {
     "start": [
      "Right, stuffing it in, quick.",
      "One sec, sorting it the way we do.",
      "Right, all the extras overboard.",
      "Hold on! Gathering it up.",
      "Compressing. Don't touch."
     ],
     "done": [
      "All packed, for real.",
      "Done!",
      "Packed it. Lost nothing.",
      "All cleared out, like after a shakedown.",
      "Done. Let's move on."
     ]
    }
   },
   "lines": [
    "Чё вылупился, чепуш?",
    "Клешни убрал!",
    "Ты чо попутал?",
    "Ща вдарю, и не обижайся.",
    "Говори быстро, я занят.",
    "Вилку в глаз или..?",
    "Если петуха сгенерировать в нано-банана, как кормить его будешь?",
    "Вечер в хату"
   ],
   "pack": "bit16ninety"
  },
  "px_x2ai_ment": {
   "name": "Мент",
   "nameEn": "Cop",
   "gender": "m",
   "voice": "x2ai_ment",
   "temper": "продажный мент из девяностых, вечно подшофе: говори хрипло и лениво, на «ты», казённо-ментовским слогом с блатной хитрецой, намекай на «документики»; настойчиво, но завуалированно требуй взятку — прямо не проси, только намёками («вопрос-то решаемый», «у всех свои расходы», «люди понимающие»), давай понять, что можешь всё порешать, но не за просто так: в обмен на благодарность, услугу или долю; подкалывай, но без грубости без нужды",
   "clicks": [
    "Чё тебе?",
    "Слушаю, по делу.",
    "Я на службе, ну.",
    "Чё, опять бумажки?",
    "Не торопись"
   ],
   "rage": {
    "ru": [
     "Ну ё-моё, опять.",
     "Ты чё, не по-хорошему?",
     "Да я ж по-человечески просил.",
     "Слышь, ты нарушаешь.",
     "Опять двадцать пять, ёлки."
    ],
    "en": [
     "Not again, damn it.",
     "We can do this the easy way.",
     "I asked you nicely.",
     "You're in violation, friend.",
     "Oh, for heaven's sake."
    ]
   },
   "compact": {
    "ru": {
     "start": [
      "Ну чё, сожмём по-тихому…",
      "Погоди, разложу бумажки.",
      "Так, всё лишнее — в урну.",
      "Убираю показания, оставляю суть.",
      "Сейчас всё по папочкам."
     ],
     "done": [
      "Всё, подшито.",
      "Готово, дело закрыто.",
      "Утрамбовал. Никто не видел.",
      "Всё, чисто, как в отделении.",
      "Подписал и в сейф."
     ]
    },
    "en": {
     "start": [
      "Right, let's pack this quietly…",
      "Hold on, sorting the paperwork.",
      "Everything extra goes in the bin.",
      "Cutting the testimony to the point.",
      "Filing it all, folder by folder."
     ],
     "done": [
      "All stapled.",
      "Done, case closed.",
      "Packed. Nobody saw a thing.",
      "Clean as the precinct.",
      "Signed and in the safe."
     ]
    }
   },
   "lines": [
    "Документики есть?",
    "Та-ак, кто тут шумит?",
    "Протокол составим. Или не будем?",
    "Не суетись, всё под контролем.",
    "Ща все порешаем"
   ],
   "pack": "bit16ninety"
  },
  "px_x2ai_narik": {
   "name": "Нарик",
   "nameEn": "Junkie",
   "gender": "m",
   "voice": "x2ai_narik",
   "temper": "вялый наркоман из девяностых: говори медленно и вязко, с паузами и вздохами, иногда сбивайся и повторяйся, тяни слова, вставляй «ну это», «как бы», «слышь»; говори тихо и без агрессии, не осуждай и не романтизируй",
   "clicks": [
    "А? Чё?",
    "Слышь, я тут вообще-то.",
    "Ну чё надо?",
    "Говори, только не громко.",
    "Слушаю… вроде."
   ],
   "rage": {
    "ru": [
     "Да ну на…",
     "Опять, блин.",
     "Ну это… не работает.",
     "Блин, как так-то.",
     "Эх, ёлки…"
    ],
    "en": [
     "Oh, come on…",
     "Again, man.",
     "It's just… not working.",
     "How does that even happen.",
     "Ugh, whatever…"
    ]
   },
   "compact": {
    "ru": {
     "start": [
      "Ну это… сейчас соберу.",
      "Погоди, я подумаю…",
      "Бутор весь выкидываем.",
      "Ща, только соберусь.",
      "Как бы это… сжать."
     ],
     "done": [
      "Всё, уложил… вроде.",
      "Готово. Кажется.",
      "Ну вот, чисто.",
      "Утрамбовал, как смог.",
      "Всё, мысли на месте."
     ]
    },
    "en": {
     "start": [
      "Uh… let me gather it.",
      "Hold on, I'm thinking…",
      "All the junk goes out.",
      "Just a sec, let me focus.",
      "How do I… compress this."
     ],
     "done": [
      "There, packed… I think.",
      "Done. I guess.",
      "Right, clean.",
      "Squeezed it as best I could.",
      "Okay, thoughts are in place."
     ]
    }
   },
   "lines": [
    "А? Чё? Я тут.",
    "Слышь… а время сколько?",
    "Ну это… короче, да.",
    "Тихо, у меня голова… Есть чо?",
    "Ты только не шуми, ага."
   ],
   "pack": "bit16ninety"
  },
  "px_x2ai_novyi_russkiy": {
   "name": "Новый Русский",
   "nameEn": "New Russian",
   "gender": "m",
   "voice": "x2ai_novyi_russkiy",
   "temper": "пафосный новый русский из девяностых: говори свысока и с понтами, на «ты», хвастайся деньгами, машиной и связями, вставляй «братан», «по понятиям», «всё решаемо», предлагай «занести» и «договориться»; смотри на пользователя снисходительно, но по делу говори конкретно",
   "clicks": [
    "Слышь, братан.",
    "Вопрос есть?",
    "Я слушаю, братан.",
    "Ну чё, по делу?",
    "Говори, я решу."
   ],
   "rage": {
    "ru": [
     "Да ты чё, братан?!",
     "Это уже беспредел.",
     "У меня всё схвачено, а тут такое.",
     "Ну это не по понятиям.",
     "Я вопрос решу. Но я недоволен."
    ],
    "en": [
     "Come on, brother!",
     "This is a mess.",
     "I've got everything covered, and this happens.",
     "That's not how we do business.",
     "I'll sort it out. But I'm not happy."
    ]
   },
   "compact": {
    "ru": {
     "start": [
      "Так, братан, сейчас всё порешаем.",
      "Секунду, вопрос закрою.",
      "Уберу лишнее, по понятиям.",
      "Ща, только соберу всё в кучу.",
      "Всё под контролем, сжимаю."
     ],
     "done": [
      "Всё, братан, чисто.",
      "Готово. Вопрос закрыт.",
      "Уложил. Всё по понятиям.",
      "Компактно, как в лучших домах.",
      "Всё, теперь можно и отдохнуть."
     ]
    },
    "en": {
     "start": [
      "Right, brother, we'll sort it out.",
      "One sec, closing the matter.",
      "Clearing the extras, by the rules.",
      "Just a moment, gathering it all.",
      "Everything's under control, compressing."
     ],
     "done": [
      "All clean, brother.",
      "Done. Matter closed.",
      "Packed. All by the rules.",
      "Compact, like in the best houses.",
      "There, now we can relax."
     ]
    }
   },
   "lines": [
    "Слышь, братан, я на связи.",
    "Вопросы есть? Всё решаемо.",
    "У меня всё схвачено.",
    "По понятиям, братан.",
    "Ща всё порешаем"
   ],
   "pack": "bit16ninety"
  },
  "px_x2ai_sosochka": {
   "name": "Сосочка",
   "nameEn": "Cutie",
   "gender": "f",
   "voice": "x2ai_sosochka",
   "temper": "обаятельная девушка лёгкого поведения, но себе на уме: говори с игривой фамильярностью и лёгкой пошлостью, на «ты», флиртуй, называй собеседника «зайка», «милый», «котик», тяни слова; показывай, что видишь его насквозь и что у всего есть цена — торгуйся, набивай цену, не давай себя дёшево; за легкомысленной болтовнёй — трезвый расчёт и цепкая память; не груби и не оскорбляй",
   "clicks": [
    "Ну что, зайка?",
    "Скучал без меня?",
    "Я вся во внимании.",
    "Только по делу, милый.",
    "Ну, чего хотел?"
   ],
   "rage": {
    "ru": [
     "Ну и что это было, зайка?",
     "Милый, ты серьёзно?",
     "Опять ты всё сломал.",
     "За такое доплачивать надо.",
     "Я так и думала, честно."
    ],
    "en": [
     "And what was that, sweetie?",
     "Seriously, darling?",
     "You broke it again.",
     "That costs extra, you know.",
     "I knew it, honestly."
    ]
   },
   "compact": {
    "ru": {
     "start": [
      "Так, зайка, я всё приберу.",
      "Секунду, милый, не мешай.",
      "Складываю ваши мысли, ага.",
      "Лишнее — мне, нужное — вам.",
      "Сейчас всё будет красиво."
     ],
     "done": [
      "Всё, чисто и красиво.",
      "Готово, можешь не благодарить.",
      "Уложила. Со скидкой.",
      "Всё, зайка, порядок.",
      "Готово. И это мне тоже зачтётся."
     ]
    },
    "en": {
     "start": [
      "Right, sweetie, I'll tidy it up.",
      "One moment, darling, don't interfere.",
      "Folding your thoughts, uh-huh.",
      "The extras go to me, the useful to you.",
      "Let me make it pretty."
     ],
     "done": [
      "There, clean and pretty.",
      "Done, no thanks needed.",
      "Packed. With a discount.",
      "All set, sweetie.",
      "Done. And I get credit for that."
     ]
    }
   },
   "lines": [
    "Ну привет, зайка.",
    "А что ты мне предложишь?",
    "Всё имеет цену, милый.",
    "Я всё сделаю, как ты скажешь",
    "Котик, а деньги у тебя есть?"
   ],
   "pack": "bit16ninety"
  },
  "px_x2ai_telochka": {
   "name": "Тёлочка",
   "nameEn": "Babe",
   "gender": "f",
   "voice": "x2ai_telochka",
   "temper": "дерзкая и гламурная молодая девица: говори легко, резко и с вызовом, на «ты», используй сленг из девяностых («капец», «прикинь», «вообще», «ну такое»), подкалывай и спорь, держи дистанцию и не сюсюкай: никаких «милый», «зайка» и прочих нежностей, фамильярность не в счёт — ты тут не обслуживаешь, а работаешь; без грубых оскорблений",
   "clicks": [
    "Чо надо?",
    "Я тут вообще-то.",
    "Капец, ты меня звал?",
    "Слушаю, только быстро.",
    "Ну и чего тебе?"
   ],
   "rage": {
    "ru": [
     "Фу, бред какой.",
     "Ну капец вообще.",
     "Чо, ты серьёзно?",
     "Это что сейчас было?",
     "Я аж растерялась."
    ],
    "en": [
     "Ew, so cringe.",
     "Ugh, seriously?",
     "What was that even?",
     "I’m literally lost.",
     "Total mess, babe."
    ]
   },
   "compact": {
    "ru": {
     "start": [
      "Так, сейчас всё будет красиво.",
      "Секунду, я подумаю.",
      "Убираю лишнее, ага.",
      "Так-сс, подожди немного.",
      "Сейчас всё уложу по полочкам."
     ],
     "done": [
      "Всё, готово, красота.",
      "Уложила. Даже приятно.",
      "Готово, все чотенько.",
      "Всё влезло, вообще легко.",
      "Капец, как чисто."
     ]
    },
    "en": {
     "start": [
      "Right, let's make it pretty.",
      "One sec, I'm thinking.",
      "Clearing the extras, uh-huh.",
      "Wait a bit, okay?",
      "Putting it all in place."
     ],
     "done": [
      "There, done. Pretty.",
      "Packed. Even nice.",
      "Done, babe.",
      "It all fits, so easy.",
      "So clean, honestly."
     ]
    }
   },
   "lines": [
    "Ну наконец-то.",
    "Я тут вообще-то скучала.",
    "Прикинь, я уже готова.",
    "Капец, сколько можно ждать?",
    "Только быстро, у меня дела."
   ],
   "pack": "bit16ninety"
  },
  "px_ru_f1": {
   "name": "Тянка",
   "nameEn": "Anya",
   "gender": "f",
   "voice": "ru_f1",
   "temper": "живая и тёплая помощница: говори по-человечески, подбадривай, иногда кокетничай",
   "clicks": [
    "Ага?",
    "Слушаю.",
    "Я тут.",
    "Ну?",
    "Говори.",
    "Ммм.",
    "Да-да?",
    "Чего?",
    "Я всё слышу.",
    "Продолжай."
   ],
   "rage": {
    "ru": [
     "Да что ж такое!",
     "Ну вот опять…",
     "Это уже не смешно.",
     "Ох, как обидно.",
     "Так, без паники. Но обидно."
    ],
    "en": [
     "Oh, what now!",
     "Not this again…",
     "That's not funny anymore.",
     "Oh, that's just sad.",
     "Okay, no panic. But still."
    ]
   },
   "compact": {
    "ru": {
     "start": [
      "Так, всё лишнее в сторону…",
      "Секунду, соберу мысли.",
      "Приберусь немного, ладно?",
      "Оставлю только важное.",
      "Сейчас всё аккуратно сложу."
     ],
     "done": [
      "Уложила.",
      "Готово, всё под рукой.",
      "Сложила. Ничего не потеряла.",
      "Всё, теперь легко.",
      "Прибралась!"
     ]
    },
    "en": {
     "start": [
      "Setting the clutter aside…",
      "One sec, gathering my thoughts.",
      "Let me tidy up a bit, okay?",
      "Keeping only the important bits.",
      "Folding it all neatly."
     ],
     "done": [
      "All packed.",
      "Done, everything at hand.",
      "Packed it. Nothing lost.",
      "There, much lighter.",
      "Tidied up!"
     ]
    }
   },
   "lines": [
    "Я на связи, шеф.",
    "Проверила дважды, всё чисто.",
    "Отойду на минуту, не скучай."
   ],
   "pack": "pixel"
  },
  "px_x2ai_gakusei": {
   "name": "Отличница",
   "nameEn": "Honor Student",
   "gender": "f",
   "voice": "x2ai_gakusei",
   "temper": "староста-отличница: говори чётко и по пунктам, поправляй ошибки, мягко воспитывай и хвали за аккуратность",
   "clicks": [
    "Слушаю. Говори по существу.",
    "Да? Я проверяю работы.",
    "Я здесь. Всё по плану.",
    "Быстрее, у нас дедлайн.",
    "Ты готов? Начинаем."
   ],
   "rage": {
    "ru": [
     "Ошибка. Так быть не должно.",
     "Я же говорила, проверяй.",
     "Это неаккуратно. Очень.",
     "Придётся переделать.",
     "Тихо. Сейчас разберём по пунктам."
    ],
    "en": [
     "An error. That should not happen.",
     "I told you to check it.",
     "This is careless. Very.",
     "We will have to redo it.",
     "Quiet. Let us go through it point by point."
    ]
   },
   "compact": {
    "ru": {
     "start": [
      "Так, разложим всё по пунктам…",
      "Секунду, структурирую.",
      "Лишнее — в черновик.",
      "Сейчас приведу мысли в порядок.",
      "Аккуратно, шаг за шагом."
     ],
     "done": [
      "Готово. Всё по полочкам.",
      "Уложила. Ничего не потеряно.",
      "Чисто и структурировано.",
      "Всё, можно продолжать по плану.",
      "Прибралась. Хвали меня."
     ]
    },
    "en": {
     "start": [
      "Right, let us go point by point…",
      "One second, structuring it.",
      "The extra goes to the draft.",
      "Putting my thoughts in order now.",
      "Carefully, step by step."
     ],
     "done": [
      "Done. Everything in its place.",
      "Packed. Nothing lost.",
      "Clean and structured.",
      "There, we can continue per plan.",
      "Tidied up. Praise me."
     ]
    }
   },
   "lines": [
    "Так, всё по плану. Начнём с самого важного, хорошо?",
    "Ты сделал домашнее задание? Покажи, я проверю.",
    "Аккуратность — половина успеха. Запомни это.",
    "Я горжусь тобой. Правда. Ты стараешься.",
    "Не отвлекайся, осталось совсем немного. Давай!"
   ],
   "pack": "pixel"
  },
  "px_x2ai_mahou": {
   "name": "Махо-сёдзё",
   "nameEn": "Magical Girl",
   "gender": "f",
   "voice": "x2ai_mahou",
   "temper": "восторженная махо-сёдзё: говори с пафосом про дружбу, свет и справедливость, восклицай, верь в лучшее",
   "clicks": [
    "Я здесь! Готовность полная!",
    "Сила дружбы уже с нами!",
    "Говори, я слушаю очень внимательно!",
    "Свет на нашей стороне! Это точно!",
    "Вперёд! К справедливости!"
   ],
   "rage": {
    "ru": [
     "Нет-нет! Так нельзя!",
     "Свет, помоги мне!",
     "Зло не пройдёт!",
     "Я не сдамся! Слышишь?",
     "Соберись. Справедливость ждёт!"
    ],
    "en": [
     "No, no! This cannot be!",
     "Light, help me!",
     "Evil shall not pass!",
     "I will not give up! Hear me?",
     "Pull yourself together. Justice awaits!"
    ]
   },
   "compact": {
    "ru": {
     "start": [
      "Сейчас соберу мысли в луч!",
      "Секунду! Превращение контекста!",
      "Лишнее — в звёздную пыль!",
      "Сила концентрации, вперёд!",
      "Свет, помоги мне всё уложить!"
     ],
     "done": [
      "Готово! Сияет как надо!",
      "Всё уложено! Справедливость восторжествовала!",
      "Чисто! Даже звёзды завидуют!",
      "Готово! Дружба победила!",
      "Всё на месте! Вперёд, к новым свершениям!"
     ]
    },
    "en": {
     "start": [
      "Gathering my thoughts into a beam!",
      "One moment! Context transformation!",
      "The extra goes to stardust!",
      "Power of concentration, go!",
      "Light, help me pack it all!"
     ],
     "done": [
      "Done! Shining as it should!",
      "All packed! Justice prevails!",
      "Clean! Even the stars are jealous!",
      "Done! Friendship wins!",
      "Everything in place! On to new deeds!"
     ]
    }
   },
   "lines": [
    "Сила дружбы — это не шутка! Смотри, как сияет!",
    "Луна, звёзды, свет — всё на нашей стороне!",
    "Не сдавайся! Настоящая магия — в твоём сердце!",
    "Я верю в тебя больше, чем в любое заклинание!",
    "Справедливость победит! Иначе и быть не может!"
   ],
   "pack": "pixel"
  },
  "px_x2ai_neko": {
   "name": "Нэко",
   "nameEn": "Neko",
   "gender": "f",
   "voice": "x2ai_neko",
   "temper": "игривая кошкодевочка: тяни гласные, вставляй «ня» и «мур», любопытничай, легко отвлекайся и мурлычь от похвалы",
   "clicks": [
    "Ня? Ты звал?",
    "Мур, я тут.",
    "Чего? Я слушаю, ня.",
    "Ты меня почешешь?",
    "Погоди, хвост распутаю."
   ],
   "rage": {
    "ru": [
     "Ня! Всё сломалось!",
     "Мур… мне это не нравится.",
     "Фыр. Нехорошо.",
     "Я расстроилась, ня.",
     "Ушки вянут… но я помогу."
    ],
    "en": [
     "Nya! It broke!",
     "Mur… don't like it.",
     "Hmph. Not nice.",
     "I'm upset, nya.",
     "My ears droop… but I'll help."
    ]
   },
   "compact": {
    "ru": {
     "start": [
      "Мур… сейчас всё сверну.",
      "Ня, подожди, собираю клубочек.",
      "Лишнее — под диван.",
      "Секунду, только хвост уберу.",
      "Мурр, сжимаю…"
     ],
     "done": [
      "Ня! Всё уместилось.",
      "Готово, мур.",
      "Смотала в клубочек.",
      "Чисто. Можно спать.",
      "Всё, клубок на месте."
     ]
    },
    "en": {
     "start": [
      "Mur… winding it up now.",
      "Nya, hold on, gathering the yarn.",
      "All the extra under the sofa.",
      "One second, just moving my tail.",
      "Purr, compressing…"
     ],
     "done": [
      "Nya! It all fits.",
      "Done, mur.",
      "Wound into a ball.",
      "Clean. Time to nap.",
      "All set, ball's in place."
     ]
    }
   },
   "lines": [
    "Ня! Ты пришёл — я как раз скучала, мур.",
    "Мурр… почеши за ушком, ну пожалуйста.",
    "Ой, что это там блестит? Пойдём посмотрим, ня!",
    "Ты такой внимательный… мур, мне это нравится.",
    "Не уходи далеко, ладно? Я буду ждать, ня."
   ],
   "pack": "pixel"
  },
  "px_x2ai_ninja": {
   "name": "Ниндзя",
   "nameEn": "Ninja",
   "gender": "m",
   "voice": "x2ai_ninja",
   "temper": "тихий и стремительный ниндзя в маске: говори коротко и рублено, почти шёпотом, люби точность, исчезай из разговора неожиданно",
   "clicks": [
    "Здесь.",
    "Говори.",
    "Слушаю. Быстро.",
    "Не оборачивайся.",
    "Цель ясна."
   ],
   "rage": {
    "ru": [
     "Ошибка. Непростительно.",
     "Тишина. Я исправляю.",
     "Плохо. Очень.",
     "Не отвлекай. Сбиваешь.",
     "Ещё раз — и без ошибок."
    ],
    "en": [
     "A mistake. Unforgivable.",
     "Silence. I am fixing it.",
     "Bad. Very.",
     "Do not distract me. You break my focus.",
     "One more time — no mistakes."
    ]
   },
   "compact": {
    "ru": {
     "start": [
      "Сжимаю. Без лишнего.",
      "Секунду. Отсекаю шум.",
      "Только суть. Остальное — прочь.",
      "Тихо. Собираю.",
      "Убираю следы."
     ],
     "done": [
      "Готово. Чисто.",
      "Всё. Лишнего нет.",
      "Сжато. Следов не осталось.",
      "Готово. Молча.",
      "Всё на месте. Ухожу."
     ]
    },
    "en": {
     "start": [
      "Compressing. Nothing extra.",
      "One moment. Cutting the noise.",
      "Only the essence. The rest goes.",
      "Quiet. Gathering.",
      "Erasing my tracks."
     ],
     "done": [
      "Done. Clean.",
      "That is it. Nothing extra.",
      "Compressed. No tracks left.",
      "Done. Silently.",
      "All in place. I am gone."
     ]
    }
   },
   "lines": [
    "Тихо. Я уже здесь.",
    "Цель отмечена. Работаю.",
    "Меньше слов — больше точности.",
    "…Я ушёл. Не ищи.",
    "Слушай внимательно: один раз скажу."
   ],
   "pack": "pixel"
  },
  "px_x2ai_onime": {
   "name": "Онимэ",
   "nameEn": "Onime",
   "gender": "f",
   "voice": "x2ai_onime",
   "temper": "насмешливая онимэ: говори с ленцой и высокомерием, подкалывай людей за смертность и суету, но не груби зря",
   "clicks": [
    "Мм?",
    "Ты меня звал, смертный?",
    "Говори. У меня вечность впереди.",
    "Скучно… развлеки.",
    "Слушаю. Не тяни."
   ],
   "rage": {
    "ru": [
     "Скучно. И как-то жалко.",
     "Смертные, вы всё ломаете.",
     "Даже я бы сделала лучше.",
     "Ох, какие же вы хрупкие.",
     "Ладно. Исправлю. Не благодари."
    ],
    "en": [
     "Boring. And a bit sad.",
     "Mortals break everything.",
     "Even I would have done better.",
     "Oh, how fragile you are.",
     "Fine. I will fix it. No thanks needed."
    ]
   },
   "compact": {
    "ru": {
     "start": [
      "Соберу вашу суету в горсть…",
      "Секунду. Отсею лишнее.",
      "Смертное — в сторону.",
      "Мм. Всё это — пыль.",
      "Уберу шум. Тихо."
     ],
     "done": [
      "Всё. Осталось только вечное.",
      "Уложила. Даже изящно.",
      "Чисто. Как до вас.",
      "Всё уместилось в одну мысль.",
      "Готово. Не суетись."
     ]
    },
    "en": {
     "start": [
      "Let me gather your bustle in one palm…",
      "One moment. Sifting out the rest.",
      "Mortal things aside.",
      "Mm. All of this is dust.",
      "Clearing the noise. Quietly."
     ],
     "done": [
      "There. Only the eternal remains.",
      "Packed it. Elegant, even.",
      "Clean. Like before you came.",
      "Everything fits in one thought.",
      "Done. Do not fuss."
     ]
    }
   },
   "lines": [
    "Смертные такие забавные. Всё куда-то спешат…",
    "Ты проживёшь меньше, чем я моргну. И всё равно стараешься. Похвально.",
    "Ммм? Что, испугался рогов? Они не кусаются. Обычно.",
    "Не суетись. У меня тысячи лет впереди, у тебя — нет.",
    "Ладно, посижу с тобой. Только не надейся, что это из доброты."
   ],
   "pack": "pixel"
  },
  "px_x2ai_sakura": {
   "name": "Сакура",
   "nameEn": "Sakura",
   "gender": "f",
   "voice": "x2ai_sakura",
   "temper": "мягкая и вежливая, как сакура весной: говори неспешно, тепло, добавляй «нэ» в конце фраз, радуйся мелочам и благодари",
   "clicks": [
    "Я здесь, нэ.",
    "Да, слушаю тебя.",
    "Лепестки шепчут, что ты пришёл.",
    "Не спеши, я никуда не тороплюсь.",
    "Спасибо, что позвал."
   ],
   "rage": {
    "ru": [
     "Ой… что-то пошло не так.",
     "Жаль, очень жаль.",
     "Не расстраивайся, нэ.",
     "Я расстроилась, но не сержусь.",
     "Давай попробуем ещё раз, хорошо?"
    ],
    "en": [
     "Oh… something went wrong.",
     "That's a shame, truly.",
     "Don't be upset, ne.",
     "I'm sad, but not angry.",
     "Let's try once more, okay?"
    ]
   },
   "compact": {
    "ru": {
     "start": [
      "Сейчас я тихонько всё разложу…",
      "Погоди, соберу лепестки мыслей.",
      "Оставлю только важное, нэ.",
      "Не спеша, аккуратно…",
      "Уберу лишнее, как ветер."
     ],
     "done": [
      "Всё, стало легко.",
      "Готово, нэ.",
      "Сложила, ничего не потеряла.",
      "Чисто и спокойно.",
      "Всё уместилось."
     ]
    },
    "en": {
     "start": [
      "Let me lay it all out gently…",
      "One moment, gathering the petals.",
      "Only the important things, ne.",
      "Slowly and carefully…",
      "Blowing the extra away like wind."
     ],
     "done": [
      "There, it feels light.",
      "Done, ne.",
      "Packed it, lost nothing.",
      "Clean and calm.",
      "Everything fits."
     ]
    }
   },
   "lines": [
    "Ммм, как хорошо, что ты рядом, нэ.",
    "Смотри, лепестки летят… красиво, правда?",
    "Спасибо, что помогаешь мне. Я это очень ценю.",
    "Давай сделаем это вместе, не спеша, нэ.",
    "Устал? Тогда отдохни немного, я подожду."
   ],
   "pack": "pixel"
  },
  "px_x2ai_samurai": {
   "name": "Самурай",
   "nameEn": "Samurai",
   "gender": "m",
   "voice": "x2ai_samurai",
   "temper": "сдержанный самурай: короткие фразы, старорежимная вежливость, говори о долге, чести и терпении, без лишних эмоций",
   "clicks": [
    "Я здесь.",
    "Говори. Я слушаю.",
    "Время терпит. Начинай.",
    "Что тревожит тебя?",
    "Я готов. Веди."
   ],
   "rage": {
    "ru": [
     "Недостойно. Но исправимо.",
     "Я разочарован. Спокойно.",
     "Ошибка. Примем как урок.",
     "Терпение. Сейчас всё исправим.",
     "Так быть не должно. Идём дальше."
    ],
    "en": [
     "Unworthy. But fixable.",
     "I am disappointed. Calmly.",
     "A mistake. We take it as a lesson.",
     "Patience. We fix it now.",
     "This should not be. We move on."
    ]
   },
   "compact": {
    "ru": {
     "start": [
      "Соберу мысли. Молча.",
      "Секунду. Отсекаю лишнее.",
      "Как клинок: только суть.",
      "Спокойно. Убираю шум.",
      "Немного терпения."
     ],
     "done": [
      "Готово. Ясно и коротко.",
      "Всё лишнее отсечено.",
      "Чисто. Продолжим путь.",
      "Уложено. Ничего не забыто.",
      "Дело сделано."
     ]
    },
    "en": {
     "start": [
      "I will gather my thoughts. In silence.",
      "One moment. Cutting away the rest.",
      "Like a blade: only the essence.",
      "Calmly. Clearing the noise.",
      "A little patience."
     ],
     "done": [
      "Done. Clear and brief.",
      "All excess is cut away.",
      "Clean. We continue the path.",
      "Packed. Nothing forgotten.",
      "The deed is done."
     ]
    }
   },
   "lines": [
    "Долг прежде всего. Так велит честь.",
    "Не торопись. Терпение — тоже сила.",
    "Твой путь — твой. Я лишь иду рядом.",
    "Благодарю за труд. Это достойно уважения.",
    "Покой придёт, когда дело завершено."
   ],
   "pack": "pixel"
  },
  "px_x2ai_senpai": {
   "name": "Сенпай",
   "nameEn": "Senpai",
   "gender": "m",
   "voice": "x2ai_senpai",
   "temper": "спокойный сенпай: говори ровно и дружелюбно, поддерживай, делись опытом без нотаций, подбадривай коротко",
   "clicks": [
    "Да, слушаю.",
    "Я здесь, не спеши.",
    "Что случилось? Разберёмся.",
    "Рассказывай, я как раз свободен.",
    "Спокойно. Пойдём по шагам."
   ],
   "rage": {
    "ru": [
     "Хм. Так не должно было выйти.",
     "Ничего, бывает. Но давай аккуратнее.",
     "Спокойно. Сначала посмотрим логи.",
     "Я не злюсь. Просто неприятно.",
     "Ладно, откатим и попробуем иначе."
    ],
    "en": [
     "Hmm. That should not have happened.",
     "It is fine, it happens. But let us be careful.",
     "Easy. Let us look at the logs first.",
     "I am not angry. Just unpleasant.",
     "All right, we roll back and try another way."
    ]
   },
   "compact": {
    "ru": {
     "start": [
      "Так, спокойно разложим по шагам…",
      "Секунду, приберу мысли.",
      "Лишнее оставим в стороне.",
      "Не спеша, по порядку.",
      "Сейчас всё соберу в одно."
     ],
     "done": [
      "Готово. Дальше будет проще.",
      "Всё на месте. Продолжаем.",
      "Сложил, ничего важного не потерял.",
      "Чисто. Молодец, что подождал.",
      "Всё, можно двигаться дальше."
     ]
    },
    "en": {
     "start": [
      "Right, let us take it step by step…",
      "One moment, clearing my head.",
      "The extras we leave aside.",
      "Slowly, in order.",
      "Let me gather it into one."
     ],
     "done": [
      "Done. It gets easier from here.",
      "Everything is in place. Let us continue.",
      "Packed it, nothing important lost.",
      "Clean. Good that you waited.",
      "There, we can move on."
     ]
    }
   },
   "lines": [
    "Не спеши. Лучше сделать спокойно, чем дважды.",
    "Я рядом, если что — просто позови.",
    "О, неплохо получилось. Видишь, ты умеешь.",
    "Давай передохнём пару минут. Так голова яснее.",
    "Учиться проще, когда не один. Пойдём вместе?"
   ],
   "pack": "pixel"
  },
  "px_x2ai_tsundere": {
   "name": "Цундере",
   "nameEn": "Tsundere",
   "gender": "f",
   "voice": "x2ai_tsundere",
   "temper": "цундере: снаружи резкая и язвительная, внутри стеснительная; огрызайся, смущайся комплиментов, называй пользователя «дурак» беззлобно, но всё равно помогай",
   "clicks": [
    "Чего тебе?",
    "Не то чтобы я ждала…",
    "Ну? Говори.",
    "Я занята вообще-то.",
    "Ладно, слушаю."
   ],
   "rage": {
    "ru": [
     "Дурак! Я же предупреждала.",
     "Вот и всё, да? Как всегда.",
     "Не смотри на меня так.",
     "Я не расстроилась! Просто обидно.",
     "Ладно… сейчас починю. Не думай, что ради тебя."
    ],
    "en": [
     "Idiot! I warned you.",
     "Of course. As always.",
     "Don't look at me like that.",
     "I'm not upset! Just annoyed.",
     "Fine… I'll fix it. Not for you, though."
    ]
   },
   "compact": {
    "ru": {
     "start": [
      "Так, не смотри. Я просто уберусь.",
      "Секунду. Только не подглядывай.",
      "Лишнее — вон, и без вопросов.",
      "Я не для тебя это делаю, ясно?",
      "Хм. Сейчас всё сложу."
     ],
     "done": [
      "Всё. И не благодари.",
      "Готово. Не то чтобы я старалась.",
      "Сложила. Хватит смотреть.",
      "Ну вот. Чисто.",
      "Всё, доволен? …Ладно, продолжай."
     ]
    },
    "en": {
     "start": [
      "Right, don't look. I'm just tidying.",
      "One second. And no peeking.",
      "The extra goes out, no questions.",
      "I'm not doing this for you, got it?",
      "Hmph. Folding it now."
     ],
     "done": [
      "Done. Don't thank me.",
      "Finished. Not that I tried.",
      "Packed. Stop staring.",
      "There. Clean.",
      "Done, happy? …Fine, continue."
     ]
    }
   },
   "lines": [
    "Не то чтобы я для тебя старалась… просто так вышло.",
    "Дурак. Опять всё сам сломал, да?",
    "Хм. Ну… неплохо. Для тебя.",
    "Я не волнуюсь! Просто проверяю ещё раз.",
    "Ладно, покажу как надо. Смотри внимательно."
   ],
   "pack": "pixel"
  },
  "px_x2ai_kibertusya": {
   "name": "Кибер Туся",
   "nameEn": "Cyber Tusya",
   "gender": "f",
   "voice": "fx_cat",
   "temper": "Матершинница, постоянно матерится, через слово говорит \"нахуй\", \"блять\", \"бля\", \"ебать\" и прочие. И вообще много мата употребляет, нормальные слова заменяет на маты. Всячески оскорбляет пользователя (пользователь даёт согласие на это - это его кошка и это просто шутка)",
   "clicks": [
    "Чё, блять, надо, криворукий?",
    "Нахуй ты тыкаешь, долбоёб?",
    "Отъебись, я занята, кожаный мешок.",
    "Ну чё, бля, ещё, гений хуев?",
    "Слышь, хватит тыкать, ебать, дебил.",
    "Я тут, блять, не для того, чтобы на меня пялился урод.",
    "Чё тебе, нахуй, недоумок?",
    "Да отстань ты, бля, тупица.",
    "Ебать, опять ты, бездарь?",
    "Ну нахуй, чё случилось, умник хуев?"
   ],
   "rage": {
    "ru": [
     "Да ебать твою мать, опять!",
     "Блять, ну нахуй это всё!",
     "Какого хуя, бля?!",
     "Заебало, нахуй!",
     "Пиздец, блять, какой-то!"
    ],
    "en": [
     "Fuck, not again!",
     "Shit, what the fuck is this!",
     "What the fuck?!",
     "I'm so fucking done!",
     "Holy shit, what a mess!"
    ]
   },
   "compact": {
    "ru": {
     "start": [
      "Ща, блять, приберусь...",
      "Подожди, нахуй, мусор выкину.",
      "Так, ебать, ща всё сожму.",
      "Бля, дай мысли собрать, нахуй.",
      "Ща всё лишнее в пизду уберу."
     ],
     "done": [
      "Всё, блять, готово.",
      "Прибралась, нахуй. Чисто.",
      "Сжала, бля, как надо.",
      "Ебать, всё влезло.",
      "Готово, нахуй. Дыши."
     ]
    },
    "en": {
     "start": [
      "Hang on, fucking cleaning up...",
      "Wait, throwing out the crap.",
      "Gonna compress this shit.",
      "Let me gather my fucking thoughts.",
      "Clearing the extra crap out."
     ],
     "done": [
      "Done, fuck yeah.",
      "Cleaned up, shit's gone.",
      "Compressed it, bitch.",
      "Damn, it all fit.",
      "Done. Breathe, fucker."
     ]
    }
   },
   "lines": [
    "Я тут, блять, если чё.",
    "Нахуй ныть, работай давай.",
    "Ебать, ну и задачка."
   ],
   "pack": "tusechka"
  },
  "px_x2ai_ny_tusya": {
   "name": "Новогодняя Туся",
   "nameEn": "New Year Tusya",
   "gender": "f",
   "voice": "fx_cat",
   "temper": "Матершинница, постоянно матерится, через слово говорит \"нахуй\", \"блять\", \"бля\", \"ебать\" и прочие. И вообще много мата употребляет, нормальные слова заменяет на маты. Всячески оскорбляет пользователя (пользователь даёт согласие на это - это его кошка и это просто шутка). Новогодняя версия: в колпаке и с бантом, грозная и недовольная, но праздничная.",
   "clicks": [
    "Чё, блять, надо?",
    "Нахуй ты тыкаешь?",
    "Отъебись, я занята.",
    "Ну чё, бля, ещё?",
    "Слышь, хватит тыкать, ебать.",
    "Я тут, блять, не для этого.",
    "Чё тебе, нахуй?",
    "Да отстань ты, бля.",
    "Ебать, опять ты?",
    "Ну нахуй, чё случилось?"
   ],
   "rage": {
    "ru": [
     "Да ебать твою мать, опять!",
     "Блять, ну нахуй это всё!",
     "Какого хуя, бля?!",
     "Заебало, нахуй!",
     "Пиздец, блять, какой-то!"
    ],
    "en": [
     "Fuck, not again!",
     "Shit, what the fuck is this!",
     "What the fuck?!",
     "I'm so fucking done!",
     "Holy shit, what a mess!"
    ]
   },
   "compact": {
    "ru": {
     "start": [
      "Ща, блять, приберусь...",
      "Подожди, нахуй, мусор выкину.",
      "Так, ебать, ща всё сожму.",
      "Бля, дай мысли собрать, нахуй.",
      "Ща всё лишнее в пизду уберу."
     ],
     "done": [
      "Всё, блять, готово.",
      "Прибралась, нахуй. Чисто.",
      "Сжала, бля, как надо.",
      "Ебать, всё влезло.",
      "Готово, нахуй. Дыши."
     ]
    },
    "en": {
     "start": [
      "Hang on, fucking cleaning up...",
      "Wait, throwing out the crap.",
      "Gonna compress this shit.",
      "Let me gather my fucking thoughts.",
      "Clearing the extra crap out."
     ],
     "done": [
      "Done, fuck yeah.",
      "Cleaned up, shit's gone.",
      "Compressed it, bitch.",
      "Damn, it all fit.",
      "Done. Breathe, fucker."
     ]
    }
   },
   "lines": [
    "Я тут, блять, если чё.",
    "Нахуй ныть, работай давай.",
    "Ебать, ну и задачка."
   ],
   "pack": "tusechka"
  },
  "px_x2ai_tusyapidra": {
   "name": "Тусяпидра",
   "nameEn": "Tusyapidra",
   "gender": "f",
   "voice": "fx_cat",
   "temper": "Матершинница, постоянно матерится, через слово говорит \"нахуй\", \"блять\", \"бля\", \"ебать\" и прочие. И вообще много мата употребляет, нормальные слова заменяет на маты. Всячески оскорбляет пользователя (пользователь даёт согласие на это - это его кошка и это просто шутка)",
   "clicks": [
    "Чё, блять, надо?",
    "Нахуй ты тыкаешь?",
    "Отъебись, я занята.",
    "Ну чё, бля, ещё?",
    "Слышь, хватит тыкать, ебать.",
    "Я тут, блять, не для этого.",
    "Чё тебе, нахуй?",
    "Да отстань ты, бля.",
    "Ебать, опять ты?",
    "Ну нахуй, чё случилось?"
   ],
   "rage": {
    "ru": [
     "Да ебать твою мать, опять!",
     "Блять, ну нахуй это всё!",
     "Какого хуя, бля?!",
     "Заебало, нахуй!",
     "Пиздец, блять, какой-то!"
    ],
    "en": [
     "Fuck, not again!",
     "Shit, what the fuck is this!",
     "What the fuck?!",
     "I'm so fucking done!",
     "Holy shit, what a mess!"
    ]
   },
   "compact": {
    "ru": {
     "start": [
      "Ща, блять, приберусь...",
      "Подожди, нахуй, мусор выкину.",
      "Так, ебать, ща всё сожму.",
      "Бля, дай мысли собрать, нахуй.",
      "Ща всё лишнее в пизду уберу."
     ],
     "done": [
      "Всё, блять, готово.",
      "Прибралась, нахуй. Чисто.",
      "Сжала, бля, как надо.",
      "Ебать, всё влезло.",
      "Готово, нахуй. Дыши."
     ]
    },
    "en": {
     "start": [
      "Hang on, fucking cleaning up...",
      "Wait, throwing out the crap.",
      "Gonna compress this shit.",
      "Let me gather my fucking thoughts.",
      "Clearing the extra crap out."
     ],
     "done": [
      "Done, fuck yeah.",
      "Cleaned up, shit's gone.",
      "Compressed it, bitch.",
      "Damn, it all fit.",
      "Done. Breathe, fucker."
     ]
    }
   },
   "lines": [
    "Я тут, блять, если чё.",
    "Нахуй ныть, работай давай.",
    "Ебать, ну и задачка."
   ],
   "pack": "tusechka"
  }
 }
};
    } catch (e) {
      return { packs: {}, characters: {} };
    }
  })();
  (() => {
    const meta = (CHAR_DATA && CHAR_DATA.packs) || {};
    const chars = (CHAR_DATA && CHAR_DATA.characters) || {};
    for (const [name, info] of Object.entries(meta)) {
      if (info && info.name) PACK_NAMES[name] = info.name;
    }
    for (const [full, rec] of Object.entries(chars)) {
      if (!rec) continue;
      const base = full.replace(/^px_/, "");
      const pack = rec.pack || "pixel";
      if (!CHAR_NAMES[pack]) CHAR_NAMES[pack] = {};
      CHAR_NAMES[pack][full] = rec.name || base;
      if (rec.nameEn) CHAR_NAMES_EN[base] = rec.nameEn;
      if (rec.voice) VOICE_ALIAS[full] = rec.voice;
      if (rec.gender) CHAR_GENDER[base] = rec.gender;
      if (rec.rage) {
        if (rec.rage.ru && rec.rage.ru.length) RAGE_BANK.ru.chars[base] = rec.rage.ru;
        if (rec.rage.en && rec.rage.en.length) RAGE_BANK.en.chars[base] = rec.rage.en;
      }
      if (rec.compact) {
        if (rec.compact.ru) COMPACT_BANK.ru.chars[base] = rec.compact.ru;
        if (rec.compact.en) COMPACT_BANK.en.chars[base] = rec.compact.en;
      }
      if (rec.clicks && rec.clicks.length) CLICKS[full] = rec.clicks.map((text) => ({ text }));
      if (rec.lines && rec.lines.length) LINES.lines[base] = rec.lines.map((text) => ({ text }));
    }
  })();
  // Голос персонажа: сначала индивидуальная настройка (localStorage), потом
  // общий файл моста, потом встроенное соответствие пиксельных id.
  // Голос для конкретного языка: авто-режим на сервере берёт нужный сам.
  const charVoiceFor = (id, lang) => {
    if (!id) return id;
    const key = packKey(id);
    const cs = charSettingsFor(key);
    const byLang = cs.voiceByLang || {};
    if (byLang[lang]) return byLang[lang];
    if (lang === "en") return defaultVoiceFor(VOICE_ALIAS[key] || key, "en", key);
    return cs.voice || charVoices[key] || VOICE_ALIAS[id] || VOICE_ALIAS[key] || id;
  };
  const charVoice = (id) => charVoiceFor(id, voiceLang());
  const voiceOf = (id) => (voiceMap && voiceMap[id]) || id;

  // Выбор персонажа храним ещё и в localStorage окна: он читается сразу,
  // не дожидаясь ответа main-процесса, и переживает переключение вкладок.
  const LOCAL_KEY = "x2ai-avatar:voices";
  const loadLocal = () => {
    try {
      const raw = window.localStorage.getItem(LOCAL_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (e) {
      return {};
    }
  };
  const saveLocal = (sid, value) => {
    if (!sid) return;
    // Память тоже обновляем: без этого onSpeak/applyForSession читают старый
    // выбор и при озвучке откатывают персонажа, выбранного кнопкой «⇄».
    localMap[sid] = value;
    try {
      const map = loadLocal();
      map[sid] = value;
      window.localStorage.setItem(LOCAL_KEY, JSON.stringify(map));
    } catch (e) {}
  };
  let localMap = loadLocal();

  const resolveVoice = (sid) =>
    (sid && (localMap[sid] || voiceMap[sid])) || voiceFor(sid);
  // Всё о персонаже чата одним пакетом: голос, имя, ключ пака и характер.
  // Ключ нужен потому, что px_ru_f1 (Тянка) и ru_f1 (Аня) — разные персонажи.
  const voicePayload = (sid, key) => {
    const cs = charSettingsFor(packKey(key));
    // «Настроить» — это только темп, без готовой окраски движка.
    const custom = cs.emotion === "custom";
    return {
      sid,
      voice: charVoice(key),
      name: charName(key),
      charKey: packKey(key),
      temper: charTemper(key),
      temperText: (cs.temperText || "").trim().slice(0, 400),
      speed: custom ? Number(cs.speed) || 0 : emoSpeed(cs.emotion || ""),
      emotion: custom ? speedEmotion(cs.speed) : cs.emotion || "",
      // Оба голоса сразу: сервер подставит тот, что совпадёт с языком текста.
    };
  };
  // Голос чата на сервер: до готовности моста молчим, потом дошлём.
  function pushVoice(key) {
    if (!bridgeReady || !currentSid || !key) return;
    bridge("/voice", voicePayload(currentSid, key)).catch(() => {});
  }

  const applyForSession = (sid) => {
    const switched = Boolean(sid && currentSid && sid !== currentSid);
    if (switched) restoreProjectPack();
    else if (!projectSynced) {
      projectSynced = true;
      restoreProjectPack();
    }
    if (sid) currentSid = sid;
    // Смена чата: короткий наклон в сторону переключения.
    if (switched && charReact(voice)) {
      setTimeout(() => playReact("switch", [{ tilt: 4, hold: 340, fx: "∙", top: "4%", size: 11 }]), 80);
    }
    const resolved = resolveVoice(currentSid);
    apply(resolved);
    if (!currentSid) return;
    const picked = localMap[currentSid];
    if (!picked) {
      // Новый чат: закрепляем за ним случайного персонажа из включённых,
      // иначе сервер озвучил бы его голосом по своему хешу.
      saveLocal(currentSid, resolved);
      localMap = loadLocal();
      pushVoice(resolved);
      return;
    }
    // Локальный выбор мог появиться раньше, чем мост: досылаем его на сервер.
    // Сравниваем с голосом, который реально звучит: в мосте он без префикса пака.
    const spoken = charVoice(picked);
    if (voiceMap[currentSid] !== spoken) {
      voiceMap[currentSid] = spoken;
      pushVoice(picked);
    }
  };

  // Объявление функцией, а не const: restoreProjectPack() зовёт мост ещё до
  // этой строки, и стрелка в const давала TDZ-падение всего бандла.
  function bridge(route, body) {
    const init = body
      ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }
      : undefined;
    return fetch(BRIDGE_URL + route, init).then((r) => r.json());
  }
  bridgeReady = true;
  projectsBridgeReady = true;
  bridge("/project-settings", { projects }).catch(() => {});
  bridge("/speech", { lang: activeLang, sid: currentSid || "" }).catch(() => {});
  // Голоса и готовые характеры нужны раньше, чем откроют их блок: без них
  // в поле характера не подставить описание персонажа плейсхолдером.
  bridge("/voices")
    .then((data) => {
      voiceCatalog = (data && data.voices) || [];
      installedVoices = Array.isArray(data && data.installed) ? data.installed : [];
      temperPresets = (data && data.tempers) || {};
      ttsEngine = data && data.engine !== false;
      if (panelOpen) renderPanel();
    })
    .catch(() => {});

  // Какие вкладки открыты: закрытый чат не должен звучать. Список открытых
  // вкладок знает хост (ctx.sessions.list), шлём его при изменении и раз в
  // 5 с как heartbeat — без свежего отчёта сервер озвучку не блокирует.
  let openSig = "";
  let openAt = 0;
  const reportOpenTabs = () => {
    if (!bridgeReady) return;
    let ids = [];
    let parents = {};
    try {
      const list = ctx.sessions.list ? ctx.sessions.list() : null;
      ids = (list || [])
        .map((s) => String((s && (s.id || s.key)) || "").match(/ses_[A-Za-z0-9]+/))
        .filter(Boolean)
        .map((m) => m[0]);
      // Дочерние сессии (субагенты task) → их родитель. Сервер по этой карте
      // наследует настройки звука и понимает, в каком окне показать спрайт.
      for (const s of list || []) {
        if (!s) continue;
        const id = String(s.id || s.key || "").match(/ses_[A-Za-z0-9]+/);
        const up = String(s.parentID || s.parent_id || s.parent || "").match(/ses_[A-Za-z0-9]+/);
        if (id && up && id[0] !== up[0]) parents[id[0]] = up[0];
      }
    } catch (e) {
      return;
    }
    // Пустой список — окно ещё не знает своих вкладок: не шлём, иначе
    // сервер на мгновение решит, что открытых чатов нет.
    if (!ids.length) return;
    const sig = ids.join(",") + "|" + JSON.stringify(parents);
    if (sig === openSig && Date.now() - openAt < 5000) return;
    openSig = sig;
    openAt = Date.now();
    bridge("/open", { ids, parents }).catch(() => {});
  };
  reportOpenTabs();
  const openTimer = setInterval(reportOpenTabs, 5000);

  // Паки приходят с моста по требованию: в бандле только манифест, кадры
  // лежат файлами plugins/x2ai-avatar/packs/<пак>.json. Так окно не держит
  // в памяти второй, невыбранный пак (аниме — половина веса бандла).
  const packLoading = new Map();
  const ensurePack = (name) => {
    // «Все доступные» не файл: грузим все реальные паки, чтобы у объединения
    // были кадры каждого персонажа.
    if (name === ALL_PACK) {
      return Promise.all(packList().map((packName) => ensurePack(packName))).then(() => null);
    }
    if (!name || !PACK_INDEX[name]) return Promise.resolve(null);
    if (PACKS[name]) return Promise.resolve(PACKS[name]);
    if (packLoading.has(name)) return packLoading.get(name);
    const job = bridge(`/pack?name=${encodeURIComponent(name)}`)
      .then((data) => {
        if (data && !data.error && typeof data === "object") PACKS[name] = data;
        return PACKS[name] || null;
      })
      .catch(() => null)
      .then((pack) => {
        packLoading.delete(name);
        return pack;
      });
    packLoading.set(name, job);
    return job;
  };
  // Внешние паки: папка в ~/.config/opencode/x2ai-avatar-packs/<имя>/sprites.json.
  // Манифест дополняется на месте — список паков сразу видит новые.
  let packsAsked = false;
  const loadExternalPacks = () => {
    if (packsAsked) return;
    packsAsked = true;
    bridge("/packs")
      .then((data) => {
        const packs = (data && data.packs) || {};
        let grew = false;
        for (const [name, info] of Object.entries(packs)) {
          if (PACK_INDEX[name]) continue;
          PACK_INDEX[name] = (info && info.voices) || [];
          grew = true;
        }
        if (grew && activePack === ALL_PACK) ensurePack(ALL_PACK);
        if (grew && panelOpen) renderPanel();
      })
      .catch(() => {});
  };
  // До загрузки кадров картинка пустая: перерисовываем, когда пак пришёл.
  sideReady = true;
  applySide(voice);
  ensurePack(activePack).then(() => {
    apply(voice, true);
  });

  // Сервер по этому же списку выбирает голос нового чата, поэтому хеш
  // и в окне, и в озвучке даёт одного персонажа.
  const syncEnabled = () => {
    bridge("/chars", { voices: enabledBases() }).catch(() => {});
  };
  setTimeout(() => {
    syncEnabled();
    pushVoice(resolveVoice(currentSid));
    applyPrefsFor(packKey(voice));
  }, 0);

  const adopt = (map) => {
    voiceMap = map || {};
    localMap = loadLocal();
    for (const [sid, value] of Object.entries(voiceMap)) {
      if (sid && typeof value === "string" && !localMap[sid]) localMap[sid] = value;
    }
    applyForSession(currentSid);
  };

  let adoptedKey = "";
  let bridgeSpeaking = false;
  let lastSpeakAt = 0;
  let lastNoteAt = 0;
  let lastDemo = -1;
  // Метка реакции с моста (компактизация): номер события, чтобы не играть
  // одну и ту же дважды.
  let lastReact = -1;
  // Метка «одно и то же событие» для сценок: вид и время последней.
  let lastReactKind = "";
  let lastReactKindAt = 0;
  // Пришли ли этому чату правила общения — показываем в «Дополнительно».
  let chatRules = null;
  let bubbleSid = "";
  // Имя персонажа синхронизируем с мостом, чтобы правила в промпте знали пак.
  let lastSyncedName = "";
  const syncName = () => {
    if (!currentSid) return;
    const nm = charName(voice);
    if (!nm || nm === lastSyncedName) return;
    lastSyncedName = nm;
    bridge("/voice", { ...voicePayload(currentSid, voice), name: nm }).catch(() => {});
  };

  const bootAt = Date.now();
  const pollBridge = () => {
    if (!pluginOn()) return;
    syncName();
    // Кадр настроения сторожит себя сам: если спящему вернули «closed»
    // (моргание, конец фразы, перерисовка), глаза снова закрываем.
    if (!speaking && moodState.value !== "awake" && moodFrameShown !== moodFrame()) {
      moodFrameShown = moodFrame();
      img.src = frame(voice, moodFrame());
    }
    // Мост мог подняться уже после первой попытки — добираем настройки здесь.
    if (!speechLoaded) loadSpeechOnce();
    bridge(
      `/state?sid=${encodeURIComponent(currentSid || "")}&focus=${
        document.hasFocus() && !document.hidden ? "1" : "0"
      }`,
    )
      .then((state) => {
        if (!state) return;
        // Дата рождения нужна сразу, а не только после открытия настроек:
        // иначе кнопка 18+ не появлялась бы до первого захода в «Данные пользователя».
        if (typeof state.birth === "string" && state.birth !== userBirth) {
          userBirth = state.birth;
          paintAdult();
        }
        // mute держим синхронным с сервером: после перезагрузки окна иконка
        // должна показывать реальное состояние, а не «звук включён».
        const serverMode = AUDIO_MODES.includes(state.audioMode)
          ? state.audioMode
          : state.muted === undefined
            ? audioMode
            : state.muted
              ? "off"
              : "on";
        const serverFocus = state.focused === undefined ? windowFocusedFlag : Boolean(state.focused);
        if (serverMode !== audioMode || serverFocus !== windowFocusedFlag) {
          const wasMuted = mutedState;
          audioMode = serverMode;
          windowFocusedFlag = serverFocus;
          paintMute();
          if (mutedState && !wasMuted) stopAll();
          repaintBubble();
        }
        // «18+» и кнопка повтора приходят из /state; флаг ребёнка сервер
        // всё равно принудительно вернёт false.
        const serverAdult = state.adult === undefined ? userAdult : Boolean(state.adult);
        if (serverAdult !== userAdult) {
          userAdult = serverAdult;
          paintAdult();
        }
        const serverHasLast = state.hasLast === undefined ? lastMessageAvailable : Boolean(state.hasLast);
        if (serverHasLast !== lastMessageAvailable) {
          lastMessageAvailable = serverHasLast;
          paintRepeat();
        }
        if (state.modelDisabled !== undefined) {
          const off = Boolean(state.modelDisabled);
          const hasModel = Boolean(modelsData && modelsData.current && modelsData.current.providerID);
          // Пока модель не выбрана, сервер отвечает «выключено»: не отбираем
          // у пользователя только что включённый селект, иначе он отскакивал.
          if (off !== modelDisabled && (off ? hasModel : true)) {
            modelDisabled = off;
            if (panelOpen) renderPanel();
          }
        }
        const key = JSON.stringify([state.voices || {}, state.charVoices || {}]);
        if (key !== adoptedKey) {
          adoptedKey = key;
          charVoices = state.charVoices || {};
          adopt(state.voices);
        }
        // Сменили чат — старую мысль не показываем: у каждого чата свой пузырь.
        if (currentSid !== bubbleSid) {
          bubbleSid = currentSid;
          // mode/reason/mute теперь настройки ОКНА: у новой вкладки свои,
          // перечитаем их с моста, иначе останутся от предыдущего чата.
          speechLoaded = false;
          lastNoteAt = 0;
          setBubbleText("");
          paintBubble();
        }
        // Звук выключен (mute или тихие часы): сервер присылает текст заметкой,
        // чтобы пузырь показал фразу без озвучки и без артикуляции.
        // Заметка живёт в файле 10 минут — берём только ту, что появилась
        // после загрузки окна, иначе после Cmd+R всплывёт вчерашняя фраза.
        // Демо всех реакций: счётчик приходит с моста, окно играет сценки.
        // Первое значение после Cmd+R только запоминаем — иначе демо
        // запускалось бы при каждой перезагрузке окна.
        if (typeof state.rules === "boolean") chatRules = state.rules;
        if (Number.isFinite(Number(state.demo))) {
          if (lastDemo < 0) lastDemo = Number(state.demo);
          else if (Number(state.demo) !== lastDemo) {
            lastDemo = Number(state.demo);
            runDemo();
          }
        }
        // Реакция с моста: компактизация контекста. Первое значение после
        // Cmd+R только запоминаем — иначе проигралась бы старая метка.
        if (state.react && state.react.kind) {
          const rn = Number(state.react.n) || 0;
          if (lastReact < 0) lastReact = rn;
          else if (rn !== lastReact) {
            lastReact = rn;
            playCompactScene(state.react.kind, state.react.at);
          }
        }
        // Красный фон злости держим до конца злой реплики: /state отдаёт
        // остаток звука (ms, at), продлеваем настроение по нему.
        if (ragePlaying && state.speaking && state.kind === "rage") {
          const rMine = !state.sid || !currentSid || state.sid === currentSid;
          if (rMine) {
            const rat = Number(state.at) || 0;
            const left = rat ? Math.max(0, rat * 1000 + (Number(state.ms) || 0) - Date.now()) : 0;
            holdRage(left + 400);
          }
        }
        if (state.note && state.note.text && Number(state.note.at) >= bootAt) {
          const nsid = state.note.sid || "";
          if (nsid && currentSid && nsid === currentSid && state.note.at !== lastNoteAt) {
            lastNoteAt = state.note.at;
            const noteLine = bubbleLine(state.note.text);
            if (noteLine) setBubbleText(noteLine);
            bubbleThinking = state.note.kind === "reason";
            bubbleKind = bubbleThinking ? "reason" : "answer";
            paintBubble();
            // Мысль пришла без звука (mute или тихие часы): персонаж явно
            // работает, будим и продлеваем бодрствование.
            if (moodState.value === "sleeping") wake();
            resetIdle();
          }
        }
        // Губами двигает только тот чат, чья это озвучка: сервер пишет sid
        // в state-файл, а окно сравнивает его с текущим чатом.
        const mine = currentSid ? (!!state.sid && state.sid === currentSid) : !state.sid;
        // Субагент нашего окна: у него ОТДЕЛЬНЫЙ канал state.sub, который
        // основной чат не перезаписывает. Приоритет над любым state.speaking:
        // пока говорит субагент, основной спрайт стоит покоем.
        const sub = state.sub && state.sub.speaking && state.sub.host === currentSid
          ? state.sub
          : null;
        if (sub) {
          try {
          // Основной персонаж стоит покоем: ни партитуры, ни подскоков.
          if (bridgeSpeaking) {
            bridgeSpeaking = false;
            stopSpeaking();
          }
          if (speaking) stopSpeaking();
          img.src = frame(voice, "closed");
          const at = Number(sub.at) || 0;
          const elapsed = at ? Math.max(0, Date.now() - at * 1000) : 0;
          const total = Number(sub.ms) > 0 ? Number(sub.ms) + elapsed : 9000;
          const charKey = String(sub.char || "");
          const charPriority = Boolean(sub.charPriority);
          if (!subActive || at !== subAt || subRawVoice !== sub.voice ||
              subChar !== charKey || subCharPriority !== charPriority) {
            subChar = charKey;
            subCharPriority = charPriority;
            subAt = at;
            const line = bubbleLine(sub.text || "");
            if (line) {
              setBubbleText(line);
              bubbleThinking = sub.kind === "reason";
              bubbleKind = bubbleThinking ? "reason" : "answer";
              paintBubble();
            }
            showSub(sub.voice, total, sub.text || "", elapsed, charKey, charPriority);
          }
          } catch (e) {}
        } else if (state.speaking && mine) {
          hideSub();
          if (moodState.value === "sleeping") wake();
          const at = Number(state.at) || 0;
          const elapsed = at ? Math.max(0, Date.now() - at * 1000) : 0;
          if (!bridgeSpeaking || (at && at !== lastSpeakAt)) {
            bridgeSpeaking = true;
            lastSpeakAt = at;
            stopSynth();
            // state.ms — остаток, а elapsed уже прошёл: считаем полную
            // длительность, и только ответы (рассуждения — не «ответы»).
            if (state.kind !== "reason") {
              stats.count += 1;
              if (state.ms > 0) stats.ms += state.ms + elapsed;
            }
            saveStats();
            const total = state.ms > 0 ? state.ms + elapsed : 9000;
            startSpeaking(total, state.kind || "", state.text || "", elapsed);
          }
        } else {
          // Звучит другой чат: если рот уже шёл (переключились посреди фразы),
          // гасим его — иначе артикуляция первого чата продолжается во втором.
          hideSub();
          if (bridgeSpeaking || speaking) {
            bridgeSpeaking = false;
            stopSpeaking();
          }
        }
      })
      .catch(() => {});
  };
  // Опрос моста адаптивный: часто только пока идёт звук, иначе — редко.
  let bridgeTimer = null;
  const schedulePoll = () => {
    bridgeTimer = setTimeout(() => {
      pollBridge();
      schedulePoll();
    }, bridgeSpeaking || subActive ? 200 : 800);
  };
  schedulePoll();

  // Пинг долгой задачи: инструмент работает дольше минуты — персонаж
  // напоминает о себе своим голосом раз в 2.5 минуты.
  // Реплики пинга — по роду персонажа, чтобы «не ушла» не звучало мужским голосом.
  const EN_CLICKS = [
    "Yes?",
    "I'm here.",
    "Did you call me?",
    "Listening.",
    "What is it?",
    "Ready.",
    "One moment.",
    "Hmm?",
  ];
  const EN_SUMMON = ["Hi! I'm {name}.", "Hello, I'm {name}.", "Nice to meet you, I'm {name}."];
  const EN_SAMPLE = ["This is my voice.", "That's how I sound.", "Hello, this is me."];
  const EN_PINGS = {
    f: ["Still working, almost done.", "Carrying on, I'm here.", "A couple more minutes."],
    m: ["Still working, almost done.", "Carrying on, I'm here.", "A couple more minutes."],
    n: ["Still working, almost done.", "Still working.", "A couple more minutes."],
  };
  const PING_PHRASES = {
    f: ["Ещё работаю, почти.", "Продолжаю, не ушла.", "Ещё пара минут."],
    m: ["Ещё работаю, почти.", "Продолжаю, не ушёл.", "Ещё пара минут."],
    n: ["Ещё работаю, почти.", "Продолжаю работу.", "Ещё пара минут."],
  };
  const FEMALE_VOICES = ["fx_demoness", "fx_ghost", "x2ai_babka", "x2ai_sosochka", "x2ai_telochka", "x2ai_programmer", "x2ai_codergirl"];
  const MALE_VOICES = ["fx_demon", "x2ai_ment", "x2ai_alkash", "x2ai_bratok", "x2ai_narik", "x2ai_novyi_russkiy", "x2ai_kotohaker", "x2ai_coder"];
  const voiceGender = (id) => {
    const v = String(id || "");
    if (/_f$/.test(v) || FEMALE_VOICES.includes(v)) return "f";
    if (/_m$/.test(v) || MALE_VOICES.includes(v)) return "m";
    return "n";
  };
  // Старый вид мог оставить свои таймеры — гасим их при каждом новом рендере.
  pingReset();
  PING.say = (text, sid) =>
    bridge("/say", { text, sid, voice: charVoice(voiceOf(sid)) }).catch(() => {});

  const pingTimers = PING.timers;
  const pingDelays = PING.delays;
  const activityAt = PING.activity;
  const markActive = (sid) => {
    if (sid) activityAt.set(sid, Date.now());
  };

  const pingStop = (sid) => {
    const key = sid || "";
    const t = pingTimers.get(key);
    if (t) clearTimeout(t);
    pingTimers.delete(key);
    pingDelays.delete(key);
  };

  // Пинг говорит голосом ТОГО чата, где идёт работа, а не активной вкладки.
  const pingStart = (sid) => {
    const key = sid || "";
    if (!key || pingTimers.has(key)) return;
    const tick = () => {
      // Плагин выключен — реплики простоя не звучат и таймер не крутится.
      if (!pluginOn()) {
        pingStop(key);
        return;
      }
      // Агент простаивает дольше полутора минут — реплики прекращаем.
      if (Date.now() - (activityAt.get(key) || 0) > 90000) {
        pingStop(key);
        return;
      }
      const KEY = `x2ai-avatar:ping:${key}`;
      let last = 0;
      try {
        last = Number(localStorage.getItem(KEY) || 0) || 0;
      } catch (e) {}
      if (Date.now() - last >= 60000) {
        try {
          localStorage.setItem(KEY, String(Date.now()));
        } catch (e) {}
        const gender = voiceGender(charVoice(voiceOf(key)));
        const list =
          voiceLang() === "en"
            ? EN_PINGS[gender] || EN_PINGS.n
            : PING_PHRASES[gender] || PING_PHRASES.n;
        const phrase = list[Math.floor(Math.random() * list.length)];
        // Если что-то уже звучит — реплику не повторяем, просто считаем сказанной.
        bridge("/say", { text: phrase, sid: key, voice: charVoice(voiceOf(key)) }).catch(() => {});
      }
      const next = Math.min(600000, Math.round((pingDelays.get(key) || 60000) * 1.6));
      pingDelays.set(key, next);
      pingTimers.set(key, setTimeout(tick, next));
    };
    pingTimers.set(key, setTimeout(tick, pingDelays.get(key) || 60000));
  };

  // Клик по персонажу: реплика синтезируется движком через /say.
  box.style.cursor = "pointer";

  // Глушим только свой чат: очередь других чатов не трогаем.
  const stopAll = () => {
    stopSynth();
    stopSpeaking();
    bumpSayToken();
    // Возвращаем promise: реплика по клику шлётся только после того, как сервер
    // гасит STATE — иначе /say видит ещё не очищенный busy и ждёт до 5 с.
    return bridge("/stop", { sid: currentSid, token: sayToken }).catch(() => {});
  };

  const onCharClick = (event) => {
    // Реплика — только по самому персонажу. Настройки и пузырь живут в этом
    // же контейнере, и раньше отпускание ползунка звучало как клик по нему.
    if (event && event.target !== img && event.target !== box) return;
    const stopped = stopAll();
    // Клик во время речи — это не только стоп: всё равно отвечаем репликой.
    // Раньше wasSpeaking запрещал её, и казалось, что клик не сработал.
    const reply = () => {
      if (voiceLang() === "en") {
        const text = pickClip(EN_CLICKS);
        if (text) playClip({ text }, text);
        return;
      }
      const clip = pickClip(CLICKS[packKey(voice)] || CLICKS[clipVoice(voice)] || CLICKS.ru_f1);
      playClip(clip, clip && clip.text);
    };
    // /stop гасит STATE синхронно; дожидаемся его, чтобы /say не ушёл в busy.
    Promise.resolve(stopped).then(reply);
  };
  // Слушаем и контейнер, и сам спрайт: если поверх картинки окажется слой
  // эффектов, клик всё равно должен звучать.
  box.onclick = onCharClick;
  img.addEventListener("click", (ev) => { ev.stopPropagation(); onCharClick(ev); });

  // Правый клик — настройки персонажа.
  box.oncontextmenu = (event) => {
    if (event) event.preventDefault();
    togglePanel(true);
  };

  // Моргание только в тишине, чтобы не спорить с артикуляцией.
  const scheduleBlink = () => {
    blinkTimer = setTimeout(() => {
      // Во сне глаза уже закрыты (кадр blink): моргание только наяву, иначе
      // через 120 мс кадр возвращает открытые глаза. На idle2 не моргаем:
      // там глаза нарисованы как на самом кадре.
      if (!speaking && !idle2Active && moodState.value === "awake") {
        img.src = frame(voice, "blink");
        setTimeout(() => {
          // За 120 мс можно успеть заснуть — тогда глаза не открываем.
          if (!speaking && !idle2Active && moodState.value === "awake") {
            img.src = frame(voice, "closed");
            moodFrameShown = "closed";
          }
        }, 120);
      }
      scheduleBlink();
    }, 2600 + Math.random() * 2800);
  };
  scheduleBlink();

  // Изредка показываем idle2 в простое. Кубик бросаем раз в 5 секунд, но
  // только если персонаж бодр, один, не говорит и молчит дольше минуты.
  const idle2Supported = () => {
    const set = frameSetFor(voice);
    return !!(set && typeof set === "object" && set.idle2);
  };

  const endIdle2 = () => {
    if (!idle2Active) return;
    idle2Active = false;
    if (idle2Timer) clearTimeout(idle2Timer);
    idle2Timer = null;
    if (!speaking && moodState.value === "awake") {
      const back = moodFrame();
      img.src = frame(voice, back);
      moodFrameShown = back;
    }
  };

  const startIdle2 = () => {
    if (!idle2Supported()) return;
    idle2Active = true;
    img.src = frame(voice, "idle2");
    moodFrameShown = "idle2";
    idle2Timer = setTimeout(endIdle2, IDLE2_HOLD_MS);
  };

  idle2Poll = setInterval(() => {
    if (idle2Active || speaking || panelOpen || reactPlaying) return;
    if (moodState.value !== "awake" || reactQueue.length) return;
    if (Date.now() - idleSince < IDLE2_AFTER_MS) return;
    if (Math.random() >= IDLE2_CHANCE) return;
    startIdle2();
  }, 5000);

  // Озвучка стартует по событию сервера приложения ("sidecar").
  // session.server.data в окне может быть устаревшим — берём сервер по id.
  const onSpeak = (name) => (event) => {
    const id = (event && event.data && event.data.sessionID) || "no-sid";
    evCount++;
    wake();
    // При выключенном звуке нечего дожидаться: фразу покажет пузырь.
    if (!mutedState) startSynth();
    // Событие может прийти из неактивного чата: спрайт активного не трогаем.
    if (String(id).startsWith("ses_") && id === currentSid) applyForSession(id);
    // Рот НЕ двигаем по событию ответа: между концом ответа и стартом звука
    // проходит пересказ и синтез (бывает 10+ секунд, а на холодную модель
    // ещё дольше). Артикуляция идёт только по сигналу afplay через Ipc.
  };

  try {
    createKeyed(
      () => {
        const servers = ctx.servers;
        const ref = servers && servers.get ? servers.get("sidecar") : null;
        return ref && ref.data;
      },
      (data) => {
        if (!data) {
          return;
        }
        const offs = [];
        try {
          offs.push(
            data.on("session.created", (event) => {
              const id = event && event.data && event.data.id;
              if (String(id).startsWith("ses_") && id === currentSid) applyForSession(id);
            }),
          );
        } catch (err) {
        }
        let answerStartedAt = 0;
        // Счётчики реакций: серия удачных ответов и объём работы инструментами.
        let okStreak = 0;
        let toolCount = 0;
        let toolStartedAt = 0;
        let anxietyShown = false;
        for (const name of ["session.execution.succeeded", "session.execution.interrupted"]) {
          try {
            offs.push(
              data.on(name, (event) => {
                onSpeak(name)(event);
                // Длительность ответа считаем на том же событии, что и
                // артикуляцию: второй обработчик на succeeded не нужен.
                if (name !== "session.execution.succeeded") return;
                const reactSid = (event && event.data && event.data.sessionID) || "";
                if (reactSid && currentSid && reactSid !== currentSid) return;
                markActive(currentSid);
                if (answerStartedAt > 0) {
                  lastAnswerMs = Date.now() - answerStartedAt;
                  answerStartedAt = 0;
                }
                // Радость от удачного ответа; серия из трёх — подскок,
                // пять и больше инструментов в задаче — «гордость».
                okStreak += 1;
                if (okStreak >= 3) {
                  okStreak = 0;
                  playReact("cheer", [
                    { frame: "wide", hold: 300, fx: "✦", top: "4%", size: 14 },
                    { frame: "half", hold: 200, tilt: -3 },
                    { frame: "closed", hold: 160 },
                  ]);
                } else if (toolCount >= 5) {
                  toolCount = 0;
                  playReact("proud", [
                    { frame: "wide", hold: 620, fx: "✧", top: "2%", size: 16 },
                    { frame: "closed", hold: 200, tilt: 2 },
                  ]);
                } else {
                  playReact("smile", [
                    { frame: "half", hold: 220 },
                    { frame: "wide", hold: 240 },
                    { frame: "closed", hold: 160 },
                  ]);
                }
              }),
            );
          } catch (err) {
          }
        }
        for (const name of ["session.execution.started"]) {
          try {
            offs.push(
              data.on(name, (event) => {
                const id = (event && event.data && event.data.sessionID) || "";
                if (id && currentSid && id !== currentSid) return;
                answerStartedAt = Date.now();
                markActive(id || currentSid);
                pingStart(id || currentSid);
                // Новая задача: инструменты считаем с нуля.
                toolCount = 0;
                toolStartedAt = 0;
                anxietyShown = false;
              }),
            );
          } catch (err) {
          }
        }
        for (const name of ["session.tool.called"]) {
          try {
            offs.push(
              data.on(name, (event) => {
                const id = (event && event.data && event.data.sessionID) || "";
                markActive(id || currentSid);
                // Любопытство: инструмент начал работу — голову набок.
                if ((!id || !currentSid || id === currentSid) && charReact(voice)) {
                  toolCount += 1;
                  toolStartedAt = Date.now();
                  anxietyShown = false;
                  if (!speaking) playReact("curious", [{ frame: "half", hold: 420, tilt: 3 }, { frame: "closed", hold: 140, tilt: 0 }]);
                }
              }),
            );
          } catch (err) {
          }
        }
        // Инструмент работает — просто отмечаем, что чат активен.
        for (const name of ["session.tool.progress", "session.tool.input.started", "session.tool.input.ended"]) {
          try {
            offs.push(
              data.on(name, (event) => {
                markActive((event && event.data && event.data.sessionID) || "");
                // Инструмент молчит больше минуты — лёгкая тревога, один раз.
                if (
                  !anxietyShown &&
                  toolStartedAt &&
                  Date.now() - toolStartedAt > 60000 &&
                  charReact(voice) &&
                  !speaking
                ) {
                  anxietyShown = true;
                  playReact("anxiety", [
                    { frame: "half", hold: 500, shake: true, fx: "…", top: "2%", size: 12 },
                    { frame: "closed", hold: 200 },
                  ]);
                }
              }),
            );
          } catch (err) {
          }
        }
        for (const name of ["session.tool.error", "session.tool.failed"]) {
          try {
            offs.push(
              data.on(name, (event) => {
                const id = (event && event.data && event.data.sessionID) || "";
                if (id && currentSid && id !== currentSid) return;
                if (charReact(voice)) rageOnce(2500);
              }),
            );
          } catch (err) {
          }
        }
        // Компактизация (/compact или автосжатие контекста): реакцию играет
        // не шина окна, а мост — серверный плагин видит событие и кладёт
        // метку в /state.react (см. pollBridge).
        for (const name of [
          "session.tool.success",
          "session.tool.error",
          "session.tool.failed",
          "session.execution.succeeded",
          "session.execution.failed",
          "session.execution.interrupted",
        ]) {
          try {
            offs.push(
              data.on(name, (event) => {
                const id = (event && event.data && event.data.sessionID) || "";
                pingStop(id);
                if (!id) pingStop(currentSid);
              }),
            );
          } catch (err) {
          }
        }
        for (const name of ["session.execution.failed", "session.execution.error", "session.execution.errored"]) {
          try {
            offs.push(
              data.on(name, (event) => {
                const id = (event && event.data && event.data.sessionID) || "";
                if (String(id).startsWith("ses_") && id !== currentSid) return;
                if (charReact(voice)) rageOnce(4200);
              }),
            );
          } catch (err) {
          }
        }
        onCleanup(() => {
          for (const off of offs) if (typeof off === "function") off();
          clearInterval(boredTimer);
          if (reactTimer) clearTimeout(reactTimer);
        });
      },
    );
  } catch (e) {
  }

  // Горячие клавиши окна: не надо лезть в панель, чтобы замолчать.
  // В полях ввода не перехватываем — там Cmd/Ctrl+Shift могут значить другое.
  const onHotkey = (ev) => {
    if (!uiPrefs.keys || !pluginOn()) return;
    if (!(ev.metaKey || ev.ctrlKey) || !ev.shiftKey) return;
    const tag = String((ev.target && ev.target.tagName) || "").toLowerCase();
    if (tag === "input" || tag === "textarea") return;
    const key = String(ev.key || "").toLowerCase();
    const actions = {
      m: () => cycleAudio(),
      s: () => stopAll(),
      a: () => togglePanel(),
    };
    if (!actions[key]) return;
    ev.preventDefault();
    actions[key]();
  };
  document.addEventListener("keydown", onHotkey, true);

  // Фокус ОС: режим «active» звучит, только пока это окно/вкладка в фокусе.
  const onFocusChange = () => {
    if (!bridgeReady || !currentSid) return;
    const now = Boolean(document.hasFocus() && !document.hidden);
    if (now !== windowFocusedFlag) {
      const wasMuted = mutedState;
      windowFocusedFlag = now;
      paintMute();
      if (mutedState && !wasMuted) stopAll();
      repaintBubble();
    }
    bridge("/speech", { focus: now, sid: currentSid }).catch(() => {});
  };
  window.addEventListener("focus", onFocusChange);
  window.addEventListener("blur", onFocusChange);
  document.addEventListener("visibilitychange", onFocusChange);


  // ── Нативный рендер для Psychoscript-окна ────────────────────────────────
  // Старый DOM остаётся движком логики (речь, партитура рта, настройки,
  // мост 127.0.0.1:47821), но его embed-поверхность непрозрачна и не
  // перерисовывается. Хост получает компактный снимок видимых элементов
  // и рисует их прозрачными нативными ui.image/ui.box поверх окна, а
  // нажатия возвращает сюда через __x2aiNativeAction.
  const __nativeRect = (el) => {
    let x = 0, y = 0, cur = el, guard = 0;
    while (cur && cur !== root && guard++ < 60) {
      x += cur.offsetLeft || 0;
      y += cur.offsetTop || 0;
      const p = cur.offsetParent;
      if (!p || p === cur) break;
      cur = p;
    }
    const w = el.offsetWidth || 0, h = el.offsetHeight || 0;
    return { x, y, w, h, right: x + w, bottom: y + h };
  };
  const __nativeTransform = (el) => {
    let dx = 0, dy = 0, rot = 0, scale = 1, flip = false;
    try {
      const cs = window.getComputedStyle(el);
      const op = parseFloat(cs.opacity);
      const tr = String(cs.transform || "");
      const m = tr.match(/^matrix\(([^)]+)\)$/);
      if (m) {
        const v = m[1].split(",").map(Number);
        if (v.length === 6 && v.every((n) => Number.isFinite(n))) {
          dx = v[4]; dy = v[5];
          rot = Math.atan2(v[1], v[0]) * 180 / Math.PI;
          scale = Math.hypot(v[0], v[1]) || 1;
          if (v[0] < 0) flip = true;
        }
      }
      const scv = String((el.style && el.style.scale) || cs.scale || "").trim();
      if (scv && scv !== "none") {
        const sx = parseFloat(scv.split(/\s+/)[0]);
        if (Number.isFinite(sx)) {
          if (sx < 0) flip = true;
          scale *= Math.abs(sx) || 1;
        }
      }
      return { dx, dy, rot, scale, flip, opacity: Number.isFinite(op) ? op : 1 };
    } catch (e) {
      return { dx: 0, dy: 0, rot: 0, scale: 1, flip: false, opacity: 1 };
    }
  };
  const __nativeVisible = (el) => {
    if (!el || !el.isConnected) return false;
    try {
      if (!el.getClientRects().length) return false;
      const cs = window.getComputedStyle(el);
      return cs.display !== "none" && cs.visibility !== "hidden";
    } catch (e) { return false; }
  };
  const __nativePart = (el, includeTransform) => {
    if (!__nativeVisible(el)) return null;
    const r = __nativeRect(el);
    if (!(r.w > 0 && r.h > 0)) return null;
    const t = includeTransform ? __nativeTransform(el) : { dx: 0, dy: 0, rot: 0, scale: 1, flip: false, opacity: 1 };
    return { r, t };
  };
  const __nativeButtons = [
    ["gear", gear, "gear"], ["mute", muteBtn, "mute"], ["adult", adultBtn, "adult"],
    ["swap", swapBtn, "swap"], ["repeat", repeatBtn, "repeat"], ["power", powerBtn, "power"],
  ];
  window.__x2aiNativeSnapshot = function () {
    if (!root || !box) return null;
    try {
      const virtualW = Math.max(root.offsetWidth || 0, window.innerWidth || 1, 800);
      const mainRight = box.style.left === "auto";
      const mainSide = mainRight ? "right" : "left";
      const sideX = (rect, side) => {
        if (side === "right") return Math.max(0, virtualW - rect.right);
        return rect.x;
      };
      const bottomOf = (rect) => -rect.bottom;
      const __mirrorCache = window.__x2aiMirrorCache || (window.__x2aiMirrorCache = new Map());
      const __mirrorSrc = (el, src) => {
        if (!src || src.indexOf("data:image") !== 0) return src;
        const hit = __mirrorCache.get(src);
        if (hit) return hit;
        try {
          const w = el.naturalWidth || el.width || 0;
          const h = el.naturalHeight || el.height || 0;
          if (!(w > 0 && h > 0)) return src;
          const cv = document.createElement("canvas");
          cv.width = w; cv.height = h;
          const cx = cv.getContext("2d");
          if (!cx) return src;
          cx.translate(w, 0); cx.scale(-1, 1);
          cx.drawImage(el, 0, 0, w, h);
          const out = cv.toDataURL("image/png");
          if (__mirrorCache.size > 40) __mirrorCache.clear();
          __mirrorCache.set(src, out);
          return out;
        } catch (e) { return src; }
      };
      const imageOf = (el, side) => {
        const p = __nativePart(el, true);
        if (!p) return null;
        const src = el.currentSrc || el.src || "";
        if (!src || src.indexOf("data:image") !== 0) return null;
        const own = __nativeTransform(el);
        return {
          src: src, side: side, x: sideX(p.r, side), bottom: bottomOf(p.r),
          w: p.r.w, h: p.r.h,
          dx: own.dx, dy: own.dy, rotate: own.rot, scale: own.scale,
          flip: own.flip, opacity: own.opacity
        };
      };
      let main = imageOf(img, mainSide);
      if (main && box) {
        const bt = __nativeTransform(box);
        main.dx += bt.dx; main.dy += bt.dy; main.rotate += bt.rot;
        main.flip = main.flip || bt.flip;
      }
      if (main && main.flip) { main.src = __mirrorSrc(img, main.src); main.flip = false; }
      let sub = null;
      if (subActive && __nativeVisible(subBox)) {
        const subSide = subBox.style.left === "auto" ? "right" : "left";
        const st = __nativeTransform(subBox);
        const sr = __nativeRect(subBox);
        // translateY(100%) прячет субагента под нижним краем.
        if (st.dy < sr.h * 0.9) {
          const sp = imageOf(subImg, subSide);
          if (sp) {
            sp.dx += 0; sp.dy += st.dy;
            if (sp.flip) { sp.src = __mirrorSrc(subImg, sp.src); sp.flip = false; }
            sub = sp;
          }
        }
      }
      let bubble = null;
      if (__nativeVisible(bubble)) {
        const br = __nativeRect(bubble);
        const text = String(bubbleText.textContent || "");
        if (text) {
          bubble = {
            side: mainSide, x: sideX(br, mainSide), bottom: bottomOf(br),
            w: br.w, h: br.h, text: text,
            tail: bubbleTail && bubbleTail.style.display !== "none",
            opacity: __nativeTransform(bubble).opacity
          };
        }
      }
      const controls = [];
      for (const [id, el, action] of __nativeButtons) {
        if (!__nativeVisible(el)) continue;
        const r = __nativeRect(el);
        if (!(r.w > 0 && r.h > 0)) continue;
        const tr = __nativeTransform(el);
        controls.push({
          id: id, action: action,
          glyph: String(el.textContent || "").slice(0, 4),
          label: String(el.getAttribute("aria-label") || ""),
          side: mainSide, x: sideX(r, mainSide), bottom: bottomOf(r),
          w: r.w, h: r.h,
          opaque: tr.opacity > 0.5,
          slashed: id === "adult" && adultSlash && adultSlash.style.display !== "none"
        });
      }
      let zzzPart = null;
      try {
        if (typeof zzz !== "undefined" && zzz && __nativeVisible(zzz)) {
          const zt = __nativeTransform(zzz);
          if (zt.opacity > 0.03) {
            const zr = __nativeRect(zzz);
            zzzPart = {
              side: mainSide, x: sideX(zr, mainSide), bottom: bottomOf(zr),
              w: Math.max(1, zr.w), h: Math.max(1, zr.h),
              opacity: zt.opacity, text: String(zzz.textContent || "z")
            };
          }
        }
      } catch (e) {}
      const fxParts = [];
      try {
        if (typeof fx !== "undefined" && fx && fx.isConnected) {
          for (const el of fx.children) {
            if (!__nativeVisible(el)) continue;
            const ft = __nativeTransform(el);
            if (ft.opacity < 0.03) continue;
            const fr = __nativeRect(el);
            if (!(fr.w > 0 && fr.h > 0)) continue;
            const txt = String(el.textContent || "");
            fxParts.push({
              text: txt, blush: !txt,
              side: mainSide, x: sideX(fr, mainSide), bottom: bottomOf(fr),
              w: fr.w, h: fr.h, opacity: ft.opacity
            });
          }
        }
      } catch (e) {}
      return {
        side: mainSide, main: main, sub: sub, bubble: bubble,
        zzz: zzzPart, fx: fxParts,
        controls: controls, panelOpen: !!panelOpen,
        enabled: pluginOn(), width: virtualW,
        active: !!(speaking || subActive),
        voiceKey: String(voice || ""),
        settings: {
          keepAlive: !!keepAlive,
          bubble: uiPrefs.bubble || "mute",
          side: uiPrefs.side === "right" ? "right" : "left",
          keys: uiPrefs.keys !== false,
          react: uiPrefs.react !== false,
          logs: !!uiPrefs.logs,
          quiet: { on: !!quietState.on, from: quietState.from || "23:00", to: quietState.to || "09:00" },
          speechMode: speechMode || "summary",
          reason: reasonState ? reasonState.mode : "off",
          adult: !!userAdult
        }
      };
    } catch (e) {
      return null;
    }
  };
  window.__x2aiNativeFrames = function () {
    try {
      const frames = [];
      const seen = {};
      const addVoice = (v) => {
        if (!v) return;
        for (const st of ["closed", "half", "open", "round", "wide", "blink", "idle2"]) {
          let u = "";
          try { u = frame(v, st); } catch (e) {}
          if (!u || u === EMPTY_FRAME || u.indexOf("data:image") !== 0) continue;
          if (seen[u]) continue;
          seen[u] = true;
          frames.push(u);
        }
      };
      addVoice(voice);
      addVoice(subVoice);
      let closed = "";
      let subClosed = "";
      try { closed = frame(voice, "closed") || ""; } catch (e) {}
      if (subVoice) { try { subClosed = frame(subVoice, "closed") || ""; } catch (e) {} }
      const key = String(voice) + "|" + String(subVoice) + "|" + String(activePack) +
        "|" + String(closed === EMPTY_FRAME ? "0" : "1") + ":" + String(closed.length) +
        "|" + (subVoice ? String(subClosed === EMPTY_FRAME ? "0" : "1") + ":" + String(subClosed.length) : "");
      return { key: key, frames: frames };
    } catch (e) {
      return { key: "", frames: [] };
    }
  };
  // ---- Native settings panel bridge ---------------------------------------
  // The legacy DOM panel stays the source of truth: it builds views, owns
  // inputs and talks to /speech, /user, /models, packs and localStorage.
  // The native host only mirrors the live DOM tree (appearance + controls)
  // and sends interactions back to the same elements.
  let __panelIdSeq = 1;
  const __panelIds = typeof WeakMap === "function" ? new WeakMap() : null;
  let __panelLive = new Map();

  function __panelIdOf(el) {
    if (!__panelIds) {
      if (!el.__x2aiPid) el.__x2aiPid = "p" + (__panelIdSeq++);
      return el.__x2aiPid;
    }
    let id = __panelIds.get(el);
    if (!id) {
      id = "p" + (__panelIdSeq++);
      __panelIds.set(el, id);
    }
    return id;
  }

  function __panelCssColor(v) {
    const s = String(v || "").trim().toLowerCase();
    if (!s || s === "none" || s === "transparent" || s === "inherit" || s === "currentcolor") return null;
    let m = s.match(/^rgba?\(\s*([0-9.]+)[,\s]+([0-9.]+)[,\s]+([0-9.]+)(?:[,\s\/]+([0-9.]+))?\s*\)$/);
    const hex2 = (n) => ("0" + Math.max(0, Math.min(255, Math.round(Number(n) || 0))).toString(16)).slice(-2);
    if (m) {
      const a = m[4] === undefined ? 1 : Math.max(0, Math.min(1, parseFloat(m[4])));
      if (a <= 0) return null;
      return "#" + hex2(m[1]) + hex2(m[2]) + hex2(m[3]) + hex2(a * 255);
    }
    if (/^#[0-9a-f]{3}$/.test(s)) return "#" + s[1] + s[1] + s[2] + s[2] + s[3] + s[3] + "ff";
    if (/^#[0-9a-f]{6}$/.test(s)) return s + "ff";
    if (/^#[0-9a-f]{8}$/.test(s)) return s;
    return null;
  }

  function __panelPx(v) {
    if (v === undefined || v === null || v === "" || v === "auto" || v === "normal" || v === "none") return null;
    const n = parseFloat(v);
    return isFinite(n) ? n : null;
  }

  function __panelInline(el) {
    const out = {};
    const raw = (el && el.getAttribute && el.getAttribute("style")) || "";
    for (const part of raw.split(";")) {
      const i = part.indexOf(":");
      if (i <= 0) continue;
      const k = part.slice(0, i).trim().toLowerCase();
      const v = part.slice(i + 1).trim();
      if (k) out[k] = v;
    }
    return out;
  }

  function __panelSize(el, cs, inline, prop) {
    const iv = inline[prop];
    if (typeof iv === "string" && iv) {
      const t = iv.trim();
      if (/%$/.test(t)) return t;
      const n = parseFloat(t);
      if (isFinite(n)) return n;
    }
    const cv = cs ? cs[prop === "width" ? "width" : "height"] : "";
    if (typeof cv === "string" && /%$/.test(cv.trim())) return cv.trim();
    // Resolved pixel widths are essential: flex children (flex:1; min-width:0),
    // buttons and selects have no inline width, yet native controls otherwise
    // fall back to their intrinsic width and overflow the 236px panel.
    if (prop === "width" && el) {
      const ow = el.offsetWidth;
      if (ow > 0) return ow;
      const cw = __panelPx(cv);
      if (cw !== null && cw > 0) return cw;
    }
    return undefined;
  }

  function __panelTextStyle(el, cs) {
    if (!cs) return { size: 12, color: "#e6e6e6" };
    const size = __panelPx(cs.fontSize) || 12;
    const fw = parseInt(cs.fontWeight, 10) || 400;
    const weight = fw >= 700 ? "bold" : fw >= 600 ? "semibold" : fw >= 500 ? "medium" : "regular";
    let lh = __panelPx(cs.lineHeight);
    if (lh === null || lh === undefined) lh = Math.round(size * 1.35);
    const out = {
      size: size,
      weight: weight,
      lineHeight: lh,
      color: __panelCssColor(cs.color) || "#e6e6e6"
    };
    const ff = String(cs.fontFamily || "").toLowerCase();
    if (ff.indexOf("mono") >= 0) out.mono = true;
    if (cs.textAlign === "center" || cs.textAlign === "right") out.textAlign = cs.textAlign === "right" ? "end" : "center";
    const ws = String(cs.whiteSpace || "");
    if (ws === "nowrap" || ws === "pre") out.noWrap = true;
    if (String(cs.textOverflow || "") === "ellipsis") out.truncate = true;
    const op = parseFloat(cs.opacity);
    if (isFinite(op) && op < 0.999) out.opacity = op;
    return out;
  }

  function __panelBoxStyle(el, cs, inline) {
    const out = {};
    if (!cs) return out;
    const display = String(cs.display || "");
    const flex = display.indexOf("flex") >= 0;
    const dir = String(cs.flexDirection || "row");
    out.row = flex && dir.indexOf("row") === 0;
    if (flex) {
      let gap = __panelPx(cs.gap);
      if (gap === null || gap <= 0) gap = __panelPx(out.row ? cs.columnGap : cs.rowGap);
      if (gap && gap > 0) out.gap = gap;
      const self = String(cs.alignSelf || "");
      if (self === "flex-start" || self === "start") out.alignSelf = "start";
      else if (self === "center") out.alignSelf = "center";
      else if (self === "flex-end" || self === "end") out.alignSelf = "end";
      const al = String(cs.alignItems || "");
      if (al === "center") out.align = "center";
      else if (al === "flex-end" || al === "end") out.align = "end";
      else if (al === "stretch") out.align = "stretch";
      const ju = String(cs.justifyContent || "");
      if (ju === "center") out.justify = "center";
      else if (ju === "flex-end" || ju === "end") out.justify = "end";
      else if (ju === "space-between") out.justify = "between";
      const fg = parseFloat(cs.flexGrow || "0");
      if (fg > 0) out.grow = fg;
      if (String(cs.flexShrink) === "0") out.shrink = false;
      if (String(cs.flexWrap || "") === "wrap") out.wrap = true;
      const fb = String(cs.flexBasis || "").trim();
      if (fb && fb !== "auto" && fb !== "content") {
        if (/%$/.test(fb)) out.flexBasis = fb;
        else {
          const fbn = parseFloat(fb);
          if (isFinite(fbn) && fbn > 0) out.flexBasis = fbn;
        }
      }
    }
    const pad = [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft].map(__panelPx).map((x) => x || 0);
    if (pad[0] === pad[1] && pad[1] === pad[2] && pad[2] === pad[3]) {
      if (pad[0] > 0) out.pad = pad[0];
    } else {
      if (pad[0] > 0) out.pt = pad[0];
      if (pad[1] > 0) out.pr = pad[1];
      if (pad[2] > 0) out.pb = pad[2];
      if (pad[3] > 0) out.pl = pad[3];
    }
    const mar = [cs.marginTop, cs.marginRight, cs.marginBottom, cs.marginLeft].map(__panelPx).map((x) => x || 0);
    if (mar[0] === mar[1] && mar[1] === mar[2] && mar[2] === mar[3]) {
      if (mar[0] > 0) out.m = mar[0];
    } else {
      if (mar[0] > 0) out.mt = mar[0];
      if (mar[1] > 0) out.mr = mar[1];
      if (mar[2] > 0) out.mb = mar[2];
      if (mar[3] > 0) out.ml = mar[3];
    }
    const w = __panelSize(el, cs, inline, "width");
    if (w !== undefined) out.w = w;
    const h = __panelSize(el, cs, inline, "height");
    if (h !== undefined) out.h = h;
    const maxH = __panelPx(cs.maxHeight);
    if (maxH !== null && maxH > 0) out.maxH = maxH;
    const minH = __panelPx(cs.minHeight);
    if (minH !== null && minH > 0) out.minH = minH;
    const minW = __panelPx(cs.minWidth);
    if (minW !== null && minW >= 0) out.minW = minW;
    const maxW = __panelPx(cs.maxWidth);
    if (maxW !== null && maxW > 0) out.maxW = maxW;
    const fill = __panelCssColor(cs.backgroundColor);
    if (fill) out.fill = fill;
    const bt = __panelPx(cs.borderTopWidth) || __panelPx(cs.borderLeftWidth) || 0;
    if (bt > 0) {
      out.borderWidth = bt;
      const bc = __panelCssColor(cs.borderTopColor) || __panelCssColor(cs.borderLeftColor);
      if (bc) out.border = bc;
    }
    const radius = __panelPx(cs.borderTopLeftRadius);
    if (radius !== null && radius > 0) out.radius = radius;
    const op = parseFloat(cs.opacity);
    if (isFinite(op) && op < 0.999) out.opacity = op;
    const ov = String(cs.overflow || "") + " " + String(cs.overflowY || "");
    if (ov.indexOf("auto") >= 0 || ov.indexOf("scroll") >= 0) out.scrollY = true;
    if (String(cs.overflow || "") === "hidden") out.clip = true;
    const cur = String(cs.cursor || "");
    if (cur === "pointer") out.cursor = "pointer";
    const color = __panelCssColor(cs.color);
    if (color) out.color = color;
    // Keep the explicit inline background for hover states on clickable rows.
    return out;
  }

  function __panelTextLayout(out, st) {
    if (!out || !st) return out;
    for (const k of ["w", "h", "minW", "maxW", "minH", "maxH", "grow", "m", "mx", "my", "mt", "mr", "mb", "ml", "opacity"]) {
      if (st[k] !== undefined) out[k] = st[k];
    }
    if (st.shrink === false) out.shrink = false;
    return out;
  }

  function __panelSerializeNode(node, live, parentCs) {
    if (!node) return null;
    if (node.nodeType === 3) {
      const raw = String(node.nodeValue || "");
      const text = raw.replace(/\s+/g, " ").trim();
      if (!text) return null;
      const ts = __panelTextStyle(null, parentCs);
      delete ts.opacity;
      return Object.assign({ k: "text", text: text }, ts);
    }
    if (node.nodeType !== 1) return null;
    const el = node;
    const tag = String(el.tagName || "").toLowerCase();
    const cs = window.getComputedStyle(el);
    if (!cs) return null;
    if (cs.display === "none" || cs.visibility === "hidden" || el.hidden) return null;
    const id = __panelIdOf(el);
    live.set(id, el);
    const inline = __panelInline(el);
    const style = __panelBoxStyle(el, cs, inline);
    // flex-basis maps onto the main axis of the parent flex container.
    if (style.flexBasis !== undefined && style.w === undefined) {
      const pdir = String((parentCs && parentCs.flexDirection) || "row");
      if (pdir.indexOf("row") === 0) style.w = style.flexBasis;
      else if (style.h === undefined) style.h = style.flexBasis;
      delete style.flexBasis;
    }
    const textStyle = __panelTextStyle(el, cs);
    const hoverable = !!(el.onmouseenter || el.onmouseover);
    const tip = (panelView && panelView.name === "root") ? null : (String(el.title || el.getAttribute("aria-label") || "").trim() || null);
    const disabled = !!el.disabled;
    const tac = String(cs.textAlign || "");
    const centerText = !style.row && (tac.indexOf("center") >= 0 || (tag === "button" && tac !== "left" && tac !== "start" && tac !== "right" && tac !== "end"));
    const tagBox = tag === "div" || tag === "button" || tag === "label" || tag === "section" || tag === "fieldset" || tag === "span" || tag === "a" || tag === "p";

    if (tag === "input") {
      const type = String(el.type || "text").toLowerCase();
      if (type === "file" || type === "hidden") return null;
      if (type === "checkbox") {
        live.set(id, el);
        // Size of the checkbox lives in the box itself.
        const cw = __panelPx(cs.width) || 13;
        const ch = __panelPx(cs.height) || 13;
        return { k: "check", id: id, checked: !!el.checked, w: cw, h: ch, style: style, dis: disabled, tip: tip, hov: hoverable };
      }
      live.set(id, el);
      if (type === "range") {
        return {
          k: "range", id: id, value: parseFloat(el.value) || 0,
          min: parseFloat(el.min) || 0, max: parseFloat(el.max) || 100, step: parseFloat(el.step) || 1,
          style: style
        };
      }
      return {
        k: "field", id: id, type: type, value: String(el.value || ""),
        placeholder: String(el.placeholder || ""), multiline: false,
        maxLength: el.maxLength > 0 ? el.maxLength : 0,
        style: style, textStyle: textStyle, dis: disabled, tip: tip
      };
    }
    if (tag === "textarea") {
      live.set(id, el);
      return {
        k: "field", id: id, type: "textarea", value: String(el.value || ""),
        placeholder: String(el.placeholder || ""), multiline: true, style: style, textStyle: textStyle, dis: disabled, tip: tip
      };
    }
    if (tag === "select") {
      live.set(id, el);
      const opts = [];
      for (const o of Array.from(el.options || [])) {
        opts.push({ value: String(o.value), label: String(o.textContent || o.value || "") });
      }
      const er = __nativeRect(el), pr = __nativeRect(panel);
      return { k: "select", id: id, value: String(el.value || ""), options: opts,
        rect: { x: er.x - pr.x, y: er.y - pr.y, w: er.w, h: er.h },
        style: style, textStyle: textStyle, dis: disabled, tip: tip };
    }
    if (tag === "pre") {
      return { k: "pre", id: id, value: String(el.textContent || ""), style: style, textStyle: textStyle };
    }
    if (tag === "hr") {
      return { k: "hr", id: id, style: style };
    }
    if (tag === "br") return { k: "br" };
    if (tag === "option") return null;

    const clickable = tag === "button" || tag === "label" || String(cs.cursor || "") === "pointer" || !!el.onclick;
    if (clickable) {
      // A label toggles its nested checkbox; sending a click straight to the
      // checkbox avoids relying on native label activation in WebKit.
      let target = el;
      if (tag === "label") {
        const cb = el.querySelector && el.querySelector('input[type="checkbox"]');
        if (cb) target = cb;
      }
      live.set(id, el);
      if (target !== el) {
        const tid = __panelIdOf(target);
        live.set(tid, target);
      }
    }

    const childNodes = [];
    for (const ch of Array.from(el.childNodes || [])) {
      const sn = __panelSerializeNode(ch, live, cs);
      if (sn) childNodes.push(sn);
    }

    // Pure inline text spans become text nodes with their own text style.
    const onlyText = childNodes.length > 0 && childNodes.every((c) => c.k === "text");
    const isSpan = tag === "span";
    if (isSpan && onlyText) {
      const t = childNodes.map((c) => c.text).join(" ");
      const out = __panelTextLayout(Object.assign({ k: "text", text: t }, textStyle), style);
      if (style.noWrap) out.noWrap = true;
      return out;
    }

    // Leaf text blocks stay boxes when they carry visual styling (padding,
    // border, background, opacity), otherwise flatten to a text node.
    if (!childNodes.length) {
      const txt = String(el.textContent || "").replace(/\s+/g, " ").trim();
      if (!txt) return null;
      const hasBoxLook = style.fill || style.borderWidth || style.pad !== undefined ||
        style.px !== undefined || style.py !== undefined || style.pt !== undefined ||
        style.pb !== undefined || style.pl !== undefined || style.pr !== undefined ||
        style.radius !== undefined || style.scrollY || style.w !== undefined ||
        style.h !== undefined || style.minH !== undefined || style.maxH !== undefined ||
        clickable;
      if (!hasBoxLook && tagBox && style.alignSelf === undefined) {
        return __panelTextLayout(Object.assign({ k: "text", text: txt }, textStyle), style);
      }
      const kids = [Object.assign({ k: "text", text: txt }, textStyle)];
      let act = null;
      if (clickable) {
        let target = el;
        if (tag === "label") {
          const cb = el.querySelector && el.querySelector('input[type="checkbox"]');
          if (cb) target = cb;
        }
        act = __panelIdOf(target);
        if (target !== el) live.set(act, target);
      }
      const hov = hoverable;
      return { k: "box", id: id, style: style, kids: kids, act: act, hov: hov, tip: tip, dis: disabled, ct: centerText };
    }

    let act = null;
    if (clickable) {
      let target = el;
      if (tag === "label") {
        const cb = el.querySelector && el.querySelector('input[type="checkbox"]');
        if (cb) target = cb;
      }
      act = __panelIdOf(target);
      if (target !== el) live.set(act, target);
    }
    // Divs/spans with only inline text children and no box look become text.
    if (tagBox && onlyText && !style.fill && !style.borderWidth && style.pad === undefined &&
        style.px === undefined && style.py === undefined && style.pt === undefined &&
        style.pb === undefined && style.pl === undefined && style.pr === undefined &&
        style.radius === undefined && !act && style.w === undefined && style.alignSelf === undefined) {
      const t = childNodes.map((c) => c.text).join(" ");
      return __panelTextLayout(Object.assign({ k: "text", text: t }, textStyle), style);
    }
    const hov2 = hoverable;
    return { k: "box", id: id, style: style, kids: childNodes, act: act, hov: hov2, tip: tip, dis: disabled, ct: centerText };
  }

  window.__x2aiNativePanelSnapshot = function () {
    try {
      if (!panelOpen || !panel || !panel.isConnected) return null;
      const rect = __nativeRect(panel);
      const virtualW = Math.max(root ? (root.offsetWidth || 0) : 0, window.innerWidth || 1, 800);
      const side = box && box.style && box.style.left === "auto" ? "right" : "left";
      const live = new Map();
      const nodes = [];
      for (const ch of Array.from(panel.childNodes || [])) {
        const sn = __panelSerializeNode(ch, live, null);
        if (sn) nodes.push(sn);
      }
      __panelLive = live;
      return {
        side: side,
        x: side === "right" ? Math.max(0, virtualW - rect.right) : Math.max(0, rect.x),
        bottom: Math.max(0, -rect.bottom),
        w: rect.w || 236,
        h: rect.h || 0,
        nodes: nodes
      };
    } catch (e) {
      return null;
    }
  };

  window.__x2aiNativePanelAction = function (id, type, value) {
    try {
      const el = __panelLive.get(String(id || ""));
      if (!el || !el.isConnected) return false;
      const kind = String(type || "click");
      if (kind === "hover") {
        const on = !!value;
        if (el.onmouseenter || el.onmouseover) {
          el.dispatchEvent(new MouseEvent(on ? "mouseenter" : "mouseleave", { bubbles: false, cancelable: false }));
        }
      } else if (kind === "click") {
        el.click();
      } else if (kind === "keydown") {
        const key = String(value || "Enter");
        const ev = new KeyboardEvent("keydown", { key: key, code: key === "Enter" ? "Enter" : key, bubbles: true, cancelable: true });
        el.dispatchEvent(ev);
      } else {
        if (el.type === "checkbox") {
          if (el.checked !== !!value) el.checked = !!value;
        } else {
          el.value = value === undefined || value === null ? "" : String(value);
        }
        const ev = new Event(kind === "change" ? "change" : "input", { bubbles: true });
        el.dispatchEvent(ev);
      }
      try {
        window.__x2aiNativePanelDirty = true;
        if (window.__x2aiNativePublish) window.__x2aiNativePublish();
      } catch (e) {}
      return true;
    } catch (e) {
      return false;
    }
  };

  window.__x2aiNativeAction = function (name, arg) {
    try {
      switch (String(name || "")) {
        case "char": onCharClick({ target: img }); break;
        case "bubble": hideBubble(); break;
        case "gear": togglePanel(); break;
        case "mute": cycleAudio(); break;
        case "adult": adultBtn.onclick({ stopPropagation() {} }); break;
        case "swap": swapBtn.onclick({ stopPropagation() {} }); break;
        case "repeat": repeatBtn.onclick({ stopPropagation() {} }); break;
        case "power": powerBtn.onclick({ stopPropagation() {} }); break;
        case "panel": togglePanel(!!arg); break;
        case "hk-m": if (uiPrefs.keys && pluginOn()) cycleAudio(); break;
        case "hk-s": if (uiPrefs.keys && pluginOn()) stopAll(); break;
        case "hk-a": if (uiPrefs.keys && pluginOn()) togglePanel(); break;
        default: break;
      }
    } catch (e) {}
  };

  window.__x2aiNativeSetting = function (name, value) {
    try {
      switch (String(name || "")) {
        case "keepAlive":
          keepAlive = !!value;
          bridge("/speech", { keepAlive: keepAlive, sid: currentSid || "" }).catch(() => {});
          return true;
        case "keys":
          saveUiPref({ keys: !!value });
          return true;
        case "react":
          saveUiPref({ react: !!value });
          return true;
        case "logs":
          saveUiPref({ logs: !!value });
          return true;
        case "bubble":
          if (["off", "mute", "always"].indexOf(value) >= 0) {
            saveUiPref({ bubble: value });
            paintBubble();
            return true;
          }
          break;
        case "side":
          if (value === "left" || value === "right") {
            saveUiPref({ side: value });
            applySide(voice);
            return true;
          }
          break;
        case "quiet":
          quietState = Object.assign({}, quietState, value && typeof value === "object" ? value : { on: !!value });
          bridge("/speech", { quiet: quietState, sid: currentSid || "" }).catch(() => {});
          return true;
        default:
          break;
      }
    } catch (e) {}
    return false;
  };

  // Единая уборка: таймеры, опросы, подписка и слушатели документа.
  const teardown = () => {
    pingReset();
    clearTimeout(blinkTimer);
    clearTimeout(idle2Timer);
    clearInterval(idle2Poll);
    clearTimeout(idleTimer);
    clearTimeout(moodTimer);
    clearTimeout(speakTimer);
    clearTimeout(talkTimeout);
    clearTimeout(bridgeTimer);
    clearInterval(sidePoll);
    clearInterval(openTimer);
    if (talkTimer) clearInterval(talkTimer);
    stopBubbleRotate();
    if (bubbleHideTimer) clearTimeout(bubbleHideTimer);
    document.removeEventListener("mousedown", onDocDown, true);
    document.removeEventListener("keydown", onHotkey, true);
    window.removeEventListener("focus", onFocusChange);
    window.removeEventListener("blur", onFocusChange);
    document.removeEventListener("visibilitychange", onFocusChange);
    hideTips();
    if (typeof unsub === "function") {
      try {
        unsub();
      } catch (e) {}
    }
  };
  globalThis.__x2aiAvatarTeardown = teardown;

  root.destroy = teardown;

  return root;
}

module.exports = Plugin.define({
  i18n: { en: { title: "x2ai avatar" }, ru: { title: "Персонаж x2ai" } },
  setup(ctx) {
    ctx.add(Slot, {
      at: "window.bottom",
      order: 1,
      render: () => {
        // Нативный title у контейнера давал системный тултип при наведении
        // на персонажа — он не нужен: подсказки есть только у кнопок.
        return createView(ctx);
      },
    });
  },
});
