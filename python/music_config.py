
# JARVIS MUSIC CONFIGURATION DATABASE
# MAINTAINED BY: YASH (CODE FREE MOBILE)

music_database = {
    "blue": {
        "title": "Blue",
        "artist": "Yung Kai",
        "url": "https://youtu.be/4adZ7AguVcw?si=_4TlubksjYzThIrO1",
        "genre": "Pop"
    },
    "default_playlist": [
        "https://youtube.com/playlist?list=PLmcI3nuyE8iQ"
    ]
}

def get_music_url(query):
    query = query.lower()
    if "blue" in query:
        return music_database["blue"]["url"]
    return None
