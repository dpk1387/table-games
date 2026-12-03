// All casino money is settled in quarter units; bets and payouts never leave a
// fraction that is not a multiple of 0.25.
function roundUnits(value) {
  return Math.round((Number(value) || 0) * 4) / 4;
}

function parseBetInput(str) {
  if (typeof str === 'number') return Math.round(str);
  if (!str) return 0;
  const s = String(str).replace(/,/g, '').trim().toLowerCase();
  if (s.endsWith('b')) {
    const num = parseFloat(s.slice(0, -1));
    return isNaN(num) ? 0 : Math.round(num * 1000000000);
  }
  if (s.endsWith('m')) {
    const num = parseFloat(s.slice(0, -1));
    return isNaN(num) ? 0 : Math.round(num * 1000000);
  }
  if (s.endsWith('k')) {
    const num = parseFloat(s.slice(0, -1));
    return isNaN(num) ? 0 : Math.round(num * 1000);
  }
  const num = parseFloat(s);
  return isNaN(num) ? 0 : Math.round(num);
}

function gcd(a, b) {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function lcm(a, b) {
  return Math.round((a * b) / gcd(a, b));
}

function adjustBetToConstraints(rawAmount, { minBet = 1, maxBet = Infinity, step = 1, maxBankroll = Infinity } = {}) {
  const num = Math.max(0, roundUnits(rawAmount));
  if (num <= 0) return 0;
  const safeStep = Math.max(0.25, roundUnits(step));
  const effectiveMax = Math.min(maxBet, Math.max(0, maxBankroll));
  if (effectiveMax <= 0) return 0;

  let rounded = roundUnits(Math.round(num / safeStep) * safeStep);
  if (rounded < minBet) {
    rounded = roundUnits(Math.ceil(minBet / safeStep) * safeStep);
  }
  if (rounded > effectiveMax) {
    rounded = roundUnits(Math.floor(effectiveMax / safeStep) * safeStep);
  }
  return Math.max(0, rounded);
}

// Side-bet limits are a share of the table maximum (25 = 25% of max), so they
// hold on any table shape — the challenge table is only 5x its minimum, not 100x.
function sideBetCap(tier, pct) {
  if (!tier) return 0;
  // Floor so a cap never exceeds the stated share of the table maximum.
  const max = Math.floor(((tier.maxBet || 0) * pct) / 100);
  // A heist curse can impose an absolute side-bet ceiling below the table minimum.
  if (tier.sideCap != null) return Math.max(0, Math.min(tier.sideCap, max || tier.sideCap));
  const floor = tier.minBet || 1;
  return Math.max(floor, Math.min(tier.maxBet || max, max));
}

export { parseBetInput, gcd, lcm, roundUnits, adjustBetToConstraints, sideBetCap };
