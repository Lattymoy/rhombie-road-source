// Every world tunable lives here — nothing is hardcoded inside the generators.
// Units are meters unless stated. The config is deep-frozen; use mergeConfig for test overrides.

export const CONFIG = deepFreeze({
  highway: {
    segmentLength: 320,   // heading-walk step; also the Catmull-Rom control spacing
    maxTurnFast: 0.20,    // rad, per-segment jitter — local wiggle
    maxTurnSlow: 0.14,    // rad, per slow-block — long sweeping bends
    slowBlock: 8,         // segments per slow-drift block
    width: 14,            // asphalt width, two lanes + shoulders
  },
  biomes: {
    minLen: 2400,
    maxLen: 5200,
    blendHalf: 60,        // half-width of the border blend zone
    // ground colors feed the debug map today and the renderer palette later.
    palette: [
      { id: 'plains',  ground: '#8fae6b' },
      { id: 'forest',  ground: '#5e8f57' },
      { id: 'desert',  ground: '#cdb27a' },
      { id: 'swamp',   ground: '#6f8168' },
      { id: 'ashland', ground: '#8a8578' },
    ],
  },
  junctions: {
    windowLength: 1400,   // at most one junction per window -> spacing is guaranteed
    presence: 0.8,        // chance a window rolls a junction at all
    exitFracMin: 0.12,    // exit point placement inside the window
    exitFracMax: 0.40,
    loopMin: 520,         // highway distance between exit and merge
    loopMax: 900,
    endMargin: 0.06,      // fraction of window kept clear so the merge never crosses windows
    apexMin: 130,         // town lateral offset from the highway
    apexMax: 210,
    rampWidth: 9,
  },
  towns: {
    mainMin: 150,         // main street length range
    mainMax: 240,
    streetWidth: 8,
    crossWidth: 6,
    crossMax: 2,          // up to this many cross streets
    crossLenMin: 60,      // total cross street length (split across both sides)
    crossLenMax: 100,
    plotStep: 26,         // slot pitch along main street; > max building width -> no overlap by construction
    setback: 8,           // building face distance from street edge
    buildProb: 0.82,
    widthMin: 14, widthMax: 20,   // building footprint along the street
    depthMin: 14, depthMax: 22,   // footprint away from the street
    dinerProb: 0.18,
  },
  network: {
    sampleStep: 24,       // highway polyline sampling for graph edges
  },
});

export function mergeConfig(base, overrides) {
  if (!overrides) return base;
  const out = {};
  for (const k of Object.keys(base)) {
    const b = base[k], o = overrides[k];
    out[k] = (o && typeof b === 'object' && !Array.isArray(b)) ? { ...b, ...o } : (o !== undefined ? o : b);
  }
  return deepFreeze(out);
}

function deepFreeze(obj) {
  for (const k of Object.keys(obj)) {
    const v = obj[k];
    if (v && typeof v === 'object') deepFreeze(v);
  }
  return Object.freeze(obj);
}
