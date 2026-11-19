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
  const num = Math.max(0, Math.round(Number(rawAmount) || 0));
  if (num <= 0) return 0;
  const safeStep = Math.max(1, Math.round(step));
  const effectiveMax = Math.min(maxBet, Math.max(0, maxBankroll));
  if (effectiveMax <= 0) return 0;

  let rounded = Math.round(num / safeStep) * safeStep;
  if (rounded < minBet) {
    rounded = Math.ceil(minBet / safeStep) * safeStep;
  }
  if (rounded > effectiveMax) {
    rounded = Math.floor(effectiveMax / safeStep) * safeStep;
  }
  return Math.max(0, rounded);
}

export { parseBetInput, gcd, lcm, adjustBetToConstraints };
