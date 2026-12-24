// Every word on screen. The title keeps its Korean name only outside the portals (a portal wants the listed name).
const KEYS = ['name', 'sub', 'start', 'again', 'home', 'you', 'best', 'aiWin', 'youWin', 'newBest', 'howT', 'howK', 'hit', 'pause', 'go', 'music', 'sound', 'shake', 'lang', 'ranks', 'mine', 'none', 'left', 'set', 'close']
const ROWS = {
  en: ['English', 'The AI never crashes', 'Start', 'Retry', 'Home', 'You', 'Best', 'AI wins', 'You beat the AI!', 'New best!', 'Tap left or right to dodge', 'Dodge with ← →', 'CRASH!', 'Paused', 'Continue', 'Music', 'Sound', 'Shake', 'Language', 'Leaderboard', 'My records', 'No records yet', '{n} short of your best', 'Settings', 'Close'],
  ko: ['한국어', '절대 못 이기는 AI', '시작', '다시', '처음으로', '나', '최고', 'AI 승리', '내가 이겼다!', '최고 기록!', '왼쪽 · 오른쪽을 눌러 피하세요', '← → 키로 피하세요', '쾅!', '일시정지', '계속하기', '배경음', '효과음', '흔들림 · 진동', '언어', '순위표', '내 기록', '아직 기록이 없어요', '최고 기록까지 {n}줄', '설정', '닫기'],
  ja: ['日本語', '絶対にぶつからないAI', 'スタート', 'もう一度', 'ホーム', 'あなた', 'ベスト', 'AIの勝ち', 'AIに勝った！', '新記録！', '左右をタップしてよけよう', '← → キーでよけよう', 'ドン！', '一時停止', '続ける', '音楽', '効果音', '揺れ・振動', '言語', 'ランキング', '自分の記録', 'まだ記録がありません', 'ベストまであと{n}', '設定', '閉じる'],
  'zh-CN': ['简体中文', '永远不会撞上的AI', '开始', '再来一次', '主页', '你', '最佳', 'AI获胜', '你赢了AI！', '新纪录！', '点击左侧或右侧躲避', '用 ← → 键躲避', '撞了！', '已暂停', '继续', '音乐', '音效', '震动', '语言', '排行榜', '我的纪录', '暂无纪录', '距最佳还差{n}行', '设置', '关闭'],
  'zh-TW': ['繁體中文', '永遠不會撞上的AI', '開始', '再來一次', '主頁', '你', '最佳', 'AI獲勝', '你贏了AI！', '新紀錄！', '點擊左側或右側躲避', '用 ← → 鍵躲避', '撞到了！', '已暫停', '繼續', '音樂', '音效', '震動', '語言', '排行榜', '我的紀錄', '尚無紀錄', '距最佳還差{n}行', '設定', '關閉'],
  es: ['Español', 'La IA que nunca choca', 'Empezar', 'Otra vez', 'Inicio', 'Tú', 'Récord', 'Gana la IA', '¡Ganaste a la IA!', '¡Nuevo récord!', 'Toca izquierda o derecha', 'Esquiva con ← →', '¡CRASH!', 'Pausa', 'Continuar', 'Música', 'Sonido', 'Vibración', 'Idioma', 'Clasificación', 'Mis récords', 'Aún no hay récords', 'A {n} de tu récord', 'Ajustes', 'Cerrar'],
  pt: ['Português', 'A IA que nunca bate', 'Começar', 'De novo', 'Início', 'Você', 'Recorde', 'A IA venceu', 'Você venceu a IA!', 'Novo recorde!', 'Toque à esquerda ou direita', 'Desvie com ← →', 'BATEU!', 'Pausa', 'Continuar', 'Música', 'Som', 'Vibração', 'Idioma', 'Ranking', 'Meus recordes', 'Nenhum recorde ainda', 'Faltaram {n} para o recorde', 'Opções', 'Fechar'],
  fr: ['Français', 'L’IA qui ne percute jamais', 'Jouer', 'Rejouer', 'Accueil', 'Toi', 'Record', 'L’IA gagne', 'Tu as battu l’IA !', 'Nouveau record !', 'Touche à gauche ou à droite', 'Esquive avec ← →', 'CRASH !', 'Pause', 'Continuer', 'Musique', 'Sons', 'Vibrations', 'Langue', 'Classement', 'Mes records', 'Aucun record', 'À {n} de ton record', 'Réglages', 'Fermer'],
  de: ['Deutsch', 'Die KI, die nie crasht', 'Start', 'Nochmal', 'Menü', 'Du', 'Rekord', 'KI gewinnt', 'Du hast die KI besiegt!', 'Neuer Rekord!', 'Tippe links oder rechts', 'Weiche mit ← → aus', 'CRASH!', 'Pause', 'Weiter', 'Musik', 'Töne', 'Vibration', 'Sprache', 'Bestenliste', 'Meine Rekorde', 'Noch keine Rekorde', 'Noch {n} bis zum Rekord', 'Optionen', 'Schließen'],
  it: ['Italiano', 'L’IA che non sbatte mai', 'Inizia', 'Riprova', 'Home', 'Tu', 'Record', 'Vince l’IA', 'Hai battuto l’IA!', 'Nuovo record!', 'Tocca a sinistra o a destra', 'Schiva con ← →', 'CRASH!', 'Pausa', 'Continua', 'Musica', 'Suoni', 'Vibrazione', 'Lingua', 'Classifica', 'I miei record', 'Ancora nessun record', 'A {n} dal tuo record', 'Opzioni', 'Chiudi'],
  ru: ['Русский', 'ИИ, который не врезается', 'Старт', 'Ещё раз', 'В меню', 'Ты', 'Рекорд', 'ИИ победил', 'Ты победил ИИ!', 'Новый рекорд!', 'Жми слева или справа', 'Уклоняйся: ← →', 'БАМ!', 'Пауза', 'Продолжить', 'Музыка', 'Звуки', 'Вибрация', 'Язык', 'Рейтинг', 'Мои рекорды', 'Рекордов пока нет', 'До рекорда: {n}', 'Настройки', 'Закрыть'],
  pl: ['Polski', 'SI, która nigdy się nie rozbija', 'Start', 'Jeszcze raz', 'Menu', 'Ty', 'Rekord', 'SI wygrywa', 'Pokonujesz SI!', 'Nowy rekord!', 'Stukaj z lewej lub prawej', 'Unikaj: ← →', 'BUM!', 'Pauza', 'Dalej', 'Muzyka', 'Dźwięki', 'Wibracje', 'Język', 'Ranking', 'Moje rekordy', 'Brak rekordów', 'Do rekordu: {n}', 'Opcje', 'Zamknij'],
  tr: ['Türkçe', 'Asla çarpmayan yapay zekâ', 'Başla', 'Tekrar', 'Ana menü', 'Sen', 'Rekor', 'YZ kazandı', 'YZ’yi yendin!', 'Yeni rekor!', 'Sola ya da sağa dokun', '← → ile kaç', 'ÇARPTIN!', 'Durdu', 'Devam', 'Müzik', 'Ses', 'Titreşim', 'Dil', 'Sıralama', 'Rekorlarım', 'Henüz rekor yok', 'Rekora {n} kaldı', 'Ayarlar', 'Kapat'],
  id: ['Indonesia', 'AI yang tak pernah menabrak', 'Mulai', 'Lagi', 'Beranda', 'Kamu', 'Terbaik', 'AI menang', 'Kamu mengalahkan AI!', 'Rekor baru!', 'Ketuk kiri atau kanan', 'Menghindar dengan ← →', 'TABRAK!', 'Jeda', 'Lanjut', 'Musik', 'Suara', 'Getaran', 'Bahasa', 'Peringkat', 'Rekorku', 'Belum ada rekor', 'Kurang {n} dari rekormu', 'Setelan', 'Tutup'],
  vi: ['Tiếng Việt', 'AI không bao giờ va chạm', 'Bắt đầu', 'Chơi lại', 'Trang chủ', 'Bạn', 'Kỷ lục', 'AI thắng', 'Bạn đã thắng AI!', 'Kỷ lục mới!', 'Chạm trái hoặc phải để né', 'Né bằng ← →', 'RẦM!', 'Tạm dừng', 'Tiếp tục', 'Nhạc', 'Âm thanh', 'Rung', 'Ngôn ngữ', 'Xếp hạng', 'Kỷ lục của tôi', 'Chưa có kỷ lục', 'Còn {n} nữa là tới kỷ lục', 'Cài đặt', 'Đóng'],
  th: ['ไทย', 'AI ที่ไม่เคยชน', 'เริ่ม', 'อีกครั้ง', 'หน้าแรก', 'คุณ', 'สถิติ', 'AI ชนะ', 'คุณชนะ AI!', 'สถิติใหม่!', 'แตะซ้ายหรือขวาเพื่อหลบ', 'หลบด้วย ← →', 'โครม!', 'หยุดชั่วคราว', 'เล่นต่อ', 'เพลง', 'เสียง', 'การสั่น', 'ภาษา', 'อันดับ', 'สถิติของฉัน', 'ยังไม่มีสถิติ', 'อีก {n} ถึงสถิติ', 'ตั้งค่า', 'ปิด'],
}
export const LANGS = Object.fromEntries(Object.entries(ROWS).map(([k, r]) => [k, r[0]]))
export const T = Object.fromEntries(Object.entries(ROWS).map(([k, r]) => [k, { title: 'Unbeatable Dodge', ai: 'AI', ...Object.fromEntries(KEYS.map((n, i) => [n, r[i]])) }]))
export const KO_TITLE = 'AI를 이겨라'
export function pickLang(...wants) {
  for (const w of wants) {
    if (!w) continue
    if (ROWS[w]) return w
    const l = w.toLowerCase()
    if (l.startsWith('zh')) return /tw|hk|mo|hant/.test(l) ? 'zh-TW' : 'zh-CN'
    const k = Object.keys(ROWS).find((r) => r.toLowerCase().split('-')[0] === l.split(/[-_]/)[0])
    if (k) return k
  }
  return 'en'
}
for (const [k, r] of Object.entries(ROWS)) if (r.length !== KEYS.length) console.error('lang', k, r.length)
