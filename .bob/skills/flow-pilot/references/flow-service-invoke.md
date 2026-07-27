# webMethods Flow: Service INVOKE — Reference Semantics & Object Lifecycle

## Core Concept: All service calls are call-by-reference

In webMethods Flow, when you `INVOKE` any service (e.g. `pub.list:appendToDocumentList`,
`pub.string:tokenize`, any custom service), the pipeline variables passed as inputs are
**references to objects in the pipeline document**, not deep copies. The service receives
and operates on the same object in memory.

This has critical consequences when the same pipeline variable is passed in a loop.

---

## The Loop + Accumulator Pattern

A common pattern is building up a list by invoking a service like `pub.list:appendToDocumentList`
inside a loop:

```
LOOP { inputArray: "/someList" }
    INVOKE pub.list:appendToDocumentList {
        input {
            copy accumulatedList -> toList;
            copy rowData -> fromItem/rowData;   ← (A)
        }
        output {
            copy toList -> accumulatedList;
            drop fromItem;                           ← (B) CRITICAL
        }
    }
}
```

### Why line (A) behaves differently depending on (B)

#### ❌ Without `drop fromItem` at (B)

`fromItem` stays in the pipeline across iterations.

On the next iteration, line (A) `copy rowData -> fromItem/rowData` **mutates the
existing `fromItem` object in-place** — it does NOT create a new document.

Because every entry appended to `toList` is a reference to that **same `fromItem` object**,
mutating it retroactively changes every previously appended entry.

**Result: all elements of the accumulated list hold only the last iteration's value.**

```
Iteration 1: fromItem.rowData = "Alice"  → list[0] ref → fromItem
Iteration 2: fromItem.rowData = "Bob"    → list[1] ref → fromItem
             list[0].rowData is NOW also "Bob"   ← same object mutated
Iteration 3: fromItem.rowData = "Carol"  → list[2] ref → fromItem
             list[0] AND list[1] are NOW "Carol" ← all point to same object

Final list: ["Carol", "Carol", "Carol"]  ← wrong
```

#### ✅ With `drop fromItem` at (B)

`fromItem` is removed from the pipeline at the end of each iteration's output mapping.

On the next iteration, line (A) `copy rowData -> fromItem/rowData` finds **no
existing `fromItem`** in scope — so it **allocates a brand-new document** and sets the field.
This new document is a fresh reference that is appended to the list independently.

**Result: each element of the accumulated list is its own independent object.**

```
Iteration 1: NEW fromItem{rowData:"Alice"} → list[0] ref → obj-A  ; drop fromItem
Iteration 2: NEW fromItem{rowData:"Bob"}   → list[1] ref → obj-B  ; drop fromItem
Iteration 3: NEW fromItem{rowData:"Carol"} → list[2] ref → obj-C  ; drop fromItem

Final list: ["Alice", "Bob", "Carol"]  ← correct
```

---

## General Rule for ANY service INVOKE in a loop

| Scenario | What to do |
|---|---|
| A pipeline variable is built **inside** the loop and passed as input to the service | `drop` it in the **output** block after the service call so the next iteration creates a fresh document |
| A pipeline variable is an **accumulator** carried across iterations (e.g. the growing list) | Do **not** drop it — copy it back out from the service output to update it in place |
| A pipeline variable is **read-only** (set once before the loop, never mutated) | Safe to reuse without dropping |

---

## The `copy x -> parent/field` idiom

```
copy rowData -> fromItem/rowData;
```

This notation means: *"set `field` on `parent`, creating `parent` if it does not exist."*

- If `fromItem` **exists** in the pipeline → mutates `fromItem.rowData` in the existing object.
- If `fromItem` **does not exist** → creates a new `fromItem` document with `rowData` set.

This is why the `drop` of `fromItem` at the end of each iteration is the **object lifecycle
boundary** that forces fresh allocation on the next pass.

---

## Checklist before invoking any service inside a LOOP

1. **List every pipeline variable used as input to the service.**
2. **For each one, ask:** was it created/modified earlier in this same loop iteration?
   - Yes → `drop` it in the output block after the service call.
   - No (pre-loop constant or cross-iteration accumulator) → leave it alone.
3. **For accumulators** (e.g. `sheetData`, `toList`): always copy the service's output
   variable back to the accumulator variable so the grown list survives to the next iteration.
4. **Never rely on a service making a deep copy** of its input documents — assume reference
   semantics unless the service documentation explicitly states otherwise.

---

## Quick Reference: pub.list:appendToDocumentList

| Parameter | Direction | Purpose |
|---|---|---|
| `toList` | input | The existing list to append to (can be null/empty on first call) |
| `fromItem` | input | The document to append — **passed by reference** |
| `toList` | output | The list with `fromItem` appended |

Because `fromItem` is appended by reference, you **must** drop `fromItem` from the pipeline
after each call inside a loop, and rely on `copy -> parent/field` to re-create it fresh next
iteration.
