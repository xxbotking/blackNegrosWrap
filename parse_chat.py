"""
WhatsApp Chat Parser for "The Black Negros" Wrapped.
Reads `_chat.txt` (iOS WhatsApp export format) and outputs `data/stats.json`.
Raw chat text stays local and ignored by Git; only aggregated stats are saved.
"""

import argparse
import json
import re
from collections import Counter, defaultdict
from datetime import datetime, timedelta
from pathlib import Path

# Matches iOS WhatsApp export lines like:
# [23/10/2026, 10:49:17 PM] Manboy: Hello
IOS_LINE_RE = re.compile(
    r"^[\u200e\u200f\ufeff]*\[(\d{1,2}/\d{1,2}/\d{2,4}),\s*"
    r"(\d{1,2}:\d{2}(?::\d{2})?)(?:[\s\u202f\u00a0]*(AM|PM|am|pm))?\]\s*"
    r"([^:]+?):\s(.*)$"
)

# Matches Android WhatsApp export lines like:
# 21/12/2025, 11:44 - N4N4 NK3T14: Hello
# Also matches Android system lines without a sender (e.g. "21/12/2025, 12:33 - Ohms was added.")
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
    "\U0001F300-\U0001F5FF"  # symbols & pictographs
    "\U0001F600-\U0001F64F"  # emoticons
    "\U0001F680-\U0001F6FF"  # transport & map
    "\U0001F700-\U0001F77F"
    "\U0001F780-\U0001F7FF"
    "\U0001F800-\U0001F8FF"
    "\U0001F900-\U0001F9FF"  # supplemental symbols
    "\U0001FA00-\U0001FAFF"  # extended-A
    "\u2600-\u26FF"          # misc symbols
    "\u2700-\u27BF"          # dingbats
    "]+",
    flags=re.UNICODE,
)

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
    "sticker", "gif", "document", "this", "because", "really", "still", "even",
    "make", "made", "want", "need", "think", "good", "well", "back", "come",
    "came", "take", "took", "give", "gave", "look", "see", "saw", "say", "said",
    "tell", "told", "let", "put", "way", "day", "time", "man", "men", "guy",
    "did", "does", "doing", "done", "has", "his", "her", "she", "him",
}

SKIP_EMOJI_CHARS = {
    "\u2640", "\u2642", "\ufe0f", "\u200d",
    "\U0001F3FB", "\U0001F3FC", "\U0001F3FD", "\U0001F3FE", "\U0001F3FF",
}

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
        # Media and deleted messages also start with \u200e, so keep those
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
    # Also detect the group's exact sender label from the first system line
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
                        # Android system event (e.g. "You were added.", "X left")
                        continue
                    sender, body = rest.split(": ", 1)

                dt = parse_timestamp(date_s, time_s, ampm)
                if dt is None:
                    continue
                sender_clean = clean_text(sender)

                # Detect group name from encryption/creation notice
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
                # Continuation of a multi-line message
                messages[-1]["raw_body"] += "\n" + line
                messages[-1]["text"] += "\n" + clean_text(line)

    if year_filter is not None:
        messages = [msg for msg in messages if msg["dt"].year == year_filter]

    return messages


def compute_streaks(active_dates: list[datetime.date]) -> dict:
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
            "media": 0,
            "stickers": 0,
            "deleted": 0,
            "night_owl": 0,    # 00:00 - 04:59
            "early_bird": 0,   # 05:00 - 08:59
            "starters": 0,     # first message after 6h+ silence
            "emojis": Counter(),
            "hours": Counter(),
            "mentions_received": 0,
        }
    )

    by_month = Counter()
    by_day_of_week = Counter()
    by_hour = Counter()
    by_date = Counter()
    by_date_sender = defaultdict(Counter)
    all_words = Counter()
    all_emojis = Counter()
    reply_pairs = Counter()
    mentions = Counter()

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
            gap_hours = (dt - prev_msg["dt"]).total_seconds() / 3600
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

        # Mentions
        for mentioned in MENTION_RE.findall(raw_body):
            m_clean = clean_text(mentioned)
            if m_clean:
                mentions[m_clean] += 1

        # Deleted check
        if DELETED_RE.search(text):
            total_deleted += 1
            u["deleted"] += 1
            continue

        # Media check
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

        # Normal text message
        words = WORD_RE.findall(text.lower())
        total_words += len(words)
        u["words"] += len(words)
        for w in words:
            if w not in STOP_WORDS:
                all_words[w] += 1

        for em_cluster in EMOJI_RE.findall(text):
            for ch in em_cluster:
                if ch in SKIP_EMOJI_CHARS:
                    continue
                all_emojis[ch] += 1
                u["emojis"][ch] += 1

    # Busiest day
    busiest_date, busiest_count = by_date.most_common(1)[0]
    busiest_top_sender = by_date_sender[busiest_date].most_common(1)[0][0]

    # Leaderboard
    leaderboard = []
    for sender, u in sorted(per_user.items(), key=lambda kv: kv[1]["messages"], reverse=True):
        text_msgs = max(1, u["messages"] - u["media"] - u["deleted"])
        avg_words = round(u["words"] / text_msgs, 1)
        peak_hour = u["hours"].most_common(1)[0][0] if u["hours"] else 0
        top_emoji = u["emojis"].most_common(1)[0][0] if u["emojis"] else None
        emoji_total = sum(u["emojis"].values())
        leaderboard.append(
            {
                "name": sender,
                "messages": u["messages"],
                "share": round((u["messages"] / total_messages) * 100, 1),
                "words": u["words"],
                "avgWords": avg_words,
                "media": u["media"],
                "stickers": u["stickers"],
                "deleted": u["deleted"],
                "nightOwl": u["night_owl"],
                "earlyBird": u["early_bird"],
                "starters": u["starters"],
                "emojiCount": emoji_total,
                "topEmoji": top_emoji,
                "peakHour": peak_hour,
            }
        )

    # Awards / Superlatives
    awards = []
    if leaderboard:
        top = leaderboard[0]
        awards.append(
            {
                "title": "The Yap Champion",
                "emoji": "🏆",
                "winner": top["name"],
                "stat": f"{top['messages']:,} messages ({top['share']}% of the whole group)",
            }
        )

        # Novelist (min 15 messages)
        eligible = [m for m in leaderboard if m["messages"] >= 15] or leaderboard
        novelist = max(eligible, key=lambda m: m["avgWords"])
        awards.append(
            {
                "title": "The Novelist",
                "emoji": "📖",
                "winner": novelist["name"],
                "stat": f"{novelist['avgWords']} words per message on average",
            }
        )

        night_owl = max(leaderboard, key=lambda m: m["nightOwl"])
        if night_owl["nightOwl"] > 0:
            awards.append(
                {
                    "title": "Certified Night Owl",
                    "emoji": "🦉",
                    "winner": night_owl["name"],
                    "stat": f"{night_owl['nightOwl']:,} messages sent between midnight & 5 AM",
                }
            )

        media_king = max(leaderboard, key=lambda m: m["media"])
        if media_king["media"] > 0:
            awards.append(
                {
                    "title": "The Media Plug",
                    "emoji": "🎬",
                    "winner": media_king["name"],
                    "stat": f"{media_king['media']:,} photos, videos & stickers dropped",
                }
            )

        starter = max(leaderboard, key=lambda m: m["starters"])
        if starter["starters"] > 0:
            awards.append(
                {
                    "title": "Conversation Reviver",
                    "emoji": "⚡",
                    "winner": starter["name"],
                    "stat": f"Revived dead chat {starter['starters']:,} times after 6+ hrs of silence",
                }
            )

        regret = max(leaderboard, key=lambda m: m["deleted"])
        if regret["deleted"] > 0:
            awards.append(
                {
                    "title": "Fastest Delete Finger",
                    "emoji": "🗑️",
                    "winner": regret["name"],
                    "stat": f"{regret['deleted']:,} deleted messages (what were you hiding?)",
                }
            )

        emoji_king = max(leaderboard, key=lambda m: m["emojiCount"])
        if emoji_king["emojiCount"] > 0:
            awards.append(
                {
                    "title": "Emoji Merchant",
                    "emoji": emoji_king["topEmoji"] or "😂",
                    "winner": emoji_king["name"],
                    "stat": f"{emoji_king['emojiCount']:,} emojis sent (fav: {emoji_king['topEmoji']})",
                }
            )

        if len(leaderboard) > 2:
            lurker = leaderboard[-1]
            awards.append(
                {
                    "title": "The Ghost / Lurker",
                    "emoji": "👻",
                    "winner": lurker["name"],
                    "stat": f"Only {lurker['messages']:,} messages—watching from the shadows",
                }
            )

    streak = compute_streaks([m["dt"].date() for m in messages])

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
            "memberCount": len(leaderboard),
            "avgMessagesPerDay": round(total_messages / total_days_span, 1),
            "avgMessagesPerActiveDay": round(total_messages / max(1, len(by_date)), 1),
        },
        "streak": streak,
        "busiestDay": {
            "date": busiest_date,
            "messages": busiest_count,
            "topSender": busiest_top_sender,
        },
        "mediaBreakdown": dict(media_breakdown),
        "leaderboard": leaderboard,
        "awards": awards,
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
    print(f"Parsed {ov['totalMessages']:,} messages from {ov['memberCount']} members!")
    print(f"Date range: {stats['dateRange']['start']} -> {stats['dateRange']['end']}")
    print(f"Busiest day: {stats['busiestDay']['date']} ({stats['busiestDay']['messages']:,} msgs)")
    print(f"Top 3 talkers:")
    for i, m in enumerate(stats["leaderboard"][:3], 1):
        print(f"  {i}. {m['name']} - {m['messages']:,} msgs ({m['share']}%)")
    print(f"\nSaved stats to {out_path}")


if __name__ == "__main__":
    main()
