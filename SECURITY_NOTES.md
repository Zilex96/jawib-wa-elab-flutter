# Security Architecture & Audit Notes: «جاوب والعب — Jawib Wa El'ab» 🛡️

This document outlines the security controls, policies, and hardening measures implemented across the codebase to ensure robust protection in production environments.

---

## 1. Zero Question & Hand Leak Policy (Game Integrity)

Online card trivia games are vulnerable to client-side cheating if question answers or hidden cards are sent to browsers. The following controls are strictly enforced:

### A) Zero Correct Answer Leaks (`correctOptionId`)
- **Server Authoritative**: When a player is prompted with a question, the server emits `TurnPhase.questionActive` or `TurnPhase.mediaPlaying` with `ActiveQuestionPayload`.
- **Field Stripping**: The server **never** sends `correctOptionId` in public payloads or socket broadcasts.
- **Server Validation**: The client only sends `{ questionId, selectedOptionId }`. The server compares `selectedOptionId` against the internal database record and emits boolean results (`isCorrect: true/false`).

### B) Shuffled Option Presentation
- The server randomly shuffles answer options before broadcasting to prevent position-based guessing attacks or predictable order caching.

### C) Private Hand Concealment
- Every player's hand is stored securely on the server.
- The public game state (`PublicGameState`) broadcasts only `cardCount` and public played discard pile cards.
- Full card objects (`PlayerPrivateState`) are sent exclusively to the individual authenticated player's private socket room (`socket.emit('private_state', ...)`).

---

## 2. Admin Authentication & Protection

### A) Password Hashing
- Admin passwords are never stored in plaintext.
- Hashing is performed using `bcryptjs` with **12 salt rounds**.

### B) Cryptographic Session Tokens
- Upon successful authentication (`POST /api/admin/login`), the server generates a 32-byte cryptographically secure pseudorandom token using Node's `crypto.randomBytes(32).toString('hex')` (256 bits of entropy).
- Tokens are stored in a bounded session map with 24-hour expiration.

### C) Brute-Force Rate Limiting
- To mitigate brute-force password guessing, an IP-based rate limiter restricts login attempts to **5 attempts per 15-minute window**.
- Subsequent attempts receive HTTP `429 Too Many Requests`.

### D) Protected Admin Endpoints
- All `/api/admin/*` routes require the `requireAdminAuth` middleware.
- Missing, expired, or invalid bearer tokens result in immediate HTTP `401 Unauthorized` without executing downstream controllers.

---

## 3. CSV Formula Injection Defense

When exporting questions to CSV format (`GET /api/admin/questions/export`):
- Spreadsheet software (Microsoft Excel, LibreOffice, Google Sheets) interprets cells starting with `=`, `+`, `-`, `@`, `\t`, or `\r` as formulas or dynamic command executions.
- All cell strings are sanitized: any cell beginning with these characters is prefixed with a single quote (`'`), neutralizing formula execution.
- Content is safely quoted and escaped to prevent delimiter and newline hijacking.

---

## 4. Room Authorization & Cryptographic Tokens

### A) Host Privilege Protection
- Creating a room (`POST /api/rooms/create`) generates a unique `hostToken` (`crypto.randomBytes(16).toString('hex')`).
- The player who created the room must provide this `hostToken` when connecting via WebSocket (`join_room`).
- No other player can usurp host privileges or claim the host seat.

### B) Host-Only Game Actions
- Critical game room operations (`addBot`, `removeBot`, `updateCategories`, `startGame`, `startNextRound`, `restartTournament`, `cancelMatch`) strictly verify `socket.data.isHost === true` on the server before mutating room state.

### C) Reconnection Token Verification
- When joining a room, each player receives a 24-byte cryptographically random `sessionToken`.
- On page refresh (`F5`) or network disconnect, the client presents the `sessionToken`.
- The server verifies that the token corresponds to an existing seated player in that room.
- Invalid tokens or unauthorized room codes return `ROOM_NOT_FOUND` or `PLAYER_NOT_FOUND`.

---

## 5. Denial of Service & Resource Exhaustion Controls

### A) Stale Room Auto-Cleanup
- Inactive rooms without connected players are automatically garbage-collected after a 15-minute grace period to prevent memory leaks and orphaned objects.

### B) Reconnection Grace Windows
- Disconnected players have a 60-second grace window to reconnect before automatic forfeiture, preventing room deadlocks while protecting active matches from premature termination.

### C) Room Capacity Enforcing
- Rooms enforce a strict cap of 8 players. Attempts to join full rooms return `{ success: false, error: 'ROOM_FULL' }`.
