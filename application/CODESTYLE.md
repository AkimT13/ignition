# CODESTYLE-648

---

## Typing

### Rule 1: Type Everything

All code must be fully typed. Every parameter, every return, every attribute. Avoid `any`, `as any`, and `@ts-ignore` — use generics, `TypedDict`-style interfaces, domain models, or constraints instead. If you must suppress the type checker, attach a "why" comment on the same line.

**Bad**:

```ts
function process(data: any) {
  return data.key
}
```

**Good**:

```ts
interface BaseModel {
  toJSON(): Record<string, unknown>
}

function asJson<T extends BaseModel>(model: T): Record<string, unknown> {
  return model.toJSON()
}

function listAsJson<T extends BaseModel>(models: T[]): Record<string, unknown>[] {
  return models.map((m) => m.toJSON())
}
```

### Rule 2: Explicit props interfaces

Never use `React.FC`. Props interfaces are always declared explicitly with a name.

**Bad**:

```tsx
const OrderCard: React.FC<{ order: Order; onClick: () => void }> = ({ order, onClick }) => { ... }
```

**Good**:

```tsx
interface OrderCardProps {
  order: Order
  onClick: () => void
}

function OrderCard({ order, onClick }: OrderCardProps) { ... }
```

### Rule 3: Prefer `interface` for object shapes, `type` for unions/intersections

**Bad**:

```ts
type User = {
  id: string
  name: string
}
```

**Good**:

```ts
interface User {
  id: string
  name: string
}

type Status = "active" | "pending" | "cancelled"
```

---

## Naming

### Rule 4: Case conventions

`camelCase` for functions and variables. `PascalCase` for classes, interfaces, type aliases, and components. `UPPER_SNAKE_CASE` for constants.

**Bad**:

```ts
function ProcessOrder(OrderId: string): void {
  const MAX_retries = 3
}
```

**Good**:

```ts
function processOrder(orderId: string): void {
  const MAX_RETRIES = 3
}
```

### Rule 5: Boolean names read as questions

Prefix booleans with `is`, `has`, `should`, `can`. The name must read as a true/false question.

**Bad**:

```ts
function toggleOrderStatus(order: Order, user: User): void {
  const active = order.status === "active"
  const perms = checkPermissions(user, order.projectId)
  if (active && perms) {
    order.status = "inactive"
  }
}
```

**Good**:

```ts
function toggleOrderStatus(order: Order, user: User): void {
  const isActive = order.status === "active"
  const hasWriteAccess = checkPermissions(user, order.projectId)
  if (isActive && hasWriteAccess) {
    order.status = "inactive"
  }
}
```

### Rule 6: Functions are verb-noun

The name says what it does and what it acts on.

**Bad**:

```ts
function orders(userId: string): Order[] { ... }
function dataProcess(payload: Record<string, unknown>): Result { ... }
function handler(event: WebhookEvent): void { ... }
```

**Good**:

```ts
function listOrders(userId: string): Order[] { ... }
function processPayload(payload: Record<string, unknown>): Result { ... }
function handleWebhookEvent(event: WebhookEvent): void { ... }
```

### Rule 7: Collections are plural

Singular names for single items, plural names for collections. No `List` suffix.

**Bad**:

```ts
const order = db.listOrders(userId)    // returns an array, name says singular
const itemList = db.listItems(orderId) // redundant "List" suffix
```

**Good**:

```ts
const orders = db.listOrders(userId)
const items = db.listItems(orderId)
const order = db.getOrder(orderId)
```

### Rule 8: No abbreviations

Spell words out. The only exceptions are universally understood: `id`, `url`, `db`, `api`, `http`, `config`, `auth`, `env`.

**Bad**:

```ts
function createTxn(cust: Customer, msg: string): void { ... }
```

**Good**:

```ts
function createTransaction(customer: Customer, message: string): void { ... }
```

### Rule 9: File names describe what the file does

If you can't name it in 2-3 words, the file does too much.

**Bad**:

```
u.tsx
os.tsx
helpers.ts
```

**Good**:

```
users.tsx
order-summary.tsx
auth-middleware.ts
```

---

## Size and Structure

### Rule 10: Functions max ~100 lines

Longer than 100 lines → split. Each function does one thing.

**Bad**:

```ts
function processOrder(orderId: string): Receipt {
  // 250 lines of validation, pricing, tax calculation, charging, emailing, logging
  ...
}
```

**Good**:

```ts
function processOrder(orderId: string): Receipt {
  const order = validateOrder(orderId)
  const total = calculateTotal(order)
  const charge = chargeCustomer(order.customerId, total)
  sendReceipt(order.customerId, charge)
  return buildReceipt(order, charge)
}
```

### Rule 11: Files max ~1000 lines

Longer than 1000 lines → split by concern.

### Rule 12: Cyclomatic complexity max 10

A function with more than ten branches is too complex. Simplify.

### Rule 13: Single responsibility at every scale

Each function does one thing. Each file has one concern. Each class has one domain. Split by concern — a 2000-line `db.ts` covering users, orders, billing, tags, and analytics is a God object.

**Bad**:

```ts
// db.ts — 2000 lines, all domains on one class
class DB {
  async createUser(...): Promise<User> { ... }
  async createOrder(...): Promise<Order> { ... }
  async getBalance(...): Promise<Decimal> { ... }
  async createTag(...): Promise<Tag> { ... }
  async getProfile(...): Promise<Profile> { ... }
  // ... 50 more methods ...
}
```

**Good**:

```ts
// db/users.ts    — UserService
// db/orders.ts   — OrderService
// db/billing.ts  — BillingService
// db/tags.ts     — TagService
// db/profiles.ts — ProfileService

// db/index.ts — composes all services
export class DB {
  constructor(
    public users: UserService,
    public orders: OrderService,
    public billing: BillingService,
    public tags: TagService,
    public profiles: ProfileService,
  ) {}
}

// usage
await db.users.create(data)
await db.orders.get(orderId)
```

---

## Function Design

### Rule 14: Early returns, shallow nesting

Guard clauses first. Flat flow beats nested branches. Nesting more than 3 levels is a smell — invert conditions, return early, or extract functions.

**Bad**:

```ts
async function listItems(orderId: string) {
  const order = await getOrder(orderId)
  if (order) {
    const items = await db.listItems(orderId)
    if (items) {
      return { items }
    } else {
      return { items: [] }
    }
  }
}
```

**Good**:

```ts
async function listItems(orderId: string) {
  await requireOrderAccess(db, orderId, userId)
  const items = await db.listItems(orderId)
  if (items.length === 0) {
    return { items: [] }
  }
  return { items }
}
```

### Rule 15: Multi-line signatures for 3+ parameters

When a function has 3 or more parameters, break each to its own line.

**Bad**:

```ts
function chunkItems(items: Item[], targetTokens: number = CHUNK_TARGET_TOKENS, overlapTokens: number = CHUNK_OVERLAP_TOKENS): Chunk[] { ... }
```

**Good**:

```ts
function chunkItems(
  items: Item[],
  targetTokens: number = CHUNK_TARGET_TOKENS,
  overlapTokens: number = CHUNK_OVERLAP_TOKENS,
): Chunk[] { ... }
```

### Rule 16: No magic numbers

Every literal value becomes a named constant with a "why" comment.

**Bad**:

```ts
let text = content.slice(0, 2000)
let shortTitle = title
if (title.length > 300) {
  shortTitle = title.slice(0, 300)
}
```

**Good**:

```ts
/** Max characters shown in preview cards before truncation. */
const MAX_SUMMARY_LENGTH = 2000

/** Hard limit for title rendering in the sidebar. */
const MAX_TITLE_LENGTH = 300

let text = content.slice(0, MAX_SUMMARY_LENGTH)
let shortTitle = title
if (title.length > MAX_TITLE_LENGTH) {
  shortTitle = title.slice(0, MAX_TITLE_LENGTH)
}
```

---

## Commentary

### Rule 17: Comments explain why, not what

Never restate what the code plainly shows. Narrate intent, invariants, and trade-offs. Keep it sparse — a tight paragraph beats a wall of inline notes. If a comment doesn't increase long-term understanding, delete it.

**Bad**:

```ts
// Increment counter by 1
counter += 1

// Loop over users
for (const user of users) { ... }
```

**Good**:

```ts
// Burst allowance: give the first 10 requests in any 60s window free passage
if (burstCounter < BURST_LIMIT) {
  burstCounter += 1
  return
}
```

### Rule 18: JSDoc comments must add information

A JSDoc comment that restates the function name is worse than no comment. Skip it for one-liners, CRUD wrappers, and trivial getters.

**Bad**:

```ts
/** Get the balance. */
function getBalance(accountId: string): Decimal {
  return db.getBalance(accountId)
}
```

**Good**:

```ts
function getBalance(accountId: string): Decimal {
  return db.getBalance(accountId)
}
```

### Rule 19: File header comments explain architecture

Every non-trivial file has a header comment describing its role in the system. Not "what" it is — what it does for the larger whole.

**Bad**:

```ts
/** Chunker file. */
```

**Good**:

```ts
/**
 * End-to-end document processing pipeline: parse → chunk → embed → store.
 * Binary assets are stored separately in object storage for multimodal
 * inference at query time.
 */
```

### Rule 20: Test names explain *why* the test exists

Not what it asserts. Why it matters.

**Bad**:

```ts
it("tests chunkItems with empty array", () => {
  expect(chunkItems([])).toEqual([])
})
```

**Good**:

```ts
it("must produce empty output for empty input, never throw", () => {
  expect(chunkItems([])).toEqual([])
})
```

### Rule 21: TODO comments name an owner or ticket

**Bad**:

```ts
// TODO: fix this later
```

**Good**:

```ts
// TODO(alice): migrate to streaming response before 2026-Q2
```

### Rule 22: No commented-out code on main

Delete it. Git history is the archive.

**Bad**:

```ts
// const oldValue = legacyCalculation(x)
// if (oldValue > threshold) {
//   return oldValue
// }
const newValue = calculate(x)
```

**Good**:

```ts
const newValue = calculate(x)
```

---

## Imports

### Rule 23: Group imports: built-ins, third-party, local

Order is: Node built-ins (`node:*`) → third-party packages → absolute/aliased local imports → relative imports. One blank line between groups. Alphabetized within each group.

**Bad**:

```ts
import { parseOrder } from "@/lib/orders"
import { useState } from "react"
import { clsx } from "clsx"
import { Button } from "./Button"
import { readFile } from "node:fs/promises"
```

**Good**:

```ts
import { readFile } from "node:fs/promises"

import { clsx } from "clsx"
import { useState } from "react"

import { parseOrder } from "@/lib/orders"

import { Button } from "./Button"
```

### Rule 24: Prefer named imports; no barrel re-exports without intent

Named imports show exactly which symbols a file uses and help tree-shaking. Namespace imports (`import * as X`) are acceptable only when the module exposes a coherent namespace. Barrel re-exports (`export * from "..."`) must be deliberate, not a side effect of organizational laziness.

**Bad**:

```ts
// lib/index.ts — accidental barrel, re-exports everything
export * from "./orders"
export * from "./users"
export * from "./billing"
// callers have no idea where `createOrder` comes from
```

**Good**:

```ts
// lib/index.ts — explicit re-exports of the public surface
export { createOrder, listOrders } from "./orders"
export { createUser, getUser } from "./users"
export { getBalance } from "./billing"
```

### Rule 25: Re-exports must be deliberate

If a module re-exports another, do it explicitly in `index.ts`, never as a side effect of regular imports.

---

## Error Handling

### Rule 26: Fail loudly with specific errors

Never silently swallow errors. Never use empty `catch` blocks without re-raising unknown errors. Check the error type, log with context, and chain via the `cause` option.

**Bad**:

```ts
try {
  const result = await riskyOperation()
} catch {
  // silent failure
}
```

**Good**:

```ts
try {
  const result = await riskyOperation()
} catch (err) {
  if (err instanceof SpecificError) {
    logger.error("Operation failed", { error: err })
    throw new OperationFailedError("Cannot proceed", { cause: err })
  }
  throw err // unknown — let it bubble
}
```

### Rule 27: Never leak internals in API responses

No stack traces, file paths, internal IPs, API keys, tokens, or infrastructure details. Log the real error server-side; sanitize before returning.

**Bad**:

```ts
return new Response(JSON.stringify({ error: err.stack }), { status: 500 })
```

**Good**:

```ts
logger.error("DB error", { error: err, stack: err.stack })
return new Response(
  JSON.stringify({ error: "Failed to process your request." }),
  { status: 500 },
)
```

### Rule 28: Frontend surfaces every error

Every fetch/network call must handle failure visibly — toast, inline state, or an error component. The one exception is background polling, which may swallow individual network hiccups.

**Bad**:

```ts
const res = await fetch("/api/orders/123").catch(() => null)
if (!res) return // silent failure
```

**Good**:

```ts
const res = await fetch("/api/orders/123")
if (!res.ok) {
  const apiErr = await parseApiError(res)
  showError(getErrorMessage(apiErr, "Failed to load order."))
  return
}
```

---

## Testing

### Rule 29: Every function has tests

Production functions without tests are incomplete.

### Rule 30: Test at the boundaries

Empty input. Null/undefined. Maximum values. Error conditions. Edge cases. Every function's test suite covers these explicitly.

**Bad**:

```ts
it("chunks items", () => {
  const chunks = chunkItems([{ text: "normal input" }])
  expect(chunks).toHaveLength(1)
})
```

**Good**:

```ts
it("must produce empty output for empty input, never throw", () => {
  expect(chunkItems([])).toEqual([])
})

it("must produce exactly one chunk for a single short item", () => {
  const chunks = chunkItems([{ text: "short" }], { targetTokens: 500 })
  expect(chunks).toHaveLength(1)
  expect(chunks[0].chunkIndex).toBe(0)
  expect(chunks[0].content).toContain("short")
})
```

---

## Concurrency and Async

### Rule 31: Never block the event loop

JavaScript is single-threaded. Sync I/O, blocking file reads, large CPU computations, or calling sync APIs inside handlers freeze every other request. Use async equivalents or offload to workers.

**Bad**:

```ts
async function generateReport(orderId: string): Promise<Report> {
  const data = readFileSync(`data/${orderId}.json`, "utf8") // sync I/O blocks event loop
  const pdf = renderPdfSync(JSON.parse(data))               // CPU-bound in main loop
  return pdf
}
```

**Good**:

```ts
async function generateReport(orderId: string): Promise<Report> {
  const data = await readFile(`data/${orderId}.json`, "utf8")
  const pdf = await renderPdfAsync(JSON.parse(data)) // runs in worker
  return pdf
}
```

### Rule 32: Structured concurrency only

Always `Promise.all` or `Promise.allSettled`. Never fire-and-forget — an unawaited promise that rejects silently disappears.

**Bad**:

```ts
sendNotification(userId) // returns a promise that's never awaited
```

**Good**:

```ts
await Promise.all([
  sendNotification(userId),
  updateAuditLog(event),
])
```

### Rule 33: Interrupt-safe state transitions

Async functions must be safe to interrupt at any `await`. If the process dies or the client disconnects between two awaits, don't leave half-written state. When you write to two systems, the first write must be idempotent or reversible.

**Bad**:

```ts
async function transferOrder(orderId: string, targetProjectId: string): Promise<void> {
  await db.removeFromProject(orderId)                         // process dies here →
  await db.addToProject(orderId, targetProjectId)             // order belongs to nothing
}
```

**Good**:

```ts
async function transferOrder(orderId: string, targetProjectId: string): Promise<void> {
  await db.addToProject(orderId, targetProjectId)             // add first (idempotent)
  await db.removeFromProject(orderId, { exclude: targetProjectId }) // then remove old
}
```

### Rule 34: Explicit timeouts on everything external

Every network call, subprocess, and external service gets an explicit timeout via `AbortSignal` or equivalent.

**Bad**:

```ts
const response = await fetch(url, {
  method: "POST",
  body: JSON.stringify(payload),
})
```

**Good**:

```ts
const response = await fetch(url, {
  method: "POST",
  body: JSON.stringify(payload),
  signal: AbortSignal.timeout(30_000), // 30s
})
```

---

## Design Philosophy

### Rule 35: Maximum clarity with minimum redundancy

Compact code, not compressed code. Every line serves a purpose, and every purpose is obvious. Acceptance test: can you debug this at 3 AM with a production outage? Can you set a breakpoint on each logical step? If no, it's too clever.

**Bad** (verbose, redundant branches):

```ts
async function requireResourceAccess(
  db: DB,
  resourceId: string,
  userId: string,
): Promise<Resource> {
  const resource = await db.getResource(resourceId)
  if (resource === null) {
    throw new Error("Resource not found.")
  } else {
    const project = await db.getProject(resource.projectId)
    if (project === null) {
      throw new Error("Resource not found.")
    } else {
      if (project.ownerId !== userId) {
        throw new Error("Resource not found.")
      } else {
        return resource
      }
    }
  }
}
```

**Good**:

```ts
async function requireResourceAccess(
  db: DB,
  resourceId: string,
  userId: string,
): Promise<Resource> {
  const resource = await db.getResource(resourceId)
  if (!resource) {
    throw new Error("Resource not found.")
  }
  const project = await db.getProject(resource.projectId)
  if (!project || project.ownerId !== userId) {
    throw new Error("Resource not found.")
  }
  return resource
}
```

### Rule 36: Zero technical debt

Before every change ask: does this introduce debt? Debt includes: abstractions used fewer than 3 times, comments explaining what code does, defensive checks without clear failure modes, premature optimization, God objects. Three similar lines beats a premature abstraction — wait for concrete uses before extracting.

**Bad**:

```ts
class BuilderFactory {
  createBuilder(type: string): Builder {
    if (type === "zip") return new ZipBuilder()
    if (type === "container") return new ContainerBuilder()
    throw new Error(`unknown type: ${type}`)
  }
}
```

**Good**:

```ts
function buildZip(...) { ... }
function buildContainer(...) { ... }
```

---

## Taste

### Rule 37: Eliminate special cases

When you find yourself writing `if (specialCase)`, stop. Ask: what perspective change would make the special case just another instance of the normal case?

**Bad** (three cases for first, middle, last position):

```ts
function insert<T>(arr: T[], item: T, position: number): T[] {
  if (position === 0) {
    return [item, ...arr]
  } else if (position === arr.length) {
    return [...arr, item]
  } else {
    return [...arr.slice(0, position), item, ...arr.slice(position)]
  }
}
```

**Good** (one expression handles all positions — `slice(0, 0)` and `slice(length)` are empty arrays, so the edges fall out naturally):

```ts
function insert<T>(arr: T[], item: T, position: number): T[] {
  return [...arr.slice(0, position), item, ...arr.slice(position)]
}
```

### Rule 38: Data-driven over control flow

Lookup tables, rule lists, and config dicts beat if/else chains. Adding a new case should be adding a row to a table, not a branch to a function.

**Bad**:

```ts
function getDateRangeLabel(range: string): string {
  if (range === "7d") return "7 Days"
  else if (range === "30d") return "30 Days"
  else if (range === "all") return "All Time"
  else throw new Error(`Unknown range: ${range}`)
}
```

**Good**:

```ts
const DATE_RANGE_LABELS: Record<DateRange, string> = {
  "7d": "7 Days",
  "30d": "30 Days",
  all: "All Time",
  custom: "Custom",
}

// Usage: DATE_RANGE_LABELS[range]
```

### Rule 39: Taste is not cleverness

Clever code shows off. Tasteful code disappears. If you have to explain why it's elegant, it's probably clever.

**Bad**:

```ts
const result = data.split(",").reduce<string[]>(
  (acc, y) => [...acc, ...y.split(",").filter((x) => x.length > 2)],
  [],
)[0]
```

**Good**:

```ts
const lines = data.split(",")
const valid = lines.filter((line) => line.length > 2)
const first = valid[0] ?? null
```

---

## Dependencies

### Rule 40: Every dependency is a liability

You don't control it, you can't debug it at 3 AM, and you must update it forever. Audit before adding: last commit date, open issues, download count, bus factor.

### Rule 41: Write it yourself if it's under ~50 lines

String formatting, array utilities, simple validators, thin wrappers around built-ins: write them yourself.

**Bad**:

```json
// package.json — four packages to avoid writing ~10 lines each
{
  "dependencies": {
    "is-odd": "3.0.1",      // n % 2 === 1
    "is-number": "7.0.0",   // typeof n === "number"
    "left-pad": "1.3.0",    // String.prototype.padStart exists
    "kebab-case": "1.0.1"   // a 6-line regex replace
  }
}
```

**Good**:

```ts
// lib/text.ts — own it, debug it, no supply chain risk
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[-\s]+/g, "-")
}
```

### Rule 42: Pin exact versions in production

Exact versions in `package.json` — no `^` or `~`. Lockfiles are committed and deterministic. Loose ranges mean Tuesday's build is not Monday's build.

**Bad**:

```json
{
  "dependencies": {
    "react": "^18.2.0",
    "next": "~14.1.0"
  }
}
```

**Good**:

```json
{
  "dependencies": {
    "react": "18.2.0",
    "next": "14.1.0"
  }
}
```

### Rule 43: No phantom dependencies

If you `import` it, it must be in your `package.json`. If it's in `package.json`, something must `import` it. Orphan deps are dead weight.

---

## Architecture

### Rule 44: Lock in interfaces, not implementations

Design contracts you can swap implementations behind. Clients depend on the shape, not the backend.

**Bad**:

```ts
// Every component fetches the backend directly
const res = await fetch("http://localhost:8000/orders/123", {
  headers: { "x-user-id": extractUserIdFromCookie(document.cookie) },
})
```

**Good**:

```ts
// One proxy function; every client calls it
const res = await proxyToBackend(req, `/orders/${orderId}`, { requireAuth: true })
```

### Rule 45: Avoid complexity that grows non-linearly

Patterns where N features produce N² or scattered-per-feature complexity must be centralized. Auth checks, validation, error handling: one implementation, N callers.

**Bad**:

```ts
// app/orders/[orderId]/route.ts
if (!userId) return new Response(null, { status: 401 })
const order = await db.getOrder(orderId)
if (!order) return new Response(null, { status: 404 })

// app/comments/[commentId]/route.ts — same check, subtly different
// app/processing/[processId]/route.ts — forgot the ownership part
```

**Good**:

```ts
const userId = requireUserId(headers)                        // throws 401 or returns
const order = await requireOrderAccess(db, orderId, userId)  // throws 404 or returns
```

### Rule 46: Make illegal states unrepresentable

Use the type system to prevent invalid combinations. A field that can only exist when another field has a specific value should be a discriminated union, not two optional fields.

**Bad**:

```ts
interface Order {
  status: "pending" | "shipped" | "cancelled"
  trackingNumber?: string // only valid when status === "shipped"
  cancelReason?: string   // only valid when status === "cancelled"
}
```

**Good**:

```ts
type Order =
  | { status: "pending" }
  | { status: "shipped"; trackingNumber: string }
  | { status: "cancelled"; cancelReason: string }
```

---

## Git Workflow

### Rule 47: Never push to `dev` or `main` without approval

`dev` and `main` are protected. Never commit or push to them without explicit user approval.

### Rule 48: Commit format

Format: `label(scope): description` or `label: description`. Scope is optional — use it when the commit touches exactly one scope, omit it when the change spans multiple concerns. Imperative mood, no trailing period. Labels are a fixed vocabulary: `feat`, `fix`, `style`, `refactor`, `test`, `chore`, `ci`, `build`, `perf`, `docs`, `revert`.

**Bad**:

```
refactor(billing, dashboard): cleanup    # multiple scopes
Fixed bug.                                # past tense, period, no label
feat: added login endpoint                # past tense
```

**Good**:

```
feat(auth): add login endpoint
feat: add semantic map
fix: prevent duplicate webhook delivery on retry
```

---

## Closing

Code is read 100× more than written. Optimize for the reader.

Write code you'd want to debug at 3 AM.
