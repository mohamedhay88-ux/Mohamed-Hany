import { GoogleGenAI } from "@google/genai";

// ================= CONSTANTS & DATA =================
const API_KEY = "YOUR_GEMINI_API_KEY_HERE"; // Replace with your key or use env mechanism in build
const RECITERS = [
    { id: 'afs', name: 'مشاري العفاسي', serverUrl: 'https://server8.mp3quran.net/afs/', editionId: 'ar.alafasy' },
    { id: 'ajm', name: 'أحمد بن علي العجمي', serverUrl: 'https://server10.mp3quran.net/ajm/', editionId: 'ar.ahmedajamy' },
    { id: 'husary', name: 'محمود خليل الحصري', serverUrl: 'https://server13.mp3quran.net/husr/', editionId: 'ar.husary' },
    { id: 'minsh', name: 'محمد صديق المنشاوي', serverUrl: 'https://server10.mp3quran.net/minsh/', editionId: 'ar.minshawi' },
    { id: 'sud', name: 'عبدالرحمن السديس', serverUrl: 'https://server11.mp3quran.net/sds/', editionId: 'ar.abdurrahmaansudais' },
    { id: 'maher', name: 'ماهر المعيقلي', serverUrl: 'https://server12.mp3quran.net/maher/', editionId: 'ar.mahermuaiqly' }
];

const NAMES_OF_ALLAH = [
    { name: 'الله', meaning: 'الاسم الجامع للذات الإلهية.' }, { name: 'الرحمن', meaning: 'ذو الرحمة الواسعة.' },
    { name: 'الرحيم', meaning: 'الموصل رحمته لمن يشاء.' }, { name: 'الملك', meaning: 'المالك لكل شيء.' },
    { name: 'القدوس', meaning: 'المنزه عن كل نقص.' }, { name: 'السلام', meaning: 'السالم من العيوب.' },
    { name: 'المؤمن', meaning: 'المصدق لرسله والمانح للأمن.' }, { name: 'المهيمن', meaning: 'الرقيب الحافظ.' },
    { name: 'العزيز', meaning: 'القوي الغالب.' }, { name: 'الجبار', meaning: 'الذي يجبر الكسير.' },
    { name: 'الرزاق', meaning: 'خالق الأرزاق.' }, { name: 'الفتاح', meaning: 'الذي يفتح أبواب الرحمة.' },
    { name: 'العليم', meaning: 'المحيط بكل شيء.' }, { name: 'البصير', meaning: 'المشاهد لكل شيء.' }
    // Add more as needed...
];

const STORIES = [
    { title: 'آدم عليه السلام', category: 'prophets', content: 'خلق الله آدم من تراب، ثم سواه ونفخ فيه من روحه، وأسجد له الملائكة إكراماً لا عبادة...' },
    { title: 'نوح عليه السلام', category: 'prophets', content: 'بعث الله نوحاً إلى قومه الذين عبدوا الأصنام. دعاهم 950 سنة فلم يؤمن إلا قليل...' },
    { title: 'أبو بكر الصديق', category: 'sahaba', content: 'صاحب رسول الله في الغار، وأول من آمن من الرجال. أنفق ماله كله في سبيل الله...' },
    { title: 'غزوة بدر', category: 'battles', content: 'أول معركة فاصلة في الإسلام (17 رمضان 2 هـ). التقى 313 من المسلمين بـ 1000 من المشركين...' }
];

const DUAS_DB = [
    { category: 'أذكار الصباح', duas: ['اللهم بك أصبحنا وبك أمسينا...', 'أصبحنا على فطرة الإسلام...', 'يا حي يا قيوم برحمتك أستغيث...'] },
    { category: 'أذكار المساء', duas: ['أمسينا وأمسى الملك لله...', 'اللهم بك أمسينا وبك أصبحنا...', 'أعوذ بكلمات الله التامات...'] },
    { category: 'أدعية رمضان', duas: ['اللهم لك صمت وعلى رزقك أفطرت...', 'اللهم إنك عفو تحب العفو فاعف عني...', 'ربنا آتنا في الدنيا حسنة...'] }
];

const TASBIH_ITEMS = [
    { text: 'سبحان الله', count: 33 }, { text: 'الحمد لله', count: 33 }, { text: 'الله أكبر', count: 33 },
    { text: 'لا إله إلا الله', count: 100 }, { text: 'أستغفر الله', count: 100 }, { text: 'الصلاة على النبي', count: 10 }
];

// ================= SERVICES =================
class IslamicService {
    constructor() {
        this.lat = 30.0444; // Cairo Default
        this.lng = 31.2357;
        this.prayerTimes = null;
        this.calendar = [];
        this.azanAudio = new Audio('https://media.blubrry.com/muslim_central_quran/podcasts.qurancentral.com/adhan/adhan-egypt.mp3');
        this.isAzanPlaying = false;
    }

    async initLocation() {
        return new Promise((resolve) => {
            if (navigator.geolocation) {
                navigator.geolocation.getCurrentPosition(
                    (pos) => {
                        this.lat = pos.coords.latitude;
                        this.lng = pos.coords.longitude;
                        document.getElementById('location-status').textContent = 'تم تحديد موقعك بدقة';
                        this.fetchPrayerTimes();
                        this.fetchMonthCalendar();
                        resolve(true);
                    },
                    (err) => {
                        console.warn(err);
                        document.getElementById('location-status').textContent = 'الموقع الافتراضي (القاهرة)';
                        this.fetchPrayerTimes();
                        this.fetchMonthCalendar();
                        resolve(false);
                    }
                );
            } else {
                this.fetchPrayerTimes();
                this.fetchMonthCalendar();
                resolve(false);
            }
        });
    }

    async fetchPrayerTimes() {
        const date = new Date();
        const url = `https://api.aladhan.com/v1/timings/${date.getDate()}-${date.getMonth() + 1}-${date.getFullYear()}?latitude=${this.lat}&longitude=${this.lng}&method=5`;
        try {
            const res = await fetch(url);
            const data = await res.json();
            this.prayerTimes = data.data.timings;
            app.updateDashboard(this.prayerTimes);
        } catch (e) { console.error(e); }
    }

    async fetchMonthCalendar() {
        const date = new Date();
        const url = `https://api.aladhan.com/v1/calendar?latitude=${this.lat}&longitude=${this.lng}&method=5&month=${date.getMonth() + 1}&year=${date.getFullYear()}`;
        try {
            const res = await fetch(url);
            const data = await res.json();
            this.calendar = data.data;
            ramadanApp.renderImsakiya(this.calendar);
        } catch (e) { console.error(e); }
    }

    playAzan() {
        this.azanAudio.currentTime = 0;
        this.azanAudio.play().catch(e => console.warn("User interaction required"));
        this.isAzanPlaying = true;
        document.getElementById('azan-overlay').classList.replace('hidden', 'flex');
    }

    stopAzan() {
        this.azanAudio.pause();
        this.isAzanPlaying = false;
        document.getElementById('azan-overlay').classList.replace('flex', 'hidden');
    }
}

// ================= APP LOGIC =================
class App {
    constructor() {
        this.service = new IslamicService();
        this.currentSection = 'page-home';
        this.azanEnabled = localStorage.getItem('azanEnabled') === 'true';
        this.init();
    }

    async init() {
        // Splash Screen
        setTimeout(() => {
            document.getElementById('splash-screen').style.opacity = '0';
            setTimeout(() => document.getElementById('splash-screen').remove(), 500);
        }, 3000);

        await this.service.initLocation();
        this.startClock();
        this.renderNamesGrid();
        
        // Setup Azan button state
        const btn = document.getElementById('btn-azan-toggle');
        if (this.azanEnabled) {
             btn.classList.add('bg-amber-500', 'text-white'); 
             btn.classList.remove('bg-neutral-800');
        }
    }

    navigateTo(pageId, subSection = null) {
        // Hide all pages
        document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
        document.getElementById(pageId).classList.remove('hidden');
        
        // Update Dock
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.classList.remove('active');
            btn.querySelector('.indicator').classList.remove('scale-100', 'opacity-100');
            btn.querySelector('.indicator').classList.add('scale-0', 'opacity-0');
            
            // Text Color
            btn.classList.remove('text-amber-400');
            if (!btn.classList.contains('bg-gradient-to-br')) btn.classList.add('text-neutral-400');
        });

        const activeBtn = document.querySelector(`.nav-btn[data-target="${pageId}"]`);
        if (activeBtn) {
            activeBtn.classList.add('active');
            activeBtn.querySelector('.indicator').classList.add('scale-100', 'opacity-100');
            activeBtn.querySelector('.indicator').classList.remove('scale-0', 'opacity-0');
            activeBtn.classList.remove('text-neutral-400');
        }

        if (pageId === 'page-more' && subSection) {
            moreApp.openSection(subSection);
        } else if (pageId === 'page-more') {
            moreApp.reset();
        }
    }

    toggleAzan() {
        this.azanEnabled = !this.azanEnabled;
        localStorage.setItem('azanEnabled', this.azanEnabled);
        const btn = document.getElementById('btn-azan-toggle');
        if (this.azanEnabled) {
             btn.classList.add('bg-amber-500', 'text-white'); 
             btn.classList.remove('bg-neutral-800');
             this.service.azanAudio.play().then(() => this.service.azanAudio.pause()); // Unlock audio
        } else {
             btn.classList.remove('bg-amber-500', 'text-white'); 
             btn.classList.add('bg-neutral-800');
        }
    }

    stopAzan() {
        this.service.stopAzan();
    }

    renderNamesGrid() {
        const grid = document.getElementById('names-grid');
        grid.innerHTML = NAMES_OF_ALLAH.map(n => `
            <div class="bg-neutral-900/50 border border-white/5 p-4 rounded-xl text-center">
                <h4 class="text-xl font-amiri text-amber-400 mb-1">${n.name}</h4>
                <p class="text-[10px] text-gray-400">${n.meaning}</p>
            </div>
        `).join('');
    }

    showNamesModal() { document.getElementById('modal-names').classList.replace('hidden', 'flex'); }
    closeNamesModal() { document.getElementById('modal-names').classList.replace('flex', 'hidden'); }

    startClock() {
        setInterval(() => {
            if (this.service.prayerTimes) this.updateDashboard(this.service.prayerTimes);
        }, 1000);
    }

    updateDashboard(timings) {
        const now = new Date();
        const timeNow = now.getHours() * 60 + now.getMinutes();
        
        // Map prayers
        const prayers = [
            { name: 'الفجر', time: timings.Fajr },
            { name: 'الشروق', time: timings.Sunrise },
            { name: 'الظهر', time: timings.Dhuhr },
            { name: 'العصر', time: timings.Asr },
            { name: 'المغرب', time: timings.Maghrib },
            { name: 'العشاء', time: timings.Isha }
        ];

        let nextPrayer = null;
        let minDiff = Infinity;

        // Render List
        const list = document.getElementById('prayer-list');
        list.innerHTML = '';
        
        prayers.forEach(p => {
            const [h, m] = p.time.split(':').map(Number);
            const pMins = h * 60 + m;
            let diff = pMins - timeNow;
            
            // Azan Trigger Check (Exact minute match)
            if (diff === 0 && now.getSeconds() === 0 && this.azanEnabled && p.name !== 'الشروق' && !this.service.isAzanPlaying) {
                this.service.playAzan();
                document.getElementById('azan-prayer-name').textContent = p.name;
            }

            if (diff < 0) diff += 24 * 60; // Tomorrow
            
            if (diff < minDiff) {
                minDiff = diff;
                nextPrayer = p;
            }

            // Convert to 12H
            const suffix = h >= 12 ? 'م' : 'ص';
            const h12 = h % 12 || 12;
            const timeStr = `${h12}:${m.toString().padStart(2, '0')} ${suffix}`;

            const isNext = (p === nextPrayer);
            
            list.innerHTML += `
                <div class="rounded-xl border p-3 text-center ${isNext ? 'bg-amber-600 border-amber-500' : 'bg-neutral-900 border-white/5'}">
                    <span class="block text-[10px] font-bold opacity-70 mb-1 ${isNext ? 'text-white' : 'text-gray-400'}">${p.name}</span>
                    <span class="block font-mono font-bold text-lg ${isNext ? 'text-white' : 'text-amber-400'}">${timeStr}</span>
                </div>
            `;
        });

        // Update Hero Section
        if (nextPrayer) {
            document.getElementById('next-prayer-name').textContent = nextPrayer.name;
            const hours = Math.floor(minDiff / 60);
            const minutes = minDiff % 60;
            const secs = 59 - now.getSeconds();
            document.getElementById('countdown-timer').textContent = `${hours}:${minutes.toString().padStart(2,'0')}:${secs.toString().padStart(2,'0')}`;
            document.getElementById('minutes-left').textContent = `${minDiff} د`;
            
            // Circle Progress (Approx)
            const total = 301; // stroke-dasharray
            const percent = Math.min(1, minDiff / 180); // Assume 3 hours max window for visual
            document.getElementById('prayer-progress-circle').style.strokeDashoffset = total - (total * (1-percent));
        }

        // Greeting
        const h = now.getHours();
        const greet = h < 12 ? 'صباح مبارك' : (h < 17 ? 'طاب يومك' : 'مساء الأنوار');
        document.getElementById('greeting-msg').textContent = greet;
    }
}

// ================= QURAN LOGIC =================
class QuranApp {
    constructor() {
        this.surahs = [];
        this.currentSurah = null;
        this.currentReciter = 'afs';
        this.audio = document.getElementById('main-audio');
        this.fetchSurahs();
    }

    async fetchSurahs() {
        const res = await fetch('https://api.alquran.cloud/v1/surah');
        const data = await res.json();
        this.surahs = data.data;
        this.renderSurahList(this.surahs);
        
        document.getElementById('surah-search').addEventListener('input', (e) => {
            const term = e.target.value;
            const filtered = this.surahs.filter(s => s.name.includes(term) || s.number.toString() === term);
            this.renderSurahList(filtered);
        });
    }

    renderSurahList(list) {
        const grid = document.getElementById('surah-grid');
        grid.innerHTML = list.map(s => `
            <div onclick="quranApp.openSurah(${s.number})" class="bg-neutral-900 border border-white/5 p-4 rounded-xl flex items-center justify-between cursor-pointer hover:border-amber-500/50 transition-all">
                <div class="flex items-center gap-4">
                    <div class="w-10 h-10 bg-black rounded-full flex items-center justify-center font-mono text-amber-500 font-bold border border-white/10">${s.number}</div>
                    <div>
                        <h3 class="font-bold text-amber-100">${s.name}</h3>
                        <p class="text-[10px] text-gray-500">${s.numberOfAyahs} آية • ${s.revelationType === 'Meccan' ? 'مكية' : 'مدنية'}</p>
                    </div>
                </div>
            </div>
        `).join('');
    }

    async openSurah(num) {
        document.getElementById('surah-list-container').classList.add('hidden');
        document.getElementById('surah-detail-container').classList.remove('hidden');
        document.getElementById('btn-close-surah').classList.remove('hidden');
        
        const surah = this.surahs.find(s => s.number === num);
        document.getElementById('quran-title').textContent = `سورة ${surah.name}`;
        
        // Show Loading
        document.getElementById('ayahs-container').innerHTML = '<div class="text-center py-10 text-amber-500">جاري تحميل الآيات...</div>';

        // Fetch Detail
        const reciter = RECITERS.find(r => r.id === this.currentReciter);
        const url = `https://api.alquran.cloud/v1/surah/${num}/editions/quran-simple,${reciter.editionId}`;
        const res = await fetch(url);
        const data = await res.json();
        
        this.currentSurah = { info: surah, data: data.data };
        this.renderAyahs();
    }

    closeSurah() {
        document.getElementById('surah-list-container').classList.remove('hidden');
        document.getElementById('surah-detail-container').classList.add('hidden');
        document.getElementById('btn-close-surah').classList.add('hidden');
        document.getElementById('quran-title').textContent = 'المصحف الشريف';
        this.stopPlayback();
    }

    renderAyahs() {
        const textData = this.currentSurah.data[0];
        const audioData = this.currentSurah.data[1];
        
        // Basmala logic
        if (this.currentSurah.info.number !== 1 && this.currentSurah.info.number !== 9) {
            document.getElementById('basmala-container').classList.remove('hidden');
        } else {
            document.getElementById('basmala-container').classList.add('hidden');
        }

        const container = document.getElementById('ayahs-container');
        container.innerHTML = textData.ayahs.map((ayah, index) => `
            <div id="ayah-${index}" class="bg-neutral-900/50 border border-white/5 rounded-2xl p-6 relative group">
                <p class="text-3xl font-amiri text-justify leading-[2.5] text-amber-50 quran-text">
                    ${ayah.text} 
                    <span class="text-xl text-amber-500 font-mono inline-block mx-2">۝${ayah.numberInSurah}</span>
                </p>
                <div class="mt-4 flex justify-end">
                    <button onclick="quranApp.playAyah(${index})" class="w-8 h-8 rounded-full bg-amber-600/20 text-amber-500 flex items-center justify-center hover:bg-amber-600 hover:text-white transition-colors">▶</button>
                </div>
            </div>
        `).join('');
    }

    changeReciter(id) {
        this.currentReciter = id;
        if (this.currentSurah) {
            this.openSurah(this.currentSurah.info.number); // Reload for new audio URLs
        }
    }

    playConnected() {
        const reciter = RECITERS.find(r => r.id === this.currentReciter);
        const numStr = this.currentSurah.info.number.toString().padStart(3, '0');
        const url = `${reciter.serverUrl}${numStr}.mp3`;
        
        this.audio.src = url;
        this.audio.play();
        this.showPlayer('تلاوة متصلة');
    }

    playInteractive() {
        this.playAyah(0); // Start from first
    }

    playAyah(index) {
        const audioData = this.currentSurah.data[1].ayahs;
        if (!audioData[index]) return;

        this.audio.src = audioData[index].audio;
        this.audio.play();
        this.showPlayer(`آية ${audioData[index].numberInSurah}`);
        
        // Highlight logic
        document.querySelectorAll('.bg-amber-900').forEach(el => el.classList.remove('bg-amber-900'));
        const el = document.getElementById(`ayah-${index}`);
        if(el) {
            el.scrollIntoView({behavior: 'smooth', block: 'center'});
            el.classList.add('border-amber-500', 'bg-black');
        }

        // Auto play next
        this.audio.onended = () => {
            el?.classList.remove('border-amber-500', 'bg-black');
            if (index + 1 < audioData.length) this.playAyah(index + 1);
        };
    }

    showPlayer(status) {
        document.getElementById('audio-player-bar').classList.replace('hidden', 'flex');
        document.getElementById('player-status').textContent = status;
    }

    stopPlayback() {
        this.audio.pause();
        this.audio.currentTime = 0;
        document.getElementById('audio-player-bar').classList.replace('flex', 'hidden');
        this.audio.onended = null;
    }
}

// ================= RAMADAN LOGIC =================
class RamadanApp {
    switchTab(tab) {
        // Buttons UI
        document.querySelectorAll('.ramadan-tab').forEach(b => b.classList.remove('active'));
        document.querySelector(`.ramadan-tab[data-tab="${tab}"]`).classList.add('active');
        
        const container = document.getElementById('ramadan-content');
        
        if (tab === 'dashboard') this.renderDashboard(container);
        else if (tab === 'imsakiya') this.renderImsakiyaUI(container);
        else if (tab === 'khatmah') this.renderKhatmah(container);
        else if (tab === 'duas') this.renderDuas(container);
        else if (tab === 'health') this.renderHealth(container);
    }

    renderDashboard(container) {
        // Simple Fasting Timer Logic
        container.innerHTML = `
            <div class="bg-gradient-to-br from-neutral-900 to-amber-950 rounded-[2rem] p-6 text-center border border-amber-500/20 shadow-2xl mb-6">
                <span class="inline-block px-3 py-1 rounded-full bg-black/30 border border-white/10 text-[10px] text-gray-300 mb-4">حالة الصيام</span>
                <div class="text-5xl font-mono font-bold text-white mb-2" id="fast-timer">--:--:--</div>
                <p class="text-amber-500 text-sm">متبقي على المغرب</p>
            </div>
            <!-- Trackers -->
            <div class="grid grid-cols-2 gap-3">
                <div class="bg-neutral-900 border border-white/5 rounded-2xl p-4 text-center cursor-pointer hover:bg-amber-900/20"><div class="text-2xl mb-1">🕌</div><h4 class="text-xs font-bold">التراويح</h4></div>
                <div class="bg-neutral-900 border border-white/5 rounded-2xl p-4 text-center cursor-pointer hover:bg-amber-900/20"><div class="text-2xl mb-1">📖</div><h4 class="text-xs font-bold">ورد القرآن</h4></div>
            </div>
        `;
        // Timer logic needs interval implementation similar to Home
    }

    renderImsakiya(data) {
        this.calendarData = data;
    }

    renderImsakiyaUI(container) {
        if (!this.calendarData || this.calendarData.length === 0) {
            container.innerHTML = '<div class="text-center py-10">جاري تحميل البيانات...</div>';
            return;
        }
        
        let html = `
            <div class="bg-neutral-900 border border-white/5 rounded-2xl overflow-hidden">
                <div class="grid grid-cols-4 bg-neutral-800 p-3 text-[10px] font-bold text-gray-400 sticky top-0">
                    <div>اليوم</div><div>التاريخ</div><div>الفجر</div><div class="text-amber-400">المغرب</div>
                </div>
                <div class="divide-y divide-white/5">
        `;

        const today = new Date().getDate();

        this.calendarData.forEach(day => {
            const d = day.date.gregorian;
            const h = day.date.hijri;
            const t = day.timings;
            const isToday = parseInt(d.day) === today;
            
            html += `
                <div class="grid grid-cols-4 p-3 text-xs items-center ${isToday ? 'bg-amber-900/20 border-r-2 border-amber-500' : ''}">
                    <div class="font-bold ${isToday ? 'text-amber-400' : ''}">${h.day}</div>
                    <div class="text-gray-500 text-[10px]">${d.date.substring(0,5)}</div>
                    <div class="font-mono">${t.Fajr.split(' ')[0]}</div>
                    <div class="font-mono text-amber-300">${t.Maghrib.split(' ')[0]}</div>
                </div>
            `;
        });
        
        html += `</div></div>`;
        container.innerHTML = html;
    }
    
    // Stub other render methods to keep file size managed, follow pattern above
    renderKhatmah(c) { c.innerHTML = '<div class="text-center p-10 text-gray-400">قسم الختمة (قيد التنفيذ في النسخة المبسطة)</div>'; }
    renderDuas(c) { 
        c.innerHTML = DUAS_DB.map(cat => `
            <div class="bg-neutral-900 rounded-2xl p-4 mb-4 border border-white/5">
                <h3 class="text-amber-400 font-bold mb-3">${cat.category}</h3>
                ${cat.duas.map(d => `<p class="text-sm text-gray-300 mb-2 border-b border-white/5 pb-2">"${d}"</p>`).join('')}
            </div>
        `).join('');
    }
    renderHealth(c) { c.innerHTML = '<div class="text-center p-10 text-gray-400">نصائح صحية...</div>'; }
}

// ================= MORE / MENU APP =================
class MoreApp {
    constructor() {
        this.tasbihCount = 0;
    }

    reset() {
        this.openSection('menu');
    }

    openSection(section) {
        document.getElementById('more-title').textContent = this.getTitle(section);
        document.getElementById('btn-back-more').classList.toggle('hidden', section === 'menu');
        
        const container = document.getElementById('more-container');
        
        if (section === 'menu') this.renderMenu(container);
        else if (section === 'sebha') this.renderSebha(container);
        else if (section === 'stories') this.renderStories(container);
        else if (section === 'zakat') this.renderZakat(container);
        else { container.innerHTML = `<div class="text-center py-10">محتوى ${section}</div>`; }
    }
    
    goBack() { this.openSection('menu'); }

    getTitle(s) {
        const titles = { menu: 'واحة المعرفة', sebha: 'السبحة', stories: 'القصص', zakat: 'الزكاة' };
        return titles[s] || 'المزيد';
    }

    renderMenu(c) {
        c.innerHTML = `
            <div class="grid grid-cols-2 gap-4">
                <div onclick="moreApp.openSection('sebha')" class="bg-neutral-900 border border-white/5 rounded-2xl p-5 hover:border-amber-500/50 cursor-pointer">
                    <div class="text-3xl mb-2">📿</div><h4 class="font-bold text-amber-100">السبحة</h4>
                </div>
                <div onclick="moreApp.openSection('stories')" class="bg-neutral-900 border border-white/5 rounded-2xl p-5 hover:border-amber-500/50 cursor-pointer">
                    <div class="text-3xl mb-2">📜</div><h4 class="font-bold text-amber-100">القصص</h4>
                </div>
                 <div onclick="moreApp.openSection('zakat')" class="bg-neutral-900 border border-white/5 rounded-2xl p-5 hover:border-amber-500/50 cursor-pointer">
                    <div class="text-3xl mb-2">⚖️</div><h4 class="font-bold text-amber-100">الزكاة</h4>
                </div>
            </div>
        `;
    }

    renderSebha(c) {
        c.innerHTML = `
            <div class="flex flex-col items-center justify-center min-h-[50vh]">
                <div onclick="moreApp.clickSebha()" class="w-64 h-64 rounded-full bg-gradient-to-br from-neutral-800 to-black border-4 border-amber-900/30 flex items-center justify-center cursor-pointer active:scale-95 transition-transform shadow-2xl relative select-none">
                    <div class="text-center z-10">
                        <span id="tasbih-counter" class="text-7xl font-mono font-bold text-white block">0</span>
                        <span class="text-xs text-amber-500">اضغط للتسبيح</span>
                    </div>
                </div>
                <button onclick="moreApp.resetSebha()" class="mt-8 text-sm text-gray-500 hover:text-white">↺ تصفير العداد</button>
            </div>
        `;
        this.tasbihCount = 0;
    }

    clickSebha() {
        this.tasbihCount++;
        document.getElementById('tasbih-counter').textContent = this.tasbihCount;
        if (navigator.vibrate) navigator.vibrate(30);
    }
    resetSebha() {
        this.tasbihCount = 0;
        document.getElementById('tasbih-counter').textContent = 0;
    }

    renderStories(c) {
        c.innerHTML = STORIES.map(s => `
            <div class="bg-neutral-900 border border-white/5 rounded-2xl p-5 mb-4">
                <h3 class="text-xl font-bold text-amber-500 mb-2">${s.title}</h3>
                <p class="text-gray-300 leading-loose text-justify">${s.content}</p>
            </div>
        `).join('');
    }

    renderZakat(c) {
        c.innerHTML = `
            <div class="bg-neutral-900 border border-white/5 rounded-2xl p-6">
                <h3 class="text-center text-xl font-bold text-amber-100 mb-6">حاسبة الزكاة</h3>
                <div class="space-y-4">
                    <input type="number" id="zakat-cash" placeholder="المبلغ النقدي" class="w-full bg-black/40 border border-neutral-700 p-3 rounded-xl text-white outline-none">
                    <input type="number" id="zakat-gold" placeholder="قيمة الذهب (إن وجد)" class="w-full bg-black/40 border border-neutral-700 p-3 rounded-xl text-white outline-none">
                    <button onclick="moreApp.calcZakat()" class="w-full bg-green-700 hover:bg-green-600 text-white py-3 rounded-xl font-bold">احسب</button>
                    <div id="zakat-result" class="hidden text-center mt-4 p-4 bg-green-900/20 rounded-xl border border-green-500/30">
                        <p class="text-gray-400 text-sm">قيمة الزكاة الواجبة</p>
                        <p class="text-3xl font-bold text-white mt-1" id="zakat-val">0</p>
                    </div>
                </div>
            </div>
        `;
    }

    calcZakat() {
        const cash = parseFloat(document.getElementById('zakat-cash').value) || 0;
        const gold = parseFloat(document.getElementById('zakat-gold').value) || 0;
        const total = cash + gold;
        const zakat = total * 0.025;
        
        const resBox = document.getElementById('zakat-result');
        resBox.classList.remove('hidden');
        document.getElementById('zakat-val').textContent = zakat.toFixed(2);
    }
}

// ================= AI APP =================
class AIApp {
    constructor() {
        this.genAI = null; // Initialize with key if provided
    }
    
    async sendMessage() {
        const input = document.getElementById('ai-input');
        const text = input.value.trim();
        if (!text) return;

        // User UI
        this.appendMsg(text, 'user');
        input.value = '';

        // Gemini Logic (Placeholder logic since key is missing in generic code)
        if (API_KEY === "YOUR_GEMINI_API_KEY_HERE") {
             setTimeout(() => this.appendMsg("عذراً، يجب إعداد مفتاح API الخاص بـ Gemini في الكود ليعمل هذا القسم.", 'ai'), 1000);
             return;
        }

        // Real Logic implementation if key exists
        /*
        try {
            const genAI = new GoogleGenAI(API_KEY);
            const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
            const result = await model.generateContent(text);
            const response = await result.response;
            this.appendMsg(response.text(), 'ai');
        } catch(e) { this.appendMsg("حدث خطأ في الاتصال.", 'ai'); }
        */
    }

    appendMsg(text, role) {
        const history = document.getElementById('chat-history');
        const div = document.createElement('div');
        div.className = `flex gap-3 mb-4 animate-fade-in ${role === 'user' ? 'flex-row-reverse' : ''}`;
        div.innerHTML = `
            <div class="w-8 h-8 rounded-full flex items-center justify-center text-xs shrink-0 border border-white/10 ${role === 'user' ? 'bg-neutral-700' : 'bg-amber-700'}">
                ${role === 'user' ? '👤' : '🤖'}
            </div>
            <div class="p-3 rounded-2xl text-sm leading-relaxed max-w-[85%] ${role === 'user' ? 'bg-amber-900 text-white rounded-tl-none' : 'bg-neutral-800 text-amber-50 rounded-tr-none border border-white/5'}">
                ${text}
            </div>
        `;
        history.appendChild(div);
        history.scrollTop = history.scrollHeight;
    }
}

// ================= INITIALIZATION =================
window.app = new App();
window.quranApp = new QuranApp();
window.ramadanApp = new RamadanApp();
window.moreApp = new MoreApp();
window.aiApp = new AIApp();
