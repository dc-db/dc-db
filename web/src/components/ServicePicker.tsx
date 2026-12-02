import { useId, useMemo, useState } from 'react'
import { Check, ChevronDown, Plus, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { ServiceEntry } from '../api'
import { serviceCatalog, serviceCategory } from '../serviceCatalog'
import { ServiceIcon } from './ServiceIcon'
import { Button } from './ui/button'
import {
  Command,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from './ui/command'
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover'

export interface ServicePickerProps {
  values: string[]
  onChange: (values: string[]) => void
  registeredServices?: ServiceEntry[]
  placeholder?: string
}

function normalizeName(name: string): string {
  return name.trim().toLowerCase()
}

const BUILTIN_ITEMS = serviceCatalog.flatMap(group =>
  group.names.map(name => ({ name, category: group.category })),
)

export function ServicePicker({
  values,
  onChange,
  registeredServices,
  placeholder = '选择或输入运行服务',
}: ServicePickerProps) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')

  const trimmedQuery = query.trim()
  const queryNorm = trimmedQuery.toLowerCase()

  const selectedNormSet = useMemo(() => {
    const set = new Set<string>()
    for (const raw of values) {
      const norm = normalizeName(raw)
      if (norm) set.add(norm)
    }
    return set
  }, [values])

  const sortedRegistered = useMemo(() => {
    if (!registeredServices?.length) return []
    return [...registeredServices].sort((a, b) =>
      a.name.localeCompare(b.name, 'zh-CN', { sensitivity: 'base' }),
    )
  }, [registeredServices])

  const registeredByNorm = useMemo(() => {
    const map = new Map<string, ServiceEntry>()
    for (const svc of sortedRegistered) {
      const norm = normalizeName(svc.name)
      if (norm && !map.has(norm)) map.set(norm, svc)
    }
    return map
  }, [sortedRegistered])

  const allKnownNormSet = useMemo(() => {
    const set = new Set<string>(registeredByNorm.keys())
    for (const item of BUILTIN_ITEMS) {
      set.add(normalizeName(item.name))
    }
    for (const norm of selectedNormSet) {
      set.add(norm)
    }
    return set
  }, [registeredByNorm, selectedNormSet])

  const filteredRegistered = useMemo(() => {
    return sortedRegistered.filter(svc => {
      if (!queryNorm) return true
      const norm = normalizeName(svc.name)
      const cat = svc.category?.trim() || serviceCategory(svc.name) || ''
      const sourceText = svc.builtin ? '系统内置' : '自定义'
      return (
        norm.includes(queryNorm) ||
        cat.toLowerCase().includes(queryNorm) ||
        sourceText.includes(queryNorm) ||
        (svc.description ?? '').toLowerCase().includes(queryNorm)
      )
    })
  }, [sortedRegistered, queryNorm])

  const filteredBuiltin = useMemo(() => {
    return BUILTIN_ITEMS.filter(item => {
      const norm = normalizeName(item.name)
      if (registeredByNorm.has(norm)) return false
      if (!queryNorm) return true
      return norm.includes(queryNorm) || item.category.toLowerCase().includes(queryNorm)
    })
  }, [registeredByNorm, queryNorm])

  const canCreateCustom = Boolean(
    trimmedQuery &&
      trimmedQuery.length <= 120 &&
      !allKnownNormSet.has(queryNorm),
  )

  function categoryFor(name: string): string | undefined {
    const norm = normalizeName(name)
    return registeredByNorm.get(norm)?.category?.trim() || serviceCategory(name)
  }

  function toggle(name: string) {
    const trimmed = name.trim()
    if (!trimmed) return
    const norm = normalizeName(trimmed)
    if (selectedNormSet.has(norm)) {
      onChange(values.filter(item => normalizeName(item) !== norm))
    } else {
      onChange([...values, trimmed])
    }
    setQuery('')
  }

  function remove(name: string) {
    const norm = normalizeName(name)
    onChange(values.filter(item => normalizeName(item) !== norm))
  }

  const hasMatches = filteredRegistered.length > 0 || filteredBuiltin.length > 0
  const hasValue = values.length > 0

  return (
    <div className="grid min-w-0 gap-2">
      <Popover
        open={open}
        onOpenChange={next => {
          setOpen(next)
          if (!next) setQuery('')
        }}
      >
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            aria-label={hasValue ? `运行服务：${values.join('、')}` : placeholder}
            className={cn(
              'h-9 w-full justify-between rounded-md px-3 text-sm font-normal',
              'border-border bg-background hover:bg-accent hover:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50',
              hasValue ? 'text-foreground' : 'text-muted-foreground',
            )}
          >
            {hasValue ? (
              <span className="flex min-w-0 items-center gap-2">
                <ServiceIcon name={values[0]} category={categoryFor(values[0])} />
                <span className="truncate text-foreground">{values[0]}</span>
                {values.length > 1 && (
                  <span className="shrink-0 text-xs text-muted-foreground">
                    等 {values.length} 个服务
                  </span>
                )}
              </span>
            ) : (
              <span className="truncate">{placeholder}</span>
            )}
            <ChevronDown
              className={cn(
                'ml-2 size-4 shrink-0 text-muted-foreground transition-transform duration-150',
                open && 'rotate-180',
              )}
            />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="w-[var(--radix-popover-trigger-width)] min-w-72 p-0"
        >
          <Command shouldFilter={false} label="选择运行服务">
            <CommandInput
              aria-label="搜索或输入服务名称"
              placeholder="搜索或输入服务名称"
              maxLength={120}
              value={query}
              onValueChange={setQuery}
              className="h-8 text-sm"
            />
            <CommandList
              className="max-h-64 overflow-y-auto"
              onWheel={event => event.stopPropagation()}
            >
              {canCreateCustom && (
                <CommandGroup>
                  <CommandItem
                    value={`custom:${trimmedQuery}`}
                    onSelect={() => toggle(trimmedQuery)}
                    className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm"
                  >
                    <Plus className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate">使用「{trimmedQuery}」</span>
                  </CommandItem>
                </CommandGroup>
              )}

              {canCreateCustom && hasMatches && <CommandSeparator />}

              {filteredRegistered.length > 0 && (
                <CommandGroup heading="已登记服务">
                  {filteredRegistered.map(svc => {
                    const cat = svc.category?.trim() || serviceCategory(svc.name) || ''
                    const selected = selectedNormSet.has(normalizeName(svc.name))
                    return (
                      <CommandItem
                        key={svc.id}
                        value={`registered:${svc.id}:${svc.name}`}
                        onSelect={() => toggle(svc.name)}
                        className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm"
                      >
                        <Check
                          className={cn('size-4 shrink-0', selected ? 'opacity-100' : 'opacity-0')}
                          aria-hidden="true"
                        />
                        <ServiceIcon name={svc.name} category={cat || undefined} />
                        <span className="min-w-0 flex-1 truncate">{svc.name}</span>
                        <span className="ml-auto flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
                          {cat && <span>{cat}</span>}
                          {!svc.builtin && (
                            <span className="rounded border border-border px-1 py-0 text-[10px] leading-4 text-muted-foreground">
                              自定义
                            </span>
                          )}
                        </span>
                      </CommandItem>
                    )
                  })}
                </CommandGroup>
              )}

              {filteredRegistered.length > 0 && filteredBuiltin.length > 0 && <CommandSeparator />}

              {filteredBuiltin.length > 0 && (
                <CommandGroup heading="内置服务目录">
                  {filteredBuiltin.map(item => {
                    const selected = selectedNormSet.has(normalizeName(item.name))
                    return (
                      <CommandItem
                        key={item.name}
                        value={`builtin:${item.name}`}
                        onSelect={() => toggle(item.name)}
                        className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm"
                      >
                        <Check
                          className={cn('size-4 shrink-0', selected ? 'opacity-100' : 'opacity-0')}
                          aria-hidden="true"
                        />
                        <ServiceIcon name={item.name} category={item.category} />
                        <span className="min-w-0 flex-1 truncate">{item.name}</span>
                        <span className="ml-auto shrink-0 text-xs text-muted-foreground">
                          {item.category}
                        </span>
                      </CommandItem>
                    )
                  })}
                </CommandGroup>
              )}

              {!hasMatches && !canCreateCustom && (
                <div className="py-6 text-center text-sm text-muted-foreground">
                  没有匹配的服务
                </div>
              )}
            </CommandList>
            {hasValue && (
              <div className="border-t border-border p-1">
                <button
                  type="button"
                  onClick={() => {
                    onChange([])
                    setOpen(false)
                    setQuery('')
                  }}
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

      {hasValue && (
        <div className="flex flex-wrap gap-1.5">
          {values.map(name => (
            <span
              key={normalizeName(name)}
              className="inline-flex max-w-full items-center gap-1.5 rounded-md border border-border bg-muted/40 py-0.5 pl-1.5 pr-1 text-xs font-medium text-foreground"
            >
              <ServiceIcon name={name} category={categoryFor(name)} />
              <span className="truncate">{name}</span>
              <button
                type="button"
                aria-label={`移除服务 ${name}`}
                onClick={() => remove(name)}
                className="inline-flex size-4 shrink-0 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <X className="size-3" aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
