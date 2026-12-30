# LearnTone

Listen first. Test second. Master through repetition.

LearnTone is a mobile-first ear training website with an independent Music Theory section. Home starts with major and minor and follows the selected listening path and pattern. Choose Chords to compare qualities on the same root, practise with feedback or take a 5, 10, 15 or 20-question test. Listen switches between Chords and Progressions, with pattern, root or key, repeats, announcements and continuous playback controls. Theory supports all 15 major key signatures, recall in both directions and building scales from memory. It also teaches chord spelling across 12 roots. Progressions includes 13 numbered patterns across four levels. Melodies are planned. See [the checklist](ROADMAP.md).

## Finding your way around

- Home offers both resume actions when a listening session and an ear exercise are unfinished. The latest one appears first. You can jump straight into scales or chord spelling.
- Ear Training uses the same Listen, Practise and Test controls for both paths. Expand Practice & test settings to change lengths and spoken feedback.
- Listen puts saved routines and resume controls above the session builder. Playback options below the builder control voice and looping.
- Theory keeps scale recall and chord spelling separate.
- Progress separates Chords, Progressions, Theory and History. Expand a level to inspect its scores without changing what plays next. Train level selects that level. History contains ear training tests and recent activity. Spelling results live under Theory.

## Run on your Mac

Use Node.js 20+ and the Mac's OpenSSL command. No packages, accounts or API keys are needed.

    cd /Users/tumisealamu/Projects/apps/learntone
    npm test
    npm start

Open http://127.0.0.1:4173/ on the Mac. Stop with Control-C. Opening public/index.html directly also allows a basic player check without the offline cache.

## Test on your iPhone over private Wi-Fi

A phone accessing the Mac's LAN address needs trusted HTTPS for the [service worker](https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerContainer/register). The Mac's localhost address refers to the phone itself on iPhone. Use your own trusted Wi-Fi with both devices connected, no guest isolation and no router port forwarding.

1. In the project folder run `npm run phone`. Allow incoming connections for Node if macOS asks. Leave the Mac awake and the terminal running. The command uses en0. If necessary use `LAN_IP=192.168.1.16 npm run phone` with the Mac's actual Wi-Fi IPv4 address.
2. Copy the full **LearnTone.cer** path printed in Terminal. In Finder press Shift-Command-G, paste the path and locate the file. AirDrop only this public certificate from your Mac to your own phone. Never send server.key or the folder.
3. Accept the profile on iPhone. In Settings open **Profile Downloaded** or **General → VPN & Device Management**. Confirm that the LearnTone name matches the unique name in Terminal before tapping Install and entering your passcode. This is a private test root. Only trust the certificate you just generated. If device policy prohibits this, skip installation and use the desktop test.
4. Under **Settings → General → About → Certificate Trust Settings**, enable full trust for this LearnTone root. [Apple's certificate instructions](https://support.apple.com/en-us/102390) explain this separate step. Trusting a root gives it authority to validate TLS certificates on the device. The launcher keeps its signing key only in memory during generation, signs one server certificate, and saves the server credentials under .local outside the published files. Certificates last seven days. An IP change or renewal requires removing the old profile and repeating setup.
5. In normal Safari open the exact HTTPS URL printed in Terminal, for example https://192.168.1.16:4173/. Allow local network access if requested. Stop if Safari reports a certificate warning. Check the IP, profile and trust switch. Wait for **Offline ready**. Run the checklist below with the **Browser** label.
6. Stop playback. In Safari tap **Share → Add to Home Screen**, enable **Open as Web App** if offered and tap **Add**. [Apple's installation guide](https://support.apple.com/guide/iphone/turn-a-website-into-an-app-iphea86e5236/ios) covers different Safari layouts. Launch the icon while online, confirm **Home Screen** and wait for **Offline ready**. Repeat the checklist.
7. After testing, stop the server with Control-C. Disable the LearnTone trust switch, then remove its profile in **General → VPN & Device Management**. Remove the test icon if finished. Keep .local private or discard it after removing trust.

## Hands-free listening and spoken answers

1. In Listen, choose Chords or Progressions. Guided listening plays repeated groups with optional announcements before or after. Audio flashcards play one example, wait 2–10 seconds, speak the answer and replay the identical example. The screen hides the answer until the reveal. Flashcards count toward listening time only.
2. Select a short session or 5, 10, 20 or 30 minutes. Extra time is distributed as rests between complete examples. Continuous playback repeats the generated file. Turn it off for a timed finish.
3. Built-in voice uses the offline cue synthesizer in public/speech.js. Preview voice plays the current selection. The voice sounds synthetic and uses no downloads or microphone. The same WAV contains both voice and piano. Device voice is an optional foreground setting in guided listening only. Device speech depends on the browser and is absent from downloaded audio.
4. To use your own voice, choose My recordings and record the displayed labels over HTTPS or localhost. Each tap records up to 2.4 seconds. Check with Play and remove with Delete. The site stores trimmed recordings in the current browser under learntone.voice.* and never uploads them. Clear them separately from Reset progress. The built-in voice covers incomplete sets. Saved WAVs include the selected voice.
5. Save routine stores a named set of listening settings on the device. Home shows the two most recently saved routines. Listen → Saved routines lists all of them. Tap one to play a fresh session without changing the other path’s level, key or pattern. Saving the same name offers to replace it. Delete a routine from Listen → Saved routines. A routine saves no generated audio. Resume session restores the actual order and position of your last track.
6. For active practice select Unlimited, 10 or 20 questions. End practice opens a summary at any time. Reveals are counted separately. Speak answers announces the correct label after choosing or revealing. Tests never announce answers.

The audio engine uses public/listening.js to schedule groups and public/voice.js to assemble numbers and chord names. No speech-generation API is needed by the site.

## Listening checklist

For the two-minute timing check choose Listen, Guided listening, both qualities, C, four repetitions, Short session, Announce off and continuous playback off. Start at low volume. Use a silent app like Notes when switching. Avoid competing media or force-quitting LearnTone during playback. Record iPhone model, iOS version, speaker or headphones, Low Power Mode and any interruption time.

| Check | Safari | Home Screen |
| --- | --- | --- |
| Play, pause, resume and seek back to zero. Hear four C majors followed by four C minors. | — | — |
| Lock immediately after starting. Listen for 45 seconds. Do changes continue every 12 seconds? | — | — |
| Check lock-screen title, pause, resume and seek if offered. Record missing controls separately. | — | — |
| Unlock, switch to Notes for 45 seconds and return. Check elapsed time and chord label. | — | — |
| Let playback finish at 2:00. Replay without overlap. | — | — |
| After offline setup, close the page or web app, enable airplane mode with Wi-Fi off, reopen and play. Restore Wi-Fi. | — | — |
| Run a five-minute flashcard routine with Built-in voice. Confirm speech and exact replay through several locked-screen answers. | — | — |
| Check saved routines launch from Home after an offline restart. Test 10, 20 and 30 minutes separately. | — | — |
| Try Save WAV. If Safari opens a preview use Share → Save to Files. Play the saved file while locked. | — | — |

If playback stops, note whether the timer froze, restarted or advanced silently. Compare Files playback with browser playback. A next experiment is to serve the same WAV as a seekable HTTPS resource supporting byte ranges instead of a blob URL. Test interruptions and longer sessions separately before relying on passive listening.

## Implementation and evidence

- public/learning.js derives root-relative semitone intervals and note letters from chord formulas and defines scale degrees, questions, scheduling and scoring. public/session.js renders at A4 = 440 Hz with C4 as the default root. Synthesised piano keys use slightly detuned strings, decaying partials and damped releases. Each chord uses four variations in strike timing, volume and release. The piano uses no third-party samples. Optional speech is separate from piano synthesis. This is a test timbre. Sampled piano selection and commercial licence review remain open.
- Each clip lasts two seconds. With announcements off, four attacks spaced 2.5 seconds apart form a 12-second group including a longer final rest. Five major/minor pairs fill one 22,050 Hz mono PCM16 WAV of 5,292,044 bytes. The file renderer assembles immutable Blob parts, reusing repeated examples, voice prompts and rests. A 30-minute PCM16 file is 79,380,044 bytes. Browser memory use can differ from file size. Profile iPhone memory before extending sessions.
- public/player.js creates one in-memory blob URL for the native HTML audio player and download. The play gesture starts a complete track. No background JavaScript timers schedule notes. The label follows playback time. Media Session metadata and controls are optional and browser-dependent.
- public/sw.js caches only the static shell and icons. Audio is generated on demand. Increment the cache version with shell changes and close all old tabs for activation. Browser storage can be evicted.
- scripts/ contains local development tooling only. The Render Blueprint runs the audio and site checks and publishes only **public**. No runtime server is required. Never publish the project root.
- npm test verifies rendered pitches, timing, silence, peak bounds, WAV structure, display mapping, certificate generation and static cache resource availability. macOS afinfo independently read a 120-second WAV. The sandbox denied listening sockets and headless Chrome aborted. The user heard the original track after locking their phone and described the sound as robotic. The revised sound needs a listening test. Offline restart, installation, controls and app switching remain unverified.

## Chord levels and theory

**Ear Training → Chords** offers eight unlocked levels. Each level has its own listening set, practice choices, tests and mastery calculation. Progress shows every level with the selected one expanded. Changing levels resets the listening pattern to the entire level. New scores extend the original local arrays, keeping major and minor at indices 0 and 1.

| Level | Qualities |
| --- | --- |
| 1 | Major, minor |
| 2 | Diminished, augmented |
| 3 | Sus2, sus4 |
| 4 | Major 7, minor 7 |
| 5 | Dominant 7, half-diminished 7 |
| 6 | Diminished 7, minor-major 7 |
| 7 | Major 6, minor 6, add9 |
| 8 | Major 9, minor 9, dominant 9 |

**Theory → Chords** shows the formula and notes for each quality. Tap a card to hear it. Random roots use C for study and randomise the test. Choose 5, 10 or 20 questions and enter the notes in root position, in order. C major is C · E · G. C add9 is C · E · G · D. Exact spelling matters, so C diminished 7 ends in B♭♭, even though A sounds the same. Use the expandable keyboard row for double accidentals.

Results include a review and a retry of missed questions. The last five summaries appear in Theory and Progress. Up to 100 summaries are stored locally, separately from scale recall and ear training. Leaving an unfinished spelling test discards the round. Check extended chord labels and the keyboard on an iPhone before release.

## Chord progressions

Open Progressions from Ear Training or use the shortcut on Home. Choose a level and major key. The Higher and Lower buttons preview the same upper voicings with different bass movement. Level 1 starts directly with chord 1. In levels 2–4 a single high tonic note establishes the key, followed by a pause and the numbered chords. The cue is the same across each level so it cannot identify which pattern starts on 1. With Random selected, previews use C and questions and listening groups choose a random key.

- public/progressions.js uses a root bass one octave below the original triad root. Lower drops the bass on degrees 4–7 another octave. Each upper triad is inverted to minimise the squared distances from the previous voices. In C major, 1–6 moves the bass from C3 to A3 or A2 while E4–G4–C5 moves to E4–A4–C5.
- public/session.js synthesises a soft electric piano and detuned pad, with a low-pass filter and four damped reverb delays. Each chord spans two beats. The bass and all three upper notes sound together once per change. Touch varies gently by chord position and stays consistent on replay. Overlapping releases sustain through changes and fade before the final rest. Single-chord exercises retain the original block piano.
- Short guided listening covers a pattern or an entire level twice, alternating registers for each pattern at 80 BPM. The same renderer supplies both interactive examples and the continuous WAV. Practice reveals the answer and lets you compare the opposite register. Replay and retry preserve the original question.
- A 10-question test covers every pattern in the level in both registers. Five questions cannot cover every combination. Level mastery requires correct answers in both registers per pattern in addition to the usual test thresholds. Progression results are tracked separately from chord quality results.

## Learning and progress

- public/theory.js spells notes by key signature. public/app.js handles navigation and recall. Recall runs for two or three shuffled rounds (14 or 21 questions). Both ways checks each degree in both directions. The summary lists missed and revealed degrees. Whole-scale and individual recall scores are kept by key, independently of chord scores.
- Major key mastery uses three consecutive correct recall answers per degree across sessions, combining both question directions. Missing a degree resets only that degree. Reveals leave streaks unchanged. A separate perfect-session count requires every card answered correctly without reveals. Legacy totals remain visible but have no per-degree history. Progress → Theory → Major scales opens any of the 15 keys.
- Interactive playback uses Web Audio with the same PCM synthesis as offline rendering. Leaving the session stops playback. Locking the phone keeps the page open. The browser controls background support.
- Local storage key learntone.progress holds version 1 preferences, named routines, resumable sessions, exposure time, practice and test statistics, the last 100 test results and six activity entries. Clearing site data removes these. A reveal is ungraded. Resuming a question restarts its timer. Test retries also count toward the level totals.
- npm test includes a simulated UI walkthrough, all major key signatures, transposition, inversion, generated audio, persistence and score checks. Real-device verification is still needed. Try a random-root comparison, a five-question test with a retry, an F♯ major scale drill, light mode and an offline reload.

## Render deployment

The existing Render Static Site uses main and publishes only public. Run `bash scripts/publish.sh` from the project directory with GitHub authentication when ready to publish. It runs deployment tests, commits the listed project files and pushes main. The build command for manual Render configuration is `node --test test/session.test.js test/site.test.js test/learning.test.js test/flow.test.js`. The optional render.yaml defines the same deployment for Blueprint users. No second site is needed.

After a deploy, open the assigned HTTPS URL in Safari. The first visit can still use the previous cache. Close all LearnTone tabs and Home Screen windows and reopen to activate the new worker. Skip local certificate setup when using Render.
