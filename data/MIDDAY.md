# 午报归档与早报复核

香港出刊日 `data/YYYY-MM-DD/mid.json`；在 `data/index.json` 的 editions 加 `{"date":"YYYY-MM-DD","edition":"mid"}`，正常顺序早 am → 午 mid → 晚 pm。JSON 保留 `date,edition:"mid",slot:"午报",title,text,marketDate,coverage,stocks`，每只可带 `midday:{original,feedback,afternoon,asOf,status}`。asOf 写当地实际时间及延迟说明；`dailyAsOf` 若填写，必须为本期午报之前最近一个已完成的日线日期（半日已经收市也可在正文独立说明）；绝不取当天下午收盘价复写午报。仅在 CSV 确实存在时顶层填 `hasCsv:true`。

午报保留早报原计划，列出已确认、已失效、继续等待或证据不足；下午调整只在发布之后生效，不倒填上午成交。晚报分别核对早报原版全日与午报调整后，不重复计同一笔。午报单独保存，不覆盖任何早报或晚报。原始行情不入仓库。
