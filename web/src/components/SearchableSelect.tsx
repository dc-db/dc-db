import { useState } from 'react'
import { Check, ChevronDown, ChevronsUpDown, Plus, X } from 'lucide-react'
import { Button } from './ui/button'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from './ui/command'
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover'
import { cn } from '../lib/utils'

interface Option { value: string; label: string }
interface Props {
  value: string
  onChange: (value: string) => void
  options: Option[]
  label: string
  placeholder?: string
  disabled?: boolean
  allowClear?: boolean
  triggerClassName?: string
  triggerVariant?: 'outline' | 'ghost'
  indicator?: 'down' | 'both'
  allowCustom?: boolean
  maxLength?: number
  ariaInvalid?: boolean
}

/** Searchable, keyboard-operable single selection, with an optional empty value. */
export function SearchableSelect({ value, onChange, options, label, placeholder = '请选择', disabled = false, allowClear = true, triggerClassName, triggerVariant = 'outline', indicator = 'both', allowCustom = false, maxLength, ariaInvalid }: Props) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const chosen = options.find(option => option.value === value)
  const hasValue = Boolean(chosen || value)
  const displayValue = chosen?.label ?? (value || placeholder)
  function choose(next: string) { onChange(next); setOpen(false); setQuery('') }
  return <Popover open={open} onOpenChange={next => { setOpen(next); if (!next) setQuery('') }}>
    <PopoverTrigger asChild>
      <Button
        type="button"
        variant={triggerVariant}
        disabled={disabled}
        aria-label={`${label}：${displayValue}`}
        aria-invalid={ariaInvalid || undefined}
        className={cn(
          'w-full justify-between rounded-md px-2.5 text-sm font-normal shadow-none',
          triggerVariant === 'outline' &&
            'border-border bg-[var(--input-bg)] hover:bg-accent hover:text-foreground dark:border-input dark:bg-[var(--input-bg)] dark:hover:bg-accent/50',
          hasValue || placeholder === '未分配' ? 'text-foreground' : 'text-muted-foreground',
          triggerClassName
        )}
      >
        <span className="truncate">{displayValue}</span>
        {indicator === 'down' ? (
          <ChevronDown className={cn('size-4 shrink-0 text-muted-foreground transition-transform duration-150', open && 'rotate-180')} />
        ) : (
          <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground opacity-60" />
        )}
      </Button>
    </PopoverTrigger>
    <PopoverContent align="start" className="w-[var(--radix-popover-trigger-width)] min-w-56 p-0">
      <Command label={`搜索${label}`}>
        <CommandInput aria-label={`搜索${label}`} placeholder={allowCustom ? `搜索或输入${label}` : `搜索${label}`} maxLength={maxLength ?? (allowCustom ? 160 : undefined)} value={query} onValueChange={setQuery} />
        <CommandList>
          <CommandEmpty>{allowCustom ? `暂无已有${label}，可直接输入` : '没有匹配的选项'}</CommandEmpty>
          <CommandGroup>
            {allowCustom && query.trim() && !options.some(option => option.label.toLowerCase() === query.trim().toLowerCase()) && (
              <CommandItem value={query.trim()} onSelect={() => choose(query.trim())}>
                <Plus className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span>使用「{query.trim()}」</span>
              </CommandItem>
            )}
            {options.map(option => (
              <CommandItem key={option.value} value={`${option.label} ${option.value}`} onSelect={() => choose(option.value)}>
                <Check className={`size-4 shrink-0 ${option.value === value ? 'opacity-100' : 'opacity-0'}`} />
                <span className="truncate">{option.label}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
        {allowClear && hasValue && (
          <div className="border-t border-border p-1">
            <button
              type="button"
              onClick={() => choose('')}
              className="flex w-full items-center justify-center gap-1.5 rounded-sm px-2 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:bg-accent focus-visible:text-foreground focus-visible:outline-none"
            >
              <X className="size-3.5" aria-hidden="true" />
              <span>清除选择</span>
            </button>
          </div>
        )}
      </Command>
    </PopoverContent>
  </Popover>
}
