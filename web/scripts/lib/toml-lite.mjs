// A tiny reader for the TOML subset that netlify.toml uses here: tables, arrays of tables, string and integer values.
export function parseToml(text) {
  const root = {};
  let cur = root;
  const walk = (path, createArray) => {
    let node = root;
    path.forEach((key, i) => {
      const last = i === path.length - 1;
      if (last && createArray) { (node[key] ??= []).push({}); node = node[key][node[key].length - 1]; return; }
      node[key] ??= {};
      node = Array.isArray(node[key]) ? node[key][node[key].length - 1] : node[key];
    });
    return node;
  };
  for (const raw of text.split('\n')) {
    const line = raw.replace(/^\s+|\s+$/g, '');
    if (!line || line.startsWith('#')) continue;
    let m;
    if ((m = line.match(/^\[\[([^\]]+)\]\]$/))) { cur = walk(m[1].split('.'), true); continue; }
    if ((m = line.match(/^\[([^\]]+)\]$/))) { cur = walk(m[1].split('.'), false); continue; }
    if ((m = line.match(/^([A-Za-z0-9_-]+)\s*=\s*(.+)$/))) {
      const v = m[2].trim();
      cur[m[1]] = v.startsWith('"') ? JSON.parse(v) : /^-?\d+$/.test(v) ? Number(v) : v;
      continue;
    }
    throw new Error('toml-lite: cannot read line: ' + line);
  }
  return root;
}
