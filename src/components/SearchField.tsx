import {
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import { useNavigate } from 'react-router';
import { searchPath } from '../lib/links';
import {
  clearSearchHistory,
  removeRecent,
  useRecents,
} from '../lib/storage';
import { ArrowRightIcon, ClockIcon, SearchIcon, XIcon } from './Icons';

interface SuggestionRow {
  type: 'search' | 'recent';
  value: string;
}

interface SearchFieldProps {
  variant?: 'compact' | 'hero';
  syncValue?: string;
}

function buildRows(draftValue: string, recents: string[]): SuggestionRow[] {
  const draft = draftValue.trim();
  const lower = draft.toLowerCase();
  const rows: SuggestionRow[] = [];

  if (draft) {
    rows.push({ type: 'search', value: draft });
  }

  for (const query of recents) {
    if ((!lower || query.toLowerCase().includes(lower)) && query.toLowerCase() !== lower) {
      rows.push({ type: 'recent', value: query });
    }
  }

  return rows;
}

export default function SearchField({ variant = 'compact', syncValue = '' }: SearchFieldProps) {
  const navigate = useNavigate();
  const recents = useRecents();
  const [value, setValue] = useState(syncValue);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const popId = useId();
  const listboxId = `${popId}-listbox`;

  const rows = buildRows(value, recents);
  const isOpen = open && rows.length > 0;
  const safeActive = rows.length > 0 ? Math.min(activeIndex, rows.length - 1) : -1;
  const draft = value.trim();

  useEffect(() => {
    setValue(syncValue);
    setOpen(false);
    setActiveIndex(0);
  }, [syncValue]);

  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!formRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || safeActive < 0) return;
    document.getElementById(`${popId}-opt-${safeActive}`)?.scrollIntoView({ block: 'nearest' });
  }, [isOpen, popId, safeActive]);

  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName ?? '';
      const editable = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(target?.isContentEditable);
      const isCommandK = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k';
      if (editable || (event.key !== '/' && !isCommandK)) return;
      event.preventDefault();
      const input = inputRef.current;
      if (!input) return;
      input.focus();
      window.requestAnimationFrame(() => {
        try {
          input.setSelectionRange(input.value.length, input.value.length);
        } catch {
          /* selection is best-effort */
        }
      });
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  const runSearch = (rawValue: string) => {
    const query = rawValue.trim();
    if (!query) {
      inputRef.current?.focus();
      if (rows.length > 0) setOpen(true);
      return;
    }
    setOpen(false);
    setActiveIndex(0);
    inputRef.current?.blur();
    navigate(searchPath(query));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isOpen && rows[safeActive]) {
      runSearch(rows[safeActive].value);
      return;
    }
    runSearch(value);
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextValue = event.target.value;
    setValue(nextValue);
    setActiveIndex(0);
    setOpen(Boolean(nextValue.trim() || recents.length > 0));
  };

  const handleClear = () => {
    setValue('');
    setActiveIndex(0);
    setOpen(recents.length > 0);
    inputRef.current?.focus();
  };

  const handleFocus = () => {
    if (!open && rows.length > 0) {
      setOpen(true);
      setActiveIndex(0);
    }
  };

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (isOpen && rows.length > 0) {
        event.preventDefault();
        const delta = event.key === 'ArrowDown' ? 1 : -1;
        const current = safeActive < 0 ? 0 : safeActive;
        setActiveIndex((current + delta + rows.length) % rows.length);
      }
      return;
    }
    if (event.key === 'Escape') {
      if (isOpen) {
        event.preventDefault();
        setOpen(false);
      }
      return;
    }
    if (event.key === 'Tab' && isOpen) {
      setOpen(false);
    }
  };

  const handleClearAll = () => {
    clearSearchHistory();
    setActiveIndex(0);
    inputRef.current?.focus();
    if (!draft) setOpen(false);
  };

  return (
    <form
      ref={formRef}
      className={`search-form${variant === 'hero' ? ' search-form--hero' : ''}`}
      role="search"
      autoComplete="off"
      noValidate
      onSubmit={handleSubmit}
    >
      <div className="search-bar">
        <span className="search-lead" aria-hidden="true">
          <SearchIcon />
        </span>
        <input
          ref={inputRef}
          className="search-input"
          id={`${popId}-input`}
          type="search"
          name="q"
          value={value}
          placeholder="Search YouTube"
          aria-label="Search YouTube"
          role="combobox"
          aria-autocomplete="list"
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-controls={isOpen ? listboxId : undefined}
          aria-activedescendant={isOpen ? `${popId}-opt-${safeActive}` : undefined}
          enterKeyHint="search"
          autoComplete="off"
          spellCheck={false}
          onChange={handleChange}
          onFocus={handleFocus}
          onKeyDown={handleInputKeyDown}
        />
        <button
          className="search-clear"
          type="button"
          onClick={handleClear}
          aria-label="Clear search"
          hidden={value.length === 0}
        >
          <XIcon />
        </button>
        {variant === 'hero' && (
          <button className="search-go" type="submit" aria-label="Search">
            <span>Search</span>
            <ArrowRightIcon />
          </button>
        )}
      </div>
      {isOpen && (
        <div className="search-pop">
          <div className="pop-panel">
            <div className="pop-head">
              <span className="pop-title">{draft ? 'Suggestions' : 'Recent searches'}</span>
              {recents.length > 0 && (
                <button className="pop-clear" type="button" onClick={handleClearAll}>
                  Clear all
                </button>
              )}
            </div>
            <div
              className="suggest-list"
              id={listboxId}
              role="listbox"
              aria-label={draft ? 'Suggestions' : 'Recent searches'}
            >
              {rows.map((row, index) => {
                const active = index === safeActive;
                return (
                  <div
                    className={`suggest-row${active ? ' is-active' : ''}`}
                    role="presentation"
                    key={`${row.type}-${row.value}`}
                    onMouseEnter={() => setActiveIndex(index)}
                  >
                    <div
                      className="suggest-main"
                      role="option"
                      id={`${popId}-opt-${index}`}
                      aria-selected={active}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => runSearch(row.value)}
                    >
                      <span className="s-icon">
                        {row.type === 'search' ? <SearchIcon /> : <ClockIcon />}
                      </span>
                      <span className="s-text">
                        {row.type === 'search'
                          ? <>Search for <em>“{row.value}”</em></>
                          : row.value}
                      </span>
                    </div>
                    {row.type === 'recent' && (
                      <button
                        className="s-remove"
                        type="button"
                        aria-label={`Remove ${row.value} from recent searches`}
                        onClick={(event) => {
                          event.preventDefault();
                          event.stopPropagation();
                          removeRecent(row.value);
                          inputRef.current?.focus();
                        }}
                      >
                        <XIcon />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="pop-foot">
              <span><kbd>↑</kbd><kbd>↓</kbd> to move</span>
              <span><kbd>↵</kbd> to search</span>
              <span><kbd>esc</kbd> to close</span>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
