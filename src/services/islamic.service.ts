import { Injectable, signal, inject, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map } from 'rxjs';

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
  id: string; 
  name: string;
  serverUrl: string; 
  editionId: string;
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
    count: number; 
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
    'https://media.blubrry.com/muslim_central_quran/podcasts.qurancentral.com/adhan/makkah.mp3', 
    'https://download.tvquran.com/download/Adhan/Makkah_Adhan_1.mp3',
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
     
     const juzIndex = (dayOfYear % 30) + 1; // 1 to 30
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
    { id: 'maher', name: 'ماهر المعيقلي', serverUrl: 'https://server12.mp3quran.net/maher/', editionId: 'ar.mahermuaiqly' },
    { id: 'gham', name: 'سعد الغامدي', serverUrl: 'https://server7.mp3quran.net/s_gmd/', editionId: 'ar.saadghamdi' },
    { id: 'basit', name: 'عبدالباسط عبدالصمد', serverUrl: 'https://server7.mp3quran.net/basit/', editionId: 'ar.abdulbasitmurattal' }
  ];

  currentReciter = signal<Reciter>(this.reciters[0]);

  // --- Names of Allah ---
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
    { name: 'البصير', meaning: 'المشاهد لكل شيء.' },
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

  // --- HADITHS ---
  nawawiHadiths: Hadith[] = [
      { number: 1, title: 'الأعمال بالنيات', text: 'إنما الأعمال بالنيات، وإنما لكل امرئ ما نوى، فمن كانت هجرته إلى الله ورسوله فهجرته إلى الله ورسوله، ومن كانت هجرته لدنيا يصيبها أو امرأة ينكحها فهجرته إلى ما هاجر إليه.', narrator: 'رواه البخاري ومسلم' },
      { number: 2, title: 'مراتب الدين', text: 'بينما نحن جلوس عند رسول الله ﷺ ذات يوم، إذ طلع علينا رجل شديد بياض الثياب، شديد سواد الشعر... (الحديث)', narrator: 'رواه مسلم' },
      { number: 3, title: 'أركان الإسلام', text: 'بني الإسلام على خمس: شهادة أن لا إله إلا الله وأن محمداً رسول الله، وإقام الصلاة، وإيتاء الزكاة، وحج البيت، وصوم رمضان.', narrator: 'رواه البخاري ومسلم' },
      { number: 4, title: 'مراحل الخلق', text: 'إن أحدكم يجمع خلقه في بطن أمه أربعين يوماً نطفة...', narrator: 'رواه البخاري ومسلم' },
      { number: 5, title: 'النهي عن الابتداع', text: 'من أحدث في أمرنا هذا ما ليس منه فهو رد.', narrator: 'رواه البخاري ومسلم' },
      { number: 6, title: 'الحلال والحرام', text: 'إن الحلال بين، وإن الحرام بين، وبينهما مشتبهات...', narrator: 'رواه البخاري ومسلم' },
      { number: 13, title: 'كمال الإيمان', text: 'لا يؤمن أحدكم حتى يحب لأخيه ما يحب لنفسه.', narrator: 'رواه البخاري ومسلم' },
      { number: 16, title: 'النهي عن الغضب', text: 'قال رجل للنبي ﷺ: أوصني. قال: لا تغضب. فردد مراراً، قال: لا تغضب.', narrator: 'رواه البخاري' }
  ];
  
  // --- Tasbih Items ---
  tasbihAzkar: TasbihItem[] = [
      { text: 'سبحان الله', count: 33 },
      { text: 'الحمد لله', count: 33 },
      { text: 'الله أكبر', count: 33 },
      { text: 'لا إله إلا الله', count: 100 },
      { text: 'أستغفر الله', count: 100 },
      { text: 'لا حول ولا قوة إلا بالله', count: 100 },
      { text: 'سبحان الله وبحمده', count: 100 },
      { text: 'اللهم صل على محمد', count: 10 },
      { text: 'مفتوح (عداد حر)', count: 0 },
  ];

  // --- Learning Content ---
  learningContent = {
      wudu: [
          { title: 'النية', steps: ['أن تنوي بقلبك الوضوء للصلاة أو للطهارة، ولا يشترط التلفظ بها.'] },
          { title: 'البسملة وغسل الكفين', steps: ['قل "بسم الله".', 'اغسل كفيك ثلاث مرات مع تخليل الأصابع.'] },
          { title: 'المضمضة والاستنشاق', steps: ['تمضمض (حرك الماء في فمك) ثلاث مرات.', 'استنشق (اجذب الماء بأنفك) واستنثر (أخرجه) ثلاث مرات، ويفضل من كف واحدة.'] },
          { title: 'غسل الوجه', steps: ['اغسل وجهك كاملاً من منابت شعر الرأس إلى أسفل الذقن، ومن الأذن إلى الأذن، ثلاث مرات.'] },
          { title: 'غسل اليدين', steps: ['اغسل يديك من أطراف الأصابع إلى المرفقين (الكوعين) ثلاث مرات، وابدأ باليمنى ثم اليسرى.'] },
          { title: 'مسح الرأس والأذنين', steps: ['امسح رأسك بماء جديد مرة واحدة (إقبالاً وإدباراً).', 'امسح أذنيك ظاهراً وباطناً مرة واحدة.'] },
          { title: 'غسل الرجلين', steps: ['اغسل رجليك مع الكعبين ثلاث مرات، وابدأ باليمنى.'] }
      ],
      salah: [
          { title: 'تكبيرة الإحرام', steps: ['استقبل القبلة وارفع يديك حذو منكبيك وقل "الله أكبر".'] },
          { title: 'قراءة الفاتحة', steps: ['اقرأ سورة الفاتحة في كل ركعة، فهي ركن من أركان الصلاة.'] },
          { title: 'الركوع', steps: ['كبير واركع وضع يديك على ركبتيك وقل "سبحان ربي العظيم" ثلاث مرات.'] },
          { title: 'الرفع', steps: ['ارفع رأسك قائلاً "سمع الله لمن حمده"، ثم قل "ربنا ولك الحمد".'] },
          { title: 'السجود', steps: ['اسجد على سبعة أعضاء وقل "سبحان ربي الأعلى" ثلاث مرات.'] }
      ],
      obligations: [
           { title: 'أركان الصلاة', steps: ['القيام مع القدرة', 'تكبيرة الإحرام', 'قراءة الفاتحة', 'الركوع', 'السجود', 'التشهد الأخير', 'التسليم'] }
      ],
      prohibitions: [
           { title: 'مبطلات الصلاة', steps: ['الأكل والشرب عمداً', 'الكلام', 'الضحك', 'ترك ركن', 'انتقاض الوضوء'] }
      ]
  };

  // --- Stories ---
  stories: Story[] = [
    { title: 'آدم عليه السلام', category: 'prophets', content: 'خلق الله آدم من تراب، ثم سواه ونفخ فيه من روحه، وأسجد له الملائكة إكراماً لا عبادة...' },
    { title: 'نوح عليه السلام', category: 'prophets', content: 'بعث الله نوحاً إلى قومه الذين عبدوا الأصنام. دعاهم 950 سنة فلم يؤمن إلا قليل...' },
    { title: 'أبو بكر الصديق', category: 'sahaba', content: 'صاحب رسول الله في الغار، وأول من آمن من الرجال. أنفق ماله كله في سبيل الله...' },
    { title: 'غزوة بدر', category: 'battles', content: 'أول معركة فاصلة في الإسلام (17 رمضان 2 هـ). التقى 313 من المسلمين بـ 1000 من المشركين...' }
  ];

  // --- Fiqh ---
  fiqhBooks: FiqhChapter[] = [
      { 
          title: 'فقه الصيام', 
          topics: [
              { title: 'تعريف الصيام', content: 'هو الإمساك عن المفطرات من طلوع الفجر الثاني إلى غروب الشمس بنية التعبد لله تعالى.' },
              { title: 'أركان الصيام', content: 'النية (محلها القلب)، والإمساك عن المفطرات، والزمان (النهار من الفجر للمغرب).' }
          ] 
      },
      { 
          title: 'فقه الصلاة', 
          topics: [
              { title: 'شروط الصلاة', content: 'الإسلام، العقل، التمييز، رفع الحدث، إزالة النجاسة، ستر العورة، دخول الوقت، استقبال القبلة، النية.' }
          ] 
      }
  ];

  // --- Duas ---
  duas: DuaCategory[] = [
    { category: 'أذكار الصباح', duas: ['اللهم بك أصبحنا وبك أمسينا...', 'أصبحنا على فطرة الإسلام...', 'يا حي يا قيوم برحمتك أستغيث...'] },
    { category: 'أذكار المساء', duas: ['أمسينا وأمسى الملك لله...', 'اللهم بك أمسينا وبك أصبحنا...', 'أعوذ بكلمات الله التامات...'] },
    { category: 'أدعية رمضان', duas: ['اللهم لك صمت وعلى رزقك أفطرت...', 'اللهم إنك عفو تحب العفو فاعف عني...', 'ربنا آتنا في الدنيا حسنة...'] }
  ];

  constructor() {}

  initLocation() {
    if (navigator.geolocation) {
       navigator.geolocation.getCurrentPosition(
           (pos) => {
               this.latitude = pos.coords.latitude;
               this.longitude = pos.coords.longitude;
               this.isLocationPrecise.set(true);
               this.locationStatus.set('تم تحديد الموقع بدقة');
               this.fetchPrayerTimes();
           },
           (err) => {
               console.warn(err);
               this.locationStatus.set('الموقع الافتراضي (القاهرة)');
               this.fetchPrayerTimes();
           }
       );
    } else {
        this.fetchPrayerTimes();
    }
  }

  fetchPrayerTimes() {
      const date = new Date();
      const url = `https://api.aladhan.com/v1/timings/${date.getDate()}-${date.getMonth() + 1}-${date.getFullYear()}?latitude=${this.latitude}&longitude=${this.longitude}&method=5`;
      
      this.http.get<any>(url).subscribe(res => {
          const timings = res.data.timings;
          const mapped: PrayerTiming[] = [
              { name: 'الفجر', time24: timings.Fajr, displayTime: this.formatTime(timings.Fajr) },
              { name: 'الشروق', time24: timings.Sunrise, displayTime: this.formatTime(timings.Sunrise) },
              { name: 'الظهر', time24: timings.Dhuhr, displayTime: this.formatTime(timings.Dhuhr) },
              { name: 'العصر', time24: timings.Asr, displayTime: this.formatTime(timings.Asr) },
              { name: 'المغرب', time24: timings.Maghrib, displayTime: this.formatTime(timings.Maghrib) },
              { name: 'العشاء', time24: timings.Isha, displayTime: this.formatTime(timings.Isha) }
          ];
          this.prayerTimes.set(mapped);
          
          if (res.data.date && res.data.date.hijri) {
              const h = res.data.date.hijri;
              this.hijriDate.set({
                  day: h.day,
                  month: h.month.ar,
                  year: h.year,
                  weekday: h.weekday.ar
              });
          }
      });
  }

  private formatTime(time24: string): string {
      const [hStr, mStr] = time24.split(':');
      let h = parseInt(hStr);
      const suffix = h >= 12 ? 'م' : 'ص';
      h = h % 12 || 12;
      return `${h}:${mStr} ${suffix}`;
  }

  prepareAzan() {
      this.azanAudio.src = this.AZAN_SOURCES[0];
      this.azanAudio.load();
  }

  playAzan() {
      if (this.isAzanPlaying()) return;
      this.currentSourceIndex = 0;
      this.playAzanRecursive();
      this.isAzanPlaying.set(true);
  }

  private playAzanRecursive() {
      if (this.currentSourceIndex >= this.AZAN_SOURCES.length) {
          this.isAzanPlaying.set(false);
          return;
      }
      this.azanAudio.src = this.AZAN_SOURCES[this.currentSourceIndex];
      this.azanAudio.play()
          .then(() => {
              this.azanAudio.onended = () => { this.isAzanPlaying.set(false); };
          })
          .catch(() => {
              this.currentSourceIndex++;
              this.playAzanRecursive();
          });
  }

  stopAzan() {
      this.azanAudio.pause();
      this.azanAudio.currentTime = 0;
      this.isAzanPlaying.set(false);
  }

  setReciter(id: string) {
      const r = this.reciters.find(x => x.id === id);
      if(r) this.currentReciter.set(r);
  }

  getSurahWithData(number: number, editionId: string) {
     const url = `https://api.alquran.cloud/v1/surah/${number}/editions/quran-simple,${editionId}`;
     return this.http.get<any>(url).pipe(
         map(res => {
             return {
                 ...res.data[0], 
                 ayahs: res.data[0].ayahs.map((a: any, i: number) => ({
                     ...a,
                     audio: res.data[1].ayahs[i].audio
                 }))
             };
         })
     );
  }

  getJuz(juz: number) {
      return this.http.get<any>(`https://api.alquran.cloud/v1/juz/${juz}/quran-uthmani`);
  }

  getCalendar(year: number, month: number) {
       return this.http.get<any>(`https://api.aladhan.com/v1/calendar?latitude=${this.latitude}&longitude=${this.longitude}&method=5&month=${month}&year=${year}`);
  }
}