import { Component, inject, computed, signal, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IslamicService } from '../../services/islamic.service';
import { RouterLink, Router } from '@angular/router';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="h-full relative overflow-y-auto custom-scrollbar flex flex-col transition-all duration-500 pb-28">
      
      <!-- Reminder Toast Notification -->
      @if (showReminderToast()) {
          <div class="fixed top-4 left-4 right-4 z-[60] flex justify-center animate-slide-down pointer-events-none">
              <div class="bg-[#111] border border-amber-500/50 rounded-2xl p-4 shadow-[0_0_30px_rgba(245,158,11,0.3)] flex items-center gap-4 max-w-sm w-full pointer-events-auto backdrop-blur-xl relative overflow-hidden">
                  <!-- Shine Effect -->
                  <div class="absolute inset-0 bg-gradient-to-r from-transparent via-amber-500/10 to-transparent animate-shine pointer-events-none"></div>
                  
                  <div class="w-12 h-12 rounded-full bg-amber-600/20 text-amber-500 flex items-center justify-center text-2xl animate-pulse">
                      🔔
                  </div>
                  <div class="flex-1">
                      <h4 class="font-bold text-amber-100 text-sm">اقترب موعد الصلاة</h4>
                      <p class="text-xs text-gray-400">متبقي 10 دقائق على صلاة <span class="text-amber-400 font-bold">{{ reminderPrayerName() }}</span></p>
                  </div>
                  <button (click)="showReminderToast.set(false)" class="text-gray-500 hover:text-white px-2">✕</button>
              </div>
          </div>
      }

      <!-- Azan Playing Overlay -->
      @if (service.isAzanPlaying()) {
          <div class="fixed inset-0 z-[70] bg-black/80 backdrop-blur-md flex items-center justify-center animate-fade-in p-6">
              <div class="bg-[#111] border border-amber-500/50 rounded-3xl p-8 max-w-sm w-full text-center relative overflow-hidden shadow-[0_0_50px_rgba(245,158,11,0.4)]">
                  <div class="absolute top-[-50%] left-[-50%] w-[200%] h-[200%] bg-[url('https://www.transparenttextures.com/patterns/arabesque.png')] opacity-10 animate-spin-slow pointer-events-none"></div>
                  
                  <div class="relative z-10">
                      <h3 class="text-2xl font-kufi text-amber-400 mb-2">حان الآن موعد الصلاة</h3>
                      <p class="text-xl text-white font-bold mb-6">{{ lastAzanPrayerName() }}</p>
                      
                      <div class="w-24 h-24 mx-auto bg-amber-600/20 rounded-full flex items-center justify-center mb-6 relative">
                          <div class="absolute inset-0 border-4 border-amber-500 rounded-full animate-ping opacity-20"></div>
                          <span class="text-4xl">🕌</span>
                      </div>

                      <p class="text-xs text-gray-400 mb-6">الآذان بصوت الشيخ مصطفى إسماعيل</p>
                      
                      <button (click)="service.stopAzan()" class="w-full bg-amber-600 hover:bg-amber-500 text-white font-bold py-3 rounded-xl transition-all shadow-lg">
                          إيقاف الآذان
                      </button>
                  </div>
              </div>
          </div>
      }
      
      <!-- 99 Names Modal (Professional Design) -->
      @if (showNamesModal()) {
          <div class="fixed inset-0 z-[80] bg-black/95 backdrop-blur-xl flex flex-col animate-fade-in">
              <!-- Modal Header -->
              <div class="p-6 border-b border-amber-900/30 flex items-center justify-between sticky top-0 bg-black/90 z-20">
                  <h3 class="text-2xl font-kufi text-amber-400">أسماء الله الحسنى</h3>
                  <button (click)="showNamesModal.set(false)" class="w-10 h-10 rounded-full bg-neutral-800 text-white hover:bg-neutral-700 transition-colors">✕</button>
              </div>
              
              <!-- Modal Grid Content -->
              <div class="flex-1 overflow-y-auto p-4 custom-scrollbar">
                  <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 pb-20">
                      @for (name of service.namesOfAllah; track name.name) {
                          <div class="bg-neutral-900/50 border border-white/5 p-4 rounded-2xl hover:border-amber-500/50 hover:bg-amber-900/10 transition-all group relative overflow-hidden text-center cursor-default">
                              <div class="absolute top-2 right-2 text-amber-500/10 group-hover:text-amber-500/20 text-4xl font-amiri select-none">ﷻ</div>
                              <h4 class="text-2xl font-amiri text-amber-100 group-hover:text-amber-400 transition-colors mb-2">{{ name.name }}</h4>
                              <p class="text-xs text-gray-400 leading-relaxed">{{ name.meaning }}</p>
                          </div>
                      }
                  </div>
              </div>
          </div>
      }

      <!-- Header Section -->
      <div class="relative z-10 p-6 pb-2">
         <div class="flex justify-between items-start mb-6">
            <div class="flex flex-col">
                <span class="text-[10px] text-amber-500 font-bold tracking-[0.2em] uppercase mb-1 flex items-center gap-2">
                   <span class="w-1.5 h-1.5 bg-amber-500 rounded-full animate-pulse"></span>
                   صلواتى
                </span>
                <h1 class="text-3xl font-kufi text-transparent bg-clip-text bg-gradient-to-r from-amber-100 via-amber-200 to-amber-500 font-bold leading-tight drop-shadow-md">
                    {{ greetingMessage() }}
                </h1>
                
                <!-- Location Status & Refresh -->
                <div class="flex items-center gap-2 mt-2">
                    <p class="text-xs text-gray-400 flex items-center gap-1 bg-white/5 w-fit px-3 py-1 rounded-full border border-white/5">
                       <svg class="w-3 h-3 text-amber-600" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clip-rule="evenodd"/></svg>
                       {{ service.locationStatus() }}
                    </p>
                    @if (!service.isLocationPrecise()) {
                        <button (click)="service.initLocation()" class="text-xs bg-amber-600 hover:bg-amber-500 text-white px-3 py-1 rounded-full shadow-lg animate-pulse transition-colors">
                            تحديث الموقع
                        </button>
                    }
                </div>
            </div>

            <div class="flex items-center gap-2">
                <!-- Test Azan Button -->
                <button (click)="testAzan()" 
                        class="w-10 h-10 rounded-full border border-white/10 bg-neutral-800 text-amber-400 hover:bg-amber-500/10 hover:border-amber-500/50 flex items-center justify-center transition-all shadow-lg"
                        title="تجربة صوت الآذان">
                    <span class="text-xs font-bold">▶</span>
                </button>

                <!-- Azan Toggle -->
                <button (click)="toggleAzanPermission()" 
                        class="w-10 h-10 rounded-full border flex items-center justify-center transition-all shadow-lg"
                        [class.bg-amber-500/10]="isAzanEnabled()"
                        [class.border-amber-500/50]="isAzanEnabled()"
                        [class.text-amber-400]="isAzanEnabled()"
                        [class.bg-neutral-800]="!isAzanEnabled()"
                        [class.border-white/10]="!isAzanEnabled()"
                        [class.text-gray-500]="!isAzanEnabled()"
                        title="تفعيل الآذان تلقائياً">
                    <span class="text-lg">🔊</span>
                </button>

                <!-- Reminder Toggle Button -->
                <button (click)="toggleReminderPermission()" 
                        class="w-10 h-10 rounded-full border flex items-center justify-center transition-all shadow-lg"
                        [class.bg-amber-500/10]="isRemindersEnabled()"
                        [class.border-amber-500/50]="isRemindersEnabled()"
                        [class.text-amber-400]="isRemindersEnabled()"
                        [class.bg-neutral-800]="!isRemindersEnabled()"
                        [class.border-white/10]="!isRemindersEnabled()"
                        [class.text-gray-500]="!isRemindersEnabled()"
                        title="تنبيهات قبل الصلاة">
                    <span class="text-lg">{{ isRemindersEnabled() ? '🔔' : '🔕' }}</span>
                </button>
            </div>
         </div>

         <!-- Next Prayer Hero -->
         <div class="relative w-full rounded-3xl overflow-hidden shadow-2xl border border-white/5 group mb-4">
            <div class="absolute inset-0 bg-gradient-to-br from-amber-900/80 via-black/90 to-black"></div>
            <div class="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/arabesque.png')] opacity-10"></div>
            
            <div class="relative p-6 flex items-center justify-between">
                <div>
                   <span class="text-xs text-amber-400/80 font-bold tracking-wider uppercase border border-amber-500/20 px-2 py-1 rounded-md bg-black/40 backdrop-blur-sm">الصلاة القادمة</span>
                   <h2 class="text-5xl font-kufi font-bold text-white mt-3 mb-1 drop-shadow-lg">{{ nextPrayerName() }}</h2>
                   <div class="flex items-baseline gap-2 mt-2">
                       <span class="text-sm text-gray-400">يتبقى</span>
                       <span class="font-mono text-2xl text-amber-300 font-bold tracking-tight">{{ countdownString() }}</span>
                   </div>
                </div>

                <div class="relative w-28 h-28 flex items-center justify-center">
                    <div class="absolute inset-0 bg-amber-500/10 blur-2xl rounded-full"></div>
                    <svg class="w-full h-full transform -rotate-90 drop-shadow-lg">
                         <circle cx="56" cy="56" r="48" stroke="rgba(255,255,255,0.05)" stroke-width="8" fill="transparent" />
                         <circle cx="56" cy="56" r="48" stroke="url(#goldGradientHero)" stroke-width="8" fill="transparent" 
                                 class="transition-all duration-1000 ease-out"
                                 [style.stroke-dasharray]="301"
                                 [style.stroke-dashoffset]="301 - (301 * prayerProgress()) / 100" 
                                 stroke-linecap="round"/>
                         <defs>
                            <linearGradient id="goldGradientHero" x1="0%" y1="0%" x2="100%" y2="0%">
                                <stop offset="0%" stop-color="#fbbf24" />
                                <stop offset="100%" stop-color="#d97706" />
                            </linearGradient>
                         </defs>
                    </svg>
                    <div class="absolute inset-0 flex items-center justify-center flex-col">
                        <span class="text-[10px] text-gray-500">متبقي</span>
                        <span class="text-sm font-bold text-white">{{ timeToNextPrayerInMinutes() }} د</span>
                    </div>
                </div>
            </div>
         </div>
      </div>

      <!-- Content -->
      <div class="px-6 space-y-6">
        
        <!-- Quick Tools Grid -->
        <div class="grid grid-cols-3 gap-3">
             <div (click)="goToSebha()" class="col-span-1 bg-neutral-900 border border-white/5 rounded-2xl p-4 flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-amber-500/50 transition-all text-center h-28">
                 <div class="text-3xl mb-1">📿</div>
                 <h3 class="font-bold text-amber-100 text-xs">السبحة</h3>
             </div>
             
             <!-- Professional 99 Names Button -->
             <div (click)="showNamesModal.set(true)" class="col-span-1 bg-gradient-to-br from-neutral-800 to-neutral-900 border border-amber-500/40 rounded-2xl p-4 flex flex-col items-center justify-center gap-2 cursor-pointer hover:scale-105 transition-all shadow-[0_0_15px_rgba(245,158,11,0.1)] h-28 relative group overflow-hidden">
                 <div class="absolute inset-0 bg-gradient-to-t from-amber-900/20 to-transparent opacity-50"></div>
                 <div class="text-3xl mb-1 group-hover:animate-pulse text-amber-400">﷽</div>
                 <h3 class="font-bold text-amber-100 text-xs z-10">أسماء الله</h3>
                 <span class="text-[9px] text-amber-500/80 z-10">99 اسم</span>
             </div>

             <div (click)="goToLearning()" class="col-span-1 bg-neutral-900 border border-white/5 rounded-2xl p-4 flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-amber-500/50 transition-all text-center h-28">
                 <div class="text-3xl mb-1">🕌</div>
                 <h3 class="font-bold text-amber-100 text-xs">التعليم</h3>
             </div>
        </div>

        <!-- Daily Wird Widget -->
        <a routerLink="/more" class="block bg-gradient-to-r from-neutral-900 to-amber-950/30 border border-amber-600/20 rounded-2xl p-4 shadow-lg flex items-center justify-between group cursor-pointer hover:border-amber-500/50 transition-all">
            <div class="flex items-center gap-4">
                <div class="w-12 h-12 bg-amber-500/10 rounded-full flex items-center justify-center text-2xl border border-amber-500/20 group-hover:scale-110 transition-transform">📖</div>
                <div>
                    <h3 class="font-bold text-amber-100 text-sm">وردك اليومي</h3>
                    <p class="text-xs text-gray-400 mt-1">الجزء {{ service.dailyWird().juz }} • {{ service.dailyWird().pages }}</p>
                </div>
            </div>
            <div class="bg-black/40 px-3 py-1 rounded-lg border border-white/5">
                <span class="text-amber-500 text-xs font-bold">اقرأ الآن</span>
            </div>
        </a>
        
        <!-- Elegant Prayer Times Cards -->
        <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            @for (prayer of service.prayerTimes(); track prayer.name) {
                 @if (prayer.name !== 'الشروق') {
                    <div (click)="togglePrayerStatus(prayer.name)" 
                         class="relative overflow-hidden rounded-2xl border transition-all duration-300 cursor-pointer group p-3 flex flex-col items-center justify-center gap-1"
                         [class.bg-amber-600]="isNext(prayer.name) && !isPrayerDone(prayer.name)"
                         [class.bg-neutral-900]="!isNext(prayer.name)"
                         [class.border-amber-500]="isNext(prayer.name)"
                         [class.border-emerald-500]="isPrayerDone(prayer.name)"
                         [class.border-white-5]="!isNext(prayer.name) && !isPrayerDone(prayer.name)">
                         
                        <!-- Background Glow for Active -->
                        @if (isNext(prayer.name)) {
                            <div class="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>
                        }

                        <div class="text-center relative z-10">
                            <span class="block text-[10px] font-bold opacity-70 mb-1"
                                  [class.text-white]="isNext(prayer.name)"
                                  [class.text-gray-400]="!isNext(prayer.name)">{{ prayer.name }}</span>
                            
                            <span class="block font-mono font-bold text-lg"
                                  [class.text-white]="isNext(prayer.name)"
                                  [class.text-amber-400]="!isNext(prayer.name) && !isPrayerDone(prayer.name)"
                                  [class.text-emerald-400]="isPrayerDone(prayer.name)"
                                  [class.line-through]="isPrayerDone(prayer.name)"
                                  [class.opacity-50]="isPrayerDone(prayer.name)">
                                {{ prayer.displayTime }}
                            </span>
                        </div>

                        <!-- Checkmark for Done -->
                        @if (isPrayerDone(prayer.name)) {
                            <div class="absolute top-1 right-1 text-emerald-500 text-xs">✓</div>
                        }
                    </div>
                 }
            }
        </div>
        
        <!-- Single Name of Allah Card (Random Rotator) -->
        <div class="bg-gradient-to-br from-neutral-800 to-neutral-900 border border-amber-500/20 rounded-2xl p-6 text-center shadow-lg relative overflow-hidden group">
           <div class="absolute top-0 right-0 p-4 opacity-10 text-6xl font-kufi">الله</div>
           <h3 class="text-4xl font-amiri text-amber-400 mb-2 drop-shadow group-hover:scale-105 transition-transform">{{ currentNameOfAllah().name }}</h3>
           <p class="text-gray-300 text-sm leading-relaxed">{{ currentNameOfAllah().meaning }}</p>
           <span class="absolute bottom-2 left-1/2 -translate-x-1/2 text-[9px] text-amber-500/50">أسماء الله الحسنى</span>
        </div>

        <!-- HABIT TRACKER TABLE -->
        <div class="bg-neutral-900 border border-white/5 rounded-2xl overflow-hidden">
           <div class="p-4 bg-white/5 border-b border-white/5 flex justify-between items-center">
               <h3 class="text-amber-400 font-kufi font-bold text-sm">🗓️ جدول العادات اليومي</h3>
               <span class="text-[10px] text-gray-500">{{ todayStr }}</span>
           </div>
           <div class="divide-y divide-white/5">
               @for (habit of habits; track habit.id) {
                   <div (click)="toggleHabit(habit)" class="p-4 flex items-center justify-between cursor-pointer hover:bg-white/5 transition-colors group">
                       <div class="flex items-center gap-3">
                           <div class="w-8 h-8 rounded-lg flex items-center justify-center text-lg transition-colors"
                                [class.bg-amber-500/20]="habit.completed"
                                [class.bg-neutral-800]="!habit.completed">
                               {{ habit.icon }}
                           </div>
                           <span class="text-sm font-bold text-gray-300 group-hover:text-white transition-colors" [class.line-through]="habit.completed" [class.opacity-50]="habit.completed">{{ habit.name }}</span>
                       </div>
                       <div class="w-6 h-6 rounded-full border flex items-center justify-center transition-all"
                            [class.bg-amber-500]="habit.completed"
                            [class.border-amber-500]="habit.completed"
                            [class.border-neutral-600]="!habit.completed">
                           @if (habit.completed) { <span class="text-black text-xs font-bold">✓</span> }
                       </div>
                   </div>
               }
           </div>
        </div>

        <!-- Verse Quote -->
        <div class="relative rounded-2xl bg-neutral-900 border border-amber-900/30 p-6 text-center shadow-lg">
            <div class="absolute -top-3 left-1/2 -translate-x-1/2 bg-neutral-950 px-3 text-2xl text-amber-500/30">❝</div>
            <p class="text-lg font-amiri leading-loose text-amber-50 mb-3">{{ verseOfTheDay().text }}</p>
            <span class="text-xs text-amber-600 font-bold border border-amber-900/50 px-3 py-1 rounded-full bg-amber-900/10">{{ verseOfTheDay().source }}</span>
        </div>
      </div>
    </div>
  `,
  styles: [`
     .animate-slide-down { animation: slideDown 0.5s cubic-bezier(0.16, 1, 0.3, 1); }
     .animate-fade-in { animation: fadeIn 0.5s ease-out; }
     .animate-spin-slow { animation: spin 10s linear infinite; }
     @keyframes slideDown { from { transform: translateY(-50px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
     @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
     .animate-shine { animation: shine 3s infinite; }
     @keyframes shine { 0% { left: -100%; } 20% { left: 200%; } 100% { left: 200%; } }
  `]
})
export class HomeComponent implements OnInit, OnDestroy {
  service = inject(IslamicService);
  router = inject(Router);
  
  now = signal(new Date());
  todayStr = new Date().toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' });

  habits = [
      { id: 1, name: 'صلاة الضحى', icon: '☀', completed: false },
      { id: 2, name: 'قراءة ورد القرآن', icon: '📖', completed: false },
      { id: 3, name: 'أذكار الصباح/المساء', icon: '📿', completed: false },
      { id: 4, name: 'الصدقة اليومية', icon: '🤝', completed: false },
      { id: 5, name: 'قيام الليل', icon: '🌙', completed: false },
      { id: 6, name: 'الاستغفار (100 مرة)', icon: '📿', completed: false },
  ];

  countdownString = signal<string>('--:--:--');
  nextPrayerName = signal<string>('');
  prayerProgress = signal<number>(0);
  timeToNextPrayerInMinutes = signal<number>(0);
  completedPrayers = signal<string[]>([]);
  verseOfTheDay = signal({ text: 'وَاصْبِرْ لِحُكْمِ رَبِّكَ فَإِنَّكَ بِأَعْيُنِنَا', source: 'الطور: 48' });
  currentNameIndex = 0;
  currentNameOfAllah = computed(() => this.service.namesOfAllah[this.currentNameIndex]);
  
  // UI State for 99 Names
  showNamesModal = signal(false);

  // Reminder Logic
  isRemindersEnabled = signal<boolean>(false);
  showReminderToast = signal<boolean>(false);
  reminderPrayerName = signal<string>('');
  private lastRemindedPrayer = '';

  // Azan Logic
  isAzanEnabled = signal<boolean>(false);
  lastAzanPrayerName = signal<string>(''); // For the UI Overlay
  private lastAzanPrayerProcessed = '';

  private timer: any;
  private nameRotator: any;

  ngOnInit() {
    this.service.initLocation(); 
    this.startTimer();
    this.nameRotator = setInterval(() => {
        this.currentNameIndex = (this.currentNameIndex + 1) % this.service.namesOfAllah.length;
    }, 8000);
    
    // Check local storage preferences
    const storedReminders = localStorage.getItem('isRemindersEnabled');
    if (storedReminders === 'true') this.isRemindersEnabled.set(true);

    const storedAzan = localStorage.getItem('isAzanEnabled');
    if (storedAzan === 'true') this.isAzanEnabled.set(true);

    // Initial permission check for background support
    if ('Notification' in window && Notification.permission === 'granted') {
       // Good, notifications work for background trigger
    }
  }

  ngOnDestroy() {
    if (this.timer) clearInterval(this.timer);
    if (this.nameRotator) clearInterval(this.nameRotator);
    this.service.stopAzan(); // Stop audio if user leaves home
  }

  toggleHabit(habit: any) {
      habit.completed = !habit.completed;
  }

  toggleReminderPermission() {
      if (!this.isRemindersEnabled()) {
          // Attempt to request permission
          if ('Notification' in window) {
              Notification.requestPermission().then(permission => {
                  if (permission === 'granted') {
                      this.isRemindersEnabled.set(true);
                      localStorage.setItem('isRemindersEnabled', 'true');
                      // Test notification
                      new Notification('تم تفعيل التنبيهات', { body: 'سنذكرك قبل موعد الصلاة بـ 10 دقائق.' });
                  }
              });
          }
          // Enable anyway for in-app toasts
          this.isRemindersEnabled.set(true);
          localStorage.setItem('isRemindersEnabled', 'true');
      } else {
          this.isRemindersEnabled.set(false);
          localStorage.setItem('isRemindersEnabled', 'false');
      }
  }

  toggleAzanPermission() {
      this.isAzanEnabled.update(v => !v);
      localStorage.setItem('isAzanEnabled', String(this.isAzanEnabled()));
      if (this.isAzanEnabled()) {
          // IMPORTANT: Unlock the audio element for future autoplay
          this.service.prepareAzan();
          
          // Request notification permission if not already granted (Critical for background wake-up)
          if ('Notification' in window && Notification.permission !== 'granted') {
              Notification.requestPermission();
          }
      }
  }
  
  testAzan() {
      // Play immediately
      this.service.playAzan();
      // Show overlay with test title
      this.lastAzanPrayerName.set('تجربة الآذان');
  }

  greetingMessage = computed(() => {
    const h = this.now().getHours();
    if (h >= 4 && h < 11) return 'صباح مبارك';
    if (h >= 11 && h < 15) return 'طاب يومك';
    if (h >= 15 && h < 18) return 'مساء الخير';
    if (h >= 18 && h < 22) return 'مساء الأنوار';
    return 'وقت السكينة'; 
  });

  startTimer() {
    this.updateTick();
    this.timer = setInterval(() => {
      this.now.set(new Date()); 
      this.updateTick();
    }, 1000); // Check every second
  }

  updateTick() {
    const prayerTimes = this.service.prayerTimes();
    if (prayerTimes.length === 0) return;
    const now = this.now();
    const currentTimeMinutes = now.getHours() * 60 + now.getMinutes();

    let prayersWithDate = prayerTimes.filter(p => p.name !== 'الشروق').map(p => {
        const [h, m] = p.time24.split(':').map(Number);
        const pDate = new Date(); pDate.setHours(h, m, 0, 0);
        return { name: p.name, time: p.time24, date: pDate, minutes: h * 60 + m };
    });

    // --- AZAN LOGIC (Exact Minute Match) ---
    // Detect if we are currently at a prayer time
    if (this.isAzanEnabled()) {
        const activePrayer = prayersWithDate.find(p => p.minutes === currentTimeMinutes);
        if (activePrayer && this.lastAzanPrayerProcessed !== activePrayer.name) {
             
             this.lastAzanPrayerProcessed = activePrayer.name;
             this.lastAzanPrayerName.set(activePrayer.name); // Set UI name
             
             // 1. Try to play audio immediately (works if app is open/focused)
             this.service.playAzan();

             // 2. Trigger BACKGROUND Notification
             // If the app is hidden or minimized, this notification will appear.
             // Clicking it usually focuses the app, which might help the audio playback if it was throttled.
             if (document.hidden && 'Notification' in window && Notification.permission === 'granted') {
                 const notif = new Notification(`حان الآن موعد صلاة ${activePrayer.name}`, {
                     body: 'اضغط لفتح التطبيق وسماع الأذان',
                     icon: 'https://cdn-icons-png.flaticon.com/512/2883/2883236.png',
                     tag: 'azan-trigger',
                     requireInteraction: true // Keep it on screen
                 });
                 notif.onclick = () => {
                     window.focus();
                     notif.close();
                 };
             }
        }
    }
    // ---------------------

    let nextIndex = prayersWithDate.findIndex(p => p.minutes > currentTimeMinutes);
    let nextP, prevP;

    if (nextIndex === -1) {
       nextP = { ...prayersWithDate[0], date: new Date(prayersWithDate[0].date) };
       nextP.date.setDate(nextP.date.getDate() + 1);
       prevP = prayersWithDate[prayersWithDate.length - 1];
    } else {
       nextP = prayersWithDate[nextIndex];
       if (nextIndex === 0) {
          const isha = prayersWithDate[prayersWithDate.length - 1];
          prevP = { ...isha, date: new Date(isha.date) };
          prevP.date.setDate(prevP.date.getDate() - 1);
       } else { prevP = prayersWithDate[nextIndex - 1]; }
    }

    this.nextPrayerName.set(nextP.name);
    let diff = nextP.date.getTime() - now.getTime(); if (diff < 0) diff = 0;
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    this.countdownString.set(`${hours}:${minutes.toString().padStart(2, '0')}`);
    
    // Total minutes remaining
    const totalMinutesLeft = hours * 60 + minutes;
    this.timeToNextPrayerInMinutes.set(totalMinutesLeft);
    
    // --- REMINDER LOGIC (10 mins before) ---
    if (this.isRemindersEnabled() && totalMinutesLeft === 10 && this.lastRemindedPrayer !== nextP.name) {
        this.triggerReminder(nextP.name);
        this.lastRemindedPrayer = nextP.name;
    }

    let percent = ((now.getTime() - prevP.date.getTime()) / (nextP.date.getTime() - prevP.date.getTime())) * 100;
    this.prayerProgress.set(Math.max(0, Math.min(100, percent)));
  }

  triggerReminder(prayerName: string) {
      this.reminderPrayerName.set(prayerName);
      this.showReminderToast.set(true);
      
      // Browser Notification for Background Support
      if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('اقترب وقت الصلاة', {
              body: `متبقي 10 دقائق على صلاة ${prayerName}`,
              icon: 'https://cdn-icons-png.flaticon.com/512/2883/2883236.png'
          });
      }
      
      // Auto hide toast after 8 seconds
      setTimeout(() => this.showReminderToast.set(false), 8000);
  }

  togglePrayerStatus(name: string) {
      if (this.completedPrayers().includes(name)) {
          this.completedPrayers.update(l => l.filter(p => p !== name));
      } else {
          this.completedPrayers.update(l => [...l, name]);
      }
  }
  isPrayerDone(name: string) { return this.completedPrayers().includes(name); }
  isNext(name: string) { return this.nextPrayerName() === name; }

  // Navigation Helpers
  goToSebha() {
     this.router.navigate(['/more']);
  }
  goToLearning() {
      this.router.navigate(['/more']);
  }
}