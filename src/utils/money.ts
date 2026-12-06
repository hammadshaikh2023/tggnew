/**
 * The Great Garden School OS - Phase 12A
 * Safe Financial Money Utility
 * Avoids binary floating point arithmetic errors by operating in integer minor units.
 * Supports configurable multi-currency (PKR, AED, USD, EUR, GBP).
 */

export interface CurrencyConfig {
  code: string; // e.g. 'PKR', 'AED', 'USD'
  symbol: string; // e.g. '₨', 'AED', '$'
  name: string;
  decimals: number; // usually 2 (e.g. 100 minor units = 1 major unit)
  symbolPosition: 'before' | 'after';
  spaceAfterSymbol: boolean;
}

export const SUPPORTED_CURRENCIES: Record<string, CurrencyConfig> = {
  PKR: {
    code: 'PKR',
    symbol: '₨',
    name: 'Pakistani Rupee',
    decimals: 2,
    symbolPosition: 'before',
    spaceAfterSymbol: true,
  },
  AED: {
    code: 'AED',
    symbol: 'AED',
    name: 'UAE Dirham',
    decimals: 2,
    symbolPosition: 'before',
    spaceAfterSymbol: true,
  },
  USD: {
    code: 'USD',
    symbol: '$',
    name: 'US Dollar',
    decimals: 2,
    symbolPosition: 'before',
    spaceAfterSymbol: false,
  },
  GBP: {
    code: 'GBP',
    symbol: '£',
    name: 'British Pound',
    decimals: 2,
    symbolPosition: 'before',
    spaceAfterSymbol: false,
  },
  EUR: {
    code: 'EUR',
    symbol: '€',
    name: 'Euro',
    decimals: 2,
    symbolPosition: 'before',
    spaceAfterSymbol: true,
  },
};

export class MoneyUtil {
  /**
   * Converts human-readable major amount (e.g. 10500.50) to integer minor units (e.g. 1050050)
   */
  public static toMinor(majorAmount: number, currencyCode?: string): number {
    const config = currencyCode ? (SUPPORTED_CURRENCIES[currencyCode] || SUPPORTED_CURRENCIES.PKR) : SUPPORTED_CURRENCIES.PKR;
    return this.toMinorUnits(majorAmount, config?.decimals ?? 2);
  }

  /**
   * Formats minor units into an institutional string using major units
   */
  public static formatMajor(minorUnits: number, currencyCode: string = 'AED'): string {
    return this.format(minorUnits, currencyCode);
  }

  /**
   * Alias for format - formats minor units into formatted currency string
   */
  public static formatMinor(
    minorUnits: number,
    currencyCode: string = 'PKR',
    options?: { showDecimals?: boolean; showSymbol?: boolean }
  ): string {
    return this.format(minorUnits, currencyCode, options);
  }

  /**
   * Converts human-readable major amount (e.g. 10500.50) to integer minor units (e.g. 1050050)
   */
  public static toMinorUnits(majorAmount: number, decimals: number = 2): number {
    if (isNaN(majorAmount) || !isFinite(majorAmount)) return 0;
    const factor = Math.pow(10, decimals);
    return Math.round(majorAmount * factor);
  }

  /**
   * Converts integer minor units (e.g. 1050050) to floating major amount (e.g. 10500.50)
   */
  public static toMajorUnits(minorUnits: number, decimals: number = 2): number {
    if (isNaN(minorUnits) || !isFinite(minorUnits)) return 0;
    const factor = Math.pow(10, decimals);
    return minorUnits / factor;
  }

  /**
   * Calculates a percentage discount/charge on minor units safely.
   * e.g. 10% of 5000000 minor units = 500000 minor units
   */
  public static calculatePercentage(minorUnits: number, percentage: number): number {
    if (isNaN(minorUnits) || isNaN(percentage) || percentage <= 0) return 0;
    return Math.round((minorUnits * percentage) / 100);
  }

  /**
   * Safely adds multiple minor unit values
   */
  public static sum(...amounts: number[]): number {
    return amounts.reduce((acc, curr) => acc + (isNaN(curr) ? 0 : Math.round(curr)), 0);
  }

  /**
   * Safely subtracts minor unit values
   */
  public static subtract(minuend: number, subtrahend: number): number {
    return (isNaN(minuend) ? 0 : Math.round(minuend)) - (isNaN(subtrahend) ? 0 : Math.round(subtrahend));
  }

  /**
   * Formats minor units into an institutional, locale-safe display string.
   * Example: 1050000 PKR -> "₨ 10,500.00"
   */
  public static format(
    minorUnits: number,
    currencyCode: string = 'PKR',
    options?: { showDecimals?: boolean; showSymbol?: boolean }
  ): string {
    const config = SUPPORTED_CURRENCIES[currencyCode] || SUPPORTED_CURRENCIES.PKR;
    const showDecimals = options?.showDecimals ?? (config.decimals > 0);
    const showSymbol = options?.showSymbol ?? true;

    const majorUnits = this.toMajorUnits(minorUnits, config.decimals);
    const formattedNumber = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: showDecimals ? config.decimals : 0,
      maximumFractionDigits: showDecimals ? config.decimals : 0,
    }).format(majorUnits);

    if (!showSymbol) return formattedNumber;

    if (config.symbolPosition === 'before') {
      return `${config.symbol}${config.spaceAfterSymbol ? ' ' : ''}${formattedNumber}`;
    } else {
      return `${formattedNumber}${config.spaceAfterSymbol ? ' ' : ''}${config.symbol}`;
    }
  }
}
