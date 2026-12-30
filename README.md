# LearnTone

Listen first. Test second. Master through repetition.

LearnTone is a mobile-first ear training website with an independent Music Theory section. The home screen starts a major and minor listening session. Choose Chords to compare major and minor, practise with feedback or take a 5, 10, 15 or 20-question test. Listen switches between Chords and Progressions, with pattern, root or key, repeats, announcements and continuous playback controls. Theory supports all 15 major key signatures, recall in both directions and building scales from memory. Progressions includes 13 numbered patterns across four levels. Melodies are planned. See [the checklist](ROADMAP.md).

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

1. Open Listen, choose Chords or Progressions and select your pattern. Pick Before group, After group or Off. Continuous playback repeats the same generated track. Set up and check playback before travelling.
2. With no saved labels, supported browsers use live English speech in the foreground. Timing and offline availability depend on the device. Live speech is outside the WAV, so it may pause or overlap, especially when another app is active. The piano plays on its own if speech is unavailable.
3. For voice inside the WAV, use Record missing labels in Listen over HTTPS or localhost. Grant microphone permission only if you want to record. Tap Record, say the displayed words once when prompted and let the 2.4-second recording finish. Check each label with Play. Use Delete to remove and re-record it. The site stores trimmed recordings in this browser under learntone.voice.* and never uploads them. Clear them separately from Reset progress. Deleting browser data also removes them.
4. Save all labels needed by your selection, then start a new session. Check the player says recorded prompts are included. Save WAV includes those recordings. Test the file in Files and test locking the phone separately in Safari and the installed site. Changing the selection can require additional labels.
5. For active practice select Unlimited, 10 or 20 questions. End practice opens a summary at any time. Reveals are counted separately. Speak answers announces the correct label after choosing or revealing. Tests never announce answers.

The audio engine uses public/voice.js to assemble recorded numbers and chord names into the session. A complete label set is required for embedded speech. Microphone capture uses MediaRecorder and Web Audio. No speech-generation API is needed by the site.

## Listening checklist

For the two-minute timing check choose Listen, both qualities, C, four repetitions, Announce off and continuous playback off. Start at low volume. Use a silent app like Notes when switching. Avoid competing media or force-quitting LearnTone during playback. Record iPhone model, iOS version, speaker or headphones, Low Power Mode and any interruption time.

| Check | Safari | Home Screen |
| --- | --- | --- |
| Play, pause, resume and seek back to zero. Hear four C majors followed by four C minors. | — | — |
| Lock immediately after starting. Listen for 45 seconds. Do changes continue every 12 seconds? | — | — |
| Check lock-screen title, pause, resume and seek if offered. Record missing controls separately. | — | — |
| Unlock, switch to Notes for 45 seconds and return. Check elapsed time and chord label. | — | — |
| Let playback finish at 2:00. Replay without overlap. | — | — |
| After offline setup, close the page or web app, enable airplane mode with Wi-Fi off, reopen and play. Restore Wi-Fi. | — | — |
| Try Save WAV. If Safari opens a preview use Share → Save to Files. Play the saved file while locked. | — | — |

If playback stops, note whether the timer froze, restarted or advanced silently. Compare Files playback with browser playback. A next experiment is to serve the same WAV as a seekable HTTPS resource supporting byte ranges instead of a blob URL. Test interruptions and longer sessions separately before relying on passive listening.

## Implementation and evidence

- public/learning.js defines root-relative triads [0,4,7] and [0,3,7], scale degrees, questions, scheduling and scoring. public/session.js renders at A4 = 440 Hz with C4 as the default root. Synthesised piano keys use slightly detuned strings, decaying partials and damped releases. Each chord uses four variations in strike timing, volume and release. The piano uses no third-party samples. Optional speech is separate from piano synthesis. This is a test timbre. Sampled piano selection and commercial licence review remain open.
- Each clip lasts two seconds. With announcements off, four attacks spaced 2.5 seconds apart form a 12-second group including a longer final rest. Five major/minor pairs fill one 22,050 Hz mono PCM16 WAV of 5,292,044 bytes. Memory grows with duration. Do not extend this approach to hour-long sessions without mobile profiling and chunking or compression.
- public/player.js creates one in-memory blob URL for the native HTML audio player and download. The play gesture starts a complete track. No background JavaScript timers schedule notes. The label follows playback time. Media Session metadata and controls are optional and browser-dependent.
- public/sw.js caches only the static shell and icons. Audio is generated on demand. Increment the cache version with shell changes and close all old tabs for activation. Browser storage can be evicted.
- scripts/ contains local development tooling only. The Render Blueprint runs the audio and site checks and publishes only **public**. No runtime server is required. Never publish the project root.
- npm test verifies rendered pitches, timing, silence, peak bounds, WAV structure, display mapping, certificate generation and static cache resource availability. macOS afinfo independently read a 120-second WAV. The sandbox denied listening sockets and headless Chrome aborted. The user heard the original track after locking their phone and described the sound as robotic. The revised sound needs a listening test. Offline restart, installation, controls and app switching remain unverified.

## Chord progressions

Open Progressions from Ear Training or use the shortcut on Home. Choose a level and major key. The Higher and Lower buttons preview the same pattern with different registers. Level 1 starts directly with chord 1. In levels 2–4 a single high tonic note establishes the key, followed by a pause and the numbered chords. The cue is the same across each level so it cannot identify which pattern starts on 1. With Random selected, previews use C and questions and listening groups choose a random key.

- public/progressions.js stores scale degrees, stacks diatonic thirds and shifts the complete triads on degrees 4 through 7 down an octave for the lower version. For example, in C major, 1–6 plays C4–E4–G4 then either A4–C5–E5 or A3–C4–E4.
- Listen covers a pattern or an entire level twice, alternating registers for each pattern at 80 BPM. The same renderer supplies both interactive examples and the continuous WAV. Practice reveals the answer and lets you compare the opposite register. Replay and retry preserve the original question.
- A 10-question test covers every pattern in the level in both registers. Five questions cannot cover every combination. Level mastery requires correct answers in both registers per pattern in addition to the usual test thresholds. Progression results are tracked separately from chord quality results.

## Learning and progress

- public/theory.js spells notes by key signature. public/app.js handles navigation and recall. Recall runs for two or three shuffled rounds (14 or 21 questions). Both ways checks each degree in both directions. The summary lists missed and revealed degrees. Whole-scale and individual recall scores are kept by key, independently of chord scores.
- Major key mastery uses three consecutive correct recall answers per degree across sessions, combining both question directions. Missing a degree resets only that degree. Reveals leave streaks unchanged. A separate perfect-session count requires every card answered correctly without reveals. Legacy totals remain visible but have no per-degree history. Progress → Major scales opens any of the 15 keys.
- Interactive playback uses Web Audio with the same PCM synthesis as offline rendering. Leaving the session stops playback. Locking the phone keeps the page open. The browser controls background support.
- Local storage key learntone.progress holds version 1 preferences, resumable sessions, exposure time, practice and test statistics, the last 100 test results and six activity entries. Clearing site data removes these. A reveal is ungraded. Resuming a question restarts its timer. Test retries also count toward the level totals.
- npm test includes a simulated UI walkthrough, all major key signatures, transposition, inversion, generated audio, persistence and score checks. Real-device verification is still needed. Try a random-root comparison, a five-question test with a retry, an F♯ major scale drill, light mode and an offline reload.

## Render deployment

The existing Render Static Site uses main and publishes only public. Run `bash scripts/publish.sh` from the project directory with GitHub authentication when ready to publish. It runs deployment tests, commits the listed project files and pushes main. The build command for manual Render configuration is `node --test test/session.test.js test/site.test.js test/learning.test.js test/flow.test.js`. The optional render.yaml defines the same deployment for Blueprint users. No second site is needed.

After a deploy, open the assigned HTTPS URL in Safari. The first visit can still use the previous cache. Close all LearnTone tabs and Home Screen windows and reopen to activate the new worker. Skip local certificate setup when using Render.
