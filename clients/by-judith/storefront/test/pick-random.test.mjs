import assert from "node:assert/strict"
import test from "node:test"

import { pickRandom } from "../src/lib/util/pick-random.ts"

test("picks the asked number, each item at most once", () => {
  const items = ["allergy", "antistress", "energy", "skin"]
  for (let run = 0; run < 50; run++) {
    const picked = pickRandom(items, 2)
    assert.equal(picked.length, 2)
    assert.equal(new Set(picked).size, 2)
    assert.ok(picked.every((item) => items.includes(item)))
  }
})

test("follows the random numbers it is given", () => {
  // 0 takes the first left, 0.99 the last left.
  assert.deepEqual(pickRandom(["a", "b", "c"], 2, () => 0), ["a", "b"])
  assert.deepEqual(pickRandom(["a", "b", "c"], 2, () => 0.99), ["c", "b"])
})

test("gives all there are when there are fewer, and leaves the list as it was", () => {
  const items = ["tussi"]
  assert.deepEqual(pickRandom(items, 2), ["tussi"])
  assert.deepEqual(pickRandom([], 2), [])
  assert.deepEqual(items, ["tussi"])
})
