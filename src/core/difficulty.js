// ==========================================================================
// مستويات الصعوبة الأربعة — كل الأرقام في مكان واحد لسهولة الموازنة.
// (نسخة v2: مواجهة THE SENTINEL أصعب وأكثر حماساً)
// ==========================================================================

export const DIFFICULTIES = {
  explorer: {
    label: "المستكشف",
    hints: true,
    alt: true, // يسمح ببدائل بلا كتابة (Bug Hunter / Code Quiz)
    bossHp: 24,
    telegraph: 1.15, // مضاعف زمن التحذير (أكبر = أسهل)
    bossSpeed: 0.92,
    flappyRounds: 3,
    flappyLives: 4,
    pipeSize: 4,
    memoryLen: 3,
    memoryShow: 4.5,
    quizTime: 0,
    editorStarter: "full", // الكود مبدوء بالتعليق + مكان الحل
  },
  adventurer: {
    label: "المغامر",
    hints: true,
    alt: true,
    bossHp: 32,
    telegraph: 0.92,
    bossSpeed: 1.08,
    flappyRounds: 4,
    flappyLives: 3,
    pipeSize: 5,
    memoryLen: 4,
    memoryShow: 3.5,
    quizTime: 20,
    editorStarter: "comment",
  },
  veteran: {
    label: "المخضرم",
    hints: true,
    alt: false,
    bossHp: 40,
    telegraph: 0.8,
    bossSpeed: 1.22,
    flappyRounds: 5,
    flappyLives: 3,
    pipeSize: 5,
    memoryLen: 5,
    memoryShow: 3,
    quizTime: 14,
    editorStarter: "empty",
  },
  nightmare: {
    label: "الكابوس",
    hints: false,
    alt: false,
    bossHp: 50,
    telegraph: 0.68,
    bossSpeed: 1.38,
    flappyRounds: 6,
    flappyLives: 2,
    pipeSize: 6,
    memoryLen: 6,
    memoryShow: 2.4,
    quizTime: 10,
    editorStarter: "empty",
  },
};

export function diffConfig(id) {
  return DIFFICULTIES[id] || DIFFICULTIES.explorer;
}
