/** Negocios del pueblo: datos, horario, ficha, lista y botón al pasar por delante.
 *  Solo se pone lo que esté confirmado. Lo que falta se queda sin poner: no se inventa. */
import type { Walker } from './controls';
import type { Town } from './town';

type Tramo = [abre: string, cierra: string];
export type Tipo = 'Salud' | 'Comer y beber' | 'Compras' | 'Servicios';
export interface Negocio {
  id: string; nombre: string; tipo: Tipo; que: string; icono: string; color: string;
  calle: string; num: string;
  /** Punto medio de su fachada y hacia dónde mira. */
  at: [e: number, n: number]; hacia: [e: number, n: number];
  /** De lunes a domingo; una lista vacía es «cerrado». Sin él, el horario sale como pendiente. */
  horario?: Tramo[][];
  texto?: string; telefono?: string; whatsapp?: string; web?: string; instagram?: string;
  detalles?: string[];
  aviso?: string;
  /** Cómo lo llama la gente: sale en la ficha y sirve para buscarlo. */
  apodo?: string;
  /** Google Maps no lo conoce: «Cómo llegar» usa solo la dirección. */
  soloDireccion?: true;
  /** Nombre antiguo en OpenStreetMap, para no enseñar los dos. */
  antes?: string;
  revisado: string; // AAAA-MM-DD
}

export const NEGOCIOS: Negocio[] = [
  {
    id: 'farmacia', nombre: 'Farmacia Pilar Lanagrán', tipo: 'Salud', que: 'Farmacia', icono: '✚', color: '#2f9e63',
    calle: 'Calle Ramón y Cajal', num: '23', at: [60.92, -54.55], hacia: [-0.334, 0.943],
    horario: [...Array(5).fill([['09:00', '13:30'], ['17:00', '20:00']]), [['10:00', '13:30']], []],
    instagram: 'farmacialahiguera',
    detalles: ['Acceso para sillas de ruedas', 'Tarjeta de crédito y débito'],
    aviso: 'Las guardias cambian: consúltalas en la farmacia.',
    antes: 'Farmacia Arrazola Moreno', revisado: '2026-12-29',
  },
  {
    id: 'coviran', nombre: 'Covirán', tipo: 'Compras', que: 'Supermercado', icono: '🛒', color: '#0f8a42',
    calle: 'Calle Gran Vía', num: '24', at: [146.63, 37.5], hacia: [-0.051, 0.999],
    horario: [...Array(5).fill([['08:30', '13:45'], ['17:30', '19:30']]), [['08:30', '13:45']], []],
    telefono: '694 40 50 36',
    detalles: ['Tarjeta de crédito y débito', 'Pago con el móvil'],
    aviso: 'El horario de tarde puede variar.',
    revisado: '2026-12-29',
  },
  {
    id: 'unicaja', nombre: 'Unicaja', tipo: 'Servicios', que: 'Banco · agente financiero', icono: '€', color: '#1d5d82',
    calle: 'Calle Ramón y Cajal', num: '4', at: [118.8, -24.98], hacia: [0.136, -0.991],
    horario: [...Array(5).fill([['08:30', '14:00']]), [], []],
    detalles: ['Cajero automático', 'Acceso para sillas de ruedas'],
    antes: 'Unicaja Banco', revisado: '2026-12-29',
  },
  {
    id: 'caja-rural', nombre: 'Caja Rural de Jaén', tipo: 'Servicios', que: 'Banco', icono: '€', color: '#0d6b5a',
    calle: 'Avenida de Andalucía', num: '53', at: [147.8, -29.5], hacia: [-0.215, 0.977],
    horario: [...Array(5).fill([['08:30', '14:00']]), [], []],
    detalles: ['Cajero automático', 'Acceso para sillas de ruedas'],
    antes: 'Caja Rural de Jaén', revisado: '2026-12-29',
  },
  {
    id: 'taller', nombre: 'Taller Electromecánico', tipo: 'Servicios', que: 'Taller mecánico', icono: '🔧', color: '#b5212d',
    calle: 'Calle Cruz del Pozuelo', num: '15', at: [402.38, -179.12], hacia: [-0.351, -0.937],
    horario: [...Array(5).fill([['09:00', '14:00'], ['16:30', '19:30']]), [], []],
    telefono: '953 10 53 43',
    detalles: ['Mecánica general, electricidad y pre-ITV', 'Neumáticos, frenos, embragues y baterías', 'Mecánica agrícola y venta de maquinaria', 'Compraventa', 'Acceso para sillas de ruedas'],
    revisado: '2026-12-30',
  },
  {
    id: 'carapapa', nombre: 'Bar Los Cazadores', apodo: 'Bar Carapapa', tipo: 'Comer y beber', que: 'Bar', icono: '🍺', color: '#c9252b',
    calle: 'Calle Cruz del Pozuelo', num: '31', at: [473.93, -203.45], hacia: [-0.193, -0.981],
    detalles: ['Porche y mesas en la calle'],
    soloDireccion: true, revisado: '2026-12-30',
  },
  {
    id: 'panaderia', nombre: 'Panadería Los Niños', tipo: 'Compras', que: 'Panadería tradicional', icono: '🥖', color: '#b9772f',
    calle: 'Calle Ramón y Cajal', num: '6', at: [114.07, -29.59], hacia: [0.272, -0.962],
    telefono: '953 53 02 11',
    texto: 'Sin cartel: está en el portal, al lado de Unicaja.',
    detalles: ['Horno de leña', 'Desde 1955'],
    revisado: '2026-12-30',
  },
  {
    id: 'lijarcio', nombre: 'Panadería Hermanos Lijarcio', tipo: 'Compras', que: 'Panadería', icono: '🥖', color: '#2c4a94',
    calle: 'Calle Blas de Otero', num: '12', at: [-292.98, -31.88], hacia: [0.576, -0.817],
    horario: [...Array(6).fill([['06:00', '14:30']]), []],
    telefono: '953 53 01 31',
    detalles: ['Desde 1930'],
    revisado: '2026-12-31',
  },
  {
    id: 'cueva', nombre: 'Bar La Cueva', tipo: 'Comer y beber', que: 'Bar', icono: '🍻', color: '#b23a45',
    calle: 'Calle Ramón y Cajal', num: '8', at: [103.94, -32.5], hacia: [0.271, -0.963],
    telefono: '658 83 85 14',
    horario: [[], [], [], [], [['19:00', '02:00']], [['12:30', '02:00']], [['12:30', '21:00']]],
    texto: 'Tiene dos entradas: esta y otra por la plaza, bajando unas escaleras. Está debajo del bar El Olivo, y de ahí su nombre.',
    detalles: ['Terraza', 'Deportes, juegos de mesa y música en directo', 'Se admiten perros', 'Solo efectivo', 'No admite reservas'],
    revisado: '2026-12-30',
  },
  {
    id: 'estanco', nombre: 'Estanco', tipo: 'Compras', que: 'Tabacos y loterías', icono: '🚬', color: '#8a2433',
    calle: 'Travesía Plaza', num: '', at: [58.31, 3.17], hacia: [-0.257, 0.966], soloDireccion: true,
    texto: 'Expendeduría n.º 1, junto al túnel que sale a la Plaza del 1 de Mayo.',
    detalles: ['Loterías y Apuestas del Estado'],
    revisado: '2026-12-30',
  },
];
const lugar = (g: Negocio) => (g.num ? `${g.calle}, ${g.num}` : g.calle);

const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
/** Festivos de fecha fija en Andalucía (mes-día). Los que cambian de día y los locales no están: por eso la ficha avisa siempre. */
const FESTIVOS = ['01-01', '01-06', '02-28', '05-01', '08-15', '10-12', '11-01', '12-06', '12-08', '12-25'];
const min = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3));

/** Abierto o cerrado ahora, con la hora de Lahiguera aunque se visite desde otro país. No conoce los festivos. */
export function estado(horario: Tramo[][], ahora = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', weekday: 'short', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(ahora).map((x) => [x.type, x.value]));
  const dia = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(p.weekday), t = Number(p.hour) * 60 + Number(p.minute);
  if (FESTIVOS.includes(`${p.month}-${p.day}`)) return { abierto: false, texto: 'Hoy es festivo: el horario puede variar' };
  for (const [abre, cierra] of horario[dia]) if (t >= min(abre) && t < min(cierra)) return { abierto: true, texto: `Abierto · cierra a las ${cierra}` };
  // Los que cierran de madrugada.
  for (const [abre, cierra] of horario[dia]) if (min(cierra) <= min(abre) && t >= min(abre)) return { abierto: true, texto: `Abierto · cierra a las ${cierra}` };
  for (const [abre, cierra] of horario[(dia + 6) % 7]) if (min(cierra) <= min(abre) && t < min(cierra)) return { abierto: true, texto: `Abierto · cierra a las ${cierra}` };
  for (let k = 0; k < 8; k++) {
    const next = horario[(dia + k) % 7].find(([abre]) => k > 0 || min(abre) > t);
    if (next) return { abierto: false, texto: `Cerrado · abre ${k === 0 ? 'hoy' : k === 1 ? 'mañana' : `el ${DIAS[(dia + k) % 7]}`} a las ${next[0]}` };
  }
  return { abierto: false, texto: 'Cerrado' };
}

/** Días seguidos con el mismo horario, juntos: «lunes a viernes». */
export function resumen(horario: Tramo[][]) {
  const texto = (d: Tramo[]) => d.map((t) => t.join('–')).join('\n') || 'Cerrado', out: [string, string][] = [];
  for (let i = 0; i < 7; ) {
    let j = i;
    while (j < 6 && texto(horario[j + 1]) === texto(horario[i])) j++;
    out.push([i === j ? DIAS[i] : `${DIAS[i]} a ${DIAS[j]}`, texto(horario[i])]);
    i = j + 1;
  }
  return out;
}

/** Un sitio libre delante de la puerta, mirándola. */
function puerta(t: Town, g: Negocio) {
  const [e, n] = g.at, [x, y] = g.hacia;
  const d = [6, 5, 7, 4, 3, 2].find((k) => !t.blocked(e + x * k, n + y * k, 0.4)) ?? 2;
  return { name: g.apodo ? `${g.nombre} («${g.apodo}»)` : g.nombre, e: e + x * d, n: n + y * d, yaw: Math.atan2(x, -y) };
}

/** Antes de levantar el pueblo: se quitan los sitios de OpenStreetMap que ya salen aquí con sus datos al día. */
export function prepararNegocios(t: Town) {
  t.places = t.places.filter((p) => !NEGOCIOS.some((g) => g.antes && g.antes === p.n));
}
export const paradas = (t: Town) => NEGOCIOS.map((g) => puerta(t, g));

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
function el<K extends keyof HTMLElementTagNameMap>(tag: K, texto = '', clase = '') {
  const x = document.createElement(tag);
  x.textContent = texto;
  if (clase) x.className = clase;
  return x;
}

export function setupNegocios(town: Town, walker: Walker) {
  const lista = $<HTMLDialogElement>('negociosdlg'), ficha = $<HTMLDialogElement>('ficha'), cerca = $<HTMLButtonElement>('cerca');
  let delante: Negocio | null = null;

  function abrir(dlg: HTMLDialogElement) {
    walker.release();
    document.exitPointerLock?.();
    dlg.showModal();
  }
  const libre = () => !document.querySelector('dialog[open]') && !document.body.classList.contains('photo');

  function verFicha(g: Negocio) {
    const enlace = (texto: string, url: string, fuera = true) => {
      const a = el('a', texto, 'accion');
      a.href = url;
      if (fuera) { a.target = '_blank'; a.rel = 'noopener'; }
      return a;
    };
    const titulo = el('h2', g.nombre);
    titulo.id = 'fichatitulo';
    const cuerpo: HTMLElement[] = [titulo, el('p', `${g.icono} ${g.que} · ${lugar(g)}`, 'donde')];
    if (g.apodo) cuerpo.push(el('p', `En el pueblo, «${g.apodo}».`));
    if (g.telefono) cuerpo.push(el('p', `Teléfono: ${g.telefono}`));
    if (g.texto) cuerpo.push(el('p', g.texto));
    if (g.horario) {
      const e = estado(g.horario), tabla = el('dl');
      cuerpo.push(el('p', e.texto, e.abierto ? 'abierto' : 'cerrado'));
      for (const [d, h] of resumen(g.horario)) tabla.append(el('dt', d), el('dd', h));
      cuerpo.push(tabla, el('p', 'En festivos puede cambiar.', 'nota'));
    } else cuerpo.push(el('p', 'Horario pendiente de confirmar', 'cerrado'));
    if (g.detalles) {
      const ul = el('ul');
      ul.append(...g.detalles.map((d) => el('li', d)));
      cuerpo.push(ul);
    }
    if (g.aviso) cuerpo.push(el('p', g.aviso, 'nota'));

    const botones = el('div', '', 'acciones');
    if (delante !== g) {
      const ir = el('button', 'Ir a la puerta', 'accion');
      ir.type = 'button';
      ir.onclick = () => { ficha.close(); const p = puerta(town, g); walker.goTo(p.e, p.n, p.yaw, 0.08); };
      botones.append(ir);
    }
    if (g.telefono) botones.append(enlace('Llamar', `tel:+34${g.telefono.replace(/\s/g, '')}`, false));
    if (g.whatsapp) botones.append(enlace('WhatsApp', `https://wa.me/${g.whatsapp.replace(/\D/g, '')}`));
    botones.append(enlace('Cómo llegar', `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${g.soloDireccion ? '' : `${g.nombre}, `}${g.calle} ${g.num}, 23746 Lahiguera, Jaén`)}`));
    if (g.instagram) botones.append(enlace('Instagram', `https://www.instagram.com/${g.instagram}/`));
    if (g.web) botones.append(enlace('Web', g.web));
    const [a, m, d] = g.revisado.split('-');
    cuerpo.push(botones, el('p', `Datos revisados el ${d}/${m}/${a}.`, 'nota'));
    $('fichacuerpo').replaceChildren(...cuerpo);
    lista.close();
    abrir(ficha);
    $('fichacuerpo').scrollTop = 0;
  }

  function verLista() {
    const grupos = new Map<string, Negocio[]>();
    for (const g of NEGOCIOS) (grupos.get(g.tipo) ?? grupos.set(g.tipo, []).get(g.tipo)!).push(g);
    $('negocioslista').replaceChildren(...[...grupos].flatMap(([tipo, gs]) => [el('h3', tipo),
      ...gs.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')).map((g) => {
        const b = el('button', '', 'negocio'), e = g.horario && estado(g.horario);
        b.type = 'button';
        const icono = el('i', g.icono);
        icono.style.background = g.color;
        icono.ariaHidden = 'true';
        const textos = el('span');
        textos.append(el('b', g.nombre), el('small', `${g.apodo ? `«${g.apodo}» · ` : ''}${lugar(g)}`), ...(e ? [el('small', e.texto, e.abierto ? 'abierto' : 'cerrado')] : []));
        b.append(icono, textos);
        b.onclick = () => verFicha(g);
        return b;
      })]));
    abrir(lista);
  }

  $('negociosbtn').onclick = (ev) => { (ev.currentTarget as HTMLElement).blur(); if (libre()) verLista(); };
  cerca.onclick = () => { cerca.blur(); if (delante) verFicha(delante); };
  for (const d of [lista, ficha]) d.addEventListener('keydown', (ev) => ev.stopPropagation());
  addEventListener('keydown', (ev) => {
    if (ev.repeat || ev.ctrlKey || ev.metaKey || !libre()) return;
    if (ev.code === 'KeyF' && delante) { ev.preventDefault(); verFicha(delante); }
    if (ev.code === 'KeyN' && !import.meta.env.DEV) { ev.preventDefault(); verLista(); } // en desarrollo, la N son las notas
  });

  return {
    ver: verFicha,
    /** ¿Hay ficha que abrir aquí? La usa el mando. */
    abrirCerca: () => { if (delante) verFicha(delante); return !!delante; },
    /** Enseña el botón al pasar por delante de un negocio. */
    update() {
      let g: Negocio | null = null, cota = Infinity; // el que se tiene más de frente: los hay puerta con puerta
      if (!walker.aerial && !walker.editing) for (const x of NEGOCIOS) {
        const e = walker.e - x.at[0], n = walker.n - x.at[1], lado = Math.abs(e * x.hacia[1] - n * x.hacia[0]);
        if (Math.hypot(e, n) < 9 && e * x.hacia[0] + n * x.hacia[1] > 0 && lado < cota) { g = x; cota = lado; }
      }
      if (g === delante) return;
      delante = g;
      cerca.hidden = !g;
      if (g) { cerca.textContent = `${g.icono} ${g.nombre} ›`; cerca.ariaLabel = `Ver ficha: ${g.nombre}`; cerca.title = 'Ver ficha (F)'; }
    },
  };
}
