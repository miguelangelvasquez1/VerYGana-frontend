'use client';

import React, { useEffect, useRef, useState } from "react";
import { SearchIcon, X } from "lucide-react";
import { filterProducts } from "@/services/ProductService";
import type { ProductSummaryResponseDTO } from "@/types/products/Product.types";

interface SearchBarProps {
  onSearch: (value: string) => void;
}

const RECENT_SEARCHES_KEY = "product_recent_searches_v1";
const RECENT_SEARCHES_MAX = 6;
const SUGGESTIONS_DEBOUNCE_MS = 250;
const SUGGESTIONS_LIMIT = 6;

function loadRecentSearches(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENT_SEARCHES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

function saveRecentSearch(term: string, current: string[]): string[] {
  const trimmed = term.trim();
  if (!trimmed) return current;
  const next = [trimmed, ...current.filter((s) => s.toLowerCase() !== trimmed.toLowerCase())].slice(
    0,
    RECENT_SEARCHES_MAX
  );
  window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
  return next;
}

function highlightMatch(text: string, query: string): React.ReactNode {
  const trimmed = query.trim();
  if (!trimmed) return text;
  const index = text.toLowerCase().indexOf(trimmed.toLowerCase());
  if (index === -1) return text;
  const before = text.slice(0, index);
  const match = text.slice(index, index + trimmed.length);
  const after = text.slice(index + trimmed.length);
  return (
    <>
      {before}
      <span className="font-semibold text-slate-900">{match}</span>
      {after}
    </>
  );
}

const SearchBar: React.FC<SearchBarProps> = ({ onSearch }) => {
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [suggestions, setSuggestions] = useState<ProductSummaryResponseDTO[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setRecentSearches(loadRecentSearches());
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const trimmed = query.trim();
    if (!trimmed) {
      setSuggestions([]);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      setLoadingSuggestions(true);
      try {
        const res = await filterProducts({ searchQuery: trimmed, page: 0 });
        setSuggestions(res.data.slice(0, SUGGESTIONS_LIMIT));
      } catch {
        setSuggestions([]);
      } finally {
        setLoadingSuggestions(false);
      }
    }, SUGGESTIONS_DEBOUNCE_MS);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") setIsOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  const commitSearch = (term: string) => {
    const trimmed = term.trim();
    setQuery(trimmed);
    setRecentSearches(saveRecentSearch(trimmed, recentSearches));
    setIsOpen(false);
    onSearch(trimmed);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") commitSearch(query);
    if (e.key === "Escape") setIsOpen(false);
  };

  const handleClear = () => {
    setQuery("");
    setSuggestions([]);
  };

  const handleClearRecent = () => {
    window.localStorage.removeItem(RECENT_SEARCHES_KEY);
    setRecentSearches([]);
  };

  const showRecent = isOpen && query.trim().length === 0 && recentSearches.length > 0;
  const showSuggestions = isOpen && query.trim().length > 0;

  return (
    <div ref={containerRef} className="relative">
      <div className="h-14 px-5 bg-white/95 backdrop-blur-xl shadow-[0_12px_32px_rgba(6,24,56,0.28)] border border-white/80 rounded-full flex items-center gap-3 transition-all focus-within:ring-4 focus-within:ring-cyan-400/25">
        <SearchIcon className="w-5 h-5 text-slate-400 shrink-0" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder="Buscar productos..."
          className="flex-1 min-w-0 h-full bg-transparent text-base text-slate-800 placeholder:text-slate-400 outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={handleClear}
            aria-label="Limpiar búsqueda"
            className="shrink-0 w-6 h-6 rounded-full bg-slate-200/80 hover:bg-slate-300 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {(showRecent || showSuggestions) && (
        <div className="absolute left-0 right-0 top-full mt-2.5 rounded-[26px] bg-white/95 backdrop-blur-2xl border border-white/80 shadow-[0_20px_50px_rgba(6,24,56,0.25)] p-4 z-50 text-left">
          {showRecent && (
            <div>
              <div className="flex items-center justify-between mb-2.5 px-1">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wide">
                  Búsquedas recientes
                </span>
                <button
                  type="button"
                  onClick={handleClearRecent}
                  className="text-xs font-semibold text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                >
                  Limpiar
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {recentSearches.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => commitSearch(term)}
                    className="rounded-full bg-slate-100 hover:bg-blue-50 hover:text-[#0B4F9F] px-3.5 py-1.5 text-sm text-slate-700 transition-colors cursor-pointer"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          )}

          {showSuggestions && (
            <div>
              {loadingSuggestions && suggestions.length === 0 ? (
                <p className="px-3.5 py-2.5 text-sm text-slate-400">Buscando…</p>
              ) : suggestions.length === 0 ? (
                <p className="px-3.5 py-2.5 text-sm text-slate-400">Sin coincidencias</p>
              ) : (
                suggestions.map((product) => (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => commitSearch(product.name)}
                    className="w-full rounded-2xl px-3.5 py-2.5 hover:bg-slate-100/80 flex items-center gap-3 cursor-pointer text-left transition-colors"
                  >
                    <SearchIcon className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="text-sm text-slate-700 truncate">
                      {highlightMatch(product.name, query)}
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SearchBar;
