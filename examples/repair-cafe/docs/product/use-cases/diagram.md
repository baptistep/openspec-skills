# Use Case Diagram

```mermaid
flowchart LR
  ACTOR_COORDINATOR(["Coordinator"])
  ACTOR_FIXER(["Fixer"])
  ACTOR_NEIGHBOUR(["Neighbour"])
  UC_01["UC-01: Manage item types"]
  UC_02["UC-02: Plan the season"]
  UC_03["UC-03: Manage fixers"]
  UC_04["UC-04: Give availability and skills"]
  UC_05["UC-05: Book a repair"]
  UC_06["UC-06: Check in a neighbour"]
  UC_07["UC-07: Follow the queue"]
  UC_08["UC-08: Record a repair outcome"]
  UC_09["UC-09: Send a repair note"]
  UC_10["UC-10: Produce the council report"]
  ACTOR_COORDINATOR --> UC_01
  ACTOR_COORDINATOR --> UC_02
  ACTOR_COORDINATOR --> UC_03
  ACTOR_FIXER --> UC_04
  ACTOR_NEIGHBOUR --> UC_05
  ACTOR_COORDINATOR --> UC_06
  ACTOR_COORDINATOR --> UC_07
  ACTOR_FIXER --> UC_08
  ACTOR_FIXER --> UC_09
  ACTOR_COORDINATOR --> UC_10
```
