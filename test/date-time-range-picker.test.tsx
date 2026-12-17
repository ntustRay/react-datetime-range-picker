import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { DateTimeRangePicker } from "../src/index.js";
import type { DateTimeRangeValue, HourCycle } from "../src/index.js";

const COMPLETE_RANGE: DateTimeRangeValue = {
  startTimestamp: Date.UTC(2026, 7, 9, 12, 34, 56),
  endTimestamp: Date.UTC(2026, 7, 9, 13, 34, 56),
};

afterEach(() => vi.useRealTimers());

describe("DateTimeRangePicker", () => {
  test("isolates validation descriptions between open picker instances", () => {
    const props = {
      value: {
        startTimestamp: COMPLETE_RANGE.endTimestamp,
        endTimestamp: COMPLETE_RANGE.startTimestamp,
      },
      onChange: vi.fn(),
      onCommit: vi.fn(),
      popoverMode: "inline" as const,
    };
    const { container } = render(
      <>
        <DateTimeRangePicker {...props} />
        <DateTimeRangePicker {...props} />
      </>,
    );
    for (const button of screen.getAllByRole("button", {
      name: "Open calendar",
    }))
      fireEvent.click(button);
    for (const input of container.querySelectorAll("input[aria-describedby]")) {
      const ids = input.getAttribute("aria-describedby")?.split(" ") ?? [];
      for (const id of ids) {
        const matches = Array.from(container.querySelectorAll("[id]")).filter(
          (element) => element.id === id,
        );
        expect(matches).toHaveLength(1);
        expect(input.closest(".dtrp-root")?.contains(matches[0] ?? null)).toBe(
          true,
        );
      }
    }
  });

  test("defaults to light and supports an explicit dark color scheme", () => {
    const props = {
      value: COMPLETE_RANGE,
      onChange: vi.fn(),
      onCommit: vi.fn(),
    };
    const { rerender } = render(<DateTimeRangePicker {...props} />);
    expect(
      screen.getByTestId("dtrp-root").getAttribute("data-color-scheme"),
    ).toBe("light");

    rerender(<DateTimeRangePicker {...props} colorScheme="dark" />);
    expect(
      screen.getByTestId("dtrp-root").getAttribute("data-color-scheme"),
    ).toBe("dark");
  });

  test("defaults to a floating popover and supports inline presentation", async () => {
    const user = userEvent.setup();
    const props = {
      value: COMPLETE_RANGE,
      onChange: vi.fn(),
      onCommit: vi.fn(),
    };
    const { rerender } = render(<DateTimeRangePicker {...props} />);

    await user.click(screen.getByRole("button", { name: "Open calendar" }));
    expect(screen.getByRole("dialog").getAttribute("data-popover-mode")).toBe(
      "floating",
    );

    rerender(<DateTimeRangePicker {...props} popoverMode="inline" />);
    expect(screen.getByRole("dialog").getAttribute("data-popover-mode")).toBe(
      "inline",
    );
  });

  test("renders two text inputs and disables End until Start is valid", () => {
    render(
      <DateTimeRangePicker
        value={{ startTimestamp: null, endTimestamp: null }}
        onChange={vi.fn()}
        onCommit={vi.fn()}
      />,
    );

    expect(
      screen
        .getByRole("textbox", { name: "Start" })
        .getAttribute("placeholder"),
    ).toBe("YYYY/MM/DD HH:mm:ss");
    expect(
      screen.getByRole("textbox", { name: "End" }).hasAttribute("disabled"),
    ).toBe(true);
    expect(
      screen.getByRole("button", { name: "Open calendar" }),
    ).not.toBeNull();
  });

  test("locale overrides use defaults for omitted wording", async () => {
    const user = userEvent.setup();
    render(
      <DateTimeRangePicker
        value={COMPLETE_RANGE}
        localeText={{
          calendarButtonLabel: "開啟日期",
          nextButtonLabel: "下一步",
        }}
        onChange={vi.fn()}
        onCommit={vi.fn()}
      />,
    );

    await user.click(screen.getByRole("button", { name: "開啟日期" }));
    expect(screen.getByRole("button", { name: "下一步" })).not.toBeNull();
    expect(screen.getByRole("button", { name: "Cancel" })).not.toBeNull();
  });

  test.each([
    ["en-US", "Open calendar"],
    ["zh-TW", "開啟日曆"],
    ["zh-CN", "打开日历"],
    ["ja-JP", "カレンダーを開く"],
    ["ko-KR", "달력 열기"],
    ["es-ES", "Abrir calendario"],
    ["fr-FR", "Ouvrir le calendrier"],
    ["de-DE", "Kalender öffnen"],
    ["pt-BR", "Abrir calendário"],
    ["ru-RU", "Открыть календарь"],
  ])("uses built-in interface text for %s", (locale, calendarButtonLabel) => {
    render(
      <DateTimeRangePicker
        value={COMPLETE_RANGE}
        locale={locale}
        onChange={vi.fn()}
        onCommit={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("button", { name: calendarButtonLabel }),
    ).not.toBeNull();
  });

  test("matches regional locales and keeps localeText as a partial override", () => {
    render(
      <DateTimeRangePicker
        value={COMPLETE_RANGE}
        locale="fr-CA"
        localeText={{ startLabel: "Départ" }}
        onChange={vi.fn()}
        onCommit={vi.fn()}
      />,
    );

    expect(screen.getByRole("textbox", { name: "Départ" })).not.toBeNull();
    expect(
      screen.getByRole("button", { name: "Ouvrir le calendrier" }),
    ).not.toBeNull();
  });

  test.each([
    ["zh-Hant-HK", "開啟日曆"],
    ["zh-TW-u-nu-latn", "開啟日曆"],
    ["zh-HK-u-ca-gregory", "開啟日曆"],
    ["zh-CN-u-nu-latn", "打开日历"],
    ["kok-IN", "Open calendar"],
    ["zh-Hans-SG", "打开日历"],
    ["ja", "カレンダーを開く"],
    ["ko", "달력 열기"],
    ["es-MX", "Abrir calendario"],
    ["de-AT", "Kalender öffnen"],
    ["pt", "Abrir calendário"],
    ["ru", "Открыть календарь"],
  ])("matches the regional locale %s", (locale, calendarButtonLabel) => {
    render(
      <DateTimeRangePicker
        value={COMPLETE_RANGE}
        locale={locale}
        onChange={vi.fn()}
        onCommit={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("button", { name: calendarButtonLabel }),
    ).not.toBeNull();
  });

  test("falls back to English wording for unsupported formatting locales", () => {
    render(
      <DateTimeRangePicker
        value={COMPLETE_RANGE}
        locale="it-IT"
        onChange={vi.fn()}
        onCommit={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("button", { name: "Open calendar" }),
    ).not.toBeNull();
  });

  test("falls back to a valid English locale when the locale tag is invalid", async () => {
    const user = userEvent.setup();
    render(
      <DateTimeRangePicker
        value={COMPLETE_RANGE}
        locale="not_a_locale"
        onChange={vi.fn()}
        onCommit={vi.fn()}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Open calendar" }));

    expect(screen.getByRole("grid", { name: "August 2026" })).not.toBeNull();
  });

  test("focus chooses one active target and the icon remembers it", async () => {
    const user = userEvent.setup();
    render(
      <DateTimeRangePicker
        value={COMPLETE_RANGE}
        onChange={vi.fn()}
        onCommit={vi.fn()}
      />,
    );

    await user.click(screen.getByRole("textbox", { name: "End" }));
    expect(screen.getByRole("dialog").getAttribute("data-target")).toBe("end");
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await user.click(screen.getByRole("button", { name: "Open calendar" }));
    expect(screen.getByRole("dialog").getAttribute("data-target")).toBe("end");
  });

  test("text parsing waits for the 300ms debounce", () => {
    vi.useFakeTimers();
    const onChange = vi.fn();
    render(
      <DateTimeRangePicker
        value={{ startTimestamp: null, endTimestamp: null }}
        onChange={onChange}
        onCommit={vi.fn()}
      />,
    );
    const start = screen.getByRole("textbox", { name: "Start" });
    fireEvent.focus(start);
    fireEvent.change(start, { target: { value: "2026/08/09 12:34:56" } });

    act(() => vi.advanceTimersByTime(299));
    expect(onChange).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(onChange).toHaveBeenLastCalledWith({
      startTimestamp: Date.UTC(2026, 7, 9, 12, 34, 56),
      endTimestamp: null,
    });
  });

  test("blur parses immediately and invalid text stays visible", () => {
    const onChange = vi.fn();
    render(
      <DateTimeRangePicker
        value={{ startTimestamp: null, endTimestamp: null }}
        onChange={onChange}
        onCommit={vi.fn()}
      />,
    );
    const start = screen.getByRole("textbox", { name: "Start" });
    fireEvent.focus(start);
    fireEvent.change(start, { target: { value: "2026/08/" } });
    fireEvent.blur(start);

    expect(start.getAttribute("value")).toBe("2026/08/");
    expect(start.getAttribute("aria-invalid")).toBe("true");
    expect(onChange).not.toHaveBeenCalled();
  });

  test.each([
    ["Start", "End", "2026/08/09 14:00:00"],
    ["End", "Start", "2026/08/09 11:00:00"],
  ] as const)(
    "preserves invalid %s text when controlled %s changes",
    (first, second, text) => {
      function ControlledPicker(): React.JSX.Element {
        const [value, setValue] = useState(COMPLETE_RANGE);
        return (
          <DateTimeRangePicker
            value={value}
            onChange={setValue}
            onCommit={vi.fn()}
          />
        );
      }
      render(<ControlledPicker />);
      const invalid = screen.getByRole("textbox", { name: first });
      const valid = screen.getByRole("textbox", { name: second });
      fireEvent.focus(invalid);
      fireEvent.change(invalid, { target: { value: "2026/08/" } });
      fireEvent.blur(invalid);
      fireEvent.focus(valid);
      fireEvent.change(valid, { target: { value: text } });
      fireEvent.blur(valid);

      expect(valid.getAttribute("value")).toBe(text);
      expect(invalid.getAttribute("value")).toBe("2026/08/");
      expect(invalid.getAttribute("aria-invalid")).toBe("true");
      expect(screen.getByTestId("dtrp-validation").textContent).toContain(
        "Enter a valid date and time.",
      );
      if (second === "End") {
        expect(
          screen
            .getByRole("button", { name: "Apply" })
            .hasAttribute("disabled"),
        ).toBe(true);
      }
    },
  );

  test("an external value clears stale text and validation", () => {
    const props = { onChange: vi.fn(), onCommit: vi.fn() };
    const { rerender } = render(
      <DateTimeRangePicker {...props} value={COMPLETE_RANGE} />,
    );
    const start = screen.getByRole("textbox", { name: "Start" });
    fireEvent.focus(start);
    fireEvent.change(start, { target: { value: "2026/08/" } });
    fireEvent.blur(start);
    rerender(
      <DateTimeRangePicker
        {...props}
        value={{ ...COMPLETE_RANGE, startTimestamp: 0 }}
      />,
    );
    expect(start.getAttribute("value")).toBe("1970/01/01 00:00:00");
    expect(start.hasAttribute("aria-invalid")).toBe(false);
  });

  test("invalid timezones keep the selector accessible and allow recovery", () => {
    const props = {
      value: COMPLETE_RANGE,
      timezoneOptions: ["UTC", "Asia/Taipei"],
      onChange: vi.fn(),
      onCommit: vi.fn(),
      onTimezoneChange: vi.fn(),
    };
    const { rerender } = render(
      <DateTimeRangePicker {...props} timezone="Invalid/Zone" />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Open calendar" }));
    const selector = screen.getByTestId("dtrp-timezone");
    expect(selector.getAttribute("aria-invalid")).toBe("true");
    const id = selector.getAttribute("aria-describedby");
    expect(document.getElementById(id ?? "")?.textContent).toContain("IANA");
    expect(screen.queryByRole("grid")).toBeNull();
    fireEvent.change(selector, { target: { value: "UTC" } });
    expect(props.onTimezoneChange).toHaveBeenCalledWith("UTC");
    rerender(<DateTimeRangePicker {...props} timezone="UTC" />);
    expect(selector.hasAttribute("aria-describedby")).toBe(false);
    expect(screen.getAllByRole("grid").length).toBeGreaterThan(0);
  });

  test("invalid steps fall back to one and expose the active option", () => {
    render(
      <DateTimeRangePicker
        value={COMPLETE_RANGE}
        steps={{ minute: 0, second: -1, millisecond: 0.1 }}
        onChange={vi.fn()}
        onCommit={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Open calendar" }));
    for (const unit of ["minute", "second"]) {
      const list = screen.getByTestId(`dtrp-${unit}-column`);
      expect(list.querySelectorAll('[role="option"]')).toHaveLength(60);
      const selected = list.querySelector('[aria-selected="true"]');
      expect(selected?.textContent).toBe(unit === "minute" ? "34" : "56");
      expect(list.getAttribute("aria-activedescendant")).toBe(selected?.id);
    }
    expect(screen.getByTestId("dtrp-validation").textContent).toBe("");
  });

  test.each([
    ["hour", "2026/08/09 12 PM", Date.UTC(2026, 7, 9, 12)],
    ["minute", "2026/08/09 12:34 AM", Date.UTC(2026, 7, 9, 0, 34)],
  ] as const)(
    "accepts 12-hour input at %s precision",
    (precision, text, timestamp) => {
      const onChange = vi.fn();
      render(
        <DateTimeRangePicker
          value={COMPLETE_RANGE}
          hourCycle="h12"
          precision={precision}
          onChange={onChange}
          onCommit={vi.fn()}
        />,
      );
      const start = screen.getByRole("textbox", { name: "Start" });
      fireEvent.focus(start);
      fireEvent.change(start, { target: { value: text } });
      fireEvent.blur(start);
      expect(onChange).toHaveBeenLastCalledWith({
        ...COMPLETE_RANGE,
        startTimestamp: timestamp,
      });
    },
  );

  test("validation announcements remain mounted before errors appear", () => {
    render(
      <DateTimeRangePicker
        value={{ startTimestamp: null, endTimestamp: null }}
        onChange={vi.fn()}
        onCommit={vi.fn()}
      />,
    );

    fireEvent.focus(screen.getByRole("textbox", { name: "Start" }));
    const validation = screen.getByTestId("dtrp-validation");
    expect(validation.getAttribute("aria-live")).toBe("polite");
    expect(validation.getAttribute("aria-atomic")).toBe("true");
    expect(validation.textContent).toBe("");

    const start = screen.getByRole("textbox", { name: "Start" });
    fireEvent.change(start, { target: { value: "not a date" } });
    fireEvent.blur(start);

    expect(validation.textContent).toContain("Enter a valid date and time.");
  });

  test("range validation marks both inputs invalid and clears after a controlled correction", () => {
    const props = { onChange: vi.fn(), onCommit: vi.fn() };
    const { rerender } = render(
      <DateTimeRangePicker
        {...props}
        value={{
          startTimestamp: COMPLETE_RANGE.startTimestamp,
          endTimestamp: COMPLETE_RANGE.startTimestamp,
        }}
      />,
    );
    const start = screen.getByRole("textbox", { name: "Start" });
    const end = screen.getByRole("textbox", { name: "End" });
    fireEvent.focus(end);

    for (const input of [start, end]) {
      expect(input.getAttribute("aria-invalid")).toBe("true");
      const descriptionId = input.getAttribute("aria-describedby");
      expect(document.getElementById(descriptionId ?? "")?.textContent).toBe(
        "End must be after start.",
      );
    }

    rerender(<DateTimeRangePicker {...props} value={COMPLETE_RANGE} />);
    for (const input of [start, end]) {
      expect(input.hasAttribute("aria-invalid")).toBe(false);
      expect(input.hasAttribute("aria-describedby")).toBe(false);
    }
  });

  test("a minimum constraint marks only the affected input invalid", () => {
    render(
      <DateTimeRangePicker
        value={COMPLETE_RANGE}
        constraints={{
          minTimestamp: Date.UTC(2026, 7, 9, 13),
          maxTimestamp: null,
          maxDurationMilliseconds: null,
        }}
        onChange={vi.fn()}
        onCommit={vi.fn()}
      />,
    );
    const start = screen.getByRole("textbox", { name: "Start" });
    const end = screen.getByRole("textbox", { name: "End" });
    fireEvent.focus(start);

    expect(start.getAttribute("aria-invalid")).toBe("true");
    const descriptionId = start.getAttribute("aria-describedby");
    expect(document.getElementById(descriptionId ?? "")?.textContent).toBe(
      "The value is before the minimum.",
    );
    expect(end.hasAttribute("aria-invalid")).toBe(false);
    expect(end.hasAttribute("aria-describedby")).toBe(false);
  });

  test("Next keeps the popover open, switches to End, then Apply commits", async () => {
    const user = userEvent.setup();
    const onCommit = vi.fn();
    render(
      <DateTimeRangePicker
        value={COMPLETE_RANGE}
        onChange={vi.fn()}
        onCommit={onCommit}
      />,
    );

    await user.click(screen.getByRole("textbox", { name: "Start" }));
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByRole("dialog").getAttribute("data-target")).toBe("end");
    expect(onCommit).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Apply" }));

    expect(onCommit).toHaveBeenCalledWith(COMPLETE_RANGE);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(
      screen.getByRole("textbox", { name: "End" }),
    );
  });

  test("Reset restores the range captured when the popover opened", async () => {
    const user = userEvent.setup();

    function ControlledPicker(): React.JSX.Element {
      const [value, setValue] = useState<DateTimeRangeValue>(COMPLETE_RANGE);
      return (
        <DateTimeRangePicker
          value={value}
          onChange={setValue}
          onCommit={vi.fn()}
          presets={[
            {
              id: "other",
              label: "Other range",
              getValue: () => ({ startTimestamp: 1_000, endTimestamp: 2_000 }),
            },
          ]}
        />
      );
    }

    render(<ControlledPicker />);
    await user.click(screen.getByRole("button", { name: "Open calendar" }));
    await user.click(screen.getByRole("button", { name: "Other range" }));
    await user.click(screen.getByRole("button", { name: "Reset" }));

    expect(
      screen.getByRole("textbox", { name: "Start" }).getAttribute("value"),
    ).toBe("2026/08/09 12:34:56");
    expect(screen.getByRole("dialog").getAttribute("data-target")).toBe(
      "start",
    );
  });

  test("Cancel restores opening text, closes, and returns focus", async () => {
    const user = userEvent.setup();
    render(
      <DateTimeRangePicker
        value={COMPLETE_RANGE}
        onChange={vi.fn()}
        onCommit={vi.fn()}
      />,
    );
    const start = screen.getByRole("textbox", { name: "Start" });
    await user.click(start);
    await user.clear(start);
    await user.type(start, "broken");
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(start.getAttribute("value")).toBe("2026/08/09 12:34:56");
    expect(document.activeElement).toBe(start);
  });

  test("Escape and outside pointer both discard the session", async () => {
    const user = userEvent.setup();
    render(
      <DateTimeRangePicker
        value={COMPLETE_RANGE}
        onChange={vi.fn()}
        onCommit={vi.fn()}
      />,
    );
    await user.click(screen.getByRole("textbox", { name: "Start" }));
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();

    await user.click(screen.getByRole("textbox", { name: "Start" }));
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("hour cycle is controlled and h12 adds the period column", async () => {
    const user = userEvent.setup();
    const onHourCycleChange = vi.fn();
    const { rerender } = render(
      <DateTimeRangePicker
        value={COMPLETE_RANGE}
        hourCycle="h24"
        onHourCycleChange={onHourCycleChange}
        onChange={vi.fn()}
        onCommit={vi.fn()}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Open calendar" }));
    await user.selectOptions(screen.getByTestId("dtrp-hour-cycle"), "h12");
    expect(onHourCycleChange).toHaveBeenCalledWith("h12");

    rerender(
      <DateTimeRangePicker
        value={COMPLETE_RANGE}
        hourCycle="h12"
        onHourCycleChange={onHourCycleChange}
        onChange={vi.fn()}
        onCommit={vi.fn()}
      />,
    );
    expect(screen.getByTestId("dtrp-period-column")).not.toBeNull();
    expect(
      screen.getByRole("textbox", { name: "Start" }).getAttribute("value"),
    ).toBe("2026/08/09 12:34:56 PM");
  });

  test.each([
    ["hour", ["dtrp-hour-column"]],
    ["minute", ["dtrp-hour-column", "dtrp-minute-column"]],
    [
      "second",
      ["dtrp-hour-column", "dtrp-minute-column", "dtrp-second-column"],
    ],
    [
      "millisecond",
      [
        "dtrp-hour-column",
        "dtrp-minute-column",
        "dtrp-second-column",
        "dtrp-millisecond-column",
      ],
    ],
  ] as const)(
    "precision %s renders only its time columns",
    async (precision, testIds) => {
      const user = userEvent.setup();
      render(
        <DateTimeRangePicker
          precision={precision}
          value={COMPLETE_RANGE}
          onChange={vi.fn()}
          onCommit={vi.fn()}
        />,
      );
      await user.click(screen.getByRole("button", { name: "Open calendar" }));
      expect(screen.getAllByRole("listbox")).toHaveLength(testIds.length);
      for (const testId of testIds)
        expect(screen.getByTestId(testId)).not.toBeNull();
    },
  );

  test("time columns support keyboard selection", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <DateTimeRangePicker
        value={COMPLETE_RANGE}
        onChange={onChange}
        onCommit={vi.fn()}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Open calendar" }));
    const hour = screen.getByTestId("dtrp-hour-column");
    hour.focus();
    await user.keyboard("{ArrowDown}");
    expect(onChange).toHaveBeenLastCalledWith({
      startTimestamp: Date.UTC(2026, 7, 9, 13, 34, 56),
      endTimestamp: COMPLETE_RANGE.endTimestamp,
    });
  });

  test("scrolling a time column snaps to and selects the nearest row", () => {
    vi.useFakeTimers();
    const onChange = vi.fn();
    render(
      <DateTimeRangePicker
        value={COMPLETE_RANGE}
        onChange={onChange}
        onCommit={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Open calendar" }));
    const hour = screen.getByTestId("dtrp-hour-column");
    fireEvent.scroll(hour, { target: { scrollTop: 13 * 36 } });
    act(() => vi.advanceTimersByTime(100));

    expect(onChange).toHaveBeenLastCalledWith({
      startTimestamp: Date.UTC(2026, 7, 9, 13, 34, 56),
      endTimestamp: COMPLETE_RANGE.endTimestamp,
    });
  });

  test("timezone selection and custom test IDs remain controlled", async () => {
    const user = userEvent.setup();
    const onTimezoneChange = vi.fn();
    render(
      <DateTimeRangePicker
        value={COMPLETE_RANGE}
        timezoneOptions={["UTC", "Asia/Taipei"]}
        onTimezoneChange={onTimezoneChange}
        testIds={{ trigger: "calendar-control", hourColumn: "hours" }}
        onChange={vi.fn()}
        onCommit={vi.fn()}
      />,
    );
    await user.click(screen.getByTestId("calendar-control"));
    await user.selectOptions(
      screen.getByTestId("dtrp-timezone"),
      "Asia/Taipei",
    );
    expect(onTimezoneChange).toHaveBeenCalledWith("Asia/Taipei");
    expect(screen.getByTestId("hours")).not.toBeNull();
  });

  test.each([
    ["2024/03/10 02:30:00", "nonexistent-local-time"],
    ["2024/11/03 01:30:00", "ambiguous-local-time"],
  ] as const)("DST-invalid text reports %s", (text, errorCode) => {
    const onValidationChange = vi.fn();
    render(
      <DateTimeRangePicker
        timezone="America/New_York"
        value={{ startTimestamp: null, endTimestamp: null }}
        onChange={vi.fn()}
        onCommit={vi.fn()}
        onValidationChange={onValidationChange}
      />,
    );
    const start = screen.getByRole("textbox", { name: "Start" });
    fireEvent.focus(start);
    fireEvent.change(start, { target: { value: text } });
    fireEvent.blur(start);

    expect(onValidationChange).toHaveBeenLastCalledWith({
      status: "invalid",
      errors: [{ code: errorCode, target: "start" }],
    });
  });

  test.each([{ disabled: true }, { readOnly: true }])(
    "disabled and read-only pickers cannot open",
    (mode) => {
      render(
        <DateTimeRangePicker
          {...mode}
          value={{ startTimestamp: null, endTimestamp: null }}
          onChange={vi.fn()}
          onCommit={vi.fn()}
        />,
      );
      fireEvent.click(screen.getByRole("button", { name: "Open calendar" }));
      expect(screen.queryByRole("dialog")).toBeNull();
    },
  );

  test("public hour-cycle domain remains narrow", () => {
    const value: HourCycle = "h24";
    expect(value).toBe("h24");
  });
});
