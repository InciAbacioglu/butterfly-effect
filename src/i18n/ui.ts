export type Locale = "en" | "tr";

// Every piece of interface copy, in both languages. Simulation *content* lives in
// sim/knowledge.ts; this is only the UI shell.
export interface UIStrings {
  brand: string;
  landing: { eyebrow: string; titleLine1: string; titleLine2: string; subtitle: string; begin: string; past: string };
  form: {
    heading: string; sub: string; whatHappened: string; placeholder: string;
    examples: string[]; whenLabel: string; whens: { id: string; label: string }[];
    importanceLabel: string; importanceWords: string[]; back: string; simulate: string;
  };
  generating: { lines: string[]; sub: string };
  caption: { pre: string; strong: string; post: string };
  futures: { count: string; body: string; hint: string; near: string };
  hud: {
    sound: string; muted: string; share: string; neu: string; rewind: string;
    youAreHere: string; futures: string; collapse: string; fit: string; reflect: string;
    original: string; panHint: string;
  };
  here: string; // graph "YOU ARE HERE" overlay
  panel: {
    kinds: Record<string, string>;
    weight: string; timeframe: string; influence: string; certainty: string;
    influences: Record<string, string>;
    explore: string; stand: string; standSub: string; whatIf: string; fork: string;
  };
  story: {
    title: string; next: string; back: string; whatIf: string; origin: string;
    startHint: string; collapse: string; expand: string;
    readStory: string; theEnd: string; endingTag: string; restart: string; endHint: string;
  };
  card: {
    button: string; heading: string; beganWith: string; landsAt: string;
    download: string; copyLink: string;
  };
  whatif: { heading: string; sub: string; instead: string; placeholder: string; cancel: string; branch: string };
  final: {
    beats: string[]; again: string;
    reflect: { opening: string; arrived: string; notTaken: string; close: string };
  };
  toast: { copied: string; copyManual: string };
}

export const STRINGS: Record<Locale, UIStrings> = {
  en: {
    brand: "Butterfly Effect",
    landing: {
      eyebrow: "A simulation of consequence",
      titleLine1: "BUTTERFLY", titleLine2: "EFFECT",
      subtitle: "What if one small decision changed everything?",
      begin: "Begin", past: "Your past universes",
    },
    form: {
      heading: "Tell us about one small decision.",
      sub: "Something ordinary. The kind of moment you'd forget by tomorrow.",
      whatHappened: "What happened?",
      placeholder: "I decided to…",
      examples: [
        "I started learning German",
        "I went to the library instead of staying home",
        "I replied to that message",
        "I applied for that internship",
        "I moved to another city",
        "I didn't go to that party",
      ],
      whenLabel: "When did it happen?",
      whens: [
        { id: "today", label: "Today" }, { id: "yesterday", label: "Yesterday" },
        { id: "last-week", label: "Last week" }, { id: "long-ago", label: "Long ago" },
      ],
      importanceLabel: "How important did it feel?",
      importanceWords: ["barely", "minor", "notable", "meaningful", "pivotal"],
      back: "← Back", simulate: "Simulate →",
    },
    generating: {
      lines: ["Tracing the possible consequences…", "Simulating alternate paths…", "You are looking at one possible universe."],
      sub: "these are possibilities · not predictions",
    },
    caption: { pre: "Possibilities, not predictions — these are ", strong: "simulation weights", post: ", not real-world odds." },
    futures: { count: "1,000", body: "possible futures from one small decision. Each point is a simulated trajectory — brighter where the model leans, faint where it only wonders. None of them are promises.", hint: "Tap the cloud to read the futures there.", near: "Futures near here" },
    hud: {
      sound: "Sound", muted: "Muted", share: "Share", neu: "New", rewind: "Rewind",
      youAreHere: "You are here", futures: "1,000 futures", collapse: "Collapse", fit: "Fit", reflect: "Reflect",
      original: "original", panHint: "drag to pan · scroll to zoom · click a node",
    },
    here: "YOU ARE HERE",
    panel: {
      kinds: { root: "The origin", decision: "Possible decision", event: "Possible event", outcome: "Possible outcome" },
      weight: "Simulation weight", timeframe: "Timeframe", influence: "Influence", certainty: "Certainty",
      influences: { low: "Low", medium: "Medium", high: "High" },
      explore: "Explore this path", stand: "Stand here", standSub: "move \"you are here\"",
      whatIf: "What if it went differently?", fork: "Fork a new timeline",
    },
    story: {
      title: "Your story", next: "What happens next?", back: "Back", whatIf: "What if?",
      origin: "How it began", startHint: "Pick what happens next.",
      collapse: "Hide story", expand: "Story",
      readStory: "Read as a story", theEnd: "The end", endingTag: "an ending",
      restart: "New story", endHint: "This is where it settles. Read it back, or branch a what-if.",
    },
    card: {
      button: "Share card", heading: "Your story, as a card",
      beganWith: "It began with", landsAt: "Where it lands",
      download: "Download image", copyLink: "Copy link",
    },
    whatif: {
      heading: "What if it went another way?",
      sub: "A new timeline branches from this moment. The original stays — the two futures coexist.",
      instead: "Instead…", placeholder: "e.g. \"I stayed home\" · \"I never replied\"",
      cancel: "Cancel", branch: "Branch reality →",
    },
    final: {
      beats: ["You could have taken another path.", "But you are here.", "And one small decision can change everything."],
      again: "Explore again",
      reflect: {
        opening: "It all began with one small decision: “{decision}.”",
        arrived: "{n} choices later, here's where you stand: “{ending}.”",
        notTaken: "Somewhere, the you who chose “{alt}” is living a life you'll never see.",
        close: "Change one small thing, and everything downstream is different.",
      },
    },
    toast: { copied: "Shareable link copied", copyManual: "Copy this URL from the address bar" },
  },

  tr: {
    brand: "Kelebek Etkisi",
    landing: {
      eyebrow: "Bir sonuç simülasyonu",
      titleLine1: "KELEBEK", titleLine2: "ETKİSİ",
      subtitle: "Ya küçük bir karar her şeyi değiştirseydi?",
      begin: "Başla", past: "Önceki evrenlerin",
    },
    form: {
      heading: "Bize küçük bir kararından bahset.",
      sub: "Sıradan bir şey. Yarın unutacağın türden bir an.",
      whatHappened: "Ne oldu?",
      placeholder: "Şuna karar verdim…",
      examples: [
        "Almanca öğrenmeye başladım",
        "Evde kalmak yerine kütüphaneye gittim",
        "O mesaja cevap verdim",
        "O staja başvurdum",
        "Başka bir şehre taşındım",
        "O partiye gitmedim",
      ],
      whenLabel: "Ne zaman oldu?",
      whens: [
        { id: "today", label: "Bugün" }, { id: "yesterday", label: "Dün" },
        { id: "last-week", label: "Geçen hafta" }, { id: "long-ago", label: "Çok önce" },
      ],
      importanceLabel: "O an ne kadar önemliydi?",
      importanceWords: ["çok az", "küçük", "dikkate değer", "anlamlı", "dönüm noktası"],
      back: "← Geri", simulate: "Simüle et →",
    },
    generating: {
      lines: ["Olası sonuçlar çiziliyor…", "Alternatif yollar simüle ediliyor…", "Olası bir evrene bakıyorsun."],
      sub: "bunlar olasılıklar · kehanet değil",
    },
    caption: { pre: "Olasılıklar, kehanet değil — bunlar ", strong: "simülasyon ağırlıkları", post: ", gerçek dünya olasılıkları değil." },
    futures: { count: "1.000", body: "küçük bir karardan doğan olası gelecek. Her nokta simüle edilmiş bir yörünge — modelin eğilim gösterdiği yerde parlak, yalnızca merak ettiği yerde soluk. Hiçbiri bir söz değil.", hint: "Oradaki gelecekleri okumak için buluta dokun.", near: "Buradaki gelecekler" },
    hud: {
      sound: "Ses", muted: "Sessiz", share: "Paylaş", neu: "Yeni", rewind: "Geri sar",
      youAreHere: "Buradasın", futures: "1.000 gelecek", collapse: "Kapat", fit: "Sığdır", reflect: "Düşün",
      original: "özgün", panHint: "sürükle · yakınlaştır · bir düğüme tıkla",
    },
    here: "BURADASIN",
    panel: {
      kinds: { root: "Başlangıç", decision: "Olası karar", event: "Olası olay", outcome: "Olası sonuç" },
      weight: "Simülasyon ağırlığı", timeframe: "Zaman aralığı", influence: "Etki", certainty: "Kesinlik",
      influences: { low: "Düşük", medium: "Orta", high: "Yüksek" },
      explore: "Bu yolu keşfet", stand: "Buraya geç", standSub: "\"buradasın\"ı taşı",
      whatIf: "Ya farklı gitseydi?", fork: "Yeni bir zaman çizgisi aç",
    },
    story: {
      title: "Hikâyen", next: "Sırada ne olur?", back: "Geri", whatIf: "Ya farklı olsaydı?",
      origin: "Nasıl başladı", startHint: "Sıradakini seç.",
      collapse: "Hikâyeyi gizle", expand: "Hikâye",
      readStory: "Hikâyeyi oku", theEnd: "Son", endingTag: "bir son",
      restart: "Yeni hikâye", endHint: "İşte burada duruluyor. Baştan oku ya da bir 'ya olsaydı' aç.",
    },
    card: {
      button: "Kart oluştur", heading: "Hikâyen, kart olarak",
      beganWith: "Şununla başladı", landsAt: "Vardığı yer",
      download: "Görseli indir", copyLink: "Bağlantıyı kopyala",
    },
    whatif: {
      heading: "Ya başka türlü olsaydı?",
      sub: "Bu andan yeni bir zaman çizgisi ayrılır. Özgün olan kalır — iki gelecek bir arada var olur.",
      instead: "Onun yerine…", placeholder: "örn. \"evde kaldım\" · \"hiç cevap vermedim\"",
      cancel: "Vazgeç", branch: "Gerçekliği ayır →",
    },
    final: {
      beats: ["Başka bir yol seçebilirdin.", "Ama buradasın.", "Ve küçük bir karar her şeyi değiştirebilir."],
      again: "Yeniden keşfet",
      reflect: {
        opening: "Her şey küçük bir kararla başladı: “{decision}.”",
        arrived: "{n} seçim sonra, işte durduğun yer: “{ending}.”",
        notTaken: "Bir yerde, “{alt}” diyen halin, hiç göremeyeceğin bir hayatı yaşıyor.",
        close: "Küçük bir şeyi değiştir, gerisi bambaşka olur.",
      },
    },
    toast: { copied: "Paylaşılabilir bağlantı kopyalandı", copyManual: "Bu adresi tarayıcı çubuğundan kopyala" },
  },
};
