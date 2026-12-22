# Dead Drop

A third-person shooter that runs in the browser. You rappel down the outside of a tower and shoot in through the windows. Every floor down is another year back.

![Title screen](docs/title.jpg)

Your name is Kade. Your boss, Voss, has just had you thrown off the job and the roof. The only way out is down, and the tower keeps everything that was ever there before.

Eight floors, eight eras, eight bosses. Each era is drawn in its own art style.

| | |
|---|---|
| ![Head office](docs/1-office.jpg) **Now.** Head office, drawn as film | ![Casino](docs/2-casino.jpg) **1986.** The Fortune casino, on VHS |
| ![TV studio](docs/3-studio.jpg) **1967.** Television studio, as pop art | ![War room](docs/4-war-room.jpg) **1944.** The war room, as newsreel |
| ![Opera house](docs/5-opera.jpg) **1889.** The opera house, as an etching | ![Wreck](docs/6-wreck.jpg) **1718.** The wreck, in oil paint |
| ![Castle](docs/7-castle.jpg) **1573.** The castle, in ink | ![The other roof](docs/8-other-roof.jpg) **?** The other roof |

## Play it

There is no build step. Serve the folder and open it:

```bash
git clone https://github.com/hollowgarcon/deaddrop.git
cd deaddrop
python3 -m http.server 8000
```

Then go to <http://localhost:8000>. Opening `index.html` straight from disk won't work, because browsers block JavaScript modules on `file://`.

You need a browser with WebGL 2, a keyboard and a connection (Three.js and the fonts load from the web). It was tuned for a recent MacBook, and it lowers its own resolution if your machine struggles.

## Controls

| Key | What it does |
|---|---|
| `A` `D` | Run along the wall |
| `W` `S` | Climb and drop |
| Mouse, touchpad or arrow keys | Aim |
| `Space` or click | Shoot |
| `Shift` | Dive off the wall. The world slows down, your aim doesn't |
| `R` | Reload. Press it again as the bar crosses the bright part for a faster reload and harder hits |
| `E` | Hang upside down to hit harder |
| `F` | Pull someone out through the window |
| `M` | Sound on or off |
| `Esc` | Pause, and pick a floor you have reached |

## How it plays

- **Stay unseen and it stays quiet.** You arrive on every floor in stealth. If nobody raises the alarm, the next storey down is still in the dark too.
- **Kills are how you heal.** Waiting barely helps. Headshots and kills on stunned enemies pay the most, and kills also refill your slow motion.
- **Where you aim matters.** A leg shot drops them. A headshot stuns them.
- **Keep moving.** Enemies miss when you run and get very accurate when you hang still.
- **Orange means danger.** So does your rope, in its own way.

## How it's built

Plain JavaScript modules and [Three.js](https://threejs.org) 0.187. No framework, no bundler.

| File | What's in it |
|---|---|
| `js/main.js` | Game loop, input, camera, shooting, HUD |
| `js/actors.js` | The hero, weapons, enemies, navigation |
| `js/bosses.js`, `js/bosses2.js` | One class per boss |
| `js/floors.js`, `js/floors2.js` | The eight floors |
| `js/styles.js` | The render pipeline and one full-screen shader per era |
| `js/people.js` | Characters: skinning, inverse kinematics, ragdolls, facial expression |
| `js/world.js` | Sky, city, tower and glass shaders |
| `js/moments.js`, `js/twists.js` | The big set piece and the rule change on each floor |
| `js/stealth.js` | Patrols, torches, alarms |
| `js/ending.js` | The way down (spoilers) |
| `js/voice.js`, `js/audio.js` | Who speaks when, adaptive music, sound |

A few details worth a look:

- Characters have no animation files. Every run, climb, reload and flinch is posed in code, then handed to a ragdoll on death.
- The scene's alpha channel works as a mask, so the rope and danger warnings stay solid orange in every art style.
- The glass reflects the city behind you, cracks where you hit it, then bulges before it bursts.

## Credits

Designed and directed by **Dimas Aryo**. Built with Claude. Voices, music and most sound effects made with [ElevenLabs](https://elevenlabs.io).

Third-party work is listed in [THIRD_PARTY.md](THIRD_PARTY.md).
