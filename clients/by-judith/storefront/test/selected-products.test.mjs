import assert from "node:assert/strict"
import test from "node:test"

import { inSelectedOrder, selectedHandles } from "../src/lib/util/selected-products.ts"

test("the picked products' handles in the editor's order, unpopulated references left out", () => {
  assert.deepEqual(selectedHandles([{ handle: "skin" }, 7, null, { handle: "energy" }, { handle: null }]), ["skin", "energy"])
  assert.deepEqual(selectedHandles(undefined), [])
})

test("the shop's products in the editor's order, those it does not sell left out", () => {
  const shop = [{ handle: "energy", id: 1 }, { handle: "allergy", id: 2 }, { handle: "skin", id: 3 }]
  assert.deepEqual(
    inSelectedOrder(shop, ["skin", "gone", "energy"]).map((product) => product.id),
    [3, 1]
  )
})
