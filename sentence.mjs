// Expand one observed consonant across a word boundary only when the
// dictionary repeats it there. It remains ONE acoustic observation.
export function link(words, detail) {
  let index = 0;
  const phones = detail.filter((a) => a.phone);
  for (const [, seq] of words.slice(0, -1)) {
    index += seq.length;
    const a = phones[index - 1],
      b = phones[index];
    if (
      !a ||
      !b ||
      a.phone !== b.phone ||
      /^(AA|AE|AH|AO|AW|AY|EH|ER|EY|IH|IY|OW|OY|UH|UW)$/.test(a.phone)
    )
      continue;
    const [gap, source] = a.heard ? [b, a] : [a, b];
    if (
      gap.heard ||
      source.heard !== gap.phone ||
      source.confidence < 0.45 ||
      Math.abs(detail.indexOf(a) - detail.indexOf(b)) !== 1
    )
      continue;
    Object.assign(gap, {
      heard: source.heard,
      confidence: source.confidence,
      time: source.time,
      linked: true,
    });
    source.bridge = true;
  }
  return detail;
}

export function sentence(words, detail, second, conflicts = new Set()) {
  const alt = second?.filter((a) => a.phone);
  const phones = detail.filter((a) => a.phone);
  for (const [i, a] of phones.entries()) {
    const b = alt?.[i];
    // Elicit a correction only for a clear, repeated alternative.
    if (a.phone === a.heard) a.uncertain = a.confidence < 0.45;
    else
      a.uncertain =
        !b ||
        b.heard !== a.heard ||
        Math.min(a.confidence, b.confidence) < 0.85 ||
        Math.max(a.support || 0, b.support || 0) > 0.05;
  }
  // Guide conflicts only suppress unreliable corrections. Never change what
  // was decoded or give credit for a mismatch.
  let index = 0;
  for (const [word, seq] of words) {
    for (let j = 0; j < seq.length; j++) {
      const a = phones[index++];
      if (
        a.heard !== a.phone &&
        conflicts.has([word, j, a.phone, a.heard].join(":"))
      ) {
        a.guideConflict = true;
        a.uncertain = true;
      }
    }
  }
  const observations = phones.filter((a) => !a.linked);
  const verified = observations.filter((a) => !a.uncertain);
  const matched = verified.filter((a) => a.phone === a.heard);
  let i = 0;
  const missing = [];
  for (const [w, seq] of words) {
    const part = phones.slice(i, i + seq.length);
    i += seq.length;
    if (!part.some((a) => !a.linked && a.heard === a.phone && !a.uncertain))
      missing.push(w);
  }
  const extras = detail.filter((a) => !a.phone);
  extras.forEach((a) => (a.uncertain = true));
  const insufficient =
    missing.length ||
    extras.length > 1 ||
    verified.length < 0.65 * observations.length ||
    matched.length < 0.6 * observations.length ||
    phones.slice(0, 2).every((a) => !a.heard) ||
    phones.slice(-2).every((a) => !a.heard);
  const reason = missing.length
    ? "I couldn’t verify “" +
      missing.join("”, “") +
      "”. Wait for Speak now, then say the whole sentence before stopping."
    : insufficient
      ? "Too little of the sentence was clear to judge. Listen back for a cut-off start, an echo or other voices."
      : "";
  // If unresolved observations could change the mastery decision, keep
  // actionable feedback but do not write an ambiguous result to history.
  const minimum = Math.round((100 * matched.length) / observations.length);
  const maximum = Math.round(
    (100 * (matched.length + observations.length - verified.length)) /
      observations.length,
  );
  const provisional =
    !insufficient &&
    (extras.length > 0 ||
      verified.length < 0.8 * observations.length ||
      (minimum < 85 && maximum >= 85));
  return {
    provisional,
    unclear: !!insufficient,
    reason,
    checked: verified.length,
    total: observations.length,
    matches: matched.length,
    score: insufficient || provisional ? null : minimum,
  };
}
