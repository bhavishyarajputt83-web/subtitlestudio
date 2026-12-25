// Common Hindi (Devanagari) -> Hinglish (Roman) suggestions.
// A starting dictionary only: transliteration has many valid spellings,
// so the app lets users edit/add their own entries.
export const HINGLISH_DICTIONARY = {
  'मैं': 'main', 'तुम': 'tum', 'आप': 'aap', 'हम': 'hum', 'वह': 'woh', 'यह': 'yeh',
  'है': 'hai', 'हैं': 'hain', 'था': 'tha', 'थी': 'thi', 'होगा': 'hoga',
  'नहीं': 'nahi', 'हाँ': 'haan', 'क्या': 'kya', 'क्यों': 'kyun', 'कैसे': 'kaise',
  'कब': 'kab', 'कहाँ': 'kahan', 'कौन': 'kaun', 'कितना': 'kitna',
  'भाई': 'bhai', 'दोस्त': 'dost', 'माँ': 'maa', 'पिता': 'pita', 'बेटा': 'beta',
  'घर': 'ghar', 'गाँव': 'gaon', 'शहर': 'sheher', 'जंगल': 'jungle', 'राजा': 'raja',
  'शेर': 'sher', 'बाघ': 'baagh', 'लड़ाई': 'ladai', 'जीत': 'jeet', 'हार': 'haar',
  'मेहनत': 'mehnat', 'फल': 'phal', 'कहानी': 'kahani', 'सच': 'sach', 'झूठ': 'jhooth',
  'प्यार': 'pyaar', 'दिल': 'dil', 'जिंदगी': 'zindagi', 'मौत': 'maut', 'डर': 'dar',
  'ताकत': 'taakat', 'कमजोर': 'kamzor', 'मजबूत': 'mazboot', 'बहादुर': 'bahadur',
  'आज': 'aaj', 'कल': 'kal', 'अभी': 'abhi', 'फिर': 'phir', 'लेकिन': 'lekin',
  'और': 'aur', 'या': 'ya', 'भी': 'bhi', 'तो': 'to', 'ही': 'hi', 'मत': 'mat',
  'करो': 'karo', 'चलो': 'chalo', 'देखो': 'dekho', 'सुनो': 'suno', 'रुको': 'ruko',
  'आओ': 'aao', 'जाओ': 'jao', 'बताओ': 'batao', 'समझो': 'samjho',
  'बहुत': 'bahut', 'थोड़ा': 'thoda', 'बड़ा': 'bada', 'छोटा': 'chhota',
  'अच्छा': 'achha', 'बुरा': 'bura', 'नया': 'naya', 'पुराना': 'purana',
  'पैसा': 'paisa', 'काम': 'kaam', 'नाम': 'naam', 'वक्त': 'waqt', 'दिन': 'din',
  'रात': 'raat', 'सुबह': 'subah', 'शाम': 'shaam', 'खाना': 'khana', 'पानी': 'paani',
  'धन्यवाद': 'dhanyavaad', 'शुक्रिया': 'shukriya', 'माफ': 'maaf', 'कृपया': 'kripya',
  'अगला': 'agla', 'पिछला': 'pichla', 'पहला': 'pehla', 'आखिरी': 'aakhri',
  'सब': 'sab', 'कोई': 'koi', 'कुछ': 'kuch', 'हर': 'har', 'अपना': 'apna',
  'मेरा': 'mera', 'तेरा': 'tera', 'उसका': 'uska', 'इसका': 'iska',
};

export function suggestHinglish(text, dictionary = HINGLISH_DICTIONARY) {
  return String(text).split(/(\s+)/).map(token => {
    const clean = token.replace(/[।,.!?;:"'()]/g, '');
    return dictionary[clean] ? token.replace(clean, dictionary[clean]) : token;
  }).join('');
}

export function unknownHindiWords(text, dictionary = HINGLISH_DICTIONARY) {
  const words = String(text).split(/\s+/).map(w => w.replace(/[।,.!?;:"'()]/g, '')).filter(Boolean);
  return [...new Set(words.filter(w => /[\u0900-\u097F]/.test(w) && !dictionary[w]))];
}
