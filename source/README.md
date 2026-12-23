# How Astro is made

This folder holds everything needed to change the app. The pages the public sees are one level up.

| Folder | What is in it |
| --- | --- |
| `data/` | All of the content as plain text: words, sentences, silly machine, letters, riddles, jokes, volcano places, the 49 stories, and everything Astro says. `build_content.py` checks it and turns it into `content.json` and the list of lines to record. |
| `app/src/` | The app itself (React). `main.jsx` is the home screen and the daily adventure, `games.jsx` the games, `explore.jsx` the explore places, `stories.jsx` the storybooks, `mouth.jsx` the mouth pictures and warm-up, `grown.jsx` the grown-ups page, `mic.js` the listening, `audio.js` the voices. |
| `app/web/` | Page, styles and app files. |
| `app/tools/` | Test robots: `bot.py` plays a whole adventure, `sweep.py` taps at random in every place, `mictest2.py` talks into the microphone, `offline.py` pulls the plug, `upgrade.py` checks the change from the old app. |
| `voice/` | Recording (`make2.py`), single sounds (`make_sounds.py`), listening back (`verify.py`) and packing (`pack.py`). |

## Changing something

1. Edit the text in `data/`, then run `python3 data/build_content.py`.
2. Record any new lines: `python3 voice/make2.py us` and `python3 voice/make2.py uk`. Only lines that changed are recorded. This needs the Kokoro v1.0 model (Apache 2.0) and its voices, which are not in this folder.
3. `python3 voice/pack.py`, then `node app/build.mjs`, and copy `app/web/` one level up.
