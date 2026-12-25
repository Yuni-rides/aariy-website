export type Province = { id: string; code: string; name: string };
export type City = { id: string; name: string; regionId: string };

/**
 * How to take an address in one delivery country (GET /store/locale?country= → address).
 * states carry the province id too (from GET /provinces) when the API has one, for the city list.
 */
export type AddressRules = {
  country: string;
  name: string;
  deliversHere: boolean;
  /** "Province" (PK), "State" (US), "Region"… */
  stateLabel: string;
  states: Province[];
  phone: { dialCode: string; example: string };
};

/** A saved delivery address (GET /store/me/addresses). */
export type SavedAddress = {
  id: string;
  label?: string;
  countryCode: string;
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  regionCode: string;
  regionName?: string;
  cityId?: string;
  cityName?: string;
  postalCode?: string;
  isDefault: boolean;
};

export type AddressInput = Omit<SavedAddress, "id" | "regionName" | "cityName">;

export type Gender = "MALE" | "FEMALE" | "OTHER";

/** GET /store/me, for the profile page. */
export type Profile = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  dateOfBirth?: string;
  gender?: Gender;
  imageUrl?: string;
};

