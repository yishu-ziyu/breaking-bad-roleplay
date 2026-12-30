"""World simulation + stage package (DEC-0005 P2+).

Hard correctness (validator, ontology, reducer) lives here so narrative
agents propose and this package decides what can actually commit.
"""

from scenes.action_ontology import ACTION_VERBS, map_action_verb
from scenes.validator import validate_world_turn
from scenes.world_mode import WorldMode, parse_world_mode

__all__ = [
    "ACTION_VERBS",
    "WorldMode",
    "map_action_verb",
    "parse_world_mode",
    "prefer_turn",
    "score_turn",
    "validate_world_turn",
]


def __getattr__(name: str):
    if name in {"prefer_turn", "score_turn"}:
        from importlib import import_module
        return getattr(import_module("scenes.critic"), name)
    raise AttributeError(name)
