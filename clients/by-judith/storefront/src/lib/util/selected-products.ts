/**
 * The products an editor picked in a "Vybrané produkty" block (owner,
 * 2026-12-05): their handles in the editor's order, and the shop's products
 * put back in that order. Pure, so it can be tested alone.
 */

type ProductRef = number | { handle?: string | null } | null | undefined

/** The picked products' handles, in order; references Payload did not populate are left out. */
export function selectedHandles(products: ProductRef[] | null | undefined): string[] {
  return (products ?? []).flatMap((product) => (product && typeof product === "object" && product.handle ? [product.handle] : []))
}

/** The shop's products in the editor's order; one the shop does not sell (any more) is left out. */
export function inSelectedOrder<P extends { handle?: string | null }>(products: P[], handles: string[]): P[] {
  return handles.flatMap((handle) => products.filter((product) => product.handle === handle).slice(0, 1))
}
