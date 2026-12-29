const marketPrice = (() => {
  const formats = new Map();
  function estimate(gold, digits = 4) {
    if (gold == null || gold === "" || !Number.isFinite(+gold) || +gold < 0) return "";
    if (!formats.has(digits)) formats.set(digits, new Intl.NumberFormat("ja-JP", {maximumSignificantDigits: digits}));
    return formats.get(digits).format(+gold / 1e8) + "本";
  }
  function listing(amount, currency) {
    if (currency === "ingot") return amount.toLocaleString("ja-JP") + "本";
    if (currency !== "gold") return amount.toLocaleString("ja-JP") + "（通貨未取得）";
    const n = BigInt(amount);
    const fraction = String(n % 100000000n).padStart(8, "0").replace(/0+$/, "");
    return (n / 100000000n).toLocaleString("ja-JP") + (fraction ? "." + fraction : "") + "本";
  }
  return {estimate, listing};
})();
