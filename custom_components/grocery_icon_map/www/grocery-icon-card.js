/**
 * Grocery Icon Card
 * ------------------
 * Custom Lovelace Card für Home Assistant.
 * Zeigt eine oder mehrere `todo`-Entitäten (z. B. Bring! und Mealie) als
 * umschaltbares Icon-Raster an. Artikel werden automatisch mit einem Symbol
 * versehen - standardmäßig per Emoji (volle Lebensmittel-Abdeckung, kein
 * Download, keine Lizenz), optional per MDI-Icon. Rein clientseitig.
 *
 * Konfiguration (im visuellen Editor oder per YAML):
 *
 * type: custom:grocery-icon-card
 * entities:                 # jede todo-Entität, egal aus welcher Integration
 *   - todo.einkaufsliste
 *   - todo.mealie_einkaufsliste
 * default_view: flat        # "flat" (Standard) oder "category"
 * icon_style: emoji         # "emoji" (Standard) oder "mdi"
 * icon_sensor: sensor.grocery_icon_map_zuordnungen   # wird sonst selbst gefunden
 *
 * Mit eigenen Namen für die Reiter (bisherige Schreibweise, gilt weiter):
 * lists:
 *   - entity: todo.einkaufsliste
 *     name: Bring
 *
 * icon_sensor (optional):
 * Wenn die begleitende "Grocery Icon Map"-Integration installiert ist, wird
 * deren Sensor-Attribut `mappings` (Label -> {icon, category}) zusätzlich zur
 * eingebauten Stichwortliste ausgewertet und hat Vorrang. Icon-Werte mit
 * "mdi:"-Präfix werden als MDI-Icon gerendert, alles andere als Emoji-Text.
 * Ältere Versionen mit reinen String-Werten (Label -> Icon) werden weiterhin
 * unterstützt. Liefert der Sensor ein Attribut `icon_style`, hat das Vorrang
 * vor der Karten-Konfiguration.
 *
 * icon_style (optional, Standard "emoji"):
 * Legt fest, welche eingebaute Stichwortliste als Fallback dient, wenn weder
 * externe Zuordnung noch etwas anderes passt: Emoji (Standard, deckt so gut
 * wie alle Lebensmittel ab) oder MDI (dort, wo es keine Emoji-Entsprechung
 * gibt oder rein MDI gewünscht ist - dann greift für unbekannte Artikel immer
 * das MDI-Fallback-Icon "mdi:cart-outline", nie ein Emoji).
 *
 * Installation:
 * 1. Diese Datei nach config/www/grocery-icon-card.js kopieren.
 * 2. In Einstellungen -> Dashboards -> Ressourcen:
 *    URL: /local/grocery-icon-card.js, Typ: JavaScript-Modul
 * 3. Karte wie oben im Dashboard einbinden.
 */

// -----------------------------------------------------------------------
// Eingebaute Stichwort-Tabelle (Deutsch, erweiterbar). Eine Zeile je Produkt:
// Stichwörter, Emoji, MDI-Icon, Kategorie. Mehrzahl ("Birnen", "Äpfel") und
// zusammengesetzte Wörter ("Kirschtomaten") erkennt matchScore() selbst, sie
// müssen hier nicht stehen. Kategorien wie in der Integration (const.py).
// -----------------------------------------------------------------------
const ICON_RULES = [
  // Milchprodukte
  { keys: ["milch", "vollmilch"], emoji: "🥛", mdi: "mdi:cup", category: "Milchprodukte" },
  { keys: ["butter", "margarine"], emoji: "🧈", mdi: "mdi:food-variant", category: "Milchprodukte" },
  { keys: ["joghurt", "yoghurt", "jogurt", "quark", "skyr"], emoji: "🥣", mdi: "mdi:bowl-mix", category: "Milchprodukte" },
  { keys: ["sahne", "schmand", "creme fraiche", "crème fraîche"], emoji: "🥛", mdi: "mdi:cup-outline", category: "Milchprodukte" },
  { keys: ["käse", "gouda", "emmentaler", "mozzarella", "parmesan", "feta"], emoji: "🧀", mdi: "mdi:cheese", category: "Milchprodukte" },
  { keys: ["ei", "eier"], emoji: "🥚", mdi: "mdi:egg", category: "Milchprodukte" },
  // Backwaren
  { keys: ["brot", "brötchen", "baguette", "toast"], emoji: "🍞", mdi: "mdi:bread-slice", category: "Backwaren" },
  { keys: ["croissant"], emoji: "🥐", mdi: "mdi:food-croissant", category: "Backwaren" },
  { keys: ["mehl", "stärke", "grieß", "haferflocken"], emoji: "🌾", mdi: "mdi:barley", category: "Backwaren" },
  { keys: ["hefe", "backpulver", "natron"], emoji: "🍞", mdi: "mdi:shaker-outline", category: "Backwaren" },
  // Obst
  { keys: ["apfel"], emoji: "🍎", mdi: "mdi:food-apple", category: "Obst" },
  { keys: ["birne"], emoji: "🍐", mdi: "mdi:fruit-pear", category: "Obst" },
  { keys: ["banane"], emoji: "🍌", mdi: "mdi:food-apple-outline", category: "Obst" },
  { keys: ["traube"], emoji: "🍇", mdi: "mdi:fruit-grapes", category: "Obst" },
  { keys: ["kirsche"], emoji: "🍒", mdi: "mdi:fruit-cherries", category: "Obst" },
  { keys: ["erdbeere"], emoji: "🍓", mdi: "mdi:food-apple-outline", category: "Obst" },
  { keys: ["beere"], emoji: "🫐", mdi: "mdi:food-apple-outline", category: "Obst" },
  { keys: ["zitrone", "limette"], emoji: "🍋", mdi: "mdi:fruit-citrus", category: "Obst" },
  { keys: ["orange", "apfelsine", "mandarine", "clementine"], emoji: "🍊", mdi: "mdi:fruit-citrus", category: "Obst" },
  { keys: ["melone"], emoji: "🍈", mdi: "mdi:fruit-watermelon", category: "Obst" },
  { keys: ["wassermelone"], emoji: "🍉", mdi: "mdi:fruit-watermelon", category: "Obst" },
  { keys: ["ananas"], emoji: "🍍", mdi: "mdi:fruit-pineapple", category: "Obst" },
  { keys: ["avocado"], emoji: "🥑", mdi: "mdi:food-apple-outline", category: "Obst" },
  { keys: ["pfirsich", "nektarine", "aprikose"], emoji: "🍑", mdi: "mdi:food-apple-outline", category: "Obst" },
  { keys: ["mango"], emoji: "🥭", mdi: "mdi:food-apple-outline", category: "Obst" },
  { keys: ["kiwi"], emoji: "🥝", mdi: "mdi:food-apple-outline", category: "Obst" },
  // Gemüse
  { keys: ["kartoffel"], emoji: "🥔", mdi: "mdi:sack-outline", category: "Gemüse" },
  { keys: ["süßkartoffel"], emoji: "🍠", mdi: "mdi:sack-outline", category: "Gemüse" },
  { keys: ["karotte", "möhre"], emoji: "🥕", mdi: "mdi:carrot", category: "Gemüse" },
  { keys: ["zwiebel", "schalotte"], emoji: "🧅", mdi: "mdi:circle-outline", category: "Gemüse" },
  { keys: ["knoblauch"], emoji: "🧄", mdi: "mdi:circle-outline", category: "Gemüse" },
  { keys: ["tomate"], emoji: "🍅", mdi: "mdi:food-apple-outline", category: "Gemüse" },
  { keys: ["salat", "rucola", "spinat", "mangold", "lauch", "porree", "kohl", "wirsing"], emoji: "🥬", mdi: "mdi:leaf", category: "Gemüse" },
  { keys: ["brokkoli", "broccoli", "blumenkohl", "rosenkohl"], emoji: "🥦", mdi: "mdi:sprout", category: "Gemüse" },
  { keys: ["paprika"], emoji: "🫑", mdi: "mdi:chili-mild", category: "Gemüse" },
  { keys: ["chili", "peperoni"], emoji: "🌶️", mdi: "mdi:chili-hot", category: "Gemüse" },
  { keys: ["gurke", "zucchini"], emoji: "🥒", mdi: "mdi:food-apple-outline", category: "Gemüse" },
  { keys: ["aubergine"], emoji: "🍆", mdi: "mdi:food-apple-outline", category: "Gemüse" },
  { keys: ["mais"], emoji: "🌽", mdi: "mdi:corn", category: "Gemüse" },
  { keys: ["kürbis", "butternut"], emoji: "🎃", mdi: "mdi:food-apple-outline", category: "Gemüse" },
  { keys: ["pilz", "champignon"], emoji: "🍄", mdi: "mdi:mushroom", category: "Gemüse" },
  { keys: ["ingwer"], emoji: "🫚", mdi: "mdi:sprout", category: "Gemüse" },
  { keys: ["petersilie", "basilikum", "schnittlauch", "koriander", "kräuter", "rosmarin", "thymian", "oregano", "dill", "minze"], emoji: "🌿", mdi: "mdi:leaf", category: "Gewürze & Öle" },
  // Fleisch, Fisch, pflanzliches Eiweiß
  { keys: ["hähnchen", "huhn", "geflügel", "pute"], emoji: "🍗", mdi: "mdi:food-drumstick", category: "Fleisch & Wurst" },
  { keys: ["fleisch", "hackfleisch", "gehacktes", "rind", "schwein", "steak", "schnitzel"], emoji: "🥩", mdi: "mdi:food-steak", category: "Fleisch & Wurst" },
  { keys: ["speck", "bacon"], emoji: "🥓", mdi: "mdi:food-steak", category: "Fleisch & Wurst" },
  { keys: ["wurst", "würstchen", "salami", "schinken"], emoji: "🌭", mdi: "mdi:sausage", category: "Fleisch & Wurst" },
  { keys: ["fisch", "lachs", "forelle"], emoji: "🐟", mdi: "mdi:fish", category: "Fisch" },
  { keys: ["garnele", "shrimp"], emoji: "🦐", mdi: "mdi:fish", category: "Fisch" },
  { keys: ["tofu"], emoji: "🧊", mdi: "mdi:cube-outline", category: "Trockenwaren & Konserven" },
  // Getränke
  { keys: ["wasser", "sprudel"], emoji: "💧", mdi: "mdi:cup-water", category: "Getränke" },
  { keys: ["saft", "schorle"], emoji: "🧃", mdi: "mdi:cup", category: "Getränke" },
  { keys: ["cola", "limo", "limonade"], emoji: "🥤", mdi: "mdi:bottle-soda", category: "Getränke" },
  { keys: ["kaffee", "espresso"], emoji: "☕", mdi: "mdi:coffee", category: "Getränke" },
  { keys: ["tee"], emoji: "🍵", mdi: "mdi:tea", category: "Getränke" },
  { keys: ["bier"], emoji: "🍺", mdi: "mdi:beer", category: "Getränke" },
  { keys: ["wein"], emoji: "🍷", mdi: "mdi:bottle-wine", category: "Getränke" },
  { keys: ["sekt", "prosecco"], emoji: "🍾", mdi: "mdi:bottle-wine", category: "Getränke" },
  // Trockenwaren & Konserven
  { keys: ["nudel", "pasta", "spaghetti", "penne", "lasagne"], emoji: "🍝", mdi: "mdi:pasta", category: "Trockenwaren & Konserven" },
  { keys: ["reis"], emoji: "🍚", mdi: "mdi:rice", category: "Trockenwaren & Konserven" },
  { keys: ["müsli", "cornflakes"], emoji: "🥣", mdi: "mdi:bowl-mix", category: "Trockenwaren & Konserven" },
  { keys: ["linse", "bohne", "erbse"], emoji: "🫘", mdi: "mdi:seed", category: "Trockenwaren & Konserven" },
  { keys: ["nuss", "mandel", "cashew"], emoji: "🥜", mdi: "mdi:peanut", category: "Trockenwaren & Konserven" },
  { keys: ["suppe", "brühe"], emoji: "🍲", mdi: "mdi:pot-steam", category: "Trockenwaren & Konserven" },
  { keys: ["soße", "sauce", "ketchup", "senf", "mayonnaise", "mayo", "pesto"], emoji: "🥫", mdi: "mdi:bottle-tonic", category: "Trockenwaren & Konserven" },
  { keys: ["pizza"], emoji: "🍕", mdi: "mdi:pizza", category: "Trockenwaren & Konserven" },
  // Gewürze & Öle
  { keys: ["zucker"], emoji: "🧊", mdi: "mdi:cube-outline", category: "Gewürze & Öle" },
  { keys: ["salz", "pfeffer", "gewürz", "zimt", "curry", "kümmel", "muskat"], emoji: "🧂", mdi: "mdi:shaker-outline", category: "Gewürze & Öle" },
  { keys: ["öl"], emoji: "🫒", mdi: "mdi:oil", category: "Gewürze & Öle" },
  { keys: ["essig"], emoji: "🫙", mdi: "mdi:bottle-tonic", category: "Gewürze & Öle" },
  // Süßes & Snacks
  { keys: ["schokolade", "schoko"], emoji: "🍫", mdi: "mdi:candy-outline", category: "Süßes & Snacks" },
  { keys: ["keks", "cookie"], emoji: "🍪", mdi: "mdi:cookie", category: "Süßes & Snacks" },
  { keys: ["kuchen", "torte"], emoji: "🍰", mdi: "mdi:cupcake", category: "Süßes & Snacks" },
  { keys: ["eis"], emoji: "🍨", mdi: "mdi:ice-cream", category: "Süßes & Snacks" },
  { keys: ["marmelade", "honig", "konfitüre"], emoji: "🍯", mdi: "mdi:beehive-outline", category: "Süßes & Snacks" },
  { keys: ["chips"], emoji: "🥔", mdi: "mdi:food-variant", category: "Süßes & Snacks" },
  { keys: ["gummibärchen", "bonbon"], emoji: "🍬", mdi: "mdi:candy", category: "Süßes & Snacks" },
  // Tier, Drogerie, Haushalt
  { keys: ["katzenfutter", "hundefutter", "tierfutter", "katzenstreu"], emoji: "🐾", mdi: "mdi:dog-side", category: "Tierbedarf" },
  { keys: ["toilettenpapier", "klopapier", "küchenrolle", "taschentuch", "taschentücher"], emoji: "🧻", mdi: "mdi:paper-roll", category: "Drogerie & Hygiene" },
  { keys: ["zahnpasta", "zahnbürste"], emoji: "🪥", mdi: "mdi:tooth", category: "Drogerie & Hygiene" },
  { keys: ["seife", "duschgel", "shampoo"], emoji: "🧼", mdi: "mdi:hand-wash", category: "Drogerie & Hygiene" },
  { keys: ["spülmittel", "putzmittel", "reiniger", "schwamm"], emoji: "🧽", mdi: "mdi:spray-bottle", category: "Reinigung & Haushalt" },
  { keys: ["waschmittel"], emoji: "🧴", mdi: "mdi:washing-machine", category: "Reinigung & Haushalt" },
  { keys: ["müllbeutel", "müllsack"], emoji: "🗑️", mdi: "mdi:trash-can", category: "Reinigung & Haushalt" },
];

const DEFAULT_ICON_BY_STYLE = { emoji: "🛒", mdi: "mdi:cart-outline" };
const DEFAULT_CATEGORY = "Sonstiges";
const DEFAULT_ICON_SENSOR = "sensor.grocery_icon_map_zuordnungen";

// Bits aus TodoListEntityFeature (HA Core, components/todo/const.py)
const TODO_CREATE = 1;
const TODO_DELETE = 2;
const TODO_UPDATE = 4;
const TODO_SET_DESCRIPTION = 64;

/** Rendert einen Icon-/Emoji-Wert in ein DOM-Element. */
function renderIcon(value) {
  if (value && value.startsWith("mdi:")) {
    const el = document.createElement("ha-icon");
    el.setAttribute("icon", value);
    return el;
  }
  const el = document.createElement("span");
  el.className = "gic-emoji";
  el.textContent = value;
  return el;
}

// Zahl am Anfang: "2", "1,5", "1/2", "1 1/2", "½", "2-3", "¹/₂" (Mealie)
const NUMBER = "[\\d¼½¾⅓⅔⅛⅜⅝⅞¹²³⁴-⁹₀-₉](?:[\\d\\s.,/⁄–¼½¾⅓⅔⅛⅜⅝⅞¹²³⁴-⁹₀-₉-]*[\\d¼½¾⅓⅔⅛⅜⅝⅞¹²³⁴-⁹₀-₉])?";
const UNITS =
  "kilogramm|gramm|kg|mg|g|milliliter|liter|ml|cl|dl|l|esslöffel|teelöffel|essl|teel|el|tl|" +
  "prisen?|päckchen|packungen|packung|pakete?|pack|pck|pkg|pkt|dosen?|flaschen?|gläser|glas|becher|" +
  "tüten?|beutel|netze?|bund|bd|zehen?|scheiben?|stücke?|stück|stk|st|stangen?|zweige?|blätter|blatt|" +
  "tassen?|kisten?|kästen|kasten|rollen?|tafeln?|tuben?|würfel|handvoll|köpfe|kopf|knollen?|cups?|" +
  "tablespoons?|teaspoons?|tbsp|tsp|ounces?|oz|pounds?|lbs?";
const AMOUNT_RE = new RegExp(`^\\s*(${NUMBER}(?:\\s*[x×](?=\\s)|\\s*(?:${UNITS})\\.?(?=\\s)|(?=\\s)))\\s+(\\S.*)$`, "iu");

/** Trennt die Menge vom Namen: "200 g Mehl" -> {amount: "200 g", name: "Mehl"}. */
function splitAmount(summary) {
  const text = (summary || "").trim();
  const m = AMOUNT_RE.exec(text);
  return m ? { amount: m[1].trim(), name: m[2].trim() } : { amount: "", name: text };
}

/** Kleinschreibung mit einheitlichen Umlauten ("Öl" = "Oel"). */
function canon(text) {
  return (text || "")
    .toLowerCase()
    .normalize("NFC")
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss");
}

/** Wie canon(), aber ohne Umlaut - für die Mehrzahl ("Äpfel" -> "apfel"). */
function unumlaut(text) {
  return canon((text || "").toLowerCase().normalize("NFC").replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u"));
}

const PLURAL_RE = /^(?:e|n|en|er|s|se|nen)?$/;

/**
 * Bewertet, wie gut ein Stichwort zu einem Wort passt (0 = gar nicht).
 * Ganzes Wort > Grundwort am Ende ("Kirschtomaten") > Wortanfang
 * ("Hähnchenbrust"). Mitten im Wort zählt nicht, sonst wird "Seife" zum Ei.
 */
function wordScore(word, key) {
  if (word.startsWith(key) && PLURAL_RE.test(word.slice(key.length))) return 100;
  // "ei" steckt am Ende zu vieler Wörter (Brei, Bäckerei) - nur ganzes Wort.
  if (key !== "ei") {
    const pos = word.lastIndexOf(key);
    const minPrefix = key.length <= 3 ? 3 : 2;
    if (pos >= minPrefix && PLURAL_RE.test(word.slice(pos + key.length))) return 80;
  }
  if (key.length >= 4 && word.startsWith(key)) return 30;
  return 0;
}

/** Bestes Ergebnis eines Stichworts gegen alle Wörter eines Textes. */
function matchScore(text, rawKey) {
  const forms = [[canon(text), canon(rawKey).trim()]];
  // Umlautfrei nur ab 4 Buchstaben, sonst würde "Alkohol" zu Öl.
  if (rawKey.trim().length >= 4) forms.push([unumlaut(text), unumlaut(rawKey).trim()]);
  let best = 0;
  for (const [t, key] of forms) {
    if (!key) continue;
    const words = t.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    const keyWords = key.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    if (keyWords.length > 1) {
      if (` ${words.join(" ")} `.includes(` ${keyWords.join(" ")} `)) best = Math.max(best, 110);
      continue;
    }
    words.forEach((word, i) => {
      const score = wordScore(word, keyWords[0] || key);
      // Kleiner Bonus fürs letzte Wort: "Orangen Saft" ist Saft.
      if (score) best = Math.max(best, score + (i === words.length - 1 ? 3 : 0));
    });
  }
  return best && best + Math.min(rawKey.trim().length, 20) / 2;
}


/** Zusätze nach Komma, Klammer oder "mit/in/für ..." zählen erst im zweiten Anlauf. */
function mainPart(name) {
  return name.split(/[,;(]|\s(?:mit|ohne|für|zum|zur|in|aus|von|oder)\s/i)[0].trim() || name;
}

function findBest(text, externalMappings) {
  let best = null;
  const consider = (score, hit) => {
    if (score && (!best || score > best.score)) best = { score, ...hit };
  };
  for (const [label, value] of Object.entries(externalMappings || {})) {
    const score = matchScore(text, label);
    // Eigene Zuordnungen gehen bei ähnlicher Güte vor.
    consider(score && score + 15, { label, value });
  }
  for (const rule of ICON_RULES) {
    for (const key of rule.keys) consider(matchScore(text, key), { label: key, rule });
  }
  return best;
}

/**
 * Ermittelt Icon, Kategorie, Label und Menge für einen Listeneintrag.
 * Verglichen wird ohne Menge ("2 TL Zimt" -> "Zimt"). Eigene Zuordnungen
 * (Grocery-Icon-Map-Integration) haben Vorrang vor der eingebauten Tabelle.
 */
function resolveItem(summary, externalMappings, style) {
  const { amount, name } = splitAmount(summary);
  const best = findBest(mainPart(name), externalMappings) || findBest(name, externalMappings);
  const fallback = {
    icon: DEFAULT_ICON_BY_STYLE[style] || DEFAULT_ICON_BY_STYLE.emoji,
    category: DEFAULT_CATEGORY,
    label: name,
    name,
    amount,
  };
  if (!best) return fallback;

  const { label } = best;
  let { value } = best;
  if (best.rule) {
    // Hat der Nutzer dasselbe Produkt selbst zugeordnet ("Milch"), gilt sein
    // Eintrag auch für die übrigen Stichwörter der Zeile ("Vollmilch").
    const keys = new Set(best.rule.keys.map(canon));
    const own = Object.entries(externalMappings || {}).find(([l]) => keys.has(canon(l).trim()));
    // Label bleibt das erkannte Stichwort: Wer "Zimt" bearbeitet, soll eine
    // neue Zuordnung anlegen und nicht seine für "Salz" umbenennen.
    if (!own) {
      return { ...fallback, icon: best.rule[style] || best.rule.emoji, category: best.rule.category, label };
    }
    value = own[1];
  }
  // Abwärtskompatibel: ältere Versionen speicherten nur einen Icon-String.
  if (typeof value === "string") return { ...fallback, icon: value, category: label, label };
  return { ...fallback, icon: value.icon, category: value.category || label, label };
}

// -----------------------------------------------------------------------
// Custom Element
// -----------------------------------------------------------------------
class GroceryIconCard extends HTMLElement {
  static getStubConfig(hass, entities) {
    const all = entities || Object.keys((hass && hass.states) || {});
    const first = all.find((id) => id.startsWith("todo."));
    return { title: "Einkaufsliste", entities: first ? [first] : [] };
  }

  /** Visueller Editor aus HA-Bordmitteln (ha-form). */
  static getConfigForm() {
    const labels = {
      title: "Titel",
      entities: "Einkaufslisten",
      default_view: "Startansicht",
      icon_style: "Icon-Stil (ohne Integration)",
      icon_sensor: "Sensor mit eigenen Zuordnungen (optional)",
    };
    const select = (options) => ({ select: { mode: "dropdown", options } });
    return {
      schema: [
        { name: "title", selector: { text: {} } },
        {
          name: "entities",
          required: true,
          selector: { entity: { multiple: true, filter: { domain: "todo" } } },
        },
        {
          name: "default_view",
          selector: select([
            { value: "flat", label: "Flach" },
            { value: "category", label: "Nach Kategorie" },
          ]),
        },
        {
          name: "icon_style",
          selector: select([
            { value: "emoji", label: "Emoji" },
            { value: "mdi", label: "MDI-Icons" },
          ]),
        },
        { name: "icon_sensor", selector: { entity: { filter: { integration: "grocery_icon_map" } } } },
      ],
      computeLabel: (field) => labels[field.name] || field.name,
      assertConfig: (config) => {
        // Eigene Reiter-Namen kennt der Editor nicht - dann YAML anbieten.
        if (config.lists) throw new Error("Karten mit 'lists' bitte per YAML bearbeiten");
      },
    };
  }

  setConfig(config) {
    const lists = [...(config.lists || []), ...(config.entities || [])].map((l) =>
      typeof l === "string" ? { entity: l } : l
    );
    if (!lists.length || lists.some((l) => !l || !l.entity)) {
      throw new Error("grocery-icon-card: bitte mindestens eine Liste unter 'entities' angeben");
    }
    this._config = { ...config, lists };
    this._activeIndex = 0;
    this._items = [];
    this._loading = true;
    this._error = null;
    clearTimeout(this._undoTimer);

    // Ansicht (flach/Kategorie) je Karte im Browser merken, damit sie nicht
    // bei jedem Neuladen (z.B. nach einem Update/Release) auf den
    // Config-Standard zurückspringt. Schlüssel anhand der konfigurierten
    // Listen, damit mehrere Karten mit unterschiedlichen Listen getrennte
    // Einstellungen behalten.
    this._viewStorageKey = "gic-view:" + lists.map((l) => l.entity).join(",");
    const stored = this._readStoredView();
    this._groupByCategory = stored !== null ? stored : config.default_view === "category";

    this._buildDom();
    this._subscribe();
  }

  connectedCallback() {
    this._subscribe();
  }

  disconnectedCallback() {
    this._unsubscribe();
  }

  _readStoredView() {
    try {
      const raw = window.localStorage.getItem(this._viewStorageKey);
      if (raw === null) return null;
      return raw === "category";
    } catch (e) {
      return null; // z.B. localStorage blockiert - dann einfach Config-Default nutzen
    }
  }

  _writeStoredView() {
    try {
      window.localStorage.setItem(this._viewStorageKey, this._groupByCategory ? "category" : "flat");
    } catch (e) {
      // localStorage nicht verfügbar - Ansicht bleibt dann nur für die
      // aktuelle Sitzung gemerkt, kein harter Fehler.
    }
  }

  set hass(hass) {
    const old = this._hass;
    this._hass = hass;
    if (!this._config) return;
    if (!old) this._updateTabNames();

    // Zustandsobjekte sind in HA unveränderlich, ein Vergleich der Referenz
    // reicht. set hass() läuft bei jeder Zustandsänderung im ganzen Haus.
    const sensor = this._iconSensorId();
    if (old && sensor && old.states[sensor] !== hass.states[sensor]) this._renderItems();

    const entity = this._activeEntity();
    const offline = (h) => !h.states[entity] || h.states[entity].state === "unavailable";
    if (!old) {
      this._updateAddRow();
      this._subscribe();
    } else if (old.states[entity] !== hass.states[entity]) {
      this._updateTabNames();
      this._updateAddRow();
      if (offline(old) !== offline(hass)) this._subscribe();
    }
  }

  _activeEntity() {
    return this._config.lists[this._activeIndex].entity;
  }

  _supports(feature) {
    const state = this._hass && this._hass.states[this._activeEntity()];
    return !!state && !!((state.attributes.supported_features || 0) & feature);
  }

  _iconSensorId() {
    if (this._config.icon_sensor) return this._config.icon_sensor;
    return this._hass && this._hass.states[DEFAULT_ICON_SENSOR] ? DEFAULT_ICON_SENSOR : null;
  }

  _updateTabNames() {
    this._config.lists.forEach((list, idx) => {
      const state = this._hass && this._hass.states[list.entity];
      this._tabsEl.children[idx].textContent =
        list.name || (state && state.attributes.friendly_name) || list.entity;
    });
  }

  /** Blendet aus, was die Liste nicht kann (z. B. Notizen bei Mealie). */
  _updateAddRow() {
    this._addRowEl.style.display = this._supports(TODO_CREATE) ? "" : "none";
    const notes = this._supports(TODO_SET_DESCRIPTION);
    this._noteToggleEl.style.display = notes ? "" : "none";
    if (!notes) {
      this._noteInputEl.value = "";
      this._noteInputEl.style.display = "none";
      this._noteToggleEl.classList.remove("active");
    }
  }

  getCardSize() {
    return 4;
  }

  _iconStyle() {
    const entityId = this._iconSensorId();
    if (entityId && this._hass) {
      const state = this._hass.states[entityId];
      if (state && state.attributes.icon_style) return state.attributes.icon_style;
    }
    return this._config.icon_style === "mdi" ? "mdi" : "emoji";
  }

  _buildDom() {
    this.innerHTML = "";
    const card = document.createElement("ha-card");
    card.header = this._config.title || "Einkaufsliste";

    const tabs = document.createElement("div");
    tabs.className = "gic-tabs";
    this._config.lists.forEach((list, idx) => {
      const btn = document.createElement("button");
      btn.className = "gic-tab" + (idx === this._activeIndex ? " active" : "");
      btn.type = "button";
      btn.textContent = list.name || list.entity;
      btn.addEventListener("click", () => {
        this._activeIndex = idx;
        this._items = [];
        this._loading = true;
        this._hideToast();
        this._updateAddRow();
        this._subscribe();
      });
      tabs.appendChild(btn);
    });

    // Umschalter Flach / Nach Kategorie
    const viewToggle = document.createElement("button");
    viewToggle.className = "gic-view-toggle" + (this._groupByCategory ? " active" : "");
    viewToggle.textContent = this._groupByCategory ? "Liste (flach)" : "Nach Kategorie";
    viewToggle.addEventListener("click", () => {
      this._groupByCategory = !this._groupByCategory;
      this._writeStoredView();
      viewToggle.classList.toggle("active", this._groupByCategory);
      viewToggle.textContent = this._groupByCategory ? "Liste (flach)" : "Nach Kategorie";
      this._renderItems();
    });
    tabs.appendChild(viewToggle);

    const addRow = document.createElement("div");
    addRow.className = "gic-add-row";
    const input = document.createElement("input");
    input.type = "text";
    input.placeholder = "Artikel hinzufügen …";
    input.className = "gic-input";

    // Notiz-Feld (z.B. "Type 550" bei Mehl) ist standardmäßig ausgeblendet,
    // per Schalter dazuschaltbar - deckt den Normalfall (nur Artikelname)
    // ab, ohne die Zeile immer mit zwei Feldern zu überladen.
    const noteToggle = document.createElement("button");
    noteToggle.className = "gic-note-toggle";
    noteToggle.title = "Notiz hinzufügen";
    noteToggle.textContent = "📝";
    const noteInput = document.createElement("input");
    noteInput.type = "text";
    noteInput.placeholder = "Notiz (optional) …";
    noteInput.className = "gic-input gic-note-input";
    noteInput.style.display = "none";
    noteToggle.addEventListener("click", () => {
      const showing = noteInput.style.display !== "none";
      noteInput.style.display = showing ? "none" : "block";
      noteToggle.classList.toggle("active", !showing);
      if (!showing) noteInput.focus();
    });

    const addKeyHandler = (e) => {
      if (e.key === "Enter") this._addItem(input, noteInput, noteToggle);
    };
    input.addEventListener("keydown", addKeyHandler);
    noteInput.addEventListener("keydown", addKeyHandler);

    const addBtn = document.createElement("button");
    addBtn.className = "gic-add-btn";
    addBtn.textContent = "+";
    addBtn.addEventListener("click", () => this._addItem(input, noteInput, noteToggle));

    const addMainRow = document.createElement("div");
    addMainRow.className = "gic-add-main-row";
    addMainRow.appendChild(input);
    addMainRow.appendChild(noteToggle);
    addMainRow.appendChild(addBtn);
    addRow.appendChild(addMainRow);
    addRow.appendChild(noteInput);

    const container = document.createElement("div");
    container.className = "gic-container";

    const style = document.createElement("style");
    style.textContent = `
      ha-card { position: relative; }
      .gic-tabs { display:flex; gap:8px; padding:0 16px 8px; flex-wrap:wrap; align-items:center; }
      .gic-tab, .gic-view-toggle { border:none; border-radius:16px; padding:6px 14px; background:var(--secondary-background-color);
                 color:var(--primary-text-color); cursor:pointer; font-size:0.9em; }
      .gic-tab.active, .gic-view-toggle.active { background:var(--primary-color); color:var(--text-primary-color, #fff); }
      .gic-view-toggle { margin-left:auto; }
      .gic-add-row { display:flex; flex-direction:column; gap:6px; padding:0 16px 12px; }
      .gic-add-main-row { display:flex; gap:8px; }
      .gic-input { flex:1; padding:8px 10px; border-radius:8px; border:1px solid var(--divider-color);
                   background:var(--card-background-color); color:var(--primary-text-color); }
      .gic-note-input { font-size:0.9em; }
      .gic-note-toggle { border:none; border-radius:8px; padding:0 10px; background:var(--secondary-background-color);
                          font-size:1.1em; cursor:pointer; flex-shrink:0; }
      .gic-note-toggle.active { background:var(--primary-color); }
      .gic-add-btn { border:none; border-radius:8px; padding:0 16px; background:var(--primary-color);
                     color:var(--text-primary-color, #fff); font-size:1.2em; cursor:pointer; flex-shrink:0; }
      .gic-category { padding:0 16px; margin-bottom:8px; }
      .gic-category h3 { font-size:0.85em; color:var(--secondary-text-color); margin:0 0 8px; text-transform:uppercase; letter-spacing:0.04em; }
      .gic-grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(84px,1fr)); gap:10px; padding:0 16px 16px; }
      .gic-item { display:flex; flex-direction:column; align-items:center; gap:4px; cursor:pointer;
                  padding:8px 4px; border-radius:12px; background:var(--secondary-background-color); text-align:center; }
      .gic-item.done { opacity:0.45; }
      .gic-item ha-icon { --mdc-icon-size:28px; color:var(--primary-color); }
      .gic-item .gic-emoji { font-size:28px; line-height:1; }
      .gic-item span:not(.gic-emoji) { font-size:0.78em; color:var(--primary-text-color); word-break:break-word; }
      .gic-item .gic-note { font-size:0.68em; color:var(--secondary-text-color); font-style:italic; }
      .gic-item:focus-visible { outline:2px solid var(--primary-color); }
      .gic-item { touch-action:manipulation; user-select:none; -webkit-user-select:none; -webkit-touch-callout:none; }
      .gic-toast { position:sticky; bottom:8px; margin:0 16px 12px; padding:8px 12px; border-radius:8px; display:flex;
                   align-items:center; justify-content:space-between; gap:8px; font-size:0.9em;
                   background:var(--primary-text-color); color:var(--card-background-color); }
      .gic-toast button { border:none; background:none; color:inherit; font-weight:bold; padding:8px; cursor:pointer; }
      .gic-empty { padding:16px; text-align:center; color:var(--secondary-text-color); }
      .gic-overlay { position:absolute; inset:0; background:rgba(0,0,0,0.5); display:flex;
                     align-items:center; justify-content:center; z-index:10; border-radius:inherit; }
      .gic-dialog { background:var(--card-background-color); border-radius:12px; padding:16px;
                    width:min(320px, 90%); box-shadow:0 4px 16px rgba(0,0,0,0.3); }
      .gic-dialog h3 { margin:0 0 12px; color:var(--primary-text-color); font-size:1.1em; }
      .gic-dialog-field { display:flex; flex-direction:column; gap:4px; margin-bottom:10px; }
      .gic-dialog-field label { font-size:0.8em; color:var(--secondary-text-color); }
      .gic-dialog-field input { padding:8px 10px; border-radius:8px; border:1px solid var(--divider-color);
                                 background:var(--secondary-background-color); color:var(--primary-text-color); }
      .gic-dialog-select { padding:8px 10px; border-radius:8px; border:1px solid var(--divider-color);
                            background:var(--secondary-background-color); color:var(--primary-text-color); }
      .gic-dialog-actions { display:flex; justify-content:flex-end; gap:8px; margin-top:8px; flex-wrap:wrap; }
      .gic-dialog-btn { border:none; border-radius:8px; padding:8px 14px; cursor:pointer; font-size:0.9em;
                         background:var(--secondary-background-color); color:var(--primary-text-color); }
      .gic-dialog-save { background:var(--primary-color); color:var(--text-primary-color, #fff); }
      .gic-dialog-delete { background:var(--error-color, #b71c1c); color:#fff; margin-right:auto; }
    `;

    card.appendChild(style);
    card.appendChild(tabs);
    card.appendChild(addRow);
    card.appendChild(container);
    this.appendChild(card);

    this._tabsEl = tabs;
    this._containerEl = container;
    this._addRowEl = addRow;
    this._noteToggleEl = noteToggle;
    this._noteInputEl = noteInput;
    this._cardEl = card;
    this._toastEl = null;
    this._updateTabNames();
    this._updateAddRow();
  }

  _externalMappings() {
    const entityId = this._iconSensorId();
    if (!entityId || !this._hass) return null;
    const state = this._hass.states[entityId];
    if (!state) return null;
    return state.attributes.mappings || null;
  }

  /**
   * Abonniert die aktive Liste. HA schickt sofort den Stand und danach jede
   * Änderung, egal ob per Sprache, am anderen Handy oder in Mealie.
   */
  async _subscribe() {
    this._unsubscribe();
    if (!this._hass || !this._config || !this.isConnected) return;
    Array.from(this._tabsEl.children).forEach((btn, idx) => {
      if (idx < this._config.lists.length) btn.classList.toggle("active", idx === this._activeIndex);
    });
    const entity = this._activeEntity();
    const token = (this._subToken = {});
    try {
      const unsub = await this._hass.connection.subscribeMessage(
        (msg) => {
          if (this._subToken !== token) return;
          this._loading = false;
          this._error = null;
          this._items = (msg.items || []).filter((i) => i.status !== "completed");
          this._renderItems();
        },
        { type: "todo/item/subscribe", entity_id: entity }
      );
      // Inzwischen Reiter gewechselt oder Karte entfernt: gleich wieder abmelden.
      if (this._subToken === token) this._unsub = unsub;
      else this._safeUnsub(unsub);
    } catch (e) {
      if (this._subToken !== token) return;
      this._loading = false;
      this._items = [];
      this._error = `Liste ${entity} ist nicht erreichbar`;
      this._renderItems();
    }
  }

  _unsubscribe() {
    this._subToken = null;
    if (this._unsub) this._safeUnsub(this._unsub);
    this._unsub = null;
  }

  _safeUnsub(unsub) {
    // Schlägt fehl, wenn die Verbindung schon weg ist - dann ist nichts zu tun.
    Promise.resolve()
      .then(unsub)
      .catch(() => {});
  }

  /** Führt einen Dienstaufruf aus und zeigt Fehler in der Karte an. */
  async _call(domain, service, data) {
    try {
      await this._hass.callService(domain, service, data);
      return true;
    } catch (e) {
      this._showToast(`Fehlgeschlagen: ${(e && e.message) || "unbekannter Fehler"}`);
      return false;
    }
  }

  _showToast(text, actionText, action) {
    this._hideToast();
    const toast = document.createElement("div");
    toast.className = "gic-toast";
    toast.setAttribute("role", "status");
    const label = document.createElement("span");
    label.textContent = text;
    toast.appendChild(label);
    if (action) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = actionText;
      btn.addEventListener("click", () => {
        this._hideToast();
        action();
      });
      toast.appendChild(btn);
    }
    this._cardEl.appendChild(toast);
    this._toastEl = toast;
    this._undoTimer = setTimeout(() => this._hideToast(), 6000);
  }

  _hideToast() {
    clearTimeout(this._undoTimer);
    if (this._toastEl) this._toastEl.remove();
    this._toastEl = null;
  }

  _makeTile(item) {
    const resolved = resolveItem(item.summary, this._externalMappings(), this._iconStyle());
    const tile = document.createElement("div");
    tile.className = "gic-item";
    tile.appendChild(renderIcon(resolved.icon));
    const label = document.createElement("span");
    label.textContent = resolved.name;
    tile.appendChild(label);
    if (resolved.amount) {
      const amount = document.createElement("span");
      amount.className = "gic-note gic-amount";
      amount.textContent = resolved.amount;
      tile.appendChild(amount);
    }
    if (item.description) {
      const note = document.createElement("span");
      note.className = "gic-note";
      note.textContent = item.description;
      tile.appendChild(note);
    }

    // Kurzer Tap = abhaken, langes Klicken/Halten (~500ms) = Icon-Zuordnung
    // bearbeiten. Nur ein Listener-Paar (Pointer-Events), kein separates
    // "click", um Doppelauslösung zu vermeiden.
    let pressTimer = null;
    let longPressFired = false;
    let pressed = false;
    tile.tabIndex = 0;
    tile.setAttribute("role", "button");
    tile.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      this._toggleItem(item, resolved.name);
    });
    tile.addEventListener("contextmenu", (e) => e.preventDefault());
    tile.addEventListener("pointerdown", (e) => {
      if (e.button) return;
      pressed = true;
      longPressFired = false;
      pressTimer = setTimeout(() => {
        longPressFired = true;
        this._openEditDialog(resolved);
      }, 500);
    });
    const cancelPress = () => {
      pressed = false;
      if (pressTimer) clearTimeout(pressTimer);
    };
    tile.addEventListener("pointerup", () => {
      const tapped = pressed && !longPressFired;
      cancelPress();
      if (tapped) this._toggleItem(item, resolved.name);
    });
    tile.addEventListener("pointerleave", cancelPress);
    tile.addEventListener("pointercancel", cancelPress);

    return { tile, category: resolved.category };
  }

  /**
   * Öffnet ein kleines Formular (Label/Icon/Kategorie), identisch zu "Zuordnung
   * hinzufügen" der Integration, vorbefüllt mit dem aktuell greifenden Wert.
   * Setzt icon_sensor voraus - ohne Integration gibt es nichts zu speichern.
   */
  _openEditDialog(resolved) {
    if (!this._iconSensorId()) {
      alert(
        "Bearbeiten braucht die Grocery-Icon-Map-Integration."
      );
      return;
    }

    const overlay = document.createElement("div");
    overlay.className = "gic-overlay";

    const box = document.createElement("div");
    box.className = "gic-dialog";

    const title = document.createElement("h3");
    title.textContent = "Zuordnung bearbeiten";
    box.appendChild(title);

    const labelInput = this._dialogField(box, "Label", resolved.label);
    const iconInput = this._dialogField(box, "Icon (mdi:... oder Emoji)", resolved.icon);
    const getCategory = this._categoryField(box, resolved.category);

    // Für Rename-Erkennung: das ursprüngliche Label und ob es tatsächlich als
    // eigene externe Zuordnung existierte (nicht nur über die eingebaute
    // Stichwortliste oder den reinen Artikeltext als Fallback aufgelöst).
    const originalLabel = resolved.label;
    const hadExistingMapping = Object.prototype.hasOwnProperty.call(
      this._externalMappings() || {},
      originalLabel
    );

    const actions = document.createElement("div");
    actions.className = "gic-dialog-actions";

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "gic-dialog-btn gic-dialog-delete";
    deleteBtn.textContent = "Entfernen";
    deleteBtn.addEventListener("click", async () => {
      // Immer das ursprüngliche Label löschen, nicht den ggf. inzwischen
      // editierten Feldinhalt - sonst würde bei getippten Änderungen ein nie
      // existierendes Label "gelöscht" (No-op) statt der echten Zuordnung.
      const ok = await this._call("grocery_icon_map", "remove_mapping", { label: originalLabel });
      if (ok) this._closeDialog(overlay);
    });

    const cancelBtn = document.createElement("button");
    cancelBtn.className = "gic-dialog-btn";
    cancelBtn.textContent = "Abbrechen";
    cancelBtn.addEventListener("click", () => this._closeDialog(overlay));

    const saveBtn = document.createElement("button");
    saveBtn.className = "gic-dialog-btn gic-dialog-save";
    saveBtn.textContent = "Speichern";
    saveBtn.addEventListener("click", async () => {
      const label = labelInput.value.trim();
      const icon = iconInput.value.trim();
      if (!label || !icon) return;
      // Label wurde umbenannt: alte Zuordnung zuerst entfernen, sonst bleibt
      // sie parallel bestehen und kann die neue durch das Scoring weiterhin
      // ausstechen ("Rename" hatte dadurch scheinbar keine Wirkung).
      if (hadExistingMapping && label !== originalLabel) {
        await this._call("grocery_icon_map", "remove_mapping", { label: originalLabel });
      }
      const ok = await this._call("grocery_icon_map", "set_mapping", {
        label,
        icon,
        category: getCategory() || "Sonstiges",
      });
      if (ok) this._closeDialog(overlay);
    });

    actions.appendChild(deleteBtn);
    actions.appendChild(cancelBtn);
    actions.appendChild(saveBtn);
    box.appendChild(actions);
    overlay.appendChild(box);
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) this._closeDialog(overlay);
    });
    this.querySelector("ha-card").appendChild(overlay);
  }

  _existingCategories() {
    const mappings = this._externalMappings() || {};
    const cats = new Set([DEFAULT_CATEGORY]);
    for (const value of Object.values(mappings)) {
      if (value && typeof value === "object" && value.category) cats.add(value.category);
    }
    return [...cats].sort((a, b) => a.localeCompare(b, "de"));
  }

  /**
   * Kategorie-Feld als Dropdown mit den über die Integration bereits
   * bekannten Kategorien, plus "Neue Kategorie…" die bei Auswahl ein
   * Freitextfeld einblendet. Gibt eine Getter-Funktion für den finalen Wert
   * zurück (Dropdown-Auswahl oder eingetippter neuer Name).
   */
  _categoryField(container, currentValue) {
    const NEW_VALUE = "__new__";
    const categories = this._existingCategories();
    const isKnown = categories.includes(currentValue);

    const wrap = document.createElement("div");
    wrap.className = "gic-dialog-field";
    const lbl = document.createElement("label");
    lbl.textContent = "Kategorie";
    const select = document.createElement("select");
    select.className = "gic-dialog-select";
    categories.forEach((cat) => {
      const opt = document.createElement("option");
      opt.value = cat;
      opt.textContent = cat;
      select.appendChild(opt);
    });
    const newOpt = document.createElement("option");
    newOpt.value = NEW_VALUE;
    newOpt.textContent = "➕ Neue Kategorie…";
    select.appendChild(newOpt);
    select.value = isKnown ? currentValue : NEW_VALUE;

    const newInput = document.createElement("input");
    newInput.type = "text";
    newInput.placeholder = "Name der neuen Kategorie";
    newInput.value = isKnown ? "" : currentValue || "";
    newInput.style.display = isKnown ? "none" : "block";
    newInput.style.marginTop = "6px";

    select.addEventListener("change", () => {
      newInput.style.display = select.value === NEW_VALUE ? "block" : "none";
    });

    wrap.appendChild(lbl);
    wrap.appendChild(select);
    wrap.appendChild(newInput);
    container.appendChild(wrap);

    return () => (select.value === NEW_VALUE ? newInput.value.trim() : select.value);
  }

  _dialogField(container, labelText, value) {
    const wrap = document.createElement("div");
    wrap.className = "gic-dialog-field";
    const lbl = document.createElement("label");
    lbl.textContent = labelText;
    const input = document.createElement("input");
    input.type = "text";
    input.value = value || "";
    wrap.appendChild(lbl);
    wrap.appendChild(input);
    container.appendChild(wrap);
    return input;
  }

  _closeDialog(overlay) {
    overlay.remove();
    // Kein manuelles Timeout mehr nötig - der hass-Setter erkennt die
    // geänderten Sensor-Attribute automatisch, sobald sie ankommen, und
    // rendert dann neu (siehe set hass() oben).
  }

  _renderItems() {
    this._containerEl.innerHTML = "";
    if (!this._items.length) {
      const empty = document.createElement("div");
      empty.className = "gic-empty";
      empty.textContent = this._loading ? "Lädt …" : this._error || "Liste ist leer";
      this._containerEl.appendChild(empty);
      return;
    }

    if (!this._groupByCategory) {
      const grid = document.createElement("div");
      grid.className = "gic-grid";
      this._items.forEach((item) => grid.appendChild(this._makeTile(item).tile));
      this._containerEl.appendChild(grid);
      return;
    }

    const groups = new Map();
    this._items.forEach((item) => {
      const { tile, category } = this._makeTile(item);
      if (!groups.has(category)) groups.set(category, []);
      groups.get(category).push(tile);
    });
    // Sonstiges ans Ende
    const sortedKeys = [...groups.keys()].sort((a, b) => {
      if (a === DEFAULT_CATEGORY) return 1;
      if (b === DEFAULT_CATEGORY) return -1;
      return a.localeCompare(b, "de");
    });
    sortedKeys.forEach((cat) => {
      const section = document.createElement("div");
      section.className = "gic-category";
      const h3 = document.createElement("h3");
      h3.textContent = cat;
      const grid = document.createElement("div");
      grid.className = "gic-grid";
      groups.get(cat).forEach((tile) => grid.appendChild(tile));
      section.appendChild(h3);
      section.appendChild(grid);
      this._containerEl.appendChild(section);
    });
  }

  /**
   * Hakt einen Artikel ab. Listen ohne "Aktualisieren" (nur Löschen) werden
   * unterstützt, indem der Eintrag entfernt wird.
   */
  async _toggleItem(item, name) {
    const entity = this._activeEntity();
    const ref = item.uid || item.summary;
    if (!this._supports(TODO_UPDATE)) {
      if (!this._supports(TODO_DELETE)) {
        this._showToast("Diese Liste lässt sich nur ansehen");
      } else if (await this._call("todo", "remove_item", { entity_id: entity, item: ref })) {
        this._showToast(`${name} entfernt`);
      }
      return;
    }
    const setStatus = (status) =>
      this._call("todo", "update_item", { entity_id: entity, item: ref, status });
    if (await setStatus("completed")) {
      this._showToast(`${name} abgehakt`, "Rückgängig", () => setStatus("needs_action"));
    }
  }

  async _addItem(input, noteInput, noteToggle) {
    const value = input.value.trim();
    if (!value) return;
    const note = noteInput ? noteInput.value.trim() : "";
    const entity = this._activeEntity();
    const data = { entity_id: entity, item: value };
    if (note && this._supports(TODO_SET_DESCRIPTION)) data.description = note;
    if (!(await this._call("todo", "add_item", data))) return; // Eingabe behalten
    input.value = "";
    if (noteInput) {
      noteInput.value = "";
      noteInput.style.display = "none";
    }
    if (noteToggle) noteToggle.classList.remove("active");
  }
}

if (!customElements.get("grocery-icon-card")) {
  customElements.define("grocery-icon-card", GroceryIconCard);

  window.customCards = window.customCards || [];
  window.customCards.push({
    type: "grocery-icon-card",
    name: "Grocery Icon Card",
    description: "Einkaufsliste(n) mit automatischer Emoji/MDI-Zuordnung, Kategorie-Ansicht, umschaltbar, bedienbar",
  });
}
