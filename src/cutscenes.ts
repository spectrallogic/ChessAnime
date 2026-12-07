/**
 * Archived panel library. The live game does not play these.
 * Captures, checks, castles, and promotions use the move-driven duel in duel.ts.
 * cutsceneDue still decides how often a duel is allowed.
 */

export type Rarity = 'common' | 'uncommon' | 'rare';
export type Frequency = 'often' | 'normal' | 'rare' | 'off';
export type PanelEffect = 'zoom' | 'lines' | 'impact' | 'sparkle' | 'sweat' | 'heart' | 'quiet' | 'pan';

export interface Panel {
  effect: PanelEffect;
  speaker: string;
  caption: string;
  line: string;
}

export interface Cutscene {
  id: string;
  title: string;
  rarity: Rarity;
  humor: boolean;
  tags: string[];
  panels: Panel[];
}

export const RARITY_WEIGHT: Record<Rarity, number> = {
  common: 10,
  uncommon: 6,
  rare: 3.8,
};

const RAW = `
first-bell|common|h|story,opening|The First Bell
zoom|narrator|Dawn hits the board.|Every piece pretends they were not napping.
sparkle|pawn|Aiko bows with the spear.|I brought a lantern and a serious face. Both are heavy.

spear-sorry|common|h|story,opening|Sorry, The Spear
sweat|pawn|The page trips on the first step.|That square was farther than the manual said.
heart|king|Sora catches the lantern.|Leave the fire with me. You keep the courage.

tea-first|common|h|story,opening|Tea Before Tactics
quiet|queen|Seraphine sets a tiny cup on d4.|We can conquer the center after the kettle.
smile|bishop|Hana accepts.|The sacred texts also recommend snacks.

map-upside|common|h|story,opening|The Map Was Upside Down
sweat|knight|Ren holds the scroll wrong.|So the enemy is... us?
pan|rook|Tetsu turns it gently.|The enemy is that way. Your fox already knew.

polite-bow|common|h|story|The Polite Bow
heart|king|Both kings bow so long the clocks worry.|After you. No, after you.
quiet|narrator|The war waits, extremely polite.

center-sun|common|s|story,center|Claim the Middle
zoom|pawn|A pawn steps into the sun.|This square is ours. We checked.
lines|narrator|The center brightens like a stage.

knight-hop|common|s|story,development|The Fox Hops
pan|knight|Ren and the fox leave the first rank.|We practiced this jump in the courtyard.
sparkle|narrator|A knight is out. The opening can breathe.

bishop-lane|common|s|story,development|The Long Diagonal
zoom|bishop|Hana draws the bow along the light squares.|I can see the whole morning from here.
quiet|narrator|A bishop finds the long road.

pawn-step|common|s|story|One Square Braver
quiet|pawn|Aiko moves a single square.|Small steps still count in the song.
sparkle|narrator|The lantern bobs, determined.

scroll-advice|common|h|story|Unsolicited Scroll
sweat|bishop|Hana unrolls advice nobody requested.|It says, and I quote, "move something."
heart|queen|Seraphine nods.|Revolutionary. Write that down.

stretch-break|common|h|story|Stretch Break
quiet|rook|Tetsu stretches and the shield creaks.|Even gates need shoulders.
smile|knight|Ren copies him and tips over.|I meant to do that.

snack-pouch|common|h|story|Emergency Rice Ball
heart|pawn|Kage reveals a rice ball mid-stare.|Battle fuel. I will share if you say please.
sparkle|pawn|Aiko says please immediately.|I trained for this.

moon-comment|common|s|story|The Moon Has Notes
quiet|narrator|The moon leans over the arena.|It has seen this opening. It is still invested.
pan|king|Lumen tips his candle crown.|We perform for a very old audience.

castle-tuck|common|s|story,castle|King to the Corner
zoom|king|The king tucks behind a wall of friends.|I brought the rook with me. Teamwork.
promenade|rook|Tetsu plants the shield.|Gate secured. Tea remains hot.

rook-wakes|common|s|story|The Rook Wakes
lines|rook|A rook looks down an open file.|Oh. A hallway. I live for hallways.
quiet|narrator|Somewhere, a file gets nervous.

queen-entrance|common|s|story|The Queen Arrives
zoom|queen|Fabric, ribbon, and a calm smile.|I was letting you warm up.
sparkle|narrator|The most mobile piece on the board just said hello.

strategy-huddle|common|h|story|Huddle
sweat|knight|Ren whispers a plan that is mostly "go."|Trust the fox.
heart|bishop|Hana whispers back.|The fox is eating the plan.

petal-drift|common|s|story|Petal Drift
quiet|narrator|Petals cross the board and stick to a bishop.|Even the weather wants a square.
pan|bishop|Nyx brushes a petal off the staff.|Noted. The night is sentimental.

candle-count|common|h|story|How Many Candles
sweat|king|Lumen counts the candles on his crown.|If one goes out, is that check?
quiet|queen|Noir pats his sleeve.|That is just Tuesday, dear count.

ink-stain|common|h|story|Ink on the Gloves
sweat|pawn|Kage notices ink on both gloves.|I was writing threats. They were polite threats.
heart|knight|Vesper offers a handkerchief.|Menace neatly, spark.

soft-cheer|common|s|story|Soft Cheer
sparkle|narrator|The stands, which are mostly fireflies, cheer.|A move happened. Truly.
quiet|pawn|Aiko waves with the spear.|Hi, fireflies.

warm-up|common|h|story,opening|Warm Up
quiet|rook|Grimm rolls a shoulder under the huge coat.|I am large and I am ready.
smile|pawn|Kage looks up.|You are also blocking the moon.

rival-stare|common|s|story|Rival Stare
zoom|queen|Seraphine and Noir lock eyes across the center.|After this, tea.
lines|queen|Noir's curl bounces.|After this, better tea.

cloak-swish|common|s|story|Cloak Swish
pan|knight|Vesper's bat-coat flares and does not snag.|I rehearsed the turn.
sparkle|narrator|Style points are not in the rules. They should be.

notebook|common|h|story|Field Notebook
sweat|bishop|Hana writes "pawn moved" and underlines it twice.|History will thank me.
quiet|king|Sora peeks.|History would like a drawing too.

gate-open|common|s|story,castle|The Gate Opens
zoom|rook|Tetsu swings the shield aside for the king.|Welcome home, sideways.
heart|king|Sora laughs once.|Best castle I have ever walked.

first-step|common|s|story,opening|First Step
quiet|narrator|The first move is a promise.|The rest of the song has to keep it.
sparkle|pawn|A lantern lifts.|We can do this kindly and well.

crowd-whispers|common|s|story|Crowd Whispers
pan|narrator|Fireflies trade rumors about the pawn structure.|They are wrong, but confident.
quiet|knight|Ren nods anyway.|I will allow it.

banner-wave|common|s|story|Banner Wave
sparkle|narrator|Dawn banners and night banners bow to the same wind.|The arena is showing off.
zoom|king|Both kings pretend not to be impressed.|We are impressed.

boot-lace|common|h|story|Boot Lace
sweat|knight|Ren's boot lace gives up.|The fox will drag me. This is our brand.
heart|narrator|A knight move, plus one small stumble.

lucky-charm|common|h|story|Lucky Ofuda
sparkle|bishop|Hana sticks a paper charm to the bow.|For accuracy. And for snacks.
quiet|pawn|Aiko wants a charm too.|Mine says "please do not fall."

drum-soft|common|s|story|Soft Drums
quiet|narrator|A drummer somewhere keeps a patient beat.|Not a war drum. A walking drum.
pan|rook|Tetsu matches it with the hammer.|Tempo agreed.

check-bell|common|s|story,check|Check Bell
zoom|narrator|A silver bell means the king is touched.|Not hurt. Noticed.
lines|king|The king lifts a hand.|I see it. I am thinking.

capture-bow|uncommon|s|story,capture|A Bow, Then the Blow
zoom|narrator|They bow, because this arena has manners.|Then the weapons answer.
impact|narrator|A piece leaves the board with a spin of stars.|Cartoon stars. Very official.

fork-surprise|uncommon|h|story,fork|Two Plates, One Fork
sparkle|knight|The knight looks terribly pleased.|I brought one weapon and two problems.
sweat|queen|The queen side-eyes both squares.|Rude. Effective. Still rude.

pin-portrait|uncommon|s|story,pin|Hold Still
zoom|bishop|A bishop's line pins a friend to their king.|Move, and the king feels it.
quiet|narrator|The pinned piece becomes a very serious statue.

skewer-slide|uncommon|s|story,skewer|The Skewer
lines|rook|A rook's stare goes through one piece and into the next.|After you.
pan|narrator|Somebody valuable has to step aside.

sacrifice-lantern|uncommon|s|story,sacrifice|Lantern on the Altar
zoom|pawn|Aiko sets the lantern down in a dangerous square.|If this works, write a ballad.
sparkle|queen|Seraphine's ribbon lifts.|It might. Breathe.

discovered-curtain|uncommon|s|story,discovered|Curtain Aside
pan|bishop|Someone steps off the diagonal.|Surprise. The check was behind me.
zoom|king|The king blinks.|I liked the curtain.

castle-toast|uncommon|h|story,castle|Castle Toast
heart|king|Sora raises a cup the moment the rook arrives.|To walls, friends, and not standing in the middle.
sparkle|rook|Tetsu clinks the shield.|To not dropping the king.

opening-recital|uncommon|s|story,opening|Recital
quiet|narrator|The first moves follow a famous old song.|The pieces know the words and still mean them.
pan|knight|Ren mouths along.|I skip the hard verse.

endgame-race|uncommon|s|story,endgameRace,passedPawn|The Race
lines|pawn|Two passed pawns eye the last rank.|Last one there does the dishes.
zoom|narrator|The endgame becomes a sprint with manners.

blunder-wince|uncommon|h|story,blunder|The Wince
sweat|knight|Ren looks at the square he just left.|The fox says nothing, which is worse.
heart|narrator|A blunder gets a consolation rice ball. The rice ball cannot capture.

comeback-spark|uncommon|s|story,comeback|The Spark Returns
sparkle|queen|Down a piece, and then the ribbon finds a way.|We are still in this song.
zoom|narrator|Hope climbs back onto the board.

clock-ticks|uncommon|s|story,time|Thin Clock
lines|narrator|The clock is a small drum and it is in a hurry.|Think fast. Think kind.
sweat|king|The king glances at the sand.|I can do both.

near-stall|uncommon|h|story,nearStalemate|Almost Nowhere
sweat|king|The king looks at two squares, then one, then a philosophical sky.|If I cannot move, is that a nap?
quiet|narrator|Stalemate peeks around the corner and waves.

queen-trade-waltz|uncommon|s|story,queenTrade|The Waltz Ends
pan|queen|Both queens step off, still elegant.|Save me a dance in the next game.
quiet|narrator|The board sounds bigger without them.

ep-sideways|uncommon|h|story,enPassant|Sideways, Excuse Me
zoom|pawn|A pawn captures past a pawn that thought it was safe.|Surprise, I read the footnote.
sweat|pawn|The captured pawn pouts.|That rule is a prank and I respect it.

passed-march|uncommon|s|story,passedPawn|Clear Road
sparkle|pawn|Nothing enemy-shaped stands in front of this pawn.|I will walk. Please cheer softly.
quiet|narrator|A passed pawn is a promise with feet.

gambit-grin|uncommon|h|story,gambit,opening|Pawn, On Purpose
heart|pawn|Aiko leaves a pawn where it can be taken.|This is a gift. It is also a trick.
sparkle|knight|Ren whispers.|Heroes do this. So do people who forgot.

back-rank-door|uncommon|s|story,backRank|The Door Sticks
zoom|rook|A rook eyes the king's own front door.|The lock is on your side, friend.
quiet|king|The king checks the pawns.|We really did brick ourselves in.

hanging-piece|uncommon|h|story,hanging|Loose Change
sweat|bishop|A piece sits undefended and tries to look casual.|I am fine. I am a statue of fine.
lines|knight|Someone down the line smiles.|I can see you, statue.

opposite-wings|uncommon|s|story,oppositeCastle|Two Horizons
pan|narrator|The kings live on opposite wings now.|Two storms, one board.
zoom|queen|The queens look thrilled.|Finally, a plot.

fifty-thread|uncommon|s|story,fifty|Threadbare
quiet|narrator|Many moves, no captures. The melody wears thin.|Even legends need a plot twist.
pan|king|Both kings look at their quiet armies.|We could, and hear me out, capture something.

again-again|uncommon|h|story,repetition|This Again
sweat|narrator|The position has happened before.|The pieces pretend it is a new episode.
heart|pawn|Aiko whispers.|I liked this chapter the first time too.

queens-watching|uncommon|s|story,queens|Queens, Watching
zoom|queen|Seraphine and Noir share a long diagonal glance.|I see you.
sparkle|queen|Noir's rose pin flashes.|Good. I hate performing unseen.

rook-files|uncommon|s|story,rookEnd|Open Files
lines|rook|Only rooks and pawns and a lot of hallway.|This is my genre.
quiet|narrator|The endgame rolls up its sleeves.

minor-talk|uncommon|s|story,minorEnd|Small Talk
quiet|knight|Knights and bishops remain, chatting in tactics.|We are the detail work.
pan|bishop|Nyx spins the moon staff.|Details win songs.

bishop-pair|uncommon|s|story,bishopPair|Two Bishops
sparkle|bishop|A pair of bishops sweep both colors.|We brought the whole sky.
quiet|narrator|The other side's single bishop takes notes.

outpost-smug|uncommon|h|story,outpost|The Smug Knight
heart|knight|A knight sits where no pawn can poke it.|I live here now. Pay rent in praise.
sweat|pawn|Enemy pawns scowl from a legal distance.|We hate this for you.

book-line|uncommon|s|story,opening|Known Verse
quiet|narrator|Opening theory, sung correctly.|The old masters would nod, then demand the middlegame.
sparkle|king|Sora bows to nobody in particular.|Credit where the centuries left it.

double-bell|uncommon|s|story,doubleCheck|Two Bells
zoom|narrator|Check from two places. The king may only move.|No blocking a duet.
lines|king|The king picks a square with dignity.|I heard both of you.

smother-close|uncommon|s|story,smothered|No Step Left
zoom|knight|A knight leaps and the king's own friends fill every exit.|Close. Very close.
quiet|narrator|Smothered, in the cartoon sense. Stars, not harm.

promo-choice|uncommon|h|story,promotion|The Menu
sparkle|pawn|The last rank offers a menu.|Queen, rook, bishop, knight, or "surprise me."
heart|narrator|They do not pick surprise me. Growth.

quiet-chapter|uncommon|s|story,quiet|Quiet Chapter
pan|narrator|Pieces rearrange like furniture before guests.|Nothing falls. Everything matters.
quiet|bishop|Hana approves.|This is also battle. The calm kind.

midgame-storm|uncommon|s|story,midgame|Clouds Gather
lines|narrator|The opening is over. The sky of the arena darkens a polite amount.|Plans meet.
zoom|queen|A queen steps toward the noise.|Let us be brilliant.

development-bells|uncommon|s|story,development|Bells for the Minors
sparkle|knight|Knights and bishops leave home.|The back rank can rest.
quiet|narrator|Development: the art of not tripping on your friends.

white-anthem|common|s|story,white|Dawn Chorus
sparkle|narrator|Gold, cream, and sakura trim catch the light.|The Choir of the First Lantern.
quiet|king|Sora smiles like sunrise is a teammate.|It is.

black-anthem|common|s|story,black|Velvet House
pan|narrator|Violet, crimson, and candle silver.|House of the Velvet Eclipse, on their best behavior.
heart|king|Lumen bows with the cane-sword.|We bite nothing. We do win, sometimes.

capture-lunch|rare|h|story,capture|Winner Takes Lunch
zoom|narrator|The duel ends and the winner produces a bento.|To the stars with you, and also to the snack table.
heart|pawn|The captured piece is handed a rice ball on the way out.|Best loss of my week.
sparkle|narrator|Cartoon stars. Zero gore. Full manners.

peekaboo|rare|h|story,kingDance,shuffle|Peekaboo
quiet|king|Sora leans out.|Peek.
heart|king|Lumen leans out the other way.|Boo.
sweat|narrator|The kings have invented hide and seek on an open board.|The rooks are so tired.

bonk-fan|rare|h|story,capture|Bonk With The Fan
impact|queen|Noir bonks with a folding fan instead of the whip-sword.|This is a formal complaint.
sparkle|knight|The knight sits down in a puff of stars.|I will file a reply, after my nap.

rice-ko|rare|h|story,capture|KO By Rice Ball
zoom|pawn|Aiko winds up the spear, thinks better of it, and offers lunch.|Catch!
heart|pawn|Kage catches it with their face.|Victory is delicious and slightly sticky.

hat-toss|rare|h|story,capture|The Hat Toss
pan|bishop|Nyx's tall hat is thrown as a feint.|The hat is a legal distraction in my heart.
impact|rook|Grimm catches the hat and sits down.|I live here now. In the hat.

slip-cape|rare|h|story,capture|Cape Physics
sweat|knight|Vesper's dramatic cape betrays them.|I am a duelist, not laundry.
heart|knight|Ren helps them up after the star-spin KO.|The fox rated your fall a ten.

monocle-steam|rare|h|story,capture|Monocle Fog
zoom|rook|Grimm's monocle fogs at the worst moment.|I can still hear victory. It is on the left.
sparkle|queen|Noir guides him to a chair made of stars.|Sit. You fought like a gentleman mountain.

candle-sneeze|rare|h|story,check|Candle Sneeze
sweat|king|Lumen sneezes and the check still lands.|Bless me, I am threatening you.
heart|king|Sora blesses him and moves the king.|Manners and survival.

fox-commentary|rare|h|story,development|Fox Commentary
quiet|knight|The fox comments on Ren's move without words.|The tail says "bold." The ears say "hmm."
sparkle|knight|Ren translates.|We are geniuses. Mostly.

ofuda-stuck|rare|h|story,pin|Charm Stuck to the Forehead
sweat|bishop|Hana's paper charm sticks to the pinned piece.|This is a blessing. Stop laughing.
heart|pawn|The pinned pawn leaves it on.|It is my brand now.

shield-too-big|rare|h|story,castle|Shield Versus Doorway
zoom|rook|Tetsu's shield does not fit the castled nook.|I will hold it outside. Heroically.
quiet|king|Sora pats the shield.|You are the wall. The wall can stick out.

waltz-trip|rare|h|story,queenTrade|Waltz, Then Whoops
pan|queen|The queens bow out of a perfect trade.|And a small trip on the hem.
sparkle|narrator|Elegance, plus one squeak.

underpromo-gasp|rare|h|story,underPromo,promotion|Not the Queen?!
zoom|narrator|The pawn promotes and the fanfare starts.|Wait. That is a knight.
sweat|knight|The new knight shrugs.|I contain multitudes and also horse energy.
heart|pawn|The pawn-that-was cheers.|Plot twist. I wrote it.

mate-spotlight|rare|s|story,mateInOne,check|The Spotlight
lines|narrator|Mate in one is sitting in the light.|The arena holds its breath on purpose.
zoom|queen|A queen tilts her head.|We can end this kindly.

lone-crown|rare|s|story,loneKingDanger,loneKing|One Crown
zoom|king|A lone king stands in a big quiet square.|Still here.
pan|narrator|The other side's army is a storm with manners.|Scary music, soft hearts.

sacrifice-bow|rare|s|story,sacrifice|Offered
sparkle|bishop|A piece steps where it can be taken.|Take it. The song needs this note.
quiet|narrator|A sacrifice, played with a smile and no blood.

royal-fork-tea|rare|h|story,royalFork,fork|Tea for Three
heart|knight|The knight forks king and queen and sets out three cups.|I assumed we would talk.
sweat|queen|The queen stares.|You cannot fork people and then host.
sparkle|knight|Ren's fox steals a cookie.|We can. We did.

perpetual-yawn|rare|h|story,perpetual,check|Check, Check, Yawn
quiet|king|Check. The king moves. Check again.|We could write a shorter song.
sweat|queen|The queen hides a yawn behind a ribbon.|I respect the loop. I want a bridge.

time-sand|rare|s|story,time|Sand in the Lantern
lines|narrator|The clock thins to a glow.|Every thought has to be a good one.
zoom|pawn|Aiko's lantern flickers in time.|We move.

comeback-chorus|rare|s|story,comeback|Chorus Returns
sparkle|narrator|The side that was losing finds the melody again.|Comebacks are allowed to be loud.
zoom|queen|Seraphine lifts the ribbon sword.|From the top, with feeling.

stale-cookies|rare|h|story,nearStalemate,stalemate|Cookies of Stalemate
heart|king|Almost no moves left, so Lumen offers cookies.|If we draw, we snack. If we do not, we also snack.
quiet|narrator|Near-stalemate, catered.

ep-apology|rare|h|story,enPassant,capture|En Passant Apology Card
sweat|pawn|The capturing pawn hands over a tiny card.|Sorry. The rules made me cool.
heart|pawn|The captured pawn reads it.|You even used calligraphy. I hate how touched I am.

blunder-ballad|rare|h|story,blunder|Instant Ballad
zoom|narrator|A blunder happens and a bard, who is a firefly, starts a song.|Too soon.
sweat|knight|Ren covers the fox's ears.|We can workshop the ending.

opposite-letters|rare|h|story,oppositeCastle|Pen Pals
quiet|king|Kings on opposite wings exchange a note via a pawn.|Your side of the board looks nice.
heart|king|The reply.|Yours too. Sorry about the incoming rooks.

gambit-receipt|rare|h|story,gambit|The Pawn Wants a Receipt
sweat|pawn|Aiko's offered pawn whispers.|If this is a gambit, I want credit in the saga.
sparkle|queen|Seraphine writes it down.|Pawn: essential. Also brave.

backrank-knock|rare|s|story,backRank|Knock Knock
zoom|rook|A rook knocks on the back rank.|Housekeeping.
quiet|king|The king has no air and a lot of opinions.|We will be redecorating.

hanging-scarf|rare|h|story,hanging|Scarf of Vulnerability
pan|bishop|A bishop's scarf snags on an undefended square.|This is symbolic.
lines|knight|Vesper points with the rapier.|This is also capturable.

passed-fanclub|rare|h|story,passedPawn|Passed Pawn Fanclub
sparkle|pawn|Fireflies form a tiny fanclub behind the passed pawn.|We believe in you.
heart|pawn|The pawn tries not to cry.|I am a professional. I am crying a little.

fifty-picnic|rare|h|story,fifty|Picnic at Move Forty
quiet|narrator|The fifty-move clock is a long afternoon.|Someone spreads a cloth. Nobody captures.
sweat|rook|Tetsu eyes a pawn and then the sandwiches.|The sandwiches are winning.

repetition-encore|rare|h|story,repetition,shuffle|Encore
sparkle|narrator|The same position, again.|The crowd, two fireflies, demands nothing.
heart|king|Both kings bow anyway.|We know this dance.

outpost-rent|rare|h|story,outpost|Rent Is Due
quiet|knight|The outpost knight puts a tiny welcome mat on the square.|Shoes off. Tactics on.
sweat|pawn|A pawn that cannot attack the square grumbles.|Landlord behavior.

pair-harmony|rare|s|story,bishopPair|Harmony in Two Colors
pan|bishop|Two bishops sweep light and dark like a choir.|We do not miss a square.
quiet|narrator|The bishop pair, showing off with discipline.

minor-lullaby|rare|s|story,minorEnd|Lullaby for Minors
quiet|narrator|Knights and bishops, no queens, a soft endgame.|Precision, and a little lullaby.
sparkle|knight|Ren hums and the fox pretends not to like it.|The fox likes it.

rook-elevator|rare|h|story,rookEnd,quiet|Rooks Invent Elevator Music
sweat|rook|With only rooks left, Grimm hums something bland on purpose.|Is this... tense?
heart|rook|Tetsu hums along, worse.|Now it is art.

queen-standoff-tea|rare|h|story,queens|Standoff Tea
zoom|queen|Both queens refuse to blink, then both sip.|Truce for one breath.
sparkle|narrator|The tension remains. The tea is excellent.

check-poem|rare|s|story,check|One-Line Poem
lines|narrator|Check. A one-line poem with a king in it.|The reply has to rhyme or flee.
zoom|king|The king chooses a square.|I will rhyme later.

storm-captures|rare|s|story,capture|Storm Chain
zoom|narrator|Captures arrive like a chorus hitting the loud part.|Each one brighter. None of them cruel.
lines|queen|A queen rides the rhythm.|Keep up. Be kind. Be accurate.

promo-omg|rare|s|story,queenPromo,promotion|It Is Happening
sparkle|narrator|A pawn reaches the last rank and the arena loses its mind, politely.|Fanfare. Actual fanfare.
zoom|queen|The new queen opens her eyes.|Hello. I brought a weapon and a smile.
heart|pawn|The old self cheers from the bento line.|Go be legendary.

castle-lullaby|rare|s|story,castle|Lullaby Behind the Pawns
quiet|king|Castled, the king listens to the battle like rain on a roof.|I am safe. I am still responsible.
pan|rook|The rook stands in the doorway.|We both are.

first-blood-lantern|rare|s|story,firstBlood,capture|First Lantern Down
zoom|narrator|The first capture. The bright opening learns a minor key.|Serious, not unkind.
sparkle|pawn|The fallen piece becomes a constellation for a second.|I will be a story, not a stain.

shuffle-muzak|rare|h|story,shuffle,quiet|Muzak With a Wig
quiet|narrator|Pieces shuffle. The orchestra starts elevator music and is ashamed, a little.|Classical, but bored.
sweat|bishop|Hana conducts with the bow.|We can do better than hold music. After this nap.

king-hunt-moon|rare|s|story,kingHunt,check|Moonlit Hunt
lines|narrator|The king is escorted across the board by check after check.|A chase scene in velvet.
zoom|king|The king keeps their crown on.|Running is also royal.

discovered-gasp|rare|s|story,discovered,check|Gasp in Unison
pan|narrator|A piece steps aside. The check was a guest behind the curtain.|The whole arena gasps, once.
quiet|king|The king nods.|Dramatic. Annoying. Fair.

fork-menu|rare|h|story,fork|Today's Specials
sparkle|knight|The forking piece hands over a menu.|King, or rook? The soup is theory.
sweat|rook|The rook reads it.|I would like to not be eaten, symbolically.

pin-statue|rare|s|story,pin|Living Statue
zoom|narrator|A pin. The piece in the middle becomes courtyard art.|Blink if you want a different tactic.
quiet|bishop|Hana whispers.|Blinking is allowed. Moving is the issue.

skewer-manners|rare|h|story,skewer|After You, Your Majesty
lines|queen|A skewer means the royal piece must move and reveal a friend.|After you.
heart|narrator|They apologize to each other the whole way.|Manners under fire.

comeback-bento|rare|h|story,comeback|Comeback Bento
sparkle|pawn|The side that was losing unpacks a victory bento early.|Manifesting.
zoom|queen|The queen actually finds the tactic.|Manifesting, but make it accurate.

blunder-stars|rare|h|story,blunder,capture|Stars of Regret
sweat|knight|A piece is given away. Stars appear out of secondhand embarrassment.|Those are not even my stars.
heart|pawn|Aiko pats the knight.|Next move is a new episode.

time-haiku|rare|h|story,time|Three-Second Haiku
quiet|king|Clock low. The king composes a haiku and a move.|Old pond. New check. Oops.
sparkle|narrator|The haiku was fine. The move was better.

lone-scary-soft|rare|s|story,loneKingDanger|Soft Scary
zoom|narrator|One king. The other side still has friends with weapons.|The music goes cold. The art stays kind.
quiet|king|The lone king steadies their crown.|I am small and I am not done.

mate-caption|rare|s|story,checkmate|Last Caption
lines|narrator|Checkmate. The caption writes itself in gold.|No strobe. Just the ending.
heart|king|The king bows, for real.|Good game. Truly.

stale-bow|rare|h|story,stalemate|The Bow That Draws
quiet|narrator|Stalemate. Both sides bow and then realize nobody won.|The fireflies boo affectionately.
heart|king|Cookies are produced.|Draws can still be delicious.

insufficient-hug|rare|h|story,insufficient|Not Enough For a Fight
sparkle|narrator|Kings, and not enough army left to mate.|They shake hands. The handshake is the ending.
quiet|knight|A lone bishop shrugs.|I am a mood, not a mating net.

threefold-bow|rare|h|story,repetition|Third Time Is a Bow
zoom|narrator|The same position, the third time.|The rules close the book gently.
heart|pawn|Aiko claps.|I loved the rerun.

sacrifice-accepted|rare|s|story,sacrifice,capture|Accepted
lines|narrator|The sacrifice is taken. The song changes key on purpose.|This was the plan, probably.
zoom|queen|The queen steps into the echo.|Now we play the loud part.

double-check-duo|rare|s|story,doubleCheck,check|Duet
zoom|narrator|Two pieces check at once. A duet with no rest.|The king must move their own feet.
sparkle|bishop|Hana and Ren high-five, carefully.|We practiced the timing.

castle-opposite-pie|rare|h|story,oppositeCastle|Pie on Both Wings
heart|king|Opposite castles. Each king sends the other pie and also a rook.|Hospitality is complicated.
sweat|rook|The rooks carry the pie very seriously.|Do not drop the plot.

ep-haiku|rare|h|story,enPassant|Haiku, Sideways
quiet|pawn|A pawn captures en passant and recites.|Passed pawn, now a memory, sideways.
sparkle|narrator|Seventeen syllables. One surprised pawn.

queen-promo-crowd|rare|s|story,queenPromo|Crowd, Quietly Losing It
zoom|narrator|Promotion to queen. The fireflies spell OMG and then apologize for shouting.|It is happening.
sparkle|queen|The new queen waves with the weapon low.|I will be gentle and terrifying.

under-knight-party|rare|h|story,underPromo|Knight Party
heart|knight|Underpromotion. A party hat appears on the new knight.|I was promised a queen and I got joy.
sparkle|pawn|The pawn shrugs.|Joy captures differently.

quiet-elevator|rare|h|story,quiet,shuffle|Hold Music
sweat|narrator|A long quiet stretch. The score becomes hold music with a string section.|Please stay on the line. Your tactic is important.
quiet|bishop|Nyx meditates.|I am one with the queue.

center-flag|common|s|story,center|Flag in the Center
zoom|pawn|A pawn plants a tiny flag on e4.|We live here before lunch.
sparkle|narrator|The center, claimed with embroidery.

check-fan|uncommon|h|story,check|Fan of Warning
lines|queen|Noir opens the fan. The word on it is check.|Calligraphy first. Consequences next.
quiet|king|The king nods, impressed and busy.|Lovely lettering. Moving now.

capture-constellation|uncommon|s|story,capture|Constellation
sparkle|narrator|A captured piece becomes a brief constellation, then a star over the side of the board.|They are benched, not broken.
heart|pawn|From the sideline.|I can still cheer. Loudly. With snacks.

opening-bow-both|common|h|story,opening,white,black|Both Houses Bow
zoom|narrator|Dawn and Night bow before the real noise.|Choir and candlelight.
heart|king|Sora and Lumen, in unison.|Good game, whenever it ends.

fork-apology|rare|h|story,fork,capture|Fork With a Sorry
sweat|knight|After the fork, Vesper leaves a sorry note on both squares.|I contain multitudes and one rapier.
heart|queen|Noir keeps the note.|I will frame this and also escape.

pin-picnic|rare|h|story,pin|Picnic Under a Pin
quiet|pawn|The pinned piece spreads a tiny cloth.|If I cannot move, I can host.
sparkle|bishop|The pinning bishop is offered a crumb.|This is psychologically advanced.

skewer-ticket|rare|h|story,skewer|Two Tickets
pan|rook|A skewer is two tickets on one ray.|Front row moves. Back row is the sequel.
quiet|narrator|Nobody asked for a sequel. The rook wrote one.

sacrifice-song|rare|s|story,sacrifice|The Offered Note
zoom|narrator|A piece is offered and the melody goes tall.|Courage, arranged for orchestra.
sparkle|pawn|Aiko's lantern stays lit on the dangerous square.|I am the high note.

comeback-lanterns|rare|s|story,comeback|Lanterns Relit
sparkle|narrator|The losing side relights every lantern.|Comeback lighting.
zoom|king|The king lifts their chin.|We are still a story.

blunder-caption|rare|h|story,blunder|Caption: Oh No
sweat|narrator|The comic caption just says OH NO in very polite gold.|Accurate.
heart|knight|Ren salutes the caption.|I will grow from this. Starting next move.

time-rush|uncommon|s|story,time|Hurry, But Pretty
lines|narrator|Time pressure. The animation stays smooth and the ideas get brave.|No panic strobe. Just pace.
zoom|queen|A queen chooses.|This one. Now.

lone-king-lullaby|rare|s|story,loneKingDanger|Lullaby for a Lone King
quiet|narrator|Scary music, soft volume in the heart.|A king alone is still a king.
pan|king|They stand in the center of the fear and breathe.|Your move.

mate-in-one-whisper|rare|s|story,mateInOne|Whispered Ending
zoom|narrator|Someone can end it in one move.|The whisper goes around the arena.
quiet|queen|The queen hears it.|Then let us end it beautifully.

king-peek|rare|h|story,kingDance|One More Peek
heart|king|Sora peeks.|Still there?
sparkle|king|Lumen peeks back.|Unfortunately, yes. Want a cookie?
quiet|narrator|Hide and seek, rated for chess.|The pieces pretend not to watch.

capture-stars|common|s|story,capture|Star Exit
sparkle|narrator|The taken piece spins out on cartoon stars.|A knockout, the wholesome kind.
quiet|narrator|They wave from the captured row.|Save my seat.

check-ribbon|uncommon|s|story,check|Ribbon on the King
zoom|queen|A ribbon-sword points, elegant, and it is check.|Consider this a highlighted line.
quiet|king|The king considers it.|I will be moving, thank you.

castle-friends|common|h|story,castle|Friends in the Corner
heart|king|Castling is just moving in with your rook.|Roommates.
sparkle|rook|The rook labels a mug.|King. Do not use the hammer mug.

opening-fireflies|common|s|story,opening|Firefly Overture
pan|narrator|Fireflies spell the word hello and then a pawn move.|Artists.
quiet|pawn|Aiko waves back.|We see you. We are working.

quiet-pond|uncommon|s|story,quiet|Koi Pond Theory
quiet|narrator|A long think. The koi in the arena do laps.|Positional chess, now with fish.
pan|bishop|Nyx nods at a koi.|That one sees the bishop pair.

endgame-bow|uncommon|s|story,endgame|Endgame Bow
zoom|narrator|Few pieces. Big board. Every step is a sentence.|The endgame bows to precision.
sparkle|pawn|A last pawn stands tall.|I am the sentence.

mid-laugh|rare|h|story,midgame|Laugh in the Middlegame
heart|queen|Noir laughs once, bright, not mean.|I found a tactic and a joke. I will play the tactic.
sparkle|knight|Vesper pouts.|Tell me the joke after I survive.

promo-practice|rare|h|story,promotion,queenPromo|She Practiced the Pose
zoom|pawn|On the last rank the pawn strikes a pose they practiced in a mirror.|Queen.
sparkle|narrator|The mirror was a spoon. The moment is real.

capture-funny-exit|rare|h|story,capture|Exit, Stage Star
impact|narrator|The winner taps the loser with a weapon and a pun.|You have been checked out. Of the board.
heart|rook|Grimm lies down on a bed of stars, giggling.|I will allow this pun exactly once.

shuffle-peek|rare|h|story,shuffle,kingDance|Back and Forth
quiet|king|King to the left. King to the right.|This is strategy.
sweat|rook|Both rooks, flat.|This is peekaboo with extra steps.
heart|narrator|The cutscene agrees with the rooks.

storm-music|rare|s|story,capture|Build the Chorus
lines|narrator|Another capture. The music refuses to calm down.|A movie, now, with pieces.
zoom|queen|Seraphine rides the crescendo.|Again. Cleaner. Kinder. Louder.

scary-soft-king|rare|s|story,loneKing|The Hall Goes Quiet
pan|narrator|A lone king in a loud room.|The score drops into something chilly.
quiet|king|They set their stance anyway.|I know this part. I am still the hero of it.

omg-queen|rare|s|story,queenPromo,promotion|OMG, Coronation
sparkle|narrator|The pawn is a queen and the fanfare trips over itself in joy.|It is happening.
zoom|queen|She catches the crown one-handed.|I will take the next verse.
heart|pawn|Every other pawn dabs, which they were told not to do.|Worth it.
`;

function parseLibrary(raw: string): Cutscene[] {
  const blocks = raw.split(/\n---\n|\n(?=[a-z0-9-]+\|(?:common|uncommon|rare)\|)/);
  const scenes: Cutscene[] = [];
  for (const block of blocks) {
    const lines = block.trim().split('\n').map((l) => l.trim()).filter(Boolean);
    if (!lines.length) continue;
    const head = lines[0]!.split('|');
    if (head.length < 5) continue;
    const [id, rarity, humor, tags, title] = head;
    const panels: Panel[] = [];
    for (const line of lines.slice(1)) {
      const bits = line.split('|');
      if (bits.length < 4) continue;
      const [effect, speaker, caption, dialogue] = bits;
      const known: PanelEffect[] = ['zoom', 'lines', 'impact', 'sparkle', 'sweat', 'heart', 'quiet', 'pan'];
      const fx = known.includes(effect as PanelEffect) ? (effect as PanelEffect) : 'quiet';
      panels.push({
        effect: fx,
        speaker: speaker!,
        caption: caption!,
        line: dialogue!,
      });
    }
    if (!id || panels.length < 2) continue;
    scenes.push({
      id: id.trim(),
      title: (title ?? '').trim(),
      rarity: rarity!.trim() as Rarity,
      humor: humor!.trim() === 'h',
      tags: tags!.split(',').map((t) => t.trim()).filter(Boolean),
      panels,
    });
  }
  return scenes;
}

export const CUTSCENES: Cutscene[] = parseLibrary(RAW);

const byId = new Map(CUTSCENES.map((s) => [s.id, s]));

export function cutsceneById(id: string): Cutscene | undefined {
  return byId.get(id);
}

/** Weight is higher when a scene's specific tag is happening, so discoveries still rotate. */
export function sceneWeight(scene: Cutscene, flags: readonly string[]): number {
  const specific = scene.tags.some((t) => t !== 'story' && flags.includes(t));
  if (!scene.tags.includes('story') && !specific) return 0;
  const base = RARITY_WEIGHT[scene.rarity];
  return base * (specific ? 3.2 : 1);
}

export function pickCutscene(flags: readonly string[], rng: () => number, recent: readonly string[] = []): Cutscene {
  const fresh = CUTSCENES.filter((s) => sceneWeight(s, flags) > 0 && !recent.includes(s.id));
  const pool = fresh.length ? fresh : CUTSCENES;
  let total = 0;
  const weights = pool.map((s) => {
    const w = Math.max(0.001, sceneWeight(s, flags));
    total += w;
    return w;
  });
  let roll = rng() * total;
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i]!;
    if (roll <= 0) return pool[i]!;
  }
  return pool[pool.length - 1]!;
}

/**
 * Normal plays a scene about every 3–4 plies.
 * Often is every other ply, rare is about every 10–13, off is never.
 */
export function cutsceneDue(opts: { frequency: Frequency; ply: number; lastPly: number; rng: () => number }): boolean {
  if (opts.frequency === 'off' || opts.ply <= 0) return false;
  const gap = opts.ply - opts.lastPly;
  if (gap <= 0) return false;
  if (opts.frequency === 'often') return gap >= 2;
  if (opts.frequency === 'rare') return gap >= 10 && (gap >= 13 || opts.rng() < 0.45);
  if (gap < 3) return false;
  if (gap >= 4) return true;
  return opts.rng() < 0.55;
}

export function libraryStats() {
  const rare = CUTSCENES.filter((s) => s.rarity === 'rare').length;
  const humor = CUTSCENES.filter((s) => s.humor).length;
  return {
    total: CUTSCENES.length,
    rare,
    uncommon: CUTSCENES.filter((s) => s.rarity === 'uncommon').length,
    common: CUTSCENES.filter((s) => s.rarity === 'common').length,
    humor,
    humorRatio: humor / CUTSCENES.length,
  };
}
