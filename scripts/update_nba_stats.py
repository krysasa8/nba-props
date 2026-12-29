"""Pobiera box score'y sezonu z ESPN i zapisuje public/data/nba_players.json."""
import json
import sys
import time
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

import requests

SEASON = "2026-27"
SEASON_YEAR = 2027  # ESPN oznacza sezon rokiem jego zakończenia
START = date(2026, 10, 1)
API = "https://site.api.espn.com/apis/site/v2/sports/basketball/nba"
OUT = Path(__file__).resolve().parents[1] / "public" / "data" / "nba_players.json"
TEAMS = set("ATL BOS BKN CHA CHI CLE DAL DEN DET GSW HOU IND LAC LAL MEM MIA MIL MIN NOP NYK OKC ORL PHI PHX POR SAC SAS TOR UTA WAS".split())
FIX = {"GS": "GSW", "SA": "SAS", "NY": "NYK", "NO": "NOP", "UTAH": "UTA", "WSH": "WAS"}
session = requests.Session()


def get(path, **params):
    for attempt in range(1, 5):
        try:
            r = session.get(f"{API}/{path}", params=params, timeout=30)
            r.raise_for_status()
            time.sleep(0.2)
            return r.json()
        except (requests.RequestException, ValueError) as exc:
            print(f"Próba {attempt}/4 nieudana: {exc}", file=sys.stderr)
            time.sleep(5 * attempt)
    sys.exit("Błąd pobierania z ESPN. Poprzedni plik pozostaje bez zmian.")


def abbr(team):
    return FIX.get(team["abbreviation"], team["abbreviation"])


def number(text):
    try:
        return int(float(text))
    except (TypeError, ValueError):
        return 0


def load_old():
    """Wcześniej pobrane dane, tylko jeśli pochodzą z ESPN i z tego sezonu."""
    try:
        data = json.loads(OUT.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}
    if data.get("source") != "espn" or data.get("season") != SEASON:
        return {}
    return {p["id"]: p for p in data["players"]}


def add_game(players, gid, day):
    box = get("summary", event=gid)
    sides = {abbr(c["team"]): c["homeAway"] for c in box["header"]["competitions"][0]["competitors"]}
    if len(sides) != 2 or not set(sides) <= TEAMS:
        return  # np. Mecz Gwiazd
    groups = box.get("boxscore", {}).get("players", [])
    if len(groups) != 2:
        sys.exit(f"Brak box score'u meczu {gid}. Spróbuj ponownie później.")
    for group in groups:
        team = abbr(group["team"])
        opp = next(t for t in sides if t != team)
        table = group["statistics"][0]
        labels = table.get("labels") or table["names"]
        for row in table["athletes"]:
            if row.get("didNotPlay") or not row.get("stats"):
                continue
            info = row["athlete"]
            pid = int(info["id"])
            stats = dict(zip(labels, row["stats"]))
            p = players.setdefault(pid, {"id": pid, "games": []})
            p["name"] = info["displayName"]
            p["img"] = info.get("headshot", {}).get("href") or f"https://a.espncdn.com/i/headshots/nba/players/full/{pid}.png"
            game = {"gid": gid, "d": day.isoformat(), "team": team, "opp": opp, "h": int(sides[team] == "home")}
            game.update({k: number(stats[k]) for k in ("MIN", "PTS", "REB", "AST", "STL", "BLK")})
            p["games"] = [g for g in p["games"] if g["gid"] != gid] + [game]


def main():
    players = load_old()
    done = {g["gid"] for p in players.values() for g in p["games"]}
    today = datetime.now(timezone.utc).date()
    day = START
    while day <= today:
        recent = (today - day).days <= 3  # ostatnie dni pobieramy ponownie (korekty)
        # Starsze dni też sprawdzamy, żeby uzupełnić ewentualne braki.
        for event in get("scoreboard", dates=day.strftime("%Y%m%d")).get("events", []):
            season = event.get("season", {})
            regular = season.get("type") == 2 and season.get("year") == SEASON_YEAR
            if regular and event["status"]["type"]["completed"] and (recent or event["id"] not in done):
                add_game(players, event["id"], day)
        day += timedelta(days=1)

    result = []
    for p in players.values():
        p["games"].sort(key=lambda g: (g["d"], g["gid"]))
        p["team"] = p["games"][-1]["team"]
        result.append(p)
    if not result:
        sys.exit("Nie znaleziono żadnych meczów. Poprzedni plik pozostaje bez zmian.")

    data = {
        "updatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "source": "espn",
        "season": SEASON,
        "players": sorted(result, key=lambda p: p["name"]),
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    tmp = OUT.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    tmp.replace(OUT)
    print(f"Zapisano {len(result)} zawodników do {OUT}")


if __name__ == "__main__":
    main()
