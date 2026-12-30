# LearnTone

Listen first. Test second. Master through repetition.

LearnTone is a mobile-first ear training website. Phase 0 tests whether a single generated audio file keeps playing in Safari and in an installed web app. **Physical iPhone validation is pending.** Development stops here until those results are available. See [the checklist](ROADMAP.md).

## Run on your Mac

Use Node.js 20+ and the Mac's OpenSSL command. No packages, accounts or API keys are needed.

    cd /Users/tumisealamu/Projects/apps/learntone
    npm test
    npm start

Open http://127.0.0.1:4173/ on the Mac. Stop with Control-C. Opening public/index.html directly also allows a basic player check without the offline cache. The sandbox blocked Git initialisation. Run `git init` in the project folder if you want version control.

## Test on your iPhone over private Wi-Fi

A phone accessing the Mac's LAN address needs trusted HTTPS for the [service worker](https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerContainer/register). The Mac's localhost address refers to the phone itself on iPhone. Use your own trusted Wi-Fi with both devices connected, no guest isolation and no router port forwarding.

1. In the project folder run `npm run phone`. Allow incoming connections for Node if macOS asks. Leave the Mac awake and the terminal running. The command uses en0. If necessary use `LAN_IP=192.168.1.16 npm run phone` with the Mac's actual Wi-Fi IPv4 address.
2. Copy the full **LearnTone.cer** path printed in Terminal. In Finder press Shift-Command-G, paste the path and locate the file. AirDrop only this public certificate from your Mac to your own phone. Never send server.key or the folder.
3. Accept the profile on iPhone. In Settings open **Profile Downloaded** or **General → VPN & Device Management**. Confirm that the LearnTone name matches the unique name in Terminal before tapping Install and entering your passcode. This is a private test root. Only trust the certificate you just generated. If device policy prohibits this, skip installation and use the desktop test.
4. Under **Settings → General → About → Certificate Trust Settings**, enable full trust for this LearnTone root. [Apple's certificate instructions](https://support.apple.com/en-us/102390) explain this separate step. Trusting a root gives it authority to validate TLS certificates on the device. The launcher keeps its signing key only in memory during generation, signs one server certificate, and saves the server credentials under .local outside the published files. Certificates last seven days. An IP change or renewal requires removing the old profile and repeating setup.
5. In normal Safari open the exact HTTPS URL printed in Terminal, for example https://192.168.1.16:4173/. Allow local network access if requested. Stop if Safari reports a certificate warning. Check the IP, profile and trust switch. Wait for **Offline ready**. Run the checklist below with the **Browser** label.
6. Stop playback. In Safari tap **Share → Add to Home Screen**, enable **Open as Web App** if offered and tap **Add**. [Apple's installation guide](https://support.apple.com/guide/iphone/turn-a-website-into-an-app-iphea86e5236/ios) covers different Safari layouts. Launch the icon while online, confirm **Home Screen** and wait for **Offline ready**. Repeat the checklist.
7. After testing, stop the server with Control-C. Disable the LearnTone trust switch, then remove its profile in **General → VPN & Device Management**. Remove the test icon if finished. Keep .local private or discard it after removing trust.

## Listening checklist

Start at low volume. Use a silent app like Notes when switching. Avoid competing media or force-quitting LearnTone during playback. Record iPhone model, iOS version, speaker or headphones, Low Power Mode and any interruption time.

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

- public/session.js defines root-relative triads [0,4,7] and [0,3,7] over MIDI 60, tuned to A4 = 440 Hz. Two synthesised piano-like clips use decaying harmonics and damped releases. No recordings, third-party libraries or speech are used. This is a test timbre. Sampled piano selection and commercial licence review remain open.
- Each clip lasts two seconds. Four attacks spaced 2.5 seconds apart form a 12-second group including a longer final rest. Five major/minor pairs fill one 22,050 Hz mono PCM16 WAV of 5,292,044 bytes. Memory grows with duration. Do not extend this approach to hour-long sessions without mobile profiling and chunking or compression.
- public/player.js creates one in-memory blob URL for the native HTML audio player and download. The play gesture starts a complete track. No background JavaScript timers schedule notes. The label follows playback time. Media Session metadata and controls are optional and browser-dependent.
- public/sw.js caches only the static shell and icons. Audio is regenerated on load. Increment the cache version with shell changes and close all old tabs for activation. Browser storage can be evicted.
- scripts/ contains local development tooling only. The Render Blueprint runs the audio and site checks and publishes only **public**. No runtime server is required. Never publish the project root.
- npm test verifies rendered pitches, timing, silence, peak bounds, WAV structure, display mapping, certificate generation and static cache resource availability. macOS afinfo independently read a 120-second WAV. The sandbox denied listening sockets and headless Chrome aborted. No live HTTP or HTTPS connection, browser playback, offline restart, installation, audio quality or physical device behaviour has been verified.

## Planned architecture

Keep theory and scheduling independent of the interface. Use semitone intervals for chord quality and scale degrees for major-key progressions and melodies. Share the event timeline between interactive Web Audio and passive rendering. Separate exercises, answer validation and versioned local progress from the PWA shell. Track listening exposure independently of assessed mastery. Add typed modules and tooling as the curriculum grows. No backend is needed for the planned MVP.

## Render deployment

Use a private GitHub repository named t2wayvv/learntone, either empty or initialised with GitHub's default README. From the project root run `bash scripts/publish.sh` with GitHub authentication configured. The script preserves the starter commit, replaces the default heading with this guide, tests the site, commits the listed project files and pushes main without force.

In Render choose New → Blueprint, connect t2wayvv/learntone and use render.yaml on main. Check the preview contains only a static site and no paid resources. Apply and open the assigned HTTPS URL in Safari. Follow the listening checklist above for both Safari and the Home Screen icon. Skip local certificate setup when using Render. Future pushes to main deploy through Render. Bump the service worker cache version whenever public files change.
