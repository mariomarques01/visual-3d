// Bambu Studio stores filament colors outside the standard 3MF materials.
export function readBambuColors(files) {
  const project = files['Metadata/project_settings.config'];
  const settings = files['Metadata/model_settings.config'];
  if (!project || !settings) return null;

  const decoder = new TextDecoder();
  let palette;
  try {
    palette = JSON.parse(decoder.decode(project)).filament_colour;
  } catch {
    return null;
  }
  if (!Array.isArray(palette)) return null;
  palette = palette.map(color => typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color) ? color : undefined);

  const config = new DOMParser().parseFromString(decoder.decode(settings), 'application/xml');
  const parts = new Map();
  for (const object of config.querySelectorAll('config > object')) {
    const slot = filamentSlot(object);
    parts.set(object.getAttribute('id'), slot);
    for (const part of object.querySelectorAll('part')) {
      parts.set(part.getAttribute('id'), filamentSlot(part) || slot);
    }
  }
  return { palette, parts, paintedSlots: new Map() };
}

function filamentSlot(node) {
  const metadata = Array.from(node.children).find(child =>
    child.localName === 'metadata' && child.getAttribute('key') === 'extruder');
  return Number(metadata?.getAttribute('value')) || 0;
}

// A painted facet can include subdivisions. Use its predominant filament
// for the indexed web mesh, keeping the unsplit triangle and original file.
export function paintedSlot(code, cache) {
  if (!code) return 0;
  if (cache.has(code)) return cache.get(code);
  const counts = new Map();
  let cursor = code.length;
  let remaining = 1;
  while (remaining > 0 && cursor > 0) {
    const nibble = parseInt(code[--cursor], 16);
    if (Number.isNaN(nibble)) return 0;
    remaining--;
    const splits = nibble & 3;
    if (splits) {
      remaining += splits + 1;
      continue;
    }
    let slot = nibble >> 2;
    if (slot === 3) {
      const extra = parseInt(code[--cursor], 16);
      slot = extra === 15 && cursor > 0 ? 18 + parseInt(code[--cursor], 16) : 3 + extra;
    }
    counts.set(slot, (counts.get(slot) || 0) + 1);
  }
  let selected = 0;
  let best = 0;
  if (!remaining) {
    for (const [slot, count] of counts) {
      if (count > best) {
        selected = slot;
        best = count;
      }
    }
  }
  cache.set(code, selected);
  return selected;
}
