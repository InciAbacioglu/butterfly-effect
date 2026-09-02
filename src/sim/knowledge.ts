import type { Influence, LStr } from "./types";

export type Locale = "en" | "tr";
export type { LStr };

// A localized string: same meaning, two languages.
const L = (en: string, tr: string): LStr => ({ en, tr });
export const resolve = (s: LStr, locale: Locale): string => s[locale];

// The knowledge base keeps branches causally coherent instead of random.
// A domain is a set of ordered "stages". Each node draws its children from the
// NEXT stage's pool, so chains read like cause -> effect -> effect.

export interface Template {
  title: LStr;
  desc: LStr;
  influence: Influence;
  weight: number;
  valence: number; // -1 rough .. +1 bright
  assumption?: LStr;
}

export interface Stage { id: string; templates: Template[]; }

export interface Domain {
  id: string;
  label: string;
  keywords: string[];
  stages: Stage[];
  divergent: Template[];
  abandon: Template[];
  extractSubject: (text: string, locale: Locale) => string;
}

const CITIES = [
  "Berlin", "Vienna", "Zurich", "Tokyo", "Lisbon", "Amsterdam",
  "Montreal", "Seoul", "Barcelona", "Copenhagen", "Melbourne",
];

function capitalized(text: string, fallback: string): string {
  const m = text.match(/\b([A-ZİĞÜŞÖÇ][a-zà-ÿığüşöç]{2,})\b/g);
  if (m) {
    const stop = new Set(["I", "The", "My", "When", "Today", "Yesterday", "Last", "Ben", "Bir", "Bugün", "Dün"]);
    const cand = m.find((w) => !stop.has(w));
    if (cand) return cand;
  }
  return fallback;
}

// ---------------------------------------------------------------------------

const language: Domain = {
  id: "language",
  label: "language",
  keywords: ["learn german", "german", "spanish", "french", "japanese", "korean",
    "italian", "language", "duolingo", "fluent", "speak", "mandarin", "portuguese",
    "russian", "arabic", "dutch",
    "almanca", "ispanyolca", "fransızca", "japonca", "korece", "italyanca", "dil",
    "akıcı", "konuş", "çince", "rusça", "arapça", "flemenkçe", "dil öğren"],
  extractSubject: (t, locale) => {
    const langs: [string, string, string][] = [
      ["german", "German", "Almanca"], ["almanca", "German", "Almanca"],
      ["spanish", "Spanish", "İspanyolca"], ["ispanyolca", "Spanish", "İspanyolca"],
      ["french", "French", "Fransızca"], ["fransızca", "French", "Fransızca"],
      ["japanese", "Japanese", "Japonca"], ["japonca", "Japanese", "Japonca"],
      ["korean", "Korean", "Korece"], ["korece", "Korean", "Korece"],
      ["italian", "Italian", "İtalyanca"], ["italyanca", "Italian", "İtalyanca"],
      ["mandarin", "Mandarin", "Çince"], ["çince", "Mandarin", "Çince"],
      ["russian", "Russian", "Rusça"], ["rusça", "Russian", "Rusça"],
      ["arabic", "Arabic", "Arapça"], ["arapça", "Arabic", "Arapça"],
      ["dutch", "Dutch", "Flemenkçe"], ["turkish", "Turkish", "Türkçe"],
    ];
    const low = t.toLowerCase();
    for (const [k, en, tr] of langs) if (low.includes(k)) return locale === "tr" ? tr : en;
    return locale === "tr" ? "bu dili" : "the language";
  },
  stages: [
    { id: "first-steps", templates: [
      { title: L("Practice 10 minutes a day", "Günde 10 dakika çalış"), desc: L("The habit takes hold. Small, quiet, daily.", "Alışkanlık yerleşir. Küçük, sessiz, her gün."), influence: "medium", weight: 1, valence: 0.4 },
      { title: L("Download a flashcard app", "Bir kelime kartı uygulaması indir"), desc: L("First hundred words start to stick.", "İlk yüz kelime akılda kalmaya başlar."), influence: "low", weight: 0.8, valence: 0.2 },
      { title: L("Watch shows in {subject}", "{subject} dizileri izle"), desc: L("The ear starts tuning to a new music.", "Kulak yeni bir müziğe alışmaya başlar."), influence: "low", weight: 0.7, valence: 0.3 },
    ]},
    { id: "traction", templates: [
      { title: L("Understand basic conversations", "Basit sohbetleri anla"), desc: L("A stranger's sentence suddenly makes sense.", "Bir yabancının cümlesi birden anlam kazanır."), influence: "medium", weight: 1, valence: 0.6, assumption: L("This branch assumes a consistent daily habit.", "Bu dal, istikrarlı günlük bir alışkanlığı varsayar.") },
      { title: L("Hit a plateau", "Bir platoya takıl"), desc: L("Progress stalls. Motivation wobbles.", "İlerleme durur. Motivasyon sarsılır."), influence: "medium", weight: 0.6, valence: -0.2 },
      { title: L("Change your phone to {subject}", "Telefon dilini {subject} yap"), desc: L("Immersion by a thousand tiny frictions.", "Binlerce küçük sürtünmeyle içine dalış."), influence: "low", weight: 0.5, valence: 0.3 },
    ]},
    { id: "community", templates: [
      { title: L("Join a {subject} conversation group", "Bir {subject} konuşma grubuna katıl"), desc: L("Faces attached to the words now.", "Artık kelimelerin yüzleri var."), influence: "high", weight: 1, valence: 0.6, assumption: L("This branch assumes continued participation in the community.", "Bu dal, topluluğa katılımın sürdüğünü varsayar.") },
      { title: L("Find a language exchange partner", "Bir dil değişim partneri bul"), desc: L("Someone across the world, twice a week.", "Dünyanın öbür ucundan biri, haftada iki kez."), influence: "high", weight: 0.9, valence: 0.7 },
      { title: L("Message a native speaker online", "Bir ana dili konuşana yaz"), desc: L("One reply becomes a running conversation.", "Tek bir cevap süregelen bir sohbete dönüşür."), influence: "medium", weight: 0.8, valence: 0.5 },
    ]},
    { id: "opportunity", templates: [
      { title: L("Meet someone who changes things", "Her şeyi değiştiren biriyle tanış"), desc: L("A friendship, or more, in a second language.", "İkinci bir dilde bir dostluk, belki daha fazlası."), influence: "high", weight: 0.9, valence: 0.8 },
      { title: L("Get invited to visit {city}", "{city} şehrine davet edil"), desc: L("An open door on the other side of a border.", "Bir sınırın öte yanında açık bir kapı."), influence: "high", weight: 0.8, valence: 0.8 },
      { title: L("Apply for a program abroad", "Yurt dışında bir programa başvur"), desc: L("The language becomes a key, not a hobby.", "Dil bir hobi değil, bir anahtar olur."), influence: "high", weight: 0.7, valence: 0.7, assumption: L("This branch assumes you pursue the opportunity when it appears.", "Bu dal, fırsat çıktığında peşinden gittiğini varsayar.") },
    ]},
    { id: "life-change", templates: [
      { title: L("Move to {city}", "{city} şehrine taşın"), desc: L("A whole life, rebuilt in another grammar.", "Bambaşka bir dilbilgisinde yeniden kurulan bir hayat."), influence: "high", weight: 0.7, valence: 0.7 },
      { title: L("Build a life across two languages", "İki dil arasında bir hayat kur"), desc: L("You think in one, dream in another.", "Birinde düşünür, öbüründe rüya görürsün."), influence: "high", weight: 0.8, valence: 0.8 },
      { title: L("Work in {subject} every day", "Her gün {subject} kullanarak çalış"), desc: L("The skill quietly became your livelihood.", "Beceri sessizce geçim kaynağın oldu."), influence: "high", weight: 0.6, valence: 0.6 },
    ]},
  ],
  divergent: [
    { title: L("Translate for a stranger in trouble", "Zor durumdaki bir yabancıya çevirmenlik yap"), desc: L("The right words at the exact right moment.", "Tam doğru anda doğru kelimeler."), influence: "medium", weight: 0.2, valence: 0.6 },
    { title: L("Fall for the culture, not just the words", "Sadece kelimelere değil, kültüre âşık ol"), desc: L("The detour becomes the destination.", "Sapılan yol, varış noktasına dönüşür."), influence: "high", weight: 0.2, valence: 0.7 },
  ],
  abandon: [
    { title: L("Let it quietly lapse", "Sessizce bırak"), desc: L("The app notifications go unopened.", "Uygulama bildirimleri açılmadan kalır."), influence: "low", weight: 1, valence: -0.3 },
    { title: L("Keep a few phrases for travel", "Seyahat için birkaç kalıp öğren"), desc: L("Not fluent, but not nothing.", "Akıcı değil, ama hiç yok da değil."), influence: "low", weight: 0.8, valence: 0.1 },
  ],
};

const tech: Domain = {
  id: "tech",
  label: "programming",
  keywords: ["programming", "coding", "code", "python", "javascript", "developer",
    "software", "web dev", "learn to code", "computer science", "build an app",
    "startup", "hackathon",
    "programlama", "kodlama", "kod", "yazılım", "geliştirici", "uygulama yap",
    "girişim", "bilgisayar"],
  extractSubject: (t) => {
    const langs = ["Python", "JavaScript", "Rust", "Go", "C++", "Swift", "React"];
    for (const l of langs) if (t.toLowerCase().includes(l.toLowerCase())) return l;
    return t.toLowerCase().includes("kod") || t.toLowerCase().includes("program") ? "kod" : "programming";
  },
  stages: [
    { id: "first-steps", templates: [
      { title: L("Finish the first tutorial", "İlk dersi bitir"), desc: L("'Hello, world' — and something clicks.", "'Merhaba dünya' — ve bir şey yerine oturur."), influence: "medium", weight: 1, valence: 0.5 },
      { title: L("Break something, then fix it", "Bir şeyi boz, sonra düzelt"), desc: L("The first real bug. The first real win.", "İlk gerçek hata. İlk gerçek zafer."), influence: "medium", weight: 0.9, valence: 0.4 },
      { title: L("Practice a little most nights", "Çoğu gece biraz pratik yap"), desc: L("The editor stops feeling foreign.", "Editör artık yabancı gelmez."), influence: "low", weight: 0.8, valence: 0.3 },
    ]},
    { id: "traction", templates: [
      { title: L("Build a tiny project that works", "Çalışan küçük bir proje yap"), desc: L("It's ugly. It runs. You made it.", "Çirkin. Çalışıyor. Sen yaptın."), influence: "high", weight: 1, valence: 0.7, assumption: L("This branch assumes you keep building, not just watching tutorials.", "Bu dal, sadece ders izlemeyip üretmeye devam ettiğini varsayar.") },
      { title: L("Get stuck for a week", "Bir hafta tıkanıp kal"), desc: L("The wall every beginner meets.", "Her yeni başlayanın çarptığı duvar."), influence: "medium", weight: 0.6, valence: -0.2 },
      { title: L("Read other people's code", "Başkalarının kodunu oku"), desc: L("You start to see the shape of good work.", "İyi işin biçimini görmeye başlarsın."), influence: "medium", weight: 0.7, valence: 0.4 },
    ]},
    { id: "community", templates: [
      { title: L("Push your first repo to GitHub", "İlk projeni GitHub'a yükle"), desc: L("Your work, in public, for the first time.", "İşin, ilk kez herkesin önünde."), influence: "high", weight: 1, valence: 0.6 },
      { title: L("Answer someone's question online", "Birinin sorusuna internetten cevap ver"), desc: L("You know enough to help now.", "Artık yardım edecek kadar biliyorsun."), influence: "medium", weight: 0.7, valence: 0.5 },
      { title: L("Join an open-source project", "Açık kaynak bir projeye katıl"), desc: L("A stranger merges your contribution.", "Bir yabancı katkını projeye ekler."), influence: "high", weight: 0.6, valence: 0.7, assumption: L("This branch assumes you keep showing up in the community.", "Bu dal, toplulukta görünmeye devam ettiğini varsayar.") },
    ]},
    { id: "opportunity", templates: [
      { title: L("Land a first interview", "İlk görüşmeyi kap"), desc: L("Someone wants to pay you to do this.", "Biri bunu yapman için sana ödeme yapmak istiyor."), influence: "high", weight: 0.9, valence: 0.7 },
      { title: L("Ship something people use", "İnsanların kullandığı bir şey yayınla"), desc: L("A handful of strangers, then more.", "Bir avuç yabancı, sonra daha fazlası."), influence: "high", weight: 0.8, valence: 0.8 },
      { title: L("Get an internship offer", "Bir staj teklifi al"), desc: L("The hobby crosses into a career.", "Hobi bir kariyere dönüşür."), influence: "high", weight: 0.7, valence: 0.8, assumption: L("This branch assumes you apply widely and keep going after rejections.", "Bu dal, çok başvurduğunu ve retlerden sonra pes etmediğini varsayar.") },
    ]},
    { id: "life-change", templates: [
      { title: L("Change careers entirely", "Kariyerini tümden değiştir"), desc: L("A different life, written in code.", "Kodla yazılmış farklı bir hayat."), influence: "high", weight: 0.7, valence: 0.7 },
      { title: L("Start something of your own", "Kendi işini kur"), desc: L("The project becomes the point.", "Proje artık asıl mesele olur."), influence: "high", weight: 0.6, valence: 0.7 },
      { title: L("Mentor the next beginner", "Yeni başlayana yol göster"), desc: L("You are now the person you needed.", "Artık bir zamanlar ihtiyacın olan kişisin."), influence: "high", weight: 0.6, valence: 0.8 },
    ]},
  ],
  divergent: [
    { title: L("Automate a boring chore", "Sıkıcı bir işi otomatikleştir"), desc: L("A tiny script quietly saves you years.", "Küçük bir betik sessizce sana yıllar kazandırır."), influence: "medium", weight: 0.2, valence: 0.6 },
    { title: L("Meet a co-founder in a chat room", "Bir sohbet odasında bir ortak bul"), desc: L("One thread starts a company.", "Tek bir sohbet bir şirket başlatır."), influence: "high", weight: 0.15, valence: 0.7 },
  ],
  abandon: [
    { title: L("Drift back to old habits", "Eski alışkanlıklara dön"), desc: L("The editor gathers dust.", "Editör toz tutar."), influence: "low", weight: 1, valence: -0.3 },
    { title: L("Keep it as a side curiosity", "Yan bir merak olarak sürdür"), desc: L("You still tinker, now and then.", "Arada bir hâlâ kurcalarsın."), influence: "low", weight: 0.8, valence: 0.1 },
  ],
};

const career: Domain = {
  id: "career",
  label: "career",
  keywords: ["internship", "applied", "job", "career", "interview", "promotion",
    "quit", "new role", "company", "work", "startup", "freelance", "business",
    "staj", "başvur", "iş", "kariyer", "mülakat", "terfi", "istifa", "şirket",
    "girişim", "serbest"],
  extractSubject: (t, locale) => capitalized(t, locale === "tr" ? "o iş" : "the role"),
  stages: [
    { id: "first-steps", templates: [
      { title: L("Send the application", "Başvuruyu gönder"), desc: L("The cursor hovers, then clicks submit.", "İmleç bekler, sonra gönder'e basar."), influence: "medium", weight: 1, valence: 0.4 },
      { title: L("Prepare obsessively", "Takıntılı biçimde hazırlan"), desc: L("You learn more preparing than you expected.", "Hazırlanırken beklediğinden çok şey öğrenirsin."), influence: "medium", weight: 0.8, valence: 0.4 },
      { title: L("Ask someone for advice", "Birinden tavsiye iste"), desc: L("A short coffee reshapes your approach.", "Kısa bir kahve yaklaşımını yeniden şekillendirir."), influence: "low", weight: 0.7, valence: 0.4 },
    ]},
    { id: "traction", templates: [
      { title: L("Get the interview", "Mülakatı al"), desc: L("A name you didn't have last week now knows yours.", "Geçen hafta bilmediğin bir isim artık seninkini biliyor."), influence: "high", weight: 1, valence: 0.6, assumption: L("This branch assumes your application stood out enough to advance.", "Bu dal, başvurunun ilerleyecek kadar öne çıktığını varsayar.") },
      { title: L("Get a polite rejection", "Kibar bir ret al"), desc: L("A door closes. A lesson stays.", "Bir kapı kapanır. Bir ders kalır."), influence: "medium", weight: 0.6, valence: -0.3 },
      { title: L("Get referred by someone", "Biri seni tavsiye etsin"), desc: L("A warm introduction changes the odds.", "Sıcak bir tanıştırma dengeyi değiştirir."), influence: "high", weight: 0.6, valence: 0.7 },
    ]},
    { id: "community", templates: [
      { title: L("Meet your future team", "Gelecekteki ekibinle tanış"), desc: L("People who will shape years of your life.", "Hayatının yıllarını şekillendirecek insanlar."), influence: "high", weight: 1, valence: 0.6 },
      { title: L("Find a mentor there", "Orada bir mentor bul"), desc: L("Someone decides to invest in you.", "Biri sana yatırım yapmaya karar verir."), influence: "high", weight: 0.7, valence: 0.7, assumption: L("This branch assumes a relationship forms beyond the work itself.", "Bu dal, işin ötesinde bir ilişkinin kurulduğunu varsayar.") },
      { title: L("Build a reputation for one thing", "Bir şeyle nam sal"), desc: L("You become the person they call.", "Aradıkları kişi sen olursun."), influence: "medium", weight: 0.7, valence: 0.6 },
    ]},
    { id: "opportunity", templates: [
      { title: L("Get handed a real responsibility", "Gerçek bir sorumluluk üstlen"), desc: L("Trust arrives faster than you expected.", "Güven beklediğinden hızlı gelir."), influence: "high", weight: 0.9, valence: 0.7 },
      { title: L("Relocate for the work", "İş için başka şehre taşın"), desc: L("The job comes with a new city attached.", "İş, yanında yeni bir şehirle gelir."), influence: "high", weight: 0.6, valence: 0.6 },
      { title: L("Turn the internship into an offer", "Stajı bir teklife dönüştür"), desc: L("Temporary becomes permanent.", "Geçici olan kalıcı olur."), influence: "high", weight: 0.7, valence: 0.8 },
    ]},
    { id: "life-change", templates: [
      { title: L("Build a career you didn't plan", "Planlamadığın bir kariyer kur"), desc: L("One application, a decade later.", "Bir başvuru, on yıl sonrası."), influence: "high", weight: 0.7, valence: 0.7 },
      { title: L("Meet a lifelong friend at work", "İşte ömürlük bir dost edin"), desc: L("The people outlast the job.", "İnsanlar işten daha uzun kalır."), influence: "high", weight: 0.6, valence: 0.8 },
      { title: L("Outgrow it and leave for more", "Aşıp daha fazlası için ayrıl"), desc: L("It was the launchpad, not the destination.", "Varış değil, fırlatma rampasıydı."), influence: "high", weight: 0.6, valence: 0.6 },
    ]},
  ],
  divergent: [
    { title: L("Meet a partner through work", "İş aracılığıyla bir eş bul"), desc: L("The org chart hid a whole future.", "Organizasyon şeması koca bir geleceği saklıyordu."), influence: "high", weight: 0.15, valence: 0.7 },
    { title: L("Pivot into a field you'd never heard of", "Adını hiç duymadığın bir alana geç"), desc: L("A hallway conversation redraws the map.", "Koridorda bir sohbet haritayı yeniden çizer."), influence: "high", weight: 0.15, valence: 0.6 },
  ],
  abandon: [
    { title: L("Never hear back", "Hiç geri dönüş alma"), desc: L("Silence, and the momentum fades.", "Sessizlik, ve ivme söner."), influence: "low", weight: 1, valence: -0.3 },
    { title: L("Stay exactly where you are", "Tam olarak olduğun yerde kal"), desc: L("Comfortable. Unchanged. Safe.", "Rahat. Değişmemiş. Güvenli."), influence: "low", weight: 0.8, valence: 0 },
  ],
};

const relocation: Domain = {
  id: "relocation",
  label: "relocation",
  keywords: ["moved", "move to", "moving", "relocate", "another city", "new city",
    "abroad", "emigrate", "left home", "different country",
    "taşındım", "taşın", "başka şehir", "yeni şehir", "yurt dışı", "göç", "memleket"],
  extractSubject: (t, locale) => {
    const low = t.toLowerCase();
    for (const c of CITIES) if (low.includes(c.toLowerCase())) return c;
    return capitalized(t, locale === "tr" ? "yeni şehir" : "the new city");
  },
  stages: [
    { id: "first-steps", templates: [
      { title: L("Unpack in an empty room", "Boş bir odada valizini boşalt"), desc: L("A city of strangers on the other side of the door.", "Kapının öte yanında yabancılarla dolu bir şehir."), influence: "medium", weight: 1, valence: 0.2 },
      { title: L("Get lost on purpose", "Bilerek kaybol"), desc: L("The map slowly becomes a memory.", "Harita yavaşça bir hatıraya dönüşür."), influence: "low", weight: 0.8, valence: 0.4 },
      { title: L("Find the nearest good coffee", "En yakın iyi kahveyi bul"), desc: L("The first small anchor of a new life.", "Yeni bir hayatın ilk küçük çıpası."), influence: "low", weight: 0.7, valence: 0.4 },
    ]},
    { id: "traction", templates: [
      { title: L("Make one real friend", "Gerçek bir dost edin"), desc: L("The loneliness cracks open.", "Yalnızlık çatlar."), influence: "high", weight: 1, valence: 0.7, assumption: L("This branch assumes you say yes to invitations early on.", "Bu dal, en baştan davetlere evet dediğini varsayar.") },
      { title: L("Feel homesick", "Memleket özlemi çek"), desc: L("The old life pulls hard some nights.", "Eski hayat bazı geceler sert çeker."), influence: "medium", weight: 0.6, valence: -0.3 },
      { title: L("Learn the unwritten rules", "Yazılı olmayan kuralları öğren"), desc: L("You stop feeling like a visitor.", "Artık bir misafir gibi hissetmezsin."), influence: "medium", weight: 0.7, valence: 0.4 },
    ]},
    { id: "community", templates: [
      { title: L("Find your people", "Kendi insanlarını bul"), desc: L("A table that saves you a seat.", "Sana bir sandalye ayıran bir masa."), influence: "high", weight: 1, valence: 0.8 },
      { title: L("Fall into a new routine", "Yeni bir düzene otur"), desc: L("The city becomes yours, quietly.", "Şehir sessizce senin olur."), influence: "medium", weight: 0.8, valence: 0.5 },
      { title: L("Start dating again", "Yeniden çıkmaya başla"), desc: L("A blank slate has its own gravity.", "Boş bir sayfanın kendi çekim gücü vardır."), influence: "high", weight: 0.6, valence: 0.6 },
    ]},
    { id: "opportunity", templates: [
      { title: L("Get an opportunity only here exists", "Yalnızca burada olan bir fırsat yakala"), desc: L("A door that was never open back home.", "Memlekette hiç açılmamış bir kapı."), influence: "high", weight: 0.9, valence: 0.7 },
      { title: L("Fall in love with the place", "Bu yere âşık ol"), desc: L("Temporary starts to feel permanent.", "Geçici olan kalıcı gelmeye başlar."), influence: "high", weight: 0.7, valence: 0.7 },
      { title: L("Consider going back", "Geri dönmeyi düşün"), desc: L("The pull of the familiar tests the choice.", "Tanıdığın olanın çekimi kararı sınar."), influence: "medium", weight: 0.5, valence: -0.1 },
    ]},
    { id: "life-change", templates: [
      { title: L("Build a whole life here", "Burada koca bir hayat kur"), desc: L("Roots where there was only a suitcase.", "Yalnızca bir valiz olan yerde kökler."), influence: "high", weight: 0.7, valence: 0.8 },
      { title: L("Become someone new", "Yeni biri ol"), desc: L("The distance let you rewrite yourself.", "Mesafe kendini yeniden yazmana izin verdi."), influence: "high", weight: 0.7, valence: 0.7 },
      { title: L("Keep moving", "Yürümeye devam et"), desc: L("This city was a chapter, not the book.", "Bu şehir bir bölümdü, kitabın kendisi değil."), influence: "high", weight: 0.5, valence: 0.5 },
    ]},
  ],
  divergent: [
    { title: L("Meet your person in week one", "İlk hafta o kişiyle tanış"), desc: L("A queue, a shared umbrella, everything after.", "Bir sıra, paylaşılan bir şemsiye, sonrası hepsi."), influence: "high", weight: 0.15, valence: 0.8 },
    { title: L("Discover a calling you didn't pack for", "Valizine koymadığın bir tutku keşfet"), desc: L("The move shook something loose.", "Taşınmak bir şeyi yerinden oynattı."), influence: "high", weight: 0.15, valence: 0.7 },
  ],
  abandon: [
    { title: L("Move back home", "Memlekete geri dön"), desc: L("The experiment ends. Not every one takes.", "Deney biter. Her deney tutmaz."), influence: "medium", weight: 1, valence: -0.1 },
    { title: L("Stay, but never settle", "Kal, ama hiç yerleşme"), desc: L("One foot always near the door.", "Bir ayağın hep kapıya yakın."), influence: "low", weight: 0.7, valence: -0.2 },
  ],
};

const social: Domain = {
  id: "social",
  label: "connection",
  keywords: ["replied", "reply", "message", "text", "party", "reached out",
    "reconnect", "friend", "date", "asked out", "said yes", "said hi", "call",
    "cevap verdim", "mesaj", "yazdım", "parti", "ulaştım", "arkadaş", "buluşma",
    "evet dedim", "selam", "aradım"],
  extractSubject: (t, locale) => capitalized(t, locale === "tr" ? "onunla" : "them"),
  stages: [
    { id: "first-steps", templates: [
      { title: L("The conversation keeps going", "Sohbet devam eder"), desc: L("One reply becomes a hundred.", "Tek bir cevap yüze dönüşür."), influence: "medium", weight: 1, valence: 0.6 },
      { title: L("Make plans to meet", "Buluşmak için plan yap"), desc: L("Pixels become a place and a time.", "Pikseller bir yere ve zamana dönüşür."), influence: "high", weight: 0.8, valence: 0.6 },
      { title: L("Overthink it for a day", "Bir gün fazla düşün"), desc: L("The pause before everything.", "Her şeyden önceki duraklama."), influence: "low", weight: 0.6, valence: 0 },
    ]},
    { id: "traction", templates: [
      { title: L("Meet in person", "Yüz yüze buluş"), desc: L("The first real look across a table.", "Bir masanın üstünden ilk gerçek bakış."), influence: "high", weight: 1, valence: 0.7, assumption: L("This branch assumes both of you follow through.", "Bu dal, ikinizin de sözünü tuttuğunu varsayar.") },
      { title: L("Realize it's not a match", "Uymadığını fark et"), desc: L("A kind, quiet ending.", "Nazik, sessiz bir son."), influence: "medium", weight: 0.5, valence: -0.1 },
      { title: L("Become quick friends", "Çabucak arkadaş ol"), desc: L("The easy kind, rare and obvious.", "Kolay olan cinsten, nadir ve besbelli."), influence: "high", weight: 0.7, valence: 0.7 },
    ]},
    { id: "community", templates: [
      { title: L("Meet their whole circle", "Tüm çevresiyle tanış"), desc: L("One person opens a dozen doors.", "Bir kişi bir düzine kapı açar."), influence: "high", weight: 1, valence: 0.7 },
      { title: L("Share something you never told anyone", "Kimseye anlatmadığın bir şeyi paylaş"), desc: L("Trust, given and returned.", "Güven, verilmiş ve karşılık bulmuş."), influence: "high", weight: 0.7, valence: 0.7 },
      { title: L("Start a tradition together", "Birlikte bir gelenek başlat"), desc: L("A small ritual that becomes yours.", "Sizin olan küçük bir ritüel."), influence: "medium", weight: 0.6, valence: 0.6 },
    ]},
    { id: "opportunity", templates: [
      { title: L("They change how you see things", "Bakışını değiştirsin"), desc: L("A new lens you can't put down.", "Elinden bırakamadığın yeni bir mercek."), influence: "high", weight: 0.9, valence: 0.7 },
      { title: L("One of you moves for the other", "Biriniz öbürü için taşınır"), desc: L("The connection reorders a whole life.", "Bağ koca bir hayatı yeniden düzenler."), influence: "high", weight: 0.5, valence: 0.6 },
      { title: L("Introduce two worlds that needed each other", "Birbirine ihtiyacı olan iki dünyayı tanıştır"), desc: L("You become the bridge.", "Köprü sen olursun."), influence: "medium", weight: 0.6, valence: 0.6 },
    ]},
    { id: "life-change", templates: [
      { title: L("Build a life alongside them", "Onunla yan yana bir hayat kur"), desc: L("A whole future from one small reply.", "Küçük bir cevaptan koca bir gelecek."), influence: "high", weight: 0.7, valence: 0.8 },
      { title: L("Stay close for decades", "Onlarca yıl yakın kal"), desc: L("The friendship outlasts nearly everything.", "Dostluk neredeyse her şeyden uzun yaşar."), influence: "high", weight: 0.6, valence: 0.8 },
      { title: L("Grow apart, but changed", "Uzaklaş, ama değişmiş olarak"), desc: L("They mattered, even after they left.", "Gittikten sonra bile önemliydiler."), influence: "medium", weight: 0.5, valence: 0.2 },
    ]},
  ],
  divergent: [
    { title: L("They introduce you to your career", "Seni kariyerinle tanıştırsın"), desc: L("A casual mention rewrites your work life.", "Sıradan bir söz iş hayatını yeniden yazar."), influence: "high", weight: 0.15, valence: 0.7 },
    { title: L("A misread text almost ends it", "Yanlış anlaşılan bir mesaj neredeyse bitirir"), desc: L("One clumsy sentence, then grace.", "Sakar bir cümle, sonra bir hoşgörü."), influence: "medium", weight: 0.15, valence: 0.1 },
  ],
  abandon: [
    { title: L("Leave it on read", "Görüp cevaplamadan bırak"), desc: L("The thread goes cold. A door unopened.", "Sohbet soğur. Açılmamış bir kapı."), influence: "low", weight: 1, valence: -0.3 },
    { title: L("Stay acquaintances", "Sadece tanıdık kal"), desc: L("Friendly, distant, unremarkable.", "Cana yakın, uzak, sıradan."), influence: "low", weight: 0.8, valence: 0 },
  ],
};

const health: Domain = {
  id: "health",
  label: "health",
  keywords: ["gym", "run", "running", "exercise", "workout", "fitness", "diet",
    "quit smoking", "sleep", "meditate", "therapy", "sober", "health", "yoga",
    "spor", "koş", "egzersiz", "antrenman", "diyet", "sigarayı bırak", "uyku",
    "meditasyon", "terapi", "sağlık"],
  extractSubject: (t, locale) => capitalized(t, locale === "tr" ? "bu alışkanlık" : "the habit"),
  stages: [
    { id: "first-steps", templates: [
      { title: L("Show up three times", "Üç kez git"), desc: L("The hardest reps are the first ones.", "En zor tekrarlar ilk olanlardır."), influence: "medium", weight: 1, valence: 0.5 },
      { title: L("Feel it the next morning", "Ertesi sabah hisset"), desc: L("A body remembering it has a body.", "Bedeni olduğunu hatırlayan bir beden."), influence: "low", weight: 0.8, valence: 0.3 },
      { title: L("Nearly quit in week two", "İkinci hafta neredeyse bırak"), desc: L("The dip where most people stop.", "Çoğu kişinin durduğu çukur."), influence: "medium", weight: 0.6, valence: -0.2 },
    ]},
    { id: "traction", templates: [
      { title: L("It becomes a habit", "Bir alışkanlığa dönüşür"), desc: L("You stop deciding and just go.", "Karar vermeyi bırakır, sadece gidersin."), influence: "high", weight: 1, valence: 0.7, assumption: L("This branch assumes you push through the early plateau.", "Bu dal, ilk platoyu aştığını varsayar.") },
      { title: L("Sleep better than you have in years", "Yıllardır olmadığı kadar iyi uyu"), desc: L("The knock-on effects begin.", "Zincirleme etkiler başlar."), influence: "medium", weight: 0.7, valence: 0.6 },
      { title: L("Get injured and pause", "Sakatlan ve ara ver"), desc: L("A setback that tests the whole thing.", "Her şeyi sınayan bir aksilik."), influence: "medium", weight: 0.5, valence: -0.3 },
    ]},
    { id: "community", templates: [
      { title: L("Find people who do it too", "Aynısını yapan insanlar bul"), desc: L("Accountability wearing a friendly face.", "Dost bir yüz takınmış sorumluluk."), influence: "high", weight: 1, valence: 0.7 },
      { title: L("Sign up for a real challenge", "Gerçek bir yarışa kaydol"), desc: L("A date on the calendar you can't ignore.", "Takvimde görmezden gelemeyeceğin bir tarih."), influence: "high", weight: 0.7, valence: 0.6 },
      { title: L("Inspire someone in your life", "Hayatındaki birine ilham ol"), desc: L("Your change quietly changes them.", "Senin değişimin sessizce onları da değiştirir."), influence: "medium", weight: 0.6, valence: 0.7 },
    ]},
    { id: "opportunity", templates: [
      { title: L("Your energy changes everything else", "Enerjin diğer her şeyi değiştirsin"), desc: L("Work, mood, relationships — all lifted.", "İş, ruh hâli, ilişkiler — hepsi yükselir."), influence: "high", weight: 0.9, valence: 0.8 },
      { title: L("Do something you thought impossible", "İmkânsız sandığın bir şeyi yap"), desc: L("A finish line you never pictured.", "Hiç hayal etmediğin bir bitiş çizgisi."), influence: "high", weight: 0.7, valence: 0.8 },
      { title: L("Rethink an old bad habit", "Eski kötü bir alışkanlığı yeniden düşün"), desc: L("One good change pulls the others.", "Bir iyi değişim diğerlerini de çeker."), influence: "medium", weight: 0.7, valence: 0.6 },
    ]},
    { id: "life-change", templates: [
      { title: L("Become a fundamentally healthier person", "Kökten daha sağlıklı biri ol"), desc: L("Years added, quietly, to the back of your life.", "Hayatının sonuna sessizce eklenen yıllar."), influence: "high", weight: 0.7, valence: 0.8 },
      { title: L("Build an identity around it", "Etrafında bir kimlik kur"), desc: L("Not something you do — someone you are.", "Yaptığın bir şey değil — olduğun biri."), influence: "high", weight: 0.6, valence: 0.7 },
      { title: L("Help others start", "Başkalarının başlamasına yardım et"), desc: L("The habit becomes a gift you give.", "Alışkanlık verdiğin bir armağana dönüşür."), influence: "high", weight: 0.5, valence: 0.7 },
    ]},
  ],
  divergent: [
    { title: L("A checkup catches something early", "Bir kontrol bir şeyi erken yakalar"), desc: L("The habit sends you in just in time.", "Alışkanlık seni tam zamanında yollar."), influence: "high", weight: 0.15, valence: 0.5 },
    { title: L("A running route becomes a friendship", "Bir koşu rotası bir dostluğa dönüşür"), desc: L("Same path, same time, a whole person.", "Aynı yol, aynı saat, koca bir insan."), influence: "medium", weight: 0.15, valence: 0.7 },
  ],
  abandon: [
    { title: L("Fall off after a month", "Bir ay sonra bırak"), desc: L("The shoes go back in the closet.", "Ayakkabılar dolaba geri girer."), influence: "low", weight: 1, valence: -0.3 },
    { title: L("Keep it loose and occasional", "Ara sıra, gevşek biçimde sürdür"), desc: L("Not disciplined, but not gone.", "Disiplinli değil, ama tümden bitmiş de değil."), influence: "low", weight: 0.8, valence: 0.1 },
  ],
};

const creative: Domain = {
  id: "creative",
  label: "creative work",
  keywords: ["write", "writing", "novel", "paint", "music", "song", "draw",
    "art", "photography", "film", "podcast", "blog", "create", "youtube", "started making",
    "yaz", "roman", "resim", "müzik", "şarkı", "çiz", "sanat", "fotoğraf",
    "film", "üret", "yapmaya başladım"],
  extractSubject: (t, locale) => capitalized(t, locale === "tr" ? "bu iş" : "the work"),
  stages: [
    { id: "first-steps", templates: [
      { title: L("Make the first bad one", "İlk kötü olanı yap"), desc: L("Every good thing starts here.", "Her iyi şey burada başlar."), influence: "medium", weight: 1, valence: 0.4 },
      { title: L("Show one person", "Bir kişiye göster"), desc: L("The terror and thrill of being seen.", "Görülmenin dehşeti ve heyecanı."), influence: "medium", weight: 0.8, valence: 0.4 },
      { title: L("Make a hundred more", "Yüz tane daha yap"), desc: L("Volume quietly becomes skill.", "Nicelik sessizce beceriye dönüşür."), influence: "high", weight: 0.7, valence: 0.5 },
    ]},
    { id: "traction", templates: [
      { title: L("Find your voice", "Kendi sesini bul"), desc: L("It stops sounding like everyone else.", "Artık herkes gibi tınlamaz."), influence: "high", weight: 1, valence: 0.7, assumption: L("This branch assumes you keep making, not just planning.", "Bu dal, sadece plan yapmayıp üretmeye devam ettiğini varsayar.") },
      { title: L("Get your first harsh critique", "İlk sert eleştirini al"), desc: L("It stings. Then it sharpens.", "Canını yakar. Sonra keskinleştirir."), influence: "medium", weight: 0.6, valence: -0.1 },
      { title: L("One piece resonates", "Bir eser yankı bulur"), desc: L("Strangers feel what you felt.", "Yabancılar senin hissettiğini hisseder."), influence: "high", weight: 0.7, valence: 0.7 },
    ]},
    { id: "community", templates: [
      { title: L("Find a small audience", "Küçük bir kitle bul"), desc: L("A few hundred people who wait for the next one.", "Sonrakini bekleyen birkaç yüz kişi."), influence: "high", weight: 1, valence: 0.7 },
      { title: L("Collaborate with someone better", "Senden iyi biriyle çalış"), desc: L("Their level pulls yours up.", "Onun seviyesi seninkini yukarı çeker."), influence: "high", weight: 0.7, valence: 0.7 },
      { title: L("Get asked to make it for money", "Para karşılığı yapman istensin"), desc: L("The hobby gets a price tag.", "Hobiye bir fiyat etiketi yapışır."), influence: "high", weight: 0.6, valence: 0.7 },
    ]},
    { id: "opportunity", templates: [
      { title: L("Something you made travels far", "Yaptığın bir şey çok uzağa gitsin"), desc: L("It reaches rooms you'll never see.", "Asla göremeyeceğin odalara ulaşır."), influence: "high", weight: 0.9, valence: 0.8 },
      { title: L("Turn it into a real body of work", "Gerçek bir külliyata dönüştür"), desc: L("Scattered pieces become a whole.", "Dağınık parçalar bir bütüne dönüşür."), influence: "high", weight: 0.7, valence: 0.7 },
      { title: L("Teach what you learned", "Öğrendiğini öğret"), desc: L("The making becomes a giving.", "Üretmek bir vermeye dönüşür."), influence: "medium", weight: 0.6, valence: 0.6 },
    ]},
    { id: "life-change", templates: [
      { title: L("Become known for it", "Bununla tanın"), desc: L("A name attached to a way of seeing.", "Bir görme biçimine yapışmış bir isim."), influence: "high", weight: 0.6, valence: 0.7 },
      { title: L("Make it your living", "Geçim kaynağın yap"), desc: L("The thing you loved now feeds you.", "Sevdiğin şey artık seni doyurur."), influence: "high", weight: 0.6, valence: 0.7 },
      { title: L("Leave a body of work behind", "Ardında bir eser bırak"), desc: L("Something that outlasts you.", "Senden uzun yaşayan bir şey."), influence: "high", weight: 0.5, valence: 0.8 },
    ]},
  ],
  divergent: [
    { title: L("A single post goes strangely viral", "Tek bir paylaşım tuhaf biçimde viral olsun"), desc: L("One night changes the scale of everything.", "Bir gece her şeyin ölçeğini değiştirir."), influence: "high", weight: 0.15, valence: 0.6 },
    { title: L("Someone you admire notices you", "Hayran olduğun biri seni fark etsin"), desc: L("A message you read ten times.", "On kez okuduğun bir mesaj."), influence: "high", weight: 0.15, valence: 0.8 },
  ],
  abandon: [
    { title: L("Let the project stall", "Projenin durmasına izin ver"), desc: L("The file sits, unopened, waiting.", "Dosya açılmadan bekler durur."), influence: "low", weight: 1, valence: -0.3 },
    { title: L("Keep it private forever", "Sonsuza dek kendine sakla"), desc: L("Made only for you. That counts too.", "Yalnızca senin için yapıldı. O da sayılır."), influence: "low", weight: 0.8, valence: 0.2 },
  ],
};

const generic: Domain = {
  id: "generic",
  label: "this choice",
  keywords: [],
  extractSubject: (t, locale) => capitalized(t, locale === "tr" ? "o" : "it"),
  stages: [
    { id: "first-steps", templates: [
      { title: L("The small choice sets a direction", "Küçük seçim bir yön belirler"), desc: L("Barely a nudge — but a nudge.", "Neredeyse bir dokunuş — ama yine de bir dokunuş."), influence: "medium", weight: 1, valence: 0.3 },
      { title: L("You notice a tiny difference", "Küçük bir fark fark edersin"), desc: L("Something in the day bends slightly.", "Günün içinde bir şey hafifçe bükülür."), influence: "low", weight: 0.8, valence: 0.3 },
      { title: L("It leads to a second choice", "İkinci bir seçime götürür"), desc: L("One decision breeds the next.", "Bir karar bir sonrakini doğurur."), influence: "medium", weight: 0.8, valence: 0.2 },
    ]},
    { id: "traction", templates: [
      { title: L("A new door appears", "Yeni bir kapı belirir"), desc: L("One that wasn't there this morning.", "Bu sabah orada olmayan bir kapı."), influence: "high", weight: 1, valence: 0.6, assumption: L("This branch assumes you keep following the thread.", "Bu dal, ipin ucunu bırakmadığını varsayar.") },
      { title: L("Nothing seems to happen", "Hiçbir şey olmuyor gibi görünür"), desc: L("The effects are hiding, not absent.", "Etkiler saklanıyor, yok değil."), influence: "low", weight: 0.6, valence: -0.1 },
      { title: L("You meet someone because of it", "Bu yüzden biriyle tanışırsın"), desc: L("A person you'd never have crossed.", "Yolun hiç kesişmeyecek biri."), influence: "high", weight: 0.7, valence: 0.6 },
    ]},
    { id: "community", templates: [
      { title: L("A small circle forms around it", "Etrafında küçük bir çevre oluşur"), desc: L("People pulled in by the same current.", "Aynı akıntının çektiği insanlar."), influence: "high", weight: 1, valence: 0.6 },
      { title: L("You commit a little further", "Biraz daha bağlanırsın"), desc: L("The choice starts to define you.", "Seçim seni tanımlamaya başlar."), influence: "medium", weight: 0.7, valence: 0.5 },
      { title: L("An unexpected chance opens", "Beklenmedik bir şans açılır"), desc: L("Luck favours the already-moving.", "Şans zaten hareket edenden yana."), influence: "high", weight: 0.6, valence: 0.7 },
    ]},
    { id: "opportunity", templates: [
      { title: L("It reshapes something bigger", "Daha büyük bir şeyi yeniden şekillendirir"), desc: L("The ripple reaches the shore.", "Dalga kıyıya ulaşır."), influence: "high", weight: 0.9, valence: 0.7 },
      { title: L("A turning point arrives", "Bir dönüm noktası gelir"), desc: L("A fork you can feel while standing in it.", "İçinde dururken hissedebildiğin bir çatal."), influence: "high", weight: 0.7, valence: 0.6 },
      { title: L("You almost turn back", "Neredeyse geri dönersin"), desc: L("The pull of the path not taken.", "Seçilmeyen yolun çekimi."), influence: "medium", weight: 0.5, valence: -0.1 },
    ]},
    { id: "life-change", templates: [
      { title: L("A different life takes shape", "Farklı bir hayat şekillenir"), desc: L("Traced back to one small morning.", "İzi küçük bir sabaha kadar sürülür."), influence: "high", weight: 0.7, valence: 0.7 },
      { title: L("You become someone slightly new", "Birazcık yeni biri olursun"), desc: L("The self, quietly rewritten.", "Benlik, sessizce yeniden yazılmış."), influence: "high", weight: 0.7, valence: 0.7 },
      { title: L("It becomes a story you tell", "Anlattığın bir hikâyeye dönüşür"), desc: L("'It all started when...'", "'Her şey şununla başladı...'"), influence: "medium", weight: 0.6, valence: 0.7 },
    ]},
  ],
  divergent: [
    { title: L("A coincidence you couldn't plan", "Planlayamayacağın bir tesadüf"), desc: L("The universe, showing its hand.", "Evren, elini açıyor."), influence: "high", weight: 0.15, valence: 0.6 },
    { title: L("An echo returns years later", "Bir yankı yıllar sonra geri döner"), desc: L("The choice, coming back around.", "Seçim, dönüp gelir."), influence: "medium", weight: 0.15, valence: 0.5 },
  ],
  abandon: [
    { title: L("It fades to nothing", "Hiçliğe karışır"), desc: L("The ripple flattens out.", "Dalga düzleşir."), influence: "low", weight: 1, valence: -0.2 },
    { title: L("It stays a quiet what-if", "Sessiz bir 'ya olsaydı' olarak kalır"), desc: L("A road you can still see behind you.", "Arkanda hâlâ görebildiğin bir yol."), influence: "low", weight: 0.8, valence: 0 },
  ],
};

// Evergreen "life goes on" chapters. Once a domain's arc is spent, the story
// keeps unfolding from these — so the choices never run out, and any path can
// always continue. Domain-agnostic on purpose: they follow anything.
export const CONTINUATION: Template[] = [
  { title: L("A quiet season passes", "Sessiz bir mevsim geçer"), desc: L("Nothing dramatic — but you are not the same after it.", "Dramatik bir şey yok — ama sonrasında aynı değilsin."), influence: "low", weight: 0.9, valence: 0.2 },
  { title: L("You meet someone who matters", "Önemli biriyle tanışırsın"), desc: L("A new person walks in and the story bends toward them.", "Yeni biri gelir ve hikâye ona doğru bükülür."), influence: "high", weight: 1, valence: 0.6 },
  { title: L("An old choice comes back around", "Eski bir seçim dönüp gelir"), desc: L("Something you decided long ago asks to be decided again.", "Uzun zaman önce verdiğin bir karar yeniden karşına çıkar."), influence: "high", weight: 0.7, valence: 0.3 },
  { title: L("You start over somewhere new", "Yeni bir yerde baştan başlarsın"), desc: L("A blank page, and the strange freedom of it.", "Boş bir sayfa ve onun tuhaf özgürlüğü."), influence: "high", weight: 0.7, valence: 0.5 },
  { title: L("A setback tests everything", "Bir aksilik her şeyi sınar"), desc: L("The ground gives way. What you built has to hold.", "Zemin çöker. Kurduğun şeyin dayanması gerekir."), influence: "high", weight: 0.7, valence: -0.3 },
  { title: L("You pass it on to someone else", "Onu bir başkasına aktarırsın"), desc: L("What you learned becomes a gift you hand forward.", "Öğrendiğin şey, ileriye uzattığın bir armağan olur."), influence: "medium", weight: 0.7, valence: 0.7 },
  { title: L("A door you'd forgotten reopens", "Unuttuğun bir kapı yeniden açılır"), desc: L("An opportunity you buried turns out to be alive.", "Gömdüğün bir fırsatın hâlâ hayatta olduğu ortaya çıkar."), influence: "high", weight: 0.6, valence: 0.6 },
  { title: L("You take a risk you once wouldn't", "Eskiden almayacağın bir riski alırsın"), desc: L("The cautious version of you stays behind.", "Senin ihtiyatlı hâlin geride kalır."), influence: "high", weight: 0.6, valence: 0.5 },
  { title: L("The world shifts under you", "Dünya ayağının altında kayar"), desc: L("Something outside your control rewrites the map.", "Kontrolün dışında bir şey haritayı yeniden çizer."), influence: "high", weight: 0.6, valence: -0.1 },
  { title: L("You look back and finally understand", "Geriye bakar ve sonunda anlarsın"), desc: L("The small decision, seen clearly at last.", "O küçük karar, sonunda net görülür."), influence: "medium", weight: 0.6, valence: 0.6 },
  { title: L("A new chapter quietly begins", "Sessizce yeni bir bölüm başlar"), desc: L("No announcement. Just a different tomorrow.", "Duyuru yok. Sadece farklı bir yarın."), influence: "medium", weight: 0.8, valence: 0.4 },
  { title: L("Something you made outlives the moment", "Yaptığın bir şey o anı aşar"), desc: L("It keeps going without you, in other hands.", "Sensiz, başka ellerde yaşamaya devam eder."), influence: "high", weight: 0.5, valence: 0.7 },
  { title: L("You choose, again", "Yeniden seçersin"), desc: L("Another small fork. Another whole future waiting.", "Bir küçük çatal daha. Bekleyen koca bir gelecek daha."), influence: "high", weight: 0.8, valence: 0.4 },
  { title: L("Everything turns on one small thing", "Her şey küçük bir şeye bağlanır"), desc: L("A tiny moment you almost didn't notice.", "Neredeyse fark etmediğin küçücük bir an."), influence: "high", weight: 0.6, valence: 0.4 },
];

// A second, contextual sentence appended to every chapter's description so the
// story reads with real texture — chosen from the node's own shape (how pivotal,
// how bright or hard, how far downstream), not written per-template.
type DetailBucket = "pivot" | "bright" | "hard" | "quiet" | "echo" | "forward";
const DETAIL: Record<DetailBucket, LStr[]> = {
  pivot: [
    L("This is one of the moments the whole story could turn on.", "Bütün hikâyenin dönebileceği anlardan biri bu."),
    L("A small hinge — but the door it swings is enormous.", "Küçük bir menteşe — ama açtığı kapı kocaman."),
    L("Everything that comes after leans on this one step.", "Sonrasında gelen her şey bu tek adıma yaslanıyor."),
    L("Later, you'll point to here and say: that's when it changed.", "Sonradan buraya işaret edip diyeceksin: işte o zaman değişti."),
    L("The kind of turn you only recognize looking back.", "Ancak geriye bakınca fark ettiğin türden bir dönemeç."),
    L("A quiet crossroads with the whole map hanging on it.", "Bütün haritanın asılı olduğu sessiz bir dörtyol."),
  ],
  bright: [
    L("It opens more than it closes.", "Kapattığından çoğunu açar."),
    L("The path quietly widens from here.", "Yol buradan sessizce genişler."),
    L("Something good gathers momentum in the background.", "Arka planda iyi bir şey hız kazanır."),
    L("A little more light gets in.", "İçeri biraz daha ışık sızar."),
    L("Doors you hadn't noticed start to appear.", "Fark etmediğin kapılar belirmeye başlar."),
    L("Momentum, at last, on your side.", "İvme, nihayet, senden yana."),
  ],
  hard: [
    L("Not every turn is kind; this one asks something of you.", "Her dönemeç nazik değildir; bu senden bir şey ister."),
    L("The ground shifts, and you have to find your footing again.", "Zemin kayar ve yeniden dengeni bulman gerekir."),
    L("A harder stretch of road — but the story doesn't end here.", "Yolun daha zorlu bir kısmı — ama hikâye burada bitmez."),
    L("It takes more than you expected to give.", "Vermeyi beklediğinden fazlasını alır."),
    L("You'll carry this one for a while.", "Bunu bir süre taşıyacaksın."),
    L("The cost is real, and so is what's on the other side of it.", "Bedeli gerçek, öte yanındaki de öyle."),
  ],
  quiet: [
    L("Nothing announces itself; the change is almost invisible.", "Hiçbir şey kendini duyurmaz; değişim neredeyse görünmez."),
    L("An ordinary-seeming step, easy to overlook — and easy to underestimate.", "Sıradan görünen, gözden kaçması kolay bir adım — ve hafife alınması da kolay."),
    L("Small, unhurried, and quietly load-bearing.", "Küçük, telaşsız ve sessizce her şeyi taşıyan."),
    L("It slips by almost unnoticed, and matters anyway.", "Neredeyse fark edilmeden geçer, ama yine de önemlidir."),
    L("A plain-looking day doing quiet, important work.", "Sıradan görünen bir gün, sessiz ve önemli bir iş görüyor."),
    L("No drama here — just the slow accumulation of a life.", "Burada dram yok — sadece bir hayatın ağır ağır birikmesi."),
  ],
  echo: [
    L("Far downstream now — yet you can still trace it to that first small choice.", "Artık çok ilerdesin — ama izini hâlâ o ilk küçük seçime kadar sürebilirsin."),
    L("The origin feels distant, and yet it is all still one thread.", "Başlangıç uzak görünüyor, ama hepsi hâlâ tek bir ip."),
    L("One decision, rippling out this far.", "Tek bir karar, bu kadar uzağa dalga dalga yayılıyor."),
    L("Hard to believe it all started so small.", "Her şeyin bu kadar küçük başladığına inanmak güç."),
    L("The first wingbeat is a long way back now.", "İlk kanat çırpışı artık çok gerilerde."),
    L("Still the same story, just much further along.", "Hâlâ aynı hikâye, sadece çok daha ileride."),
  ],
  // A forward-looking closing beat, appended so each chapter reads as a paragraph.
  forward: [
    L("What it leads to, you can't quite see from here.", "Nereye götürdüğünü buradan tam göremezsin."),
    L("The next turn is already forming, out of sight.", "Sıradaki dönemeç, görüş dışında çoktan şekilleniyor."),
    L("From here, more than one road quietly opens.", "Buradan birden fazla yol sessizce açılıyor."),
    L("It leaves a mark you'll only read much later.", "Ancak çok sonra okuyacağın bir iz bırakıyor."),
    L("Small now — but it keeps moving, and so do you.", "Şimdilik küçük — ama durmadan ilerliyor, sen de öyle."),
    L("Whatever comes next, this is quietly underneath it.", "Sırada ne varsa, sessizce altında bu var."),
  ],
};

// Choose which contextual sentence to append — as a language-independent ref, so
// it can be resolved in either language later.
export function pickDetailRef(
  valence: number, influence: Influence, depth: number, rand1: number, rand2: number,
): [string, number] {
  let bucket: DetailBucket;
  if (depth >= 6 && rand1 < 0.4) bucket = "echo";
  else if (influence === "high" && valence >= 0.3) bucket = "pivot";
  else if (valence <= -0.2) bucket = "hard";
  else if (valence >= 0.3) bucket = "bright";
  else bucket = "quiet";
  return [bucket, Math.floor(rand2 * DETAIL[bucket].length)];
}

export function pickForwardRef(rand: number): [string, number] {
  return ["forward", Math.floor(rand * DETAIL.forward.length)];
}

export function resolveDetail(ref: [string, number], locale: Locale): string {
  const pool = DETAIL[ref[0] as DetailBucket];
  return resolve(pool[ref[1]] ?? pool[0], locale);
}

// Endings. The story is finite, but where it lands should never feel the same
// twice — so this pool is deliberately wide in tone: triumphant, bittersweet,
// quiet, ironic, full-circle, tender, wandering. One is chosen when a path
// finally settles (only ever deep in the story).
export const ENDINGS: Template[] = [
  { title: L("And it all quietly worked out", "Ve her şey sessizce yoluna girdi"), desc: L("No fireworks — just a life that fits. You stopped waiting for it to begin and noticed it already had.", "Havai fişek yok — sadece sana uyan bir hayat. Başlamasını beklemeyi bıraktın ve çoktan başlamış olduğunu fark ettin."), influence: "high", weight: 1, valence: 0.8 },
  { title: L("You won something, and lost something", "Bir şey kazandın, bir şey kaybettin"), desc: L("The trade was real, and you'd make it again. Some doors only open as others close behind you.", "Takas gerçekti ve yine yapardın. Bazı kapılar, ancak arkandakiler kapanınca açılır."), influence: "high", weight: 0.9, valence: 0.2 },
  { title: L("You ended up where you started — changed", "Başladığın yere döndün — değişmiş olarak"), desc: L("The place is the same; you are not. The whole long way around was the point.", "Yer aynı; sen değil. O upuzun dolambaç, işin ta kendisiydi."), influence: "high", weight: 0.8, valence: 0.6 },
  { title: L("An ordinary, good life", "Sıradan, güzel bir hayat"), desc: L("Nothing a stranger would write about, and everything you'd choose again. The small decision grew quiet roots.", "Bir yabancının hakkında yazacağı hiçbir şey yok, ama yeniden seçeceğin her şey var. O küçük karar sessiz kökler saldı."), influence: "medium", weight: 0.9, valence: 0.7 },
  { title: L("You left something behind that outlasts you", "Ardında senden uzun yaşayacak bir şey bıraktın"), desc: L("Other hands carry it now, in rooms you'll never enter. That is a kind of immortality.", "Artık onu başka eller taşıyor, hiç girmeyeceğin odalarda. Bu da bir tür ölümsüzlük."), influence: "high", weight: 0.7, valence: 0.8 },
  { title: L("You became a stranger to your old self", "Eski hâline yabancı biri oldun"), desc: L("The person who made that first choice wouldn't recognize you. They'd be proud, and a little scared.", "O ilk seçimi yapan kişi seni tanıyamazdı. Gurur duyardı — ve biraz da korkardı."), influence: "high", weight: 0.8, valence: 0.6 },
  { title: L("It cost you — and you'd do it again", "Sana pahalıya patladı — ve yine yapardın"), desc: L("The scar is real; so is the reason for it. Not every ending is soft, and this one earned its weight.", "Yara gerçek; sebebi de öyle. Her son yumuşak değildir, ve bu son ağırlığını hak etti."), influence: "high", weight: 0.7, valence: -0.1 },
  { title: L("In the end, it was about a person", "Sonunda mesele bir insandı"), desc: L("Everything else was scaffolding around a single face. You would trade all of it to keep that.", "Geri kalan her şey, tek bir yüzün etrafındaki iskeleydi. Onu korumak için hepsini verirdin."), influence: "high", weight: 0.8, valence: 0.8 },
  { title: L("The thing you feared became the thing you're known for", "Korktuğun şey, seni tanıtan şey oldu"), desc: L("Life has a sense of irony, and it spent it on you. You laughed, eventually.", "Hayatın ironi damarı var ve onu senin üstünde harcadı. Sonunda güldün."), influence: "high", weight: 0.6, valence: 0.5 },
  { title: L("You made peace with the road not taken", "Gitmediğin yolla barıştın"), desc: L("You still glance at that other door — but only sometimes, and without ache. Enough was, in the end, enough.", "O öteki kapıya hâlâ bakıyorsun — ama sadece ara sıra ve sızlamadan. Yeterli olan, sonunda, yeterliydi."), influence: "medium", weight: 0.7, valence: 0.4 },
  { title: L("Strangers live differently because of you", "Yabancılar senin yüzünden farklı yaşıyor", ), desc: L("You'll never meet most of them, and they'll never know your name. The ripple went further than the stone ever could.", "Çoğuyla hiç tanışmayacaksın, adını da hiç bilmeyecekler. Dalga, taşın gidebileceğinden çok daha uzağa gitti."), influence: "high", weight: 0.6, valence: 0.7 },
  { title: L("You're still going — lighter now", "Hâlâ yürüyorsun — artık daha hafif"), desc: L("There's no tidy bow on it, and you've stopped needing one. The story simply keeps its own good pace.", "Üstünde düzgün bir fiyonk yok ve artık buna ihtiyacın da kalmadı. Hikâye kendi güzel temposunda akıp gidiyor."), influence: "medium", weight: 0.8, valence: 0.5 },
  { title: L("Nothing you planned, everything you needed", "Planladığın hiçbir şey, ihtiyacın olan her şey"), desc: L("The map you drew at the start is unrecognizable now. Somehow you arrived anyway.", "Başta çizdiğin harita şimdi tanınmaz hâlde. Yine de bir şekilde vardın."), influence: "high", weight: 0.8, valence: 0.7 },
  { title: L("You start one last time, and it's enough", "Son bir kez başlıyorsun, ve bu yetiyor"), desc: L("Older, slower, surer. You know now that beginning again was never failure — it was the whole trick.", "Daha yaşlı, daha yavaş, daha emin. Artık biliyorsun ki yeniden başlamak hiç yenilgi değildi — bütün marifet oydu."), influence: "high", weight: 0.7, valence: 0.6 },
  { title: L("You never found out what it all meant", "Hepsinin ne anlama geldiğini hiç öğrenemedin"), desc: L("Some stories don't resolve; they just accumulate. You decided that was allowed.", "Bazı hikâyeler çözülmez; sadece birikir. Buna izin verildiğine karar verdin."), influence: "medium", weight: 0.6, valence: 0.1 },
  { title: L("And that, in the end, was that", "Ve işte, sonunda, hepsi buydu"), desc: L("One small decision, followed all the way down to here. It was never going to be nothing.", "Küçük bir karar, ta buraya kadar sonuna dek izlendi. Bunun bir hiç olması zaten mümkün değildi."), influence: "high", weight: 0.9, valence: 0.5 },
];

export const DOMAINS: Domain[] = [
  language, tech, career, relocation, social, health, creative, generic,
];

export function detectDomain(text: string): Domain {
  const low = text.toLowerCase();
  let best: Domain = generic;
  let bestScore = 0;
  for (const d of DOMAINS) {
    let score = 0;
    for (const k of d.keywords) if (low.includes(k)) score += k.includes(" ") ? 2 : 1;
    if (score > bestScore) {
      bestScore = score;
      best = d;
    }
  }
  return best;
}

export function fillPlaceholders(text: string, subject: string, city: string): string {
  return text.replace(/\{subject\}/g, subject).replace(/\{city\}/g, city);
}

export function pickCity(seed: number): string {
  return CITIES[seed % CITIES.length];
}
