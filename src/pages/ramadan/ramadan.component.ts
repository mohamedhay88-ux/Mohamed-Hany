import { Component, inject, signal, OnInit, OnDestroy, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IslamicService } from '../../services/islamic.service';
import { FormsModule } from '@angular/forms';

interface ImsakiyaDay {
  date: string; // DD-MM-YYYY
  hijriDay: string;
  fajr: string;
  maghrib: string;
  isToday: boolean;
}

@Component({
  selector: 'app-ramadan',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="h-full bg-neutral-950 text-amber-100 flex flex-col font-amiri overflow-hidden relative">
      <!-- Background & Overlay -->
      <div class="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/arabesque.png')] opacity-[0.03] pointer-events-none"></div>
      
      <!-- Header -->
      <div class="p-6 text-center border-b border-amber-900/30 bg-gradient-to-b from-black to-neutral-900 z-10 shadow-lg sticky top-0">
        <div class="flex items-center justify-center gap-2 mb-1">
             <span class="text-2xl animate-pulse">🌙</span>
             <h2 class="text-3xl font-kufi text-transparent bg-clip-text bg-gradient-to-r from-amber-200 to-amber-500">رمضان كريم</h2>
        </div>
        <p class="text-xs text-gray-400 font-mono tracking-widest">{{ todayHijriStr() }}</p>
      </div>

      <!-- Navigation Tabs -->
      <div class="flex overflow-x-auto p-2 bg-neutral-900/90 border-b border-white/5 gap-2 custom-scrollbar sticky top-[85px] z-20 backdrop-blur-md">
         <button (click)="activeTab.set('dashboard')" [class.bg-amber-600]="activeTab() === 'dashboard'" class="px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap bg-neutral-800 transition-colors border border-white/5">📊 لوحة الصائم</button>
         <button (click)="activeTab.set('imsakiya')" [class.bg-amber-600]="activeTab() === 'imsakiya'" class="px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap bg-neutral-800 transition-colors border border-white/5">📅 الإمساكية</button>
         <button (click)="activeTab.set('khatmah')" [class.bg-amber-600]="activeTab() === 'khatmah'" class="px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap bg-neutral-800 transition-colors border border-white/5">📖 ختمة القرآن</button>
         <button (click)="activeTab.set('duas')" [class.bg-amber-600]="activeTab() === 'duas'" class="px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap bg-neutral-800 transition-colors border border-white/5">🤲 أدعية مختارة</button>
         <button (click)="activeTab.set('health')" [class.bg-amber-600]="activeTab() === 'health'" class="px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap bg-neutral-800 transition-colors border border-white/5">🍏 صحتك في رمضان</button>
         <button (click)="activeTab.set('fiqh')" [class.bg-amber-600]="activeTab() === 'fiqh'" class="px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap bg-neutral-800 transition-colors border border-white/5">📚 فقه</button>
      </div>

      <div class="flex-1 overflow-y-auto custom-scrollbar p-4 pb-24">
         
         <!-- 1. DASHBOARD (Tracker & Timer) -->
         @if (activeTab() === 'dashboard') {
             <div class="animate-fade-in space-y-6">
                 
                 <!-- Fasting Timer Hero -->
                 <div class="relative bg-gradient-to-br from-neutral-900 to-amber-950 rounded-[2rem] p-6 text-center border border-amber-500/20 shadow-2xl overflow-hidden group">
                     <div class="absolute -top-10 -left-10 w-40 h-40 bg-amber-500/10 rounded-full blur-3xl group-hover:bg-amber-500/20 transition-colors"></div>
                     
                     <div class="relative z-10">
                         <span class="inline-block px-3 py-1 rounded-full bg-black/30 border border-white/10 text-[10px] text-gray-300 mb-4 font-mono">
                             {{ isFasting() ? 'صيام مقبول' : 'إفطار شهي' }}
                         </span>
                         
                         <!-- Circular Progress -->
                         <div class="relative w-48 h-48 mx-auto mb-4 flex items-center justify-center">
                             <svg class="w-full h-full transform -rotate-90">
                                 <circle cx="96" cy="96" r="88" stroke="rgba(255,255,255,0.05)" stroke-width="8" fill="none" />
                                 <circle cx="96" cy="96" r="88" stroke="url(#goldGrad)" stroke-width="8" fill="none"
                                         [attr.stroke-dasharray]="553" 
                                         [attr.stroke-dashoffset]="553 - (553 * fastingProgress() / 100)" 
                                         stroke-linecap="round" class="transition-all duration-1000" />
                                 <defs>
                                    <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                                        <stop offset="0%" stop-color="#fbbf24" />
                                        <stop offset="100%" stop-color="#d97706" />
                                    </linearGradient>
                                 </defs>
                             </svg>
                             <div class="absolute inset-0 flex flex-col items-center justify-center">
                                 <span class="text-xs text-gray-400 mb-1">{{ isFasting() ? 'متبقي على الإفطار' : 'متبقي على الإمساك' }}</span>
                                 <span class="text-4xl font-mono font-bold text-white tracking-tighter drop-shadow-lg">{{ timeRemaining() }}</span>
                                 <span class="text-[10px] text-amber-500 mt-2 font-bold">{{ nextEventTime() }}</span>
                             </div>
                         </div>
                     </div>
                 </div>

                 <!-- Expanded Daily Worship Tracker -->
                 <div class="space-y-2">
                     <h3 class="text-sm font-bold text-gray-400 px-1">جدول العبادات اليومي</h3>
                     <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
                         <div (click)="toggleTracker('tarawih')" class="bg-neutral-900 border border-white/5 rounded-2xl p-4 cursor-pointer hover:border-amber-500/40 transition-all text-center flex flex-col items-center justify-center gap-2" [class.bg-amber-900-20]="trackers.tarawih" [class.border-amber-500-50]="trackers.tarawih">
                             <div class="text-2xl transition-transform" [class.scale-125]="trackers.tarawih">{{ trackers.tarawih ? '✅' : '🕌' }}</div>
                             <h4 class="font-bold text-xs" [class.text-amber-400]="trackers.tarawih">صلاة التراويح</h4>
                         </div>
                         <div (click)="toggleTracker('quran')" class="bg-neutral-900 border border-white/5 rounded-2xl p-4 cursor-pointer hover:border-amber-500/40 transition-all text-center flex flex-col items-center justify-center gap-2" [class.bg-amber-900-20]="trackers.quran" [class.border-amber-500-50]="trackers.quran">
                             <div class="text-2xl transition-transform" [class.scale-125]="trackers.quran">{{ trackers.quran ? '✅' : '📖' }}</div>
                             <h4 class="font-bold text-xs" [class.text-amber-400]="trackers.quran">ورد القرآن</h4>
                         </div>
                         <div (click)="toggleTracker('sadaqah')" class="bg-neutral-900 border border-white/5 rounded-2xl p-4 cursor-pointer hover:border-amber-500/40 transition-all text-center flex flex-col items-center justify-center gap-2" [class.bg-amber-900-20]="trackers.sadaqah" [class.border-amber-500-50]="trackers.sadaqah">
                             <div class="text-2xl transition-transform" [class.scale-125]="trackers.sadaqah">{{ trackers.sadaqah ? '✅' : '🤝' }}</div>
                             <h4 class="font-bold text-xs" [class.text-amber-400]="trackers.sadaqah">صدقة اليوم</h4>
                         </div>
                         <div (click)="toggleTracker('dhikr')" class="bg-neutral-900 border border-white/5 rounded-2xl p-4 cursor-pointer hover:border-amber-500/40 transition-all text-center flex flex-col items-center justify-center gap-2" [class.bg-amber-900-20]="trackers.dhikr" [class.border-amber-500-50]="trackers.dhikr">
                             <div class="text-2xl transition-transform" [class.scale-125]="trackers.dhikr">{{ trackers.dhikr ? '✅' : '📿' }}</div>
                             <h4 class="font-bold text-xs" [class.text-amber-400]="trackers.dhikr">أذكار الصباح/المساء</h4>
                         </div>
                         <div (click)="toggleTracker('qiyam')" class="bg-neutral-900 border border-white/5 rounded-2xl p-4 cursor-pointer hover:border-amber-500/40 transition-all text-center flex flex-col items-center justify-center gap-2" [class.bg-amber-900-20]="trackers.qiyam" [class.border-amber-500-50]="trackers.qiyam">
                             <div class="text-2xl transition-transform" [class.scale-125]="trackers.qiyam">{{ trackers.qiyam ? '✅' : '🌙' }}</div>
                             <h4 class="font-bold text-xs" [class.text-amber-400]="trackers.qiyam">قيام الليل</h4>
                         </div>
                         <div (click)="toggleTracker('family')" class="bg-neutral-900 border border-white/5 rounded-2xl p-4 cursor-pointer hover:border-amber-500/40 transition-all text-center flex flex-col items-center justify-center gap-2" [class.bg-amber-900-20]="trackers.family" [class.border-amber-500-50]="trackers.family">
                             <div class="text-2xl transition-transform" [class.scale-125]="trackers.family">{{ trackers.family ? '✅' : '👨‍👩‍👧‍👦' }}</div>
                             <h4 class="font-bold text-xs" [class.text-amber-400]="trackers.family">صلة رحم</h4>
                         </div>
                         <div (click)="toggleTracker('duha')" class="bg-neutral-900 border border-white/5 rounded-2xl p-4 cursor-pointer hover:border-amber-500/40 transition-all text-center flex flex-col items-center justify-center gap-2" [class.bg-amber-900-20]="trackers.duha" [class.border-amber-500-50]="trackers.duha">
                             <div class="text-2xl transition-transform" [class.scale-125]="trackers.duha">{{ trackers.duha ? '✅' : '☀' }}</div>
                             <h4 class="font-bold text-xs" [class.text-amber-400]="trackers.duha">صلاة الضحى</h4>
                         </div>
                         <div (click)="toggleTracker('water')" class="bg-neutral-900 border border-white/5 rounded-2xl p-4 cursor-pointer hover:border-blue-500/40 transition-all text-center flex flex-col items-center justify-center gap-2">
                             <div class="text-2xl transition-transform">💧</div>
                             <h4 class="font-bold text-xs text-blue-300">شرب الماء</h4>
                             <p class="text-[10px] text-gray-500 font-mono">{{ trackers.water }} أكواب</p>
                         </div>
                     </div>
                 </div>

                 <!-- Tip of the Moment -->
                 <div class="bg-gradient-to-r from-emerald-900/30 to-green-900/10 border border-green-500/20 rounded-2xl p-4 flex gap-4 items-center">
                     <div class="text-3xl">💡</div>
                     <div>
                         <h4 class="font-bold text-emerald-400 text-sm mb-1">تلميح سريع</h4>
                         <p class="text-xs text-gray-300 leading-relaxed">{{ getRandomHealthTip().content }}</p>
                     </div>
                     <button (click)="activeTab.set('health')" class="text-[10px] bg-emerald-800 text-emerald-100 px-2 py-1 rounded-lg mr-auto shrink-0">المزيد</button>
                 </div>
             </div>
         }

         <!-- 2. IMSAKIYA (Accurate API Data) -->
         @if (activeTab() === 'imsakiya') {
             <div class="animate-fade-in">
                 @if (isLoadingImsakiya) {
                     <div class="flex flex-col items-center justify-center py-20">
                         <div class="w-10 h-10 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                         <p class="text-gray-400 text-sm">جاري جلب مواقيت الشهر...</p>
                     </div>
                 } @else {
                     <div class="bg-neutral-900 border border-white/5 rounded-2xl overflow-hidden shadow-lg">
                         <!-- Header Row -->
                         <div class="grid grid-cols-4 bg-neutral-800 p-3 text-[10px] font-bold text-gray-400 border-b border-white/10 sticky top-0 z-10">
                             <div class="text-center">اليوم</div>
                             <div class="text-center">التاريخ</div>
                             <div class="text-center text-white">الفجر</div>
                             <div class="text-center text-amber-400">المغرب</div>
                         </div>
                         
                         <!-- Rows -->
                         <div class="divide-y divide-white/5 max-h-[60vh] overflow-y-auto">
                             @for (day of imsakiyaDays; track day.date) {
                                 <div class="grid grid-cols-4 p-3 text-xs hover:bg-white/5 transition-colors items-center" 
                                      [class.bg-amber-900-20]="day.isToday"
                                      [class.border-l-2]="day.isToday"
                                      [class.border-amber-500]="day.isToday">
                                     <div class="text-center font-bold" [class.text-amber-400]="day.isToday">{{ day.hijriDay }}</div>
                                     <div class="text-center text-gray-500 text-[10px]">{{ day.date.substring(0,5) }}</div>
                                     <div class="text-center font-mono">{{ convertTime(day.fajr) }}</div>
                                     <div class="text-center font-mono text-amber-300">{{ convertTime(day.maghrib) }}</div>
                                 </div>
                             }
                         </div>
                     </div>
                     <p class="text-[10px] text-gray-500 text-center mt-4">* المواقيت حسب توقيت جهازك وموقعك الحالي</p>
                 }
             </div>
         }

         <!-- 3. KHATMAH PLANNER -->
         @if (activeTab() === 'khatmah') {
             <div class="animate-fade-in space-y-6">
                 <div class="bg-neutral-900 p-6 rounded-3xl text-center border border-amber-500/20">
                     <h3 class="font-kufi text-xl text-white mb-4">خطة الختمة</h3>
                     
                     <div class="flex justify-center gap-3 mb-6">
                         <button (click)="khatmahGoal.set(1)" [class.bg-amber-600]="khatmahGoal() === 1" class="px-4 py-2 rounded-lg text-xs border border-white/10 bg-neutral-800 transition-all">ختمة واحدة</button>
                         <button (click)="khatmahGoal.set(2)" [class.bg-amber-600]="khatmahGoal() === 2" class="px-4 py-2 rounded-lg text-xs border border-white/10 bg-neutral-800 transition-all">ختمتان</button>
                         <button (click)="khatmahGoal.set(3)" [class.bg-amber-600]="khatmahGoal() === 3" class="px-4 py-2 rounded-lg text-xs border border-white/10 bg-neutral-800 transition-all">3 ختمات</button>
                     </div>

                     <div class="bg-black/30 rounded-xl p-4 mb-4">
                         <p class="text-gray-400 text-sm mb-1">المطلوب يومياً</p>
                         <p class="text-4xl font-bold text-amber-400 mb-1">{{ pagesPerDay() }}</p>
                         <p class="text-xs text-gray-500">صفحة</p>
                     </div>
                     
                     <div class="bg-black/30 rounded-xl p-4">
                         <p class="text-gray-400 text-sm mb-1">بعد كل صلاة</p>
                         <p class="text-2xl font-bold text-white mb-1">{{ mathCeil(pagesPerDay() / 5) }}</p>
                         <p class="text-xs text-gray-500">صفحات</p>
                     </div>
                 </div>

                 <div class="bg-blue-900/10 border border-blue-500/20 p-4 rounded-2xl flex gap-3">
                     <div class="text-2xl">💡</div>
                     <p class="text-xs text-blue-200 leading-relaxed">نصيحة: ابدأ بقراءة الصفحات قبل الصلاة بـ 10 دقائق لتضمن الاستمرارية.</p>
                 </div>
             </div>
         }

         <!-- 4. EXTENSIVE DUAS LIBRARY -->
         @if (activeTab() === 'duas') {
             <div class="space-y-8 animate-fade-in pb-10">
                 @for (section of ramadanDuas; track section.category) {
                     <div class="bg-neutral-900 rounded-2xl border border-white/5 overflow-hidden">
                         <div class="bg-gradient-to-r from-amber-900/30 to-neutral-900 p-4 border-b border-white/5 flex items-center gap-2">
                             <span class="text-2xl">🤲</span>
                             <h3 class="font-bold text-amber-200 text-lg font-kufi">{{ section.category }}</h3>
                         </div>
                         <div class="divide-y divide-white/5">
                             @for (dua of section.list; track dua) {
                                 <div class="p-5 hover:bg-white/5 transition-colors relative group">
                                     <p class="text-lg text-white font-amiri leading-loose text-center opacity-90 group-hover:opacity-100 transition-opacity">
                                         "{{ dua }}"
                                     </p>
                                     <div class="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-10 pointer-events-none">
                                         <span class="text-6xl text-amber-500">۞</span>
                                     </div>
                                 </div>
                             }
                         </div>
                     </div>
                 }
             </div>
         }
         
         <!-- 5. HEALTH & NUTRITION (NEW) -->
         @if (activeTab() === 'health') {
             <div class="space-y-6 animate-fade-in">
                 <div class="bg-gradient-to-br from-emerald-900/40 to-neutral-900 rounded-3xl p-6 border border-emerald-500/20 text-center">
                     <h3 class="text-2xl font-kufi text-emerald-400 mb-2">صحتك في رمضان</h3>
                     <p class="text-gray-400 text-sm">نصائح ذهبية لصيام صحي ونشيط</p>
                 </div>

                 <div class="grid gap-4">
                     @for (tip of healthTips; track tip.title) {
                         <div class="bg-neutral-900 border border-white/5 rounded-2xl p-5 hover:border-emerald-500/30 transition-all group">
                             <div class="flex items-center gap-3 mb-3">
                                 <div class="w-8 h-8 rounded-full bg-emerald-900/30 text-emerald-400 flex items-center justify-center font-bold text-lg group-hover:scale-110 transition-transform">✓</div>
                                 <h4 class="font-bold text-white text-lg">{{ tip.title }}</h4>
                             </div>
                             <p class="text-gray-300 text-sm leading-loose text-justify pl-2 border-r border-emerald-500/20 pr-3">{{ tip.content }}</p>
                         </div>
                     }
                 </div>
             </div>
         }

         <!-- 6. FIQH -->
         @if (activeTab() === 'fiqh') {
             <div class="animate-fade-in space-y-4">
                 @for (topic of fastingBook().topics; track topic.title) {
                     <div class="bg-neutral-900 border border-white/5 rounded-2xl p-6 hover:border-amber-500/30 transition-colors">
                         <h3 class="text-amber-400 font-bold mb-2 text-lg">{{ topic.title }}</h3>
                         <p class="text-gray-300 leading-loose text-sm text-justify">{{ topic.content }}</p>
                     </div>
                 }
             </div>
         }

      </div>
    </div>
  `,
  styles: [` .animate-fade-in { animation: fadeIn 0.5s ease-out; } @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } } `]
})
export class RamadanComponent implements OnInit, OnDestroy {
  service = inject(IslamicService);
  
  activeTab = signal<'dashboard' | 'imsakiya' | 'khatmah' | 'duas' | 'health' | 'fiqh'>('dashboard');
  
  // Dashboard Logic
  now = signal(new Date());
  timerInterval: any;
  isFasting = signal(true); // Determined by time
  timeRemaining = signal('--:--:--');
  fastingProgress = signal(0);
  nextEventTime = signal('');

  // Expanded Trackers
  trackers = { 
      tarawih: false, 
      quran: false, 
      sadaqah: false, 
      water: 0,
      dhikr: false, // Morning/Evening Adhkar
      family: false, // Kinship
      qiyam: false, // Night prayer
      duha: false   // Duha prayer
  };
  
  // Imsakiya Logic
  isLoadingImsakiya = true;
  imsakiyaDays: ImsakiyaDay[] = [];

  // Khatmah Logic
  khatmahGoal = signal(1);
  pagesPerDay = computed(() => Math.ceil((604 * this.khatmahGoal()) / 30));

  // Data Libraries
  ramadanDuas = [
    {
      category: 'أدعية الإفطار',
      list: [
        'اللهم لك صمت وعلى رزقك أفطرت، ذهب الظمأ وابتلت العروق وثبت الأجر إن شاء الله.',
        'اللهم إني أسألك برحمتك التي وسعت كل شيء أن تغفر لي.',
        'الحمد لله الذي أعانني فصمت، ورزقني فأفطرت، اللهم تقبل مني إنك أنت السميع العليم.'
      ]
    },
    {
      category: 'أدعية السحور',
      list: [
        'اللهم اجعلنا من المتسحرين الذاكرين، واغفر لنا يا أرحم الراحمين.',
        'يارب إني نويت صيام غدٍ فيسر لي وأعني وتقبله مني.',
        'اللهم بارك لنا فيما رزقتنا وقنا عذاب النار، واجعلنا من عتقائك من النار.'
      ]
    },
    {
      category: 'ليلة القدر والعشر الأواخر',
      list: [
        'اللهم إنك عفو تحب العفو فاعف عني.',
        'ربنا آتنا في الدنيا حسنة وفي الآخرة حسنة وقنا عذاب النار.',
        'اللهم اعتق رقابنا من النار، ورقاب آبائنا وأمهاتنا، واجعلنا من المقبولين.',
        'اللهم إنا نسألك من الخير كله عاجله وآجله ما علمنا منه وما لم نعلم.'
      ]
    },
    {
      category: 'أدعية جامعة',
      list: [
        'اَللّهُمَّ اجْعَلْ صِيامي فيهِ صِيامَ الصّائِمينَ وَقِيامي فيِهِ قِيامَ القائِمينَ، وَنَبِّهْني فيهِ عَن نَوْمَةِ الْغافِلينَ.',
        'اللهم اهدني فيه لصالح الأعمال، واقض لي فيه الحوائج والآمال، يا من لا يحتاج إلى التفسير والسؤال.'
      ]
    }
  ];

  healthTips = [
    { title: 'تجنب العطش', content: 'قلل من تناول الأطعمة الغنية بالصوديوم (الملح) والمخللات والتوابل الحارة في السحور، واكثر من تناول الأطعمة الغنية بالبوتاسيوم مثل الموز والتمر.' },
    { title: 'سحور الطاقة', content: 'يجب أن يحتوي السحور على كربوهيدرات معقدة (خبز أسمر، شوفان) لبطء هضمها مما يعطيك طاقة لفترة أطول خلال النهار وتمنع الجوع السريع.' },
    { title: 'كسر الصيام بذكاء', content: 'ابدأ الإفطار بـ 3 تمرات وكوب ماء، ثم انتظر قليلاً (صلاة المغرب) قبل تناول الوجبة الرئيسية لتهيئة المعدة وتجنب الصدمة المعوية.' },
    { title: 'السكريات الطبيعية', content: 'استبدل الحلويات الرمضانية الثقيلة بالفواكه الطازجة أو المجففة لتجنب ارتفاع السكر المفاجئ والخمول الذي يلي الإفطار.' },
    { title: 'ترطيب الجسم', content: 'لا تشرب كميات كبيرة من الماء دفعة واحدة وقت السحور، بل وزع شرب الماء (8 أكواب) بين الإفطار والسحور لامتصاص أفضل.' },
    { title: 'تجنب الكافيين', content: 'قلل من الشاي والقهوة في السحور لأنها مدرة للبول وتسبب فقدان السوائل من الجسم وزيادة العطش.' },
    { title: 'أهمية الألياف', content: 'تناول الخضروات والفواكه بقشرها للحصول على الألياف التي تمنع الإمساك (مشكلة شائعة في رمضان) وتزيد الشعور بالشبع.' }
  ];

  // Computed Fiqh
  fastingBook = computed(() => {
      const book = this.service.fiqhBooks.find(b => b.title.includes('الصيام'));
      return book || { title: 'فقه الصيام', topics: [] };
  });

  ngOnInit() {
      this.startTimer();
      this.loadImsakiya();
  }

  ngOnDestroy() {
      if(this.timerInterval) clearInterval(this.timerInterval);
  }

  todayHijriStr() {
      const h = this.service.hijriDate();
      return h ? `${h.day} ${h.month} ${h.year}` : 'رمضان 1446';
  }

  // --- IMSAKIYA LOAD (REAL DATA) ---
  loadImsakiya() {
      const today = new Date();
      // Use current month/year to show accurate prayer times for user's location
      this.service.getCalendar(today.getFullYear(), today.getMonth() + 1).subscribe({
          next: (res: any) => {
              const data = res.data;
              this.imsakiyaDays = data.map((d: any) => ({
                  date: d.date.gregorian.date,
                  hijriDay: d.date.hijri.day,
                  fajr: d.timings.Fajr.split(' ')[0], // Remove (EEST) etc
                  maghrib: d.timings.Maghrib.split(' ')[0],
                  isToday: d.date.gregorian.day == today.getDate()
              }));
              this.isLoadingImsakiya = false;
              this.updateFastingStatus();
          },
          error: (err) => {
              console.error('Failed to load calendar', err);
              this.isLoadingImsakiya = false;
          }
      });
  }

  convertTime(time24: string) {
      if(!time24) return '';
      let [h, m] = time24.split(':').map(Number);
      const suffix = h >= 12 ? 'م' : 'ص';
      h = h % 12 || 12;
      return `${h}:${m.toString().padStart(2, '0')} ${suffix}`;
  }

  // --- DASHBOARD TIMER LOGIC ---
  startTimer() {
      this.timerInterval = setInterval(() => {
          this.now.set(new Date());
          this.updateFastingStatus();
      }, 1000);
  }

  updateFastingStatus() {
      if(this.imsakiyaDays.length === 0) return;
      
      const todayStr = this.now().getDate().toString();
      const todayData = this.imsakiyaDays.find(d => parseInt(d.date.substring(0,2)) === this.now().getDate());
      
      if(!todayData) return;

      const now = this.now();
      
      // Parse Times
      const fajrDate = this.parseTime(todayData.fajr);
      const maghribDate = this.parseTime(todayData.maghrib);
      
      // Determine State
      if (now >= fajrDate && now < maghribDate) {
          // FASTING STATE
          this.isFasting.set(true);
          const totalDuration = maghribDate.getTime() - fajrDate.getTime();
          const elapsed = now.getTime() - fajrDate.getTime();
          this.fastingProgress.set((elapsed / totalDuration) * 100);
          this.nextEventTime.set(`الإفطار: ${this.convertTime(todayData.maghrib)}`);
          this.calculateRemaining(maghribDate);
      } else {
          // NOT FASTING (Night)
          this.isFasting.set(false);
          this.fastingProgress.set(100); // Ring full
          
          let nextFajr = new Date(fajrDate);
          if (now > maghribDate) {
              nextFajr.setDate(nextFajr.getDate() + 1); // Tomorrow's Fajr
          }
          this.nextEventTime.set(`الإمساك: ${this.convertTime(todayData.fajr)}`);
          this.calculateRemaining(nextFajr);
      }
  }

  parseTime(timeStr: string): Date {
      const d = new Date();
      const [h, m] = timeStr.split(':').map(Number);
      d.setHours(h, m, 0, 0);
      return d;
  }

  calculateRemaining(target: Date) {
      let diff = target.getTime() - this.now().getTime();
      if (diff < 0) diff = 0;
      
      const h = Math.floor(diff / (1000 * 60 * 60));
      const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const s = Math.floor((diff % (1000 * 60)) / 1000);
      
      this.timeRemaining.set(`${h.toString().padStart(2,'0')}:${m.toString().padStart(2,'0')}:${s.toString().padStart(2,'0')}`);
  }

  // --- HELPERS ---
  toggleTracker(key: string) {
      if (key === 'water') {
          this.trackers.water++;
          if(this.trackers.water > 8) this.trackers.water = 0;
      } else {
          (this.trackers as any)[key] = !(this.trackers as any)[key];
      }
  }

  getRandomHealthTip() {
      return this.healthTips[this.now().getDate() % this.healthTips.length];
  }
  
  mathCeil(n: number) { return Math.ceil(n); }
}