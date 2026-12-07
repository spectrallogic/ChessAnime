# ChessAnime fighters v3 (Street Fighter style)
- 12 fighters: {white|black}_{pawn|knight|bishop|rook|queen|king}
- Per fighter: _portrait (384x384 versus bust), _idle, _attack, _hit, _ko (320x320 canvas, bottom-anchored, 4px floor margin)
- True transparent palette PNGs (hard alpha). White faces RIGHT, black faces LEFT (mirrored).
- One shared scale per fighter, so poses line up. manifest.json lists each pose's drawn size inside the canvas.
- Backgrounds (1280x720, no characters or text): bg_versus, bg_arena_throne, bg_arena_board, bg_arena_rooftop
- contact_sheet_portraits.png and sample_white_pawn_vs_black_queen.png are previews only.
Suggested use: on capture, show bg_versus with the two portraits, then cut to an arena bg; play the attacker's idle -> attack, the defender's hit -> ko (screen shake + flash on hit).
