import assert from "node:assert/strict"
import test from "node:test"
import { withdrawalPrefill, withdrawalQueryPrefill } from "../src/lib/util/withdrawal.ts"

test("withdrawalPrefill fills the order number, name, e-mail and one line per item", () => {
  const order = {
    display_id: 1002,
    items: [
      { quantity: 2, title: "Default", product_title: "Antistress" },
      { quantity: 1, title: "Dárkové balení", product_title: null },
    ],
  }
  assert.deepEqual(withdrawalPrefill(order, { first_name: "Jana", last_name: "Nováková", email: "jana@example.cz" }), {
    order_reference: "1002",
    customer_name: "Jana Nováková",
    email: "jana@example.cz",
    items: "2× Antistress\n1× Dárkové balení",
  })
})

test("withdrawalPrefill tolerates a missing name and items", () => {
  assert.deepEqual(withdrawalPrefill({ display_id: 7 }, { first_name: null, last_name: "", email: "a@b.cz" }), {
    order_reference: "7",
    customer_name: "",
    email: "a@b.cz",
    items: "",
  })
})

test("withdrawalQueryPrefill takes the e-mail link's order, name and e-mail, the first of repeats, trimmed and capped", () => {
  assert.deepEqual(
    withdrawalQueryPrefill({ objednavka: " 1042 ", jmeno: ["Jana Nováková", "Other"], email: "jana@example.cz", token: "x" }),
    { order_reference: "1042", customer_name: "Jana Nováková", email: "jana@example.cz" }
  )
  assert.deepEqual(withdrawalQueryPrefill({}), { order_reference: "", customer_name: "", email: "" })
  assert.equal(withdrawalQueryPrefill({ objednavka: "9".repeat(80) }).order_reference.length, 50)
})
