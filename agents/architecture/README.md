# DateTime Range Picker 架構

從 [公開入口](../../src/index.ts) 找元件、純函式與型別。外部契約以 [PUBLIC_API.md](../../docs/PUBLIC_API.md) 為準。

| 要改的行為                     | 第一個檔案                                                                                                                                 | 相關驗證                                                    |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------- |
| 開啟、取消、套用與受控值       | [date-time-range-picker.tsx](../../src/date-time-range-picker.tsx)                                                                         | [元件測試](../../test/date-time-range-picker.test.tsx)      |
| 輸入某一端的文字、選日期或時間 | [use-date-time-range-draft.ts](../../src/internal/use-date-time-range-draft.ts)、[純狀態轉換](../../src/internal/date-time-range-draft.ts) | [draft 測試](../../test/date-time-range-draft.test.ts)      |
| 顯示／解析當地文字與 DST       | [文字處理](../../src/internal/date-time-text.ts)、[時區換算](../../src/internal/timezone.ts)                                               | [date-time-text.test.ts](../../test/date-time-text.test.ts) |

## 從文字輸入到 Apply

1. `DateTimeRangePicker` 將草稿傳給 [RangeFields](../../src/internal/range-fields.tsx)。元件將輸入轉成 start 或 end 的 `changeText`、`commitText` 動作。
2. `useDateTimeRangeDraft` 的 dispatch 先呼叫 `transitionDateTimeRangeDraft`，更新該端草稿。只有 transition 有 changedValue 時才通知宿主 `onChange`。
3. Apply 由元件呼叫 `props.onCommit(draft.value)`。修改草稿或時區邏輯後，一起核對取消、無效輸入、DST 重疊與不存在時間的案例。

更動 UI 後依 [視覺驗證說明](../../docs/VISUAL_TESTING.md) 在指定 renderer 比對 baseline。待辦與驗收細節維護在 [原有任務清單](../../docs/TODO.md)。
