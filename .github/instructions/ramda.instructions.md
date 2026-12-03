---
applyTo: '**'
description: 'ALWAYS use Ramda helpers instead of native JS methods for all array, object, and collection operations; never use old propEq signature.'
---

# ALWAYS Use Ramda Helpers

Never use native JS methods for array, object, or collection operations.

Use Ramda equivalents instead. This is non-negotiable.

## Common Patterns

### Arrays
| Native | Ramda | Notes |
|--------|-------|-------|
| `.map()` | `R.map()` | Reversed args: `R.map(fn, array)` |
| `.filter()` | `R.filter()` | Reversed args: `R.filter(pred, array)` |
| `.reduce()` | `R.reduce()` | Reversed args: `R.reduce(fn, init, array)` |
| `.join()` | `R.join()` | Reversed args: `R.join(sep, array)` |
| `.find()` | `R.find()` | Reversed args: `R.find(pred, array)` |
| `.includes()` | `R.includes()` | Reversed args: `R.includes(val, array)` |
| `.sort()` | `R.sort()` | Use `R.sort(R.ascend(...))` |

### Objects & Properties
| Native | Ramda | Notes |
|--------|-------|-------|
| Spread `{...obj, x: val}` | `R.assoc('x', val, obj)` | Immutable assignment |
| `obj.x = val` | `R.assoc('x', val, obj)` | Never mutate |
| `obj.x?.y?.z` | `R.pathOr(default, ['x', 'y', 'z'], obj)` | Safe path access |
| `Object.keys()` | `R.keys()` | Returns keys array |
| `Object.values()` | `R.values()` | Returns values array |

## Examples

### Wrong
```javascript
const items = [1, 2, 3].map(x => x * 2);
const filtered = data.filter(x => x > 5);
const joined = names.join(', ');
const updated = { ...config, debug: true };
const val = obj.settings?.theme?.color;
const keys = Object.keys(record);
```

### Correct
```javascript
const items = R.map(x => x * 2, [1, 2, 3]);
const filtered = R.filter(x => x > 5, data);
const joined = R.join(', ', names);
const updated = R.assoc('debug', true, config);
const val = R.pathOr(null, ['settings', 'theme', 'color'], obj);
const keys = R.keys(record);
```

## Composition

Ramda enables function composition chains:

```javascript
const processData = R.compose(
	R.map(x => x * 2),
	R.filter(x => x > 5),
	R.sort(R.ascend(R.identity)),
);
```

Never break this pattern with native methods.

## Why ALWAYS

- Immutability enforced
- Functional composition chains
- Consistency across codebase
- Null-safe handling
- Predictable argument order (data last)

## Ramda propEq Rule

Never propose or generate code using `R.propEq('property', 'value')`.

Use the current Ramda argument order:

- `R.propEq('value', 'property')`

Examples:

- Wrong: `R.propEq('status', 'published')`
- Correct: `R.propEq('published', 'status')`

Reference:

- https://ramdajs.com/docs/#propEq