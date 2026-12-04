import { FILTER_RUNTIME } from './runtime';
import type { Settings } from '../settings';

/** The part of the settings the in-page filter script needs. */
export type FilterConfig = {
  blockExplore: boolean;
  blockPostSearch: boolean;
  hideSuggested: boolean;
  hideAds: boolean;
  hideStories: boolean;
  hideComments: boolean;
  hideLikes: boolean;
  hideFeed: boolean;
  messagesOnly: boolean;
  allowProfileReels: boolean;
  grayscale: boolean;
  debug: boolean;
  /** Increases on every settings change; the newest settings win in the page. */
  rev: number;
};

export function toFilterConfig(s: Settings, rev: number): FilterConfig {
  return {
    blockExplore: s.blockExplore,
    blockPostSearch: s.blockPostSearch,
    hideSuggested: s.hideSuggested,
    hideAds: s.hideAds,
    hideStories: s.hideStories,
    hideComments: s.hideComments,
    hideLikes: s.hideLikes,
    hideFeed: s.hideFeed,
    messagesOnly: s.messagesOnly,
    allowProfileReels: s.allowProfileReels,
    grayscale: s.grayscale,
    debug: s.showHidden,
    rev,
  };
}

/** Script injected before each page loads. */
export function buildFilterScript(config: FilterConfig): string {
  return FILTER_RUNTIME.replace('__IL_CONFIG__', JSON.stringify(config));
}

/** Script that re-applies new settings to the page that is already open. */
export function buildApplyScript(config: FilterConfig): string {
  return `window.__IL && window.__IL.apply(${JSON.stringify(config)}); true;`;
}
