"""
WhatsApp Chat Parser for "The Black Negros" Wrapped.
Supports both iOS and Android WhatsApp exports (`_chat.txt`) and outputs `data/stats.json`.
Raw chat text stays local and ignored by Git; only aggregated stats are saved.
"""

import argparse
import json
import re
from collections import Counter, defaultdict
from datetime import datetime, timedelta
from pathlib import Path

# iOS: [23/10/2026, 10:49:17 PM] Manboy: Hello
IOS_LINE_RE = re.compile(
    r"^[\u200e\u200f\ufeff]*\[(\d{1,2}/\d{1,2}/\d{2,4}),\s*"
    r"(\d{1,2}:\d{2}(?::\d{2})?)(?:[\s\u202f\u00a0]*(AM|PM|am|pm))?\]\s*"
    r"([^:]+?):\s(.*)$"
)

# Android: 21/12/2025, 11:44 - N4N4 NK3T14: Hello
ANDROID_LINE_RE = re.compile(
    r"^[\u200e\u200f\ufeff]*(\d{1,2}/\d{1,2}/\d{2,4}),\s*"
    r"(\d{1,2}:\d{2}(?::\d{2})?)(?:[\s\u202f\u00a0]*(AM|PM|am|pm))?\s*-\s*(.*)$"
)

MEDIA_PATTERNS = {
    "image": re.compile(r"image omitted", re.IGNORECASE),
    "video": re.compile(r"video omitted", re.IGNORECASE),
    "sticker": re.compile(r"sticker omitted", re.IGNORECASE),
    "audio": re.compile(r"audio omitted", re.IGNORECASE),
    "gif": re.compile(r"gif omitted", re.IGNORECASE),
    "document": re.compile(r"document omitted", re.IGNORECASE),
    "other": re.compile(r"<media omitted>|contact card omitted|location:", re.IGNORECASE),
}

DELETED_RE = re.compile(
    r"(this message was deleted|you deleted this message)", re.IGNORECASE
)

SYSTEM_PHRASES = (
    "messages and calls are end-to-end encrypted",
    "created this group",
    "you were added",
    "changed the subject",
    "changed the group",
    "changed this group",
    "joined using this group",
    "left",
    "removed ",
    "added ",
    "security code changed",
    "turned on disappearing messages",
    "turned off disappearing messages",
    "pinned a message",
    "started a call",
    "missed voice call",
    "missed video call",
)

MENTION_RE = re.compile(r"@[\u2068]?([^\u2069@\n]{1,40})[\u2069]")

EMOJI_RE = re.compile(
    "["
    "\U0001F300-\U0001F5FF"
    "\U0001F600-\U0001F64F"
    "\U0001F680-\U0001F6FF"
    "\U0001F700-\U0001F77F"
    "\U0001F780-\U0001F7FF"
    "\U0001F800-\U0001F8FF"
    "\U0001F900-\U0001F9FF"
    "\U0001FA00-\U0001FAFF"
    "\u2600-\u26FF"
    "\u2700-\u27BF"
    "]+",
    flags=re.UNICODE,
)

SKIP_EMOJI_CHARS = {
    "\u2640", "\u2642", "\ufe0f", "\u200d", "\U0001F3F3", "\U0001F308",
    "\U0001F3FB", "\U0001F3FC", "\U0001F3FD", "\U0001F3FE", "\U0001F3FF",
}

WORD_RE = re.compile(r"[a-zA-Z']{3,}")

STOP_WORDS = {
    "the", "and", "for", "that", "this", "with", "you", "your", "have", "from",
    "not", "but", "are", "was", "were", "will", "just", "what", "when", "where",
    "who", "why", "how", "all", "any", "can", "had", "her", "his", "him", "she",
    "they", "them", "their", "our", "out", "about", "there", "here", "then",
    "than", "into", "only", "some", "more", "very", "like", "know", "don't",
    "dont", "can't", "cant", "didn't", "didnt", "won't", "wont", "i'm", "it's",
    "its", "that's", "you're", "we're", "they're", "been", "being", "would",
    "could", "should", "one", "two", "get", "got", "going", "now", "too", "also",
    "yes", "yeah", "nah", "okay", "amp", "http", "https", "www", "com", "org",
    "net", "omitted", "message", "deleted", "edited", "image", "video", "audio",
    "sticker", "gif", "document", "because", "really", "still", "even",
    "make", "made", "want", "need", "think", "good", "well", "back", "come",
    "came", "take", "took", "give", "gave", "look", "see", "saw", "say", "said",
    "tell", "told", "let", "put", "way", "day", "time", "man", "men", "guy",
    "did", "does", "doing", "done", "has",
}

TOPIC_KEYWORDS = {
    "Money & Hustle": {
        "emoji": "💸",
        "words": {
            "money", "cash", "buy", "pay", "paid", "price", "momo", "cedis", "dollar",
            "dollars", "broke", "rich", "bank", "account", "salary", "bet", "odds",
            "loan", "debt", "invest", "crypto", "business", "shop", "cost", "cheap",
            "expensive", "transfer", "send", "fund", "funds", "hustle", "bill", "bills",
        },
    },
    "Love & Girls": {
        "emoji": "💘",
        "words": {
            "girl", "girls", "babe", "baby", "love", "date", "dating", "wife", "marry",
            "married", "crush", "ex", "relationship", "fine", "pretty", "shawty",
            "chick", "chicks", "woman", "women", "heart", "kiss", "texting", "single",
            "link", "linkup", "gf", "bf", "cheat", "cheating", "toxic", "simp",
        },
    },
    "Football & Sports": {
        "emoji": "⚽",
        "words": {
            "goal", "match", "game", "arsenal", "chelsea", "united", "city", "barca",
            "madrid", "liverpool", "ball", "football", "soccer", "league", "ucl",
            "coach", "ref", "penalty", "fifa", "nba", "lebron", "messi", "ronaldo",
            "score", "win", "lost", "team", "striker", "player", "trophy", "cup",
        },
    },
    "Gym & Grind": {
        "emoji": "🏋️",
        "words": {
            "gym", "workout", "lift", "lifting", "weights", "chest", "legs", "abs",
            "protein", "creatine", "muscle", "bulk", "cut", "cardio", "run", "running",
            "fit", "fitness", "gains", "pushups", "bench", "squat", "train", "training",
        },
    },
    "Food & Hangouts": {
        "emoji": "🍔",
        "words": {
            "food", "eat", "eating", "hungry", "jollof", "waakye", "rice", "chicken",
            "pizza", "burger", "drink", "drinks", "beer", "club", "party", "chill",
            "outside", "spot", "restaurant", "lunch", "dinner", "breakfast", "kfc",
            "meat", "fries", "shawarma", "chop", "chopping",
        },
    },
    "Anime, Gaming & Pop Culture": {
        "emoji": "🎮",
        "words": {
            "anime", "manga", "episode", "movie", "series", "netflix", "song", "music",
            "album", "track", "rap", "ps5", "xbox", "cod", "gta", "minecraft", "stream",
            "youtube", "tiktok", "instagram", "twitter", "meme", "memes", "season",
            "character", "watch", "watching", "play", "playing",
        },
    },
    "School, Work & Future": {
        "emoji": "🎓",
        "words": {
            "school", "class", "exam", "exams", "test", "lecture", "assignment",
            "project", "work", "job", "office", "boss", "intern", "internship",
            "degree", "grad", "study", "studying", "code", "coding", "laptop",
            "deadline", "meeting", "career", "interview",
        },
    },
}

ADVISOR_RE = re.compile(
    r"\b("
    r"you should|u should|try to|make sure|listen to|my advice|advise|"
    r"trust me|don't worry|dont worry|focus on|best thing|take your time|"
    r"be careful|think about|just relax|keep going|don't stress|dont stress|"
    r"honestly|real talk|lowkey|to be honest|tbh|imo|in my opinion|"
    r"just tell her|just tell him|talk to|figure it out|plan"
    r")\b",
    re.IGNORECASE,
)

THREAT_RE = re.compile(
    r"\b("
    r"beat you|beat u|slap|slapping|punch|kill you|kill u|fight|fighting|"
    r"block you|block u|remove you|kick you|deal with|watch out|wait till|"
    r"i swear|swear|catch you|pull up|square up|smoke you|destroy|end you|"
    r"shut up|stfu|fuck you|fuck u|fck|wagyimi|gyimi|sia|kwasia|fool|stupid|"
    r"mad|crazy|menace|violence|war|beef|threat|warn|warning"
    r")\b",
    re.IGNORECASE,
)

BOT_OR_UNKNOWN = {"meta ai", "unknown"}

# Girls the group talks about. Edit / add aliases here if a name is missing or wrong!
GIRL_NAMES = {
    "Sabrina": ["sabrina", "brina"],
    "Akosua": ["akosua"],
    "Dufie": ["dufie"],
    "Ursula": ["ursula"],
    "Abi": ["abi"],
    "Rebecca": ["rebecca"],
    "Monica": ["monica"],
    "Michelle": ["michelle"],
    "Afia": ["afia"],
    "Ruby": ["ruby"],
}

LAUGH_RE = re.compile(r"(😂|🤣|😹|💀|\blo+l\b|\bha(?:ha)+\b|\blmao+\b|\blmfao\b)", re.IGNORECASE)

LOVE_RE = re.compile(
    r"\b(girl|girls|babe|baby|bae|love|loves|loved|date|dated|dating|crush|wife|gf|"
    r"kiss|shawty|chick|chicks|rizz|toast|propose|valentine|marry|my girl|miss her|"
    r"text her|her house|she said|she dey|link up|linkup|situationship)\b",
    re.IGNORECASE,
)

MONEY_RE = re.compile(
    r"\b(send me|borrow|lend me|lend|momo me|momo|broke|no money|owe|owing|pay me|"
    r"dash me|cedis|cedi|debt|loan|money|cash|funds|salary|allowance)\b",
    re.IGNORECASE,
)

EMBARRASS_RE = re.compile(
    r"(she (said|blocked|left|curved|ignored|dumped|friendzoned|no dey reply|dey peek)|"
    r"blocked me|left me|curved|friendzone|miss her|i cried|i dey cry|i'?m broke|"
    r"no money|rejected|done with me|embarrass|simp|i beg|please reply|without replying|"
    r"seen my|aired|ghosted|my babe|my girl|dated her|she love you|scared|generational curses|"
    r"my room|shirtless|fuck off)",
    re.IGNORECASE,
)

EDITED_RE = re.compile(r"\s*<This message was edited>\s*", re.IGNORECASE)
GAY_RE = re.compile(r"\b(gay+|ghey|sus|pause|no homo)\b", re.IGNORECASE)

BEG_MONEY_RE = re.compile(
    r"(\b(send me|give me|abeg|i beg|show.*love)\b.{0,28}\b(money|momo|cedis|cedi|bar|cash|airtime|\d+)\b|"
    r"\b(momo me|dash me|borrow me|lend me|buy me|sponsor me|pay for me|drop momo|"
    r"i'?m broke|im broke|adey broke|no money|need money|need cash|need momo|10 cedis|20 cedis|50 cedis)\b)",
    re.IGNORECASE,
)

OWNS_MONEY_RE = re.compile(
    r"(\bfree healthcare for life\b|\bi own (you|u)\b|\bonly i can sell (you|u)\b|"
    r"\bmy slave\b|\bfor massa\b|\bsent (you|u) (the )?(money|momo|cash|cedis|\d+)\b|"
    r"\bpaid for (you|u)\b|\byou owe me\b|\bu owe me\b)",
    re.IGNORECASE,
)
DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]


def clean_text(text: str) -> str:
    return re.sub(r"[\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]", "", text).strip()


def parse_timestamp(date_str: str, time_str: str, ampm: str | None) -> datetime | None:
    date_fmts = ("%d/%m/%Y", "%d/%m/%y")
    time_part = f"{time_str} {ampm.upper()}" if ampm else time_str
    time_fmts = ("%I:%M:%S %p", "%I:%M %p") if ampm else ("%H:%M:%S", "%H:%M")

    for df in date_fmts:
        for tf in time_fmts:
            try:
                return datetime.strptime(f"{date_str} {time_part}", f"{df} {tf}")
            except ValueError:
                continue
    return None


def is_system_message(raw_body: str, sender: str, group_name_lower: str) -> bool:
    cleaned = clean_text(raw_body).lower()
    if sender.strip().lower() == group_name_lower:
        return True
    if raw_body.startswith("\u200e"):
        if DELETED_RE.search(cleaned):
            return False
        for pat in MEDIA_PATTERNS.values():
            if pat.search(cleaned):
                return False
        for phrase in SYSTEM_PHRASES:
            if phrase in cleaned:
                return True
    return False


def parse_chat(chat_path: Path, group_name: str, year_filter: int | None = None):
    messages = []
    group_name_lower = group_name.strip().lower()
    detected_group_labels = {group_name_lower, "black negros"}

    with chat_path.open("r", encoding="utf-8-sig", errors="replace") as f:
        for raw_line in f:
            line = raw_line.rstrip("\r\n")
            m_ios = IOS_LINE_RE.match(line)
            m_android = None if m_ios else ANDROID_LINE_RE.match(line)

            if m_ios or m_android:
                if m_ios:
                    date_s, time_s, ampm, sender, body = m_ios.groups()
                else:
                    date_s, time_s, ampm, rest = m_android.groups()
                    if ": " not in rest:
                        continue
                    sender, body = rest.split(": ", 1)

                dt = parse_timestamp(date_s, time_s, ampm)
                if dt is None:
                    continue
                sender_clean = clean_text(sender)

                body_lower = clean_text(body).lower()
                if "end-to-end encrypted" in body_lower or "created this group" in body_lower:
                    detected_group_labels.add(sender_clean.lower())
                    continue

                if sender_clean.lower() in detected_group_labels or is_system_message(
                    body, sender_clean, group_name_lower
                ):
                    continue

                messages.append(
                    {
                        "dt": dt,
                        "sender": sender_clean,
                        "raw_body": body,
                        "text": clean_text(body),
                    }
                )
            elif messages:
                messages[-1]["raw_body"] += "\n" + line
                messages[-1]["text"] += "\n" + clean_text(line)

    if year_filter is not None:
        messages = [msg for msg in messages if msg["dt"].year == year_filter]

    return messages


def compute_streaks(active_dates: list) -> dict:
    if not active_dates:
        return {"longest": 0, "start": None, "end": None}
    unique_days = sorted(set(active_dates))
    best_len = 1
    best_start = unique_days[0]
    best_end = unique_days[0]

    cur_len = 1
    cur_start = unique_days[0]

    for i in range(1, len(unique_days)):
        if unique_days[i] - unique_days[i - 1] == timedelta(days=1):
            cur_len += 1
            if cur_len > best_len:
                best_len = cur_len
                best_start = cur_start
                best_end = unique_days[i]
        else:
            cur_len = 1
            cur_start = unique_days[i]

    return {
        "longest": best_len,
        "start": best_start.isoformat(),
        "end": best_end.isoformat(),
    }


def build_stats(messages: list[dict], group_name: str) -> dict:
    if not messages:
        raise ValueError("No messages found after parsing! Check the file format or --year filter.")

    messages.sort(key=lambda x: x["dt"])
    first_dt = messages[0]["dt"]
    last_dt = messages[-1]["dt"]
    total_days_span = max(1, (last_dt.date() - first_dt.date()).days + 1)

    total_messages = len(messages)
    total_words = 0
    total_media = 0
    total_deleted = 0
    media_breakdown = Counter()

    per_user = defaultdict(
        lambda: {
            "messages": 0,
            "words": 0,
            "max_msg_words": 0,
            "media": 0,
            "stickers": 0,
            "deleted": 0,
            "night_owl": 0,      # 00:00 - 04:59
            "early_bird": 0,     # 05:00 - 08:59
            "starters": 0,       # broke 6h+ silence
            "ignored": 0,        # sent last msg before 4h+ silence
            "advisor_score": 0,  # advice phrases / thoughtful long texts
            "threat_score": 0,   # threat / roast / menace energy
            "love_score": 0,
            "money_score": 0,
            "laughs_sent": 0,
            "laughs_caused": 0,
            "questions": 0,
            "reply_secs": 0.0,
            "reply_count": 0,
            "word_counter": Counter(),
            "emojis": Counter(),
            "hours": Counter(),
        }
    )
    girl_mentions = Counter()
    girl_fans = defaultdict(Counter)
    girl_patterns = {
        name: re.compile(r"\b(" + "|".join(map(re.escape, aliases)) + r")\b", re.IGNORECASE)
        for name, aliases in GIRL_NAMES.items()
    }

    by_month = Counter()
    by_day_of_week = Counter()
    by_hour = Counter()
    by_date = Counter()
    by_date_sender = defaultdict(Counter)
    all_words = Counter()
    all_emojis = Counter()
    reply_pairs = Counter()
    mentions = Counter()
    topic_counts = Counter()
    topic_top_words = defaultdict(Counter)

    longest_silence = {
        "seconds": 0,
        "hours": 0,
        "days": 0,
        "start": None,
        "end": None,
        "lastSender": None,
        "brokenBy": None,
    }

    prev_msg = None
    for msg in messages:
        dt = msg["dt"]
        sender = msg["sender"]
        text = msg["text"]
        raw_body = msg["raw_body"]

        u = per_user[sender]
        u["messages"] += 1
        u["hours"][dt.hour] += 1

        if 0 <= dt.hour < 5:
            u["night_owl"] += 1
        elif 5 <= dt.hour < 9:
            u["early_bird"] += 1

        if prev_msg is not None:
            gap_sec = (dt - prev_msg["dt"]).total_seconds()
            gap_hours = gap_sec / 3600

            if gap_sec > longest_silence["seconds"]:
                longest_silence = {
                    "seconds": int(gap_sec),
                    "hours": round(gap_hours, 1),
                    "days": round(gap_hours / 24, 1),
                    "start": prev_msg["dt"].isoformat(timespec="minutes"),
                    "end": dt.isoformat(timespec="minutes"),
                    "lastSender": prev_msg["sender"],
                    "brokenBy": sender,
                }

            if gap_hours >= 4 and prev_msg["sender"] != sender:
                per_user[prev_msg["sender"]]["ignored"] += 1

            if prev_msg["sender"] != sender and gap_sec <= 1800:
                u["reply_secs"] += gap_sec
                u["reply_count"] += 1

            if gap_hours >= 6:
                u["starters"] += 1
            elif prev_msg["sender"] != sender and gap_hours <= 0.25:
                pair = tuple(sorted([prev_msg["sender"], sender]))
                reply_pairs[pair] += 1
        prev_msg = msg

        by_month[dt.strftime("%Y-%m")] += 1
        by_day_of_week[dt.weekday()] += 1
        by_hour[dt.hour] += 1
        date_key = dt.date().isoformat()
        by_date[date_key] += 1
        by_date_sender[date_key][sender] += 1

        for mentioned in MENTION_RE.findall(raw_body):
            m_clean = clean_text(mentioned)
            if m_clean:
                mentions[m_clean] += 1

        if DELETED_RE.search(text):
            total_deleted += 1
            u["deleted"] += 1
            continue

        matched_media = None
        for mtype, pat in MEDIA_PATTERNS.items():
            if pat.search(text):
                matched_media = mtype
                break

        if matched_media:
            total_media += 1
            media_breakdown[matched_media] += 1
            u["media"] += 1
            if matched_media == "sticker":
                u["stickers"] += 1
            continue

        words = WORD_RE.findall(text.lower())
        w_len = len(words)
        total_words += w_len
        u["words"] += w_len
        if w_len > u["max_msg_words"]:
            u["max_msg_words"] = w_len

        word_set = set(words)
        for w in words:
            if w not in STOP_WORDS:
                all_words[w] += 1
                u["word_counter"][w] += 1

        if LAUGH_RE.search(text):
            u["laughs_sent"] += 1
        u["love_score"] += len(LOVE_RE.findall(text))
        u["money_score"] += len(MONEY_RE.findall(text))
        if "?" in text:
            u["questions"] += 1

        for gname, gpat in girl_patterns.items():
            hits = len(gpat.findall(text))
            if hits:
                girl_mentions[gname] += hits
                girl_fans[gname][sender] += hits
                u["love_score"] += hits

        # Topics
        for tname, tinfo in TOPIC_KEYWORDS.items():
            matched = word_set.intersection(tinfo["words"])
            if matched:
                topic_counts[tname] += 1
                for mw in matched:
                    topic_top_words[tname][mw] += 1

        # Chief Advisor score (advice phrases + thoughtful 18+ word messages)
        if ADVISOR_RE.search(text):
            u["advisor_score"] += 2
        elif w_len >= 18:
            u["advisor_score"] += 1

        # Strongest Threats / Menace score
        threat_hits = len(THREAT_RE.findall(text))
        if threat_hits:
            u["threat_score"] += threat_hits

        for em_cluster in EMOJI_RE.findall(text):
            for ch in em_cluster:
                if ch in SKIP_EMOJI_CHARS:
                    continue
                all_emojis[ch] += 1
                u["emojis"][ch] += 1

    # ---------- Second pass: laugh reactions, funniest, shame, & gay-banter stats ----------
    funny_candidates = []
    shame_candidates = []
    love_candidates = defaultdict(list)
    cast_candidates = defaultdict(list)
    gay_accuser = Counter()
    gay_target = Counter()
    gay_receipts = defaultdict(list)
    beg_counts = Counter()
    beg_quotes = defaultdict(list)
    owns_pairs = Counter()
    owns_quotes = defaultdict(list)

    # Build member lookup tokens (first name / handle / full name) for target attribution
    human_names = [s for s in per_user if s.lower() not in BOT_OR_UNKNOWN]
    member_alias_pats = {}
    for hname in human_names:
        aliases = {hname.lower()}
        first = re.sub(r"[^a-zA-Z0-9]", "", hname.split()[0]).lower()
        if len(first) >= 2:
            aliases.add(first)
        if "dao" in hname.lower():
            aliases.update(["dao", "jayron"])
        if "n4n4" in hname.lower():
            aliases.update(["nana", "n4n4"])
        if "jiben" in hname.lower():
            aliases.add("jiben")
        member_alias_pats[hname] = re.compile(
            r"\b(" + "|".join(re.escape(a) for a in aliases if len(a) >= 2) + r")\b",
            re.IGNORECASE,
        )

    for i, msg in enumerate(messages):
        text = EDITED_RE.sub("", msg["text"]).strip()
        low = text.lower()
        if not text or "omitted" in low or DELETED_RE.search(low) or "http" in low:
            continue

        if msg["sender"] in human_names and GAY_RE.search(text):
            gay_accuser[msg["sender"]] += 1
            # Check explicit mention or name in the message first
            matched_targets = []
            for hname, pat in member_alias_pats.items():
                if hname != msg["sender"] and pat.search(text):
                    matched_targets.append(hname)
            if not matched_targets and i > 0:
                prev = messages[i - 1]
                if (
                    prev["sender"] in human_names
                    and prev["sender"] != msg["sender"]
                    and (msg["dt"] - prev["dt"]).total_seconds() <= 180
                ):
                    matched_targets.append(prev["sender"])
            for tname in matched_targets:
                gay_target[tname] += 1
                # Look back up to 4 messages within 3 mins for the text message that triggered the allegation
                for k in range(i - 1, max(-1, i - 5), -1):
                    prev_m = messages[k]
                    if (msg["dt"] - prev_m["dt"]).total_seconds() > 180:
                        break
                    if prev_m["sender"] == tname:
                        ptxt = EDITED_RE.sub("", prev_m["text"]).strip()
                        if ptxt and "omitted" not in ptxt.lower() and not DELETED_RE.search(ptxt) and 6 <= len(ptxt) <= 150:
                            gay_receipts[tname].append(
                                {
                                    "sender": tname,
                                    "text": ptxt,
                                    "date": prev_m["dt"].date().isoformat(),
                                    "replySender": msg["sender"],
                                    "replyText": text[:140],
                                }
                            )
                            break

        # Money begging & "who owns who" stats
        if msg["sender"] in human_names:
            if BEG_MONEY_RE.search(text):
                beg_counts[msg["sender"]] += 1
                if 8 <= len(text) <= 150:
                    beg_quotes[msg["sender"]].append(
                        {"sender": msg["sender"], "text": text, "date": msg["dt"].date().isoformat()}
                    )
            if OWNS_MONEY_RE.search(text):
                matched_debtors = [
                    hname for hname, pat in member_alias_pats.items()
                    if hname != msg["sender"] and pat.search(text)
                ]
                if not matched_debtors:
                    # Look back up to 5 messages within 15 mins for who they were replying to
                    for k in range(i - 1, max(-1, i - 6), -1):
                        prev_m = messages[k]
                        if (msg["dt"] - prev_m["dt"]).total_seconds() > 900:
                            break
                        if prev_m["sender"] in human_names and prev_m["sender"] != msg["sender"]:
                            matched_debtors.append(prev_m["sender"])
                            break
                for debtor in matched_debtors:
                    pair_key = (msg["sender"], debtor)
                    owns_pairs[pair_key] += 1
                    if 8 <= len(text) <= 160:
                        owns_quotes[pair_key].append(
                            {"sender": msg["sender"], "text": text, "date": msg["dt"].date().isoformat()}
                        )
        laughs = 0
        for j in range(i + 1, min(i + 9, len(messages))):
            nxt = messages[j]
            if (nxt["dt"] - msg["dt"]).total_seconds() > 300:
                break
            if nxt["sender"] != msg["sender"] and LAUGH_RE.search(nxt["text"]):
                laughs += 1
        per_user[msg["sender"]]["laughs_caused"] += laughs

        if 8 <= len(text) <= 180 and msg["sender"].lower() not in BOT_OR_UNKNOWN:
            entry = {
                "sender": msg["sender"],
                "text": text,
                "date": msg["dt"].date().isoformat(),
                "laughs": laughs,
            }
            if laughs >= 3:
                funny_candidates.append(entry)
            if 12 <= len(text) <= 130:
                cast_candidates[msg["sender"]].append({**entry, "score": laughs * 3 + (1 if len(text) >= 24 else 0)})
            if EMBARRASS_RE.search(text):
                shame_candidates.append({**entry, "score": laughs + 3})
            love_hits = len(LOVE_RE.findall(text))
            if love_hits and 15 <= len(text) <= 170:
                love_candidates[msg["sender"]].append({**entry, "score": love_hits * 2 + laughs})

    def pick_quotes(cands, key, limit, per_sender=2):
        seen_text, per = set(), Counter()
        out = []
        for c in sorted(cands, key=key, reverse=True):
            k = c["text"].lower()
            if k in seen_text or per[c["sender"]] >= per_sender:
                continue
            seen_text.add(k)
            per[c["sender"]] += 1
            out.append({kk: vv for kk, vv in c.items() if kk != "score"})
            if len(out) >= limit:
                break
        return out

    funniest = pick_quotes(funny_candidates, lambda c: c["laughs"], 6)
    shame = pick_quotes(shame_candidates, lambda c: c["score"], 6)

    # Signature words per member (words they say way more than everyone else)
    name_tokens = set()
    for s in per_user:
        name_tokens.update(WORD_RE.findall(s.lower()))

    busiest_date, busiest_count = by_date.most_common(1)[0]
    busiest_top_sender = by_date_sender[busiest_date].most_common(1)[0][0]

    leaderboard = []
    for sender, u in sorted(per_user.items(), key=lambda kv: kv[1]["messages"], reverse=True):
        text_msgs = max(1, u["messages"] - u["media"] - u["deleted"])
        avg_words = round(u["words"] / text_msgs, 1)
        peak_hour = u["hours"].most_common(1)[0][0] if u["hours"] else 0
        top_emoji = u["emojis"].most_common(1)[0][0] if u["emojis"] else None
        emoji_total = sum(u["emojis"].values())
        sig_scores = []
        for w, c in u["word_counter"].items():
            if c < 12 or w in name_tokens:
                continue
            share = c / max(1, all_words[w])
            sig_scores.append((share * (c ** 0.5), w, c))
        sig_scores.sort(reverse=True)
        signature = [{"word": w, "count": c} for _, w, c in sig_scores[:3]]
        avg_reply = round(u["reply_secs"] / u["reply_count"]) if u["reply_count"] else None
        leaderboard.append(
            {
                "name": sender,
                "messages": u["messages"],
                "share": round((u["messages"] / total_messages) * 100, 1),
                "words": u["words"],
                "avgWords": avg_words,
                "maxMsgWords": u["max_msg_words"],
                "media": u["media"],
                "stickers": u["stickers"],
                "deleted": u["deleted"],
                "nightOwl": u["night_owl"],
                "earlyBird": u["early_bird"],
                "starters": u["starters"],
                "ignored": u["ignored"],
                "ignoredRate": round((u["ignored"] / max(1, u["messages"])) * 100, 1),
                "advisorScore": u["advisor_score"],
                "threatScore": u["threat_score"],
                "loveScore": u["love_score"],
                "moneyScore": u["money_score"],
                "laughsSent": u["laughs_sent"],
                "laughsCaused": u["laughs_caused"],
                "questions": u["questions"],
                "avgReplySecs": avg_reply,
                "replyCount": u["reply_count"],
                "signatureWords": signature,
                "emojiCount": emoji_total,
                "topEmoji": top_emoji,
                "peakHour": peak_hour,
            }
        )

    humans = [m for m in leaderboard if m["name"].lower() not in BOT_OR_UNKNOWN]
    if not humans:
        humans = leaderboard

    topics = []
    for tname, count in topic_counts.most_common():
        topics.append(
            {
                "name": tname,
                "emoji": TOPIC_KEYWORDS[tname]["emoji"],
                "messages": count,
                "topWords": [w for w, _ in topic_top_words[tname].most_common(4)],
            }
        )

    streak = compute_streaks([m["dt"].date() for m in messages])

    lover = max(humans, key=lambda m: m["loveScore"] / max(1, m["messages"]))
    lover_quotes = pick_quotes(love_candidates[lover["name"]], lambda c: c["score"], 3, per_sender=3)
    cast_quotes = {
        h["name"]: pick_quotes(cast_candidates[h["name"]], lambda c: c["score"], 3, per_sender=3)
        for h in humans
    }

    girls = [
        {
            "name": g,
            "mentions": c,
            "topFan": girl_fans[g].most_common(1)[0][0],
            "topFanCount": girl_fans[g].most_common(1)[0][1],
        }
        for g, c in girl_mentions.most_common(6)
    ]

    top_gay_target = gay_target.most_common(1)[0][0] if gay_target else None
    seen_r, picked_receipts = set(), []
    if top_gay_target:
        for r in gay_receipts[top_gay_target]:
            key = r["text"].lower()
            if key in seen_r:
                continue
            seen_r.add(key)
            picked_receipts.append(r)
            if len(picked_receipts) >= 3:
                break

    return {
        "groupName": group_name,
        "generatedAt": datetime.now().isoformat(timespec="seconds"),
        "dateRange": {
            "start": first_dt.date().isoformat(),
            "end": last_dt.date().isoformat(),
            "totalDays": total_days_span,
            "activeDays": len(by_date),
        },
        "overview": {
            "totalMessages": total_messages,
            "totalWords": total_words,
            "totalMedia": total_media,
            "totalDeleted": total_deleted,
            "memberCount": len(humans),
            "avgMessagesPerDay": round(total_messages / total_days_span, 1),
            "avgMessagesPerActiveDay": round(total_messages / max(1, len(by_date)), 1),
        },
        "streak": streak,
        "longestSilence": longest_silence,
        "busiestDay": {
            "date": busiest_date,
            "messages": busiest_count,
            "topSender": busiest_top_sender,
        },
        "mediaBreakdown": dict(media_breakdown),
        "leaderboard": leaderboard,
        "topics": topics,
        "timeline": {
            "byMonth": [{"month": k, "count": v} for k, v in sorted(by_month.items())],
            "byDayOfWeek": [
                {"day": DAY_NAMES[i], "count": by_day_of_week.get(i, 0)} for i in range(7)
            ],
            "byHour": [{"hour": h, "count": by_hour.get(h, 0)} for h in range(24)],
        },
        "topWords": [{"word": w, "count": c} for w, c in all_words.most_common(25)],
        "topEmojis": [{"emoji": e, "count": c} for e, c in all_emojis.most_common(12)],
        "topDuos": [
            {"pair": list(pair), "interactions": count}
            for pair, count in reply_pairs.most_common(5)
        ],
        "topMentions": [{"name": n, "count": c} for n, c in mentions.most_common(8)],
        "girls": girls,
        "funniest": funniest,
        "shame": shame,
        "loverQuotes": lover_quotes,
        "castQuotes": cast_quotes,
        "gayBanter": {
            "accusers": [{"name": n, "count": c} for n, c in gay_accuser.most_common()],
            "targets": [{"name": n, "count": c} for n, c in gay_target.most_common()],
            "receipts": picked_receipts,
        },
        "moneyDrama": {
            "beggars": [
                {
                    "name": n,
                    "count": c,
                    "quote": beg_quotes[n][0] if beg_quotes[n] else None,
                }
                for n, c in beg_counts.most_common()
            ],
            "owners": [
                {
                    "owner": pair[0],
                    "owned": pair[1],
                    "count": c,
                    "quote": owns_quotes[pair][0] if owns_quotes[pair] else None,
                    "quotes": owns_quotes[pair][:3],
                }
                for pair, c in owns_pairs.most_common(5)
            ],
        },
    }


def main():
    parser = argparse.ArgumentParser(description="Parse WhatsApp _chat.txt into Wrapped stats.json")
    parser.add_argument("--input", default="_chat.txt", help="Path to WhatsApp chat export (.txt)")
    parser.add_argument("--output", default="data/stats.json", help="Output JSON file path")
    parser.add_argument("--group", default="The Black Negros", help="Display name for the group")
    parser.add_argument("--year", type=int, default=None, help="Optional: filter to a single year (e.g. 2026)")
    args = parser.parse_args()

    chat_path = Path(args.input)
    if not chat_path.exists():
        raise FileNotFoundError(f"Could not find {chat_path.resolve()}")

    messages = parse_chat(chat_path, args.group, args.year)
    stats = build_stats(messages, args.group)

    out_path = Path(args.output)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(stats, indent=2, ensure_ascii=False), encoding="utf-8")

    ov = stats["overview"]
    ls = stats["longestSilence"]
    print(f"Parsed {ov['totalMessages']:,} messages from {ov['memberCount']} members!")
    print(f"Longest silence: {ls['days']} days ({ls['hours']} hrs) — broken by {ls['brokenBy']}")
    print(f"Top topic: {stats['topics'][0]['name']} ({stats['topics'][0]['messages']:,} msgs)")
    print(f"Saved stats to {out_path}")


if __name__ == "__main__":
    main()
