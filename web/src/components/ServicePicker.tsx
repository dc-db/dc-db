import { useMemo, useRef, useState } from 'react'
import { Check, Plus, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { ServiceEntry } from '../api'
import { serviceCatalog, serviceCategory } from '../serviceCatalog'
import { ServiceIcon } from './ServiceIcon'
import { Input } from './ui/input'
import { Popover, PopoverAnchor, PopoverContent } from './ui/popover'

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
  placeholder = '搜索或输入服务',
}: ServicePickerProps) {
  const inputRef = useRef<HTMLInputElement>(null)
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
    <div className="grid min-w-0 gap-1.5">
      <Popover open={open} onOpenChange={next => { if (!next) setOpen(false) }}>
        <PopoverAnchor asChild>
          <div className="relative flex min-w-0 items-center">
            <Input
              ref={inputRef}
              value={query}
              maxLength={120}
              placeholder={hasValue ? `已选 ${values.length} 个，继续搜索或输入…` : placeholder}
              aria-label="运行服务"
              aria-autocomplete="list"
              aria-expanded={open}
              className={query ? 'pr-7' : undefined}
              onFocus={() => setOpen(true)}
              onClick={() => setOpen(true)}
              onChange={event => {
                setQuery(event.target.value)
                setOpen(true)
              }}
              onKeyDown={event => {
                if (event.key === 'Enter' && trimmedQuery) {
                  event.preventDefault()
                  if (canCreateCustom) {
                    toggle(trimmedQuery)
                  } else if (filteredRegistered.length > 0) {
                    toggle(filteredRegistered[0].name)
                  } else if (filteredBuiltin.length > 0) {
                    toggle(filteredBuiltin[0].name)
                  }
                } else if (event.key === 'Escape') {
                  setOpen(false)
                }
              }}
            />
            {query && (
              <button
                type="button"
                tabIndex={-1}
                aria-label="清空搜索"
                onMouseDown={event => event.preventDefault()}
                onClick={() => {
                  setQuery('')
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
          className="w-[var(--radix-popover-trigger-width)] min-w-64 p-0"
        >
          <div
            className="max-h-56 overflow-y-auto p-1"
            onWheel={event => event.stopPropagation()}
          >
            {canCreateCustom && (
              <button
                type="button"
                onMouseDown={event => event.preventDefault()}
                onClick={() => toggle(trimmedQuery)}
                className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-[13px] text-popover-foreground transition-colors hover:bg-accent"
              >
                <Plus className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate">添加「{trimmedQuery}」</span>
              </button>
            )}

            {canCreateCustom && hasMatches && <div className="my-1 border-t border-border" />}

            {filteredRegistered.length > 0 && (
              <div>
                <div className="px-2 py-1 text-[11px] font-medium text-muted-foreground">已登记服务</div>
                {filteredRegistered.map(svc => {
                  const cat = svc.category?.trim() || serviceCategory(svc.name) || ''
                  const selected = selectedNormSet.has(normalizeName(svc.name))
                  return (
                    <button
                      key={svc.id}
                      type="button"
                      onMouseDown={event => event.preventDefault()}
                      onClick={() => toggle(svc.name)}
                      className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-[13px] text-popover-foreground transition-colors hover:bg-accent"
                    >
                      <Check
                        className={cn('size-3.5 shrink-0', selected ? 'opacity-100' : 'opacity-0')}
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
                    </button>
                  )
                })}
              </div>
            )}

            {filteredRegistered.length > 0 && filteredBuiltin.length > 0 && (
              <div className="my-1 border-t border-border" />
            )}

            {filteredBuiltin.length > 0 && (
              <div>
                <div className="px-2 py-1 text-[11px] font-medium text-muted-foreground">内置服务目录</div>
                {filteredBuiltin.map(item => {
                  const selected = selectedNormSet.has(normalizeName(item.name))
                  return (
                    <button
                      key={item.name}
                      type="button"
                      onMouseDown={event => event.preventDefault()}
                      onClick={() => toggle(item.name)}
                      className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-[13px] text-popover-foreground transition-colors hover:bg-accent"
                    >
                      <Check
                        className={cn('size-3.5 shrink-0', selected ? 'opacity-100' : 'opacity-0')}
                        aria-hidden="true"
                      />
                      <ServiceIcon name={item.name} category={item.category} />
                      <span className="min-w-0 flex-1 truncate">{item.name}</span>
                      <span className="ml-auto shrink-0 text-xs text-muted-foreground">
                        {item.category}
                      </span>
                    </button>
                  )
                })}
              </div>
            )}

            {!hasMatches && !canCreateCustom && (
              <div className="py-5 text-center text-[13px] text-muted-foreground">
                没有匹配的服务
              </div>
            )}
          </div>
          {hasValue && (
            <div className="border-t border-border p-1">
              <button
                type="button"
                onMouseDown={event => event.preventDefault()}
                onClick={() => {
                  onChange([])
                  setQuery('')
                  setOpen(false)
                }}
                className="flex w-full items-center justify-center gap-1.5 rounded-sm px-2 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:bg-accent focus-visible:text-foreground focus-visible:outline-none"
              >
                <X className="size-3.5" aria-hidden="true" />
                <span>清除选择</span>
              </button>
            </div>
          )}
        </PopoverContent>
      </Popover>

      {hasValue && (
        <div className="flex flex-wrap gap-1.5">
          {values.map(name => (
            <span
              key={normalizeName(name)}
              className="inline-flex max-w-full items-center gap-1 rounded-md border border-border bg-muted/40 py-0.5 pl-1.5 pr-1 text-xs font-medium text-foreground"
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
