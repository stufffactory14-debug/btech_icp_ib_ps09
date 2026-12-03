export function computePostMoney(amount, equityPct) {
  return amount / (equityPct / 100);
}

export function computeRevenueMultiple(postMoney, monthlyRevenue) {
  return postMoney / (monthlyRevenue * 12);
}

export function computeRoyaltyRecovery(amount, multiplier = 1.5) {
  return amount * multiplier;
}

function normalizeShares(shares) {
  if (shares instanceof Map) {
    return [...shares.entries()].map(([sharkId, weight]) => ({ sharkId, weight }));
  }

  if (Array.isArray(shares)) {
    return shares.map((share, index) => {
      if (typeof share === 'number') {
        return { sharkId: String(index), weight: share };
      }

      return {
        sharkId: share.sharkId ?? share.sharkKey ?? share.id ?? String(index),
        weight: share.weight ?? share.share ?? share.sharePct ?? share.percentage
      };
    });
  }

  if (shares && typeof shares === 'object') {
    return Object.entries(shares).map(([sharkId, weight]) => ({ sharkId, weight }));
  }

  throw new TypeError('Shares must be an array, object, or Map');
}

export function computeJointSplit(totalAmount, totalEquityPct, shares) {
  const normalizedShares = normalizeShares(shares);
  const totalWeight = normalizedShares.reduce((sum, item) => sum + Number(item.weight), 0);

  if (
    !Number.isFinite(totalAmount) ||
    !Number.isFinite(totalEquityPct) ||
    normalizedShares.length === 0 ||
    normalizedShares.some((item) => !Number.isFinite(Number(item.weight)) || Number(item.weight) <= 0) ||
    !Number.isFinite(totalWeight) ||
    totalWeight <= 0
  ) {
    throw new RangeError('Joint split requires finite totals and positive share weights');
  }

  return normalizedShares.map(({ sharkId, weight }) => {
    const proportion = Number(weight) / totalWeight;
    return {
      sharkId: String(sharkId),
      amount: totalAmount * proportion,
      equityPct: totalEquityPct * proportion
    };
  });
}
