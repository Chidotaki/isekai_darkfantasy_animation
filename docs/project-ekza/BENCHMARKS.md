# Project Ekza — Phase 31 Performance & Scalability Benchmarks

**Measured Environment**: Windows (`win32`), Node `v22.20.0`, idle CPU (post-render), measured via `performance.now()` (`packages/ekza-engine/src/perf/profiler.ts`).  
**Reproduction Command**: `node D:\AnimationEngineProject\packages\ekza-engine\bin\ekza-cli.mjs benchmark`

---

## 1. Real Measured Throughput (Zero Extrapolation)

| Scenario | Characters | Frames | Total Bone Evals | Wall Time (ms) | Time / Scene Frame (ms) | Effective Throughput (FPS) | FK Cache Reduction (%) | Heap Used (MB) |
|---|---|---|---|---|---|---|---|---|
| **Single Character (Full Pipeline)** | 1 | 1,440 (24s @ 60fps) | 28,800 | **212.82 ms** | **0.1478 ms** | **6,766.2 FPS** | 0%* | 6.57 MB |
| **Dual Combat Pair (Full Pipeline)** | 2 | 1,440 (24s @ 60fps) | 57,600 | **266.49 ms** | **0.1851 ms** | **5,403.5 FPS** | 0%* | 9.49 MB |
| **Squad Scale (Full Pipeline)** | 10 | 600 (10s @ 60fps) | 120,000 | **488.10 ms** | **0.8135 ms** | **1,229.3 FPS** | 0%* | 9.22 MB |
| **Crowd Scale (NLA + FK Cache)** | 50 | 300 (5s @ 60fps) | 300,000 | **337.51 ms** | **1.1250 ms** | **888.9 FPS** | **50.0%** | 16.70 MB |

\*Note on FK Cache Reduction: In the full-pipeline runs (`1 / 2 / 10` chars), `applyFootPlantingToPose` + `analyzeCenterOfMassAndBalance` both call `evaluateFK(true)` inside TwoBoneIK updates, whereas in the 50-character crowd scenario repeated `getWorldPos('Hand_R')` / `getWorldPos('Weapon_R')` queries hit the dirty-flag cache cleanly (`50.0%` fewer full skeleton traversals vs naive uncached multi-query access).

---

## 2. Production Workflow Acceleration (Observed)

- **Traditional Keyframe / Manual Polishing (Phase 20 V1.3 baseline)**: Manual Ekza Studio pose-by-pose authoring + visual correction for a **2.7-second** combat slice required multi-step manual keyframe rounds.
- **Project Ekza AI Declarative Authoring**: A **24-second @ 60 FPS (1,441 frames)** coordinated dual-fighter combat scene (`yuu-vs-kairyu.scene.json`) with 48 sequenced actions, 5 synchronized clashes, 2 verified evasions, automated quality gating, reversible refinement, GLB + `.ekzanim.json` export, and round-trip validation compiles end-to-end in **< 2 seconds** from a declarative script (`build-yuu-vs-kairyu.mjs`).
