"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CheckIcon, ChevronDownIcon, PlusIcon } from "lucide-react";

import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { findNames, knownName } from "@/lib/models";
import { cn } from "@/lib/utils";

const onTouchScreen = () => window.matchMedia("(pointer: coarse)").matches;

type Props = {
  people: string[];
  value: string;
  onChange: (name: string) => void;
};

/** Pick someone from the list, or type a name. A name that isn't in the list is added when the recipe is saved. */
export function PersonSelect({ label, ...props }: Props & { label: string }) {
  return (
    <Field label={label}>
      <NameBox {...props} />
    </Field>
  );
}

function NameBox({ people, value, onChange, ...field }: Props & { id?: string }) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState(false);
  const [active, setActive] = useState(-1);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const listId = useId();

  const name = knownName(people, value);
  const isNew = name !== "" && !people.includes(name);
  const names = typed ? findNames(people, value) : people;
  const options = typed && isNew ? [...names, name] : names;
  const showing = open && options.length > 0;

  function show() {
    setOpen(true);
    setTyped(false);
    setActive(-1);
  }
  function pick(picked: string) {
    // Before the change, because leaving the field tidies up what was typed.
    if (onTouchScreen()) input.current?.blur();
    onChange(picked);
    setOpen(false);
  }

  // The phone's keyboard can cover the list, so the field moves up when it does.
  useEffect(() => {
    if (!showing) return;
    const screen = window.visualViewport;
    const fit = () => {
      const bottom = list.current?.getBoundingClientRect().bottom ?? 0;
      if (bottom > (screen ? screen.offsetTop + screen.height : window.innerHeight)) box.current?.scrollIntoView({ block: "start" });
    };
    const leave = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    fit();
    screen?.addEventListener("resize", fit);
    document.addEventListener("pointerdown", leave);
    return () => {
      screen?.removeEventListener("resize", fit);
      document.removeEventListener("pointerdown", leave);
    };
  }, [showing]);

  useEffect(() => {
    if (active >= 0) list.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [active]);

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) return show();
      const by = e.key === "ArrowDown" ? 1 : -1;
      setActive((n) => (n < 0 && by < 0 ? options.length - 1 : (n + by + options.length) % options.length));
    } else if (e.key === "Enter" && showing) {
      e.preventDefault();
      pick(options[active] ?? name);
    } else if (e.key === "Escape" && showing) {
      e.preventDefault();
      setOpen(false);
    }
  }

  return (
    <div ref={box} className="relative scroll-mt-[3em]">
      <Input
        {...field}
        ref={input}
        role="combobox"
        aria-expanded={showing}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showing && active >= 0 ? `${listId}-${active}` : undefined}
        value={value}
        placeholder="Choose or type a name"
        autoComplete="off"
        autoCapitalize="words"
        autoCorrect="off"
        spellCheck={false}
        className="pr-[max(2.5em,48px)]"
        onClick={() => !open && show()}
        onKeyDown={onKeyDown}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setTyped(true);
          setActive(-1);
        }}
        onBlur={() => {
          setOpen(false);
          if (name !== value) onChange(name);
        }}
      />
      <button
        type="button"
        tabIndex={-1}
        aria-label="Show names"
        className="control-height absolute top-0 right-0 flex w-[max(2.5em,48px)] cursor-pointer items-center justify-center text-muted-foreground"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => {
          if (open) return setOpen(false);
          show();
          if (!onTouchScreen()) input.current?.focus();
        }}
      >
        <ChevronDownIcon aria-hidden className="size-[1em]" />
      </button>
      {showing && (
        <ul
          ref={list}
          id={listId}
          role="listbox"
          aria-label="Names"
          className="absolute inset-x-0 top-full z-20 mt-1 max-h-[14em] overflow-y-auto overscroll-contain rounded-xl border border-input bg-popover p-1.5 text-popover-foreground shadow-menu"
          onMouseDown={(e) => e.preventDefault()}
        >
          {options.map((option, n) => {
            const adds = n === names.length;
            return (
              <li
                key={adds ? "new" : option}
                id={`${listId}-${n}`}
                role="option"
                aria-selected={option === name}
                className={cn(
                  "flex min-h-[max(2.5em,48px)] cursor-pointer items-center gap-[0.5em] rounded-md px-[0.5em] py-[0.3em] hover:bg-accent",
                  n === active && "bg-accent",
                )}
                onClick={() => pick(option)}
              >
                {adds && <PlusIcon aria-hidden className="size-[1em] shrink-0" />}
                <span className="min-w-0 flex-1 break-words">{adds ? `Add “${option}”` : option}</span>
                {!adds && option === name && <CheckIcon aria-hidden className="size-[1em] shrink-0" />}
              </li>
            );
          })}
        </ul>
      )}
      {isNew && !open && <p className="mt-[0.4em] text-sm text-muted-foreground">New person</p>}
    </div>
  );
}
