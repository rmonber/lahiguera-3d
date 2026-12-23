/** Reparte el pueblo en parcelas para que la tarjeta gráfica solo dibuje las que se ven. */
export const TILE = 250; // m

export function byTile<T>(make: () => T) {
  const map = new Map<string, T>();
  return {
    at(e: number, n: number) {
      const k = `${Math.floor(e / TILE)},${Math.floor(n / TILE)}`;
      return map.get(k) ?? map.set(k, make()).get(k)!;
    },
    all: () => [...map.values()],
  };
}
