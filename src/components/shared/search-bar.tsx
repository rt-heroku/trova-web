"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface SearchBarProps {
  placeholder?: string;
  onChange: (value: string) => void;
  debounceMs?: number;
  className?: string;
  defaultValue?: string;
}

export function SearchBar({
  placeholder = "Search...",
  onChange,
  debounceMs = 300,
  className,
  defaultValue = "",
}: SearchBarProps) {
  const [value, setValue] = useState(defaultValue);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(null);

  const debouncedOnChange = useCallback(
    (val: string) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        onChange(val);
      }, debounceMs);
    },
    [onChange, debounceMs]
  );

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleChange = (val: string) => {
    setValue(val);
    debouncedOnChange(val);
  };

  const handleClear = () => {
    setValue("");
    onChange("");
  };

  return (
    <div
      className={cn(
        "group relative flex items-center rounded-xl glass dark:glass-dark border border-border",
        "focus-within:ring-2 focus-within:ring-trova-gold/50 focus-within:border-trova-gold",
        "transition-all duration-200",
        className
      )}
    >
      <Search className="ml-3 size-4 shrink-0 text-muted-foreground" />
      <input
        type="text"
        value={value}
        onChange={(e) => handleChange(e.target.value)}
        placeholder={placeholder}
        className="h-10 w-full bg-transparent px-3 text-sm text-foreground placeholder:text-muted-foreground outline-none"
      />
      {value && (
        <button
          type="button"
          onClick={handleClear}
          className="mr-2 flex size-5 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground hover:bg-muted-foreground/20 transition-colors"
          aria-label="Clear search"
        >
          <X className="size-3" />
        </button>
      )}
    </div>
  );
}
