/**
 * 人工核实的市场价格修正（优先于 data/sources 中的参考价）。
 * key 必须与数据源 model 字段完全一致；note 用于记录修正来源与时间。
 */
export const GPU_PRICE_OVERRIDES: Record<
  string,
  { price: number; note: string }
> = {
  "RX 9060XT(16G)": {
    price: 2899,
    note: "淘宝实际售价（2026-08-11 用户核实）",
  },
};
