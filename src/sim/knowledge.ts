import type { Influence, LStr } from "./types";

export type Locale = "en" | "tr";
export type { LStr };

const L = (en: string, tr: string): LStr => ({ en, tr });
export const resolve = (s: LStr, locale: Locale): string => s[locale];

// Plain, concrete templates. Each node draws its children from the next stage,
// so chains read as cause -> effect.

export interface Template {
  title: LStr;
  desc: LStr;
  influence: Influence;
  weight: number;
  valence: number; // -1 rough .. +1 good, used for the futures field and ending tone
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
      { title: L("Practice 10 minutes a day", "Günde 10 dakika çalış"), desc: L("You set a small daily habit. Ten minutes, most days.", "Küçük bir günlük alışkanlık kurarsın. Çoğu gün on dakika."), influence: "medium", weight: 1, valence: 0.4 },
      { title: L("Use a flashcard app", "Kelime kartı uygulaması kullan"), desc: L("You start learning words on an app. The first hundred stick.", "Bir uygulamada kelime öğrenmeye başlarsın. İlk yüz kelime aklında kalır."), influence: "low", weight: 0.9, valence: 0.2 },
      { title: L("Watch shows in {subject}", "{subject} dizileri izle"), desc: L("You watch shows with subtitles. Your ear starts to get used to it.", "Altyazılı diziler izlersin. Kulağın yavaş yavaş alışır."), influence: "low", weight: 0.8, valence: 0.3 },
      { title: L("Book a weekly online tutor", "Haftalık online öğretmen tut"), desc: L("You find a cheap tutor online and meet once a week.", "İnternetten uygun bir öğretmen bulur, haftada bir görüşürsün."), influence: "medium", weight: 0.7, valence: 0.5 },
      { title: L("Change your phone's language", "Telefonunun dilini değiştir"), desc: L("You switch your phone to {subject}. You pick up words without trying.", "Telefonunu {subject}'ye alırsın. Uğraşmadan kelime kaparsın."), influence: "low", weight: 0.6, valence: 0.3 },
      { title: L("Label things around the house", "Evdeki eşyaları etiketle"), desc: L("Sticky notes on the fridge, the door, the mirror.", "Buzdolabında, kapıda, aynada yapışkan notlar."), influence: "low", weight: 0.6, valence: 0.3 },
      { title: L("Learn the first 20 phrases", "İlk 20 kalıbı öğren"), desc: L("Hello, thanks, where is — the ones you'll actually use.", "Merhaba, teşekkürler, nerede — gerçekten kullanacakların."), influence: "medium", weight: 0.7, valence: 0.4 },
    ]},
    { id: "traction", templates: [
      { title: L("Follow basic conversations", "Basit sohbetleri takip et"), desc: L("You start to catch the general idea when people talk.", "İnsanlar konuşurken genel fikri yakalamaya başlarsın."), influence: "medium", weight: 1, valence: 0.6, assumption: L("Assumes you keep a steady daily habit.", "İstikrarlı bir günlük çalışmayı varsayar.") },
      { title: L("Hit a plateau", "Bir platoya takıl"), desc: L("Progress slows down. You feel stuck for a while.", "İlerleme yavaşlar. Bir süre tıkanmış hissedersin."), influence: "medium", weight: 0.6, valence: -0.2 },
      { title: L("Have your first real chat", "İlk gerçek sohbetini yap"), desc: L("You talk to someone for a few minutes and it works.", "Biriyle birkaç dakika konuşursun ve tutar."), influence: "high", weight: 0.8, valence: 0.6 },
      { title: L("Get corrected a lot", "Sürekli düzeltil"), desc: L("People fix your mistakes. It's a bit awkward but it helps.", "İnsanlar hatalarını düzeltir. Biraz utandırıcı ama işe yarar."), influence: "low", weight: 0.6, valence: 0.1 },
      { title: L("Read a whole page alone", "Tek başına koca bir sayfa oku"), desc: L("You finish a page without reaching for the dictionary.", "Sözlüğe uzanmadan bir sayfayı bitirirsin."), influence: "medium", weight: 0.7, valence: 0.6 },
      { title: L("Catch a word in a song", "Bir şarkıda kelime yakala"), desc: L("A lyric suddenly makes sense mid-song.", "Şarkının ortasında bir söz birden anlam kazanır."), influence: "low", weight: 0.5, valence: 0.5 },
    ]},
    { id: "community", templates: [
      { title: L("Join a practice group", "Bir pratik grubuna katıl"), desc: L("You join a group that meets to practice, and you keep going.", "Pratik için buluşan bir gruba katılır ve devam edersin."), influence: "high", weight: 1, valence: 0.6, assumption: L("Assumes you keep showing up.", "Gelmeye devam ettiğini varsayar.") },
      { title: L("Find an exchange partner", "Bir dil değişim partneri bul"), desc: L("You find someone to practice with a couple times a week.", "Haftada birkaç kez pratik yapacak birini bulursun."), influence: "high", weight: 0.9, valence: 0.7 },
      { title: L("Message a native speaker", "Bir ana dili konuşana yaz"), desc: L("You start chatting with a native speaker online.", "İnternette ana dili konuşan biriyle yazışmaya başlarsın."), influence: "medium", weight: 0.8, valence: 0.5 },
      { title: L("Make a friend who speaks it", "Bu dili konuşan bir dost edin"), desc: L("You become friends with someone who speaks {subject}.", "{subject} konuşan biriyle arkadaş olursun."), influence: "high", weight: 0.7, valence: 0.7 },
      { title: L("Go to a language meetup", "Bir dil buluşmasına git"), desc: L("A room full of learners. You're not the only beginner.", "Öğrencilerle dolu bir oda. Tek acemi sen değilsin."), influence: "medium", weight: 0.8, valence: 0.5 },
      { title: L("Get teased, kindly", "Şakayla takıl"), desc: L("Someone laughs at your accent, then helps you fix it.", "Biri aksanına güler, sonra düzeltmene yardım eder."), influence: "low", weight: 0.6, valence: 0.3 },
    ]},
    { id: "opportunity", templates: [
      { title: L("Get invited to visit {city}", "{city} şehrine davet edil"), desc: L("Someone invites you to come and visit {city}.", "Biri seni {city} şehrine gelip görmeye davet eder."), influence: "high", weight: 0.9, valence: 0.8 },
      { title: L("Apply for a program abroad", "Yurt dışında bir programa başvur"), desc: L("You apply for a study or work program in another country.", "Başka bir ülkede okul ya da iş programına başvurursun."), influence: "high", weight: 0.8, valence: 0.7, assumption: L("Assumes you go for it when the chance shows up.", "Fırsat çıktığında peşinden gittiğini varsayar.") },
      { title: L("Use it at work", "İşte kullan"), desc: L("You get to use {subject} in your job.", "İşinde {subject} kullanma fırsatı bulursun."), influence: "high", weight: 0.7, valence: 0.6 },
      { title: L("Meet someone you like", "Hoşlandığın biriyle tanış"), desc: L("You meet someone you click with, and you speak {subject} together.", "Anlaştığın biriyle tanışır, birlikte {subject} konuşursunuz."), influence: "high", weight: 0.7, valence: 0.8 },
      { title: L("Read a book in {subject}", "{subject} bir kitap oku"), desc: L("You finish your first real book in the language.", "Dilde ilk gerçek kitabını bitirirsin."), influence: "medium", weight: 0.7, valence: 0.7 },
      { title: L("Interpret for a friend", "Bir arkadaşına çevirmenlik yap"), desc: L("You step in and translate when someone needs it.", "Biri ihtiyaç duyduğunda araya girer, çeviri yaparsın."), influence: "medium", weight: 0.6, valence: 0.6 },
    ]},
    { id: "life-change", templates: [
      { title: L("Move to {city}", "{city} şehrine taşın"), desc: L("You move to {city} and start a life there.", "{city} şehrine taşınır, orada bir hayat kurarsın."), influence: "high", weight: 0.8, valence: 0.7 },
      { title: L("Use {subject} at work every day", "Her gün işte {subject} kullan"), desc: L("{subject} becomes part of your daily job.", "{subject} günlük işinin bir parçası olur."), influence: "high", weight: 0.7, valence: 0.6 },
      { title: L("Live in two languages", "İki dilde yaşa"), desc: L("You end up living your life in two languages.", "Hayatını iki dilde yaşar hâle gelirsin."), influence: "high", weight: 0.7, valence: 0.8 },
      { title: L("Travel for a few months", "Birkaç ay seyahat et"), desc: L("You travel for a few months and get by just fine.", "Birkaç ay seyahat eder, gayet rahat idare edersin."), influence: "high", weight: 0.6, valence: 0.7 },
      { title: L("Raise kids who speak it too", "Çocuklarına da öğret"), desc: L("The language you chose gets passed down.", "Seçtiğin dil bir sonraki nesle geçer."), influence: "high", weight: 0.5, valence: 0.8 },
      { title: L("Dream in the new language", "Yeni dilde rüya gör"), desc: L("Your mind runs in two languages now, even asleep.", "Zihnin artık iki dilde çalışır, uykuda bile."), influence: "high", weight: 0.6, valence: 0.7 },
    ]},
  ],
  divergent: [
    { title: L("Help a stranger who's stuck", "Zorda kalan bir yabancıya yardım et"), desc: L("You translate for someone at the right moment.", "Doğru anda birine çevirmenlik yaparsın."), influence: "medium", weight: 0.2, valence: 0.6 },
  ],
  abandon: [
    { title: L("Let it slide", "Askıya al"), desc: L("You stop practicing and the app notifications pile up.", "Çalışmayı bırakırsın, uygulama bildirimleri birikir."), influence: "low", weight: 1, valence: -0.3 },
    { title: L("Keep a few travel phrases", "Seyahat için birkaç kalıp öğren"), desc: L("Not fluent, but you can order food and ask directions.", "Akıcı değil ama yemek söyleyip yol sorabilirsin."), influence: "low", weight: 0.8, valence: 0.1 },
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
      { title: L("Finish the first tutorial", "İlk dersi bitir"), desc: L("You get 'hello world' running. Something clicks.", "'Merhaba dünya'yı çalıştırırsın. Bir şey oturur."), influence: "medium", weight: 1, valence: 0.5 },
      { title: L("Break something, then fix it", "Bir şeyi boz, sonra düzelt"), desc: L("Your first real bug. Fixing it feels good.", "İlk gerçek hatan. Düzeltmek iyi hissettirir."), influence: "medium", weight: 0.9, valence: 0.4 },
      { title: L("Code a little most nights", "Çoğu gece biraz kod yaz"), desc: L("The editor stops feeling strange after a while.", "Bir süre sonra editör sana yabancı gelmez."), influence: "low", weight: 0.8, valence: 0.3 },
      { title: L("Follow along with a course", "Bir kursu takip et"), desc: L("You work through an online course, step by step.", "Bir online kursu adım adım bitirirsin."), influence: "low", weight: 0.7, valence: 0.3 },
      { title: L("Set up your first real editor", "İlk düzgün editörünü kur"), desc: L("You get the tools working the way pros do.", "Araçları profesyonellerin kullandığı gibi ayarlarsın."), influence: "low", weight: 0.6, valence: 0.3 },
      { title: L("Rebuild someone else's app", "Başkasının uygulamasını baştan yap"), desc: L("You copy a project line by line to see how it works.", "Nasıl çalıştığını görmek için bir projeyi satır satır kopyalarsın."), influence: "medium", weight: 0.7, valence: 0.4 },
    ]},
    { id: "traction", templates: [
      { title: L("Build a small project that works", "Çalışan küçük bir proje yap"), desc: L("It's rough, but it runs, and you made it.", "Baştan savma ama çalışıyor, üstelik sen yaptın."), influence: "high", weight: 1, valence: 0.7, assumption: L("Assumes you keep building, not just watching tutorials.", "Sadece ders izlemeyip üretmeye devam ettiğini varsayar.") },
      { title: L("Get stuck for a week", "Bir hafta tıkan"), desc: L("You hit a wall and can't move past it for days.", "Bir duvara toslar, günlerce ilerleyemezsin."), influence: "medium", weight: 0.6, valence: -0.2 },
      { title: L("Read other people's code", "Başkalarının kodunu oku"), desc: L("You start to see what good code looks like.", "İyi kodun neye benzediğini görmeye başlarsın."), influence: "medium", weight: 0.7, valence: 0.4 },
      { title: L("Automate a boring task", "Sıkıcı bir işi otomatikleştir"), desc: L("You write a small script that saves you time.", "Sana zaman kazandıran küçük bir betik yazarsın."), influence: "medium", weight: 0.7, valence: 0.6 },
      { title: L("Ask your first good question", "İlk iyi soruyu sor"), desc: L("You learn to ask in a way people can actually answer.", "İnsanların cevaplayabileceği şekilde sormayı öğrenirsin."), influence: "medium", weight: 0.6, valence: 0.4 },
      { title: L("Rewrite your old code", "Eski kodunu baştan yaz"), desc: L("You look back at last month's work and cringe — then fix it.", "Geçen ayki işine bakıp utanır, sonra düzeltirsin."), influence: "medium", weight: 0.6, valence: 0.4 },
    ]},
    { id: "community", templates: [
      { title: L("Push your first repo to GitHub", "İlk projeni GitHub'a yükle"), desc: L("Your work is public for the first time.", "İşin ilk kez herkese açık olur."), influence: "high", weight: 1, valence: 0.6 },
      { title: L("Answer a question online", "İnternette bir soru cevapla"), desc: L("You know enough to help someone else now.", "Artık başkasına yardım edecek kadar biliyorsun."), influence: "medium", weight: 0.7, valence: 0.5 },
      { title: L("Contribute to an open project", "Açık bir projeye katkı yap"), desc: L("Someone merges your first contribution.", "Biri ilk katkını projeye ekler."), influence: "high", weight: 0.6, valence: 0.7, assumption: L("Assumes you keep taking part.", "Katılmaya devam ettiğini varsayar.") },
      { title: L("Meet other developers", "Başka geliştiricilerle tanış"), desc: L("You join a community and make a few contacts.", "Bir topluluğa katılır, birkaç bağlantı edinirsin."), influence: "medium", weight: 0.7, valence: 0.5 },
      { title: L("Go to a hackathon", "Bir hackathon'a git"), desc: L("A weekend of building with strangers who get it.", "Anlayan yabancılarla bir hafta sonu üretim."), influence: "high", weight: 0.7, valence: 0.6 },
      { title: L("Write about what you learned", "Öğrendiğini yaz"), desc: L("A blog post helps someone, and helps you think.", "Bir yazı birine yardım eder, düşünmene de yarar."), influence: "medium", weight: 0.6, valence: 0.5 },
    ]},
    { id: "opportunity", templates: [
      { title: L("Land a first interview", "İlk görüşmeyi al"), desc: L("Someone wants to pay you to do this.", "Biri bunu yapman için sana para vermek ister."), influence: "high", weight: 0.9, valence: 0.7 },
      { title: L("Ship something people use", "İnsanların kullandığı bir şey yayınla"), desc: L("A few strangers start using what you built.", "Birkaç yabancı yaptığın şeyi kullanmaya başlar."), influence: "high", weight: 0.8, valence: 0.8 },
      { title: L("Get an internship offer", "Bir staj teklifi al"), desc: L("The hobby turns into an actual job offer.", "Hobi gerçek bir iş teklifine dönüşür."), influence: "high", weight: 0.7, valence: 0.8, assumption: L("Assumes you apply widely and keep going after rejections.", "Çok başvurup retlerden sonra pes etmediğini varsayar.") },
      { title: L("Freelance on the side", "Yan işte serbest çalış"), desc: L("You take a small paid project on the side.", "Yan tarafta küçük, ücretli bir iş alırsın."), influence: "medium", weight: 0.7, valence: 0.6 },
      { title: L("Win a small competition", "Küçük bir yarışma kazan"), desc: L("Your project places, and people notice.", "Projen derece yapar, insanlar fark eder."), influence: "high", weight: 0.6, valence: 0.7 },
      { title: L("Get your first real user", "İlk gerçek kullanıcını al"), desc: L("A stranger emails to say your thing helped them.", "Bir yabancı, yaptığın şeyin işine yaradığını yazar."), influence: "high", weight: 0.7, valence: 0.8 },
    ]},
    { id: "life-change", templates: [
      { title: L("Change careers", "Kariyerini değiştir"), desc: L("You switch into a job writing software.", "Yazılım yazdığın bir işe geçersin."), influence: "high", weight: 0.8, valence: 0.7 },
      { title: L("Start your own thing", "Kendi işini kur"), desc: L("You build a product or a small company of your own.", "Kendi ürününü ya da küçük şirketini kurarsın."), influence: "high", weight: 0.6, valence: 0.7 },
      { title: L("Become the person who mentors", "Yol gösteren kişi ol"), desc: L("You start helping beginners the way you were helped.", "Sana yardım edildiği gibi yeni başlayanlara yardım edersin."), influence: "high", weight: 0.6, valence: 0.8 },
      { title: L("Work remotely from anywhere", "Her yerden uzaktan çalış"), desc: L("Your work stops depending on where you live.", "İşin nerede yaşadığına bağlı olmaktan çıkar."), influence: "high", weight: 0.6, valence: 0.7 },
      { title: L("Lead a team one day", "Bir gün bir ekibe liderlik et"), desc: L("You go from writing code to guiding people.", "Kod yazmaktan insanlara yol göstermeye geçersin."), influence: "high", weight: 0.5, valence: 0.6 },
      { title: L("Build a tool thousands use", "Binlerce kişinin kullandığı bir araç yap"), desc: L("Something you made becomes part of others' daily work.", "Yaptığın bir şey başkalarının günlük işinin parçası olur."), influence: "high", weight: 0.5, valence: 0.8 },
    ]},
  ],
  divergent: [
    { title: L("Meet a co-founder online", "İnternette bir ortak bul"), desc: L("A chat thread turns into a project together.", "Bir sohbet, birlikte bir projeye dönüşür."), influence: "high", weight: 0.15, valence: 0.7 },
  ],
  abandon: [
    { title: L("Drift back to old habits", "Eski alışkanlıklara dön"), desc: L("You stop opening the editor and it fades out.", "Editörü açmayı bırakırsın, iş yavaşça söner."), influence: "low", weight: 1, valence: -0.3 },
    { title: L("Keep it as a hobby", "Hobi olarak tut"), desc: L("You still tinker now and then, just for fun.", "Ara sıra keyfine kurcalamaya devam edersin."), influence: "low", weight: 0.8, valence: 0.1 },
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
      { title: L("Send the application", "Başvuruyu gönder"), desc: L("You hit submit before you can talk yourself out of it.", "Kendini vazgeçirmeden gönder'e basarsın."), influence: "medium", weight: 1, valence: 0.4 },
      { title: L("Prepare properly", "Düzgünce hazırlan"), desc: L("You do the homework and feel more ready.", "Ödevini yapar, daha hazır hissedersin."), influence: "medium", weight: 0.8, valence: 0.4 },
      { title: L("Ask someone for advice", "Birinden tavsiye iste"), desc: L("A short chat changes how you approach it.", "Kısa bir sohbet yaklaşımını değiştirir."), influence: "low", weight: 0.7, valence: 0.4 },
      { title: L("Update your CV", "CV'ni güncelle"), desc: L("You clean up your CV and put it out there.", "CV'ni toparlar, ortaya koyarsın."), influence: "low", weight: 0.7, valence: 0.3 },
      { title: L("Practice your answers out loud", "Cevaplarını yüksek sesle çalış"), desc: L("You rehearse until the nerves settle a little.", "Heyecan biraz yatışana kadar prova yaparsın."), influence: "low", weight: 0.6, valence: 0.3 },
      { title: L("Reach out to someone inside", "İçeriden birine ulaş"), desc: L("You message a person who already works there.", "Orada çalışan birine mesaj atarsın."), influence: "medium", weight: 0.7, valence: 0.4 },
    ]},
    { id: "traction", templates: [
      { title: L("Get the interview", "Mülakatı al"), desc: L("They want to talk. That's further than last week.", "Konuşmak isterler. Geçen haftadan ileridesin."), influence: "high", weight: 1, valence: 0.6, assumption: L("Assumes your application stood out enough to move on.", "Başvurunun ilerleyecek kadar öne çıktığını varsayar.") },
      { title: L("Get turned down", "Reddedil"), desc: L("You don't get it. It stings, but you learn something.", "Alamazsın. Canını yakar ama bir şey öğrenirsin."), influence: "medium", weight: 0.6, valence: -0.3 },
      { title: L("Get referred by someone", "Biri seni tavsiye eder"), desc: L("A contact puts in a good word for you.", "Bir tanıdık senin için iyi bir söz söyler."), influence: "high", weight: 0.6, valence: 0.7 },
      { title: L("Do a trial task", "Deneme görevi yap"), desc: L("They give you a small task to see how you work.", "Nasıl çalıştığını görmek için sana küçük bir görev verirler."), influence: "medium", weight: 0.6, valence: 0.3 },
      { title: L("Nail the second round", "İkinci turu geç"), desc: L("The harder interview goes better than the first.", "Zor mülakat ilkinden iyi geçer."), influence: "high", weight: 0.6, valence: 0.6 },
      { title: L("Negotiate the offer", "Teklifi pazarlık et"), desc: L("You ask for more, and it doesn't fall apart.", "Daha fazlasını istersin ve iş bozulmaz."), influence: "high", weight: 0.6, valence: 0.6 },
    ]},
    { id: "community", templates: [
      { title: L("Meet your future team", "Gelecekteki ekibinle tanış"), desc: L("You meet the people you'd work with day to day.", "Her gün birlikte çalışacağın insanlarla tanışırsın."), influence: "high", weight: 1, valence: 0.6 },
      { title: L("Find a mentor", "Bir mentor bul"), desc: L("Someone senior takes an interest in you.", "Kıdemli biri seninle ilgilenir."), influence: "high", weight: 0.7, valence: 0.7, assumption: L("Assumes it grows into a real relationship.", "Gerçek bir ilişkiye dönüştüğünü varsayar.") },
      { title: L("Become known for one thing", "Bir şeyle tanın"), desc: L("You get good at something people rely on you for.", "İnsanların sana güvendiği bir konuda iyi olursun."), influence: "medium", weight: 0.7, valence: 0.6 },
      { title: L("Make a work friend", "İşte bir dost edin"), desc: L("You click with a coworker and it makes work easier.", "Bir iş arkadaşınla anlaşır, iş kolaylaşır."), influence: "medium", weight: 0.7, valence: 0.6 },
      { title: L("Speak up in a big meeting", "Büyük bir toplantıda söz al"), desc: L("You say the thing everyone was thinking.", "Herkesin düşündüğü şeyi sen söylersin."), influence: "medium", weight: 0.6, valence: 0.5 },
      { title: L("Get pulled onto a key project", "Önemli bir projeye çekil"), desc: L("They want you on the thing that matters.", "Seni önemli işin içinde isterler."), influence: "high", weight: 0.7, valence: 0.6 },
    ]},
    { id: "opportunity", templates: [
      { title: L("Get real responsibility", "Gerçek sorumluluk al"), desc: L("They trust you with something that matters.", "Önemli bir şeyi sana emanet ederler."), influence: "high", weight: 0.9, valence: 0.7 },
      { title: L("Relocate for the job", "İş için taşın"), desc: L("The job comes with a move to a new city.", "İş, yeni bir şehre taşınmayı da getirir."), influence: "high", weight: 0.6, valence: 0.6 },
      { title: L("Turn it into a full offer", "Tam teklife dönüştür"), desc: L("The temporary role becomes permanent.", "Geçici rol kalıcı olur."), influence: "high", weight: 0.7, valence: 0.8 },
      { title: L("Get a raise or promotion", "Zam ya da terfi al"), desc: L("Your work pays off with a step up.", "İşin bir üst basamakla karşılığını bulur."), influence: "high", weight: 0.7, valence: 0.7 },
      { title: L("Get headhunted", "Aranıp teklif al"), desc: L("Someone from outside reaches out with an offer.", "Dışarıdan biri bir teklifle ulaşır."), influence: "high", weight: 0.6, valence: 0.7 },
      { title: L("Lead something for the first time", "İlk kez bir şeye önderlik et"), desc: L("They hand you the wheel on a real project.", "Gerçek bir projede direksiyonu sana verirler."), influence: "high", weight: 0.7, valence: 0.6 },
    ]},
    { id: "life-change", templates: [
      { title: L("Build a career you didn't plan", "Planlamadığın bir kariyer kur"), desc: L("One application, and years later here you are.", "Bir başvuru, ve yıllar sonra buradasın."), influence: "high", weight: 0.7, valence: 0.7 },
      { title: L("Make a lifelong friend at work", "İşte ömürlük bir dost edin"), desc: L("The people end up mattering more than the job.", "İnsanlar işten daha önemli çıkar."), influence: "high", weight: 0.6, valence: 0.8 },
      { title: L("Outgrow it and move on", "Aşıp ilerle"), desc: L("It was the launchpad, not the destination.", "Varış değil, çıkış noktasıydı."), influence: "high", weight: 0.6, valence: 0.6 },
      { title: L("Start your own business", "Kendi işini kur"), desc: L("You take what you learned and go solo.", "Öğrendiklerini alıp kendi işine geçersin."), influence: "high", weight: 0.6, valence: 0.6 },
      { title: L("Find work that feels like yours", "Sana ait hissettiren bir iş bul"), desc: L("The job stops being just a paycheck.", "İş sadece maaş olmaktan çıkar."), influence: "high", weight: 0.6, valence: 0.7 },
      { title: L("Burn out and rethink it all", "Tükenip her şeyi yeniden düşün"), desc: L("You push too hard, then rebuild on your terms.", "Fazla yüklenir, sonra kendi şartlarınla yeniden kurarsın."), influence: "high", weight: 0.5, valence: -0.2 },
    ]},
  ],
  divergent: [
    { title: L("Meet a partner through work", "İş aracılığıyla bir eş bul"), desc: L("You meet someone important at the office.", "İşte önemli biriyle tanışırsın."), influence: "high", weight: 0.15, valence: 0.7 },
  ],
  abandon: [
    { title: L("Never hear back", "Hiç geri dönüş alma"), desc: L("Silence. The momentum quietly fades.", "Sessizlik. İvme sessizce söner."), influence: "low", weight: 1, valence: -0.3 },
    { title: L("Stay where you are", "Olduğun yerde kal"), desc: L("Comfortable, unchanged, safe.", "Rahat, değişmemiş, güvenli."), influence: "low", weight: 0.8, valence: 0 },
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
      { title: L("Unpack in an empty room", "Boş bir odada yerleş"), desc: L("New place, no one you know yet.", "Yeni bir yer, henüz tanıdığın kimse yok."), influence: "medium", weight: 1, valence: 0.2 },
      { title: L("Explore the neighborhood", "Mahalleyi keşfet"), desc: L("You walk around and slowly learn the streets.", "Etrafta dolaşır, sokakları yavaş yavaş öğrenirsin."), influence: "low", weight: 0.8, valence: 0.4 },
      { title: L("Find your regular spots", "Sabit mekânlarını bul"), desc: L("A coffee place, a market, a route that's yours.", "Bir kahveci, bir market, sana ait bir güzergâh."), influence: "low", weight: 0.7, valence: 0.4 },
      { title: L("Sort out the paperwork", "Evrak işlerini hallet"), desc: L("You deal with the boring admin of a new place.", "Yeni bir yerin sıkıcı resmi işlerini halledersin."), influence: "low", weight: 0.6, valence: 0.1 },
      { title: L("Get lost on purpose", "Bilerek kaybol"), desc: L("You wander with no map and learn the shape of the place.", "Haritasız dolaşır, yerin şeklini öğrenirsin."), influence: "low", weight: 0.6, valence: 0.4 },
      { title: L("Cook a meal from home", "Memleketten bir yemek yap"), desc: L("A familiar smell makes the empty place feel less empty.", "Tanıdık bir koku boş evi daha az boş yapar."), influence: "low", weight: 0.5, valence: 0.3 },
    ]},
    { id: "traction", templates: [
      { title: L("Make one real friend", "Gerçek bir dost edin"), desc: L("You meet someone and it clicks. Less alone now.", "Biriyle tanışır, anlaşırsınız. Artık daha az yalnızsın."), influence: "high", weight: 1, valence: 0.7, assumption: L("Assumes you say yes to invitations early on.", "En baştan davetlere evet dediğini varsayar.") },
      { title: L("Feel homesick", "Memleketi özle"), desc: L("Some nights you really miss your old life.", "Bazı geceler eski hayatını cidden özlersin."), influence: "medium", weight: 0.6, valence: -0.3 },
      { title: L("Learn how things work here", "Buranın kurallarını öğren"), desc: L("You stop feeling like a total outsider.", "Artık tam bir yabancı gibi hissetmezsin."), influence: "medium", weight: 0.7, valence: 0.4 },
      { title: L("Get into a routine", "Bir düzene otur"), desc: L("Work, gym, weekends — a normal week takes shape.", "İş, spor, hafta sonu — normal bir hafta şekillenir."), influence: "medium", weight: 0.7, valence: 0.4 },
      { title: L("Get invited somewhere", "Bir yere davet edil"), desc: L("Someone asks you along, and you go.", "Biri seni çağırır, gidersin."), influence: "high", weight: 0.7, valence: 0.6 },
      { title: L("Handle a hard day alone", "Zor bir günü tek başına atlat"), desc: L("Something goes wrong and you sort it out yourself.", "Bir şey ters gider, kendin halledersin."), influence: "medium", weight: 0.6, valence: 0.2 },
    ]},
    { id: "community", templates: [
      { title: L("Find your people", "Kendi insanlarını bul"), desc: L("A group forms around you. You have plans on weekends.", "Etrafında bir grup oluşur. Hafta sonu planların olur."), influence: "high", weight: 1, valence: 0.8 },
      { title: L("Start dating again", "Yeniden çıkmaya başla"), desc: L("A fresh start means meeting new people.", "Sıfırdan başlamak yeni insanlarla tanışmak demek."), influence: "high", weight: 0.6, valence: 0.6 },
      { title: L("Pick up a local hobby", "Yerel bir hobi edin"), desc: L("You join a class or team and meet regulars.", "Bir kursa ya da takıma katılır, sabit yüzler edinirsin."), influence: "medium", weight: 0.7, valence: 0.5 },
      { title: L("Become a regular somewhere", "Bir yerin müdavimi ol"), desc: L("People start to recognize you around town.", "İnsanlar seni tanımaya başlar."), influence: "medium", weight: 0.6, valence: 0.5 },
      { title: L("Host people for the first time", "İlk kez misafir ağırla"), desc: L("Your place fills with voices. It's home now.", "Evin seslerle dolar. Artık ev burası."), influence: "high", weight: 0.7, valence: 0.7 },
      { title: L("Learn the language enough", "Dili yetecek kadar öğren"), desc: L("You can handle a day without switching to English.", "Bir günü İngilizceye geçmeden idare edebilirsin."), influence: "medium", weight: 0.6, valence: 0.5 },
    ]},
    { id: "opportunity", templates: [
      { title: L("Get a chance only here has", "Sadece burada olan bir fırsat yakala"), desc: L("A door opens that wasn't open back home.", "Memlekette açık olmayan bir kapı açılır."), influence: "high", weight: 0.9, valence: 0.7 },
      { title: L("Fall for the place", "Bu yere ısın"), desc: L("Temporary starts to feel like it could be permanent.", "Geçici olan kalıcı olabilecek gibi gelmeye başlar."), influence: "high", weight: 0.7, valence: 0.7 },
      { title: L("Think about going back", "Geri dönmeyi düşün"), desc: L("The pull of the familiar makes you reconsider.", "Tanıdığın olanın çekimi seni yeniden düşündürür."), influence: "medium", weight: 0.5, valence: -0.1 },
      { title: L("Get a better job here", "Burada daha iyi bir iş bul"), desc: L("The move pays off with a step up at work.", "Taşınmak işte bir yükselmeyle karşılığını bulur."), influence: "high", weight: 0.7, valence: 0.7 },
      { title: L("Someone asks you to stay", "Biri kalmanı ister"), desc: L("A person or a job gives you a reason to stay.", "Bir insan ya da bir iş sana kalmak için sebep verir."), influence: "high", weight: 0.7, valence: 0.7 },
      { title: L("Travel the region cheaply", "Bölgeyi ucuza gez"), desc: L("Being based here opens up places nearby.", "Burada olmak yakındaki yerleri açar."), influence: "medium", weight: 0.6, valence: 0.6 },
    ]},
    { id: "life-change", templates: [
      { title: L("Build a whole life here", "Burada koca bir hayat kur"), desc: L("Roots, where there was just a suitcase.", "Sadece bir valiz varken artık kökler var."), influence: "high", weight: 0.7, valence: 0.8 },
      { title: L("Become a bit of a new person", "Biraz yeni biri ol"), desc: L("The distance let you change some things.", "Mesafe bazı şeyleri değiştirmene izin verdi."), influence: "high", weight: 0.7, valence: 0.7 },
      { title: L("Move again, somewhere new", "Yine yeni bir yere taşın"), desc: L("This city was a chapter, not the whole story.", "Bu şehir bir bölümdü, hikâyenin tamamı değil."), influence: "high", weight: 0.5, valence: 0.5 },
      { title: L("Move back home for good", "Temelli memlekete dön"), desc: L("You go back, but you're not the same person.", "Geri dönersin ama aynı kişi değilsin."), influence: "high", weight: 0.5, valence: 0.3 },
      { title: L("Get citizenship", "Vatandaşlık al"), desc: L("On paper, this is your place now too.", "Kâğıt üstünde, burası artık senin de yerin."), influence: "high", weight: 0.5, valence: 0.7 },
      { title: L("Raise a family here", "Burada bir aile kur"), desc: L("Your kids will call this city home.", "Çocukların bu şehre yuva diyecek."), influence: "high", weight: 0.5, valence: 0.7 },
    ]},
  ],
  divergent: [
    { title: L("Meet your person in week one", "İlk hafta o kişiyle tanış"), desc: L("You meet someone early who changes everything.", "Erkenden her şeyi değiştiren biriyle tanışırsın."), influence: "high", weight: 0.15, valence: 0.8 },
  ],
  abandon: [
    { title: L("Move back home", "Memlekete geri dön"), desc: L("It didn't stick. Not every move does.", "Tutmadı. Her taşınma tutmaz."), influence: "medium", weight: 1, valence: -0.1 },
    { title: L("Stay, but never settle", "Kal ama yerleşme"), desc: L("You stay put with one foot always near the door.", "Bir ayağın hep kapıda, öyle kalırsın."), influence: "low", weight: 0.7, valence: -0.2 },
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
      { title: L("The chat keeps going", "Sohbet sürer"), desc: L("One reply turns into a long back-and-forth.", "Tek bir cevap uzun bir yazışmaya döner."), influence: "medium", weight: 1, valence: 0.6 },
      { title: L("Make plans to meet up", "Buluşma planı yap"), desc: L("You agree on a time and a place.", "Bir zaman ve yer üzerinde anlaşırsınız."), influence: "high", weight: 0.8, valence: 0.6 },
      { title: L("Overthink it for a day", "Bir gün kafayı tak"), desc: L("You read too much into it before anything happens.", "Bir şey olmadan önce fazla kafa yorarsın."), influence: "low", weight: 0.6, valence: 0 },
      { title: L("Send a slightly bold reply", "Biraz cesur bir cevap yaz"), desc: L("You say something a little more honest than usual.", "Alışıldıktan biraz daha dürüst bir şey söylersin."), influence: "medium", weight: 0.7, valence: 0.5 },
      { title: L("Find something in common", "Bir ortak nokta bul"), desc: L("You stumble on a shared thing and it clicks.", "Ortak bir şeye denk gelir, kaynaşırsınız."), influence: "medium", weight: 0.7, valence: 0.6 },
      { title: L("Wait too long to reply", "Cevabı fazla geciktir"), desc: L("You leave it a day and the spark cools a little.", "Bir gün bekletirsin, kıvılcım biraz soğur."), influence: "low", weight: 0.5, valence: -0.1 },
    ]},
    { id: "traction", templates: [
      { title: L("Meet up in person", "Yüz yüze buluş"), desc: L("You finally hang out face to face.", "Sonunda yüz yüze buluşursunuz."), influence: "high", weight: 1, valence: 0.7, assumption: L("Assumes you both follow through.", "İkinizin de sözünü tuttuğunu varsayar.") },
      { title: L("Realize it's not a match", "Uymadığını fark et"), desc: L("It's fine, just not a fit. No hard feelings.", "Sorun yok, sadece uymadı. Kırgınlık yok."), influence: "medium", weight: 0.5, valence: -0.1 },
      { title: L("Become fast friends", "Çabucak arkadaş ol"), desc: L("You get along easily, right away.", "Hemen, kolayca anlaşırsınız."), influence: "high", weight: 0.7, valence: 0.7 },
      { title: L("Text every day", "Her gün yazış"), desc: L("You end up talking pretty much daily.", "Neredeyse her gün konuşur hâle gelirsiniz."), influence: "medium", weight: 0.7, valence: 0.6 },
      { title: L("Have a long, honest talk", "Uzun, dürüst bir konuşma yap"), desc: L("One conversation goes deeper than you expected.", "Bir sohbet beklediğinden derine iner."), influence: "high", weight: 0.7, valence: 0.7 },
      { title: L("Get through a first fight", "İlk tartışmayı atlat"), desc: L("You disagree, work it out, and come out closer.", "Anlaşmazsınız, çözersiniz, daha yakın çıkarsınız."), influence: "medium", weight: 0.6, valence: 0.4 },
    ]},
    { id: "community", templates: [
      { title: L("Meet their friends", "Arkadaşlarıyla tanış"), desc: L("One person opens up a whole circle.", "Bir kişi koca bir çevreyi açar."), influence: "high", weight: 1, valence: 0.7 },
      { title: L("Tell them something real", "Onlara gerçek bir şey anlat"), desc: L("You share something you don't tell most people.", "Çoğu kişiye anlatmadığın bir şeyi paylaşırsın."), influence: "high", weight: 0.7, valence: 0.7 },
      { title: L("Start a little tradition", "Küçük bir gelenek başlat"), desc: L("A weekly thing that becomes yours.", "Sizin olan haftalık bir şey."), influence: "medium", weight: 0.6, valence: 0.6 },
      { title: L("Travel together", "Birlikte seyahat et"), desc: L("You take a short trip and it goes well.", "Kısa bir geziye çıkar, iyi gider."), influence: "high", weight: 0.6, valence: 0.7 },
      { title: L("Get folded into their family", "Ailelerine karış"), desc: L("Their people start treating you like one of theirs.", "İnsanları seni kendilerinden biri gibi görmeye başlar."), influence: "high", weight: 0.6, valence: 0.7 },
      { title: L("Be there in a hard moment", "Zor bir anda yanında ol"), desc: L("Something bad happens and you show up for them.", "Kötü bir şey olur, sen yanlarında olursun."), influence: "high", weight: 0.6, valence: 0.6 },
    ]},
    { id: "opportunity", templates: [
      { title: L("They change how you see things", "Bakışını değiştirsinler"), desc: L("They introduce you to ideas you hadn't met.", "Seni tanımadığın fikirlerle tanıştırırlar."), influence: "high", weight: 0.9, valence: 0.7 },
      { title: L("One of you moves for the other", "Biriniz öbürü için taşınır"), desc: L("The connection is worth reshaping a life for.", "Bağ, bir hayatı yeniden kurmaya değer."), influence: "high", weight: 0.5, valence: 0.6 },
      { title: L("They open a door for you", "Sana bir kapı açsınlar"), desc: L("They connect you to a job or a chance.", "Seni bir işe ya da fırsata bağlarlar."), influence: "high", weight: 0.6, valence: 0.7 },
      { title: L("They believe in you out loud", "Sana açıkça inansınlar"), desc: L("Someone says they see something in you.", "Biri sende bir şey gördüğünü söyler."), influence: "high", weight: 0.7, valence: 0.7 },
      { title: L("Take a leap because of them", "Onlar yüzünden bir adım at"), desc: L("Their faith pushes you to try something big.", "Onların inancı seni büyük bir şeye iter."), influence: "high", weight: 0.6, valence: 0.6 },
    ]},
    { id: "life-change", templates: [
      { title: L("Build a life together", "Birlikte bir hayat kur"), desc: L("A whole future comes out of one small reply.", "Küçük bir cevaptan koca bir gelecek çıkar."), influence: "high", weight: 0.7, valence: 0.8 },
      { title: L("Stay close for decades", "Onlarca yıl yakın kal"), desc: L("The friendship outlasts almost everything else.", "Dostluk neredeyse her şeyden uzun yaşar."), influence: "high", weight: 0.6, valence: 0.8 },
      { title: L("Grow apart, but changed", "Uzaklaş ama değişmiş olarak"), desc: L("They mattered, even after they were gone.", "Gittikten sonra bile önemliydiler."), influence: "medium", weight: 0.5, valence: 0.2 },
      { title: L("Marry the person", "O kişiyle evlen"), desc: L("A reply became a whole shared life.", "Bir cevap koca bir ortak hayata döndü."), influence: "high", weight: 0.5, valence: 0.8 },
      { title: L("Lose touch, then find it again", "İrtibatı kopar, sonra yeniden bul"), desc: L("Years pass, and one day you pick it back up.", "Yıllar geçer, bir gün kaldığınız yerden devam edersiniz."), influence: "medium", weight: 0.5, valence: 0.5 },
    ]},
  ],
  divergent: [
    { title: L("They introduce you to your career", "Seni kariyerinle tanıştırsınlar"), desc: L("An offhand comment reshapes your work life.", "Lafın gelişi bir söz iş hayatını yeniden şekillendirir."), influence: "high", weight: 0.15, valence: 0.7 },
  ],
  abandon: [
    { title: L("Leave it on read", "Görüp cevaplama"), desc: L("The chat goes cold. You never follow up.", "Sohbet soğur. Bir daha dönmezsin."), influence: "low", weight: 1, valence: -0.3 },
    { title: L("Stay acquaintances", "Sadece tanıdık kal"), desc: L("Friendly, but distant. Nothing really happens.", "Cana yakın ama uzak. Aslında bir şey olmaz."), influence: "low", weight: 0.8, valence: 0 },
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
      { title: L("Show up three times", "Üç kez git"), desc: L("The first few sessions are the hardest part.", "İlk birkaç seans en zor kısımdır."), influence: "medium", weight: 1, valence: 0.5 },
      { title: L("Feel it the next day", "Ertesi gün hisset"), desc: L("You're sore, but it's a good kind of sore.", "Kasların ağrır ama bu iyi bir ağrı."), influence: "low", weight: 0.8, valence: 0.3 },
      { title: L("Almost quit in week two", "İkinci hafta neredeyse bırak"), desc: L("Motivation dips right where most people stop.", "Motivasyon, çoğu kişinin bıraktığı yerde düşer."), influence: "medium", weight: 0.6, valence: -0.2 },
      { title: L("Set a simple plan", "Basit bir plan yap"), desc: L("You pick a schedule you can actually keep.", "Gerçekten sürdürebileceğin bir program seçersin."), influence: "low", weight: 0.7, valence: 0.4 },
      { title: L("Tell someone your plan", "Planını birine söyle"), desc: L("Saying it out loud makes it a little more real.", "Yüksek sesle söylemek onu biraz daha gerçek yapar."), influence: "low", weight: 0.6, valence: 0.3 },
    ]},
    { id: "traction", templates: [
      { title: L("It becomes a habit", "Alışkanlığa dönüşür"), desc: L("You stop deciding and just go.", "Karar vermeyi bırakır, sadece gidersin."), influence: "high", weight: 1, valence: 0.7, assumption: L("Assumes you push through the early dip.", "İlk düşüşü aştığını varsayar.") },
      { title: L("Sleep better", "Daha iyi uyu"), desc: L("You sleep better than you have in a while.", "Uzun zamandır olmadığı kadar iyi uyursun."), influence: "medium", weight: 0.7, valence: 0.6 },
      { title: L("Get injured, take a break", "Sakatlan, ara ver"), desc: L("A small injury forces you to pause.", "Küçük bir sakatlık ara vermene yol açar."), influence: "medium", weight: 0.5, valence: -0.3 },
      { title: L("Start to see results", "Sonuçları görmeye başla"), desc: L("You notice real change and it keeps you going.", "Gerçek değişimi fark eder, bu seni devam ettirir."), influence: "medium", weight: 0.7, valence: 0.6 },
      { title: L("Beat your old number", "Eski rekorunu geç"), desc: L("You do more than you could a month ago.", "Bir ay öncesinden fazlasını yaparsın."), influence: "medium", weight: 0.7, valence: 0.6 },
    ]},
    { id: "community", templates: [
      { title: L("Find people who do it too", "Aynısını yapan insanlar bul"), desc: L("Training with others keeps you accountable.", "Başkalarıyla çalışmak seni yolda tutar."), influence: "high", weight: 1, valence: 0.7 },
      { title: L("Sign up for an event", "Bir yarışa kaydol"), desc: L("A date on the calendar you can't ignore.", "Takvimde göz ardı edemeyeceğin bir tarih."), influence: "high", weight: 0.7, valence: 0.6 },
      { title: L("Get someone else started", "Birini de başlat"), desc: L("A friend joins you because of your change.", "Senin değişimin yüzünden bir arkadaşın da katılır."), influence: "medium", weight: 0.6, valence: 0.7 },
      { title: L("Find a coach who gets it", "Seni anlayan bir antrenör bul"), desc: L("The right person makes the whole thing click.", "Doğru kişi her şeyi oturtur."), influence: "high", weight: 0.7, valence: 0.6 },
      { title: L("Train through a rough patch", "Zor bir dönemde de devam et"), desc: L("Life gets hard and this is the thing that holds.", "Hayat zorlaşır, tutunduğun şey bu olur."), influence: "medium", weight: 0.6, valence: 0.4 },
    ]},
    { id: "opportunity", templates: [
      { title: L("Your energy lifts everything", "Enerjin her şeyi yükseltsin"), desc: L("Work, mood and relationships all get easier.", "İş, ruh hâli ve ilişkiler kolaylaşır."), influence: "high", weight: 0.9, valence: 0.8 },
      { title: L("Do something you thought you couldn't", "Yapamam dediğin şeyi yap"), desc: L("You finish something you never pictured finishing.", "Bitireceğini hiç düşünmediğin bir şeyi bitirirsin."), influence: "high", weight: 0.7, valence: 0.8 },
      { title: L("Fix another bad habit", "Başka bir kötü alışkanlığı bırak"), desc: L("One good change makes the next one easier.", "Bir iyi değişim bir sonrakini kolaylaştırır."), influence: "medium", weight: 0.7, valence: 0.6 },
      { title: L("Finish the event you signed up for", "Kaydolduğun yarışı bitir"), desc: L("You cross a line you weren't sure you'd reach.", "Ulaşacağından emin olmadığın bir çizgiyi geçersin."), influence: "high", weight: 0.7, valence: 0.8 },
      { title: L("Rethink how you eat", "Yeme düzenini değiştir"), desc: L("The habit spreads into the rest of your life.", "Alışkanlık hayatının geri kalanına yayılır."), influence: "medium", weight: 0.6, valence: 0.5 },
    ]},
    { id: "life-change", templates: [
      { title: L("Become a healthier person", "Daha sağlıklı biri ol"), desc: L("It's just part of who you are now.", "Artık bu senin bir parçan."), influence: "high", weight: 0.7, valence: 0.8 },
      { title: L("Make it your work", "İşin hâline getir"), desc: L("You coach or teach what you learned.", "Öğrendiğini antrenörlük ya da eğitmenlikle paylaşırsın."), influence: "high", weight: 0.5, valence: 0.7 },
      { title: L("Catch a problem early", "Bir sorunu erken yakala"), desc: L("A checkup catches something in time.", "Bir kontrol bir şeyi zamanında yakalar."), influence: "high", weight: 0.5, valence: 0.5 },
      { title: L("Add years to your life", "Ömrüne yıllar kat"), desc: L("A quiet change now pays off far down the road.", "Şimdiki sessiz bir değişim çok ilerde karşılığını verir."), influence: "high", weight: 0.5, valence: 0.7 },
      { title: L("Become the calm one", "Sakin olan sen ol"), desc: L("Your body calms and your head follows.", "Bedenin sakinleşir, kafan onu izler."), influence: "high", weight: 0.5, valence: 0.7 },
    ]},
  ],
  divergent: [
    { title: L("Make a friend on the route", "Rotada bir dost edin"), desc: L("Same path, same time, a real friendship.", "Aynı yol, aynı saat, gerçek bir dostluk."), influence: "medium", weight: 0.15, valence: 0.7 },
  ],
  abandon: [
    { title: L("Fall off after a month", "Bir ay sonra bırak"), desc: L("The shoes go back in the closet.", "Ayakkabılar dolaba geri girer."), influence: "low", weight: 1, valence: -0.3 },
    { title: L("Keep it casual", "Ara sıra yap"), desc: L("Not strict, but not gone either.", "Disiplinli değil ama tümden de bitmiş değil."), influence: "low", weight: 0.8, valence: 0.1 },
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
      { title: L("Make the first bad one", "İlk kötüsünü yap"), desc: L("It's not good. That's how everyone starts.", "İyi değil. Herkes böyle başlar."), influence: "medium", weight: 1, valence: 0.4 },
      { title: L("Show one person", "Bir kişiye göster"), desc: L("You let someone see it. Scary, but useful.", "Birinin görmesine izin verirsin. Korkutucu ama faydalı."), influence: "medium", weight: 0.8, valence: 0.4 },
      { title: L("Make a lot more", "Bir sürü daha yap"), desc: L("You keep making them, and you get better.", "Yapmaya devam edersin, gelişirsin."), influence: "high", weight: 0.7, valence: 0.5 },
      { title: L("Finish one, don't polish it", "Birini bitir, cilalamadan"), desc: L("Done teaches you more than perfect ever does.", "Bitmiş, mükemmelden çok şey öğretir."), influence: "medium", weight: 0.7, valence: 0.4 },
      { title: L("Copy someone you admire", "Hayran olduğun birini taklit et"), desc: L("You imitate to learn, then find your own way out.", "Öğrenmek için taklit eder, sonra kendi yolunu bulursun."), influence: "medium", weight: 0.6, valence: 0.4 },
    ]},
    { id: "traction", templates: [
      { title: L("Find your own style", "Kendi tarzını bul"), desc: L("Your work starts to sound like you.", "İşin sana benzemeye başlar."), influence: "high", weight: 1, valence: 0.7, assumption: L("Assumes you keep making, not just planning.", "Sadece plan yapmayıp üretmeye devam ettiğini varsayar.") },
      { title: L("Get a harsh critique", "Sert bir eleştiri al"), desc: L("It stings at first, then it sharpens your work.", "Önce canını yakar, sonra işini keskinleştirir."), influence: "medium", weight: 0.6, valence: -0.1 },
      { title: L("One piece lands", "Bir eser tutar"), desc: L("Something you made actually connects with people.", "Yaptığın bir şey insanlara gerçekten dokunur."), influence: "high", weight: 0.7, valence: 0.7 },
      { title: L("Post it publicly", "Herkese açık paylaş"), desc: L("You put it out where strangers can see it.", "Yabancıların görebileceği bir yere koyarsın."), influence: "high", weight: 0.7, valence: 0.5 },
      { title: L("Get your first real fan", "İlk gerçek hayranını bul"), desc: L("Someone you don't know cares about what you make.", "Tanımadığın biri yaptığın şeyi önemser."), influence: "medium", weight: 0.6, valence: 0.7 },
    ]},
    { id: "community", templates: [
      { title: L("Get a small audience", "Küçük bir kitle edin"), desc: L("A few hundred people wait for the next one.", "Birkaç yüz kişi bir sonrakini bekler."), influence: "high", weight: 1, valence: 0.7 },
      { title: L("Work with someone better", "Senden iyi biriyle çalış"), desc: L("Their level pulls yours up.", "Onun seviyesi seninkini yukarı çeker."), influence: "high", weight: 0.7, valence: 0.7 },
      { title: L("Get asked to do it for money", "Para karşılığı istensin"), desc: L("The hobby gets its first real client.", "Hobi ilk gerçek müşterisini bulur."), influence: "high", weight: 0.6, valence: 0.7 },
      { title: L("Collaborate with a stranger", "Bir yabancıyla iş yap"), desc: L("Two people who never met make one thing.", "Hiç tanışmamış iki kişi tek bir şey üretir."), influence: "high", weight: 0.6, valence: 0.6 },
      { title: L("Sell your first piece", "İlk eserini sat"), desc: L("Someone pays for something you made up.", "Biri, senin uydurduğun bir şeye para verir."), influence: "high", weight: 0.6, valence: 0.7 },
    ]},
    { id: "opportunity", templates: [
      { title: L("Something travels far", "Bir şeyin çok uzağa gitsin"), desc: L("Your work reaches people you'll never meet.", "İşin hiç tanışmayacağın insanlara ulaşır."), influence: "high", weight: 0.9, valence: 0.8 },
      { title: L("Build a real body of work", "Gerçek bir külliyat kur"), desc: L("Scattered pieces add up to something whole.", "Dağınık parçalar bir bütüne dönüşür."), influence: "high", weight: 0.7, valence: 0.7 },
      { title: L("Teach what you learned", "Öğrendiğini öğret"), desc: L("You start showing others how to do it.", "Başkalarına nasıl yapılacağını göstermeye başlarsın."), influence: "medium", weight: 0.6, valence: 0.6 },
      { title: L("Get featured somewhere", "Bir yerde öne çıkarıl"), desc: L("A bigger platform shares your work.", "Daha büyük bir mecra işini paylaşır."), influence: "high", weight: 0.6, valence: 0.7 },
      { title: L("Turn down safe for interesting", "Güvenliyi bırak, ilginci seç"), desc: L("You pick the risky project over the sure one.", "Kesin olan yerine riskli projeyi seçersin."), influence: "high", weight: 0.5, valence: 0.5 },
    ]},
    { id: "life-change", templates: [
      { title: L("Get known for it", "Bununla tanın"), desc: L("Your name gets attached to the work.", "İsmin işe yapışır."), influence: "high", weight: 0.6, valence: 0.7 },
      { title: L("Make it your living", "Geçim kaynağın yap"), desc: L("The thing you loved starts paying the bills.", "Sevdiğin şey faturaları ödemeye başlar."), influence: "high", weight: 0.6, valence: 0.7 },
      { title: L("Leave something behind", "Ardında bir şey bırak"), desc: L("You make a body of work that outlasts you.", "Senden uzun yaşayacak bir külliyat üretirsin."), influence: "high", weight: 0.5, valence: 0.8 },
      { title: L("Inspire someone to start", "Birini başlamaya ilham et"), desc: L("A stranger begins because of what you made.", "Bir yabancı, senin yaptığın yüzünden başlar."), influence: "high", weight: 0.5, valence: 0.7 },
      { title: L("Keep making it for life", "Ömür boyu üretmeye devam et"), desc: L("It stops being a phase and becomes who you are.", "Bir dönem olmaktan çıkar, sen olur."), influence: "high", weight: 0.6, valence: 0.7 },
    ]},
  ],
  divergent: [
    { title: L("A post goes viral", "Bir paylaşım viral olsun"), desc: L("One night changes the size of your audience.", "Bir gece kitlenin boyutunu değiştirir."), influence: "high", weight: 0.15, valence: 0.6 },
  ],
  abandon: [
    { title: L("Let it stall", "Askıda bırak"), desc: L("The project sits half-finished.", "Proje yarım kalır."), influence: "low", weight: 1, valence: -0.3 },
    { title: L("Keep it private", "Kendine sakla"), desc: L("You make it just for yourself. That counts too.", "Sadece kendin için yaparsın. O da sayılır."), influence: "low", weight: 0.8, valence: 0.2 },
  ],
};

const generic: Domain = {
  id: "generic",
  label: "this choice",
  keywords: [],
  extractSubject: (t, locale) => capitalized(t, locale === "tr" ? "o" : "it"),
  stages: [
    { id: "first-steps", templates: [
      { title: L("It nudges you in a direction", "Seni bir yöne iter"), desc: L("A small push, but a push all the same.", "Küçük bir itiş ama yine de bir itiş."), influence: "medium", weight: 1, valence: 0.3 },
      { title: L("You notice a small change", "Küçük bir değişim fark et"), desc: L("Something in your day is a little different.", "Günündeki bir şey biraz farklı."), influence: "low", weight: 0.8, valence: 0.3 },
      { title: L("It leads to another choice", "Başka bir seçime götür"), desc: L("One decision sets up the next one.", "Bir karar bir sonrakine zemin hazırlar."), influence: "medium", weight: 0.8, valence: 0.2 },
      { title: L("You say yes to something", "Bir şeye evet de"), desc: L("You agree to a thing you'd usually skip.", "Genelde atlayacağın bir şeye razı olursun."), influence: "medium", weight: 0.7, valence: 0.4 },
      { title: L("A small door opens", "Küçük bir kapı açılır"), desc: L("Something minor, but it wasn't there yesterday.", "Küçük bir şey ama dün yoktu."), influence: "medium", weight: 0.7, valence: 0.4 },
    ]},
    { id: "traction", templates: [
      { title: L("A new option shows up", "Yeni bir seçenek belirir"), desc: L("Something opens up that wasn't there before.", "Daha önce olmayan bir şey açılır."), influence: "high", weight: 1, valence: 0.6, assumption: L("Assumes you keep following the thread.", "İpin ucunu bırakmadığını varsayar.") },
      { title: L("Nothing much happens yet", "Henüz pek bir şey olmaz"), desc: L("The effects are slow to show up.", "Etkiler yavaş yavaş ortaya çıkar."), influence: "low", weight: 0.6, valence: -0.1 },
      { title: L("You meet someone new", "Yeni biriyle tanış"), desc: L("You cross paths with someone you wouldn't have.", "Yolun, normalde kesişmeyecek biriyle kesişir."), influence: "high", weight: 0.7, valence: 0.6 },
      { title: L("You put in more than planned", "Planladığından fazla emek ver"), desc: L("It pulls more out of you than you expected.", "Beklediğinden fazlasını çeker senden."), influence: "medium", weight: 0.6, valence: 0.4 },
      { title: L("A setback slows you down", "Bir aksilik seni yavaşlat"), desc: L("Something trips you up, but not for good.", "Bir şey ayağına dolanır ama temelli değil."), influence: "medium", weight: 0.5, valence: -0.2 },
    ]},
    { id: "community", templates: [
      { title: L("A small circle forms", "Küçük bir çevre oluşur"), desc: L("A few people gather around the same thing.", "Birkaç kişi aynı şeyin etrafında toplanır."), influence: "high", weight: 1, valence: 0.6 },
      { title: L("You commit a bit more", "Biraz daha bağlan"), desc: L("You put more into it and it starts to define you.", "Daha çok emek verirsin, bu seni tanımlamaya başlar."), influence: "medium", weight: 0.7, valence: 0.5 },
      { title: L("An unexpected chance opens", "Beklenmedik bir şans açılır"), desc: L("Something good comes from staying in motion.", "Hareket hâlinde kalmaktan iyi bir şey doğar."), influence: "high", weight: 0.6, valence: 0.7 },
      { title: L("Someone joins you", "Biri sana katılır"), desc: L("You're not doing this alone anymore.", "Artık bunu tek başına yapmıyorsun."), influence: "high", weight: 0.7, valence: 0.6 },
      { title: L("It becomes a habit", "Alışkanlık hâline gelir"), desc: L("What was a choice is now just what you do.", "Seçim olan şey artık sadece yaptığın şey."), influence: "medium", weight: 0.6, valence: 0.4 },
    ]},
    { id: "opportunity", templates: [
      { title: L("It changes something bigger", "Daha büyük bir şeyi değiştir"), desc: L("The small choice reaches further than expected.", "Küçük seçim beklenenden uzağa uzanır."), influence: "high", weight: 0.9, valence: 0.7 },
      { title: L("A turning point arrives", "Bir dönüm noktası gelir"), desc: L("You can feel this one is a real fork.", "Bunun gerçek bir yol ayrımı olduğunu hissedersin."), influence: "high", weight: 0.7, valence: 0.6 },
      { title: L("You almost turn back", "Neredeyse geri dön"), desc: L("The old, familiar path pulls at you.", "Eski, tanıdık yol seni çeker."), influence: "medium", weight: 0.5, valence: -0.1 },
      { title: L("A door you forgot reopens", "Unuttuğun bir kapı açılır"), desc: L("Something from before comes back around.", "Öncesinden bir şey dönüp gelir."), influence: "high", weight: 0.6, valence: 0.5 },
      { title: L("You get one clear chance", "Net bir şans yakala"), desc: L("A real opening, and it's yours to take.", "Gerçek bir açık, alması sana kalmış."), influence: "high", weight: 0.6, valence: 0.6 },
    ]},
    { id: "life-change", templates: [
      { title: L("A different life takes shape", "Farklı bir hayat şekillenir"), desc: L("You can trace it back to one small morning.", "İzini küçük bir sabaha kadar sürebilirsin."), influence: "high", weight: 0.7, valence: 0.7 },
      { title: L("You become a bit different", "Biraz farklı biri ol"), desc: L("You're not quite who you were before.", "Tam olarak eskisi gibi değilsin."), influence: "high", weight: 0.7, valence: 0.7 },
      { title: L("It becomes a story you tell", "Anlattığın bir hikâye olur"), desc: L("'It all started when...'", "'Her şey şununla başladı...'"), influence: "medium", weight: 0.6, valence: 0.7 },
      { title: L("Your life bends somewhere new", "Hayatın yeni bir yöne bükülür"), desc: L("The direction quietly, permanently shifts.", "Yön sessizce, kalıcı olarak değişir."), influence: "high", weight: 0.6, valence: 0.6 },
      { title: L("You'd never guess it started small", "Küçük başladığına inanmazsın"), desc: L("Looking back, the size of it surprises you.", "Geriye bakınca büyüklüğü seni şaşırtır."), influence: "high", weight: 0.6, valence: 0.6 },
    ]},
  ],
  divergent: [
    { title: L("A lucky coincidence", "Şanslı bir tesadüf"), desc: L("Something you couldn't have planned lines up.", "Planlayamayacağın bir şey denk gelir."), influence: "high", weight: 0.15, valence: 0.6 },
  ],
  abandon: [
    { title: L("It fades out", "Sönüp gider"), desc: L("The ripple flattens and nothing comes of it.", "Dalga düzleşir, bir şey çıkmaz."), influence: "low", weight: 1, valence: -0.2 },
    { title: L("It stays a what-if", "Bir 'ya olsaydı' olarak kalır"), desc: L("A road you can still see behind you.", "Arkanda hâlâ görebildiğin bir yol."), influence: "low", weight: 0.8, valence: 0 },
  ],
};

// "Life goes on" chapters once a domain's arc is spent — plain and general.
export const CONTINUATION: Template[] = [
  { title: L("A quiet stretch of time", "Sessiz bir dönem"), desc: L("Nothing dramatic happens, but things settle.", "Dramatik bir şey olmaz ama işler oturur."), influence: "low", weight: 0.9, valence: 0.2 },
  { title: L("You meet someone who matters", "Önemli biriyle tanış"), desc: L("A new person shows up and things shift toward them.", "Yeni biri gelir, işler ona doğru kayar."), influence: "high", weight: 1, valence: 0.6 },
  { title: L("An old choice comes back", "Eski bir seçim geri gelir"), desc: L("Something you decided long ago comes up again.", "Uzun zaman önce verdiğin bir karar yeniden karşına çıkar."), influence: "high", weight: 0.7, valence: 0.3 },
  { title: L("You start over somewhere new", "Yeni bir yerde baştan başla"), desc: L("A blank page, and the freedom that comes with it.", "Boş bir sayfa ve getirdiği özgürlük."), influence: "high", weight: 0.7, valence: 0.5 },
  { title: L("A setback tests you", "Bir aksilik seni sınar"), desc: L("Something goes wrong and you have to handle it.", "Bir şey ters gider, üstesinden gelmen gerekir."), influence: "high", weight: 0.7, valence: -0.3 },
  { title: L("You pass it on to someone", "Birine aktar"), desc: L("You teach someone else what you learned.", "Öğrendiğini bir başkasına öğretirsin."), influence: "medium", weight: 0.7, valence: 0.7 },
  { title: L("An old door reopens", "Eski bir kapı yeniden açılır"), desc: L("A chance you'd given up on turns out to be alive.", "Vazgeçtiğin bir fırsatın hâlâ açık olduğu ortaya çıkar."), influence: "high", weight: 0.6, valence: 0.6 },
  { title: L("You take a real risk", "Gerçek bir risk al"), desc: L("You do something the cautious you wouldn't.", "İhtiyatlı hâlinin yapmayacağı bir şeyi yaparsın."), influence: "high", weight: 0.6, valence: 0.5 },
  { title: L("Things change around you", "Etrafındaki şeyler değişir"), desc: L("Something outside your control shifts the ground.", "Kontrolün dışında bir şey zemini kaydırır."), influence: "high", weight: 0.6, valence: -0.1 },
  { title: L("A new chapter starts quietly", "Sessizce yeni bir bölüm başlar"), desc: L("No announcement — just a different day.", "Duyuru yok — sadece farklı bir gün."), influence: "medium", weight: 0.8, valence: 0.4 },
  { title: L("Something you made outlasts the moment", "Yaptığın bir şey o anı aşar"), desc: L("It keeps going without you, in other hands.", "Sensiz, başka ellerde devam eder."), influence: "high", weight: 0.5, valence: 0.7 },
  { title: L("You choose again", "Yeniden seç"), desc: L("Another small fork, another set of options.", "Bir küçük yol ayrımı daha, yeni seçenekler."), influence: "high", weight: 0.8, valence: 0.4 },
  { title: L("A friendship deepens", "Bir dostluk derinleşir"), desc: L("Someone who was around becomes someone who matters.", "Etrafta olan biri, önemli birine dönüşür."), influence: "high", weight: 0.7, valence: 0.6 },
  { title: L("You slow down on purpose", "Bilerek yavaşla"), desc: L("You stop chasing and just live for a while.", "Kovalamayı bırakır, bir süre sadece yaşarsın."), influence: "medium", weight: 0.7, valence: 0.5 },
  { title: L("You lose something you had", "Elindeki bir şeyi kaybet"), desc: L("A job, a place, a person — and you adjust.", "Bir iş, bir yer, bir insan — ve uyum sağlarsın."), influence: "high", weight: 0.6, valence: -0.3 },
  { title: L("A stranger changes your mind", "Bir yabancı fikrini değiştirir"), desc: L("One conversation flips how you see something.", "Bir sohbet bir şeye bakışını tersine çevirir."), influence: "high", weight: 0.6, valence: 0.5 },
];

// Endings, plain and varied — a bright path lands brighter, a hard one rougher.
export const ENDINGS: Template[] = [
  { title: L("It all quietly worked out", "Her şey sessizce yoluna girdi"), desc: L("No big finish, just a life that fits you.", "Büyük bir final yok, sadece sana uyan bir hayat."), influence: "high", weight: 1, valence: 0.8 },
  { title: L("You won some, you lost some", "Bir şey kazandın, bir şey kaybettin"), desc: L("The trade was real, and you'd make it again.", "Takas gerçekti ve yine yapardın."), influence: "high", weight: 0.9, valence: 0.2 },
  { title: L("You ended up back where you started", "Başladığın yere döndün"), desc: L("Same place, but you're not the same person.", "Aynı yer ama sen aynı kişi değilsin."), influence: "high", weight: 0.8, valence: 0.6 },
  { title: L("An ordinary, good life", "Sıradan, güzel bir hayat"), desc: L("Nothing to brag about, and everything you'd pick again.", "Övünülecek bir şey yok, ama yeniden seçeceğin her şey var."), influence: "medium", weight: 0.9, valence: 0.7 },
  { title: L("You left something behind", "Ardında bir şey bıraktın"), desc: L("Other people carry it now, in places you'll never see.", "Artık başkaları taşıyor, hiç göremeyeceğin yerlerde."), influence: "high", weight: 0.7, valence: 0.8 },
  { title: L("You became a different person", "Farklı biri oldun"), desc: L("The you from the start wouldn't recognize you now.", "Baştaki hâlin seni şimdi tanıyamazdı."), influence: "high", weight: 0.8, valence: 0.6 },
  { title: L("It cost you, but it was worth it", "Bedeli oldu ama değdi"), desc: L("It wasn't easy. You'd still do it again.", "Kolay değildi. Yine de yapardın."), influence: "high", weight: 0.7, valence: -0.1 },
  { title: L("In the end, it was about a person", "Sonunda mesele bir insandı"), desc: L("The biggest thing was someone you met along the way.", "En büyük şey, yolda tanıştığın biriydi."), influence: "high", weight: 0.8, valence: 0.8 },
  { title: L("You made peace with the other path", "Diğer yolla barıştın"), desc: L("You still wonder about it sometimes, but you're okay.", "Bazen hâlâ merak edersin ama iyisin."), influence: "medium", weight: 0.7, valence: 0.4 },
  { title: L("Nothing you planned, everything you needed", "Planladığın hiçbir şey, ihtiyacın olan her şey"), desc: L("The map you drew at the start is long gone. You arrived anyway.", "Başta çizdiğin harita çoktan kayboldu. Yine de vardın."), influence: "high", weight: 0.8, valence: 0.7 },
  { title: L("You're still going, lighter now", "Hâlâ yürüyorsun, artık daha hafif"), desc: L("No neat ending. You stopped needing one.", "Düzgün bir son yok. Buna ihtiyacın kalmadı."), influence: "medium", weight: 0.8, valence: 0.5 },
  { title: L("You started over one more time", "Bir kez daha baştan başla"), desc: L("Older and surer, you begin again — and it's enough.", "Daha yaşlı ve daha emin, yeniden başlarsın — ve bu yeter."), influence: "high", weight: 0.7, valence: 0.6 },
  { title: L("It changed how a few people live", "Birkaç kişinin hayatını değiştirdi"), desc: L("You'll never meet most of them. It still counts.", "Çoğuyla hiç tanışmayacaksın. Yine de sayılır."), influence: "high", weight: 0.6, valence: 0.7 },
  { title: L("And that was that", "Ve işte hepsi buydu"), desc: L("One small decision, followed all the way here.", "Küçük bir karar, ta buraya kadar izlendi."), influence: "high", weight: 0.9, valence: 0.5 },
  { title: L("It didn't go the way you hoped", "Umduğun gibi gitmedi"), desc: L("Not every path ends well. You learned from it anyway.", "Her yol iyi bitmez. Yine de ondan bir şey öğrendin."), influence: "medium", weight: 0.6, valence: -0.4 },
  { title: L("You'd tell your younger self it's fine", "Genç hâline 'iyisin' derdin"), desc: L("The worry back then was bigger than it needed to be.", "O zamanki kaygı olması gerekenden büyüktü."), influence: "high", weight: 0.7, valence: 0.7 },
  { title: L("It opened one door and closed another", "Bir kapı açtı, bir kapı kapadı"), desc: L("You can't have both lives. You chose this one.", "İki hayatı birden yaşayamazsın. Bunu seçtin."), influence: "high", weight: 0.7, valence: 0.3 },
  { title: L("You're proud of the boring parts", "Sıkıcı kısımlarla gurur duy"), desc: L("The quiet, steady days turned out to be the point.", "Sessiz, istikrarlı günler meğer asıl meseleymiş."), influence: "medium", weight: 0.7, valence: 0.6 },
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
