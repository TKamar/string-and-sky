const base = import.meta.env.BASE_URL.replace(/\/$/, '');
export const url = (p = '/') => base + (p.startsWith('/') ? p : '/' + p);
export const label = (l) => `${l.kind === 'prep' ? 'הכנה' : 'יחידה'} ${l.num}`;
export const idLabel = (id) => `${id[0] === 'p' ? 'הכנה' : 'יחידה'} ${id.slice(1)}`;
