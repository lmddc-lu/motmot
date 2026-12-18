# Motmot

Motmot is a small internationalisation (i18n) library for web pages with no dependencies.

You put the text to translate inside a custom element such as `<mot-mot key="title">Motmot</mot-mot>`. Motmot fills the element with the translation for the current language. If a translation is missing, the original text stays on the page, and Motmot can give you a list of every missing string so you can add it to your dictionary.

## Features

- Ships as an ES module with no external dependency
- Designed for the Web
- Translations can contain HTML code. **Warning:** Only use dictionaries you trust.
- Each instance has its own dictionary, language and custom element.
- Keys can be nested (`section.title`).
- The page updates as soon as you change the language.
- A `lang` attribute translates a single element into another language.
- If a translation is missing, the element shows its original text.
- Missing strings are reported for every language in the dictionary, in the dictionary's own format.
- Translations can be loaded from a JavaScript module or a JSON file.

## Files

| File          | Role                                      |
|---------------|-------------------------------------------|
| `i18n.js`     | The library: exports the `Motmot` class   |
| `content.js`  | Example dictionary as a JavaScript module |
| `text.json`   | Example dictionary as a JSON file         |
| `index.html`  | Demo page                                 |
| `editor.html` | Translation editor                        |

## Running the demo

Browsers do not load ES modules from `file://` URLs, so you have to serve the folder over HTTP:

```sh
python3 -m http.server
```

Then open <http://localhost:8000>.

## Quick start

```html
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <script type="module">
    import { Motmot } from "./i18n.js";
    import content from "./content.js";

    const motmot = new Motmot(content, { lang: "fr" });
    motmot.define("mot-mot");

    document.querySelector("#lang").addEventListener("change", (ev) => {
      motmot.lang = ev.target.value;
    });
  </script>
</head>
<body>
  <select id="lang">
    <option value="fr">Français</option>
    <option value="en">English</option>
    <option value="de">Deutsch</option>
  </select>

  <h1><mot-mot key="title">Motmot</mot-mot></h1>
  <p><mot-mot key="description">Description</mot-mot></p>
</body>
</html>
```

## Dictionary format

The dictionary is an object. Each key holds one entry per language, keyed by language code:

```js
// content.js
export default {
  title: {
    de: "Sägeracken",
    en: "Motmot",
    fr: "Motmot",
  },
  description: {
    en: "The motmots or Momotidae are a family of birds…",
    fr: "Les motmots sont des oiseaux arboricoles…",
  },
};
```

Translations are inserted with `innerHTML`, so they can contain markup such as `<i>` or `<a>`. **Only use dictionaries you trust**.

### Nested keys

Keys can be grouped. In the HTML, separate the levels with dots:

```js
export default {
  menu: {
    home:  { en: "Home",  fr: "Accueil" },
    about: { en: "About", fr: "À propos" },
  },
};
```

```html
<nav>
  <mot-mot key="menu.home">Home</mot-mot>
  <mot-mot key="menu.about">About</mot-mot>
</nav>
```

## Loading translations from JSON

Create the instance with an empty dictionary, then load the file. Until the file arrives, the elements show their original text.

```js
import { Motmot } from "./i18n.js";

const motmot = new Motmot({}, { lang: "fr" });
motmot.define("mot-mot");

try {
  await motmot.load("text.json");
} catch (error) {
  console.error(error);
}
```

The file must be valid JSON. In particular, JSON does not allow a trailing comma after the last item of an object.

## Changing the language

Set the `lang` property. Every element updates, and so does the `lang` attribute of `<html>`:

```js
motmot.lang = "de";
```

To translate one element into a different language from the rest of the page, give it a `lang` attribute:

```html
<p>
  <mot-mot key="title">Motmot</mot-mot>
  (<mot-mot key="title" lang="de">Motmot</mot-mot>)
</p>
```

## Translating from JavaScript

`translate()` returns the string, or `undefined` if there is no translation:

```js
motmot.translate("title");          // in the current language
motmot.translate("title", "de");    // "Sägeracken"
motmot.translate("menu.home", "fr") // "Accueil"
motmot.translate("unknown");        // undefined
```

## Finding missing strings

`missing` lists every string used in the page that has no translation. It covers every language found in the dictionary, plus the language currently displayed, and uses the same format as the dictionary. Each missing entry is filled with the element's original text, so you can paste the result into your dictionary and translate it:

```js
addEventListener("load", () => {
  console.log(JSON.stringify(motmot.missing, null, 2));
});
```

With the demo page, the copyright line has no translation, so the output is:

```json
{
  "copyright": {
    "de": "This content is from <i>Wikipedia, The Free Encyclopedia</i> project",
    "en": "This content is from <i>Wikipedia, The Free Encyclopedia</i> project",
    "fr": "This content is from <i>Wikipedia, The Free Encyclopedia</i> project"
  }
}
```

Only elements that are in the page when you read `missing` are counted.

## Several instances

Each instance needs its own tag name:

```js
const site = new Motmot(siteStrings, { lang: "fr" });
site.define("site-text");

const help = new Motmot(helpStrings, { lang: "en" });
help.define("help-text");
```

```html
<h1><site-text key="title">Title</site-text></h1>
<aside><help-text key="intro">Help</help-text></aside>
```

## API

### const motmot = `new Motmot(strings = {}, { lang: 'fr' })`

Creates an instance. `strings` is the dictionary. `lang` is the starting language. If you leave it out, Motmot uses the `lang` attribute of `<html>`, or `"en"` if there is none.

### `motmot.define(tagName = "mot-mot")`

Registers the custom element linked to this instance and returns its class. A tag name can only be registered once per page and must comply with the naming rules for custom HTML elements. The name, for instance, has to start wit a lowercase letter and contain a hyphen.

### `motmot.lang`

Gets or sets the current language. Setting it updates every element and the `lang` attribute of `<html>`.

### `motmot.setStrings(strings)`

Replaces the dictionary and updates every element.

### `motmot.load(url)`

Loads a JSON dictionary with `fetch`, then calls `setStrings()`. Returns a promise. The promise is rejected if the server answers with an error status or the file is not valid JSON.

### `motmot.translate(key, lang = motmot.lang)`

Returns the translation of `key` in `lang`, or `undefined`.

### `motmot.languages`

Array of every language code found in the dictionary.

### `motmot.missing`

The missing strings, in dictionary format (see [Finding missing strings](#finding-missing-strings)).

### `motmot.refresh()`

Updates every element. You usually don't need to call it, because Motmot updates elements when the language, the dictionary or an element's `key` or `lang` attribute changes.

### Element attributes

| Attribute | Meaning                                                                  |
|-----------|--------------------------------------------------------------------------|
| `key`     | Required. Key of the string in the dictionary, with dots between levels. |
| `lang`    | Optional. Shows this element in another language.                        |

The element's content is the original text. It is shown whenever the translation is missing.

## The translation editor

This tool makes it easy to create a valid translation file. It doesn't handle nested keys yet. You can load a JSON file from your hard disk or from a web page (see the example file), edit it, and save your changes to disk.

## The origins

We needed a library to handle translations for the sproochen-expo.lu website, so we wrote a tiny library with no dependencies that fits our needs exactly. We also built a custom editor with the help of AI to edit the translation files.

We are sharing it because we believe this library may also be useful to others.
