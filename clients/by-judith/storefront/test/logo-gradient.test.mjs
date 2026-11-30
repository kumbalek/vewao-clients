import assert from "node:assert/strict"
import test from "node:test"
import { logoGradient } from "../src/lib/util/logo-gradient.ts"

const LOGO = ["#f3e7d0", "#efd2bb", "#e6d39f", "#dcd6c6", "#bcbfa5", "#cda082", "#c5a677", "#aa813a", "#965a40", "#82967a", "#7f674a", "#78836a"]

test("an icon-less item's gradient is fixed per title and uses the logo's colours only", () => {
  assert.equal(logoGradient("Kozinec blanitý"), logoGradient("Kozinec blanitý"))
  const titles = ["Kozinec blanitý", "Ženšen pravý", "Lilie Brownova", "Pivoňka bělokvětá", "Mušlovina", "Sádrovec"]
  const gradients = titles.map(logoGradient)
  // Varied: six titles do not all share one gradient.
  assert.ok(new Set(gradients).size > 1)
  for (const gradient of gradients) {
    assert.match(gradient, /^linear-gradient\(\d{1,3}deg, #[0-9a-f]{6} 10%, #[0-9a-f]{6} 90%\)$/)
    for (const colour of gradient.match(/#[0-9a-f]{6}/g)) assert.ok(LOGO.includes(colour), colour)
  }
})
