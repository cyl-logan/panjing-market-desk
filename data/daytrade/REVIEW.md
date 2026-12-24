# 日内模拟复盘契约

* 交易日前早报以 `YYYY-MM-DD.json` 保存候选、入场区、止损、目标、开仓和退出时限；出刊时保留 Git commit SHA。盘前预案与当日正式版本必须注明，不得在收盘后改写入场条件。没有当日计划或正式锁定版本，复盘写 `no_plan`。
* 晚报保存 `YYYY-MM-DD-review.json`，按交易日期去重追加到 `reviews.json` 的 dates 数组。每期格式为 `{schema:1,date,status:"complete"|"partial"|"no_plan"|"closed_market",note,planRef:{date,sha},planSnapshot:{...早报原始对象},records:{代码:逐股记录}}`。状态 no_plan/closed_market 时无需 planRef、planSnapshot 或 records。planSnapshot 必须与被引用的 Git 文件一致，并保留原计划，不引用 latest 文件替代。
* 非成交可填 `{status:"not_triggered"|"triggered_no_fill"|"unverified",verified:true|false,evidence:"https://...",note:"含分时覆盖区间、确认或缺失原因"}`。未核实整段观察窗口不得判“不触发”。
* 模拟完成的多单需要 `{status:"closed",verified:true,sequenceClear:true,evidence:"https://...",entry:{time:"10:00:00",price:数值},exit:{time:"15:45:00",price:数值,type:"target"|"stop"|"time"},costPerShare:数值,costBasis:"双边费用和滑点假设",note:"触发、成交与退出证据"}`。时间均用香港秒级 HH:MM:SS；只有分钟精度可用已知顺序的分钟、秒置 00 并明示。价格在入场区不表示实际成交，只有符合触发、价格和时点的保守模拟才记；延迟、数据缺失或同根先止损还是止盈不知时不填净收益。全程不链接交易账户、不真实下单、不混入用户实际仓位。
* 净盈亏/每股 = 模拟卖出价 − 模拟买入价 − 每股双边费用与滑点。净收益率对买入价计算，赢/亏只统计可复核的模拟平仓；分母不含未触发、触发未成交、计划不做、不适用和证据缺失。没有成交不标“打平”。原计划 0.40% 假设可记入模型，但仅作为估算，绝不填为实付。
