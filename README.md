# PixelBoard — real-time shared grid

A production-shaped, real-time shared pixel grid. Click a cell, claim it,
everyone sees it instantly. Built with Spring Boot + WebSocket on the back
end and React + Zustand on the front.

---

## Highlights

- **Optimistic-locking concurrency** with JPA `@Version` — under contention exactly one writer wins, the rest get a clean `409 Conflict`.
- **STOMP-over-SockJS** real-time fan-out with auto-reconnect and snapshot resync after dropouts.
- **Per-cell selectors** in the React store — a single cell update never re-renders the grid.
- **Zoom & pan, click animation, cooldown, leaderboard, live coverage stats** — all production touches, not toys.
- **Strict layering**: controller → service → repository, with a global exception handler and DTOs at the API boundary.
- **Dockerised**: one `docker compose up` and you're running.

---

## Folder structure

```
inboxkit assignment/
├── backend/                          Spring Boot 3.3 (Java 17)
│   ├── Dockerfile                    multi-stage build, JRE-alpine runtime
│   ├── pom.xml
│   └── src/
│       ├── main/
│       │   ├── java/com/inboxkit/pixelboard/
│       │   │   ├── PixelBoardApplication.java
│       │   │   ├── config/           AppConfig, WebConfig, WebSocketConfig, props
│       │   │   ├── controller/       REST + GlobalExceptionHandler
│       │   │   ├── dto/              CellDto, ClaimRequest/Response, GridSnapshot, ApiError…
│       │   │   ├── entity/           User, Cell (@Version)
│       │   │   ├── exception/        Conflict, Cooldown, OutOfBounds, NotFound
│       │   │   ├── repository/       JPA repositories
│       │   │   └── service/          GridService, ClaimExecutor, BroadcastService,
│       │   │                         CooldownService, GridInitializer, UserService
│       │   └── resources/
│       │       ├── application.yml   default + docker + test profiles
│       │       └── db/schema.sql     reference DDL (Hibernate also auto-creates)
│       └── test/java/...             JUnit5 + Spring Boot tests
│
├── frontend/                         Vite + React + TypeScript + Tailwind
│   ├── package.json
│   ├── tailwind.config.js
│   ├── vite.config.ts
│   └── src/
│       ├── App.tsx
│       ├── main.tsx
│       ├── index.css
│       ├── config.ts
│       ├── components/               Grid, Cell, Sidebar, Leaderboard,
│       │                             UserSetup, ConnectionStatus, Toasts
│       ├── hooks/                    useRealtimeGrid, useClaimCell, useLeaderboard
│       ├── services/                 api.ts (REST), websocket.ts (STOMP/SockJS)
│       ├── store/                    Zustand: useGridStore, useUserStore, useUiStore
│       └── types/                    shared TS types
│
├── docker-compose.yml                postgres + backend
└── README.md
```

---

## Tech stack

| Layer       | Choice                                           |
| ----------- | ------------------------------------------------ |
| Runtime     | Java 17, Spring Boot 3.3                         |
| Web         | Spring MVC + Spring WebSocket (STOMP, SockJS)    |
| Persistence | Spring Data JPA + Hibernate, PostgreSQL 16       |
| Concurrency | JPA optimistic locking (`@Version`)              |
| Frontend    | React 18 + Vite + TypeScript                     |
| Styling     | Tailwind CSS                                     |
| State       | Zustand (with `persist` for the user identity)   |
| Realtime    | `@stomp/stompjs` over `sockjs-client`            |
| Tests       | JUnit 5 + Spring Boot Test, H2 (`test` profile)  |
| Container   | Multi-stage Dockerfile, Docker Compose           |

---

## Running it

### Option A — Docker Compose (recommended)

```bash
docker compose up --build
```

Then start the frontend (Vite dev server proxies `/api` and `/ws` to the backend):

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173.

> **Windows + OneDrive note:** if `npm install` is interrupted (e.g. OneDrive
> briefly locks a file and you see `EPERM rmdir` warnings) you may end up
> with a half-written `node_modules/` and a `package-lock.json` that's
> missing platform-specific optional dependencies like
> `@rollup/rollup-win32-x64-msvc`. `npm run dev` will then fail with
> *"Cannot find module @rollup/rollup-win32-x64-msvc"*. Fix:
>
> ```powershell
> Remove-Item -Recurse -Force node_modules
> Remove-Item -Force package-lock.json
> npm install
> ```
>
> Pausing OneDrive sync during the install avoids it entirely.

### Option B — Local dev

```bash
# 1) Postgres
docker compose up -d postgres

# 2) Backend
cd backend
mvn spring-boot:run

# 3) Frontend
cd ../frontend
npm install
npm run dev
```

### Configuration

Backend env vars (all have sensible defaults):

| Variable                       | Default                                                      | Description                              |
| ------------------------------ | ------------------------------------------------------------ | ---------------------------------------- |
| `SPRING_DATASOURCE_URL`        | `jdbc:postgresql://localhost:5432/pixelboard`                | JDBC URL                                 |
| `SPRING_DATASOURCE_USERNAME`   | `pixelboard`                                                 |                                          |
| `SPRING_DATASOURCE_PASSWORD`   | `pixelboard`                                                 |                                          |
| `PIXELBOARD_GRID_WIDTH`        | `50`                                                         | grid width (cells)                       |
| `PIXELBOARD_GRID_HEIGHT`       | `50`                                                         | grid height (cells)                      |
| `PIXELBOARD_CLAIM_COOLDOWN_MS` | `500`                                                        | per-user click cooldown (0 disables)     |
| `PIXELBOARD_CORS_ORIGINS`      | `http://localhost:5173,http://localhost:4173`                | comma-separated list                     |

---

## API

### REST

| Method | Path                          | Body / Query              | Returns                       |
| ------ | ----------------------------- | ------------------------- | ----------------------------- |
| `GET`  | `/api/grid`                   | —                         | `GridSnapshot`                |
| `POST` | `/api/cell/claim`             | `ClaimRequest` (JSON)     | `ClaimResponse` (200) / 4xx   |
| `POST` | `/api/users`                  | `{name, color}`           | `UserDto`                     |
| `GET`  | `/api/leaderboard?limit=10`   | —                         | `LeaderboardEntry[]`          |
| `GET`  | `/actuator/health`            | —                         | health JSON                   |

Error responses are uniformly shaped:

```json
{
  "timestamp": "2026-04-27T09:14:33Z",
  "status": 409,
  "error": "Conflict",
  "message": "Cell (3, 4) was claimed by someone else. Try again.",
  "path": "/api/cell/claim"
}
```

`429` includes a `Retry-After-Ms` header.

### WebSocket

- **Endpoint**: `GET /ws` (SockJS handshake)
- **Topic**: `/topic/cell-updates` — broadcast on every successful claim, payload is a `CellDto`
- **Topic**: `/topic/grid` — reserved for bulk events (snapshots, admin resets)

---

## Database schema

Single grid, two tables. See `backend/src/main/resources/db/schema.sql` for
canonical DDL (Hibernate also auto-creates this from the JPA entities).

```sql
CREATE TABLE users (
    id            VARCHAR(36)  PRIMARY KEY,
    name          VARCHAR(32)  NOT NULL,
    color         VARCHAR(9)   NOT NULL,
    created_at    TIMESTAMPTZ  NOT NULL,
    last_claim_at TIMESTAMPTZ
);
CREATE INDEX idx_users_name ON users (name);

CREATE TABLE cells (
    id          BIGINT       PRIMARY KEY,            -- y * width + x
    x           INTEGER      NOT NULL,
    y           INTEGER      NOT NULL,
    owner_id    VARCHAR(36),
    owner_name  VARCHAR(32),
    owner_color VARCHAR(9),
    updated_at  TIMESTAMPTZ,
    version     BIGINT       NOT NULL DEFAULT 0,
    CONSTRAINT uk_cells_xy UNIQUE (x, y)
);
CREATE INDEX idx_cells_xy    ON cells (x, y);
CREATE INDEX idx_cells_owner ON cells (owner_id);
```

Why `id = y * width + x`? Deterministic, gap-free primary key. Lookups by
coordinate become a single PK probe with no extra index roundtrip, and the
total row count stays bounded and predictable, which simplifies caching
(`width * height` rows fit in memory with room to spare for any reasonable
board).

---

## Concurrency model

Two users clicking the same cell at the same instant must produce a single,
deterministic outcome.

We use **JPA optimistic locking**: every `Cell` carries a `@Version Long`.
On flush, Hibernate emits

```sql
UPDATE cells SET ..., version = version + 1
WHERE id = ? AND version = ?
```

When two transactions race:

1. Both load the cell at `version = N`.
2. Both attempt the update with `WHERE version = N`.
3. Exactly one row is affected. The other transaction sees zero rows
   updated and Hibernate raises `OptimisticLockingFailureException`.
4. Our `GridService` translates this to `CellConflictException`, which the
   global handler maps to `HTTP 409`.

`ClaimExecutor` lives in its own bean so the `@Transactional` proxy is
honoured (Spring AOP doesn't intercept self-invocations on the same bean).
`saveAndFlush` forces the version check to fail fast inside the transaction
rather than at commit time.

**Why optimistic over `SELECT ... FOR UPDATE`?**

- Claims are sub-millisecond writes; row-level locks across an HTTP
  boundary would just queue requests behind each other.
- Contention on any one cell is rare in a 50×50+ grid.
- Optimistic locking has zero coordination overhead in the happy path,
  which matters at 10k+ concurrent users.

This is exercised by `GridServiceTest#concurrent_claims_on_same_cell_surface_conflicts`,
which fires 32 parallel claims at the same cell and asserts that conflicts
are surfaced (no silent overwrites).

---

## Realtime data flow

```
   ┌───────────┐  click   ┌──────────────────┐   tx + version check
   │ React UI  │─────────▶│  POST /cell/claim │────────────────────────┐
   └───────────┘          └──────────────────┘                         ▼
         ▲                                                      ┌──────────┐
         │  STOMP frame on /topic/cell-updates                  │ Postgres │
         │                                                      └──────────┘
         │                                                            │
         │                                                            ▼
         │   ┌──────────────────┐    SimpMessagingTemplate    ┌───────────────┐
         └───│ STOMP/SockJS hub │◀───────────────────────────│ BroadcastSvc  │
             └──────────────────┘                            └───────────────┘
```

Broadcast happens **after** the transaction commits, so subscribers never
see a phantom update. The frontend store guards against out-of-order frames
by ignoring updates with a stale `version`.

---

## Frontend rendering strategy

The grid can grow to thousands of cells. Naive React would re-render
everything on each WS frame. Instead:

- Cells live in a **flat `Map<"x,y", CellDto>`** in Zustand.
- Each `<Cell />` calls `useCellState(x, y)`, a **selector** that subscribes
  only to its own coordinate. A single update re-renders one cell.
- `<Cell />` is `memo`'d and key'd by coordinate.
- Zoom & pan are CSS transforms on a wrapper element — no layout, no
  per-cell re-render when the user pans.
- The pop animation is restarted via a per-cell `tick` counter, so even
  re-claims by the same owner animate.

---

## UX details

- **Connection status** in the sidebar: `connecting`, `connected`,
  `reconnecting`, `disconnected`. After a reconnect we re-fetch the snapshot
  to recover any missed updates.
- **Toasts** for success / conflict / cooldown.
- **Cooldown** rendered as a shrinking progress bar with live countdown.
- **Click animation** (cell-pop) on every mutation, even from other users.
- **Hover / active** states on every cell.
- **Zoom & pan**: `Ctrl/⌘+wheel` to zoom, `Shift+drag` (or middle-mouse) to
  pan. A floating control gives explicit zoom in/out + reset.
- **Coverage** and **per-user squares** stats update live.
- **Leaderboard** computed from the live grid map, falling back to the
  REST endpoint until the WS feed catches up.

---

## Bonus features implemented

- ✅ **Cooldown between clicks** (server-enforced, client-respected)
- ✅ **Leaderboard** (top users by cells owned, live)
- ✅ **Zoom & pan**
- ✅ **Cell capture animation**
- ✅ **Total owned cells per user** (your stats + leaderboard)

---

## Tests

```bash
cd backend
mvn test
```

Coverage:

| Test                                                                      | Focus                                            |
| ------------------------------------------------------------------------- | ------------------------------------------------ |
| `GridServiceTest#getSnapshot_returns_initialised_grid`                    | Grid initializer pre-seeds correctly             |
| `GridServiceTest#claim_updates_cell_and_broadcasts`                       | Happy path: DB write + WS broadcast              |
| `GridServiceTest#claim_rejects_out_of_bounds`                             | Input validation                                 |
| `GridServiceTest#claim_idempotent_for_same_owner`                         | Re-claiming your own cell is a no-op             |
| `GridServiceTest#competing_claim_overwrites_when_no_concurrency`          | Sequential overwrites work                       |
| `GridServiceTest#concurrent_claims_on_same_cell_surface_conflicts`        | **32-thread race surfaces conflicts**            |
| `CooldownServiceTest#blocks_rapid_repeat`                                 | Cooldown blocks repeats                          |
| `CooldownServiceTest#allows_after_cooldown_elapsed`                       | Cooldown expires correctly                       |
| `CooldownServiceTest#concurrent_calls_for_same_user_resolve_to_one_winner`| Cooldown is race-free                            |

Tests run against in-memory **H2** (`spring.profiles.active=test`), so no
external Postgres is required.

---

## Scalability — how this scales to 10k+ concurrent users

The reference deployment is single-node and good for low thousands of
concurrent connections. Here's how each tier evolves under load.

### 1) Spring Boot horizontal scaling

The HTTP layer is stateless: every claim is a single transaction with no
session state, so we can run **N** stateless app instances behind any
reasonable load balancer (NGINX, ALB, GCLB). Sticky sessions are *not*
required for REST. They *are* required for SockJS fallback transports
(XHR streaming / long-polling); enable cookie-based affinity at the LB or
configure SockJS with `sessionCookieNeeded=false` and use only the
WebSocket transport.

Recommended sizing per instance:

- Tomcat threads: 200
- HikariCP pool: 20–30 (matches DB connection budget)
- Heap: 1–2 GB with G1 (already set in the Dockerfile)

### 2) WebSocket fan-out with Redis pub/sub

Spring's in-memory simple broker only fans out to subscribers connected to
**that JVM**. Across N instances you need a shared bus.

**Pattern A — Redis pub/sub (recommended for this app):**

```
                  ┌────────┐ ┌────────┐ ┌────────┐
   clients <----- │  app-1 │ │  app-2 │ │  app-N │
                  └────┬───┘ └────┬───┘ └────┬───┘
                       │          │          │
                       └────┬─────┴────┬─────┘
                           publish/subscribe
                                │
                          ┌─────────┐
                          │  Redis  │
                          └─────────┘
```

Replace `BroadcastService` with one that publishes to a Redis channel, and
add a Redis subscriber that calls `SimpMessagingTemplate.convertAndSend`
locally. Every node receives every update; no broker lock-in.

**Pattern B — External STOMP broker** (RabbitMQ / ActiveMQ Artemis):

Swap `enableSimpleBroker(...)` for `enableStompBrokerRelay("/topic")`.
Spring relays STOMP frames to the broker; clients keep talking STOMP,
unchanged. Best when you also need persistent topics, ACLs, or fan-out
beyond Spring nodes.

### 3) Database

- **Connection pool**: HikariCP at 20–30 per instance is enough for hot
  workloads; the bottleneck is usually CPU, not connections.
- **Indexing**: the schema already has `(x, y)` and `owner_id`. Both queries
  used by the app — coordinate lookup and leaderboard aggregation — hit an
  index. The leaderboard query is `O(rows where owner_id is not null)`,
  which is cheap relative to grid size; for very large grids switch to a
  materialised view refreshed on a timer.
- **Read replicas**: `GET /api/grid` and `GET /api/leaderboard` are read-only
  and trivially route to a replica via Spring's `LazyConnectionDataSourceProxy` +
  `AbstractRoutingDataSource`. Writes stay on the primary.
- **Sharding by region**: if you ever run *many* boards, partition `cells`
  by `board_id` and route by hash; a single board still fits comfortably
  on one shard.

### 4) Hot-cell contention

Optimistic locking is great for low contention, but if the entire user
base hammers a single cell, success rate drops. Two mitigations:

- **Per-user cooldown** (already implemented) — naturally smooths bursts.
- **Single-writer queue per cell**: if hot-cell contention becomes an
  issue, route writes through a per-cell virtual actor (e.g. a small
  Disruptor / Kafka-keyed-by-cellId pipeline) so claims serialise
  without DB-level rollbacks.

### 5) Handling 10k+ concurrent users

Order-of-magnitude budget on a 4 vCPU node:

| Resource         | 10k users                                                     |
| ---------------- | ------------------------------------------------------------- |
| WS connections   | 1× node holds ~10k easily with NIO; 3× nodes is comfortable.  |
| Claim throughput | At a 500ms cooldown, peak is `users / 0.5 = 20k claims/s`.    |
| DB writes        | At ~5k inserts/updates per node-second, Postgres handles this with batching + indexes; otherwise scale-out reads. |
| Broadcast fanout | 10k subscribers × 20k claims/s = 200M frames/s — too much. Throttle: send a **batched delta frame** every 50ms. |

The single biggest knob at very large scale is the **broadcast fan-out
volume**, not the database. Switching `/topic/cell-updates` to publish a
**coalesced batch** of cells every ~50ms (instead of one frame per claim)
collapses that 200M figure by ~10×, and the human eye can't tell the
difference at 20Hz updates.

### 6) Observability

The backend exposes `/actuator/health` and `/actuator/metrics`. Wire
Micrometer to Prometheus + Grafana, alert on:

- `pixelboard.claim.conflict.rate` (custom counter — high values = hot
  cells / abuse)
- `hikaricp.connections.usage`
- `process.cpu.usage`
- WebSocket session count (custom gauge from `SimpUserRegistry`)

---

## Code-quality notes

- Constructor injection everywhere (no field injection).
- DTOs at every API boundary; entities never leak.
- Layering: `controller` ↔ `service` ↔ `repository`. Controllers do no
  business logic.
- One global exception handler; no scattered `try/catch` polluting controllers.
- Cooldown is its own service, not glued onto the claim path.
- Frontend has no class components, no prop drilling, and per-cell selectors
  for O(1) re-render cost.
- `noUnusedLocals` + `noUnusedParameters` on the TS side.

---

## What's intentionally NOT included

- Auth: any user can pick any name; this is a public canvas. Add JWT or
  session auth at the controller layer when needed.
- Rate-limit IP/global throttling: not in scope, but easy to add via
  Bucket4j or an LB-level limit.
- Cell history / replay: the current `Cell` row is the latest state. Add an
  `events` append-only table if you want time-travel.
