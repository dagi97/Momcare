"use client";

import * as React from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "./button";
import { cn } from "@/lib/utils";

export interface TimePickerProps {
  /** Value in "hh:mm AM/PM" format (12-hour) */
  value?: string;
  onChange?: (value: string) => void;
  disabled?: boolean;
  error?: boolean;
  className?: string;
  showCurrentTimeButton?: boolean;
  /** When true (default), an empty value auto-fills with the current time */
  defaultToCurrent?: boolean;
}

export function TimePicker({
  value,
  onChange,
  disabled,
  error,
  className,
  showCurrentTimeButton = true,
  defaultToCurrent = true,
}: TimePickerProps) {
  const getDefaultTime = React.useCallback(() => {
    const now = new Date();
    let h = now.getHours();
    const m = now.getMinutes();
    const ap = h >= 12 ? "PM" : "AM";
    h = h % 12;
    if (h === 0) h = 12;
    return {
      hour: String(h).padStart(2, "0"),
      minute: String(m).padStart(2, "0"),
      amPm: ap,
    };
  }, []);

  const [hour, setHour] = React.useState<string>("");
  const [minute, setMinute] = React.useState<string>("");
  const [amPm, setAmPm] = React.useState<string>("AM");

  const handleSetCurrentTime = React.useCallback(() => {
    const def = getDefaultTime();
    setHour(def.hour);
    setMinute(def.minute);
    setAmPm(def.amPm);
    if (onChange) {
      onChange(`${def.hour}:${def.minute} ${def.amPm}`);
    }
  }, [getDefaultTime, onChange]);

  React.useEffect(() => {
    if (!value) {
      if (!defaultToCurrent) return;
      const def = getDefaultTime();
      setHour(def.hour);
      setMinute(def.minute);
      setAmPm(def.amPm);
      if (onChange) {
        onChange(`${def.hour}:${def.minute} ${def.amPm}`);
      }
    } else if (
      typeof value === "string" &&
      value.match(/^\d{1,2}:\d{2} (AM|PM)$/)
    ) {
      const [hm, ap] = value.split(" ");
      const [h, m] = hm.split(":");
      setHour(h);
      setMinute(m);
      setAmPm(ap);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleChange = React.useCallback(
    (h: string, m: string, ap: string) => {
      setHour(h);
      setMinute(m);
      setAmPm(ap);
      if (h && m && ap && onChange) {
        const newValue = `${h}:${m} ${ap}`;
        if (newValue !== value) {
          onChange(newValue);
        }
      }
    },
    [onChange, value]
  );

  return (
    <div
      className={cn(
        "flex w-full flex-col items-center gap-2",
        error && "rounded-xl border border-destructive p-2",
        className
      )}
    >
      <div className="flex w-full items-center justify-center gap-1.5">
        <div className="w-18">
          <Select
            disabled={disabled}
            onValueChange={(val: string) => handleChange(val, minute, amPm)}
            value={hour}
          >
            <SelectTrigger size="sm">
              <SelectValue placeholder="HH" />
            </SelectTrigger>
            <SelectContent>
              {Array.from({ length: 12 }, (_, i) =>
                String(i + 1).padStart(2, "0")
              ).map((h) => (
                <SelectItem key={h} value={h}>
                  {h}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <span className="text-sm font-semibold text-muted-foreground">:</span>
        <div className="w-18">
          <Select
            disabled={disabled}
            onValueChange={(val: string) => handleChange(hour, val, amPm)}
            value={minute}
          >
            <SelectTrigger size="sm">
              <SelectValue placeholder="MM" />
            </SelectTrigger>
            <SelectContent>
              {Array.from({ length: 60 }, (_, i) =>
                String(i).padStart(2, "0")
              ).map((m) => (
                <SelectItem key={m} value={m}>
                  {m}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="w-14">
          <Select
            disabled={disabled}
            onValueChange={(val: string) => handleChange(hour, minute, val)}
            value={amPm}
          >
            <SelectTrigger size="sm">
              <SelectValue placeholder="AM/PM" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="AM">AM</SelectItem>
              <SelectItem value="PM">PM</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      {showCurrentTimeButton && (
        <Button
          variant="ghost"
          size="sm"
          disabled={disabled}
          onClick={handleSetCurrentTime}
          className="text-xs text-muted-foreground"
        >
          Set current time
        </Button>
      )}
    </div>
  );
}

export default TimePicker;
