# Prove that a new rule can report a violation

Run a positive control after you add or change a rule in `archstrict.config.ts`.
A clean result only has meaning after the rule reports the violation that it claims to prevent.

For each changed rule:

1. Choose one proposed file that must violate only the behavior you want to prove.
2. Send the complete proposed file content to `archstrict simulate --json`.
3. Find an `added` entry with the expected rule id.
4. Confirm that its `config.pointer` identifies the config entry you changed.
5. Fix the config rule when either assertion fails. Do not weaken the positive control.

A rule with `guard: true` evaluates zero edges while the code is clean, so this control is the only evidence that it fires.

## A control that fires exits 1

`simulate` exits 1 whenever `added` is not empty, which is exactly what a passing positive control produces. Read the JSON, not the exit status. A script that spawns the command through a helper that throws on a nonzero exit, such as Node's `execFileSync`, throws on the first control that works: catch that error and read its `stdout`, or spawn with a helper that returns the status instead.

## Assert on a name, not an index

A `config.pointer` carries the position a value sits at, so `declaredModules[16]` and `edges.allowDeny[0].deny[0]` both move when an entry is added or removed above them. A control that must survive the next config edit asserts the rule id plus a name:

- For `public-surface-bypass`, the violation's `todoModule` is the module whose surface was bypassed, and `config.value.name` is the same name read from the config entry itself.
- For an `edges` rule, `config.value` is the value the pointer names (the `sequence` object, the `allow` list), so a control can compare that value instead of its index.

Keep the pointer assertion as well when the control is pinned to one config entry on purpose. It is the one assertion that catches a rule firing from a different entry than the one the change set meant to exercise.

The examples below use modules named `app`, `domain`, `ui`, and `core`.
Their surfaces are `index.ts`.
The config classifies files with `role:app`, `role:domain`, and the `layer:core`, `layer:domain`, and `layer:ui` values.

## allowDeny

This proposal must fire the `tag-boundary` rule whose source is `role:app` and whose deny list contains `domain`:

```sh
printf '%s\n' '{"changes":[{"path":"src/app/allow-deny-proof.ts","content":"import { value } from \"../domain/index.js\"; export const proof = value;\n"}]}' | archstrict simulate --json
```

Confirm that `added` contains `rule: "tag-boundary"` and a fired `config.pointer` of `edges.allowDeny[0].deny[0]`.

## order

This proposal makes the earlier `core` layer depend on the later `ui` layer:

```sh
printf '%s\n' '{"changes":[{"path":"src/core/order-proof.ts","content":"import { value } from \"../ui/index.js\"; export const proof = value;\n"}]}' | archstrict simulate --json
```

Confirm that `added` contains `rule: "tag-order"` and `config.pointer: "edges.order[0].sequence"`.

## point

This proposal creates the exact forbidden `src/app/**` to `src/core/internal.ts` edge:

```sh
printf '%s\n' '{"changes":[{"path":"src/app/point-proof.ts","content":"import { hidden } from \"../core/internal.js\"; export const proof = hidden;\n"}]}' | archstrict simulate --json
```

Confirm that `added` contains `rule: "point-rule"` and `config.pointer: "edges.point[0]"`.

## declaredModules surface

This proposal reaches past the `domain` module's configured `index.ts` surface:

```sh
printf '%s\n' '{"changes":[{"path":"src/app/surface-proof.ts","content":"import { hidden } from \"../domain/internal.js\"; export const proof = hidden;\n"}]}' | archstrict simulate --json
```

Confirm that `added` contains `rule: "public-surface-bypass"` with `todoModule: "domain"`, and `config.pointer: "declaredModules[1]"` while `domain` stays the second entry.

Delete no files after these commands: simulation keeps every proposal in memory.
