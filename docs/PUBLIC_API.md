# Version 1 Public API Contract

This document fixes the initial public names and configuration shapes for the
package. It describes the consumer-facing contract; implementation details and
internal state types are intentionally excluded.

## Values and Fixed States

```ts
export type Timestamp = number;

export type Timezone = string;

export type HourCycle = "h12" | "h24";

export type ColorScheme = "light" | "dark";

export type PopoverMode = "floating" | "inline";

export type BuiltInLocale =
  | "en-US"
  | "zh-TW"
  | "zh-CN"
  | "ja-JP"
  | "ko-KR"
  | "es-ES"
  | "fr-FR"
  | "de-DE"
  | "pt-BR"
  | "ru-RU";

export declare const BUILT_IN_LOCALES: readonly BuiltInLocale[];

export interface DateTimeRangeValue {
  startTimestamp: Timestamp | null;
  endTimestamp: Timestamp | null;
}

export type Precision =
  "year" | "month" | "day" | "hour" | "minute" | "second" | "millisecond";

export type Weekday =
  | "sunday"
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday";
```

`Timestamp` always means Unix epoch milliseconds. The package does not accept
`Date`, ISO strings, seconds-based timestamps, or fixed-offset strings as range
values. Both range fields exist at all times; an empty value uses two explicit
`null` fields.

## Configuration Groups

Configuration groups are complete when supplied. Consumers omit the whole prop
to use its defaults rather than constructing partially defined domain objects.

```ts
export interface DateTimeRangeConstraints {
  minTimestamp: Timestamp | null;
  maxTimestamp: Timestamp | null;
  maxDurationMilliseconds: number | null;
}

export interface DateTimeRangeSteps {
  minute: number;
  second: number;
  millisecond: number;
}

export interface DateTimeRangeFeatures {
  calendar: boolean;
  textInput: boolean;
  timezoneSelector: boolean;
}

export interface DateTimeRangePresetContext {
  nowTimestamp: Timestamp;
  timezone: Timezone;
  precision: Precision;
}

export interface DateTimeRangePreset {
  id: string;
  label: string;
  getValue: (context: DateTimeRangePresetContext) => DateTimeRangeValue;
}
```

The default constraints are all `null`; the default step for each unit is `1`.
Steps must be positive safe integers. Both validation and the time columns use
the default for any invalid step, including zero and fractional increments.
Calendar, text input, and time-zone selection are enabled by default. At least
one of `calendar` or `textInput` must remain enabled. Presets are evaluated when
activated, not during render.

## Validation

```ts
export type DateTimeRangeValidationErrorCode =
  | "end-without-start"
  | "end-not-after-start"
  | "before-minimum"
  | "after-maximum"
  | "maximum-duration-exceeded"
  | "minute-step-mismatch"
  | "second-step-mismatch"
  | "millisecond-step-mismatch"
  | "required"
  | "invalid-text"
  | "invalid-timezone"
  | "nonexistent-local-time"
  | "ambiguous-local-time";

export type DateTimeRangeValidationTarget =
  "start" | "end" | "range" | "timezone";

export interface DateTimeRangeValidationError {
  code: DateTimeRangeValidationErrorCode;
  target: DateTimeRangeValidationTarget;
}

export type DateTimeRangeValidationStatus =
  "empty" | "draft" | "complete" | "invalid";

export interface DateTimeRangeValidationResult {
  status: DateTimeRangeValidationStatus;
  errors: readonly DateTimeRangeValidationError[];
}
```

Stable codes and targets identify errors; localized text never does. A required
empty range is `invalid`, a start-only range is `draft`, and only a complete
range may be committed.

## Locale Text and Test IDs

```ts
export interface DateTimeRangeLocaleText {
  triggerLabel: string;
  calendarLabel: string;
  startLabel: string;
  endLabel: string;
  previousMonthLabel: string;
  nextMonthLabel: string;
  previousYearLabel: string;
  nextYearLabel: string;
  previousYearPageLabel: string;
  nextYearPageLabel: string;
  chooseYearLabel: string;
  chooseMonthLabel: string;
  yearGridLabel: string;
  monthGridLabel: string;
  calendarButtonLabel: string;
  timezoneLabel: string;
  applyButtonLabel: string;
  nextButtonLabel: string;
  cancelButtonLabel: string;
  clearButtonLabel: string;
  resetButtonLabel: string;
  rangeSummaryLabel: string;
  hourCycleLabel: string;
  hourCycle12Label: string;
  hourCycle24Label: string;
  hourColumnLabel: string;
  minuteColumnLabel: string;
  secondColumnLabel: string;
  millisecondColumnLabel: string;
  periodColumnLabel: string;
  amLabel: string;
  pmLabel: string;
  startFormatHint: string;
  endFormatHint: string;
  startTimeLabel: string;
  endTimeLabel: string;
  startOffsetLabel: string;
  endOffsetLabel: string;
  chooseOffsetLabel: string;
  earlierOffsetLabel: string;
  laterOffsetLabel: string;
  startDateStatusLabel: string;
  endDateStatusLabel: string;
  inRangeStatusLabel: string;
  validationEndWithoutStart: string;
  validationEndNotAfterStart: string;
  validationBeforeMinimum: string;
  validationAfterMaximum: string;
  validationMaximumDurationExceeded: string;
  validationMinuteStepMismatch: string;
  validationSecondStepMismatch: string;
  validationMillisecondStepMismatch: string;
  validationRequired: string;
  validationInvalidText: string;
  validationInvalidTimezone: string;
  validationNonexistentLocalTime: string;
  validationAmbiguousLocalTime: string;
}

export interface DateTimeRangeTestIds {
  root: string;
  trigger: string;
  popover: string;
  calendar: string;
  previousMonth: string;
  nextMonth: string;
  startInput: string;
  endInput: string;
  startTime: string;
  endTime: string;
  hourColumn: string;
  minuteColumn: string;
  secondColumn: string;
  millisecondColumn: string;
  periodColumn: string;
  hourCycle: string;
  timezone: string;
  presets: string;
  apply: string;
  next: string;
  cancel: string;
  clear: string;
  reset: string;
  rangeSummary: string;
  validation: string;
  dateCell: (timestamp: Timestamp) => string;
  preset: (presetId: string) => string;
}
```

`locale` controls `Intl` date formatting and selects built-in UI wording.
The default is `en-US`; the ten built-in locales are listed in the
[localization guide](LOCALIZATION.md). Regional variants match their built-in
language, and unsupported languages use English wording while retaining their
requested `Intl` formatting locale.

`localeText` is a partial override for visible labels, accessible names, range
statuses, and validation messages. Every omitted key falls back to the wording
selected by `locale`:

```tsx
<DateTimeRangePicker
  locale="zh-TW"
  localeText={{
    calendarButtonLabel: "開啟日曆",
    applyButtonLabel: "套用",
    validationRequired: "請選擇日期與時間範圍。",
  }}
/>
```

`testIds` is also a partial override. Empty custom test IDs are invalid. Default
IDs use the `dtrp-` prefix, including `dtrp-date-{timestamp}` and
`dtrp-preset-{presetId}` for dynamic controls.

## Component Props and Callbacks

```ts
export interface DateTimeRangePickerProps {
  value: DateTimeRangeValue;
  onChange: (value: DateTimeRangeValue) => void;
  onCommit: (value: DateTimeRangeValue) => void;

  timezone?: Timezone;
  onTimezoneChange?: (timezone: Timezone) => void;
  hourCycle?: HourCycle;
  onHourCycleChange?: (hourCycle: HourCycle) => void;
  colorScheme?: ColorScheme;
  popoverMode?: PopoverMode;
  onValidationChange?: (result: DateTimeRangeValidationResult) => void;

  precision?: Precision;
  locale?: string;
  firstWeekday?: Weekday;
  constraints?: DateTimeRangeConstraints;
  steps?: DateTimeRangeSteps;
  features?: DateTimeRangeFeatures;
  timezoneOptions?: readonly Timezone[];
  presets?: readonly DateTimeRangePreset[];
  localeText?: Partial<DateTimeRangeLocaleText>;
  testIds?: Partial<DateTimeRangeTestIds>;

  clearable?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
}

export declare function DateTimeRangePicker(
  props: DateTimeRangePickerProps,
): React.JSX.Element;
```

Omitted optional props select documented defaults; they do not represent
missing domain fields. Defaults are UTC, second precision, `en-US` formatting
and interface text, 24-hour time, explicit light color scheme, a floating
popover, locale-derived first weekday, no constraints, unit steps of `1`, no
presets, and enabled Reset. The range remains controlled. `onChange` reports draft
edits, while `onCommit` fires only after Apply accepts a complete valid range.
The hour cycle is controlled separately and changes formatting without changing
the timestamps. `colorScheme` is an explicit presentation choice and does not
follow the operating-system preference; omit it to use light mode.
Callbacks do not receive metadata in Version 1 because no agreed behavior
requires interaction provenance.

## Public Pure Helpers

The package exports the two pure helper seams already required for consumer
validation and deterministic date calculations:

```ts
export interface NormalizeTimestampOptions {
  precision: Precision;
  timezone?: Timezone;
}

export declare function normalizeTimestamp(
  timestamp: Timestamp,
  options: NormalizeTimestampOptions,
): Timestamp;

export interface ValidateDateTimeRangeOptions {
  constraints?: DateTimeRangeConstraints;
  steps?: DateTimeRangeSteps;
  required?: boolean;
  timezone?: Timezone;
}

export declare function validateDateTimeRange(
  value: DateTimeRangeValue,
  options?: ValidateDateTimeRangeOptions,
): DateTimeRangeValidationResult;
```

Calendar generation, local-part conversion, draft reducers, parsing, focus
management, and individual UI elements remain internal.

## Pre-release Migration

The former `labels` and `formatValidationMessage` props were replaced by the
single `localeText` wording interface. Rename label keys to their explicit
`*Label` counterparts and move validation strings to the corresponding
`validation*` keys. Starting in `0.2.0`, `locale` also selects built-in
interface wording; an explicit `localeText` value remains authoritative for
each overridden key.

## Initial CSS Contract

The public stylesheet uses component-scoped selectors and these initial custom
properties:

```css
--dtrp-font-family
--dtrp-font-size
--dtrp-space
--dtrp-radius
--dtrp-surface
--dtrp-surface-muted
--dtrp-text
--dtrp-border
--dtrp-accent
--dtrp-range
--dtrp-focus
--dtrp-error
--dtrp-disabled-opacity
```

The popover always renders one calendar panel. Separate header buttons switch
that panel between day, month, and year views. Previous and next controls move
the active view instead of adding another grid.
