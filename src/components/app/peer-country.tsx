import { countryFlagEmoji, isoCountryCode, isUnknownCountry } from "@/lib/deluge/country-flag";

/** `flagOnly` shows just the flag, with the country code as its tooltip and accessible name. */
export function PeerCountry({ country, flagOnly }: { country: string; flagOnly?: boolean }) {
  const code = isoCountryCode(country);
  const flag = code ? countryFlagEmoji(code) : null;

  if (!code || !flag) {
    if (isUnknownCountry(country) || !country.trim()) {
      // Keep addresses aligned with the flagged rows.
      if (flagOnly) return <span aria-hidden className="inline-block w-4 shrink-0" />;
      return <span className="text-muted-foreground">—</span>;
    }
    // A country name without a code: keep the column narrow, name in the tooltip.
    if (flagOnly) {
      return (
        <span title={country.trim()} className="inline-block w-4 shrink-0">
          <span className="sr-only">{country.trim()}</span>
        </span>
      );
    }
    return <span>{country.trim()}</span>;
  }

  if (flagOnly) {
    return (
      <span
        role="img"
        aria-label={code}
        title={code}
        className="inline-flex h-4 max-h-4 shrink-0 items-center justify-center overflow-hidden text-[16px] leading-none"
      >
        {flag}
      </span>
    );
  }

  return (
    <span className="inline-flex min-w-0 shrink-0 items-center gap-1.5 whitespace-nowrap">
      <span
        aria-hidden
        className="inline-flex h-4 max-h-4 shrink-0 items-center justify-center overflow-hidden text-[16px] leading-none"
      >
        {flag}
      </span>
      <span>{code}</span>
    </span>
  );
}
