// Las diez pantallas, en el mismo orden que BSG.
export const PANTALLAS = [
  { id: 'compensation', titulo: 'Compensation & Training' },
  { id: 'brandedProduction', titulo: 'Branded Production' },
  { id: 'productionFacilities', titulo: 'Production Facilities' },
  { id: 'distribution', titulo: 'Distribution & Warehouse' },
  { id: 'internetMarketing', titulo: 'Internet Marketing' },
  { id: 'wholesaleMarketing', titulo: 'Wholesale Marketing' },
  { id: 'privateLabel', titulo: 'Private-Label Operations' },
  { id: 'celebrities', titulo: 'Celebrity Endorsements' },
  { id: 'corporateCitizenship', titulo: 'Corporate Citizenship' },
  { id: 'finance', titulo: 'Finance & Cash Flow' },
];

const cache = new Map();

/** Carga el esquema (JSON) y los enlaces (módulo) de una pantalla. */
export function cargarPantalla(id) {
  if (!cache.has(id)) {
    cache.set(id, Promise.all([
      fetch(`pantallas/layouts/${id}.json`).then((r) => { if (!r.ok) throw new Error(`No se pudo cargar ${id}`); return r.json(); }),
      import(`./${id}.js`),
    ]).then(([layout, mod]) => ({ layout, enlaces: mod.default })));
  }
  return cache.get(id);
}
