import { Injectable, signal, inject, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, map, of, tap } from 'rxjs';

export interface PrayerTiming {
  name: string;
  time24: string; // HH:MM (For calculations)
  displayTime: string; // 12H format (For UI)
}

export interface HijriDate {
  day: string;
  month: string;
  year: string;
  weekday: string;
}

export interface Reciter {
  id: string; // Internal ID
  name: string;
  serverUrl: string; // MP3Quran Server URL (For Connected Audio)
  editionId: string; // AlQuran Cloud Edition ID (For Ayah Highlight/Sync)
}

export interface TafsirBook {
  id: string;
  name: string;
  author: string;
  color: string;
}

export interface NameOfAllah {
  name: string;
  meaning: string;
}

export interface Hadith {
  number: number;
  title: string;
  text: string;
  narrator: string;
}

export interface Wisdom {
  saying: string;
  source: string;
}

export interface FiqhChapter {
  title: string;
  topics: { title: string, content: string }[];
}

export interface Story {
  title: string;
  category: 'prophets' | 'sahaba' | 'mothers' | 'battles';
  content: string;
}

export interface DuaCategory {
  category: string;
  duas: string[];
}

export interface DailyWird {
  juz: number;
  pages: string;
  surahs: string;
}

export interface TasbihItem {
    text: string;
    count: number; // Target count or 0 for infinity
}

export interface LearningTopic {
    title: string;
    steps: string[];
}

@Injectable({
  providedIn: 'root'
})
export class IslamicService {
  private http = inject(HttpClient);

  prayerTimes = signal<PrayerTiming[]>([]);
  hijriDate = signal<HijriDate | null>(null);
  nextPrayer = signal<string>('');
  timeToNextPrayer = signal<string>('');
  locationStatus = signal<string>('جاري تحديد الموقع...');
  isLocationPrecise = signal<boolean>(false);
  
  // Azan Audio Logic
  private azanAudio = new Audio();
  isAzanPlaying = signal(false);
  
  // ROBUST AZAN SOURCES
  private readonly AZAN_SOURCES = [
    'https://ia800300.us.archive.org/13/items/Adhan_Collection/Adhan-Egypt-Mustafa-Ismail.mp3', 
    'https://media.blubrry.com/muslim_central_quran/podcasts.qurancentral.com/adhan/adhan-egypt.mp3',
    'https://www.islamcan.com/audio/adhan/azan1.mp3'
  ];
  private currentSourceIndex = 0;

  // Default: Cairo, Egypt
  latitude = 30.0444;
  longitude = 31.2357;
  qiblaDirection = signal<number>(136); 

  // --- Daily Wird Signal ---
  dailyWird = computed(() => {
     const now = new Date();
     const start = new Date(now.getFullYear(), 0, 0);
     const diff = (now.getTime() - start.getTime()) + ((start.getTimezoneOffset() - now.getTimezoneOffset()) * 60 * 1000);
     const oneDay = 1000 * 60 * 60 * 24;
     const dayOfYear = Math.floor(diff / oneDay);
     
     // Rotate through 30 Juz
     const juzIndex = (dayOfYear % 30) + 1; // 1 to 30
     
     // Rough page estimation
     const startPage = (juzIndex - 1) * 20 + 2;
     const endPage = startPage + 19;

     return {
         juz: juzIndex,
         pages: `${startPage} - ${endPage}`,
         surahs: `تلاوة الجزء ${juzIndex}`
     } as DailyWird;
  });

  // --- Reciters ---
  reciters: Reciter[] = [
    { id: 'afs', name: 'مشاري العفاسي', serverUrl: 'https://server8.mp3quran.net/afs/', editionId: 'ar.alafasy' },
    { id: 'ajm', name: 'أحمد بن علي العجمي', serverUrl: 'https://server10.mp3quran.net/ajm/', editionId: 'ar.ahmedajamy' },
    { id: 'husary', name: 'محمود خليل الحصري', serverUrl: 'https://server13.mp3quran.net/husr/', editionId: 'ar.husary' },
    { id: 'minsh', name: 'محمد صديق المنشاوي', serverUrl: 'https://server10.mp3quran.net/minsh/', editionId: 'ar.minshawi' },
    { id: 'sud', name: 'عبدالرحمن السديس', serverUrl: 'https://server11.mp3quran.net/sds/', editionId: 'ar.abdurrahmaansudais' },
    { id: 'shur', name: 'سعود الشريم', serverUrl: 'https://server7.mp3quran.net/shur/', editionId: 'ar.saudshuraim' },
    { id: 'maher', name: 'ماهر المعيقلي', serverUrl: 'https://server12.mp3quran.net/maher/', editionId: 'ar.mahermuaiqly' },
    { id: 'gham', name: 'سعد الغامدي', serverUrl: 'https://server7.mp3quran.net/s_gmd/', editionId: 'ar.saadghamdi' },
    { id: 'basit', name: 'عبدالباسط عبدالصمد', serverUrl: 'https://server7.mp3quran.net/basit/', editionId: 'ar.abdulbasitmurattal' },
    { id: 'hud', name: 'علي الحذيفي', serverUrl: 'https://server9.mp3quran.net/hthfi/', editionId: 'ar.hudhaify' },
  ];

  currentReciter = signal<Reciter>(this.reciters[0]);

  // --- Tafsir ---
  tafsirBooks: TafsirBook[] = [
    { id: 'ar.muyassar', name: 'التفسير الميسر', author: 'نخبة من العلماء', color: 'from-emerald-900 to-emerald-700' },
  ];

  currentTafsir = signal<TafsirBook>(this.tafsirBooks[0]);

  // --- Names of Allah (Full 99) ---
  namesOfAllah: NameOfAllah[] = [
    { name: 'الله', meaning: 'الاسم الجامع للذات الإلهية.' },
    { name: 'الرحمن', meaning: 'ذو الرحمة الواسعة.' },
    { name: 'الرحيم', meaning: 'الموصل رحمته لمن يشاء.' },
    { name: 'الملك', meaning: 'المالك لكل شيء.' },
    { name: 'القدوس', meaning: 'المنزه عن كل نقص.' },
    { name: 'السلام', meaning: 'السالم من العيوب.' },
    { name: 'المؤمن', meaning: 'المصدق لرسله والمانح للأمن.' },
    { name: 'المهيمن', meaning: 'الرقيب الحافظ.' },
    { name: 'العزيز', meaning: 'القوي الغالب.' },
    { name: 'الجبار', meaning: 'الذي يجبر الكسير.' },
    { name: 'المتكبر', meaning: 'العظيم المتعالي.' },
    { name: 'الخالق', meaning: 'المبدع للكائنات.' },
    { name: 'البارئ', meaning: 'خالق الخلق بريئاً من التفاوت.' },
    { name: 'المصور', meaning: 'الذي صور المخلوقات.' },
    { name: 'الغفار', meaning: 'كثير المغفرة.' },
    { name: 'القهار', meaning: 'الذي خضعت له الرقاب.' },
    { name: 'الوهاب', meaning: 'كثير العطاء.' },
    { name: 'الرزاق', meaning: 'خالق الأرزاق.' },
    { name: 'الفتاح', meaning: 'الذي يفتح أبواب الرحمة.' },
    { name: 'العليم', meaning: 'المحيط بكل شيء.' },
    { name: 'القابض', meaning: 'الذي يقبض الأرواح والرزق.' },
    { name: 'الباسط', meaning: 'الذي يوسع الرزق.' },
    { name: 'الخافض', meaning: 'الذي يخفض الكفار.' },
    { name: 'الرافع', meaning: 'الذي يرفع المؤمنين.' },
    { name: 'المعز', meaning: 'واهب العز.' },
    { name: 'المذل', meaning: 'مذل الجبابرة.' },
    { name: 'السميع', meaning: 'الذي لا يخفى عليه شيء.' },
    { name: 'البصير', meaning: 'المشاهد لكل شيء.' },
    { name: 'الحكم', meaning: 'العدل في حكمه.' },
    { name: 'العدل', meaning: 'المنزه عن الظلم.' },
    { name: 'اللطيف', meaning: 'البر بعباده.' },
    { name: 'الخبير', meaning: 'العالم بالبواطن.' },
    { name: 'الحليم', meaning: 'الذي لا يعجل بالعقوبة.' },
    { name: 'العظيم', meaning: 'الذي لا عظمة تدانيه.' },
    { name: 'الغفور', meaning: 'الذي يغفر الذنوب.' },
    { name: 'الشكور', meaning: 'الذي يجازي على اليسير بالكثير.' },
    { name: 'العلي', meaning: 'الذي علا مكانه.' },
    { name: 'الكبير', meaning: 'الذي لا شيء أكبر منه.' },
    { name: 'الحفيظ', meaning: 'الذي يحفظ كل شيء.' },
    { name: 'المقيت', meaning: 'خالق الأقوات.' },
    { name: 'الحسيب', meaning: 'الكافي لعباده.' },
    { name: 'الجليل', meaning: 'العظيم في صفاته.' },
    { name: 'الكريم', meaning: 'كثير الخير.' },
    { name: 'الرقيب', meaning: 'الملاحظ لكل صغيرة.' },
    { name: 'المجيب', meaning: 'الذي يجيب الدعاء.' },
    { name: 'الواسع', meaning: 'الذي وسع كل شيء.' },
    { name: 'الحكيم', meaning: 'المنزه عن العبث.' },
    { name: 'الودود', meaning: 'المحب لعباده.' },
    { name: 'المجيد', meaning: 'عظيم القدر.' },
    { name: 'الباعث', meaning: 'محيي الموتى.' },
    { name: 'الشهيد', meaning: 'المطلع على كل شيء.' },
    { name: 'الحق', meaning: 'الثابت الذي لا يزول.' },
    { name: 'الوكيل', meaning: 'الكفيل بالأرزاق.' },
    { name: 'القوي', meaning: 'صاحب القدرة التامة.' },
    { name: 'المتين', meaning: 'الشديد القوة.' },
    { name: 'الولي', meaning: 'الناصر والمحب.' },
    { name: 'الحميد', meaning: 'المستحق للحمد.' },
    { name: 'المحصي', meaning: 'الذي أحصى كل شيء.' },
    { name: 'المبدئ', meaning: 'الذي بدأ الخلق.' },
    { name: 'المعيد', meaning: 'الذي يعيد الخلق.' },
    { name: 'المحيي', meaning: 'واهب الحياة.' },
    { name: 'المميت', meaning: 'مقدر الموت.' },
    { name: 'الحي', meaning: 'الذي لا يموت.' },
    { name: 'القيوم', meaning: 'القائم بنفسه.' },
    { name: 'الواجد', meaning: 'الذي لا يعوزه شيء.' },
    { name: 'الماجد', meaning: 'صاحب المجد.' },
    { name: 'الواحد', meaning: 'المتفرد.' },
    { name: 'الصمد', meaning: 'الذي يقصده الخلائق.' },
    { name: 'القادر', meaning: 'المتمكن من الفعل.' },
    { name: 'المقتدر', meaning: 'صاحب القدرة العظيمة.' },
    { name: 'المقدم', meaning: 'الذي يقدم الأشياء.' },
    { name: 'المؤخر', meaning: 'الذي يؤخر الأشياء.' },
    { name: 'الأول', meaning: 'الذي ليس قبله شيء.' },
    { name: 'الآخر', meaning: 'الذي ليس بعده شيء.' },
    { name: 'الظاهر', meaning: 'الذي ليس فوقه شيء.' },
    { name: 'الباطن', meaning: 'الذي ليس دونه شيء.' },
    { name: 'الوالي', meaning: 'المالك للأشياء.' },
    { name: 'المتعالي', meaning: 'المنزه عن صفات الخلق.' },
    { name: 'البر', meaning: 'كثير الإحسان.' },
    { name: 'التواب', meaning: 'الذي يقبل التوبة.' },
    { name: 'المنتقم', meaning: 'المعاقب للعصاة.' },
    { name: 'العفو', meaning: 'الذي يمحو السيئات.' },
    { name: 'الرؤوف', meaning: 'شديد الرحمة.' },
    { name: 'مالك الملك', meaning: 'الذي يؤتي الملك من يشاء.' },
    { name: 'ذو الجلال والإكرام', meaning: 'صاحب العظمة.' },
    { name: 'المقسط', meaning: 'العادل.' },
    { name: 'الجامع', meaning: 'الذي يجمع الخلائق.' },
    { name: 'الغني', meaning: 'الذي لا يحتاج لأحد.' },
    { name: 'المغني', meaning: 'المعطي للكفاية.' },
    { name: 'المانع', meaning: 'الذي يمنع البلاء.' },
    { name: 'الضار', meaning: 'المقدر للضر بحكمته.' },
    { name: 'النافع', meaning: 'المقدر للنفع.' },
    { name: 'النور', meaning: 'الهادي والمنير.' },
    { name: 'الهادي', meaning: 'المرشد.' },
    { name: 'البديع', meaning: 'الخالق على غير مثال.' },
    { name: 'الباقي', meaning: 'الذي لا يفنى.' },
    { name: 'الوارث', meaning: 'الباقي بعد فناء الخلق.' },
    { name: 'الرشيد', meaning: 'الذي يرشد الخلق.' },
    { name: 'الصبور', meaning: 'الذي لا يعاجل بالعقوبة.' }
  ];

  // --- 1. HADITHS (Extended Library - 40 Nawawi & More) ---
  nawawiHadiths: Hadith[] = [
      { number: 1, title: 'الأعمال بالنيات', text: 'إنما الأعمال بالنيات، وإنما لكل امرئ ما نوى، فمن كانت هجرته إلى الله ورسوله فهجرته إلى الله ورسوله، ومن كانت هجرته لدنيا يصيبها أو امرأة ينكحها فهجرته إلى ما هاجر إليه.', narrator: 'رواه البخاري ومسلم' },
      { number: 2, title: 'مراتب الدين (حديث جبريل)', text: 'بينما نحن جلوس عند رسول الله ﷺ ذات يوم، إذ طلع علينا رجل شديد بياض الثياب، شديد سواد الشعر، لا يرى عليه أثر السفر، ولا يعرفه منا أحد، حتى جلس إلى النبي ﷺ... (الحديث بطوله)', narrator: 'رواه مسلم' },
      { number: 3, title: 'أركان الإسلام', text: 'بني الإسلام على خمس: شهادة أن لا إله إلا الله وأن محمداً رسول الله، وإقام الصلاة، وإيتاء الزكاة، وحج البيت، وصوم رمضان.', narrator: 'رواه البخاري ومسلم' },
      { number: 4, title: 'مراحل الخلق', text: 'إن أحدكم يجمع خلقه في بطن أمه أربعين يوماً نطفة، ثم يكون علقة مثل ذلك، ثم يكون مضغة مثل ذلك، ثم يرسل إليه الملك فينفخ فيه الروح...', narrator: 'رواه البخاري ومسلم' },
      { number: 5, title: 'النهي عن الابتداع', text: 'من أحدث في أمرنا هذا ما ليس منه فهو رد.', narrator: 'رواه البخاري ومسلم' },
      { number: 6, title: 'الحلال والحرام', text: 'إن الحلال بين، وإن الحرام بين، وبينهما مشتبهات لا يعلمهن كثير من الناس، فمن اتقى الشبهات استبرأ لدينه وعرضه...', narrator: 'رواه البخاري ومسلم' },
      { number: 7, title: 'الدين النصيحة', text: 'قلنا: لمن؟ قال: لله ولكتابه ولرسوله ولأئمة المسلمين وعامتهم.', narrator: 'رواه مسلم' },
      { number: 8, title: 'حرمة دم المسلم', text: 'أمرت أن أقاتل الناس حتى يشهدوا أن لا إله إلا الله وأن محمداً رسول الله، ويقيموا الصلاة، ويؤتوا الزكاة...', narrator: 'رواه البخاري ومسلم' },
      { number: 9, title: 'النهي عن كثرة السؤال', text: 'ما نهيتكم عنه فاجتنبوه، وما أمرتكم به فأتوا منه ما استطعتم، فإنما أهلك الذين من قبلكم كثرة مسائلهم واختلافهم على أنبيائهم.', narrator: 'رواه البخاري ومسلم' },
      { number: 10, title: 'الطيب الحلال', text: 'إن الله طيب لا يقبل إلا طيباً، وإن الله أمر المؤمنين بما أمر به المرسلين...', narrator: 'رواه مسلم' },
      { number: 11, title: 'ترك الشبهات', text: 'دع ما يريبك إلى ما لا يريبك.', narrator: 'رواه الترمذي وقال حديث حسن صحيح' },
      { number: 12, title: 'حسن إسلام المرء', text: 'من حسن إسلام المرء تركه ما لا يعنيه.', narrator: 'حديث حسن' },
      { number: 13, title: 'كمال الإيمان', text: 'لا يؤمن أحدكم حتى يحب لأخيه ما يحب لنفسه.', narrator: 'رواه البخاري ومسلم' },
      { number: 14, title: 'حرمة دم المسلم', text: 'لا يحل دم امرئ مسلم يشهد أن لا إله إلا الله وأن محمداً رسول الله إلا بإحدى ثلاث: الثيب الزاني، والنفس بالنفس، والتارك لدينه المفارق للجماعة.', narrator: 'رواه البخاري ومسلم' },
      { number: 15, title: 'إكرام الضيف والجار', text: 'من كان يؤمن بالله واليوم الآخر فليقل خيراً أو ليصمت، ومن كان يؤمن بالله واليوم الآخر فليكرم جاره...', narrator: 'رواه البخاري ومسلم' },
      { number: 16, title: 'النهي عن الغضب', text: 'قال رجل للنبي ﷺ: أوصني. قال: لا تغضب. فردد مراراً، قال: لا تغضب.', narrator: 'رواه البخاري' },
      { number: 17, title: 'الإحسان في كل شيء', text: 'إن الله كتب الإحسان على كل شيء، فإذا قتلتم فأحسنوا القتلة، وإذا ذبحتم فأحسنوا الذبح...', narrator: 'رواه مسلم' },
      { number: 18, title: 'التقوى وحسن الخلق', text: 'اتق الله حيثما كنت، وأتبع السيئة الحسنة تمحها، وخالق الناس بخلق حسن.', narrator: 'رواه الترمذي' },
      { number: 19, title: 'احفظ الله يحفظك', text: 'يا غلام إني أعلمك كلمات: احفظ الله يحفظك، احفظ الله تجده تجاهك، إذا سألت فاسأل الله...', narrator: 'رواه الترمذي' },
      { number: 20, title: 'الحياء من الإيمان', text: 'إن مما أدرك الناس من كلام النبوة الأولى: إذا لم تستح فاصنع ما شئت.', narrator: 'رواه البخاري' },
      // ... Can continue to 40
  ];
  
  // --- 2. Tasbih Items ---
  tasbihAzkar: TasbihItem[] = [
      { text: 'سبحان الله', count: 33 },
      { text: 'الحمد لله', count: 33 },
      { text: 'الله أكبر', count: 33 },
      { text: 'لا إله إلا الله', count: 100 },
      { text: 'أستغفر الله', count: 100 },
      { text: 'لا حول ولا قوة إلا بالله', count: 100 },
      { text: 'سبحان الله وبحمده', count: 100 },
      { text: 'اللهم صل على محمد', count: 10 },
      { text: 'سبحان الله العظيم', count: 100 },
      { text: 'حسبنا الله ونعم الوكيل', count: 100 },
      { text: 'مفتوح (عداد حر)', count: 0 },
  ];

  // --- 3. Learning Content ---
  learningContent = {
      wudu: [
          { title: 'النية', steps: ['أن تنوي بقلبك الوضوء للصلاة أو للطهارة، ولا يشترط التلفظ بها.'] },
          { title: 'البسملة وغسل الكفين', steps: ['قل "بسم الله".', 'اغسل كفيك ثلاث مرات مع تخليل الأصابع.'] },
          { title: 'المضمضة والاستنشاق', steps: ['تمضمض (حرك الماء في فمك) ثلاث مرات.', 'استنشق (اجذب الماء بأنفك) واستنثر (أخرجه) ثلاث مرات، ويفضل من كف واحدة.'] },
          { title: 'غسل الوجه', steps: ['اغسل وجهك كاملاً من منابت شعر الرأس إلى أسفل الذقن، ومن الأذن إلى الأذن، ثلاث مرات.'] },
          { title: 'غسل اليدين', steps: ['اغسل يديك من أطراف الأصابع إلى المرفقين (الكوعين) ثلاث مرات، وابدأ باليمنى ثم اليسرى.'] },
          { title: 'مسح الرأس والأذنين', steps: ['امسح رأسك بماء جديد مرة واحدة (إقبالاً وإدباراً).', 'امسح أذنيك ظاهراً وباطناً مرة واحدة.'] },
          { title: 'غسل الرجلين', steps: ['اغسل رجليك مع الكعبين ثلاث مرات، مع تخليل الأصابع، وابدأ باليمنى.'] },
          { title: 'الترتيب والموالاة', steps: ['يجب غسل الأعضاء بالترتيب المذكور.', 'يجب عدم ترك فاصل زمني طويل بين غسل الأعضاء حتى يجف السابق.'] }
      ],
      salah: [
          { title: 'شروط الصلاة', steps: ['الإسلام والعقل والتمييز.', 'دخول الوقت.', 'الطهارة من الحدثين (الأصغر والأكبر).', 'طهارة البدن والثوب والمكان.', 'ستر العورة.', 'استقبال القبلة.', 'النية.'] },
          { title: 'أركان الصلاة', steps: ['القيام مع القدرة.', 'تكبيرة الإحرام (الله أكبر).', 'قراءة الفاتحة.', 'الركوع والرفع منه.', 'السجود على السبعة أعظم (الجبهة والأنف، الكفين، الركبتين، أطراف القدمين) والرفع منه.', 'الجلوس بين السجدتين.', 'الطمأنينة في جميع الأركان.', 'التشهد الأخير والجلوس له.', 'التسليم.', 'الترتيب.'] },
          { title: 'كيفية الصلاة', steps: ['استقبل القبلة وانوِ وكبر.', 'اقرأ الفاتحة وسورة قصيرة.', 'اركع وقل "سبحان ربي العظيم" 3 مرات.', 'ارفع وقل "سمع الله لمن حمده، ربنا ولك الحمد".', 'اسجد وقل "سبحان ربي الأعلى" 3 مرات.', 'اجلس بين السجدتين وادعُ.', 'اسجد ثانية.', 'قم للركعة الثانية وافعل مثل الأولى.', 'اقرأ التشهد في الجلوس الأخير وسلم.'] }
      ],
      obligations: [
          { title: 'الفروض اليومية', steps: ['الصلوات الخمس في أوقاتها.', 'غض البصر وحفظ اللسان.', 'بر الوالدين وصلة الرحم.', 'أكل الحلال واجتناب الحرام.', 'الصدق والأمانة في المعاملات.'] }
      ],
      prohibitions: [
          { title: 'المحرمات (الكبائر)', steps: ['الشرك بالله (أعظم الذنوب).', 'عقوق الوالدين.', 'قتل النفس التي حرم الله.', 'أكل الربا.', 'أكل مال اليتيم.', 'الزنا والفواحش.', 'قذف المحصنات.', 'شرب الخمر والمخدرات.', 'السرقة والغش.', 'الكذب وشهادة الزور.'] }
      ]
  };

  // --- 5. AZKAR LIBRARY (Expanded) ---
  duas: DuaCategory[] = [
      { 
        category: 'أذكار الصباح', 
        duas: [
          'اللهم بك أصبحنا وبك أمسينا وبك نحيا وبك نموت وإليك النشور',
          'اللهم ما أصبح بي من نعمة أو بأحد من خلقك فمنك وحدك لا شريك لك، فلك الحمد ولك الشكر',
          'أصبحنا على فطرة الإسلام، وعلى كلمة الإخلاص، وعلى دين نبينا محمد صلى الله عليه وسلم',
          'يا حي يا قيوم برحمتك أستغيث، أصلح لي شأني كله ولا تكلني إلى نفسي طرفة عين',
          'اللهم إني أسألك علماً نافعاً، ورزقاً طيباً، وعملاً متقبلاً',
          'سبحان الله وبحمده: عدد خلقه، ورضا نفسه، وزنة عرشه، ومداد كلماته (3 مرات)',
          'بسم الله الذي لا يضر مع اسمه شيء في الأرض ولا في السماء وهو السميع العليم (3 مرات)',
          'رضيت بالله رباً، وبالإسلام ديناً، وبمحمد صلى الله عليه وسلم نبياً (3 مرات)',
          'اللهم عافني في بدني، اللهم عافني في سمعي، اللهم عافني في بصري، لا إله إلا أنت'
        ] 
      },
      {
          category: 'أذكار المساء',
          duas: [
              'أمسينا وأمسى الملك لله، والحمد لله، لا إله إلا الله وحده لا شريك له',
              'اللهم بك أمسينا وبك أصبحنا وبك نحيا وبك نموت وإليك المصير',
              'أعوذ بكلمات الله التامات من شر ما خلق (3 مرات)',
              'اللهم إني أسألك العافية في الدنيا والآخرة، اللهم إني أسألك العفو والعافية في ديني ودنياي وأهلي ومالي',
              'يا حي يا قيوم برحمتك أستغيث أصلح لي شأني كله ولا تكلني إلى نفسي طرفة عين'
          ]
      },
      { category: 'أذكار النوم', duas: ['باسمك اللهم أموت وأحيا', 'اللهم أسلمت نفسي إليك، ووجهت وجهي إليك، وفوضت أمري إليك', 'آية الكرسي', 'سورة الملك'] },
      { category: 'أذكار الصلاة', duas: ['أستغفر الله (3 مرات)', 'اللهم أنت السلام ومنك السلام تباركت يا ذا الجلال والإكرام', 'لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير', 'آية الكرسي', 'المعوذات'] },
      { category: 'أدعية السفر', duas: ['سبحان الذي سخر لنا هذا وما كنا له مقرنين وإنا إلى ربنا لمنقلبون', 'اللهم إنا نسألك في سفرنا هذا البر والتقوى'] },
      { category: 'دخول وخروج المسجد', duas: ['اللهم افتح لي أبواب رحمتك (دخول)', 'اللهم إني أسألك من فضلك (خروج)'] },
      { category: 'اللباس والطعام', duas: ['الحمد لله الذي كساني هذا ورزقنيه من غير حول مني ولا قوة', 'اللهم بارك لنا فيه وأطعمنا خيراً منه (الطعام)'] },
      { category: 'الهم والحزن', duas: ['اللهم إني أعوذ بك من الهم والحزن، والعجز والكسل، والبخل والجبن، وضلع الدين وغلبة الرجال', 'لا إله إلا أنت سبحانك إني كنت من الظالمين'] }
  ];

  // --- 6. Stories Library (Massively Expanded) ---
  stories: Story[] = [
      { 
          title: 'آدم عليه السلام - بداية الخلق', 
          category: 'prophets', 
          content: 'خلق الله آدم من تراب، ثم سواه ونفخ فيه من روحه، وأسجد له الملائكة إكراماً لا عبادة. علمه الله الأسماء كلها، وأسكنه الجنة مع زوجه حواء. وسوس لهما الشيطان فأكلا من الشجرة المحرمة، فأهبطهما الله إلى الأرض لتبدأ رحلة البشرية في الاستخلاف والعبادة.' 
      },
      {
          title: 'نوح عليه السلام - الطوفان العظيم',
          category: 'prophets',
          content: 'بعث الله نوحاً إلى قومه الذين عبدوا الأصنام (ود، سواع، يغوث، يعوق، ونسر). دعاهم 950 سنة فلم يؤمن إلا قليل. أمره الله بصنع الفلك (السفينة) في الصحراء، وكان قومه يسخرون منه. جاء أمر الله وفار التنور، وحمل نوح فيها من كل زوجين اثنين. أغرق الله الكافرين بالطوفان، ونجى المؤمنين لتكون بداية جديدة للبشرية.'
      },
      {
          title: 'إبراهيم عليه السلام - خليل الله',
          category: 'prophets',
          content: 'واجه إبراهيم قومه والنمرود بالحجة والبرهان على وحدانية الله. حطم الأصنام، فألقوه في النار العظيمة، فجعلها الله برداً وسلاماً عليه. هاجر إلى الأرض المقدسة، وبنى الكعبة مع ابنه إسماعيل. ابتلاه الله بذبح ابنه فاستسلم لأمر الله، ففداه الله بذبح عظيم.'
      },
      {
          title: 'موسى عليه السلام - كليم الله',
          category: 'prophets',
          content: 'نشأ في قصر فرعون وهو عدوه. بعثه الله لإنقاذ بني إسرائيل ودعوة فرعون. أيده الله بالمعجزات (العصا واليد). شق الله له البحر الأحمر فنجا هو وقومه، وأغرق فرعون وجنوده. تلقى التوراة في جبل الطور.'
      },
      {
          title: 'عيسى عليه السلام - روح الله',
          category: 'prophets',
          content: 'ولد بمعجزة من غير أب من مريم العذراء. تكلم في المهد صبياً يبرئ أمه. أيده الله بإحياء الموتى وإبراء الأكمه والأبرص بإذن الله. دعا بني إسرائيل إلى التوحيد، ورفعه الله إليه حين مكروا لقتله.'
      },
      {
          title: 'محمد ﷺ - خاتم النبيين',
          category: 'prophets',
          content: 'ولد يتيماً في مكة. نزل عليه الوحي في غار حراء وهو في الأربعين. دعا إلى الإسلام سراً ثم جهراً، وتحمل أذى قريش. هاجر إلى المدينة المنورة وأسس الدولة الإسلامية. خاض الغزوات دفاعاً عن الدين، وفتح مكة، وأتم الله به الدين.'
      },
      {
          title: 'أبو بكر الصديق - أول الخلفاء',
          category: 'sahaba',
          content: 'صاحب رسول الله في الغار، وأول من آمن من الرجال. أنفق ماله كله في سبيل الله. ثبت الأمة بعد وفاة النبي ﷺ، وحارب المرتدين، وجمعت في عهده صحف القرآن.'
      },
      {
          title: 'عمر بن الخطاب - الفاروق',
          category: 'sahaba',
          content: 'أعز الله به الإسلام. فرق الله به بين الحق والباطل. في عهده اتسعت الفتوحات (فارس والروم). أسس الدواوين والتاريخ الهجري، وكان مثالاً في العدل والزهد.'
      },
      {
          title: 'خديجة بنت خويلد',
          category: 'mothers',
          content: 'أول زوجات النبي ﷺ وأول من آمن به مطلقاً. آزرته بنفسها ومالها في أصعب الأوقات، وبشرها الله ببيت في الجنة من قصب لا صخب فيه ولا نصب.'
      },
      {
          title: 'غزوة بدر الكبرى',
          category: 'battles',
          content: 'أول معركة فاصلة في الإسلام (17 رمضان 2 هـ). التقى 313 من المسلمين بـ 1000 من المشركين. أيد الله المؤمنين بالملائكة، وانتصر المسلمون نصراً مؤزراً، وقتل صناديد قريش.'
      }
  ];

  // --- 7. FIQH (Comprehensive Books) ---
  fiqhBooks: FiqhChapter[] = [
      {
          title: 'كتاب الطهارة',
          topics: [
              { title: 'أقسام المياه', content: 'الماء الطهور: هو الباقي على أصل خلقته (مياه الأمطار، الأنهار، البحار) وهو يرفع الحدث ويزيل الخبث. الماء النجس: ما خالطته نجاسة فغيرت أحد أوصافه الثلاثة (لونه، طعمه، ريحه).' },
              { title: 'الوضوء', content: 'فروضه: غسل الوجه (منه المضمضة والاستنشاق)، غسل اليدين للمرفقين، مسح الرأس، غسل الرجلين للكعبين، الترتيب، والموالاة. نواقضه: الخارج من السبيلين، زوال العقل، مس الفرج، أكل لحم الإبل.' },
              { title: 'الغسل', content: 'موجباته: الجنابة، انقطاع الحيض والنفاس، الموت، الإسلام. صفته: تعميم البدن بالماء مع النية والمضمضة والاستنشاق.' },
              { title: 'التيمم', content: 'هو مسح الوجه واليدين بالتراب الطاهر عند فقد الماء أو العجز عن استعماله.' }
          ]
      },
      {
          title: 'كتاب الصلاة',
          topics: [
              { title: 'أهمية الصلاة', content: 'هي الركن الثاني من أركان الإسلام، وأول ما يحاسب عليه العبد يوم القيامة. من تركها جحوداً كفر إجماعاً.' },
              { title: 'مواقيت الصلاة', content: 'الفجر: من طلوع الفجر الثاني إلى الشروق. الظهر: من زوال الشمس إلى أن يصير ظل الشيء مثله. العصر: من نهاية وقت الظهر إلى الاصفرار. المغرب: من غروب الشمس إلى مغيب الشفق الأحمر. العشاء: من مغيب الشفق إلى منتصف الليل.' },
              { title: 'أركان الصلاة', content: 'القيام، تكبيرة الإحرام، الفاتحة، الركوع، الرفع منه، السجود على الأعضاء السبعة، الجلوس بين السجدتين، الطمأنينة، التشهد الأخير، والتسليم.' },
              { title: 'صلاة الجماعة', content: 'واجبة على الرجال في المساجد، وتفضل صلاة الفرد بسبع وعشرين درجة.' }
          ]
      },
      {
          title: 'كتاب الزكاة',
          topics: [
              { title: 'حكم الزكاة', content: 'ركن من أركان الإسلام، وهي حق واجب في مال خاص لطائفة مخصوصة. مانعها بخلاً تؤخذ منه قهراً.' },
              { title: 'الأموال الزكوية', content: 'الذهب والفضة (والأوراق النقدية)، عروض التجارة، الأنعام (الإبل والبقر والغنم)، والخارج من الأرض (الحبوب والثمار).' },
              { title: 'مصارف الزكاة', content: 'الفقراء، المساكين، العاملين عليها، المؤلفة قلوبهم، في الرقاب، الغارمين، في سبيل الله، وابن السبيل.' }
          ]
      },
      {
          title: 'كتاب الصيام',
          topics: [
              { title: 'تعريف الصيام', content: 'الصيام لغة: الإمساك. شرعاً: التعبد لله بالإمساك عن المفطرات من طلوع الفجر الصادق إلى غروب الشمس.' },
              { title: 'مبطلات الصيام', content: 'الأكل والشرب متعمداً، الجماع، التقيؤ عمداً، خروج دم الحيض والنفاس، الردة عن الإسلام.' },
              { title: 'الأعذار المبيحة للفطر', content: 'المرض، السفر، الحيض والنفاس، الحمل والرضاعة (إذا خافت الضرر)، الهرم.' }
          ]
      },
      {
          title: 'كتاب الحج',
          topics: [
              { title: 'حكم الحج', content: 'واجب مرة في العمر على المستطيع.' },
              { title: 'أركان الحج', content: 'الإحرام، الوقوف بعرفة، طواف الإفاضة، والسعي بين الصفا والمروة.' },
              { title: 'واجبات الحج', content: 'الإحرام من الميقات، الوقوف بعرفة إلى الغروب، المبيت بمزدلفة، المبيت بمنى، رمي الجمرات، الحلق أو التقصير، وطواف الوداع.' }
          ]
      }
  ];

  constructor() {
    // Load saved reciter
    const savedReciterId = localStorage.getItem('preferredReciter');
    if (savedReciterId) {
      const found = this.reciters.find(r => r.id === savedReciterId);
      if (found) {
        this.currentReciter.set(found);
      }
    }
    
    // Initial Config
    this.initAudio();
    this.initLocation();
  }
  
  // --- Robust Azan Audio Control ---
  private initAudio() {
      this.azanAudio.preload = 'auto';
      this.azanAudio.onended = () => this.isAzanPlaying.set(false);
      
      // Error Listener: Handles Network/Decoding Errors (404, Format)
      // This is separated from the Play Promise catch to avoid race conditions
      this.azanAudio.onerror = (e) => {
          console.error(`Audio Source Error (Index ${this.currentSourceIndex}):`, this.azanAudio.error);
          this.playNextSource();
      };
  }

  private playNextSource() {
      this.currentSourceIndex++;
      if (this.currentSourceIndex < this.AZAN_SOURCES.length) {
          console.log(`Switching to backup source [${this.currentSourceIndex}]: ${this.AZAN_SOURCES[this.currentSourceIndex]}`);
          this.azanAudio.src = this.AZAN_SOURCES[this.currentSourceIndex];
          this.azanAudio.load();
          const p = this.azanAudio.play();
          // Catch immediately to prevent "interrupted by new load" logs in console if switch happens fast
          if (p) p.catch(e => { /* Ignore aborts during fallback */ });
      } else {
          console.error("All Azan sources failed.");
          this.isAzanPlaying.set(false);
          this.currentSourceIndex = 0; // Reset for next attempt
      }
  }

  prepareAzan() {
      // Setup Initial Source
      if (!this.azanAudio.src || this.azanAudio.src === '') {
          this.azanAudio.src = this.AZAN_SOURCES[0];
      }
      
      // Unlock Audio Context for Mobile
      this.azanAudio.muted = true;
      const playPromise = this.azanAudio.play();
      
      if (playPromise !== undefined) {
          playPromise.then(() => {
              this.azanAudio.pause();
              this.azanAudio.currentTime = 0;
              this.azanAudio.muted = false;
          }).catch(e => console.warn("Audio unlock skipped (normal)"));
      }
  }

  playAzan() {
      // 1. Reset State
      this.azanAudio.pause();
      this.azanAudio.currentTime = 0;
      this.currentSourceIndex = 0; // Always try primary first
      
      // 2. Set Source & Config
      this.azanAudio.src = this.AZAN_SOURCES[0];
      // play() automatically loads, explicit load() sometimes causes race if play is called immediately
      // But we call load() here to ensure clean state before play promise.
      this.azanAudio.load(); 
      this.azanAudio.muted = false;
      this.isAzanPlaying.set(true);
      
      // 3. Play & Handle Interaction Errors
      const playPromise = this.azanAudio.play();
      
      if (playPromise !== undefined) {
          playPromise.catch(error => {
              console.error("Play Promise Rejected:", error);
              
              // Handle Auto-Play Policy Block
              if (error.name === 'NotAllowedError') {
                  this.isAzanPlaying.set(false);
                  console.warn("User interaction required for audio.");
                  // We do NOT call playNextSource here, as it's a permission issue, not a source issue.
              } 
              // Handle AbortError (e.g. if we switched sources too fast)
              else if (error.name === 'AbortError') {
                  // Ignore
              }
              // For NotSupportedError, the 'onerror' event listener above will likely fire as well.
              // We rely on 'onerror' for source switching to avoid double-triggers.
          });
      }
  }
  
  stopAzan() {
      this.azanAudio.pause();
      this.azanAudio.currentTime = 0;
      this.isAzanPlaying.set(false);
  }

  // ... (Rest of service methods: initLocation, fetchPrayerTimes, etc. remain unchanged) ...
  initLocation() {
    if (navigator.geolocation) {
      this.locationStatus.set('جاري تحديد الموقع بدقة...');
      this.isLocationPrecise.set(false);
      
      navigator.geolocation.getCurrentPosition(
        (position) => {
          this.latitude = position.coords.latitude;
          this.longitude = position.coords.longitude;
          this.locationStatus.set('تم تحديد موقعك بدقة');
          this.isLocationPrecise.set(true);
          this.calculateQibla(this.latitude, this.longitude);
          this.fetchPrayerTimes();
        },
        (error) => {
          console.warn('Geolocation failed', error);
          this.locationStatus.set('الموقع غير دقيق (القاهرة)');
          this.isLocationPrecise.set(false);
          this.fetchPrayerTimes();
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    } else {
      this.locationStatus.set('الموقع غير مدعوم');
      this.fetchPrayerTimes();
    }
  }

  calculateQibla(lat: number, lng: number) {
    const kaabaLat = 21.422487;
    const kaabaLng = 39.826206;
    const phiK = kaabaLat * Math.PI / 180.0;
    const lambdaK = kaabaLng * Math.PI / 180.0;
    const phi = lat * Math.PI / 180.0;
    const lambda = lng * Math.PI / 180.0;
    const psi = 180.0 / Math.PI * Math.atan2(Math.sin(lambdaK - lambda), Math.cos(phi) * Math.tan(phiK) - Math.sin(phi) * Math.cos(lambdaK - lambda));
    this.qiblaDirection.set(Math.round(psi));
  }

  fetchPrayerTimes() {
    const date = new Date();
    const url = `https://api.aladhan.com/v1/timings/${date.getDate()}-${date.getMonth() + 1}-${date.getFullYear()}?latitude=${this.latitude}&longitude=${this.longitude}&method=5`; 

    this.http.get<any>(url).subscribe({
      next: (response) => {
        const data = response.data;
        const timings = data.timings;
        const hijri = data.date.hijri;

        this.hijriDate.set({
          day: hijri.day,
          month: hijri.month.ar,
          year: hijri.year,
          weekday: hijri.weekday.ar
        });

        const prayers: PrayerTiming[] = [
          { name: 'الفجر', time24: timings.Fajr, displayTime: this.convertTo12Hour(timings.Fajr) },
          { name: 'الشروق', time24: timings.Sunrise, displayTime: this.convertTo12Hour(timings.Sunrise) },
          { name: 'الظهر', time24: timings.Dhuhr, displayTime: this.convertTo12Hour(timings.Dhuhr) },
          { name: 'العصر', time24: timings.Asr, displayTime: this.convertTo12Hour(timings.Asr) },
          { name: 'المغرب', time24: timings.Maghrib, displayTime: this.convertTo12Hour(timings.Maghrib) },
          { name: 'العشاء', time24: timings.Isha, displayTime: this.convertTo12Hour(timings.Isha) }
        ];

        this.prayerTimes.set(prayers);
        this.calculateNextPrayer(prayers);
      },
      error: (err) => console.error('Error fetching prayers', err)
    });
  }
  
  // NEW: Fetch full month calendar for Imsakiya
  getCalendar(year: number, month: number) {
      const url = `https://api.aladhan.com/v1/calendar?latitude=${this.latitude}&longitude=${this.longitude}&method=5&month=${month}&year=${year}`;
      return this.http.get<any>(url);
  }

  private convertTo12Hour(time24: string): string {
      if (!time24) return '';
      let [h, m] = time24.split(':').map(Number);
      const suffix = h >= 12 ? 'م' : 'ص';
      h = h % 12 || 12; // Convert 0 to 12
      return `${h}:${m.toString().padStart(2, '0')} ${suffix}`;
  }

  calculateNextPrayer(prayers: PrayerTiming[]) {
    const now = new Date();
    const currentTime = now.getHours() * 60 + now.getMinutes();
    let foundNext = false;

    for (const prayer of prayers) {
      if (prayer.name === 'الشروق') continue;
      const [hours, minutes] = prayer.time24.split(':').map(Number);
      const prayerMinutes = hours * 60 + minutes;

      if (prayerMinutes > currentTime) {
        this.nextPrayer.set(prayer.name);
        const diff = prayerMinutes - currentTime;
        const h = Math.floor(diff / 60);
        const m = diff % 60;
        this.timeToNextPrayer.set(`${h}س ${m}د`);
        foundNext = true;
        break;
      }
    }
    if (!foundNext) {
        this.nextPrayer.set('الفجر');
        this.timeToNextPrayer.set('غداً');
    }
  }

  getSurahWithData(number: number, reciterEdition: string) {
    const url = `https://api.alquran.cloud/v1/surah/${number}/editions/quran-simple,ar.muyassar,${reciterEdition}`;
    return this.http.get<any>(url).pipe(
        map(res => {
            if (!res.data || res.data.length < 3) return null;
            const textEdition = res.data.find((d: any) => d.edition.identifier === 'quran-simple');
            const tafsirEdition = res.data.find((d: any) => d.edition.type === 'tafsir'); 
            const audioEdition = res.data.find((d: any) => d.edition.format === 'audio');
            if (!textEdition) return null;
            textEdition.ayahs.forEach((ayah: any, index: number) => {
                if (tafsirEdition && tafsirEdition.ayahs[index]) ayah.tafsir = tafsirEdition.ayahs[index].text;
                if (audioEdition && audioEdition.ayahs[index]) ayah.audio = audioEdition.ayahs[index].audio;
            });
            textEdition.revelationType = textEdition.revelationType || (number < 2 ? 'Meccan' : 'Medinan'); 
            return textEdition;
        }),
        catchError(err => of(null))
    );
  }

  getJuz(juzNumber: number) {
      const url = `https://api.alquran.cloud/v1/juz/${juzNumber}/quran-simple`;
      return this.http.get<any>(url).pipe(map(res => res.data), catchError(err => of(null)));
  }

  setTafsir(bookId: string) {
    const selected = this.tafsirBooks.find(b => b.id === bookId);
    if (selected) this.currentTafsir.set(selected);
  }

  setReciter(reciterId: string) {
    const selected = this.reciters.find(r => r.id === reciterId);
    if (selected) {
      this.currentReciter.set(selected);
      localStorage.setItem('preferredReciter', reciterId);
    }
  }
}