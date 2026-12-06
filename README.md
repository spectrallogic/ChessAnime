# ChessAnime

**[Play now](https://spectrallogic.github.io/ChessAnime/)**

A browser chess game with anime pixel-art pieces, parallax arenas, capture fights, comic cutscenes, and music that follows the board. No install. No account.

It sits next to the rest of the owner's games on [spectrallogic.github.io](https://spectrallogic.github.io/).

The stack matches [League of Peas](https://github.com/spectrallogic/LeagueOfPeas) and [MiniBackrooms](https://github.com/spectrallogic/MiniBackrooms): TypeScript, Vite, tests with `tsx`, and a GitHub Actions deploy to Pages. Online games use PeerJS WebRTC with a public MQTT relay when the phones cannot open a direct path. There is no game server.

## How to play

Click a piece, then a highlighted square. Or click another of your pieces to change your mind.

The rules are ordinary chess, including:

- castling, including the checks on the squares the king crosses
- en passant
- promotion, and you pick the piece
- check, checkmate, and stalemate
- threefold repetition
- the 50-move rule
- insufficient material (king vs king, king and minor vs king, and opposite-colored bishops are not called insufficient, because mate still exists)

## Modes

- **CPU.** Five moods. Lantern daydreams and hangs pieces. Breeze looks one move further. Storm punishes loose pieces. Moon and Eclipse search deeper in a web worker, with iterative deepening and a clock so the tab stays responsive.
- **Pass and play.** One device. The board can flip each turn.
- **Online.** Create a room, share the code or the link, and the guest joins. The host's color and arena travel with the start message. WebRTC carries the moves when it connects. A public MQTT broker (HiveMQ, then EMQX) carries them when it does not. Either side can resign or offer a draw.

Clocks, when you turn them on, are 10 minutes. Online clocks are shown on each device. They are not a rated arbiter.

## Controls

| Action | How |
| --- | --- |
| Move | Click a piece, then a square |
| Promote | Pick the character. Queen, rook, bishop, or knight |
| Undo | Button, or `U`, in CPU and pass-and-play |
| Skip a fight or cutscene | Skip button, or `Esc` |
| Leave a game | Menu, or `Esc` when nothing is playing |
| Draw / resign | Buttons on the side panel |

## The board

Two houses share the squares.

**Dawn, the Choir of the First Lantern** (White): Aiko the lantern page, Ren the fox cavalier, Hana the shrine archer, Tetsu the gate captain, Seraphine the ribbon saint, and Sora the dawn sovereign.

**Night, the House of Velvet Eclipse** (Black): Kage the ink spark, Vesper the dusk duelist, Nyx the star oracle, Grimm the mantle baron, Noir the waltz duchess, and Lumen the candle count.

Each character has a weapon and at least four fight styles: a rush, a wide arc, a leap, and a gag. A capture picks one at random. Knockouts are cartoon stars and a bow, not gore.

Arenas, from the settings and the new-game screens: Moonlit Shrine, Crimson Nave, Sakura Dojo, Starlit Abyss, Bamboo Rain. The backgrounds are layered and drift. With motion reduced they drift slowly and drop the weather.

## Accessibility

- **Reduce flashing & motion** starts off. Turn it on to drop screen shake, speed lines, flashes, hit-stop, and squash. Fights, cutscenes, and the slow arena drift remain.
- Flashes are warm and short. There is no red strobe.
- Music and effect sliders are separate. The first click starts the audio, which browsers require.

## Music

The score is synthesized in the browser with WebAudio. Layered stems (bass, harmony, melody, pulse, tension, brass, a scare drone, an elevator voice, and a fanfare) crossfade when the position changes. Nothing is a recording, so there is nothing to license.

A capture pushes the mix toward a serious Beethoven-like motif. If nobody else is taken, that color fades over the next few quiet moves. Several captures in a row switch into a Grieg-like build and raise the tempo. A long quiet stretch, or pieces stepping back and forth, drops into original elevator classical. A lone king, while the other side still has pieces, gets a Holst-like drone. Promoting to a queen ducks everything else for a fanfare.

The banner on the right names the state the mixer chose. Higher rows in the table win when several things are true at once. Capture energy still tints the stems underneath, unless the moment is a coronation or a mate.

Motifs, and the public-domain ideas they nod at:

| Motif | Idea |
| --- | --- |
| air | A calm line in the manner of Bach's Air |
| spring | A bright figure in the manner of Vivaldi's Spring |
| fate | The short-short-short-long shape from Beethoven's Fifth |
| mountain | A minor ostinato in the manner of Grieg's Hall of the Mountain King |
| mars | A low pulse in the manner of Holst's Mars |
| aquarium | Floating arpeggios in the manner of Saint-Saëns |
| promenade | A walking tune in the manner of Mussorgsky |
| macabre | A light minor waltz, original |
| elevator | Original hold music, on purpose |
| fanfare | Original brass arpeggio |
| comic | Original pizzicato shrug |

### Music states

| State | What it answers | Motif |
| --- | --- | --- |
| Checkmate | The duel is over. A short triumphant cadence, then the hall exhales. | fanfare |
| Stalemate | Nobody wins. The orchestra shrugs and plays a puzzled comic cadence. | comic |
| Fifty-move draw | The long walk ends. Strings thin out into a tired cadence. | aquarium |
| Threefold draw | The same scene three times. The motif loops and then gently stops. | air |
| Insufficient material | Not enough left to fight. A soft open fifth, then quiet. | aquarium |
| Queen promotion | A pawn becomes a queen. Fanfare: it is happening. | fanfare |
| Mate in one | The finish is sitting there. Brass holds a bright, shaky chord. | fate |
| Lone king in danger | One king, and the other side still has an army. Low drums and a scary drone. | mars |
| Smothered king | A knight check with nowhere to step. The air gets small and close. | macabre |
| Double check | Two attackers at once. The motif jumps and the pulse doubles. | fate |
| Capture storm | Captures in a row. The music builds like a chase scene and does not let go. | mountain |
| Sacrifice | Material offered on purpose. A suspended chord, then a brighter answer. | fate |
| Royal fork | A knight eyes the king and the queen together. Mischief in the brass. | comic |
| Discovered check | Someone stepped aside and the check was hiding. A sudden accent. | fate |
| Check | The king is touched. Strings lean in and the melody turns minor. | fate |
| Queen trade | Both queens leave. The texture thins, like a ballroom after the waltz. | promenade |
| Comeback | Down a piece, then suddenly not. Hope climbs back into the tune. | spring |
| Blunder | A piece left behind. The orchestra winces, comically, then carries on. | comic |
| Time pressure | The clock is thin. A ticking pulse under a hurried classical line. | mars |
| King hunt | The king is chased across the board. Ostinato, no time to breathe. | mars |
| Endgame race | Passed pawns on both wings. Two melodies run toward the last rank. | spring |
| Near stalemate | Almost no legal moves, and not check. A nervous, tiny melody. | comic |
| Perpetual checks | Check, check, check. The phrase repeats until it becomes funny. | macabre |
| Back-rank threat | The king is home and the door is stuck. Low brass watches the last rank. | macabre |
| Fork | One piece, two targets. A playful accent, then a serious answer. | spring |
| Pin | A piece cannot move without exposing the king. The harmony holds still. | air |
| Skewer | A valuable piece must step off a ray. The line slides downward. | fate |
| En passant | The sideways capture. A quick ornamental turn in the melody. | spring |
| Underpromotion | Not a queen. The fanfare starts, notices, and laughs. | comic |
| First capture | The first piece falls. The bright opening darkens into something serious. | fate |
| Castle | The king tucks away and a rook wakes up. A processional, doors and drums. | promenade |
| Opposite castles | Kings on different wings. Two choirs, and a storm between them. | macabre |
| Hanging piece | Something is loose. A questioning phrase, waiting for the grab. | comic |
| Passed pawn | A pawn with a clear road. The melody starts walking and will not stop. | spring |
| Gambit | A pawn offered in the opening. Light, daring, a little smug. | spring |
| Fifty-move tension | The move counter is getting old. The tune grows threadbare. | aquarium |
| Repetition looming | This position has happened before. The motif winks and repeats a bar. | air |
| King dance | The kings shuffle back and forth. Peekaboo, in very polite chords. | elevator |
| Shuffle | Pieces step forth and back. Elevator classical: pleasant, and a bit bored. | elevator |
| Long quiet | No captures for a long stretch. The score drifts into muzak with a wig. | elevator |
| Capture | A piece is taken. The tone turns serious, and it will fade if the fight calms down. | fate |
| After the capture | The serious color is still in the room, but it is leaving if nobody else falls. | fate |
| Queens on the board | Both queens are still out, watching each other. Elegant and sharp. | macabre |
| Rook endgame | Rooks and pawns. Open files, long notes, a practical kind of drama. | promenade |
| Minor-piece endgame | Knights and bishops left to talk. Light, precise, a little sly. | aquarium |
| Bishop pair | Two bishops against one. The harmony opens into wider intervals. | air |
| Knight outpost | A knight sits where no pawn can bother it. A smug little fanfare. | comic |
| Opening theory | A known first chapter. Bright, confident, still introducing the themes. | spring |
| Development | Pieces leave home. The orchestra fills in, one desk at a time. | air |
| Center claim | A pawn takes the middle. Simple, sunny, ready for trouble. | spring |
| Calm classical | Nothing loud is happening. A public-domain air, patiently. | air |

## Cutscenes

On the normal setting a cutscene plays about every 3 or 4 moves. Often is every other move. Rare is about every 10 to 13. Off is off. Skip is always there. Discovered scenes are stored in this browser and listed in the gallery, discovered ones first.

Each scene is a choreography: the lines stay in `src/cutscenes.ts`, and `src/choreo.ts` turns every scene into a beat list so both characters move for the whole scene. Humorous scenes add pratfalls, double-takes, and squash. Capture fights use four choreographies per piece type. Character sheets, backgrounds, FX, piece tiles, and the board frame live in `assets/gen/` and are named by `assets/gen/manifest.json`. Strips face right and are flipped for the other side. Slash and impact FX draw with a lighter blend. A missing file keeps the built-in sprite. Weights are common 10, uncommon 6, rare 3.8, and a scene that matches the position is boosted. Across a few hundred simulated games, the typical rare scene shows up about once every 15 games, inside the "about once every 10–20 games" band, so the gallery keeps growing.

The library has 125 scenes. More than half are the rare tier. A bit over half are jokes: rice balls, formal complaints, peekaboo kings, a pawn that wants a receipt. The rest are straight anime drama. No gore.

### Cutscene list

| Scene | Rarity | Humor | Tags |
| --- | --- | --- | --- |
| The First Bell | common | yes | opening |
| Sorry, The Spear | common | yes | opening |
| Tea Before Tactics | common | yes | opening |
| The Map Was Upside Down | common | yes | opening |
| Unsolicited Scroll | common | yes |  |
| Stretch Break | common | yes |  |
| Emergency Rice Ball | common | yes |  |
| The Moon Has Notes | common |  |  |
| King to the Corner | common |  | castle |
| Huddle | common | yes |  |
| Petal Drift | common |  |  |
| How Many Candles | common | yes |  |
| Ink on the Gloves | common | yes |  |
| Soft Cheer | common |  |  |
| Warm Up | common | yes | opening |
| Rival Stare | common |  |  |
| Field Notebook | common | yes |  |
| The Gate Opens | common |  | castle |
| First Step | common |  | opening |
| Crowd Whispers | common |  |  |
| Banner Wave | common |  |  |
| Lucky Ofuda | common | yes |  |
| Soft Drums | common |  |  |
| Check Bell | common |  | check |
| A Bow, Then the Blow | uncommon |  | capture |
| Two Plates, One Fork | uncommon | yes | fork |
| Lantern on the Altar | uncommon |  | sacrifice |
| Curtain Aside | uncommon |  | discovered |
| Castle Toast | uncommon | yes | castle |
| Recital | uncommon |  | opening |
| Thin Clock | uncommon |  | time |
| Sideways, Excuse Me | uncommon | yes | enPassant |
| Pawn, On Purpose | uncommon | yes | gambit, opening |
| The Door Sticks | uncommon |  | backRank |
| Loose Change | uncommon | yes | hanging |
| Two Horizons | uncommon |  | oppositeCastle |
| Threadbare | uncommon |  | fifty |
| This Again | uncommon | yes | repetition |
| Queens, Watching | uncommon |  | queens |
| Small Talk | uncommon |  | minorEnd |
| The Smug Knight | uncommon | yes | outpost |
| Known Verse | uncommon |  | opening |
| Two Bells | uncommon |  | doubleCheck |
| Quiet Chapter | uncommon |  | quiet |
| Clouds Gather | uncommon |  | midgame |
| Dawn Chorus | common |  | white |
| Velvet House | common |  | black |
| Winner Takes Lunch | rare | yes | capture |
| Peekaboo | rare | yes | kingDance, shuffle |
| Bonk With The Fan | rare | yes | capture |
| KO By Rice Ball | rare | yes | capture |
| The Hat Toss | rare | yes | capture |
| Cape Physics | rare | yes | capture |
| Monocle Fog | rare | yes | capture |
| Candle Sneeze | rare | yes | check |
| Fox Commentary | rare | yes | development |
| Charm Stuck to the Forehead | rare | yes | pin |
| Shield Versus Doorway | rare | yes | castle |
| Not the Queen?! | rare | yes | underPromo, promotion |
| The Spotlight | rare |  | mateInOne, check |
| One Crown | rare |  | loneKingDanger, loneKing |
| Tea for Three | rare | yes | royalFork, fork |
| Check, Check, Yawn | rare | yes | perpetual, check |
| Sand in the Lantern | rare |  | time |
| Chorus Returns | rare |  | comeback |
| En Passant Apology Card | rare | yes | enPassant, capture |
| Instant Ballad | rare | yes | blunder |
| Pen Pals | rare | yes | oppositeCastle |
| The Pawn Wants a Receipt | rare | yes | gambit |
| Knock Knock | rare |  | backRank |
| Scarf of Vulnerability | rare | yes | hanging |
| Passed Pawn Fanclub | rare | yes | passedPawn |
| Picnic at Move Forty | rare | yes | fifty |
| Encore | rare | yes | repetition, shuffle |
| Rent Is Due | rare | yes | outpost |
| Lullaby for Minors | rare |  | minorEnd |
| Rooks Invent Elevator Music | rare | yes | rookEnd, quiet |
| One-Line Poem | rare |  | check |
| Storm Chain | rare |  | capture |
| It Is Happening | rare |  | queenPromo, promotion |
| Lullaby Behind the Pawns | rare |  | castle |
| First Lantern Down | rare |  | firstBlood, capture |
| Muzak With a Wig | rare | yes | shuffle, quiet |
| Moonlit Hunt | rare |  | kingHunt, check |
| Gasp in Unison | rare |  | discovered, check |
| Today's Specials | rare | yes | fork |
| Living Statue | rare |  | pin |
| After You, Your Majesty | rare | yes | skewer |
| Comeback Bento | rare | yes | comeback |
| Stars of Regret | rare | yes | blunder, capture |
| Soft Scary | rare |  | loneKingDanger |
| Last Caption | rare |  | checkmate |
| The Bow That Draws | rare | yes | stalemate |
| Not Enough For a Fight | rare | yes | insufficient |
| Third Time Is a Bow | rare | yes | repetition |
| Accepted | rare |  | sacrifice, capture |
| Duet | rare |  | doubleCheck, check |
| Pie on Both Wings | rare | yes | oppositeCastle |
| Crowd, Quietly Losing It | rare |  | queenPromo |
| Knight Party | rare | yes | underPromo |
| Hold Music | rare | yes | quiet, shuffle |
| Fan of Warning | uncommon | yes | check |
| Constellation | uncommon |  | capture |
| Both Houses Bow | common | yes | opening, white, black |
| Fork With a Sorry | rare | yes | fork, capture |
| Picnic Under a Pin | rare | yes | pin |
| The Offered Note | rare |  | sacrifice |
| Lanterns Relit | rare |  | comeback |
| Caption: Oh No | rare | yes | blunder |
| Hurry, But Pretty | uncommon |  | time |
| Lullaby for a Lone King | rare |  | loneKingDanger |
| Whispered Ending | rare |  | mateInOne |
| One More Peek | rare | yes | kingDance |
| Star Exit | common |  | capture |
| Ribbon on the King | uncommon |  | check |
| Friends in the Corner | common | yes | castle |
| Firefly Overture | common |  | opening |
| Koi Pond Theory | uncommon |  | quiet |
| Endgame Bow | uncommon |  | endgame |
| Laugh in the Middlegame | rare | yes | midgame |
| Exit, Stage Star | rare | yes | capture |
| Back and Forth | rare | yes | shuffle, kingDance |
| Build the Chorus | rare |  | capture |
| The Hall Goes Quiet | rare |  | loneKing |
| OMG, Coronation | rare |  | queenPromo, promotion |

## Develop

```bash
npm install
npm test
npm run dev
npm run build
```

`npm test` runs the rules (perft on the start position, Kiwipete, and the standard promotion and endgame positions), game-end detection, the music mixer, cutscene counts and rarity, and the online message reducer. The production build is `tsc` plus Vite.

## Deploy

The workflow in `.github/workflows/pages.yml` runs the tests, builds with `VITE_BASE=/ChessAnime/`, and deploys to GitHub Pages on pushes to `main`.

In the repository settings, set **Pages → Build and deployment → Source** to **GitHub Actions** if it is not already. The first green run on `main` publishes the site.

## Credits

Pixel art, arenas, fights, cutscenes, and the synthesizer arrangements are original to this project. The motifs above are short original arrangements in the manner of public-domain classics (Bach, Vivaldi, Beethoven, Grieg, Holst, Saint-Saëns, Mussorgsky). No samples, no recordings, no third-party sprites.
