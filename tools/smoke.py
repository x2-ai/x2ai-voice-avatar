#!/usr/bin/env python3
"""Смоук-тесты x2ai-voice-avatar: проверяют, что сборка не сломана.

Запуск: python3 tools/smoke.py
Код выхода 0 — всё в порядке, 1 — есть ошибки.
"""

from __future__ import annotations

import json
import subprocess
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PLUGIN = ROOT / "plugins" / "x2ai-avatar" / "gui-experimental.cjs"
TEMPLATE = ROOT / "plugins" / "x2ai-avatar" / "gui.template.cjs"
INIT = ROOT / "plugins" / "x2ai-avatar" / "init.js"
EMBED_BUNDLE = ROOT / "plugins" / "x2ai-avatar" / "embed-bundle.js"
MANIFEST = ROOT / "plugins" / "x2ai-avatar" / "plugin.toml"
PACKAGE = ROOT / "plugins" / "x2ai-avatar" / "package.json"
TTS = ROOT / "plugins" / "x2ai-tts-done.js"
SPRITES = ROOT / "plugins" / "x2ai-avatar" / "sprites.json"
LINES = ROOT / "plugins" / "x2ai-avatar" / "lines.json"
SERVER = ROOT / "x2ai-teratts" / "server.py"
SEND = ROOT / "x2ai-teratts" / "send.py"
BRIDGE = "http://127.0.0.1:47821"

problems: list[str] = []
passed: list[str] = []


def ok(name: str) -> None:
    passed.append(name)


def bad(name: str, detail: str = "") -> None:
    problems.append(f"{name}: {detail}" if detail else name)


def check_syntax() -> None:
    for path in (PLUGIN, TEMPLATE, INIT, EMBED_BUNDLE, TTS):
        if not path.exists():
            bad(f"нет файла {path.relative_to(ROOT)}")
            continue
        res = subprocess.run(["node", "--check", str(path)], capture_output=True, text=True)
        if res.returncode != 0:
            bad(f"синтаксис {path.name}", res.stderr.strip()[:200])
        else:
            ok(f"синтаксис {path.name}")


def check_bundle_markers() -> None:
    if not PLUGIN.exists():
        return
    text = PLUGIN.read_text(encoding="utf-8", errors="replace")
    markers = [
        "Озвучка рассуждений",
        "Вспомогательная модель",
        "Данные пользователя",
        "Дата рождения (необязательно)",
        "Для возраста и поздравления в день рождения",
        "userBirth",
        "birth: userBirth",
        "const sanitizeLineForAge =",
        "(?<![\\p{L}])мат",
        "const userAge =",
        "const MAT_WORD_GUI =",
        "const MILD_WORDS_GUI =",
        "const censorProfanityGui =",
        "sanitizeLineForAge(text ||",
        # Клик по персонажу: отвечаем даже во время речи, без busy-задержки
        "const stopped = stopAll();",
        "Promise.resolve(stopped).then(reply);",
        "setTimeout(() => pollBridge(), 120);",
        "Настройка персонажей",
        "Дополнительно",
        "Нужно выбрать вспомогательную модель",
        "Отключено",
        "Статистика",
        "x2ai-avatar:char-settings",
        "x2ai-avatar:enabled",
        "bridge(\"/chars\"",
        "Тихие часы",
        "x2ai-avatar:stats",
        "pingReset",
        "voiceGender",
        'bridge("/say"',
        "centerActive",
        "x2ai-active",
        "x2ai-avatar:lang",
        "Переводить на {lang}",
        "defaultVoiceFor",
        "voiceLang",
        "EN_CLICKS",
        "clipVoice",
        "Имя персонажа",
        "CHAR_NAMES_EN",
        "muteBtn",
        "audioTipText",
        "refreshTip",
        "AUDIO_MODES",
        "🔈",
        "cycleAudio",
        "makeTip",
        "Сменить настройки плагина",
        "hideTips",
        'setAttribute("aria-label"',
        "onFocusChange",
        "Выключить звук в этом окне",
        "Включить звук в этом окне",
        "Заглушать, если окно не активно",
        "detailChars",
        "detailSlider",
        # Характер, манера речи, ленивые паки, пузырь, хоткеи
        "temperText",
        "previewManner",
        "temperPresets",
        "Поведение",
        "Манера речи",
        "TALKPLAN",
        "PACK_INDEX",
        "ensurePack",
        "loadExternalPacks",
        "bubbleLine",
        "bubbleChannelOn() && windowFocusedFlag &&",
        "setBubbleText",
        "BUBBLE_MODES",
        "onHotkey",
        "reportOpenTabs",
        "x2ai-avatar:ui",
        "playReact",
        "boredTimer",
        "sayReactName",
        "x2ai-fx",
        "playCompactScene",
        "pickByTemper",
        "applySide",
        "MIRROR_CHARS",
        "MIRROR_LEFT_CHARS",
        "powerBtn",
        "pluginOn",
        "px_fx_ghost",
        "ALL_PACK",
        "settingsKey",
        "Экспортировать настройки",
        "Импортировать настройки",
        # Первое сообщение нового чата: привязка + перерисовка после загрузки пака
        "const syncSession = ",
        "session.id !== lastSid",
        "apply(resolveVoice(session.id), true)",
        "apply(resolveVoice(currentSid), true)",
        # Выбранная кнопкой «⇄» персонаж не должен откатываться при озвучке
        "localMap[sid] = value;",
        # Кнопки «18+» и повтора последнего сообщения
        "adultBtn", "adultTipText", "paintAdult", "sanitizeAgeGui",
        "adultSlash", "transform:rotate(45deg)", "background:#ff4d4f",
        'swapBtn.textContent = "⇄"', 'repeatBtn.textContent = "↺"',
        "Флаг 18+ нужен уже при создании кнопки",
        "repeatBtn", "paintRepeat", 'bridge("/repeat"', "state.birth",
        "Повторить последнее сообщение", "Включить контент 18+",
        # Спрайт субагента: выезд одним rAF, как в контрольном бекапе
        'subBox.style.transform = "translateY(0)"',
        # Ключ персонажа хоста: fx-голоса не являются ключами спрайтов
        "let subChar = \"\"", "subChar !== charKey",
        "let subCharPriority = false", "subCharPriority !== charPriority",
        "showSub(voiceId, ms, text, elapsed, charKey = \"\", charPriority = false)",
        "showSub(sub.voice, total, sub.text || \"\", elapsed, charKey, charPriority)",
        "function subVoiceInfo(voiceId, charKey, charPriority)",
        "if (charPriority && byChar.pack) return byChar", "if (byChar.pack) return byChar",
        "bridge(\"/project-settings\", { projects })", "projectsBridgeReady",
        # Скрытие только по /state, локального таймера нет
        "Локального таймера нет",
        # Субагент скрывается вместе с основным персонажем при открытом правом блоке
        "let avatarVisible = false", 'subBox.style.display = avatarVisible ? "block" : "none"',
    ]
    for marker in markers:
        if marker in text:
            ok(f"маркер «{marker}»")
        else:
            bad(f"в бандле нет «{marker}»")
    # Кадры паков больше не зашиваются в бандл — окно берёт их с моста.
    for gone in (
        "__SPRITES__", "__TALK_PLAN__", "Object.keys(PACKS)",
        # Нативные title убраны: поверх нашего тултипа вылезал второй.
        "gear.title =", "muteBtn.title =", "swapBtn.title =",
        "powerBtn.title =", "root.title =",
        # системный тултип при наведении на персонажа больше не нужен
        'el.title = "x2ai',
    ):
        if gone in text:
            bad(f"в бандле остался «{gone}»")
        else:
            ok(f"бандл без «{gone}»")


def check_sprites() -> None:
    if not SPRITES.exists():
        bad("нет sprites.json")
        return
    data = json.loads(SPRITES.read_text(encoding="utf-8"))
    talk = ("half", "open", "round", "wide")
    for pack, frames in data.items():
        for voice, states in frames.items():
            for state in ("closed", "blink"):
                if state not in states:
                    bad(f"спрайт {pack}/{voice} без кадра {state}")
            if not any(s in states for s in talk):
                bad(f"спрайт {pack}/{voice} без кадров разговора {', '.join(talk)}")
    if not problems:
        ok("у всех спрайтов есть closed, blink и хотя бы один кадр разговора")


def check_lines() -> None:
    if not LINES.exists():
        bad("нет lines.json")
        return
    data = json.loads(LINES.read_text(encoding="utf-8"))
    samples = data.get("samples") or {}
    packs = data.get("packs") or {}
    if not samples:
        bad("lines.json без samples")
    if not packs:
        bad("lines.json без packs")
    lines = data.get("lines") or {}
    if len(lines) < 8:
        bad("lines.json: слишком мало голосов", str(len(lines)))
    for voice, items in lines.items():
        if not isinstance(items, list) or len(items) < 2:
            bad(f"lines.json: у {voice} меньше двух реплик")
    if not problems:
        ok(f"lines.json: {len(lines)} голосов, {len(samples)} примеров")


def check_tts_markers() -> None:
    if not TTS.exists():
        return
    text = TTS.read_text(encoding="utf-8", errors="replace")
    markers = [
        # Спрайт живёт ровно пока сервер пишет speaking:true — без таймеров.
        "function readSubState",
        "speaking: left > 0",
        "function immediateHostOf",
        "X2AI_TTS_SUB_HOST",
        "function agreeGender",
        "function stripCode",
        "function decorate",
        "function llmReason",
        "claimReason",
        "function readReason",
        "inQuietHours",
        "FULL_MAX_CHARS",
        "CODE_PHRASES",
        "LINK_PHRASES",
        "function readLang",
        "function translateText",
        "function langRatio",
        "voiceLang",
        "eng_f3",
        "p.stdin.write(payload)",
        "function readMuted",
        "function limitFor",
        "x2ai-limits.json",
        "readJsonCached",
        "x2ai-name-state.json",
        "function installedVoices",
        "function speakSay",
        "TEMPER_TEXT",
        "function readTemper",
        "x2ai-char-temper.json",
        "function readStyle",
        "x2ai-char-style.json",
        'route === "/pack"',
        'route === "/packs"',
        'route === "/settings/export"',
        'route === "/settings/import"',
        'route === "/open"',
        "function tabOpen",
        "x2ai-open-sessions.json",
        "styleOverride",
        "tempers: sanitizeTempers(TEMPER_TEXT",
        "function readParentsMap",
        'const ihost = isSub ? immediateHostOf(sid) || shost : ""',
        "env.X2AI_TTS_SUB_HOST = ihost",
        'const subChar = isSub ? subCharFor(sid, ihost) : null',
        "env.X2AI_TTS_SUB_CHAR = subChar.char",
        'env.X2AI_TTS_SUB_CHAR_PRIORITY = subChar.priority ? "1" : "0"',
        "function learnSessionMeta", "function subProjectFor", "function subCharFor", "subCharCache",
        "никаких исключений по имени агента",
        "if (subChar && subChar.priority)", "const charVoice = rec && String(rec.voice",
        "SESSION_META_FILE", "PROJECT_PACKS_FILE", "SUB_CHARS_FILE",
        'charPriority: Boolean(s.char_priority)', 'route === "/project-settings"',
        "X2AI_TTS_SUB_VOICE",
        "FOCUS_FILE",
        "function audioAllowed",
        "function bubbleHidden",
        "session.reasoning.delta",
        "const reasonDeltas = new Map()",
        "REASON_DELTA:",
        "hostOf(sid) === sid",
        "SKIP: reason bubble hidden",
        "SKIP: bubble hidden",
        "function normalizeBirth",
        "function ageFromBirth",
        "function localDate",
        "function sanitizeForAge",
        "(?<![\\p{L}])мат",
        "const MAT_WORD_RE =",
        "const MILD_WORDS =",
        "function censorProfanity",
        "let text = sanitizeForAge(raw",
        "sanitizeForAge(raw, sanitizeAge(readUser()), false)",
        "SAY: sanitized",
        # «18+» и повтор последнего сообщения
        "function adultEnabled",
        "function sanitizeAge",
        "adult: adultEnabled(readUser())",
        "birth: readUser().birth",
        "hasLast:",
        "const LAST_FILE =",
        "function writeLast",
        "function readLast",
        'route === "/repeat"',
        "REPEAT:",
        "sid: hostOf(sid) || sid",
        "async function maybeBirthday",
        "BIRTHDAY_CLAIMS",
        "мягкие заменители",
        "квадратиками",
        "function writeFocusFor",
        "function settingsSid",
        "settingsSid(payload.sid",
        "X2AI_TTS_AUDIO_MODE",
        "X2AI_TTS_FOCUSED",
        "function clearSubState",
        # Клик по персонажу: /stop гасит STATE синхронно, /say не ждёт busy
        "STATE гасим синхронно",
        "jsonCache.delete(stateFile);",
    ]
    for marker in markers:
        if marker in text:
            ok(f"tts: «{marker}»")
        else:
            bad(f"tts: нет «{marker}»")
    # Удалённое не должно возвращаться: piper и say-движок остались в прошлом
    # (say — только аварийный фоллбек внутри speak), дедуп рассуждений живёт
    # только в claimReason.
    for gone in (
        "speakPiper(", "TTS_ENGINE", "pickVoice(", "reasonSeen", "autoLang", "textLang",
        # Спрайт субагента больше не пишется на этапе очереди — только сервером.
        "writeSubState(",
    ):
        if gone in text:
            bad(f"tts: вернулся удалённый код «{gone}»")
        else:
            ok(f"tts: удалено «{gone}»")


def check_server() -> None:
    if not SERVER.exists():
        bad("нет server.py")
        return
    res = subprocess.run(
        [sys.executable, "-c", f"import ast,pathlib;ast.parse(pathlib.Path({str(SERVER)!r}).read_text())"],
        capture_output=True,
        text=True,
    )
    if res.returncode != 0:
        bad("server.py: синтаксис", res.stderr.strip()[:200])
        return
    ok("server.py: синтаксис")
    text = SERVER.read_text(encoding="utf-8")
    for marker in (
        "fx_spec", "emotion", "CHUNK_CHARS", "announce_playback", "setproctitle",
        "SUBSTATE", "hide_sub_state", "owner_hit", "sub_host", "sub_voice", "sub_char",
        "sub_char = str(req.get(\"sub_char\")", '"sub_char": sub_char',
        'sub_char_priority = bool(req.get("sub_char_priority"))',
        '"sub_char_priority": sub_char_priority',
        '"char_priority": bool(sub.get("sub_char_priority", False))',
        "window_focused", "audio_mode", '"focused": focused',
        # Канал гасится только когда в очереди нет других фрагментов — без таймеров.
        "def sub_has_queued",
        'if item.get("sub") and not sub_has_queued(item.get("sid", "")):',
        '''                    if stopped_sub:
                        hide_sub_state(stop_sid)''',
    ):
        if marker in text:
            ok(f"server: «{marker}»")
        else:
            bad(f"server: нет «{marker}»")
    for gone in ("_socket_alive", "stop_players", "players: list"):
        if gone in text:
            bad(f"server: вернулся удалённый код «{gone}»")
        else:
            ok(f"server: удалено «{gone}»")


def check_send() -> None:
    """Мост env→JSON: без этих полей сервер не узнает, что фраза субагентская."""
    if not SEND.exists():
        bad("нет send.py")
        return
    text = SEND.read_text(encoding="utf-8")
    res = subprocess.run([sys.executable, "-m", "py_compile", str(SEND)], capture_output=True, text=True)
    if res.returncode != 0:
        bad("send.py: синтаксис", res.stderr.strip()[:200])
    else:
        ok("send.py: синтаксис")
    for marker in (
        "X2AI_TTS_SUB", "X2AI_TTS_SUB_HOST", "X2AI_TTS_SUB_VOICE", "X2AI_TTS_SUB_CHAR",
        "X2AI_TTS_SUB_CHAR_PRIORITY", '"sub_char_priority"',
        "X2AI_TTS_AUDIO_MODE", "X2AI_TTS_FOCUSED", "audio_mode", "focused",
    ):
        if marker in text:
            ok(f"send.py: «{marker}»")
        else:
            bad(f"send.py: нет «{marker}»")


def get(path: str) -> dict | None:
    try:
        with urllib.request.urlopen(f"{BRIDGE}{path}", timeout=4) as resp:
            return json.loads(resp.read().decode())
    except Exception:
        return None


def post(path: str, payload: dict) -> dict | None:
    try:
        req = urllib.request.Request(
            f"{BRIDGE}{path}",
            data=json.dumps(payload).encode(),
            headers={"Content-Type": "application/json"},
        )
        with urllib.request.urlopen(req, timeout=8) as resp:
            return json.loads(resp.read().decode())
    except Exception:
        return None


def check_bridge() -> None:
    state = get("/state")
    if state is None:
        bad("мост не отвечает на /state (приложение запущено?)")
        return
    ok("мост: /state")
    if "speaking" not in state:
        bad("мост: в /state нет speaking")

    speech = get("/speech")
    if speech is None:
        bad("мост: /speech не отвечает")
    else:
        ok("мост: /speech")
        for key in ("mode", "speed", "quiet", "reason"):
            if key not in speech:
                bad(f"мост: в /speech нет {key}")
        modes = speech.get("reason", {}).get("mode")
        if modes not in ("off", "brief", "full"):
            bad("мост: неверный режим рассуждений", str(modes))

    user = get("/user")
    if user is None:
        bad("мост: /user не отвечает")
    else:
        ok("мост: /user")

    models = get("/models")
    if models is None:
        bad("мост: /models не отвечает")
    else:
        ok(f"мост: /models ({len(models.get('models') or [])} шт.)")


def check_psychoscript() -> None:
    """Psychoscript-оболочка: манифест, ESM-обёртка, мост embed -> хост."""
    if not MANIFEST.exists():
        bad("нет plugin.toml")
    else:
        text = MANIFEST.read_text(encoding="utf-8")
        for marker in (
            'id = "x2ai-avatar"',
            'contract = "1.15"',
            'capabilities = ["embeds", "network"]',
            'x2ai-avatar-local-storage',
        ):
            if marker in text:
                ok(f"plugin.toml: «{marker}»")
            else:
                bad(f"plugin.toml: нет «{marker}»")
    if not PACKAGE.exists():
        bad("нет package.json")
    else:
        try:
            pkg = json.loads(PACKAGE.read_text(encoding="utf-8"))
        except Exception as exc:
            bad("package.json: не JSON", str(exc)[:160])
        else:
            if pkg.get("type") == "module" and pkg.get("exports", {}).get("./gui-experimental") == "./plugin.toml":
                ok("package.json: ESM + экспорт ./gui-experimental")
            else:
                bad("package.json: нет type=module / exports ./gui-experimental -> ./plugin.toml")
    if not INIT.exists():
        bad("нет init.js")
    else:
        text = INIT.read_text(encoding="utf-8")
        for marker in (
            'plugin.defineWindow',
            'Embeds.CreateAsync',
            'Embeds.PostMessage',
            'Embeds.EvalAsync',
            'Embeds.Message.Connect',
            'Http.FetchAsync',
            'window.__opencodeBridge',
            'handleMessage',
            'handleFetch',
            'handleStorage',
            'sendInit',
            'ui.embed',
            '"window.overlay"',
            'x2ai-avatar-local-storage',
        ):
            if marker in text:
                ok(f"init.js: «{marker}»")
            else:
                bad(f"init.js: нет «{marker}»")
        for gone in ("47999", 'dbg("host-start"'):
            if gone in text:
                bad(f"init.js: осталась отладка «{gone}»")
    if not EMBED_BUNDLE.exists():
        bad("нет embed-bundle.js — запусти python3 tools/build.py")
    else:
        text = EMBED_BUNDLE.read_text(encoding="utf-8", errors="replace")
        if text.startswith("module.exports = ") and len(text) > 100000:
            ok(f"embed-bundle.js: {len(text) // 1024} КБ")
        else:
            bad("embed-bundle.js: неожиданное содержимое — запусти python3 tools/build.py")


def check_deploy() -> None:
    """Сверяет живые копии с репозиторием: «задеплоено» без проверки байт врёт."""
    home = Path.home()
    live_avatar = home / ".config/opencode/plugins/x2ai-avatar"
    pairs = [
        (PLUGIN, live_avatar / "gui-experimental.cjs"),
        (EMBED_BUNDLE, live_avatar / "embed-bundle.js"),
        (INIT, live_avatar / "init.js"),
        (MANIFEST, live_avatar / "plugin.toml"),
        (PACKAGE, live_avatar / "package.json"),
        (TTS, home / ".config/opencode/plugins/x2ai-tts-done.js"),
        (SERVER, home / ".config/opencode/x2ai-teratts/server.py"),
        (SEND, home / ".config/opencode/x2ai-teratts/send.py"),
    ]
    for src, dst in pairs:
        if not dst.exists():
            bad(f"не задеплоено: {dst}")
        elif dst.read_bytes() != src.read_bytes():
            bad(f"устарело: {dst.name} — скопируй {src.relative_to(ROOT)}")
        else:
            ok(f"задеплоено: {dst.name}")
    # Кадры паков окно грузит с моста из живой копии — сверяем и её.
    packs = ROOT / "plugins" / "x2ai-avatar" / "packs"
    live = home / ".config/opencode/plugins/x2ai-avatar/packs"
    for src in sorted(packs.glob("*.json")):
        dst = live / src.name
        if not dst.exists() or dst.read_bytes() != src.read_bytes():
            bad(f"устарело: packs/{src.name} — скопируй plugins/x2ai-avatar/packs")
    if not problems:
        ok(f"паки задеплоены ({len(list(packs.glob('*.json')))} файлов)")


def check_talk_plan() -> None:
    """Партитура рта — чистая логика, у неё есть свой тест."""
    test = ROOT / "tools" / "test_talk_plan.js"
    if not test.exists():
        bad("нет tools/test_talk_plan.js")
        return
    res = subprocess.run(["node", str(test)], capture_output=True, text=True)
    if res.returncode != 0:
        bad("test_talk_plan.js", (res.stdout + res.stderr).strip()[-200:])
    else:
        ok("артикуляция: тест talk-plan")


def main() -> int:
    check_syntax()
    check_psychoscript()
    check_bundle_markers()
    check_sprites()
    check_lines()
    check_tts_markers()
    check_server()
    check_send()
    check_deploy()
    check_talk_plan()
    check_bridge()

    print(f"Пройдено: {len(passed)}")
    for name in passed:
        print(f"  ok  {name}")
    if problems:
        print(f"\nПровалено: {len(problems)}")
        for name in problems:
            print(f"  !!  {name}")
        return 1
    print("\nВсё в порядке.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
