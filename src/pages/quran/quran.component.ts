import { Component, inject, signal, OnDestroy, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IslamicService } from '../../services/islamic.service';
import { FormsModule } from '@angular/forms';

type PlayMode = 'connected' | 'interactive' | null;

@Component({
  selector: 'app-quran',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="h-full flex flex-col pb-24 bg-[#020202] text-amber-50 font-amiri relative overflow-hidden">
      <!-- Background Texture (Subtle Noise) -->
      <div class="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-[0.05] pointer-events-none"></div>
      
      <!-- Top Bar (Sticky) -->
      <div class="bg-[#050505]/95 border-b border-amber-900/20 p-4 shadow-2xl sticky top-0 z-40 backdrop-blur-xl flex justify-between items-center transition-all duration-300">
         <div class="flex items-center gap-3">
             <div class="w-10 h-10 rounded-full bg-gradient-to-br from-amber-600 to-amber-900 flex items-center justify-center shadow-lg border border-amber-500/30 ring-1 ring-black">
                 <span class="text-xl text-amber-100">۞</span>
             </div>
             <div>
                 <h2 class="text-xl font-kufi font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-100 to-amber-400 drop-shadow-sm">
                     {{ currentSurah() ? 'سورة ' + surahData()?.name : 'المصحف الشريف' }}
                 </h2>
                 @if(currentSurah()) {
                     <p class="text-[10px] text-amber-500/80 font-bold tracking-wider">{{ surahData()?.numberOfAyahs }} آية • {{ surahData()?.revelationType === 'Meccan' ? 'مكية' : 'مدنية' }}</p>
                 }
             </div>
         </div>
         
         @if (currentSurah()) {
            <button (click)="closeSurah()" class="bg-neutral-800/80 border border-white/10 hover:border-amber-500/50 text-amber-100 px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 group shadow-lg hover:shadow-amber-900/20">
                <span class="group-hover:-translate-x-1 transition-transform">➜</span>
                الفهرس
            </button>
         }
      </div>

      <!-- Content Area -->
      <div class="flex-1 overflow-y-auto custom-scrollbar relative p-4 scroll-smooth" #scrollContainer>
         
         <!-- 1. SURAH LIST VIEW (Index) -->
         @if (!currentSurah()) {
             <div class="max-w-7xl mx-auto animate-fade-in pb-10">
                 <!-- Search Box -->
                 <div class="relative mb-10 mt-4 group max-w-2xl mx-auto">
                    <div class="absolute inset-0 bg-amber-500/20 blur-3xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>
                    <input type="text" [(ngModel)]="searchQuery" placeholder="ابحث باسم السورة..." 
                           class="relative w-full bg-[#0f0f0f] border border-amber-900/40 rounded-full p-4 pr-14 text-lg text-white focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none shadow-2xl placeholder-gray-600 transition-all font-kufi text-center hover:border-amber-700">
                    <span class="absolute right-5 top-1/2 -translate-y-1/2 text-xl text-amber-600">🔍</span>
                 </div>

                 <!-- Creative Surah Grid -->
                 <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-5">
                     @for (surah of filteredSurahs(); track surah.number) {
                         <div (click)="loadSurah(surah.number)" 
                              class="group relative h-32 bg-gradient-to-r from-[#0a0a0a] to-[#121212] rounded-2xl border border-white/5 hover:border-amber-500/50 cursor-pointer overflow-hidden transition-all duration-300 hover:shadow-[0_0_25px_rgba(245,158,11,0.15)] hover:-translate-y-1">
                            
                            <!-- Animated Background Decor -->
                            <div class="absolute -left-10 -bottom-10 text-[8rem] text-white/5 font-amiri leading-none select-none group-hover:text-amber-500/10 group-hover:scale-110 transition-all duration-500 ease-out rotate-12">
                                {{ surah.name.replace('سورة', '').trim().charAt(0) }}
                            </div>
                            
                            <!-- Shine Effect -->
                            <div class="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent skew-x-12 translate-x-[-150%] group-hover:animate-shine pointer-events-none"></div>

                            <div class="relative h-full flex items-center justify-between p-5 pr-6">
                                <!-- Right Side: Title & Info -->
                                <div class="flex flex-col justify-center gap-1 z-10">
                                    <h3 class="font-kufi font-bold text-2xl text-transparent bg-clip-text bg-gradient-to-r from-amber-100 via-amber-200 to-amber-500 group-hover:to-amber-300 transition-all">
                                        {{ surah.name.replace('سورة', '').trim() }}
                                    </h3>
                                    <p class="text-[10px] tracking-[0.2em] text-amber-700 font-bold uppercase group-hover:text-amber-500 transition-colors">
                                        {{ surah.englishName }}
                                    </p>
                                    
                                    <!-- Meta Badges -->
                                    <div class="flex items-center gap-3 mt-2">
                                        <div class="flex items-center gap-1.5 text-[10px] text-gray-400 bg-white/5 px-2 py-0.5 rounded-full border border-white/5 group-hover:border-amber-500/30 transition-colors">
                                            <span>🔢</span>
                                            <span>{{ surah.numberOfAyahs }} آية</span>
                                        </div>
                                        <div class="flex items-center gap-1.5 text-[10px] text-gray-400 bg-white/5 px-2 py-0.5 rounded-full border border-white/5 group-hover:border-amber-500/30 transition-colors">
                                           <span>{{ surah.revelationType === 'Meccan' ? '🕋' : '🕌' }}</span>
                                           <span>{{ surah.revelationType === 'Meccan' ? 'مكية' : 'مدنية' }}</span>
                                        </div>
                                    </div>
                                </div>

                                <!-- Left Side: Decorative Number -->
                                <div class="relative w-16 h-16 flex items-center justify-center z-10">
                                    <svg viewBox="0 0 200 200" class="absolute inset-0 w-full h-full text-amber-900/30 group-hover:text-amber-600/80 transition-colors duration-500 drop-shadow-md animate-spin-slow-hover">
                                        <path fill="currentColor" d="M100,10 L125,75 L190,75 L140,115 L160,180 L100,140 L40,180 L60,115 L10,75 L75,75 Z" transform="rotate(18 100 100)"/>
                                        <circle cx="100" cy="100" r="60" fill="#0a0a0a" stroke="currentColor" stroke-width="2"/>
                                    </svg>
                                    <span class="font-mono text-xl font-bold text-amber-500 group-hover:text-white transition-colors relative z-20">{{ surah.number }}</span>
                                </div>
                            </div>
                         </div>
                     }
                 </div>
             </div>
         } 
         
         <!-- 2. SURAH READING MODE (PROFESSIONAL DISPLAY) -->
         @else {
             @if (isLoading()) {
                 <div class="flex h-full items-center justify-center flex-col gap-6">
                     <div class="relative w-24 h-24">
                        <div class="absolute inset-0 border-4 border-amber-900/20 rounded-full"></div>
                        <div class="absolute inset-0 border-t-4 border-amber-500 rounded-full animate-spin"></div>
                        <div class="absolute inset-0 flex items-center justify-center text-4xl animate-pulse">📖</div>
                     </div>
                     <p class="text-amber-500/80 font-kufi animate-pulse text-lg tracking-wide">جاري فتح المصحف الشريف...</p>
                 </div>
             } @else if (surahData()) {
                 <div class="max-w-4xl mx-auto pb-40 animate-slide-up relative px-2">
                     
                     <!-- Playback Controls (Glassy Sticky) -->
                     <div class="bg-[#111]/80 border border-amber-500/20 rounded-2xl p-3 mb-10 flex flex-col md:flex-row justify-between items-center gap-3 sticky top-4 z-30 shadow-[0_10px_30px_rgba(0,0,0,0.5)] backdrop-blur-xl transition-all">
                        <div class="flex gap-2 w-full md:w-auto">
                            <button (click)="playConnected()" 
                                    class="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all border shadow-lg group hover:scale-[1.02]"
                                    [class.bg-gradient-to-r]="playMode() === 'connected'"
                                    [class.from-amber-700]="playMode() === 'connected'"
                                    [class.to-amber-600]="playMode() === 'connected'"
                                    [class.text-white]="playMode() === 'connected'"
                                    [class.border-amber-500]="playMode() === 'connected'"
                                    [class.bg-neutral-800]="playMode() !== 'connected'"
                                    [class.text-gray-400]="playMode() !== 'connected'"
                                    [class.border-white-5]="playMode() !== 'connected'">
                                <span class="text-lg group-hover:rotate-12 transition-transform">📻</span>
                                <span>تلاوة كاملة</span>
                            </button>

                            <button (click)="playInteractive()" 
                                    class="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all border shadow-lg group hover:scale-[1.02]"
                                    [class.bg-gradient-to-r]="playMode() === 'interactive'"
                                    [class.from-emerald-800]="playMode() === 'interactive'"
                                    [class.to-emerald-600]="playMode() === 'interactive'"
                                    [class.text-white]="playMode() === 'interactive'"
                                    [class.border-emerald-500]="playMode() === 'interactive'"
                                    [class.bg-neutral-800]="playMode() !== 'interactive'"
                                    [class.text-gray-400]="playMode() !== 'interactive'"
                                    [class.border-white-5]="playMode() !== 'interactive'">
                                <span class="text-lg group-hover:rotate-12 transition-transform">✨</span>
                                <span>المعلم</span>
                            </button>
                        </div>

                        <div class="flex items-center gap-2 w-full md:w-auto bg-black/40 rounded-lg p-1 border border-white/5">
                            <span class="text-[10px] text-gray-500 px-2">القارئ:</span>
                            <select (change)="changeReciter($event)" class="bg-transparent text-amber-100 text-xs font-bold outline-none w-full md:w-40 py-1 cursor-pointer">
                                @for (reciter of service.reciters; track reciter.id) {
                                    <option class="bg-neutral-900 text-gray-300" [value]="reciter.id" [selected]="service.currentReciter().id === reciter.id">{{ reciter.name }}</option>
                                }
                            </select>
                        </div>
                     </div>

                     <!-- Basmala -->
                     @if (currentSurahNumber() !== 1 && currentSurahNumber() !== 9) {
                        <div class="text-center mb-16 opacity-90 hover:opacity-100 transition-opacity duration-700 animate-fade-in relative">
                            <div class="absolute inset-0 bg-amber-500/20 blur-[50px] rounded-full"></div>
                            <img src="https://upload.wikimedia.org/wikipedia/commons/2/27/Basmala.svg" class="h-16 md:h-24 mx-auto invert drop-shadow-[0_0_15px_rgba(245,158,11,0.6)] relative z-10">
                        </div>
                     }

                     <!-- Quran Verses List -->
                     <div class="space-y-8">
                         @for (ayah of surahData().ayahs; track ayah.number; let i = $index) {
                             <div id="ayah-{{i}}" 
                                  class="group relative transition-all duration-700 ease-out"
                                  [class.scale-[1.02]]="currentAyahIndex() === i && playMode() === 'interactive'">
                                  
                                  <!-- The Card -->
                                  <div class="bg-gradient-to-br from-[#121212] via-[#0d0d0d] to-[#050505] border border-white/5 rounded-[2rem] overflow-hidden shadow-2xl relative transition-all duration-500"
                                       [class.border-amber-500/40]="currentAyahIndex() === i && playMode() === 'interactive'"
                                       [class.shadow-[0_0_40px_rgba(245,158,11,0.15)]]="currentAyahIndex() === i && playMode() === 'interactive'">

                                      <!-- Ornaments (Top Corners) -->
                                      <svg class="absolute top-0 right-0 w-24 h-24 text-amber-900/20 pointer-events-none" viewBox="0 0 100 100" fill="currentColor"><path d="M0 0 L100 0 L100 100 C50 50 20 20 0 0 Z" /></svg>
                                      <svg class="absolute top-0 left-0 w-24 h-24 text-amber-900/20 pointer-events-none transform -scale-x-100" viewBox="0 0 100 100" fill="currentColor"><path d="M0 0 L100 0 L100 100 C50 50 20 20 0 0 Z" /></svg>
                                      
                                      <!-- Card Content -->
                                      <div class="p-8 md:p-12 relative z-10">
                                          <!-- Verse Text -->
                                          <div class="relative">
                                              <p class="text-3xl md:text-[2.75rem] text-justify leading-[2.2] md:leading-[2.4] text-amber-50/90 font-amiri quran-text dir-rtl" 
                                                 [class.text-amber-100]="currentAyahIndex() === i && playMode() === 'interactive'"
                                                 [class.drop-shadow-[0_0_10px_rgba(251,191,36,0.5)]]="currentAyahIndex() === i && playMode() === 'interactive'">
                                                  {{ ayah.text }}
                                                  
                                                  <!-- Inline Verse End Symbol -->
                                                  <span class="inline-flex items-center justify-center w-10 h-10 md:w-12 md:h-12 bg-contain bg-center bg-no-repeat align-middle mx-2 select-none relative" 
                                                        style="background-image: url('https://upload.wikimedia.org/wikipedia/commons/6/68/Aya-1.svg'); filter: invert(81%) sepia(31%) saturate(735%) hue-rotate(357deg) brightness(101%) contrast(102%);">
                                                      <span class="text-[0.6rem] md:text-xs font-bold text-black pt-1">{{ ayah.numberInSurah }}</span>
                                                  </span>
                                              </p>
                                          </div>
                                      </div>

                                      <!-- Action Bar (Integrated) -->
                                      <div class="bg-[#080808]/80 backdrop-blur-md border-t border-white/5 p-3 flex justify-between items-center px-6">
                                          <div class="flex items-center gap-3">
                                              <span class="text-[10px] text-gray-500 font-mono tracking-widest">AYAH {{ ayah.numberInSurah }}</span>
                                          </div>

                                          <div class="flex gap-2">
                                              <button (click)="playAyah(i); $event.stopPropagation()" 
                                                      class="w-9 h-9 rounded-full flex items-center justify-center transition-all duration-300"
                                                      [class.bg-amber-600]="currentAyahIndex() === i && playMode() === 'interactive'"
                                                      [class.text-white]="currentAyahIndex() === i && playMode() === 'interactive'"
                                                      [class.bg-white/5]="currentAyahIndex() !== i"
                                                      [class.text-gray-400]="currentAyahIndex() !== i"
                                                      [class.hover:bg-amber-600/20]="currentAyahIndex() !== i"
                                                      [class.hover:text-amber-500]="currentAyahIndex() !== i"
                                                      title="استماع">
                                                  <span class="ml-0.5">▶</span>
                                              </button>
                                              
                                              <button (click)="toggleTafsir(i); $event.stopPropagation()" 
                                                      class="flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold transition-all border"
                                                      [class.bg-neutral-800]="expandedTafsirAyah() !== i"
                                                      [class.text-gray-400]="expandedTafsirAyah() !== i"
                                                      [class.border-white/10]="expandedTafsirAyah() !== i"
                                                      [class.bg-amber-900/30]="expandedTafsirAyah() === i"
                                                      [class.text-amber-400]="expandedTafsirAyah() === i"
                                                      [class.border-amber-500/50]="expandedTafsirAyah() === i">
                                                  <span>📖</span> 
                                                  {{ expandedTafsirAyah() === i ? 'إغلاق' : 'التفسير' }}
                                              </button>
                                          </div>
                                      </div>

                                      <!-- Tafsir Panel (Seamless Slide) -->
                                      @if (expandedTafsirAyah() === i) {
                                          <div class="bg-[#0e0e0e] border-t border-amber-500/10 animate-slide-down relative">
                                              <div class="p-6 md:p-8 relative">
                                                  <!-- Sidebar Deco -->
                                                  <div class="absolute right-0 top-0 bottom-0 w-1 bg-gradient-to-b from-amber-600/50 to-transparent"></div>

                                                  <div class="flex flex-col gap-3">
                                                      <h4 class="text-amber-500 text-xs font-kufi flex items-center gap-2">
                                                          <span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                                                          التفسير الميسر
                                                      </h4>
                                                      <p class="text-amber-50/80 text-lg leading-loose text-justify font-amiri">
                                                          {{ ayah.tafsir || 'جاري تحميل التفسير...' }}
                                                      </p>
                                                  </div>
                                              </div>
                                          </div>
                                      }
                                  </div>
                             </div>
                         }
                     </div>
                 </div>
             }
         }
      </div>
      
      <!-- Sticky Audio Player Bar -->
      @if (playMode()) {
          <div class="fixed bottom-24 left-4 right-4 bg-[#0a0a0a]/90 backdrop-blur-xl border border-amber-500/20 p-4 rounded-2xl shadow-[0_10px_40px_rgba(0,0,0,0.8)] z-50 flex items-center gap-4 animate-slide-up ring-1 ring-white/5">
              <button (click)="stopPlayback()" class="w-10 h-10 rounded-full bg-red-900/20 hover:bg-red-900 border border-red-500/30 text-red-200 flex items-center justify-center transition-colors">⏹</button>
              
              <div class="flex-1 min-w-0">
                  <div class="flex justify-between items-center mb-1">
                      <span class="text-[10px] text-amber-500 font-bold truncate pr-2">
                          {{ playMode() === 'connected' ? 'تلاوة متصلة' : 'تلاوة تعليمية (آية بآية)' }}
                      </span>
                      <span class="text-[9px] text-gray-400 truncate">القارئ: {{ service.currentReciter().name }}</span>
                  </div>
                  
                  @if (playMode() === 'interactive') {
                      <div class="flex justify-between text-[10px] text-gray-400 mb-1">
                         <span>آية {{ (surahData()?.ayahs[currentAyahIndex()]?.numberInSurah) || 0 }}</span>
                         <span>{{ surahData()?.name }}</span>
                      </div>
                      <div class="h-1 bg-white/10 rounded-full overflow-hidden w-full">
                          <div class="h-full bg-amber-500 transition-all duration-300 relative overflow-hidden" [style.width]="progressPercent() + '%'">
                              <div class="absolute inset-0 bg-white/20 animate-pulse"></div>
                          </div>
                      </div>
                  } @else {
                       <audio #connectedAudio [src]="connectedAudioUrl" autoplay controls class="w-full h-8 opacity-70 invert hue-rotate-180"></audio>
                  }
              </div>
          </div>
      }
    </div>
  `,
  styles: [`
    .animate-fade-in { animation: fadeIn 0.6s ease-out; }
    .animate-slide-up { animation: slideUp 0.5s cubic-bezier(0.16, 1, 0.3, 1); }
    .animate-slide-down { animation: slideDown 0.3s ease-out; }
    .animate-shine { animation: shine 3s infinite; }
    
    @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes slideUp { from { transform: translateY(100px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
    @keyframes slideDown { from { opacity: 0; transform: translateY(-10px); max-height: 0; } to { opacity: 1; transform: translateY(0); max-height: 1000px; } }
    @keyframes shine { 0% { left: -100%; } 20% { left: 200%; } 100% { left: 200%; } }

    /* Enhance Quran Font */
    @font-face {
      font-family: 'Amiri Quran';
      src: local('Amiri'), url('https://fonts.gstatic.com/s/amiri/v26/J7aRnpd8CGxBHpUrtLMA7w.woff2');
    }
    .quran-text {
        font-family: 'Amiri', serif;
        word-spacing: 2px; 
    }
  `]
})
export class QuranComponent implements OnDestroy {
  service = inject(IslamicService);
  searchQuery = '';
  
  surahList = [
    { number: 1, name: "الفاتحة", englishName: "Al-Fatiha", numberOfAyahs: 7, revelationType: "Meccan" },
    { number: 2, name: "البقرة", englishName: "Al-Baqarah", numberOfAyahs: 286, revelationType: "Medinan" },
    { number: 3, name: "آل عمران", englishName: "Aal-Imran", numberOfAyahs: 200, revelationType: "Medinan" },
    { number: 4, name: "النساء", englishName: "An-Nisa", numberOfAyahs: 176, revelationType: "Medinan" },
    { number: 5, name: "المائدة", englishName: "Al-Ma'idah", numberOfAyahs: 120, revelationType: "Medinan" },
    { number: 6, name: "الأنعام", englishName: "Al-An'am", numberOfAyahs: 165, revelationType: "Meccan" },
    { number: 7, name: "الأعراف", englishName: "Al-A'raf", numberOfAyahs: 206, revelationType: "Meccan" },
    { number: 8, name: "الأنفال", englishName: "Al-Anfal", numberOfAyahs: 75, revelationType: "Medinan" },
    { number: 9, name: "التوبة", englishName: "At-Tawbah", numberOfAyahs: 129, revelationType: "Medinan" },
    { number: 10, name: "يونس", englishName: "Yunus", numberOfAyahs: 109, revelationType: "Meccan" },
    { number: 11, name: "هود", englishName: "Hud", numberOfAyahs: 123, revelationType: "Meccan" },
    { number: 12, name: "يوسف", englishName: "Yusuf", numberOfAyahs: 111, revelationType: "Meccan" },
    { number: 13, name: "الرعد", englishName: "Ar-Ra'd", numberOfAyahs: 43, revelationType: "Medinan" },
    { number: 14, name: "إبراهيم", englishName: "Ibrahim", numberOfAyahs: 52, revelationType: "Meccan" },
    { number: 15, name: "الحجر", englishName: "Al-Hijr", numberOfAyahs: 99, revelationType: "Meccan" },
    { number: 16, name: "النحل", englishName: "An-Nahl", numberOfAyahs: 128, revelationType: "Meccan" },
    { number: 17, name: "الإسراء", englishName: "Al-Isra", numberOfAyahs: 111, revelationType: "Meccan" },
    { number: 18, name: "الكهف", englishName: "Al-Kahf", numberOfAyahs: 110, revelationType: "Meccan" },
    { number: 19, name: "مريم", englishName: "Maryam", numberOfAyahs: 98, revelationType: "Meccan" },
    { number: 20, name: "طه", englishName: "Ta-Ha", numberOfAyahs: 135, revelationType: "Meccan" },
    { number: 21, name: "الأنبياء", englishName: "Al-Anbiya", numberOfAyahs: 112, revelationType: "Meccan" },
    { number: 22, name: "الحج", englishName: "Al-Hajj", numberOfAyahs: 78, revelationType: "Medinan" },
    { number: 23, name: "المؤمنون", englishName: "Al-Mu'minun", numberOfAyahs: 118, revelationType: "Meccan" },
    { number: 24, name: "النور", englishName: "An-Nur", numberOfAyahs: 64, revelationType: "Medinan" },
    { number: 25, name: "الفرقان", englishName: "Al-Furqan", numberOfAyahs: 77, revelationType: "Meccan" },
    { number: 26, name: "الشعراء", englishName: "Ash-Shu'ara", numberOfAyahs: 227, revelationType: "Meccan" },
    { number: 27, name: "النمل", englishName: "An-Naml", numberOfAyahs: 93, revelationType: "Meccan" },
    { number: 28, name: "القصص", englishName: "Al-Qasas", numberOfAyahs: 88, revelationType: "Meccan" },
    { number: 29, name: "العنكبوت", englishName: "Al-Ankabut", numberOfAyahs: 69, revelationType: "Meccan" },
    { number: 30, name: "الروم", englishName: "Ar-Rum", numberOfAyahs: 60, revelationType: "Meccan" },
    { number: 31, name: "لقمان", englishName: "Luqman", numberOfAyahs: 34, revelationType: "Meccan" },
    { number: 32, name: "السجدة", englishName: "As-Sajdah", numberOfAyahs: 30, revelationType: "Meccan" },
    { number: 33, name: "الأحزاب", englishName: "Al-Ahzab", numberOfAyahs: 73, revelationType: "Medinan" },
    { number: 34, name: "سبأ", englishName: "Saba", numberOfAyahs: 54, revelationType: "Meccan" },
    { number: 35, name: "فاطر", englishName: "Fatir", numberOfAyahs: 45, revelationType: "Meccan" },
    { number: 36, name: "يس", englishName: "Ya-Sin", numberOfAyahs: 83, revelationType: "Meccan" },
    { number: 37, name: "الصافات", englishName: "As-Saffat", numberOfAyahs: 182, revelationType: "Meccan" },
    { number: 38, name: "ص", englishName: "Sad", numberOfAyahs: 88, revelationType: "Meccan" },
    { number: 39, name: "الزمر", englishName: "Az-Zumar", numberOfAyahs: 75, revelationType: "Meccan" },
    { number: 40, name: "غافر", englishName: "Ghafir", numberOfAyahs: 85, revelationType: "Meccan" },
    { number: 41, name: "فصلت", englishName: "Fussilat", numberOfAyahs: 54, revelationType: "Meccan" },
    { number: 42, name: "الشورى", englishName: "Ash-Shura", numberOfAyahs: 53, revelationType: "Meccan" },
    { number: 43, name: "الزخرف", englishName: "Az-Zukhruf", numberOfAyahs: 89, revelationType: "Meccan" },
    { number: 44, name: "الدخان", englishName: "Ad-Dukhan", numberOfAyahs: 59, revelationType: "Meccan" },
    { number: 45, name: "الجاثية", englishName: "Al-Jathiyah", numberOfAyahs: 37, revelationType: "Meccan" },
    { number: 46, name: "الأحقاف", englishName: "Al-Ahqaf", numberOfAyahs: 35, revelationType: "Meccan" },
    { number: 47, name: "محمد", englishName: "Muhammad", numberOfAyahs: 38, revelationType: "Medinan" },
    { number: 48, name: "الفتح", englishName: "Al-Fath", numberOfAyahs: 29, revelationType: "Medinan" },
    { number: 49, name: "الحجرات", englishName: "Al-Hujurat", numberOfAyahs: 18, revelationType: "Medinan" },
    { number: 50, name: "ق", englishName: "Qaf", numberOfAyahs: 45, revelationType: "Meccan" },
    { number: 51, name: "الذاريات", englishName: "Ad-Dhariyat", numberOfAyahs: 60, revelationType: "Meccan" },
    { number: 52, name: "الطور", englishName: "At-Tur", numberOfAyahs: 49, revelationType: "Meccan" },
    { number: 53, name: "النجم", englishName: "An-Najm", numberOfAyahs: 62, revelationType: "Meccan" },
    { number: 54, name: "القمر", englishName: "Al-Qamar", numberOfAyahs: 55, revelationType: "Meccan" },
    { number: 55, name: "الرحمن", englishName: "Ar-Rahman", numberOfAyahs: 78, revelationType: "Medinan" },
    { number: 56, name: "الواقعة", englishName: "Al-Waqi'a", numberOfAyahs: 96, revelationType: "Meccan" },
    { number: 57, name: "الحديد", englishName: "Al-Hadid", numberOfAyahs: 29, revelationType: "Medinan" },
    { number: 58, name: "المجادلة", englishName: "Al-Mujadila", numberOfAyahs: 22, revelationType: "Medinan" },
    { number: 59, name: "الحشر", englishName: "Al-Hashr", numberOfAyahs: 24, revelationType: "Medinan" },
    { number: 60, name: "الممتحنة", englishName: "Al-Mumtahanah", numberOfAyahs: 13, revelationType: "Medinan" },
    { number: 61, name: "الصف", englishName: "As-Saff", numberOfAyahs: 14, revelationType: "Medinan" },
    { number: 62, name: "الجمعة", englishName: "Al-Jumu'ah", numberOfAyahs: 11, revelationType: "Medinan" },
    { number: 63, name: "المنافقون", englishName: "Al-Munafiqun", numberOfAyahs: 11, revelationType: "Medinan" },
    { number: 64, name: "التغابن", englishName: "At-Taghabun", numberOfAyahs: 18, revelationType: "Medinan" },
    { number: 65, name: "الطلاق", englishName: "At-Talaq", numberOfAyahs: 12, revelationType: "Medinan" },
    { number: 66, name: "التحريم", englishName: "At-Tahrim", numberOfAyahs: 12, revelationType: "Medinan" },
    { number: 67, name: "الملك", englishName: "Al-Mulk", numberOfAyahs: 30, revelationType: "Meccan" },
    { number: 68, name: "القلم", englishName: "Al-Qalam", numberOfAyahs: 52, revelationType: "Meccan" },
    { number: 69, name: "الحاقة", englishName: "Al-Haqqah", numberOfAyahs: 52, revelationType: "Meccan" },
    { number: 70, name: "المعارج", englishName: "Al-Ma'arij", numberOfAyahs: 44, revelationType: "Meccan" },
    { number: 71, name: "نوح", englishName: "Nuh", numberOfAyahs: 28, revelationType: "Meccan" },
    { number: 72, name: "الجن", englishName: "Al-Jinn", numberOfAyahs: 28, revelationType: "Meccan" },
    { number: 73, name: "المزمل", englishName: "Al-Muzzammil", numberOfAyahs: 20, revelationType: "Meccan" },
    { number: 74, name: "المدثر", englishName: "Al-Muddathir", numberOfAyahs: 56, revelationType: "Meccan" },
    { number: 75, name: "القيامة", englishName: "Al-Qiyamah", numberOfAyahs: 40, revelationType: "Meccan" },
    { number: 76, name: "الإنسان", englishName: "Al-Insan", numberOfAyahs: 31, revelationType: "Medinan" },
    { number: 77, name: "المرسلات", englishName: "Al-Mursalat", numberOfAyahs: 50, revelationType: "Meccan" },
    { number: 78, name: "النبأ", englishName: "An-Naba", numberOfAyahs: 40, revelationType: "Meccan" },
    { number: 79, name: "النازعات", englishName: "An-Nazi'at", numberOfAyahs: 46, revelationType: "Meccan" },
    { number: 80, name: "عبس", englishName: "Abasa", numberOfAyahs: 42, revelationType: "Meccan" },
    { number: 81, name: "التكوير", englishName: "At-Takwir", numberOfAyahs: 29, revelationType: "Meccan" },
    { number: 82, name: "الانفطار", englishName: "Al-Infitar", numberOfAyahs: 19, revelationType: "Meccan" },
    { number: 83, name: "المطففين", englishName: "Al-Mutaffifin", numberOfAyahs: 36, revelationType: "Meccan" },
    { number: 84, name: "الانشقاق", englishName: "Al-Inshiqaq", numberOfAyahs: 25, revelationType: "Meccan" },
    { number: 85, name: "البروج", englishName: "Al-Buruj", numberOfAyahs: 22, revelationType: "Meccan" },
    { number: 86, name: "الطارق", englishName: "At-Tariq", numberOfAyahs: 17, revelationType: "Meccan" },
    { number: 87, name: "الأعلى", englishName: "Al-A'la", numberOfAyahs: 19, revelationType: "Meccan" },
    { number: 88, name: "الغاشية", englishName: "Al-Ghashiyah", numberOfAyahs: 26, revelationType: "Meccan" },
    { number: 89, name: "الفجر", englishName: "Al-Fajr", numberOfAyahs: 30, revelationType: "Meccan" },
    { number: 90, name: "البلد", englishName: "Al-Balad", numberOfAyahs: 20, revelationType: "Meccan" },
    { number: 91, name: "الشمس", englishName: "Ash-Shams", numberOfAyahs: 15, revelationType: "Meccan" },
    { number: 92, name: "الليل", englishName: "Al-Layl", numberOfAyahs: 21, revelationType: "Meccan" },
    { number: 93, name: "الضحى", englishName: "Ad-Duhaa", numberOfAyahs: 11, revelationType: "Meccan" },
    { number: 94, name: "الشرح", englishName: "Ash-Sharh", numberOfAyahs: 8, revelationType: "Meccan" },
    { number: 95, name: "التين", englishName: "At-Tin", numberOfAyahs: 8, revelationType: "Meccan" },
    { number: 96, name: "العلق", englishName: "Al-Alaq", numberOfAyahs: 19, revelationType: "Meccan" },
    { number: 97, name: "القدر", englishName: "Al-Qadr", numberOfAyahs: 5, revelationType: "Meccan" },
    { number: 98, name: "البينة", englishName: "Al-Bayyinah", numberOfAyahs: 8, revelationType: "Medinan" },
    { number: 99, name: "الزلزلة", englishName: "Az-Zalzalah", numberOfAyahs: 8, revelationType: "Medinan" },
    { number: 100, name: "العاديات", englishName: "Al-Adiyat", numberOfAyahs: 11, revelationType: "Meccan" },
    { number: 101, name: "القارعة", englishName: "Al-Qari'ah", numberOfAyahs: 11, revelationType: "Meccan" },
    { number: 102, name: "التكاثر", englishName: "At-Takathur", numberOfAyahs: 8, revelationType: "Meccan" },
    { number: 103, name: "العصر", englishName: "Al-Asr", numberOfAyahs: 3, revelationType: "Meccan" },
    { number: 104, name: "الهمزة", englishName: "Al-Humazah", numberOfAyahs: 9, revelationType: "Meccan" },
    { number: 105, name: "الفيل", englishName: "Al-Fil", numberOfAyahs: 5, revelationType: "Meccan" },
    { number: 106, name: "قريش", englishName: "Quraysh", numberOfAyahs: 4, revelationType: "Meccan" },
    { number: 107, name: "الماعون", englishName: "Al-Ma'un", numberOfAyahs: 7, revelationType: "Meccan" },
    { number: 108, name: "الكوثر", englishName: "Al-Kawthar", numberOfAyahs: 3, revelationType: "Meccan" },
    { number: 109, name: "الكافرون", englishName: "Al-Kafirun", numberOfAyahs: 6, revelationType: "Meccan" },
    { number: 110, name: "النصر", englishName: "An-Nasr", numberOfAyahs: 3, revelationType: "Medinan" },
    { number: 111, name: "المسد", englishName: "Al-Masad", numberOfAyahs: 5, revelationType: "Meccan" },
    { number: 112, name: "الإخلاص", englishName: "Al-Ikhlas", numberOfAyahs: 4, revelationType: "Meccan" },
    { number: 113, name: "الفلق", englishName: "Al-Falaq", numberOfAyahs: 5, revelationType: "Meccan" },
    { number: 114, name: "الناس", englishName: "An-Nas", numberOfAyahs: 6, revelationType: "Meccan" },
  ];

  currentSurah = signal(false);
  currentSurahNumber = signal(0);
  surahData = signal<any>(null);
  isLoading = signal(false);
  
  // Playback State
  playMode = signal<PlayMode>(null);
  
  // Interactive Mode State
  currentAyahIndex = signal(-1);
  progressPercent = signal(0);
  private interactiveAudio = new Audio();
  
  // Connected Mode State
  connectedAudioUrl = '';
  
  // Highlight/Tafsir State
  expandedTafsirAyah = signal<number | null>(null);

  ngOnDestroy() {
      this.stopPlayback();
  }
  
  filteredSurahs() {
      return this.surahList.filter(s => s.name.includes(this.searchQuery) || s.number.toString().includes(this.searchQuery));
  }

  loadSurah(num: number) {
      this.currentSurahNumber.set(num);
      this.currentSurah.set(true);
      this.isLoading.set(true);
      this.stopPlayback();
      this.expandedTafsirAyah.set(null);
      
      this.service.getSurahWithData(num, this.service.currentReciter().editionId).subscribe(data => {
          this.surahData.set(data);
          this.isLoading.set(false);
      });
  }

  closeSurah() {
      this.currentSurah.set(false);
      this.surahData.set(null);
      this.stopPlayback();
  }

  changeReciter(e: any) {
      const newReciterId = e.target.value;
      this.service.setReciter(newReciterId);
      
      // If reading surah, restart with new reciter
      if (this.currentSurahNumber() > 0) {
          const wasMode = this.playMode();
          this.stopPlayback();
          this.loadSurah(this.currentSurahNumber()); // Reload to get new audio URLs
          // Optional: Resume playback logic could go here
      }
  }

  toggleTafsir(index: number) {
      if (this.expandedTafsirAyah() === index) {
          this.expandedTafsirAyah.set(null);
      } else {
          this.expandedTafsirAyah.set(index);
      }
  }

  // --- Playback Logic ---

  playConnected() {
      if (this.playMode() === 'connected') {
          this.stopPlayback();
          return;
      }
      this.stopPlayback();
      this.playMode.set('connected');
      
      const num = this.currentSurahNumber();
      const reciterUrl = this.service.currentReciter().serverUrl;
      const surahPad = num.toString().padStart(3, '0');
      this.connectedAudioUrl = `${reciterUrl}${surahPad}.mp3`;
  }

  playInteractive() {
      if (this.playMode() === 'interactive') {
          this.stopPlayback();
          return;
      }
      this.stopPlayback();
      this.playMode.set('interactive');
      this.playAyah(0);
  }

  playAyah(index: number) {
      const ayahs = this.surahData()?.ayahs;
      if (!ayahs || index >= ayahs.length) {
          this.stopPlayback();
          return;
      }

      // Only relevant in interactive mode
      if (this.playMode() !== 'interactive') {
          this.playMode.set('interactive');
      }

      this.currentAyahIndex.set(index);
      this.scrollToAyah(index);

      const audioUrl = ayahs[index].audio;
      if (audioUrl) {
          this.interactiveAudio.src = audioUrl;
          this.interactiveAudio.play().catch(e => console.error("Audio Play Error", e));
          
          this.interactiveAudio.ontimeupdate = () => {
              if (this.interactiveAudio.duration) {
                  this.progressPercent.set((this.interactiveAudio.currentTime / this.interactiveAudio.duration) * 100);
              }
          };
          
          this.interactiveAudio.onended = () => {
              this.progressPercent.set(0);
              this.playAyah(index + 1);
          };
      } else {
          // Skip if no audio
          this.playAyah(index + 1);
      }
  }

  stopPlayback() {
      // Stop Interactive
      this.interactiveAudio.pause();
      this.interactiveAudio.currentTime = 0;
      this.currentAyahIndex.set(-1);
      this.progressPercent.set(0);

      // Stop Connected
      this.connectedAudioUrl = '';
      
      this.playMode.set(null);
  }

  scrollToAyah(index: number) {
      const el = document.getElementById(`ayah-${index}`);
      if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
  }
}