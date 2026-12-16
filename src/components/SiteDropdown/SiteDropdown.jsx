import { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check, Building2 } from 'lucide-react';
import './SiteDropdown.css';

export function SiteDropdown({
  sites = [],
  selectedSiteId = '',
  onSelect,
  disabled = false,
  loading = false,
  showIcon = false,
  ariaLabel = 'Select site',
  className = '',
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    function handleOutside(event) {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setOpen(false);
      }
    }
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const activeSite = sites.find((s) => s.siteId === selectedSiteId) || sites[0];
  const label = loading
    ? 'Loading sites...'
    : activeSite?.name || 'No sites available';
  const isDisabled = disabled || loading || sites.length === 0;

  return (
    <div
      ref={rootRef}
      className={`site-dd ${open ? 'site-dd--open' : ''} ${className}`.trim()}
    >
      <button
        type="button"
        className="site-dd__trigger"
        onClick={() => !isDisabled && setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        disabled={isDisabled}
      >
        {showIcon && (
          <Building2 size={14} className="site-dd__icon" aria-hidden="true" />
        )}
        <span className="site-dd__label">{label}</span>
        <ChevronDown size={14} className="site-dd__chevron" aria-hidden="true" />
      </button>

      {open && sites.length > 0 && (
        <ul className="site-dd__menu" role="listbox" aria-label={ariaLabel}>
          {sites.map((site) => {
            const isSelected = site.siteId === (activeSite?.siteId ?? selectedSiteId);
            return (
              <li key={site.siteId} role="none">
                <button
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className={`site-dd__option ${
                    isSelected ? 'site-dd__option--selected' : ''
                  }`}
                  onClick={() => {
                    onSelect?.(site.siteId);
                    setOpen(false);
                  }}
                >
                  <span className="site-dd__option-name">{site.name}</span>
                  {isSelected && (
                    <Check size={14} className="site-dd__check" aria-hidden="true" />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default SiteDropdown;
