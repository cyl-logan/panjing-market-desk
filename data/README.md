# 盘镜 · 逐期数据档案

- `index.json` 是网站使用的期次目录。`YYYY-MM-DD/am.json`、`pm.json` 按香港出刊日保存，不改写旧判断。对应 `.csv` 是本期逐股快照，非完整历史逐日 OHLCV。报告日和适用行情日独立；数字缺失用 null/空白，不填零。证券代码当字符串读。
- 交易口径：`r5/r20` 为个股过去 5/20 个交易日价格涨跌（百分点，不是相对指数），`dist=(close−SMA20)/ATR14`，`clv` 为收盘在当日高低区间中的百分位；`rvol` 以过去 20 个可比完整交易日成交量均值为分母。半日不与完整日直接相比。RSI 与 ATR 使用 Wilder 平滑，短样本初始化可能与终端有差异。KDJ 使用 9 日 RSV、K/D 初值 50，J 不截断。
- `levels` 是研究观察线，不是交易指令或估值目标；价格以 `ccy` 为准。图中原始 K 线及成交量跳至来源站，不在此镜像未确认可公开再分发的第三方历史行情。
- 后续核对：新报告引用过去的期次与原条件，注明未触发/已触发/失效/数据不足。确需更正旧数时保留 Git 历史并在记录明示原因。
- 图表参考：[StockCharts 支撑与阻力](https://chartschool.stockcharts.com/table-of-contents/chart-analysis/support-and-resistance)、[相对成交量](https://chartschool.stockcharts.com/table-of-contents/technical-indicators-and-overlays/technical-indicators/relative-volume-rvol)、[John Murphy 的技术交易原则](https://chartschool.stockcharts.com/table-of-contents/overview/technical-analysis-101/john-murphys-10-laws-of-technical-trading)。
