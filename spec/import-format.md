# The Quips import format

*Format version 2, 2026-12-05. For Quips on iPhone, iPad and Mac. [JSON Schema](/spec/import-schema.json) · [Example file](/spec/import-example.json) · [Plain text](/spec/import-format.md)*

Quips is an app for saving quotes: lines from books, talks, courses, podcasts, films and the people around you. It reads a JSON file of quotes under **Settings › Import & Export › Import from File**. Quips writes the same file when someone exports their library, so a file made by hand, by a script or by an AI assistant imports the same way a backup does.

This page is the whole contract. The first section is written for AI assistants and scripts. The rest is the reference: every field, how Quips reads it, and what it does with quotes the library already has. The machine-readable version is [import-schema.json](/spec/import-schema.json) (JSON Schema 2020-12), and [import-example.json](/spec/import-example.json) is a complete file that imports as it is.

The words MUST, SHOULD and MAY are used as in RFC 2119.

## For AI assistants and scripts

Someone has asked you to make a file they can import into Quips. Follow these steps.

1. **Read what they gave you.** It might be another app's export (Kindle highlights, Readwise, Goodreads, Notion, a spreadsheet), notes from a talk or a course, a list of things their kids said, or just a request like "my favorite lines from *Middlemarch*". If you can't tell who said a quote, or which book or talk it came from, ask before guessing.
2. **Write one JSON file** in the format below. Start from the template in [At a glance](#at-a-glance). It must validate against the [schema](/spec/import-schema.json); if you can run code, check it before you hand it over.
3. **Hand it over as a file**, not as text in a chat reply. Name it after its contents and end the name in `.json`, such as `Middlemarch quotes.json` or `Talks 2026.json`.
4. **Tell the person how to import it:** save the file to the Files app (or to the Mac), then in Quips open **Settings › Import & Export › Import from File** and choose it. Quotes the library already has are skipped, so importing the same file twice adds nothing.

Rules:

- **Strict JSON.** UTF-8, no comments, no trailing commas, no Markdown code fence, nothing before or after the object. Quips rejects a file it can't read as a whole, with one message ("That isn't a Quips export file") and no line number, so check the file yourself.
- **Every required field, on every quote.** Each quote MUST have `id`, `content`, `timestamp`, `notes`, `source`, `isFavorite`, `colorName` and `tags`. Use `""` for `notes` and `source` when there are none, `[]` for `tags`, and `false` for `isFavorite`. Leaving one out makes the whole file fail.
- **Don't invent anything.** Use only the words the person gave you or that the source really contains. Never write a quote from memory and present it as exact. When you aren't sure who said something, leave `authors` empty rather than guess, and say so in `notes` if it helps. Famous quotes are often misattributed; don't "correct" an attribution the person made unless they asked.
- **Keep their words.** Copy each quote's text exactly, as plain text, without surrounding quotation marks. Turn Markdown or HTML into plain text and keep line breaks as `\n`.
- **One quote per entry.** Don't merge separate quotes into one entry, and don't split one passage into several.
- **A fresh id for every quote:** a UUID such as `"6F1C2B3A-8D4E-4F5A-9B6C-7D8E9F0A1B2C"`. Two entries MUST NOT share an id. When the source has its own stable id (a Kindle highlight location, a Readwise id, a spreadsheet row), you MAY derive a UUID from it so the same quote always gets the same id.
- **Dates.** Write the day the quote was said or written as `YYYY-MM-DDT00:00:00Z`, and say how much of it you know with `datePrecision`: `fullDate`, `monthYear` (use the 1st of the month), `year` (use January 1st) or `unknown`. If the source gives no date, use `"datePrecision": "unknown"` with any timestamp (the file's own `exportDate` is fine). Never put today's date on a quote just because you don't know its date.
- **Say whether each date is confirmed.** Write `dateIsConfirmed` on every quote: `true` for a date the source or the person gave you (and for `unknown`), `false` for one you inferred ("last spring", "when she was four", a book's publication year standing in for the day it was read). Quips keeps unconfirmed dates off On This Day and lists them for the person to check. Quips reads a quote's place only when the quote has `dateIsConfirmed`, so a quote with a `placeName` and no `dateIsConfirmed` loses its place.
- **People.** Put who said or wrote it in `authors`, as `[{ "name": "Maya Angelou" }]`. For a child or a friend, use the name the person uses ("Theo", "Grandpa Joe"). At most 5 authors per quote.
- **Where it came from.** Put the book, talk, course, episode or film title in `source`, and its kind in `sourceType` (see [Source types](#source-types)): a book is `book`, a conference talk is `speech` or `lecture`, an online course is `lecture`, something said at home is `inPerson`.
- **Tags** are short topic words the person would filter by (`"courage"`, `"parenting"`), at most 8 per quote. Don't add tags the person didn't ask for unless the source has them. Each tag MUST have `name`, `colorName` and `hidden` (`false`).
- **Collections.** To file quotes into a collection, list its name in `collectionNames`, such as `["Kids"]`. Quips creates a collection it doesn't have yet. Leave `collectionNames` out to file quotes into the person's default collection.
- **Colors** come from the Quips palette: `rose`, `red`, `orange`, `amber`, `yellow`, `lime`, `green`, `teal`, `cyan`, `sky`, `blue`, `indigo`, `violet`, `purple`, `magenta` or `gray`. Pick one per quote; vary them so the library doesn't look uniform, or use one color per book or person.
- **Leave out what you don't know.** Every optional field may be left out. Don't write `null` in a required field.
- **Free plan.** Without Premium, a library holds 100 quotes, and Quips refuses a file that would take it past that. If the file has more than about 100 quotes, mention that the person needs Premium or should import in smaller files.

If Quips says "That isn't a Quips export file", a required field is missing, a value has the wrong type, a date isn't in the form above, or the text isn't strict JSON. Validate the file against the schema, fix it, and hand it over again.

## At a glance

A complete file with one quote. Copy it, then replace and repeat the quote.

```json
{
  "version": "1.0",
  "formatVersion": 2,
  "exportDate": "2026-12-05T00:00:00Z",
  "quotes": [
    {
      "id": "6F1C2B3A-8D4E-4F5A-9B6C-7D8E9F0A1B2C",
      "content": "If you want to go fast, go alone. If you want to go far, go together.",
      "authors": [{ "name": "Priya Raman" }],
      "source": "Leading Small Teams (keynote)",
      "sourceType": "speech",
      "timestamp": "2026-03-14T00:00:00Z",
      "datePrecision": "fullDate",
      "dateIsConfirmed": true,
      "notes": "She said it's an old proverb, not hers.",
      "isFavorite": false,
      "colorName": "teal",
      "tags": [{ "name": "teamwork", "colorName": "green", "hidden": false }],
      "collectionNames": ["Talks"]
    }
  ]
}
```

## The file

- **Extension:** `.json`. **MIME type:** `application/json`.
- **Encoding:** UTF-8 JSON, one top-level object.
- **Unknown keys** are ignored at every level, so a file MAY carry extra data, such as the original app's ids, without harm.
- **`null`** in an optional field reads as if the field were missing. A required field can't be `null`.
- **The whole file is checked before anything is imported.** One bad quote stops the import, and nothing is changed.

Quips also writes a `.quipsarchive` file (a ZIP holding this JSON and the quotes' photos and recordings) when a library has attachments. That form is for Quips' own backups; this page covers the JSON file only, which carries no photos or recordings.

## Top level

| Field | Type | |
|---|---|---|
| `version` | string | **Required.** Exactly `"1.0"`. |
| `formatVersion` | integer | `2` for this page. Quips refuses a number higher than it knows. Leaving it out reads as 1, which is fine for a file made by hand. |
| `exportDate` | date-time | **Required.** When the file was made. |
| `quotes` | array of [quotes](#quote) | **Required.** May be empty. |
| `authors` | array of [authors](#author) | Authors to add even if no quote names them, or details (dates, bio) for authors the quotes name. |
| `tags` | array of [tags](#tag) | Tags to add even if no quote uses them. |
| `collections` | array of [collections](#collection) | Collections to create with their own color, icon and summary. |

## Quote

| Field | Type | |
|---|---|---|
| `id` | string | **Required.** Unique within the file. A UUID string is best. See [How Quips imports](#how-quips-imports) for what a matching id does. |
| `content` | string | **Required.** The quote's words, without surrounding quotation marks. Trimmed, and cut at 5,000 characters. An entry with no text left is skipped. |
| `timestamp` | date-time | **Required.** The day the quote was said or written, as UTC midnight. See [Dates](#dates). |
| `notes` | string | **Required**, may be `""`. The person's own note about the quote. Cut at 2,000 characters. |
| `source` | string | **Required**, may be `""`. Where it was said: the book, talk, course, episode, film or page title, or a free description ("Dinner at Grandma's"). Cut at 500 characters. |
| `isFavorite` | boolean | **Required.** Whether it is a favorite. |
| `colorName` | string | **Required.** The quote's color, one of the [palette tokens](#colors). |
| `tags` | array of [tags](#tag) | **Required**, may be `[]`. At most 8 are kept. |
| `authors` | array of [authors](#author) | Who said or wrote it. At most 5 are kept. An array of plain name strings (`["Maya Angelou"]`) is also read, but not a mix of objects and strings. |
| `datePrecision` | string | How much of `timestamp` is known: `fullDate`, `monthYear`, `year` or `unknown`. Missing reads as `fullDate`. |
| `dateIsConfirmed` | boolean | `false` when the date is a guess or a fill-in. Such quotes stay off On This Day and the calendar, and Tidy Library lists them to check. Missing reads as `true`, but write it anyway: Quips reads `placeName`, `latitude` and `longitude` only from a quote that has it. |
| `sourceType` | string | The kind of source, one of the [source types](#source-types). Missing reads as unspecified. |
| `collectionNames` | array of strings | Collections to file the quote in, by name (case and accents ignored). A name the library doesn't have creates that collection. Missing or empty files the quote in the default collection. |
| `dateAdded` | date-time | When it was added to the library. Missing reads as the moment of import. |
| `placeName` | string | Where it was said ("Moscone Center, San Francisco"). Cut at 200 characters. Read only when the quote has `dateIsConfirmed`. |
| `latitude`, `longitude` | number | The place's coordinates, in degrees. Only together, only when you know them, and only with `dateIsConfirmed`. |

Quips' own exports also carry `colorLightHex`, `colorDarkHex`, `publicQuoteId`, `collectionIds` and `attachments`. A file made outside Quips SHOULD leave them out.

## Author

| Field | Type | |
|---|---|---|
| `name` | string | **Required.** As the person would write it. Trimmed and cut at 100 characters. Matched to the library's authors with case and accents ignored. |
| `dateOfBirth` | date | Calendar date, `YYYY-MM-DD`. |
| `dateOfBirthPrecision` | string | `fullDate`, `monthYear` or `year`. |
| `dateOfDeath` | date | Calendar date, `YYYY-MM-DD`. |
| `dateOfDeathPrecision` | string | `fullDate`, `monthYear` or `year`. |
| `bio` | string | A short bio. Cut at 1,000 characters. |

Author dates are plain calendar dates, not date-times. A BC year is negative and counted the ISO way: 322 BC is `-0321-01-01`.

## Tag

| Field | Type | |
|---|---|---|
| `name` | string | **Required.** Trimmed and cut at 50 characters. Matched to the library's tags with case and accents ignored. |
| `colorName` | string | **Required.** One of the [palette tokens](#colors). |
| `hidden` | boolean | **Required.** Use `false`. A hidden tag is left out of the tag list. |

## Collection

| Field | Type | |
|---|---|---|
| `id` | string | **Required.** Any unique string, such as a UUID. MUST NOT be `quips-public-imports`, which Quips reserves. |
| `name` | string | **Required.** The name quotes use in `collectionNames`. |
| `colorName` | string | **Required.** One of the [palette tokens](#colors). |
| `iconName` | string | **Required.** One of the [collection icons](#collection-icons). `folder` when in doubt. |
| `isDefault` | boolean | **Required.** Use `false`. Quips keeps its own default collection. |
| `summary` | string | A short description. Cut at 1,000 characters. |
| `createdDate` | date-time | When it was made. |

A collection only needs an entry here to get its own color, icon or summary. A name in a quote's `collectionNames` is enough to create a plain one. Keep to a few: Quips makes room for 25 collections in all, and creating more than one is a Premium feature in the app itself.

## Dates

A quote's `timestamp` is a **day**, stored as midnight UTC: `"2024-05-17T00:00:00Z"`. Write the day the person means in that form, without converting from their time zone, or the quote can land on the day before or after.

| `datePrecision` | Write `timestamp` as | Shown as |
|---|---|---|
| `fullDate` | that day | May 17, 2024 |
| `monthYear` | the 1st of the month | May 2024 |
| `year` | January 1st of the year | 2024 |
| `unknown` | any valid date-time (it is never shown) | no date |

Quips writes date-times as `YYYY-MM-DDTHH:mm:ssZ` and also reads fractional seconds (`2024-05-17T00:00:00.000Z`) and an offset in place of `Z` (`2024-05-17T00:00:00+00:00`). It does not read a date alone (`2024-05-17`) in a date-time field, or Unix timestamps. A BC year is negative and counted the ISO way: 44 BC is `-0043-03-15T00:00:00Z`.

On This Day shows a quote each year on its day, so a `fullDate` quote with the wrong day is worse than a `monthYear` or `year` one. When only the year is certain, say `year`.

## Source types

`sourceType` is one of these values. Leave it out when none fits.

| Value | Use for |
|---|---|
| `inPerson` | Something said aloud to the person: a child, a friend, a colleague, a teacher |
| `book` | A book, ebook or audiobook |
| `article` | An article or blog post |
| `newspaper` | A newspaper |
| `magazine` | A magazine |
| `comic` | A comic or graphic novel |
| `movie` | A film |
| `television` | A TV show |
| `documentary` | A documentary |
| `video` | An online video |
| `podcast` | A podcast episode |
| `radio` | A radio broadcast |
| `song` | Song lyrics |
| `poem` | A poem |
| `play` | A stage play |
| `speech` | A speech, keynote or conference talk |
| `lecture` | A lecture, class or course |
| `interview` | An interview |
| `website` | A web page |
| `socialMedia` | A social media post |
| `letter` | A letter or email |
| `game` | A video or board game |

## Colors

Quotes, tags and collections each have a `colorName` from the Quips palette:

`rose`, `red`, `orange`, `amber`, `yellow`, `lime`, `green`, `teal`, `cyan`, `sky`, `blue`, `indigo`, `violet`, `purple`, `magenta`, `gray`

Use `gray` sparingly: in Quips it reads as "no color chosen".

## Collection icons

A collection's `iconName` is one of these SF Symbols names:

`folder`, `books.vertical`, `text.book.closed`, `book.closed`, `doc.text`, `newspaper`, `pencil`, `checklist`, `calendar`, `target`, `flag`, `quote.bubble`, `bookmark`, `tag`, `heart`, `heart.text.square`, `star`, `sparkles`, `hands.and.sparkles`, `lightbulb`, `flame`, `bolt`, `leaf`, `figure.mind.and.body`, `figure.yoga`, `cross.case`, `sun.max`, `moon`, `drop`, `snowflake`, `mountain.2`, `person.3`, `person.2`, `figure.2.and.child.holdinghands`, `house`, `briefcase`, `graduationcap`, `dollarsign.circle`, `banknote`, `airplane`, `car`, `map`, `beach.umbrella`, `music.note`, `guitars`, `paintpalette`, `theatermasks`, `camera`, `movieclapper`, `popcorn`, `gamecontroller`, `puzzlepiece`, `fork.knife`, `cup.and.saucer`, `wineglass`, `gift`, `party.popper`, `fireworks`, `trophy`, `bird`, `pawprint`, `figure.highintensity.intervaltraining`, `soccerball`, `baseball`, `tennisball`, `volleyball`, `american.football.professional`, `basketball`, `shield.righthalf.filled`

## How Quips imports

- **Checked first.** Quips reads the whole file before changing anything. A file it can't read imports nothing.
- **Duplicates are skipped.** An entry is the same quote as one in the library when its `id` matches, or, failing that, when its text matches exactly (ignoring leading and trailing spaces). Import from File skips those, so importing a file again adds nothing new.
- **Authors and tags are reused.** A name the library already has (case and accents ignored) points at the existing author or tag. An existing tag keeps its own color. An existing author keeps what is recorded; the file only fills in a birth date, death date or bio the library doesn't have yet.
- **Collections** are matched by name the same way, and created when missing. An existing collection keeps its own color, icon and summary.
- **Lengths are capped, not refused.** Text longer than a field's limit is cut to it, and extra authors and tags beyond 5 and 8 are dropped.
- **The free plan's limit.** Without Premium, Quips refuses a file whose new quotes would take the library past 100 quotes, and imports none of it.
- **Nothing leaves the device.** The file is read on the person's iPhone, iPad or Mac, and the quotes sync through their own iCloud.

## Versions

The top-level `version` is `"1.0"` in every file Quips has written, and MUST be exactly that. `formatVersion` names the layout: 2 is the current one, adding places, date confirmation and archive attachments to 1. Quips refuses a `formatVersion` newer than it knows, and asks the person to update. New optional fields MAY appear in later versions; a reader ignores keys it doesn't know.

## Converting from other apps

- **Kindle `My Clippings.txt` or Kindle notebook exports:** one quote per highlight. The book title goes in `source`, the author in `authors`, `sourceType` is `book`, and a note the person attached goes in `notes`. The highlight's added date is when they read it, not when the words were written, so use it only for `dateAdded`, and give the quote `"datePrecision": "unknown"` unless the person wants the reading date.
- **Readwise, Goodreads, Notion, Apple Notes, spreadsheets:** map the text, author, title and note columns the same way. Carry the source's own tags into `tags` only if the person wants them.
- **Notes from a talk or course:** one quote per line the speaker said, the speaker in `authors`, the talk or course title in `source`, `speech` or `lecture` as the `sourceType`, and the day of the talk as a `fullDate`.
- **Things kids said:** the child's name in `authors`, `inPerson` as the `sourceType`, where it happened in `source` or `placeName` if the person said, and the age or occasion in `notes`. A collection such as `"Kids"` keeps them together.
