import { useMemo, useRef, useState } from 'react'
import { Check, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Input } from './ui/input'
import { Popover, PopoverAnchor, PopoverContent } from './ui/popover'

export interface AutocompleteOption {
  value: string
  label: string
}

export interface AutocompleteInputProps {
  value: string
  onChange: (value: string) => void
  options: AutocompleteOption[]
  placeholder?: string
  maxLength?: number
  ariaLabel?: string
  ariaInvalid?: boolean
  disabled?: boolean
}

/** Direct text input that opens a suggestion popover of existing values on focus/click. */
export function AutocompleteInput({
  value,
  onChange,
  options,
  placeholder,
  maxLength,
  ariaLabel,
  ariaInvalid,
  disabled = false,
}: AutocompleteInputProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)

  const trimmed = value.trim().toLowerCase()

  const filtered = useMemo(() => {
    if (!options.length) return []
    if (!dirty || !trimmed) return options
    return options.filter(option => option.label.toLowerCase().includes(trimmed))
  }, [options, dirty, trimmed])

  const showPopover = open && !disabled && filtered.length > 0

  function select(next: string) {
    onChange(next)
    setDirty(false)
    setOpen(false)
  }

  return (
    <Popover open={showPopover} onOpenChange={next => { if (!next) setOpen(false) }}>
      <PopoverAnchor asChild>
        <div className="relative flex min-w-0 items-center">
          <Input
            ref={inputRef}
            value={value}
            maxLength={maxLength}
            placeholder={placeholder}
            disabled={disabled}
            aria-label={ariaLabel}
            aria-invalid={ariaInvalid || undefined}
            aria-autocomplete="list"
            aria-expanded={showPopover}
            className={value && !disabled ? 'pr-7' : undefined}
            onFocus={() => {
              setDirty(false)
              setActiveIndex(0)
              setOpen(true)
            }}
            onClick={() => setOpen(true)}
            onChange={event => {
              setDirty(true)
              setActiveIndex(0)
              onChange(event.target.value)
              setOpen(true)
            }}
            onKeyDown={event => {
              if (!showPopover) return
              if (event.key === 'ArrowDown') {
                event.preventDefault()
                setActiveIndex(i => (i + 1) % filtered.length)
              } else if (event.key === 'ArrowUp') {
                event.preventDefault()
                setActiveIndex(i => (i - 1 + filtered.length) % filtered.length)
              } else if (event.key === 'Enter' && filtered[activeIndex] && dirty) {
                event.preventDefault()
                select(filtered[activeIndex].value)
              } else if (event.key === 'Escape') {
                setOpen(false)
              }
            }}
          />
          {value && !disabled && (
            <button
              type="button"
              tabIndex={-1}
              aria-label={`清除${ariaLabel ?? ''}`}
              onMouseDown={event => event.preventDefault()}
              onClick={() => {
                onChange('')
                setDirty(false)
                setOpen(true)
                inputRef.current?.focus()
              }}
              className="absolute right-1.5 inline-flex size-5 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </PopoverAnchor>
      <PopoverContent
        align="start"
        onOpenAutoFocus={event => event.preventDefault()}
        onInteractOutside={event => {
          if (inputRef.current?.contains(event.target as Node)) {
            event.preventDefault()
          }
        }}
        className="w-[var(--radix-popover-trigger-width)] min-w-40 p-1"
      >
        <div
          role="listbox"
          aria-label={ariaLabel}
          className="max-h-52 overflow-y-auto"
          onWheel={event => event.stopPropagation()}
        >
          {filtered.map((option, index) => {
            const selected = option.value.toLowerCase() === trimmed && trimmed !== ''
            const active = index === activeIndex
            return (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={selected}
                onMouseDown={event => event.preventDefault()}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => select(option.value)}
                className={cn(
                  'flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-[13px] transition-colors',
                  active ? 'bg-accent text-accent-foreground' : 'text-popover-foreground hover:bg-accent',
                )}
              >
                <Check className={cn('size-3.5 shrink-0', selected ? 'opacity-100' : 'opacity-0')} aria-hidden="true" />
                <span className="truncate">{option.label}</span>
              </button>
            )
          })}
        </div>
      </PopoverContent>
    </Popover>
  )
}
