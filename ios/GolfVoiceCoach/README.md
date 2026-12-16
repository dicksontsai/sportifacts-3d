# Voice coach (first test)

A phone app for practising on your own. The phone stands on a tripod, you
wear wireless earbuds, and you talk to it:

1. Say **"start"**. The coach answers "Recording."
2. Swing, as many times as you like.
3. Say **"stop"**. The coach tells you what it measured.

Say **"repeat"** to hear the last feedback again. The buttons on screen do
the same things as the voice commands.

## What this first test measures

Only tempo: how long the backswing and the downswing took, and the ratio
between them, compared with the 3 to 1 tempo the Golf Swing Lab model uses.
The point of this version is to prove the whole loop works outdoors: hearing
you from the tee, recording, following your body, and talking back. Swing
positions come next.

The coach follows your hands. A swing is: hands still at address, hands move
away and up, hands turn around at the top, hands come back through where they
started. So hold still for a moment before each swing.

## Running it on your phone

You need a Mac with Xcode 26 or newer (it is built and checked with 26.6 and
27.1), and a phone on iOS 17 or newer.

1. Open `GolfVoiceCoach.xcodeproj`.
2. Click the project at the top of the left sidebar, pick the
   **GolfVoiceCoach** target, open **Signing & Capabilities**, and choose
   your team. A free personal team works.
3. If Xcode says the bundle identifier is taken, change it to anything
   unique.
4. Plug in the phone, choose it as the run destination, and press Run.
5. The first time, the phone asks for the camera, the microphone and speech
   recognition. Allow all three.

The simulator has no camera, so the app only does something useful on a real
phone.

## Setting up at the range

- Stand the phone upright. The back camera is used by default; the button at
  the bottom right switches to the front camera if you want to see yourself.
- Step back until the top card says "Whole body in view". The green skeleton
  shows what the coach is following.
- Connect your earbuds before you open the app. The top card names the
  microphone in use. Without earbuds the phone's own microphone and speaker
  are used, which only works from close by.
- The app has to stay on screen. It keeps the screen awake by itself.

## Where things are kept

Every take is listed under **Takes**, with its video (no sound), what the
coach said and the numbers. Videos are also visible in the Files app, under
this app's folder.

## Layout

| Path | What it is |
| --- | --- |
| `GolfVoiceCoach/Core/` | No camera or microphone needed: finding swings, reading commands, wording feedback. |
| `GolfVoiceCoach/VoiceListener.swift` | Listens for commands, with speech turned into text on the phone. |
| `GolfVoiceCoach/Speaker.swift` | The coach's voice. |
| `GolfVoiceCoach/CameraRecorder.swift` | Camera and video file. |
| `GolfVoiceCoach/PoseTracker.swift` | Finds body joints in each frame, on the phone. |
| `GolfVoiceCoach/CoachSession.swift` | Ties the above together. |
| `Tests/CoachCoreTests/` | Tests for `Core`, run with `swift test` from this folder. |

## Known limits of this version

- Timings come from made-up swings with known answers, not yet from real
  video. On those, the downswing reads about 0.02 seconds long, so a true
  3 to 1 swing reads near 2.7 to 1. Expect to tune this against real swings.
- The hands turn around slightly before the club does, so hand tempo and
  club tempo are not the same number.
- The coach follows the first person it finds. Someone else in the picture
  can confuse it.
- You cannot interrupt the coach while it is talking.
