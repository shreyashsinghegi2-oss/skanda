import { buildMoneyImpact, type ImpactEvent, type ImpactLocale, type MoneyImpact } from './money-rules';

export interface PopupImpactSection {
  heading: string;
  impact: MoneyImpact;
}

/**
 * Popup adapter: leaves the existing event popup payload untouched and adds
 * a separately renderable "Who is affected" section. Unknown event kinds
 * deliberately produce no section rather than speculative claims.
 */
export function buildPopupImpact(
  event: ImpactEvent,
  locale: ImpactLocale = 'en',
): PopupImpactSection | null {
  const impact = buildMoneyImpact(event, locale);
  if (!impact) return null;
  const headings: Record<ImpactLocale, string> = {
    en: 'Who is affected',
    hi: 'कौन प्रभावित है',
    mr: 'कोण प्रभावित आहे',
  };
  return { heading: headings[locale], impact };
}

/** Escape untrusted feed values before inserting them into MapLibre popup HTML. */
export function escapePopupText(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char] ?? char);
}

/** Render only the new section; callers append this to their existing popup. */
export function renderPopupImpact(section: PopupImpactSection): string {
  const { impact } = section;
  const list = (values: string[]) => values.map((value) => `<li>${escapePopupText(value)}</li>`).join('');
  return `<section class="skanda-impact" aria-label="${escapePopupText(section.heading)}">
    <h3>${escapePopupText(section.heading)}</h3>
    <p>${escapePopupText(impact.reason)}</p>
    <p>${escapePopupText(impact.transmission)}</p>
    <h4>Exposed sectors</h4><ul>${list(impact.sectors)}</ul>
    <h4>Commodities</h4><ul>${list(impact.commodities)}</ul>
    <h4>Currencies</h4><ul>${list(impact.currencies)}</ul>
    <p>${escapePopupText(impact.indiaRelevance)}</p>
    <small>${escapePopupText(impact.label)}</small>
  </section>`;
}
