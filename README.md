# Japanese Speaking Practice

A personal Japanese practice app: Minna no Nihongo grammar (lessons 1–50), verbs and phrases from my Anki decks, listening practice and JLPT N5 practice tests. It installs on Android from Chrome and works offline. The microphone needs an internet connection.

## Lessons

The **Lessons** tab has every Minna no Nihongo lesson (1–50). Each lesson has **Learn it** (each grammar point explained, then quick questions) and **Homework** (a scored set with stars). Questions are fill-the-gap, build-the-sentence, meaning and listening. Every answer gets feedback: why a wrong choice is wrong, what the right answer is, and why. Missed questions come back at the end, and missed grammar points go into the day's Grammar reviews. The Lessons tab also has a **goal** card (N5 or N4, test date, answers a day, and progress through the lessons), a **weekly refresher** on older grammar you've missed most, and **shadowing** for each lesson (hear a sentence, say it back, see which parts came through). An **N4 track** adds N4 words (`n4.json`, 273) and kanji (153) quizzes, JLPT-style listening conversations (`listening.json`, 16), and a 20-question N4 practice test scored by section. Hand-written homework questions live in `lessons.json` (lessons 26–35 so far); other lessons use questions built from the grammar examples.

## Put it online with GitHub Pages

1. On github.com, click **New repository**. Name it `nihongo`, choose **Public**, then click **Create repository**.
2. On the new repository's page, click **uploading an existing file**. Drag in every file from this folder (the files themselves, not the folder), then click **Commit changes**.
3. Go to **Settings → Pages**. Under "Build and deployment", set Source to **Deploy from a branch**, Branch to **main** and folder to **/ (root)**, then click **Save**.
4. After a minute or two the app is live at `https://YOUR-USERNAME.github.io/nihongo/`.

## Install it on the phone

Open that address in Chrome, tap the **⋮** menu, then **Install app** (or **Add to home screen**).

## Move progress from the Claude version

1. In the Claude version, open **Settings → Back up or move your progress → Copy progress**.
2. In the installed app, open **Settings**, paste into the box, and press **Import** twice to confirm.

Use **Save backup file** now and then to keep a copy of your progress.

## Updating

To update the app, upload the changed files to the repository again. The installed app picks up the new version the next time it's opened online.

## Voices

The listening conversations use recordings made with VOICEVOX (https://voicevox.hiroshiba.jp/), non-commercial use. Credits: VOICEVOX:No.7, VOICEVOX:玄野武宏, VOICEVOX:雀松朱司, VOICEVOX:九州そら.

## Kanji readings

`readings.json` comes from the KANJIDIC and EDICT dictionary files, the property of the Electronic Dictionary Research and Development Group (https://www.edrdg.org/), used under the Group's licence.
