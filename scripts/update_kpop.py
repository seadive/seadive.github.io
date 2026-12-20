"""Fetch live YouTube views for the K-pop comeback songs and save a summary.

Runs every day from .github/workflows/update-kpop.yml. Reads the song list
from data/kpop_songs.csv and writes data/kpop_live.json, which the projects
page shows in its "live numbers" box. Needs the YOUTUBE_API_KEY environment
variable (a GitHub Actions secret). Same steps as the Colab notebook, written
with Python's built-in tools so nothing needs installing.
"""
import csv
import json
import os
import statistics
import urllib.parse
import urllib.request
from datetime import date, datetime, timezone

SONGS = "data/kpop_songs.csv"
OUT = "data/kpop_live.json"


def fetch_views(ids, key):
    # Ask YouTube for all videos in one request (up to 50 IDs allowed).
    params = urllib.parse.urlencode({"part": "statistics", "id": ",".join(ids), "key": key})
    with urllib.request.urlopen("https://www.googleapis.com/youtube/v3/videos?" + params, timeout=30) as r:
        data = json.load(r)
    return {item["id"]: int(item["statistics"]["viewCount"]) for item in data["items"]}


def averages(songs, column):
    # Like df.groupby(column)["Views per Day"]: mean and median for each group.
    groups = {}
    for s in songs:
        groups.setdefault(s[column], []).append(s["views_per_day"])
    out = [{"name": name, "songs": len(v), "mean": round(statistics.mean(v)), "median": round(statistics.median(v))}
           for name, v in groups.items()]
    return sorted(out, key=lambda g: g["mean"], reverse=True)


def main():
    with open(SONGS, newline="", encoding="utf-8") as f:
        songs = list(csv.DictReader(f))
    views = fetch_views([s["Video ID"] for s in songs], os.environ["YOUTUBE_API_KEY"])

    today = date.today()
    result = []
    for s in songs:
        if s["Video ID"] not in views:
            raise SystemExit(f"No views returned for {s['Song']} ({s['Video ID']})")
        released = datetime.strptime(s["Release Date"], "%m/%d/%Y").date()
        days = (today - released).days
        result.append({"group": s["Group"], "song": s["Song"], "tone": s["Color Tone"],
                       "views": views[s["Video ID"]], "days": days,
                       "views_per_day": round(views[s["Video ID"]] / days)})
    result.sort(key=lambda s: s["views_per_day"], reverse=True)

    tones = averages(result, "tone")
    by_median = sorted(tones, key=lambda t: t["median"], reverse=True)
    summary = {
        "updated": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%MZ"),
        "top_songs": result[:5],
        "groups": averages(result, "group"),
        "tones": tones,
        "tone_leader_mean": tones[0]["name"],
        "tone_leader_median": by_median[0]["name"],
        "tone_ratio": round(tones[0]["mean"] / tones[1]["mean"], 1),
        "songs": result,
    }
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(summary, f, indent=1, ensure_ascii=False)
    print(f"Top song: {result[0]['song']} ({result[0]['views_per_day']:,}/day)")


if __name__ == "__main__":
    main()
