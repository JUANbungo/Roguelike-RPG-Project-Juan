# Archived UE5 AI reference files

`TidesEnemyCharacter.{h,cpp}` and `TidesEnemyAIController.{h,cpp}` were provided
as Unreal Engine 5 source. The project has moved to Godot 4, so the behavior
described by these files is ported into `scripts/entities/enemy.gd`:

- Armor Break gauge: armor absorbs 45% of incoming damage, each absorbed point
  removes 45% of that share from the HP hit
- Telegraphed strikes: 1.15s windup with predicted-damage badge, 35% heavy
  chance (2x damage), 1.4s post-attack cooldown
- Soaked + Lightning combo: x1.45 damage, Soaked consumed on detonation
- Aggro chase -> stop at attack range -> windup -> strike state machine

The original UE5 sources were supplied in chat and are intentionally not
checked in as C++; see `scripts/entities/enemy.gd` for the live implementation
and `tests/test_rules.gd` for the rules coverage.
