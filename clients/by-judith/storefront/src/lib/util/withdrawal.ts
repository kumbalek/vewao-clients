type PrefillOrder = {
  display_id?: number | null
  items?: { quantity: number; title?: string | null; product_title?: string | null }[] | null
}
type PrefillCustomer = { first_name?: string | null; last_name?: string | null; email: string }
type Query = Record<string, string | string[] | undefined>

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)?.trim() ?? ""

/**
 * Withdrawal form values from the page's query: the order confirmation e-mail
 * links the form with `objednavka`, `jmeno` and `email` (vewao-clients#124).
 */
export function withdrawalQueryPrefill(query: Query) {
  return {
    order_reference: first(query.objednavka).slice(0, 50),
    customer_name: first(query.jmeno).slice(0, 200),
    email: first(query.email).slice(0, 254),
  }
}

/** Withdrawal form values for a signed-in customer's own order (the account's "Vrátit zboží"). */
export function withdrawalPrefill(order: PrefillOrder, customer: PrefillCustomer) {
  return {
    order_reference: String(order.display_id ?? ""),
    customer_name: [customer.first_name, customer.last_name].filter(Boolean).join(" "),
    email: customer.email,
    items: (order.items ?? [])
      .map((item) => `${item.quantity}× ${item.product_title || item.title || ""}`.trim())
      .join("\n"),
  }
}
