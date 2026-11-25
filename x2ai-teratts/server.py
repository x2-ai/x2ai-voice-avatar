#!/usr/bin/env python3
"""x2ai-teratts — постоянный локальный TTS-сервер (TeraTTSv2, ONNX, CPU).

Слушает unix-сокет, принимает JSON-строки вида
    {"text": "Привет", "voice": "ru_f1", "duration_scale": 1.0}
синтезирует wav и проигрывает его: afplay на macOS, paplay/aplay/ffplay на Linux.
Модель грузится один раз,
поэтому озвучка стартует почти сразу; по простою сервер сам выходит.

Переменные окружения:
    TERATTS_DIR    каталог модели (по умолчанию ~/.config/opencode/teratts-model)
    TERATTS_SOCK   unix-сокет (по умолчанию /tmp/x2ai-teratts.sock)
    TERATTS_VOICE  голос (ru_f1, ru_f2, ru_m1, ru_m5; по умолчанию ru_f1)
    TERATTS_ACCENT dictionary|full (по умолчанию dictionary)
    TERATTS_IDLE   секунд простоя до выхода (по умолчанию 600)
"""
from __future__ import annotations

import json

import numpy as np
import os
import re
import queue
import shutil
import socket
import subprocess
import sys
import threading
import time
import traceback
from pathlib import Path

# Имя в мониторе системы: иначе там висит «Python».
try:
    import setproctitle

    setproctitle.setproctitle("x2ai-voice")
except Exception:
    pass

HOME = Path.home()
ROOT = Path(os.environ.get("TERATTS_DIR", HOME / ".config/opencode/teratts-model"))
SOCK = Path(os.environ.get("TERATTS_SOCK", "/tmp/x2ai-teratts.sock"))
LOG = Path(os.environ.get("TERATTS_LOG", HOME / ".config/opencode/x2ai-teratts.log"))
STATE = Path(os.environ.get("TERATTS_STATE", HOME / ".config/opencode/x2ai-teratts.state"))
# Спрайт субагента живёт в отдельном канале: общий STATE основной чат
# перезаписывает своими рассуждениями каждую секунду.
SUBSTATE = Path(os.environ.get("TERATTS_SUB_STATE", HOME / ".config/opencode/x2ai-subagent.state"))
# Фокус окон пишет GUI-плагин; сервер читает его перед проигрыванием, чтобы
# режим «только в активном окне» работал и для фраз, уже стоящих в очереди.
FOCUS = Path(os.environ.get("TERATTS_FOCUS", HOME / ".config/opencode/x2ai-window-focus.json"))
VOICE = os.environ.get("TERATTS_VOICE", "ru_f1")
_VFILE = HOME / ".config/opencode/teratts-voice.txt"
try:
    if _VFILE.exists():
        VOICE = _VFILE.read_text(encoding="utf-8").strip() or VOICE
except Exception:
    pass
ACCENT = os.environ.get("TERATTS_ACCENT", "dictionary")
IDLE = float(os.environ.get("TERATTS_IDLE", "600"))
# Режим «синтез по требованию»: сервер гасится сразу после проигрывания фразы.
ONESHOT = os.environ.get("X2AI_TTS_ONESHOT") == "1"


def log(*args: object) -> None:
    try:
        line = time.strftime("%Y-%m-%dT%H:%M:%S") + " " + " ".join(str(a) for a in args)
        with LOG.open("a", encoding="utf-8") as fh:
            fh.write(line + "\n")
    except Exception:
        pass


TARGET_DB = float(os.environ.get("TERATTS_RMS_DB", "-15"))
MAX_GAIN = float(os.environ.get("TERATTS_MAX_GAIN", "8"))
LIMIT_THR = float(os.environ.get("TERATTS_LIMIT", "0.97"))


def _limit(y, thr: float, block: int):
    """Мягкий лимитер: режет только пики, громкость фразы не трогает."""
    a = np.abs(y)
    if a.size == 0 or a.max() <= thr:
        return y
    blocks = -(-a.size // block)
    padded = np.pad(a, (0, blocks * block - a.size), mode="edge")
    peaks = padded.reshape(blocks, block).max(axis=1)
    gains = np.minimum(1.0, thr / np.maximum(peaks, 1e-6))
    g = np.repeat(gains, block)[: a.size]
    # сгладить ступеньки на границах блоков, чтобы не было щелчков
    k = max(1, block // 4)
    g = np.convolve(g, np.ones(k, dtype=np.float32) / k, mode="same")
    g = np.minimum(g, np.repeat(gains, block)[: a.size])
    return y * g


def loudify(audio):
    """Выровнять громкость фразы: RMS к цели, пики — лимитером."""
    if audio.size == 0:
        return audio
    target = 10 ** (TARGET_DB / 20.0)
    y = np.asarray(audio, dtype=np.float32)
    block = max(64, int(0.010 * 44100))
    for _ in range(3):
        rms = float(np.sqrt(np.mean(np.square(y))))
        if rms < 1e-6:
            return y
        gain = min(target / rms, MAX_GAIN)
        if abs(gain - 1.0) < 0.03:
            break
        y = _limit(y * gain, LIMIT_THR, block)
    return np.clip(y, -0.999, 0.999)


SR = 44100.0

# Характерные голоса поверх четырёх базовых: робот, демон, пришелец, кот,
# пингвин, призрак. Базовый голос даёт артикуляцию, FX — характер.
FX = {
    "fx_robot": {"base": "ru_m1", "ring": 55.0, "mix": 0.55, "bits": 7},
    "fx_demon": {"base": "ru_m5", "pitch": 0.80, "drive": 0.45, "reverb": 0.30},
    # Демонесса: женская артикуляция, но низко и с хрипотцой.
    "fx_demoness": {"base": "ru_f2", "pitch": 0.84, "vibrato": (5.5, 0.015), "drive": 0.62, "reverb": 0.30},
    "fx_alien": {"base": "ru_f2", "pitch": 1.16, "vibrato": (5.0, 0.030)},
    "fx_cat": {"base": "ru_f1", "pitch": 1.34},
    "fx_penguin": {"base": "ru_m1", "pitch": 1.55, "vibrato": (7.0, 0.020)},
    "fx_ghost": {"base": "ru_f2", "pitch": 0.96, "reverb": 0.55},
    # Аниме-пак: девять ролей на четырёх базовых голосах.
    "x2ai_tsundere": {"base": "ru_f2", "pitch": 1.08},
    "x2ai_sakura": {"base": "ru_f1", "pitch": 1.12},
    "x2ai_neko": {"base": "ru_f1", "pitch": 1.20},
    "x2ai_gakusei": {"base": "ru_f2", "pitch": 1.00},
    "x2ai_senpai": {"base": "ru_m1", "pitch": 1.02},
    "x2ai_samurai": {"base": "ru_m5", "pitch": 0.90},
    "x2ai_mahou": {"base": "ru_f1", "pitch": 1.15},
    "x2ai_onime": {"base": "ru_f2", "pitch": 0.90},
    "x2ai_ninja": {"base": "ru_m1", "pitch": 0.94},
}


def _resample(y, k: float):
    """Скорость и высота вместе: k > 1 — выше и короче."""
    if abs(k - 1.0) < 1e-3:
        return y
    n = max(1, int(len(y) / k))
    idx = np.linspace(0, len(y) - 1, n)
    return np.interp(idx, np.arange(len(y)), y).astype(np.float32)


def _vibrato(y, freq: float, depth: float):
    n = len(y)
    t = np.arange(n) / SR
    rate = 1.0 + depth * np.sin(2 * np.pi * freq * t)
    pos = np.cumsum(rate)
    pos = pos / pos[-1] * (n - 1)
    return np.interp(pos, np.arange(n), y).astype(np.float32)


def _reverb(y, amount: float):
    out = y.astype(np.float32).copy()
    for delay, gain in ((0.07, 0.45), (0.13, 0.30), (0.21, 0.18)):
        d = int(delay * SR)
        if d >= len(y):
            continue
        out[d:] += y[:-d] * (gain * amount)
    return out


def _eq(y, points):
    """Быстрый эквалайзер по FFT: points = [(частота, дБ, ширина в октавах)].

    Нужен для тембра (гнусавость), а не для громкости: пики и провалы
    задаются мягкими гауссианами по log2(f/f0), поэтому без щелчков.
    """
    n = len(y)
    if n < 8 or not points:
        return y
    spec = np.fft.rfft(y)
    freqs = np.fft.rfftfreq(n, 1.0 / SR)
    gain = np.ones_like(freqs)
    for f0, db, width in points:
        if f0 <= 0 or abs(db) < 0.05:
            continue
        mask = np.log2(np.maximum(freqs, 1.0) / f0) / max(width, 0.05)
        gain *= 10 ** (db * np.exp(-0.5 * mask * mask) / 20.0)
    return np.fft.irfft(spec * gain, n=n).astype(np.float32)


# Носовой тембр поверх базового голоса: узкий подъём «в нос» около 1.2 кГц
# и провал в 650 Гц. Низ и верх не срезаем — иначе звук становится
# «телефонным»; гнусавость держится на резонансе, а не на полосе.
NASAL = {
    "ru_m5": [(1200.0, 7.5, 0.45), (2800.0, 2.0, 0.6), (650.0, -2.5, 0.8)],
    # Смешанный голос Гопника (ru_m5 + ru_m1 + ru_f2) гнусавит так же, как
    # оригинал: NASAL привязан к имени стиля, а не к тембру.
    "x2ai_gopnik": [(1200.0, 7.5, 0.45), (2800.0, 2.0, 0.6), (650.0, -2.5, 0.8)],
    # Нарик: «заложенный нос» шире и ниже (900 Гц), верх приглушён — вместе
    # с медленным vibrato из RASP даёт вязкую, сонную подачу.
    "x2ai_narik": [(800.0, 10.0, 0.8), (2300.0, 5.0, 1.0), (4000.0, -4.0, 1.2)],
}


def _saturate(y, drive: float):
    """Мягкое ограничение: шершавая кромка голоса без потери разборчивости."""
    g = 1.0 + 6.0 * float(drive)
    shaped = np.tanh(y * g) / np.tanh(g)
    return (0.65 * shaped + 0.35 * y).astype(np.float32)


def _rasp(y, spec: dict):
    if "pitch" in spec:
        y = _resample(y, spec["pitch"])
    if "vibrato" in spec:
        y = _vibrato(y, *spec["vibrato"])
    if "drive" in spec:
        y = _saturate(y, spec["drive"])
    return _eq(y, spec.get("eq") or [])


# Хриплый тембр поверх смешанного голоса: сатурация даёт «прокуренную»
# шершавость, провал в 3.2 кГц снимает резкость, подъём в 190 Гц — грудной низ.
# Ключ — имя стиля, поэтому обычные голоса движка это не задевает.
RASP = {
    "x2ai_ment": {
        "pitch": 0.92,
        "drive": 0.55,
        "eq": [(190.0, 4.0, 0.9), (3200.0, -2.5, 1.0), (7600.0, -2.0, 1.2)],
    },
    # Алкаш: тот же хрип, но тише сатурация и медленное «качание» (vibrato
    # 4.5 Гц, глубина 1.2 %) — так речь плывёт, как у поддатого.
    "x2ai_alkash": {
        "pitch": 0.96,
        "vibrato": (4.5, 0.012),
        "drive": 0.38,
        "eq": [(210.0, 2.5, 1.0), (1100.0, 1.5, 0.8), (3400.0, -2.0, 1.1)],
    },
    # подъём низов и срез верхов; без vibrato, речь стоит как стена.
    # Браток: грубый и быковатый — ниже, с сильной сатурацией («рвёт» голос),
    # грудной подъём в 170 Гц и срез верхов, чтобы звучало глухо и с вызовом.
    "x2ai_bratok": {
        "pitch": 0.90,
        "drive": 0.72,
        "eq": [(170.0, 5.5, 0.9), (950.0, 2.0, 0.8), (2900.0, -3.0, 1.0), (6500.0, -2.5, 1.2)],
    },
    # Бабка: голос выше и дребезжит — лёгкое vibrato плюс подъём середины,
    # верхи срезаны, чтобы звучало по-старушечьи, а не пискляво.
    "x2ai_babka": {
        # Сварливая старуха: ниже и с дребезгом, а не звонкая девочка.
        "pitch": 0.93,
        "vibrato": (5.8, 0.017),
        "drive": 0.38,
        "eq": [(330.0, 4.0, 0.9), (1150.0, 2.5, 0.8), (2600.0, -2.5, 1.0), (5200.0, -4.5, 1.2)],
    },
    # Сосочка: высокий игривый голос — подъём 3 кГц для «улыбки» в тембре,
    # низ подрезан, чтобы звучало легко и кокетливо.
    "x2ai_sosochka": {
        "pitch": 1.07,
        "drive": 0.18,
        "eq": [(400.0, -2.0, 0.8), (3000.0, 3.0, 0.9), (6000.0, 1.0, 1.2)],
    },
    # Тёлочка: совсем юный звонкий тембр — подъём выше, чем у Сосочки,
    # низ убран, верх подчёркнут для «гламурной» подачи.
    "x2ai_telochka": {
        "pitch": 1.08,
        "drive": 0.15,
        "eq": [(350.0, -2.0, 0.8), (3200.0, 3.5, 0.9), (6500.0, 1.5, 1.2)],
    },
    # Нарик: вязкий «наркоманский» тембр — заметно ниже, тяжёлое медленное
    # качание (2 Гц, 2.8 %), сильная сатурация для шершавой кромки, верх
    # приглушён, будто говорит в нос и с сухим ртом.
    "x2ai_narik": {
        "pitch": 0.87,
        "vibrato": (1.7, 0.040),
        "drive": 0.62,
        "eq": [(180.0, 5.0, 1.0), (650.0, 3.0, 0.9), (1500.0, -3.5, 1.0), (4200.0, -6.0, 1.3)],
    },
    # Новый русский: гладкий, чуть выше и звонче обычного — «дорогой» тембр
    # с подчёркнутой серединой, без хрипа.
    "x2ai_novyi_russkiy": {
        "pitch": 1.02,
        "drive": 0.28,
        "eq": [(300.0, 2.0, 0.9), (2600.0, 2.5, 0.9), (5500.0, 1.0, 1.2)],
    },
    # будто голос сел от угольной пыли.
}



# Длинный текст модель читает сжато (предиктор длительности насыщается),
# поэтому режем на куски по границам предложений и склеиваем с паузами.
CHUNK_CHARS = int(os.environ.get("X2AI_TTS_CHUNK") or 240)
CHUNK_GAP = 0.22


def split_chunks(text: str, limit: int = CHUNK_CHARS) -> list:
    if len(text) <= limit:
        return [text]
    parts, cur = [], ""
    for piece in re.split(r"(?<=[.!?…])\s+", text):
        if not piece:
            continue
        if len(piece) > limit:
            for i in range(0, len(piece), limit):
                parts.append(piece[i:i + limit])
            cur = ""
            continue
        if len(cur) + len(piece) + 1 <= limit:
            cur = (cur + " " + piece).strip()
        else:
            if cur:
                parts.append(cur)
            cur = piece
    if cur:
        parts.append(cur)
    return parts


# Ударения, которые нужны только в одной фразе: «здорОво» (приветствие), а не
# «здОрово» (хорошо). Глобальный словарь трогать нельзя — там слово верное.
LOCAL_STRESS = {
    "здорово, брат": {"здорово": "здор+ово"},
}

# Ударения, которые зависят от голоса: у Братка «малАя» (обращение), в других
# местах движок читает «мАлая». Действует только на время синтеза его реплик.
VOICE_STRESS = {
    "x2ai_bratok": {
        "малая": "мал+ая",
        "внатуре": "внат+уре",
        "натуре": "нат+уре",
        "втрамбую": "втрамб+ую",
    },
    "x2ai_narik": {
        "бутор": "б+утор",
    },
    "x2ai_sosochka": {
        "сосочка": "с+осочка",
    },
    # Призрак: движок ставит «исчЕзаю» и «тАю» неверно только в его манере.
    "fx_ghost": {
        "исчезаю": "исчез+аю",
        "таю": "т+аю",
    },
}

# Ё-слова: движок схлопывает «ё» в «е» и ставит ударение по своей модели
# («тЕлочка»). Возврат ё делается через yo_words движка, а не через accents:
# в accents переносится только позиция «+», буква остаётся «е».
VOICE_YO = {
    "x2ai_telochka": {
        "телочка": "тёлочка",
    },
}


def _word_in(word: str, low: str) -> bool:
    """Слово целиком, а не подстрокой: «таю» не должно срабатывать в «читаю»."""
    return re.search(r"(?<![а-яa-z])" + re.escape(word) + r"(?![а-яa-z])", low) is not None


def patch_local_stress(tts, text: str, voice: str = "") -> dict:
    """Временно кладёт ударения из LOCAL_STRESS и VOICE_STRESS в словарь движка."""
    accentizer = getattr(tts, "accentizer", None)
    accents = getattr(accentizer, "accents", None)
    if not isinstance(accents, dict):
        return {}
    low = (text or "").lower().replace("ё", "е")
    patch = {}
    for phrase, words in LOCAL_STRESS.items():
        if phrase in low:
            patch.update(words)
    words_for_voice = VOICE_STRESS.get(str(voice or "").replace("px_", ""), {})
    for word, stressed in words_for_voice.items():
        if _word_in(word, low):
            patch[word] = stressed
    yo_patch = {}
    yo_words = getattr(accentizer, "yo_words", None)
    for word, fixed in VOICE_YO.get(str(voice or "").replace("px_", ""), {}).items():
        if _word_in(word, low):
            yo_patch[word] = fixed
    if not patch and not yo_patch:
        return {}
    saved = {
        "accents": {w: accents.get(w) for w in patch},
        "yo": {},
    }
    accents.update(patch)
    if yo_patch and isinstance(yo_words, dict):
        saved["yo"] = {w: yo_words.get(w) for w in yo_patch}
        yo_words.update(yo_patch)
    return saved


def restore_local_stress(tts, saved: dict) -> None:
    if not saved:
        return
    accentizer = getattr(tts, "accentizer", None)
    for name, key in (("accents", "accents"), ("yo_words", "yo")):
        table = getattr(accentizer, name, None)
        patch = saved.get(key) or {}
        if not isinstance(table, dict) or not patch:
            continue
        for word, old in patch.items():
            if old is None:
                table.pop(word, None)
            else:
                table[word] = old


def synth(tts, text: str, voice: str, scale: float):
    import teratts

    # Теги языка нужны каждому куску, иначе модель ругается.
    tag = "ru"
    body = text
    m = re.match(r"^<(ru|en)>(.*)</\1>$", text, re.S)
    if m:
        tag, body = m.group(1), m.group(2)
    chunks = [f"<{tag}>{c}</{tag}>" for c in split_chunks(body)]
    saved = patch_local_stress(tts, body, voice)
    try:
        if len(chunks) == 1:
            return teratts.generate_speech(tts, chunks[0], voice, duration_scale=scale)
        gap = np.zeros(int(CHUNK_GAP * float(teratts.SAMPLE_RATE)), dtype=np.float32)
        out = []
        for idx, chunk in enumerate(chunks):
            audio = teratts.generate_speech(tts, chunk, voice, duration_scale=scale)
            out.append(np.asarray(audio, dtype=np.float32).reshape(-1))
            if idx != len(chunks) - 1:
                out.append(gap)
        return np.concatenate(out)
    finally:
        restore_local_stress(tts, saved)


def fx_spec(voice: str, emotion: str | None = None) -> dict | None:
    """Параметры обработки голоса с поправкой на настроение.

    up — успех: чуть выше и живее; down — ошибка: ниже, медленнее, с хрипотцой.
    """
    spec = FX.get(voice)
    if not spec:
        return None
    spec = dict(spec)
    if emotion == "up":
        spec["pitch"] = float(spec.get("pitch", 1.0)) * 1.06
        spec["reverb"] = float(spec.get("reverb", 0.0)) * 0.9
    elif emotion == "think":
        spec["pitch"] = float(spec.get("pitch", 1.0)) * 0.96
        spec["reverb"] = max(float(spec.get("reverb", 0.0)), 0.22)
        spec["drive"] = min(0.5, float(spec.get("drive", 0.0)) * 0.6)
    elif emotion == "down":
        spec["pitch"] = float(spec.get("pitch", 1.0)) * 0.92
        spec["drive"] = min(1.0, float(spec.get("drive", 0.0)) + 0.06)
        spec["reverb"] = float(spec.get("reverb", 0.0)) * 1.1
    return spec


def apply_fx(voice: str, audio, emotion: str | None = None):
    """Прогоняет базовый голос через характерную обработку."""
    y = np.asarray(audio, dtype=np.float32)
    if y.size == 0:
        return y
    spec = fx_spec(voice, emotion)
    if not spec:
        rasp = RASP.get(voice)
        if rasp:
            y = _rasp(y, rasp)
            peak = float(np.max(np.abs(y))) or 1.0
            y = (y / peak * 0.95).astype(np.float32)
        nasal = NASAL.get(voice)
        return _eq(y, nasal) if nasal else y
    if "pitch" in spec:
        y = _resample(y, spec["pitch"])
    if "vibrato" in spec:
        y = _vibrato(y, *spec["vibrato"])
    if "ring" in spec:
        t = np.arange(len(y)) / SR
        carrier = np.sin(2 * np.pi * spec["ring"] * t).astype(np.float32)
        mix = spec.get("mix", 0.5)
        y = y * (1 - mix) + y * carrier * mix
    if "bits" in spec:
        q = 2 ** spec["bits"]
        y = np.round(y * q) / q
    if "drive" in spec:
        g = 1.0 + 6.0 * spec["drive"]
        y = np.tanh(y * g) / np.tanh(g)
    if "reverb" in spec:
        y = _reverb(y, spec["reverb"])
    peak = float(np.max(np.abs(y))) or 1.0
    return (y / peak * 0.9).astype(np.float32)


def resolve_voice(voice: str) -> str:
    spec = FX.get(voice)
    return spec["base"] if spec else voice


LOCK = Path("/tmp/x2ai-teratts.lock")


def pick_player() -> list[str] | None:
    """Чем играть wav: на macOS afplay, на Linux — первый доступный плеер."""
    if sys.platform == "darwin":
        return ["afplay"] if shutil.which("afplay") else None
    for cmd in (
        ["paplay"],
        ["aplay", "-q"],
        ["ffplay", "-nodisp", "-autoexit", "-loglevel", "quiet"],
        ["play", "-q"],
    ):
        if shutil.which(cmd[0]):
            return cmd
    return None


PLAYER = pick_player()


def main() -> int:
    # Один сервер на сокет: файловая блокировка атомарна и не даёт гонки
    # при одновременном запуске из нескольких запросов озвучки.
    lock_handle = open(LOCK, "w")
    try:
        import fcntl

        fcntl.flock(lock_handle, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except OSError:
        log("already running, exit")
        return 0

    # Сокет занимаем сразу: пока грузится модель, второй запуск уже
    # не сможет занять тот же сокет и выйдет, не съев ещё 800 МБ.
    try:
        SOCK.unlink()
    except FileNotFoundError:
        pass
    srv = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)
    try:
        srv.bind(str(SOCK))
    except OSError:
        log("socket busy, exit")
        return 0
    srv.listen(8)
    srv.settimeout(IDLE)

    # Сокет могли удалить снаружи (чистильщик /tmp, ручной rm, старый клиент):
    # процесс жив, но недоступен, и молча держит блокировку — новые запросы
    # получают «already running» и теряются. Уходим, следующий запрос
    # поднимет сервер заново.
    def socket_watchdog() -> None:
        while True:
            time.sleep(5)
            if not SOCK.exists():
                log("socket vanished, exit")
                os._exit(0)

    threading.Thread(target=socket_watchdog, daemon=True).start()

    sys.path.insert(0, str(ROOT))
    import teratts  # noqa: PLC0415

    started = time.time()
    tts = teratts.load_model(
        ROOT,
        model="distilled",
        provider="CPUExecutionProvider",
        # Не отдаём движку все 16 потоков: иначе синтез занимает все ядра
        # и ноут встаёт. 4 потоков хватает с запасом.
        threads=int(os.environ.get("X2AI_TTS_THREADS") or 4),
        russian_stress=True,
        ruaccent_mode=ACCENT,
    )
    log(f"loaded in {time.time() - started:.1f}s voice={VOICE} accent={ACCENT}")
    # Словарь ударений местами ошибается: «горе» → «гор+е», «милок» → «м+илок»,
    # а «чепуш» в нём отсутствует. Правим словарь на месте, до первого синтеза:
    # формат движка — «+» перед ударной гласной. Текст в пузыре при этом
    # остаётся обычным, плюсы живут только внутри движка.
    STRESS_FIX = {
        "горе": "г+оре",
        "милок": "мил+ок",
        "чепуш": "ч+епуш",
        "потом": "пот+ом",
        "сосочка": "с+осочка",
        "нарик": "н+арик",
        # «то» всегда под ударением: без этого «то есть» звучало «тоЕсть».
        "то": "т+о",
        # «готов» движок читает «гОтов», а нужно «готОв».
        "готов": "гот+ов",
    }
    try:
        accents = getattr(getattr(tts, "accentizer", None), "accents", None)
        if isinstance(accents, dict):
            accents.update(STRESS_FIX)
            log("stress fix:", " ".join(f"{w}->{v}" for w, v in STRESS_FIX.items()))
    except Exception as exc:
        log("stress fix failed:", exc)


    # Очередь воспроизведения: разные чаты не перебивают друг друга,
    # а ждут своей очереди. Ответы важнее реплик ожидания.
    play_q: "queue.Queue[dict]" = queue.Queue(maxsize=6)
    current: dict = {"proc": None}

    def window_focused(sid: str) -> bool:
        """Фокус окна по файлу GUI; нет записи — не глушим."""
        if not sid:
            return True
        try:
            rec = json.loads(FOCUS.read_text(encoding="utf-8") or "{}")
        except Exception:
            return True
        if not isinstance(rec, dict) or not isinstance(rec.get(sid), bool):
            return True
        if not rec[sid]:
            return False
        stamps = rec.get("at")
        at = float((stamps or {}).get(sid) or 0) if isinstance(stamps, dict) else 0
        return not at or time.time() * 1000 - at < 15000

    def player_worker() -> None:
        while True:
            item = play_q.get()
            if item is None:
                return
            wav = item["wav"]
            # Фокус мог уйти, пока фраза стояла в очереди: режим «только в
            # активном окне» она уже не должна звучать.
            if item.get("audio_mode") == "active":
                host = item.get("sub_host") or item.get("sid", "")
                # Запрос несёт фокус, зафиксированный в момент речи; файл —
                # только запасной источник, если поле не пришло.
                focused = item.get("focused")
                if focused is None:
                    focused = window_focused(host)
                if not focused:
                    log(f"skip: window not focused {host}")
                    try:
                        wav.unlink()
                    except OSError:
                        pass
                    continue
            if not PLAYER:
                log("no audio player: install alsa-utils or pulseaudio-utils")
                try:
                    wav.unlink()
                except OSError:
                    pass
                continue
            try:
                proc = subprocess.Popen(
                    [*PLAYER, str(wav)],
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                )
            except Exception as exc:  # noqa: BLE001
                log(f"play error {exc}")
                continue
            current["proc"] = proc
            current["item"] = item
            announce_playback(
                item["audio_s"],
                item.get("sid", ""),
                item.get("kind", ""),
                item.get("text", ""),
                item,
            )
            proc.wait()
            if item.get("sub") and not sub_has_queued(item.get("sid", "")):
                hide_sub_state(item.get("sid", ""))
            current["proc"] = None
            current["item"] = None
            try:
                wav.unlink()
            except OSError:
                pass
            if ONESHOT and play_q.empty():
                try:
                    SOCK.unlink()
                except OSError:
                    pass
                os._exit(0)

    threading.Thread(target=player_worker, daemon=True).start()

    def write_sub_state(rec: dict) -> None:
        """Отдельный канал спрайта субагента."""
        try:
            SUBSTATE.write_text(json.dumps(rec), encoding="utf-8")
        except Exception as exc:
            log(f"sub state write failed: {exc}")

    def hide_sub_state(sid: str = "") -> None:
        """Погасить канал субагента после конца/стопа его звука."""
        try:
            cur = json.loads(SUBSTATE.read_text(encoding="utf-8") or "{}")
        except Exception:
            return
        if not isinstance(cur, dict) or not cur:
            return
        if sid and cur.get("sid") != sid and cur.get("host") != sid:
            return
        cur.update({"speaking": False, "ms": 0, "at": 0})
        write_sub_state(cur)

    def sub_has_queued(sid: str) -> bool:
        """Есть ли в очереди ещё фрагменты этого же субагента.

        Никаких таймеров: канал живёт ровно до конца последнего фрагмента,
        поэтому скорость озвучки и длина пауз значения не имеют.
        """
        with play_q.mutex:
            return any(i.get("sub") and i.get("sid") == sid for i in play_q.queue)

    def owner_hit(item: dict, stop_sid: str) -> bool:
        """Стоп по sid окна должен глушить и его субагентов."""
        return (
            not stop_sid
            or item.get("sid") == stop_sid
            or (bool(item.get("sub")) and item.get("sub_host") == stop_sid)
        )

    def announce_playback(
        audio_s: float, sid: str = "", kind: str = "", text: str = "", item=None
    ) -> None:
        """Сообщить персонажу в окне, что звук пошёл: файл читает GUI-плагин.

        sid нужен, чтобы губами двигал только тот чат, чья это озвучка.
        Для субагента канал пишется ТОЛЬКО здесь — в момент реального старта
        проигрывания и с настоящей длительностью audio_s. Плагин больше не
        пишет его на этапе постановки в очередь: оттуда спрайт убегал от звука.
        """
        sub = item or {}
        state = {
            "speaking": True,
            "ms": int(audio_s * 1000),
            "at": time.time(),
            "sid": sid,
            "kind": kind,
            "text": text[:4000],
        }
        try:
            STATE.write_text(json.dumps(state), encoding="utf-8")
        except Exception as exc:
            log(f"state write failed: {exc}")
        if sub.get("sub"):
            write_sub_state(
                {
                    "speaking": True,
                    "sid": sid,
                    "host": sub.get("sub_host", ""),
                    "voice": sub.get("sub_voice", ""),
                    "char": sub.get("sub_char", ""),
                    "char_priority": bool(sub.get("sub_char_priority", False)),
                    "text": text[:4000],
                    "kind": kind,
                    "at": state["at"],
                    "ms": state["ms"],
                }
            )

    def sweep_wavs(max_age: float = 600.0) -> None:
        """Убрать старые wav, чтобы /tmp не пух."""
        now = time.time()
        for path in Path("/tmp").glob("x2ai-teratts-*.wav"):
            try:
                if now - path.stat().st_mtime > max_age:
                    path.unlink()
            except Exception:
                pass

    sweep_wavs(0)
    while True:
        try:
            conn, _ = srv.accept()
        except socket.timeout:
            log("idle timeout, exit")
            break
        with conn:
            try:
                raw = b""
                while not raw.endswith(b"\n"):
                    chunk = conn.recv(65536)
                    if not chunk:
                        break
                    raw += chunk
                req = json.loads(raw.decode("utf-8") or "{}")
                if req.get("stop"):
                    # Пустой sid — глушим всё; с sid — только этот чат.
                    stop_sid = str(req.get("sid") or "")
                    stopped = 0
                    stopped_sub = False
                    cur_item = current.get("item") or {}
                    if owner_hit(cur_item, stop_sid):
                        proc = current.get("proc")
                        if proc is not None and proc.poll() is None:
                            try:
                                proc.terminate()
                                stopped += 1
                            except Exception:
                                pass
                        if cur_item.get("sub"):
                            stopped_sub = True
                    kept = []
                    while True:
                        try:
                            it = play_q.get_nowait()
                        except queue.Empty:
                            break
                        if stop_sid and not owner_hit(it, stop_sid):
                            kept.append(it)
                            continue
                        if it.get("sub"):
                            stopped_sub = True
                        try:
                            it["wav"].unlink()
                        except OSError:
                            pass
                        stopped += 1
                    for it in kept:
                        try:
                            play_q.put_nowait(it)
                        except queue.Full:
                            try:
                                it["wav"].unlink()
                            except OSError:
                                pass
                    # STATE гасим, только если замолчал «свой» звук: стоп
                    # чужого чата не должен убирать артикуляцию у того,
                    # кто говорит прямо сейчас.
                    cur_sid = cur_item.get("sid")
                    if not stop_sid or not cur_sid or cur_sid == stop_sid:
                        try:
                            STATE.write_text(json.dumps({"speaking": False, "ms": 0, "at": 0, "sid": ""}))
                        except Exception:
                            pass
                    if stopped_sub:
                        hide_sub_state(stop_sid)
                    log(f"stop {stopped}")
                    conn.sendall(json.dumps({"ok": True, "stopped": stopped}).encode() + b"\n")
                    continue
                text = " ".join(str(req.get("text", "")).split())
                if not text:
                    conn.sendall(b'{"ok":false,"error":"empty"}\n')
                    continue
                if "<ru>" not in text and "<en>" not in text:
                    text = f"<ru>{text}</ru>"
                sid = str(req.get("sid") or "")
                voice = req.get("voice") or VOICE
                sub = bool(req.get("sub"))
                sub_host = str(req.get("sub_host") or "")
                sub_voice = str(req.get("sub_voice") or "")
                sub_char = str(req.get("sub_char") or "")
                sub_char_priority = bool(req.get("sub_char_priority"))
                audio_mode = str(req.get("audio_mode") or "")
                focused = bool(req.get("focused"))
                scale = float(req.get("duration_scale", 1.0))
                emotion = str(req.get("emotion") or "").strip() or None
                if emotion == "up":
                    scale *= 0.96
                elif emotion == "down":
                    scale *= 1.06
                elif emotion == "think":
                    scale *= 1.10
                t0 = time.time()
                audio = synth(tts, text, resolve_voice(voice), scale)
                audio = apply_fx(voice, audio, emotion)
                audio = loudify(audio)
                gen_ms = (time.time() - t0) * 1000
                wav = Path(f"/tmp/x2ai-teratts-{os.getpid()}-{int(time.time() * 1000)}.wav")
                teratts.write_wav(wav, audio)
                audio_s = len(audio) / float(teratts.SAMPLE_RATE)
                kind = str(req.get("kind") or "")
                # Рассуждения одного чата не копим: в очереди уже есть — пропускаем.
                if kind == "reason":
                    with play_q.mutex:
                        pending = [i for i in play_q.queue if i.get("kind") == "reason" and i.get("sid") == sid]
                    if pending:
                        try:
                            wav.unlink()
                        except OSError:
                            pass
                        log("reason already queued")
                        conn.sendall(json.dumps({"ok": True, "queued": False}).encode() + b"\n")
                        continue
                item = {
                    "wav": wav,
                    "audio_s": audio_s,
                    "sid": sid,
                    "kind": kind,
                    "text": text,
                    "sub": sub,
                    "sub_host": sub_host,
                    "sub_voice": sub_voice,
                    "sub_char": sub_char,
                    "sub_char_priority": sub_char_priority,
                    "audio_mode": audio_mode,
                    "focused": focused,
                }
                try:
                    play_q.put_nowait(item)
                except queue.Full:
                    if kind in ("reason", "ping"):
                        # Напоминания не копим: пропускаем.
                        try:
                            wav.unlink()
                        except OSError:
                            pass
                        log("queue full, drop", kind)
                    else:
                        # Ответ важнее: выбрасываем самое старое напоминание.
                        try:
                            old = play_q.get_nowait()
                            try:
                                old["wav"].unlink()
                            except OSError:
                                pass
                        except queue.Empty:
                            pass
                        try:
                            play_q.put_nowait(item)
                        except queue.Full:
                            try:
                                wav.unlink()
                            except OSError:
                                pass
                log(f"spoke {audio_s:.2f}s audio in {gen_ms:.0f}ms: {text[:60]}")
                conn.sendall(
                    (
                        json.dumps(
                            {
                                "ok": True,
                                "ms": round(gen_ms),
                                "audio": round(audio_s, 2),
                                "wav": str(wav),
                            }
                        )
                        + "\n"
                    ).encode("utf-8")
                )
            except Exception as exc:  # noqa: BLE001
                log("ERROR", exc, traceback.format_exc(limit=2))
                try:
                    conn.sendall(
                        (json.dumps({"ok": False, "error": str(exc)}) + "\n").encode("utf-8")
                    )
                except Exception:
                    pass
    try:
        SOCK.unlink()
    except FileNotFoundError:
        pass
    return 0


if __name__ == "__main__":
    sys.exit(main())
