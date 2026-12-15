// Money formatting rules.
//
// Bankrolls are always shown as plain grouped integers. Bet amounts depend on the
// stake tier, because a Micro Stakes table never needs a "1.2K" label while a God
// Stakes table would be unreadable with nine digits.

const PLAIN = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

function trimZeros(str) {
  return str.includes('.') ? str.replace(/\.?0+$/, '') : str;
}

function plain(abs) {
  return PLAIN.format(abs);
}

/** Bankrolls: never abbreviated. */
export function formatBankroll(val) {
  const num = Math.round(Number(val) || 0);
  return PLAIN.format(num);
}

function compact(abs, unit, maxDecimals) {
  return trimZeros((abs / unit).toFixed(maxDecimals));
}

/**
 * Bet amounts, chips, limits and payouts at a table, formatted for its stake tier.
 *
 * micro/low/mid  plain ("1,250")
 * high/super     1.3K from 1,000 up, one decimal at most
 * ultra/whale    30K, and 1.235M from 1,000,000 up, three decimals at most
 * titan          1.5M from 1,000,000 up, two decimals at most
 * god            10M, and 1B from 1,000,000,000 up, two decimals at most
 * (every compact tier rolls up to B at a billion and T at a trillion, so a
 * 1.5B total wager never reads as 1500M)
 */
export function formatBetAmount(val, tierId) {
  const num = Math.round(Number(val) || 0);
  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : '';

  switch (tierId) {
    case 'high':
    case 'super':
      if (abs >= 1000000000000) return `${sign}${compact(abs, 1000000000000, 2)}T`;
      if (abs >= 1000000000) return `${sign}${compact(abs, 1000000000, 2)}B`;
      if (abs >= 1000000) return `${sign}${compact(abs, 1000000, 1)}M`;
      if (abs < 1000) return sign + plain(abs);
      return `${sign}${compact(abs, 1000, 1)}K`;

    case 'ultra':
    case 'whale':
      if (abs >= 1000000000000) return `${sign}${compact(abs, 1000000000000, 3)}T`;
      if (abs >= 1000000000) return `${sign}${compact(abs, 1000000000, 3)}B`;
      if (abs >= 1000000) return `${sign}${compact(abs, 1000000, 3)}M`;
      if (abs >= 1000) return `${sign}${compact(abs, 1000, 0)}K`;
      return sign + plain(abs);

    case 'titan':
      if (abs >= 1000000000000) return `${sign}${compact(abs, 1000000000000, 2)}T`;
      if (abs >= 1000000000) return `${sign}${compact(abs, 1000000000, 2)}B`;
      if (abs >= 1000000) return `${sign}${compact(abs, 1000000, 2)}M`;
      if (abs >= 1000) return `${sign}${compact(abs, 1000, 0)}K`;
      return sign + plain(abs);

    case 'god':
      if (abs >= 1000000000000) return `${sign}${compact(abs, 1000000000000, 2)}T`;
      if (abs >= 1000000000) return `${sign}${compact(abs, 1000000000, 2)}B`;
      if (abs >= 1000000) return `${sign}${compact(abs, 1000000, 0)}M`;
      if (abs >= 1000) return `${sign}${compact(abs, 1000, 0)}K`;
      return sign + plain(abs);

    default:
      return sign + plain(abs);
  }
}

/** "10-1K" style label for a tier's table limits. */
export function formatStakeRange(min, max, tierId) {
  return `${formatBetAmount(min, tierId)}-${formatBetAmount(max, tierId)}`;
}

// Session totals (profit, biggest win) are not table bets and have no tier, so
// they keep a compact form, corrected so 950..999 still read as plain numbers.
export function formatCurrency(val) {
  const num = Number(val) || 0;
  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : '';
  if (num === 0) return '0';
  if (abs >= 1000000000000) return `${sign}${compact(abs, 1000000000000, 2)}T`;
  if (abs >= 1000000000) return `${sign}${compact(abs, 1000000000, 2)}B`;
  if (abs >= 1000000) return `${sign}${compact(abs, 1000000, 2)}M`;
  if (abs >= 1000) return `${sign}${compact(abs, 1000, 1)}K`;
  return sign + plain(abs);
}
