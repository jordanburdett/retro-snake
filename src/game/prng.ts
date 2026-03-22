/**
 * mulberry32 — fast, seedable 32-bit PRNG.
 * Returns a factory: given a seed, returns a () => number function
 * that produces numbers in [0, 1) deterministically.
 * Used by story-001 for food placement and re-used by story-002 for daily challenge seeding.
 */
export function mulberry32(seed: number): () => number {
  let s = seed >>> 0
  return function (): number {
    s += 0x6d2b79f5
    let z = s
    z = Math.imul(z ^ (z >>> 15), z | 1)
    z ^= z + Math.imul(z ^ (z >>> 7), z | 61)
    z = (z ^ (z >>> 14)) >>> 0
    return z / 0x100000000
  }
}
