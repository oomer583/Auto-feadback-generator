export interface CountryProfile {
  code: string;
  city: string;
  locale: string;
  timezoneId: string;
  geolocation: { latitude: number; longitude: number };
  proxy?: string;
}

export const COUNTRY_PROFILES: Record<string, CountryProfile> = {
  AZ: {
    code: 'AZ',
    city: 'Baku',
    locale: 'az-AZ',
    timezoneId: 'Asia/Baku',
    geolocation: { latitude: 40.4093, longitude: 49.8671 },
    proxy: process.env.PROXY_AZ,
  },
  NL: {
    code: 'NL',
    city: 'Amsterdam',
    locale: 'nl-NL',
    timezoneId: 'Europe/Amsterdam',
    geolocation: { latitude: 52.3676, longitude: 4.9041 },
    proxy: process.env.PROXY_NL,
  },
  TR: {
    code: 'TR',
    city: 'Istanbul',
    locale: 'tr-TR',
    timezoneId: 'Europe/Istanbul',
    geolocation: { latitude: 41.0082, longitude: 28.9784 },
    proxy: process.env.PROXY_TR,
  },
  US: {
    code: 'US',
    city: 'New York',
    locale: 'en-US',
    timezoneId: 'America/New_York',
    geolocation: { latitude: 40.7128, longitude: -74.006 },
    proxy: process.env.PROXY_US,
  },
  DE: {
    code: 'DE',
    city: 'Berlin',
    locale: 'de-DE',
    timezoneId: 'Europe/Berlin',
    geolocation: { latitude: 52.52, longitude: 13.405 },
    proxy: process.env.PROXY_DE,
  },
};
