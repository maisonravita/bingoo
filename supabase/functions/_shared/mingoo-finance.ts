// v1 — units are monthly, amounts in cents excluding tax, rates in basis points.
const limits = {
  sales: 1e6, price: 1e7, variable: 1e7, fixed: 1e12, advertising: 1e12,
  attributedRevenue: 1e12, acquired: 1e6, subscribers: 1e6, subscription: 1e7,
  subscriberCost: 1e7, churnBps: 10000, growthBps: 10000, cash: 1e12,
  startup: 1e12, apiCalls: 1e7, apiMicros: 1e7, months: 60,
  taxBps: 10000, arrMultipleBps: 500000,
};
type Inputs = Record<keyof typeof limits, number>;
function checked(n: number) {
  if (!Number.isSafeInteger(n)) throw new RangeError("Projection hors limites");
  return n;
}
export function forecastV1(input: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new RangeError("Hypothèses manquantes");
  const x = input as Inputs;
  for (const key of Object.keys(x)) if (!Object.hasOwn(limits, key)) throw new RangeError("Champ inconnu");
  for (const key of Object.keys(limits) as (keyof Inputs)[]) {
    const min = key === "growthBps" ? -10000 : key === "months" ? 1 : 0;
    if (!Object.hasOwn(x,key) || !Number.isSafeInteger(x[key]) || x[key] < min || x[key] > limits[key])
      throw new RangeError("Valeur incorrecte pour " + key);
  }
  const api = Math.ceil(x.apiCalls * x.apiMicros / 10000);
  const unit = x.price - x.variable;
  let cash = x.cash - x.startup, low = cash, sales = x.sales, subscribers = x.subscribers;
  const rows = [];
  for (let month=1; month<=x.months; month++) {
    if (sales > 1e7 || subscribers > 1e7) throw new RangeError("Volume hors limites");
    const mrr = subscribers * x.subscription;
    const arr = mrr * 12;
    const recurringMargin = subscribers * (x.subscription - x.subscriberCost);
    const revenue = sales * x.price + mrr;
    const gross = sales * unit + recurringMargin;
    const costs = x.fixed + x.advertising + api;
    const beforeTax = gross - costs;
    const tax = Math.round(checked(Math.max(0,beforeTax)*x.taxBps)/10000);
    const net = beforeTax - tax;
    cash = checked(cash + net);
    low = Math.min(low,cash);
    rows.push({ month, sales, subscribers, mrr, arr, revenue, gross, beforeTax, tax, net, cash,
      grossMargin: revenue ? gross/revenue : null, netMargin: revenue ? net/revenue : null,
      breakEvenSales: recurringMargin >= costs ? 0 : unit > 0 ? Math.ceil((costs-recurringMargin)/unit) : null,
      indicativeValue: Math.round(checked(arr*x.arrMultipleBps)/10000) });
    sales = Math.round(sales*(10000+x.growthBps)/10000);
    subscribers += x.acquired - Math.round(subscribers*x.churnBps/10000);
  }
  return { version: 1, type: "projection", assumptions: x, rows, monthlyApiCost: api,
    financingGap: Math.max(0,-low),
    cac: x.acquired ? Math.round(x.advertising/x.acquired) : null,
    roas: x.advertising ? x.attributedRevenue/x.advertising : null,
    ltv: x.churnBps ? Math.round((x.subscription-x.subscriberCost)*10000/x.churnBps) : null };
}
