// Motmot — simple i18n system as an ES module
//
// Usage:
//   import { Motmot } from "./i18n.js";
//   const motmot = new Motmot(strings, { lang: "fr" });
//   motmot.define("mot-mot");
//   motmot.lang = "en"; // refreshes every element

export class Motmot {
  #strings;
  #lang;
  #elements = new Map(); // element → its original text

  constructor(strings = {}, { lang = document.documentElement.lang || "en" } = {}) {
    this.#strings = strings;
    this.#lang = lang;
  }

  get lang() {
    return this.#lang;
  }

  set lang(value) {
    this.#lang = value;
    document.documentElement.lang = value;
    this.refresh();
  }

  // Replace the dictionary (for example after a fetch)
  setStrings(strings) {
    this.#strings = strings;
    this.refresh();
  }

  // Returns the current dictionary
  getStrings() {
    return this.#strings;
  }

  async load(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Cannot load ${url} (${response.status})`);
    this.setStrings(await response.json());
  }

  // Returns the translated string or undefined
  translate(key, lang = this.#lang) {
    const entry = key.split(".").reduce((obj, part) => obj?.[part], this.#strings);
    const value = entry?.[lang];
    return typeof value === "string" ? value : undefined;
  }

  // Every language found in the dictionary
  get languages() {
    const langs = new Set();
    const walk = (node) => {
      for (const [name, value] of Object.entries(node ?? {})) {
        if (typeof value === "string") langs.add(name);
        else if (value && typeof value === "object") walk(value);
      }
    };
    walk(this.#strings);
    return [...langs];
  }

  // Strings used in the page but missing from the dictionary, for every
  // language of the dictionary (and the language currently displayed).
  // Same format as the dictionary, filled with the original texts.
  get missing() {
    const missing = {};
    const languages = this.languages;
    for (const [el, fallback] of this.#elements) {
      const key = el.getAttribute("key");
      if (!key) continue;
      const langs = new Set([...languages, el.getAttribute("lang") || this.#lang]);
      for (const lang of langs) {
        if (this.translate(key, lang) === undefined) {
          Motmot.#addMissing(missing, key, lang, fallback);
        }
      }
    }
    return missing;
  }

  refresh() {
    for (const el of this.#elements.keys()) el.refresh();
  }

  static #addMissing(target, key, lang, fallback) {
    const parts = key.split(".");
    const last = parts.pop();
    let node = target;
    for (const part of parts) node = node[part] ??= {};
    (node[last] ??= {})[lang] = fallback;
  }

  // Create the custom element bound to THIS instance (one tag name per instance)
  define(tagName = "mot-mot") {
    const motmot = this;

    class MotmotText extends HTMLElement {
      static observedAttributes = ["key", "lang"];
      #fallback = null;
      #ready = false;

      connectedCallback() {
        // If the element is defined while the page is still being parsed,
        // its children may not exist yet: wait until they do.
        if (document.readyState === "loading") {
          document.addEventListener(
            "DOMContentLoaded",
            () => { if (this.isConnected) this.connectedCallback(); },
            { once: true },
          );
          return;
        }
        this.#fallback ??= this.innerHTML; // keep the original text
        this.#ready = true; // used to check if the original text has been saved
        motmot.#elements.set(this, this.#fallback);
        this.refresh();
      }

      disconnectedCallback() {
        this.#ready = false;
        motmot.#elements.delete(this);
      }

      // On upgrade, this runs BEFORE connectedCallback: do not refresh
      // until the original text has been saved.
      attributeChangedCallback() {
        if (this.#ready) this.refresh();
      }

      refresh() {
        const key = this.getAttribute("key");
        if (!key) {
          console.warn(`Missing key attribute for "${this.innerHTML}"`);
          return;
        }
        // A lang attribute on the element overrides the global language
        const lang = this.getAttribute("lang") || motmot.lang;
        const text = motmot.translate(key, lang);
        if (text !== undefined) {
          this.innerHTML = text;
        } else {
          this.innerHTML = this.#fallback;
        }
      }
    }

    customElements.define(tagName, MotmotText);
    return MotmotText;
  }
}
