import { cookies } from 'next/headers';
export type Lang = 'en' | 'hi';
export const getLang = (): Lang => (cookies().get('lang')?.value === 'hi' ? 'hi' : 'en');

const dict = {
  en: { home:'Home', library:'All Books', categories:'Categories', search:'Search title, author or tag…',
    readNow:'Read now', latest:'Recently added', latestHi:'Latest Hindi books', latestEn:'Latest English books',
    featured:'Featured books', popular:'Most read this month', viewAll:'View all', hindi:'Hindi', english:'English',
    noBooks:'No books published yet.', noBooksHint:'Upload your first book from the admin dashboard.',
    by:'by', noTranslation:'This book is not available in the selected language yet.',
    switchLang:'Switch language', login:'Sign in', logout:'Sign out', admin:'Admin', allLang:'All languages',
    filters:'Filters', apply:'Apply', clear:'Clear', category:'Category', language:'Language', sort:'Sort',
    newest:'Newest', short:'Short reads (under 30 min)', long:'Long reads (30 min or more)',
    about:'About', contact:'Contact', privacy:'Privacy Policy', terms:'Terms & Conditions',
    download:'Download PDF', pages:'pages', warning:'Content note' },
  hi: { home:'होम', library:'सभी पुस्तकें', categories:'श्रेणियाँ', search:'शीर्षक, लेखक या टैग खोजें…',
    readNow:'अभी पढ़ें', latest:'हाल ही में जोड़ी गईं', latestHi:'नई हिंदी पुस्तकें', latestEn:'नई अंग्रेज़ी पुस्तकें',
    featured:'विशेष पुस्तकें', popular:'इस महीने सबसे ज़्यादा पढ़ी गईं', viewAll:'सभी देखें', hindi:'हिंदी', english:'अंग्रेज़ी',
    noBooks:'अभी कोई पुस्तक प्रकाशित नहीं हुई है।', noBooksHint:'एडमिन डैशबोर्ड से अपनी पहली पुस्तक अपलोड करें।',
    by:'लेखक', noTranslation:'यह पुस्तक चुनी हुई भाषा में अभी उपलब्ध नहीं है।',
    switchLang:'भाषा बदलें', login:'साइन इन', logout:'साइन आउट', admin:'एडमिन', allLang:'सभी भाषाएँ',
    filters:'फ़िल्टर', apply:'लागू करें', clear:'हटाएँ', category:'श्रेणी', language:'भाषा', sort:'क्रम',
    newest:'सबसे नई', short:'छोटी रचनाएँ (30 मिनट से कम)', long:'लंबी रचनाएँ (30 मिनट या अधिक)',
    about:'हमारे बारे में', contact:'संपर्क', privacy:'गोपनीयता नीति', terms:'नियम और शर्तें',
    download:'PDF डाउनलोड करें', pages:'पृष्ठ', warning:'सामग्री सूचना' },
};
export const t = (lang: Lang) => dict[lang];
