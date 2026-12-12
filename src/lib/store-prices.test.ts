import assert from "node:assert/strict";
import test from "node:test";
import { currencyForCountry, currencyForLocale, displayPrice, formatPrice, localPrice, pickCurrency, PRICE_TABLE } from "./store-prices";

test("Build 15: prices in the player's currency (web / fallback)", () => {
  assert.equal(localPrice("thang", "VND"), "150.000đ");
  assert.equal(localPrice("nam", "VND"), "500.000đ");
  assert.equal(localPrice("doi", "VND"), "2.000.000đ");
  assert.equal(localPrice("flower", "VND"), "5.000đ");
  assert.equal(localPrice("extend", "VND"), "10.000đ");
  assert.equal(localPrice("thang", "THB"), "฿199");
  assert.equal(localPrice("doi", "THB"), "฿2,790");
  assert.equal(localPrice("thang", "GBP"), "£4.99");
  assert.equal(localPrice("thang", "USD"), "$5.99");
  assert.equal(localPrice("thang", "EUR"), "€5.99");
  assert.equal(formatPrice(1234.5, "USD"), "$1,234.50");
  for (const [key, row] of Object.entries(PRICE_TABLE)) for (const [currency, amount] of Object.entries(row)) assert.ok(amount > 0, key + " " + currency);
});

test("Build 15: language decides the currency when no country is picked", () => {
  assert.equal(currencyForLocale("vi"), "VND");
  assert.equal(currencyForLocale("th"), "THB");
  assert.equal(currencyForLocale("en", ["en-US"]), "USD");
  assert.equal(currencyForLocale("en", ["en"]), "USD");
  assert.equal(currencyForLocale("en", ["en-GB"]), "GBP");
  assert.equal(currencyForLocale("en", ["vi-VN", "en-GB"]), "GBP");
  assert.equal(currencyForLocale("en", ["en-DE"]), "EUR");
  assert.equal(currencyForLocale("en", []), "USD");
  assert.equal(pickCurrency({ locale: "en", languages: ["en-GB"] }), "GBP");
  assert.equal(pickCurrency({ locale: "vi", languages: ["en-US"] }), "VND");
});

test("Build 15: the country the player picked wins (Việt Nam = đồng, Anh = bảng, Thái = baht, Mỹ = đô)", () => {
  assert.equal(currencyForCountry("VN"), "VND");
  assert.equal(currencyForCountry("GB"), "GBP");
  assert.equal(currencyForCountry("TH"), "THB");
  assert.equal(currencyForCountry("US"), "USD");
  assert.equal(currencyForCountry("FR"), "EUR");
  assert.equal(currencyForCountry("JP"), "USD");
  assert.equal(currencyForCountry(""), null);
  assert.equal(pickCurrency({ country: "VN", locale: "en", languages: ["en-US"] }), "VND");
  assert.equal(pickCurrency({ country: "GB", locale: "vi" }), "GBP");
  assert.equal(pickCurrency({ country: "TH", locale: "en" }), "THB");
  assert.equal(pickCurrency({ country: null, locale: "th" }), "THB");
});

test("Build 15: on iPhone the App Store's own price string always wins (matches the payment sheet)", () => {
  assert.equal(displayPrice("thang", "USD", "150.000 ₫"), "150.000 ₫");
  assert.equal(displayPrice("thang", "VND", "£4.99"), "£4.99");
  assert.equal(displayPrice("flower", "VND", "฿10.00"), "฿10.00");
  assert.equal(displayPrice("thang", "GBP", null), "£4.99");
  assert.equal(displayPrice("thang", "VND", "  "), "150.000đ");
  assert.equal(displayPrice("extend", "USD", undefined), "$0.49");
});
