/* Why an answer was wrong, in plain English.
   word():     N5 word cards. Accepts real synonyms (ばしょ for 所) and says how they differ.
   typed():    a spoken or typed sentence against the model answer: endings, particles, missing, extra or different words, word order.
   verb():     a conjugation: which form was said instead, or the rule for the form asked for.
   reading():  a kanji word's reading.  choice(): the option picked in a test question.
   Works offline from the app's own word lists. In the Claude version, ask() lets Claude judge any answer. */
(function () {
  "use strict";
  const A = window.APP; if (!A) return;
  const { esc, ruby, JP } = A, hira = s => JP.toHira(String(s));
  const bare = s => JP.plain(s).replace(/[\s。、！？!?「」（）()〜~・…]/g, ""), kana = s => hira(JP.kana(s)).replace(/[\s。、！？!?「」（）()〜~・…]/g, "");

  // ---------- synonyms: target word -> [answer, how it differs] ----------
  const ALT = {
    "所": [["場所[ばしょ]", "場所 is the usual word for a place or location. 所 mostly follows a description, as in きれいな 所."]], "場所": [["所[ところ]", "所 mostly follows a description, as in きれいな 所."]],
    "私": [["僕[ぼく]", "僕 is used mostly by men and boys, and is a bit casual."]], "方": [["人[ひと]", "方 is the polite word for a person."]], "人": [["方[かた]", "方 is more polite."]],
    "みんな": [["皆[みな]さん", "皆さん is more polite, and you use it when speaking to a group."], ["全員[ぜんいん]", ""]], "皆さん": [["みんな", "みんな is more casual."]],
    "夫": [["主人[しゅじん]", "主人 is also common for your own husband."], ["旦那[だんな]", "旦那 is casual."]], "妻": [["家内[かない]", "家内 is an older way to say your own wife."], ["奥[おく]さん", "奥さん is for someone else's wife."]],
    "子ども": [["子[こ]", "子 usually follows another word, as in 男の 子."]], "子": [["子[こ]ども", "子ども is the usual word on its own."]], "赤ちゃん": [["赤[あか]ん坊[ぼう]", ""]],
    "おじいさん": [["祖父[そふ]", "祖父 is your own grandfather, when you talk about him to others."]], "おばあさん": [["祖母[そぼ]", "祖母 is your own grandmother, when you talk about her to others."]],
    "医者": [["お医者[いしゃ]さん", "お医者さん is the polite form."]], "警官": [["警察官[けいさつかん]", ""], ["お巡[まわ]りさん", "お巡りさん is the friendly word for a local officer."]], "お巡りさん": [["警官[けいかん]", "警官 is the neutral word."], ["警察官[けいさつかん]", "警察官 is the formal word."]],
    "店員": [["店[みせ]の 人[ひと]", ""]], "会社員": [["サラリーマン", ""]], "背": [["身長[しんちょう]", "身長 is your height as a measurement."]],
    "昼": [["お昼[ひる]", ""]], "晩": [["夜[よる]", "夜 covers the whole night; 晩 is the evening until bedtime."], ["夕方[ゆうがた]", "夕方 is earlier, around sunset."]], "夜": [["晩[ばん]", "晩 is the evening until bedtime; 夜 covers the whole night."]],
    "今晩": [["今夜[こんや]", ""]], "明日": [["明日[あす]", "あす is a little more formal."]], "昨日": [["昨日[さくじつ]", "さくじつ is formal."]], "おととい": [["一昨日[いっさくじつ]", "いっさくじつ is formal."]], "去年": [["昨年[さくねん]", "昨年 is more formal."]], "夕べ": [["昨夜[さくや]", "昨夜 is more formal."], ["昨日[きのう]の 夜[よる]", ""], ["昨日[きのう]の 晩[ばん]", ""]],
    "家": [["家[うち]", "うち is your own home; いえ is the building."], ["家[いえ]", "いえ is the building; うち is your own home."]], "台所": [["キッチン", ""]], "トイレ": [["お手洗[てあら]い", "お手洗い is more polite."]], "お風呂": [["風呂[ふろ]", ""]],
    "戸": [["ドア", "ドア is a Western-style door; 戸 is often a sliding one."]], "ドア": [["戸[と]", "戸 is often a sliding door."]], "建物": [["ビル", "ビル is a tall, modern building."]], "ビル": [["建物[たてもの]", "建物 is any building; ビル is a tall, modern one."]],
    "喫茶店": [["カフェ", ""]], "本屋": [["書店[しょてん]", ""]], "晩ご飯": [["夕飯[ゆうはん]", ""], ["夕[ゆう]ご飯[はん]", ""]], "夕飯": [["晩[ばん]ご飯[はん]", ""], ["夕[ゆう]ご飯[はん]", ""]], "朝ご飯": [["朝食[ちょうしょく]", "朝食 is more formal."]], "昼ご飯": [["昼食[ちゅうしょく]", "昼食 is more formal."], ["ランチ", ""], ["お昼[ひる]", ""]],
    "お茶": [["緑茶[りょくちゃ]", ""]], "牛乳": [["ミルク", ""]], "お酒": [["酒[さけ]", ""], ["アルコール", ""]], "水": [["お水[みず]", ""]], "お皿": [["皿[さら]", ""]], "箸": [["お箸[はし]", ""]],
    "コップ": [["グラス", "グラス is glass, often for wine or beer."], ["カップ", "カップ usually has a handle, for tea or coffee."]], "グラス": [["コップ", "コップ is an everyday tumbler."]], "カップ": [["コップ", "コップ is an everyday tumbler; カップ usually has a handle."]],
    "服": [["洋服[ようふく]", "洋服 is Western-style clothes."]], "洋服": [["服[ふく]", "服 is clothes in general."]], "ズボン": [["パンツ", ""]], "鞄": [["バッグ", ""]], "辞書": [["辞典[じてん]", ""]],
    "問題": [["質問[しつもん]", "質問 is a question you ask someone; 問題 is a problem, or a question in a test."]], "試験": [["テスト", ""]], "テスト": [["試験[しけん]", "試験 is more formal, such as an entrance exam."]], "授業": [["クラス", ""], ["レッスン", ""]], "クラス": [["授業[じゅぎょう]", "授業 is the lesson itself; クラス is also the group of students."]],
    "言葉": [["単語[たんご]", "単語 is a single vocabulary word."]], "文章": [["文[ぶん]", "文 is one sentence; 文章 can be a longer text."]], "会議": [["ミーティング", ""]], "旅行": [["旅[たび]", ""]], "買い物": [["ショッピング", ""]], "切符": [["チケット", ""]], "道": [["道路[どうろ]", "道路 is a road for traffic."], ["通[とお]り", ""]],
    "近く": [["そば", ""], ["近所[きんじょ]", "近所 is the neighbourhood around your home."]], "近所": [["近[ちか]く", "近く is \"nearby\" in general."]], "横": [["隣[となり]", "隣 is right next to something of the same kind."], ["そば", ""]], "隣": [["横[よこ]", "横 is \"beside\" in general; 隣 is right next to something of the same kind."]], "住所": [["アドレス", "アドレス is mostly for email."]],
    "話す": [["しゃべる", "しゃべる is more casual: to chat."]], "寝る": [["眠[ねむ]る", "眠る is to be asleep; 寝る is to go to bed."]], "働く": [["仕事[しごと]を する", ""]], "分かる": [["理解[りかい]する", ""]], "習う": [["学[まな]ぶ", ""]], "覚える": [["暗記[あんき]する", ""]], "払う": [["支払[しはら]う", ""]], "もらう": [["いただく", "いただく is the humble form."], ["受[う]け取[と]る", ""]], "死ぬ": [["亡[な]くなる", "亡くなる is the polite way to say it about a person."]],
    "電話する": [["電話[でんわ]を かける", ""]], "電話を 掛ける": [["電話[でんわ]する", ""]], "頼む": [["お願[ねが]いする", ""], ["注文[ちゅうもん]する", "注文する is to order."]], "出す": [["送[おく]る", "送る is to send; 出す is also to take something out."]], "送る": [["出[だ]す", "手紙を 出す is to post a letter."]],
    "易しい": [["簡単[かんたん]", "簡単 is \"simple\"; both mean easy."]], "簡単": [["易[やさ]しい", ""], ["シンプル", ""]], "優しい": [["親切[しんせつ]", "親切 is being helpful; 優しい is being gentle."]], "親切": [["優[やさ]しい", "優しい is being gentle; 親切 is being helpful."]], "美味しい": [["うまい", "うまい is casual."]], "大切": [["大事[だいじ]", ""], ["重要[じゅうよう]", "重要 is more formal."]], "上手": [["うまい", "うまい is casual."]], "下手": [["苦手[にがて]", "苦手 also means you don't enjoy it."]], "色々": [["様々[さまざま]", "様々 is more formal."]], "綺麗": [["美[うつく]しい", "美しい is a stronger, more literary \"beautiful\"."]], "すごい": [["素晴[すば]らしい", ""]], "いい": [["よい", "よい is a bit more formal."]],
    "たいてい": [["普通[ふつう]", ""], ["だいたい", ""]], "少し": [["ちょっと", "ちょっと is more casual."]], "ちょっと": [["少[すこ]し", "少し is a little more formal."]], "たくさん": [["いっぱい", "いっぱい is casual."]], "とても": [["すごく", "すごく is casual."], ["大変[たいへん]", "大変 is more formal."], ["非常[ひじょう]に", "非常に is formal."]], "一番": [["最[もっと]も", "最も is formal."]], "すぐ": [["すぐに", ""]], "だんだん": [["少[すこ]しずつ", ""]], "全部": [["全[すべ]て", ""], ["みんな", ""]],
    "友達": [["友人[ゆうじん]", "友人 is more formal."]], "先生": [["教師[きょうし]", "教師 is the job; you call a teacher 先生."]], "男の人": [["男性[だんせい]", "男性 is more formal."]], "女の人": [["女性[じょせい]", "女性 is more formal."]], "男": [["男性[だんせい]", ""], ["男[おとこ]の人[ひと]", "男の人 is politer than 男 on its own."]], "女": [["女性[じょせい]", ""], ["女[おんな]の人[ひと]", "女の人 is politer than 女 on its own."]], "誰": [["どなた", "どなた is the polite form."]], "外国人": [["外人[がいじん]", "外人 can sound rude, so 外国人 is safer."]],
    "会社": [["オフィス", ""]], "店": [["お店[みせ]", ""]], "お店": [["店[みせ]", "お店 is the politer form."]], "寺": [["お寺[てら]", ""]], "お寺": [["寺[てら]", ""]], "車": [["自動車[じどうしゃ]", ""]], "プレゼント": [["贈[おく]り物[もの]", ""], ["ギフト", ""]], "ギフト": [["プレゼント", ""], ["贈[おく]り物[もの]", ""]], "お客さん": [["客[きゃく]", ""], ["お客様[きゃくさま]", "お客様 is what shop staff say."]], "運転手": [["ドライバー", ""]], "お土産": [["土産[みやげ]", ""]],
    "どうして": [["なぜ", "なぜ is a bit more formal."], ["何[なん]で", "なんで is casual."]], "どちら": [["どっち", "どっち is casual."]], "どう": [["いかが", "いかが is the polite form."]], "いくつ": [["何歳[なんさい]", "何歳 only asks someone's age."]], "何": [["何[なん]", ""]], "多分": [["おそらく", "おそらく is formal."]], "でも": [["しかし", "しかし is formal."], ["けど", ""], ["だけど", ""], ["が", ""]], "しかし": [["でも", "でも is the everyday word."]], "じゃあ": [["じゃ", ""], ["それでは", ""], ["では", "では is more formal."]], "それから": [["その 後[あと]で", ""], ["そして", ""]], "そして": [["それから", ""]], "すみません": [["ごめんなさい", "ごめんなさい is a personal apology; すみません also gets someone's attention."]], "ごめんなさい": [["すみません", ""], ["ごめん", "ごめん is casual."]], "はい": [["ええ", "ええ is softer."], ["うん", "うん is casual."]], "いいえ": [["ううん", "ううん is casual."]], "他": [["別[べつ]", ""]], "後で": [["後[のち]ほど", "のちほど is polite."]], "ありがとうございます": [["ありがとう", "ありがとう is casual."], ["どうも", ""]], "お休みなさい": [["おやすみ", "おやすみ is casual."]], "おはようございます": [["おはよう", "おはよう is casual."]], "お願いします": [["ください", "ください follows a thing or a て-form."]]
  };
  // Close in English, but not the same word: say what separates them.
  const NEAR = [
    [["寒い", "冷たい", "涼しい", "風邪"], "寒い is cold weather or feeling cold, 冷たい is cold to the touch, 涼しい is pleasantly cool, and 風邪 is a cold you catch."], [["暑い", "熱い", "暖かい"], "暑い is hot weather, 熱い is hot to the touch, and 暖かい is warm."],
    [["早い", "速い"], "Both are said はやい: 早い is early and 速い is fast."], [["開ける", "開く"], "開ける is to open something (を 開ける). 開く is when it opens by itself (が 開く)."], [["閉める", "閉まる"], "閉める is to close something (を 閉める). 閉まる is when it closes by itself (が 閉まる)."], [["始める", "始まる"], "始める is to start something (を 始める). 始まる is when it begins (が 始まる)."], [["止める", "止まる"], "止める is to stop something (を 止める). 止まる is when it stops (が 止まる)."], [["消す", "消える"], "消す is to turn something off (を 消す). 消える is when it goes out (が 消える)."], [["出す", "出る", "出かける"], "出す is to take something out, 出る is to leave a place, and 出かける is to go out somewhere."], [["並べる", "並ぶ"], "並べる is to line things up. 並ぶ is to stand in a line."], [["入れる", "入る"], "入れる is to put something in. 入る is to go in."], [["つける", "消す"], "つける is to turn on. 消す is to turn off."],
    [["着る", "履く", "かぶる", "掛ける"], "Japanese picks the verb by body part: 着る for tops, 履く for trousers and shoes, かぶる for hats, 眼鏡を 掛ける for glasses."], [["着る", "脱ぐ"], "着る is to put on. 脱ぐ is to take off."], [["貸す", "借りる", "返す"], "貸す is to lend, 借りる is to borrow, and 返す is to give back."], [["教える", "習う", "勉強する"], "教える is to teach, 習う is to learn from someone, and 勉強する is to study."], [["あげる", "もらう", "くれる"], "あげる is giving to someone else, くれる is someone giving to you, and もらう is receiving."], [["行く", "来る", "帰る"], "行く is to go, 来る is to come, and 帰る is to go back home."], [["ある", "いる", "要る"], "ある is for things, いる is for people and animals, and 要る is to need."], [["知る", "分かる"], "知る is to know a fact. 分かる is to understand."], [["聞く", "聞こえる"], "聞く is to listen. 聞こえる is when a sound can be heard."], [["見る", "見える", "見せる"], "見る is to look, 見える is when something can be seen, and 見せる is to show."],
    [["兄", "お兄さん"], "兄 is your own older brother when you talk about him. お兄さん is someone else's, or what you call your own."], [["姉", "お姉さん"], "姉 is your own older sister when you talk about her. お姉さん is someone else's, or what you call your own."], [["父", "お父さん"], "父 is your own father when you talk about him. お父さん is someone else's, or what you call your own."], [["母", "お母さん"], "母 is your own mother when you talk about her. お母さん is someone else's, or what you call your own."],
    [["これ", "この", "それ", "その", "あれ", "あの"], "これ, それ and あれ stand alone. この, その and あの need a noun after them. こ is near you, そ is near the listener, and あ is far from both."], [["ここ", "そこ", "あそこ", "どこ"], "ここ is here by me, そこ is there by you, あそこ is over there, and どこ asks where."], [["どれ", "どの", "どちら"], "どれ picks from three or more, どの needs a noun after it, and どちら picks from two."], [["太い", "厚い"], "太い is thick and round, like an arm. 厚い is thick and flat, like a book."], [["細い", "薄い"], "細い is thin and long, like a string. 薄い is thin and flat, or a weak taste."], [["高い", "大きい"], "高い is tall or expensive. 大きい is big."], [["多い", "たくさん", "大勢"], "多い is an adjective (人が 多い), たくさん goes with a verb, and 大勢 is only for people."], [["楽しい", "面白い", "嬉しい"], "楽しい is fun to do, 面白い is interesting or funny, and 嬉しい is feeling happy."], [["学生", "生徒"], "学生 is usually a university student. 生徒 is a school pupil."], [["質問", "問題"], "質問 is a question you ask someone. 問題 is a problem, or a question in a test."], [["時間", "時", "何時"], "時間 is an amount of time, 時 is \"when\", and 何時 asks the time."], [["朝", "午前", "今朝"], "朝 is the morning, 午前 is a.m., and 今朝 is this morning."], [["前", "先", "先に"], "前 is before or in front, and 先 is ahead."], [["後", "後ろ", "後で"], "後 is after, 後ろ is behind, and 後で is later."]
  ];

  // ---------- word lookup ----------
  let IDX = null, SIZE = 0, N4W = [];
  try { fetch("n4.json").then(r => r.json()).then(d => { N4W = d.words || []; IDX = null; }).catch(() => {}); } catch (e) {}
  function index() {
    const V = A.V || []; if (IDX && SIZE === V.length) return IDX; IDX = {}; SIZE = V.length;
    const add = (jp, en, x) => [bare(jp), kana(jp)].forEach(k => { if (k && !(k in IDX)) IDX[k] = Object.assign({ jp, en }, x); });
    V.forEach(v => add(v[0], "to " + v[1].replace(/^to /, ""), { v }));
    (A.N5.words || []).forEach(w => add(w[0], w[1])); (A.N5.kanji || []).forEach(k => k[3].forEach(e => add(e[0], e[1]))); N4W.forEach(w => add(w[0], w[1]));
    V.forEach(v => { Object.entries(v[3]).forEach(([f, s]) => add(s, "to " + v[1].replace(/^to /, ""), { v, f })); });
    Object.entries(ALT).forEach(([t, l]) => { const g = IDX[bare(t)]; if (g) l.forEach(a => add(a[0], g.en)); });
    // Kana that would otherwise be read as a different word.
    const vb = d => V.find(v => JP.kana(v[0]) === d), fix = (k, v, f) => { if (v) IDX[k] = { jp: f ? v[3][f] : v[0], en: "to " + v[1].replace(/^to /, ""), v, f }; };
    fix("した", vb("する"), "ppast"); fix("して", vb("する"), "te"); fix("あった", V.find(v => bare(v[0]) === "ある"), "ppast"); fix("あって", V.find(v => bare(v[0]) === "ある"), "te");
    return IDX;
  }
  const look = s => { const I = index(), k = bare(s); return k ? I[k] || (/[一-鿿]/.test(k) ? null : I[hira(k)]) || null : null; };
  const say = w => `<span lang="ja">${ruby(w.jp)}</span>`, q = s => `<b lang="ja">${esc(s)}</b>`, first = en => esc(String(en).split(/[;]/)[0]);
  const near = (a, b) => { const x = bare(a), y = bare(b), n = NEAR.find(g => g[0].includes(x) && g[0].includes(y)); return n ? esc(n[1]) : ""; };

  // Two spellings that differ only in one kind of sound.
  const noLong = s => { let o = ""; const O = "おこそとのほもよろをごぞどぼぽょ", U = "うくすつぬふむゆるぐずづぶぷゅ", E = "えけせてねへめれげぜでべぺ", AA = "あかさたなはまやらわがざだばぱゃ", I = "いきしちにひみりぎじぢびぴ"; for (const c of s) { const p = o.slice(-1); if (c === "ー" || (c === "う" && (O + U).includes(p)) || (c === "お" && O.includes(p)) || (c === "い" && (E + I).includes(p)) || (c === "え" && E.includes(p)) || (c === "あ" && AA.includes(p))) continue; o += c; } return o; };
  const noTsu = s => s.replace(/っ/g, ""), noDaku = s => s.normalize("NFD").replace(/[\u3099\u309a]/g, "");
  function sound(said, right) {
    const a = hira(said), b = hira(right); if (!a || a === b || !/^[ぁ-ゖー]+$/.test(a)) return "";
    if (noLong(a) === noLong(b)) return a.length < b.length ? `The vowel is long here: ${q(right)}, not ${q(said)}. Hold it for an extra beat.` : `The vowel is short here: ${q(right)}, not ${q(said)}.`;
    if (noTsu(a) === noTsu(b)) return a.length < b.length ? `There's a small っ: ${q(right)}. Pause for a beat before the next sound.` : `There's no small っ here: ${q(right)}, not ${q(said)}.`;
    if (noDaku(a) === noDaku(b)) return `The sounds are right, but the voicing marks (゛゜) are different: ${q(right)}, not ${q(said)}.`;
    if (Math.abs(a.length - b.length) <= 1) { let i = 0, j = 0; while (i < Math.min(a.length, b.length) && a[i] === b[i]) i++; while (j < Math.min(a.length, b.length) - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++; if (b.length > 2 && b.length - i - j <= 1 && a.length - i - j <= 1) return `Very close: it's ${q(right)}, not ${q(said)}.`; }
    return "";
  }

  // ---------- word cards ----------
  const right = (r, said, t) => { const c = JP.check(said, t); return c.score > .999 && !c.extra; };
  const trim = s => String(s).trim().replace(/[。！？!?\s]+$/, "");
  function word(said, target, en, polite) {
    said = trim(said); const key = JP.plain(target).trim(), forms = [said, said.replace(/(です|だ|な)$/, "")].filter(Boolean);
    if (forms[1] && right(0, forms[1], target)) return { ok: true, note: "" };
    for (const [alt, note] of ALT[key] || []) if (forms.some(f => right(0, f, alt))) return { ok: true, note: `${say({ jp: alt })} is right too. This card's word is ${say({ jp: target })}. ${esc(note)}` };
    if (/する$/.test(key) && right(0, said.replace(/を/, ""), target)) return { ok: true, note: `Right: you can also put を before する.` };
    if (polite && right(0, said, polite)) return { ok: true, note: `Right, in the polite ます form. The card lists the dictionary form, ${say({ jp: target })}.` };
    const w = look(said) || look(forms[1] || ""), out = [];
    if (w && bare(w.jp) !== bare(target)) {
      const n = near(w.v ? w.v[0] : w.jp, target);
      out.push(n ? `You said ${say(w)}. ${n}` : w.v && w.f && bare(w.v[0]) === bare(target) ? `That's the right verb, but in the ${esc(X().FL[w.f] || "wrong form")}. The card wants the dictionary form.` : `${say(w)} means “${first(w.en)}”. “${esc(en)}” is ${say({ jp: target })}.${!n && sound(said, JP.kana(target)) ? " They sound close: listen for the difference." : ""}`);
    } else { const s = sound(said, JP.kana(target)); out.push(s || `${q(said)} isn't this word. “${esc(en)}” is ${say({ jp: target })}.`); }
    return { ok: false, why: out };
  }

  // ---------- conjugation ----------
  const X = () => A.data, COL = { "う": "わいうえお", "く": "かきくけこ", "ぐ": "がぎぐげご", "す": "さしすせそ", "つ": "たちつてと", "ぬ": "なにぬねの", "ぶ": "ばびぶべぼ", "む": "まみむめも", "る": "らりるれろ" };
  function rule(v, f) {
    const d = kana(v[0]), e = d.slice(-1), c = COL[e], g = v[2], ans = `<span lang="ja">${ruby(v[3][f])}</span>`;
    if (d === "ある" && /^p(l|p)neg$/.test(f)) return `ある is an exception: its plain negative is just ${ans}, not あらない.`;
    if (/来る/.test(g)) return `来る is irregular, so this form has to be learnt: ${ans}.`;
    if (/する/.test(g)) return `する verbs are irregular: する becomes ${q(kana(v[3][f]).slice(kana(v[0]).length - 2))} here.`;
    if (/ichidan/.test(g)) { const t = { masu: "ます", neg: "ません", past: "ました", pneg: "ませんでした", plneg: "ない", ppast: "た", ppneg: "なかった", te: "て", pot: "られる", vol: "よう", ba: "れば", imp: "ろ", pas: "られる", cau: "させる" }[f]; return `This is a Group 2 verb: drop る and add ${q(t)}, so ${ans}.${f === "pot" ? " You'll hear people drop the ら in casual speech, but tests want it." : ""}`; }
    if (!c) return `The answer is ${ans}.`;
    if ((f === "te" || f === "ppast") && /(^|[^ぁ-ん])いく$/.test(d) && /行/.test(v[0])) return `行く is an exception: it becomes ${ans}, not いいて or いいた.`;
    if (f === "te" || f === "ppast") { const t = { "う": "って", "つ": "って", "る": "って", "む": "んで", "ぶ": "んで", "ぬ": "んで", "く": "いて", "ぐ": "いで", "す": "して" }[e], u = f === "te" ? t : t.replace("て", "た").replace("で", "だ"); return `This is a Group 1 verb ending in ${q(e)}: ${q(e)} becomes ${q(u)}, so ${ans}.`; }
    const [row, add] = { masu: [1, "ます"], neg: [1, "ません"], past: [1, "ました"], pneg: [1, "ませんでした"], plneg: [0, "ない"], ppneg: [0, "なかった"], pot: [3, "る"], vol: [4, "う"], ba: [3, "ば"], imp: [3, ""], pas: [0, "れる"], cau: [0, "せる"] }[f] || [2, ""];
    return `This is a Group 1 verb: ${q(e)} changes to ${q(c[row])}${add ? ` and you add ${q(add)}` : ""}, so ${ans}.`;
  }
  const FNAME = f => (X().FL[f] || f);
  function verb(said, v, f) {
    said = trim(said); const got = Object.keys(v[3]).find(k => k !== f && right(0, said, v[3][k])), out = [];
    if (right(0, said, v[0])) out.push(`That's the dictionary form. This card asks for the ${esc(FNAME(f))}.`);
    else if (got) out.push(`${q(said)} is the ${esc(FNAME(got))}. This card asks for the ${esc(FNAME(f))}.`);
    else { const w = look(said); if (w && w.v && w.v !== v) out.push(`${q(said)} comes from ${say({ jp: w.v[0] })}, “${esc(w.v[1])}”. This verb is ${say({ jp: v[0] })}.`); else if (/godan/.test(v[2]) && /る$/.test(kana(v[0])) && right(0, said, JP.kana(v[0]).replace(/る$/, "") + (kana(v[3][f]).match(/(て|た|ない|ます|ました|ません|られる|よう)$/) || [""])[0])) out.push(`${say({ jp: v[0] })} looks like a Group 2 verb because it ends in る, but it's Group 1.`); }
    out.push(rule(v, f)); return out;
  }

  // ---------- sentences ----------
  const PMEAN = { "は": "は marks the topic", "が": "が marks the subject", "を": "を marks the thing the verb acts on", "に": "に marks a time, a destination, or where something is", "で": "で marks where an action happens, or what you do it with", "へ": "へ marks a direction", "と": "と means \"with\" or \"and\"", "も": "も means \"also\"", "の": "の links two nouns", "や": "や lists examples (\"and so on\")", "から": "から means \"from\"", "まで": "まで means \"until\" or \"as far as\"", "より": "より means \"than\"", "か": "か makes a question", "ね": "ね asks for agreement", "よ": "よ adds emphasis", "には": "に + は", "では": "で + は" };
  const PTAIL = /(から|までに|まで|より|には|では|とは|でも|にも|は|が|を|に|で|へ|と|も|の|や)$/, ENDV = /(んです|ます|です|ました|でした|ません|ないん|たん|るん)$/;
  const tailOf = p => { const t = bare(p); if (/^(この|その|あの|どの|もう|とても)$/.test(t)) return ""; const m = t.match(PTAIL); return m && t.length > m[0].length && !ENDV.test(t.slice(0, -m[0].length)) ? m[0] : ""; };
  // Why this particle belongs here, judged from the word before it and the verb or adjective that follows.
  const has = (re, list) => list.find(x => re.test(x));
  function role(p, noun, rest) {
    const n = bare(String(noun).split("、").pop()), w = `<b lang="ja">${esc(n)}</b>`, R = rest.map(bare), all = R.join(" ");
    const gov = R.find(x => !/^(いちばん|一番|よく|全然|少し|大勢|いつ|いくら|とても|もう|まだ|あまり|たくさん|今|[0-9０-９].*)$/.test(x) && !/の$/.test(x)) || "";
    const verbs = rest.flatMap(x => x.split("、")).map(bare).filter(x => x && !/(を|の)$/.test(x)); // phrases that could be the verb
    if (p === "を") return /^(出|降り|歩|散歩|渡|通|曲が|卒業|飛)/.test(R.find(x => !/(で|に|と|は|が)$/.test(x)) || "") && /(駅|うち|家|道|橋|公園|角|信号|バス|電車|町|部屋|会社|学校|大学|空|交差点)$/.test(n) ? `を also marks the place you leave, cross or go through.` : `${w} is what the verb acts on, so it takes を.`;
    if (p === "に") {
      const v = re => has(re, verbs), g1 = verbs[0] || "";
      if (/^よる?と/.test(g1)) return `〜に よると is a set phrase: "according to".`;
      if (/^(なり|なる|なっ|なら)/.test(g1)) return `なる takes に after a noun or な-adjective: what something becomes.`;
      if (/^(し(ます|ました|ましょう)|する|した)/.test(g1)) return `〜に する means to decide on something.`;
      if (/^(自由|元気|上手|静か|きれい|簡単|親切|大切|便利|すぐ|先|お先)$/.test(n)) return `に turns this word into "how" the action is done.`;
      if (/(秒|時|分|半|月|日|曜日|年|時間|週間|今日中|夏休み|冬休み|誕生日|週末)$/.test(n) && !v(/^(会|間に合)/)) return /(時間|週間|か月|年|日)$/.test(n) && R.some(x => /^[0-9０-９一二三四五六七八九十]+(回|度|時間|杯|冊|本)/.test(x)) ? `に after a period means "per": how often in ${w}.` : /中$/.test(n) ? `〜中に means "before the end of".` : `${w} says when, so it takes に.`;
      if (/^(まえ|前)$/.test(n) && !/の$/.test(noun) && !/^(ある|あり|い)/.test(g1)) return `“Before …” is 〜まえに, always with に.`;
      if (n === "前" && /[0-9０-９]/.test(noun)) return `This says when, so it takes に.`;
      if (/(行|来|帰)/.test(g1) && /^(お?花見|買い物|食事|旅行|散歩|勉強|仕事|見学|遊び|飲み|食べ|泳ぎ|見|会い|買い|借り)$/.test(n)) return `Before 行く, 来る and 帰る, に marks the purpose: what you go to do.`;
      if (v(/^会/) && !/(駅|前|所|店)$/.test(n)) return `会う takes に for the person you meet.`;
      if (v(/^乗/)) return `乗る takes に for what you get on.`;
      if (v(/^(入[らりるっ]|座|着[いきくか]|登|泊|触)/)) return `This verb takes に for the place or thing you end up at, in or on.`;
      if (v(/^(住|勤)/)) return `住む and 勤める take に for where you live or work, not で.`;
      if (v(/^(合格|間に合|遅れ|答え|出席|参加|気が|失敗|慣れ|反対|賛成)/)) return `This verb simply goes with に. It's worth learning them as a pair.`;
      if (/^(戻[しすそ]|返[しす]て おい|置|しま[いっ])/.test(g1)) return `に marks where something ends up or is left.`;
      if (v(/^(伝え|言って|聞いて)/)) return `The person you tell or ask takes に.`;
      if (v(/(いただ|もら)/)) return `With もらう and いただく, the person you get it from takes に.`;
      if (v(/^(借り|習)/)) return `The person you borrow or learn from takes に.`;
      if (v(/(くれ|くださいま|くださる|くださっ|あげ|やります|やる|やり)/) || v(/^(送|教え|貸|見せ|言|話|電話|渡|返|頼|聞|知らせ|伝え|紹介)/)) return `The person or thing on the receiving end takes に.`;
      if (v(/^(褒め|叱|呼ば|起こされ|壊され|踏まれ|取られ|頼まれ|誘われ|招待され|注意され|盗)/) || v(/[わかがさたなばまらこけせ]れ(ました|ます|た|て)/) && /(先生|父|母|兄|姉|弟|妹|人|さん|長|友達|犬|泥棒|子ども|誰|だれ)$/.test(n)) return `In a passive sentence, the person who does the action takes に.`;
      if (v(/[わかがさたなばまらこ]せ(ました|ます|た|て|る)/)) return `With 〜させる, the person made or allowed to do it takes に.`;
      if (v(/^(行|来|帰|戻[らりるっ]|出かけ|伺|いき|きま|かえ)/)) return `The place you're going to takes に.`;
      if (v(/^(忘れ|置|書|戻|入れ|掛|貼|捨|しま|並べ|飾|つけ)/)) return `に marks where something ends up or is left.`;
      if (v(/^(あり|ある|あっ|いま|いる|いらっしゃ|ござい|おり|でき)/)) return `The place where something or someone is takes に.`;
      return `に marks a point: a time, a destination, or who or what the action is aimed at.`;
    }
    if (p === "で") {
      if (/^ござい/.test(R[0] || "")) return `〜で ございます is the very polite form of です.`;
      if (/(いちばん|一番)/.test(all)) return `で marks the group you're choosing from.`;
      if (/(電車|バス|車|自転車|タクシー|飛行機|船|地下鉄|新幹線|はし|箸|ペン|鉛筆|語|カメラ|スプーン|フォーク|ナイフ|電話|パソコン|手|カード|はさみ|メール|インターネット|辞書|テレビ|ラジオ|現金)$/.test(n)) return `${w} is what you use to do it, so it takes で.`;
      if (/(人|全部|みんな|自分)$/.test(n) && /^(一|二|三|四|五|[0-9]|全|みんな|自)/.test(n)) return `で after ${w} says how many people do it, or in what way.`;
      if (/(病気|風邪|地震|台風|事故|雨|雪|火事|用事)$/.test(n)) return `で here gives the cause.`;
      if (/^(木|紙|石|米|牛乳|卵|鉄|布|ガラス)$/.test(n)) return `で marks what something is made from.`;
      if (has(/^(あり|ある)/, R)) return `When あります is about an event taking place, the place takes で.`;
      return `で marks where the action happens. に is only for where something is, or where it's going.`;
    }
    if (p === "が") {
      if (/^(だれ|誰|何|どれ|どちら|どなた|どこ|いつ)$/.test(n)) return `Question words take が, not は, when they're the subject.`;
      if (/^(好|嫌|上手|下手|欲し|すき|ほし|きらい|じょうず|へた)/.test(gov)) return `The thing you like, want or are good at takes が, not を.`;
      if (/^(分か|わか|要|見え|聞こえ|必要)/.test(gov)) return `わかる, 要る, 必要, 見える and 聞こえる take が, not を.`;
      if (/^(でき|[^ ]*(話せ|読め|書け|泳げ|食べられ|歌え|飲め|買え|使え|弾け))/.test(gov)) return /^でき(ました|て)/.test(gov) ? `The new thing that has been made or built takes が.` : `What you can do usually takes が with できる and "can" forms.`;
      if (/(たい|たいです|たいんです)$/.test(gov)) return `With 〜たい, が is fine for the thing you want; を works too.`;
      if (/^(痛)/.test(gov)) return `The part of the body that hurts takes が.`;
      if (/^(あり|ある|あっ|いま|いる|いらっしゃ)/.test(gov)) return `With あります and います, the thing or person that exists takes が.`;
      if (/て$/.test(gov) && /^あり/.test(R[R.indexOf(gov) + 1] || "")) return `〜て あります describes the state something was left in, and that thing takes が.`;
      if (/^(降|吹|開|閉|つ[いき]|消え|止ま|始ま|終わ|壊れ|残|集ま|晴れ)/.test(gov)) return `This verb has no を: the thing that changes or happens by itself takes が.`;
      if (/^(高|安|長|短|多|少な|おいし|大き|小さ|難し|易し|悪|いい|よ[けくか]|きれい|簡単|便利|近|遠|広|狭)/.test(gov)) return `が marks what the describing word is about.`;
      return `が marks who or what does it.`;
    }
    if (p === "は") return `${w} is what the sentence is about, so it takes は.`;
    if (p === "へ") return `へ marks the direction you're heading. に is fine here too.`;
    if (p === "と") return (/」$/.test(n) || has(/^(思|言|おもい|いう|いい|読む|書いて|伝え|申|おっしゃ|呼)/, R)) && !/(友達|さん|人|母|父|家族)$/.test(n) ? `と marks what is said, thought, called or written.` : /(友達|さん|人|母|父|家族|兄|姉|弟|妹|だれ|誰|先生|子ども|彼|彼女)$/.test(n) ? `と means "with" after a person.` : `と joins nouns: "and".`;
    if (p === "も") return /(ません|ない|なかった)/.test(all) && /^(何|どこ|どこへ|だれ|誰|一度|一つ|一人|何も)/.test(n) ? `A question word + も with a negative verb means "nothing", "nowhere" or "nobody".` : `も means "also", "too" or "even".`;
    if (p === "の") return `の links two nouns: the first one describes the second.`;
    if (p === "から") return `から means "from", or "because" after a reason.`;
    if (p === "までに") return `までに gives a deadline: "by". まで means it goes on until then.`;
    if (p === "まで") return `まで means "until" or "as far as".`;
    if (p === "でも") return `でも softens a suggestion ("… or something"), or means "even".`;
    if (p === "より") return `より means "than".`;
    return PMEAN[p] ? PMEAN[p] + "." : "";
  }
  const ENDS = [["ませんでしたか", "polite past negative question"], ["ませんでした", "polite past negative (“didn't”)"], ["ましょうか", "an offer (“shall I?”)"], ["ましょう", "“let's”"], ["ませんか", "an invitation (“won't you?”)"], ["ましたか", "a polite question about the past"], ["ますか", "a polite question"], ["ないでください", "“please don't”"], ["てください", "“please do”"], ["でください", "“please do”"], ["ました", "polite past"], ["ません", "polite negative"], ["ます", "polite present or future"], ["じゃありませんでした", "past negative (“wasn't”)"], ["ではありませんでした", "past negative (“wasn't”)"], ["じゃありません", "negative (“isn't”)"], ["ではありません", "negative (“isn't”)"], ["くなかったです", "past negative (“wasn't”)"], ["くないです", "negative (“isn't”)"], ["たかったです", "“wanted to”"], ["たくないです", "“don't want to”"], ["たくありません", "“don't want to”"], ["たくなかったです", "“didn't want to”"], ["たいですか", "“do you want to?”"], ["たいです", "“want to”"], ["かったです", "past (“was”)"], ["でしたか", "a question about the past"], ["ですか", "a question"], ["でした", "past (“was”)"], ["でしょう", "“probably”"], ["んです", "an explanation"], ["です", "polite present (“is”)"], ["なかった", "plain past negative"], ["ない", "plain negative"]];
  const endOf = s => { const t = s.replace(/[よね]+$/, ""); return ENDS.slice().sort((a, b) => b[0].length - a[0].length).find(e => t.endsWith(e[0])) || null; };
  // ---------- how the learner's sentence is built ----------
  // Checks on what was said, not slot by slot against the answer, so they still work when the whole sentence is built differently.
  const IA = "大き|小さ|おおき|ちいさ|高|安|たか|やす|新し|古|あたらし|ふる|おもしろ|面白|楽し|たのし|難し|むずかし|易し|やさし|優し|忙し|いそがし|おいし|美味し|暑|寒|熱|冷た|あつ|さむ|つめた|暖か|涼し|広|狭|ひろ|せま|明る|暗|長|短|重|軽|近|遠|多|少な|早|速|遅|悪|白|黒|赤|青|欲し|痛|若|強|弱|危な|甘|辛|嬉し|うれし|汚|かわい|いそがし";
  const NA = "静か|しずか|きれい|綺麗|元気|げんき|親切|しんせつ|便利|べんり|不便|ふべん|簡単|かんたん|有名|ゆうめい|にぎやか|賑やか|ハンサム|大切|たいせつ|大変|暇|ひま|上手|じょうず|下手|へた|好き|すき|嫌い|きらい|大丈夫|必要|残念|自由|いろいろ";
  const QWORD = "だれ|誰|どなた|何|なに|なん|どこ|いつ|どれ|どちら|どっち|いくら|いくつ";
  const DEM = { "これ": ["こ", "t"], "それ": ["そ", "t"], "あれ": ["あ", "t"], "この": ["こ", "n"], "その": ["そ", "n"], "あの": ["あ", "n"], "ここ": ["こ", "p"], "そこ": ["そ", "p"], "あそこ": ["あ", "p"] };
  const DEMEN = { "これ": "“this one”", "それ": "“that one”", "あれ": "“that one over there”", "この": "“this …”", "その": "“that …”", "あの": "“that … over there”", "ここ": "“here”", "そこ": "“there”", "あそこ": "“over there”" };
  const COUNT = { "つ": "things in general, up to nine", "個": "small objects", "人": "people", "枚": "flat things such as paper, stamps and shirts", "本": "long, thin things such as bottles, pens and trees", "冊": "books and magazines", "台": "machines and vehicles", "回": "how many times", "杯": "cups and glasses", "匹": "small animals", "階": "floors of a building", "歳": "age", "分": "minutes", "時間": "hours (a length of time)", "時": "o'clock (a point in time)", "日": "days", "週間": "weeks", "か月": "months (a length of time)", "月": "months of the year", "年": "years", "番": "numbers in order", "度": "times, or degrees", "円": "yen" };
  const demOf = s => { const m = s.match(/(?:^|[はがをにでともの、])(あそこ|これ|それ|あれ|この|その|あの|ここ|そこ)(?!から|まま)/) || s.match(/^(あそこ|これ|それ|あれ|この|その|あの|ここ|そこ)/); return m ? m[1] : ""; };
  // Set patterns: in the answer, in what was said, the pattern, its meaning.
  const PATS = [[/[ただ] ことが あ/, /ことが?あ/, "〜た ことが あります", "“have done … before”, an experience"], [/ことが で/, /(こと|でき|[えけせてねべめれ]ま)/, "dictionary form + ことが できます", "“can do …”"], [/なければ な/, /(なければ|ないと|なきゃ|なくては)/, "〜なければ なりません", "“have to …”"], [/なくても いい/, /なくても/, "〜なくても いいです", "“don't have to …”"], [/ても いい/, /(て|で)もいい/, "〜ても いいです", "“may …”, “it's OK to …”"], [/ては いけ|では いけ/, /(いけません|だめ)/, "〜ては いけません", "“must not …”"], [/ないで くださ/, /ないで/, "〜ないで ください", "“please don't …”"], [/[てで] くださ/, /(くださ|下さ|お願い)/, "〜て ください", "“please …”"], [/つもり/, /つもり/, "〜つもりです", "“intend to …”"], [/ほうが いい/, /ほうがい|方がい/, "〜ほうが いいです", "“you'd better …”"], [/かも しれ/, /かも/, "〜かも しれません", "“might …”"], [/たり.*たり/, /たり|だり/, "〜たり、〜たり します", "“do things like … and …”"], [/ながら/, /ながら/, "〜ながら", "doing two things at once"], [/ばかり/, /ばかり/, "〜た ばかりです", "“only just did …”"], [/ところです/, /ところ/, "〜ところです", "the exact moment of an action"], [/はずです/, /はず/, "〜はずです", "“should …”, something you expect"], [/[てで] しま/, /(しま|ちゃ|じゃっ)/, "〜て しまいます", "“finish completely”, or “do by mistake”"], [/[てで] おき/, /(てお|でお|とき)/, "〜て おきます", "doing something in advance"], [/[てで] み(ます|たい|ても)/, /(て|で)み/, "〜て みます", "“try doing …”"], [/すぎ/, /すぎ|過ぎ/, "〜すぎます", "“too …”, “too much”"], [/たいです/, /たい/, "〜たいです", "“want to …”"], [/と 思/, /思|おも/, "〜と 思います", "“I think …”"], [/[てで] いただけ/, /いただけ|くださ/, "〜て いただけませんか", "“could you please …?”"], [/[てで] くれ/, /くれ|くださ/, "〜て くれます", "someone doing it for you"], [/[てで] もら/, /もら|いただ/, "〜て もらいます", "having someone do it for you"], [/[てで] あげ/, /あげ/, "〜て あげます", "doing it for someone"], [/[てで] い(ます|る)/, /(て|で)い|(て|で)(ます|る)/, "〜て います", "something in progress, a habit, or a state that lasts"]];
  function build(said, target, o) {
    const S = bare(said), T = bare(target), out = [], tq = say({ jp: target }), add = (k, t, big, w) => out.push({ k, t, big, w });
    // a question word can't be the topic
    const qr = new RegExp(`((?:${QWORD})(?:の[^はがをにでへと、]{1,8})?|(?:どの|どんな)[^はがをにでへと、]{1,8})は`), qm = S.match(qr), tm = T.match(new RegExp(`(どの|どんな|${QWORD})`));
    if (qm && !qr.test(T)) add("q", new RegExp(`(${QWORD}|どの.{1,6}|どんな.{1,6})が`).test(T) ? `${q(qm[1] + "は")} doesn't work, because は can't follow a question word. は marks something you both already know, and a question word is the unknown part. Use が instead.` : `${q(qm[1])} is fine by itself, but は can't come after it. は marks something you both already know about, and the question word is the unknown part. Start with the known thing + は, then ask your question before ですか: ${tq}`, 1);
    else if (tm && !new RegExp(`${QWORD}|どの|どんな|どう|どのくらい|なぜ`).test(S)) add("q", `The question word is missing. You're asking for a detail, so you need ${q(tm[1])} in the spot where the answer would go: ${tq}`);
    // これ / この / ここ
    const ds = demOf(S), dt = demOf(T);
    if (ds && dt && ds !== dt && !S.includes(dt)) { const a = DEM[ds], b = DEM[dt], noun = (T.match(new RegExp(dt + "([^はがをにでへとも、。]{1,8})")) || [])[1] || "";
      if (a[1] !== b[1]) add("dem", b[1] === "n" ? `${q(ds)} is ${DEMEN[ds]}, ${a[1] === "p" ? "so it points at a place, not a thing" : "and it stands alone, so no noun can follow it"}. To point at a thing, put ${q(dt)} straight before the noun: ${q(dt + noun)}. ${a[1] === "p" ? `Without a noun, use ${q(b[0] + "れ")}.` : ""}` : b[1] === "t" ? `${q(ds)} is ${DEMEN[ds]}${a[1] === "n" ? " and always needs a noun after it" : ", so it points at a place"}. For a thing on its own, use ${q(dt)}, ${DEMEN[dt]}.` : `${q(ds)} points at a thing. For a place, use ${q(dt)}, ${DEMEN[dt]}.`, 1);
      else add("dem", `${q(ds)} is ${DEMEN[ds]}, but this needs ${q(dt)}, ${DEMEN[dt]}. Words starting with こ are near you, そ near the person you're talking to, and あ far from you both.`, 1); }
    const bn = S.match(/(これ|それ|あれ|どれ)(?=[一-鿿ァ-ヶ]|かばん)/); if (bn && !out.some(x => x.k === "dem") && !T.includes(bn[0] + (S[bn.index + 2] || ""))) add("dem", `${q(bn[1])} stands alone. Before a noun it becomes ${q(bn[1][0] + "の")}.`, 1);
    const np = S.match(/(?:^|[はがをにで、])(この|その|あの)(は|が|を|も|です)/); if (np && !T.includes(np[1] + np[2])) add("dem", `${q(np[1])} needs a noun straight after it. By itself, use ${q(np[1][0] + "れ")}.`, 1);
    // adjectives
    let m = S.match(new RegExp(`((?:${IA})い|いい)の(?=[一-鿿ァ-ヶ]|かばん|くるま|ひと|いえ)`)); if (m && !T.includes(m[1] + "の")) add("adj", `No の after ${q(m[1])}. An い-adjective goes straight before its noun. の only links two nouns.`, 1, m[1]);
    m = S.match(new RegExp(`((?:${IA})い|いい)な(?=[一-鿿ァ-ヶ])`)); if (m && !T.includes(m[1] + "な")) add("adj", `No な after ${q(m[1])}. い-adjectives go straight before the noun. Only な-adjectives such as 静か and きれい take な.`, 1, m[1]);
    m = S.match(new RegExp(`(${NA})(の)?(?=[一-鿿ァ-ヶ])`)); if (m && T.includes(m[1] + "な")) add("adj", `${q(m[1])} is a な-adjective, so it needs な before a noun: ${q(m[1] + "な")} + noun${m[2] ? ", not の" : ""}.`, 1, m[1]);
    m = S.match(new RegExp(`((?:${IA}))い(でした|じゃありません|ではありません|じゃない|だったら|だった)`)); if (m) { const neg = !/^(でした|だったら?)$/.test(m[2]), past = !neg || /でした/.test(m[2]); add("end", `${q(m[1] + "い" + m[2])} mixes two patterns. ${q(m[1] + "い")} is an い-adjective, so its own ending changes: ${q(m[1] + (neg ? past ? "くなかった" : "くない" : "かった") + (m[2] === "だったら" ? "ら" : m[2] === "だった" ? "" : "です"))}. ${m[2]} is only for nouns and な-adjectives.`, 1, m[1]); }
    m = S.match(/([一-鿿])たら/); if (m && T.includes(m[1] + "だったら")) add("end", `${q(m[1])} is a noun, so it takes ${q("だったら")}. 〜たら joins straight onto verbs only.`, 1, m[1]);
    m = S.match(new RegExp(`(${NA})(くない|くなかった|かった)`)) || S.match(/(きれ)(くない|くなかった|かった)/); if (m) { const w = m[1] === "きれ" ? "きれい" : m[1]; add("end", `${q(w)} is a な-adjective${/い$/.test(w) ? ", even though it ends in い" : ""}, so it works like a noun: ${q(w + (m[2] === "くない" ? "じゃありません" : m[2] === "かった" ? "でした" : "じゃありませんでした"))}.`, 1); }
    // verbs
    m = S.match(/(ます|ました|ません)(です|でした)/); if (m && !T.includes(m[0]) && m[1] + m[2] !== "ませんでした") add("end", `${q(m[1])} is already polite, so it never takes ${q(m[2])} after it.`, 1);
    m = S.match(/([ぁ-んァ-ヶ一-鿿]{2,7})(です|でした)(か|よ|ね)*$/); if (m && !T.includes(m[1].slice(-2) + m[2])) for (let n = Math.min(6, m[1].length); n >= 2; n--) { const seg = m[1].slice(-n), w = look(seg); if (w && w.v && (!w.f || w.f === "ppast") && /[一-鿿]/.test(seg)) { add("end", `A verb doesn't take ${q(m[2])}. Change the verb itself: ${q(JP.plain(w.v[3][w.f === "ppast" || m[2] === "でした" ? "past" : "masu"]))}.`, 1); break; } }
    m = S.match(/([一-鿿ぁ-ん]{1,4}(?:った|した|いた|んだ|べた|きた|ている|てある))の([一-鿿ァ-ヶ][一-鿿ァ-ヶー]*)/); if (m && !T.includes("の" + m[2][0]) && T.includes(m[2][0])) add("rel", `No の between a verb and the noun it describes. A verb goes straight in front: ${q(m[1].replace(/^.*[がをにでは]/, "") + m[2])}. の only links two nouns.`, 1);
    m = S.match(/(あまり|全然|ぜんぜん|なかなか|しか)/); if (m && /(ない|なく|ません|なかった)/.test(T) && !/(ない|なく|ません|なかった)/.test(S)) add("end", `${q(m[1])} needs a negative ending, such as 〜ません or 〜ない.`, 1);
    m = S.match(new RegExp(`((?:${IA}))いに(なり|なる|なっ|し)`)); if (m) add("adj", `${q(m[1] + "い")} is an い-adjective, so before なる or する the い becomes く: ${q(m[1] + "く")}. に is for nouns and な-adjectives.`, 1, m[1]);
    else if ((m = S.match(new RegExp(`((?:${IA}))い(?!です|と|ん|し|か|ので)[一-鿿]`))) && T.includes(m[1] + "く")) add("adj", `${q(m[1] + "い")} describes a noun. To say how an action is done, い becomes く: ${q(m[1] + "く")}.`, 1, m[1]);
    m = S.match(new RegExp(`(${NA})く(なり|なる|なっ|し)`)); if (m) add("adj", `${q(m[1])} is a な-adjective, so before なる or する it takes に: ${q(m[1] + "に")}. Only い-adjectives change to 〜く.`, 1, m[1]);
    // ます in the middle of a sentence
    m = S.match(/([一-鿿][ぁ-ん]{0,3}?)(ます|ました)(たい|ながら|すぎ|やすい|にくい|そう|なさい|に(?:行|来|帰))/); if (m) add("form", `Drop ます before ${q("〜" + m[3])}: ${q(m[1] + m[3])}. The part before ます is what these endings attach to.`, 1, m[1][0]);
    m = S.match(/([一-鿿][ぁ-ん]{0,3}?)(ます|ました|ません)(こと|とき|まえ|前に|つもり|予定|ほう|と思|と言|かも|人|時間)/); if (m && !T.includes(m[2] + m[3])) { const w = look(m[1] + m[2]); add("form", `Only the last verb is polite. Before ${q(m[3])} use the plain form${w && w.v ? `: ${q(m[2] === "ます" ? JP.plain(w.v[0]) : JP.plain(w.v[3][m[2] === "ました" ? "ppast" : "plneg"]))}` : ""}, not ${q(m[1] + m[2])}.`, 1, m[1][0]); }
    // あります / います for being somewhere
    const L = String(target).trim().split(/\s+/), lb = bare(L[L.length - 1]), pb = L.length > 1 ? bare(L[L.length - 2]) : "";
    if (!/[てで]$/.test(pb)) { if (/^い(ます|ました|ません)/.test(lb) && /あり(ます|ました|ません)(か|よ|ね)*$/.test(S)) add("exist", `${q("あります")} is for things and plants. People and animals take ${q("います")}.`, 1); else if (/^あり(ます|ました|ません)/.test(lb) && /[^てで]い(ます|ました|ません)(か|よ|ね)*$/.test(S)) add("exist", `${q("います")} is for people and animals. Things, places and events take ${q("あります")}.`, 1); }
    // two kinds of "if"
    const cond = x0 => { const x = x0.replace(/なければ|ければ/g, m => m === "なければ" ? "" : "えば"); return /(たら(?!か)|んだら)/.test(x) ? "たら" : /なら/.test(x) ? "なら" : /[えけげせてねべめれ]ば/.test(x) ? "ば" : /(る|う|く|す|む)と(?!思|言|き|お|こ)/.test(x) ? "と" : ""; }; const c1 = cond(S), c2 = cond(T);
    if (c1 && c2 && c1 !== c2) add("cond", `${q("〜" + c1)} can mean “if” too, but this card practises ${q("〜" + c2)}. ${{ "たら": "〜たら is the all-round “if” or “when”: the first thing happens, then the second.", "ば": "〜ば sets a condition for what follows.", "と": "〜と is for results that always happen, such as machines and directions.", "なら": "〜なら picks up a topic, often to give advice: “if it's … you want”." }[c2]}`, 1);
    // the whole pattern is missing
    const pt = PATS.find(x => x[0].test(target.replace(/\[[^\]]*\]/g, "")) && !x[1].test(S)); if (pt) add("pattern", `This needs ${q(pt[2])}, which means ${pt[3]}. Without it, that part of the meaning is lost.`, 1);
    // counters
    const cr = new RegExp(`[0-9０-９一二三四五六七八九十]+(${Object.keys(COUNT).sort((a, b) => b.length - a.length).join("|")})`), cs = S.match(cr), ct = T.match(cr);
    if (cs && ct && cs[1] !== ct[1] && !(cs[1] + ct[1]).match(/^(回度|度回|つ個|個つ)$/)) add("count", `Wrong counter: ${q("〜" + cs[1])} is for ${COUNT[cs[1]]}. Here you need ${q("〜" + ct[1])}, for ${COUNT[ct[1]]}.`, 1);
    // the verb came before the end
    const tail = S.match(/(ます|ました|ません|ませんでした)([^かよねがとけ、。].{1,14})$/); if (tail && !/(です|ます|ました|ません|でした|か|ね|よ|ない|う)$/.test(S) && /(ます|ました|ません|です|でした|か|う|い)$/.test(T)) add("order", `The verb comes last in Japanese. ${q(tail[2])} should go before it.`, 1);
    return out;
  }
  // このNは Xのです and これは XのNです say the same thing, so either is right.
  function turned(said, target) {
    const m = target.match(/^(この|その|あの)\s+(\S+)は\s+(\S+の)(ですか?。?|じゃありません。?)$/), T = { "この": "これ", "その": "それ", "あの": "あれ" }; if (!m) return null;
    const a = `${T[m[1]]}は ${m[3]} ${m[2]}${m[4]}`, c = JP.check(said, a); return c.score > .95 && !c.extra ? [{ soft: 1, t: `${say({ jp: a })} is right too. It asks or says the same thing with ${q(T[m[1]])} on its own and the noun at the end. The card's version puts the noun first: ${say({ jp: target })}` }] : null;
  }

  // ---------- the answer, piece by piece ----------
  const FUNC = { "この": "“this …”, before a noun", "その": "“that …” (near you), before a noun", "あの": "“that … over there”, before a noun", "どの": "“which …?”, before a noun", "これ": "“this”", "それ": "“that”", "あれ": "“that over there”", "私の": "“my”, or “mine” when no noun follows", "だれの": "“whose”", "いちばん": "“the most”", "こと": "makes the verb before it into a noun: “doing …”", "とき": "“when …”", "ほう": "“the … one” or “the … side”, for comparing or advising", "どうか": "“or not”", "もう": "“already”, or “any more”", "まだ": "“still”, or “not yet” with a negative", "あまり": "“not very”, with a negative", "全然": "“not at all”, with a negative", "ちょっと": "“a little”; it also softens an invitation or request", "ところ": "“the point of …”, or a place", "つもり": "“intend to”", "ため": "“in order to”, “for”", "よう": "“so that” or “in such a way”", "はず": "“should be”, “is expected to”", "ばかり": "“only just”", "かも": "“might”, with しれません", "という": "“called”, “that says”", "いくら": "“how much”; with 〜ても, “however much”", "もし": "“if”; it warns that a condition is coming", "どう": "“how”", "どうやって": "“how”, “by what means”", "どうして": "“why”", "なかなか": "“not easily”, with a negative", "ぜひ": "“by all means”, “really”", "お先に": "“before you”, “ahead”", "そのまま": "“as it is”", "とおり": "“just as …”, “following …”", "とおりに": "“just as …”, “following …”", "一人": "“one person”, “alone”", "二人": "“two people”" };
  const SUFFIX = [[/んです(が|か)?$/, "with 〜んです, which gives or asks for an explanation"], [/ながら$/, "with ながら: “while doing”"], [/なくても$/, "ない-form changed to なくても: “even if not …”, or “don't have to” before いい"], [/ても$/, "て-form + も: “even if”, or “it's OK to” before いい"], [/ては$/, "て-form + は: “must not” before いけません"], [/てから$/, "て-form + から: “after doing”"], [/でから$/, "て-form + から: “after doing”"], [/たら$|だら$/, "with 〜たら: “if” or “when”"], [/たり$|だり$/, "with 〜たり: “things like …”"], [/なければ$/, "ない-form changed to なければ: “if not …”"], [/ないで$/, "ない-form + で: “without doing”, or “please don't” before ください"], [/ば$/, "ば-form: “if”"], [/なさい$/, "ます-stem + なさい: a firm “do it”"], [/すぎま(す|した)$/, "ます-stem + すぎます: “too much”"], [/やすいです$/, "ます-stem + やすい: “easy to”"], [/にくいです$/, "ます-stem + にくい: “hard to”"], [/そうです(ね)?$/, "with 〜そうです: “looks like”, or “I hear that”"], [/(でしょう？?)$/, "with でしょう: “probably”, or “right?”"], [/のは$|のが$|のを$/, "verb + の: “doing …”, used like a noun"], [/のに$/, "with のに: “even though”, or “for doing”"], [/ので$/, "with ので: “because”"], [/から$/, "with から: “because”"], [/し$/, "with し: “and what's more”"], [/と$/, "with と: “when”, “if”, or marking what's said or thought"], [/が$/, "with が: “but”"], [/か$/, "with か: a question, or “whether”"], [/に$/, "ます-stem + に: “to do …”, the reason for going"], [/な$/, "dictionary form + な: “don't!”"]];
  const TE = [[/^ください(ませんか)?$/, "after a て-form: “please …”"], [/^くださ(い|る)/, "after a て-form: a superior does it for me"], [/^い(ます|る|ました|ません|て)/, "after a て-form: happening now, a habit, or a state that lasts"], [/^あり(ます|ました)/, "after a て-form: left that way on purpose"], [/^お(き|い)/, "after a て-form: do it in advance, or leave it as it is"], [/^しま/, "after a て-form: completely done, or done by mistake"], [/^み(ます|たい|ても|ました)/, "after a て-form: try it and see"], [/^来/, "after a て-form: go and do it, then come back"], [/^あげ/, "after a て-form: do it for someone"], [/^くれ/, "after a て-form: someone does it for me"], [/^もら/, "after a て-form: have someone do it for me"], [/^いただけませんか/, "after a て-form: “could you please …?”"], [/^いただ/, "after a て-form: have a superior do it for me"]];
  const EXTRA = { "かばん": "bag", "お国": "country (polite)", "会社員": "company employee", "受付": "reception desk", "会議室": "meeting room", "中国語": "Chinese (language)", "箱": "box", "馬": "horse", "髪": "hair", "麦": "barley", "食事": "meal", "資料": "documents", "部下": "someone who works under you", "柔道": "judo", "野球": "baseball", "最近": "recently", "昔": "long ago", "新幹線": "bullet train", "市役所": "city office", "説明書": "instructions, manual", "日本料理": "Japanese food", "イタリア料理": "Italian food", "温泉": "hot spring", "修理": "repair", "国際会議": "international conference", "冬休み": "winter holidays", "昼休み": "lunch break", "週末": "weekend", "生活": "life, daily living", "物価": "prices, cost of living", "操作": "operating (a machine)", "電話番号": "phone number", "ワイン": "wine", "マラソン": "marathon", "チョコレート": "chocolate", "レポート": "report", "ジョギング": "jogging", "サラダ": "salad", "メモ": "note", "パスポート": "passport", "クリスマスカード": "Christmas card", "マーク": "sign, symbol", "ローマ字": "roman letters", "ひらがな": "hiragana", "はさみ": "scissors", "のど": "throat", "お花見": "cherry-blossom viewing", "一度": "once, one time", "もう一度": "once more", "元": "original (place)", "シャープペンシル": "mechanical pencil", "変": "strange", "必要": "necessary", "たった今": "just now", "今日中": "by the end of today", "どうぞ": "please, go ahead", "ほど": "the more …; to the extent that", "京都": "Kyoto", "大阪": "Osaka", "奈良": "Nara", "神戸": "Kobe", "沖縄": "Okinawa", "白馬": "Hakuba", "北海道": "Hokkaido", "東京": "Tokyo", "富士山": "Mt Fuji", "アメリカ": "America", "イタリア": "Italy", "ドイツ": "Germany", "フランス": "France", "ブラジル": "Brazil", "アメリカ人": "American (person)", "さくら大学": "Sakura University", "紫式部": "Murasaki Shikibu (a writer)", "どのくらい": "how long, how much", "雨": "rain", "場合": "in the case of", "自由": "free, freely", "ミラー": "Miller", "貯金": "savings", "お部屋": "room (polite)", "ご説明": "explanation (humble)", "ご注意": "take care, be careful" };
  const NAME = /^[一-鿿ァ-ヶー]{1,8}さん$/;
  const wordOf = s => { const b = bare(s); if (EXTRA[b]) return { jp: s, en: EXTRA[b] }; const n = b.match(new RegExp(`^約?([0-9０-９一二三四五六七八九十]+)(億|万)?(${Object.keys(COUNT).sort((x, y) => y.length - x.length).join("|")})(半)?$`)); if (n) return { jp: s, raw: `${n[1]}${n[2] ? n[2] === "億" ? "00 million" : "0,000" : ""}${n[4] ? "½" : ""} with 〜${n[3]}, for ${COUNT[n[3]]}` }; if (NAME.test(b) && !/^(お|奥)/.test(b)) return look(s) || { jp: s, raw: "a person's name with さん" }; return look(s); };
  function gloss(ph, i, l) {
    const p = bare(ph), prev = i ? bare(l[i - 1]) : "", te = /(て|んで|いで|で)$/.test(prev) && !/(電車|日本語|英語|大阪|図書館|駅|家族|一人|まえ|前)で$/.test(prev) && !/、$/.test(l[i - 1] || ""); let x;
    if (FUNC[p]) return FUNC[p];
    if (te && (x = TE.find(t => t[0].test(p)))) return x[1];
    if (/^くださいま|^くださる/.test(p)) return "“give me”, when the giver is a superior";
    if (/^ください/.test(p)) return "“please give me”";
    if (/^いただ/.test(p)) return "“receive” from a superior (humble)";
    if (/なければ$/.test(prev) && /^(なりません|いけません)/.test(p)) return "after なければ: “must” (literally “it won't do if not”)";
    if (/(ては|では)$/.test(prev) && /^いけません/.test(p)) return "after 〜ては: “you mustn't”";
    if (/(ても|でも)$/.test(prev) && /^いいです/.test(p)) return "after 〜ても: “it's OK”";
    if (/ほうが$/.test(prev) && /^いいです/.test(p)) return "after 〜ほうが: “you'd better”";
    if (/^いいです(よ|ね|か)*$/.test(p)) return /か$/.test(p) ? "“is it good?”, or “should I?” after 〜たら and 〜ば" : "“is good”, “is fine”";
    if (/かも$/.test(prev) && /^しれ/.test(p)) return "completes かも しれません: “might”";
    const stem = String(ph).replace(/[。、？！]+$/, "").replace(/^「/, ""), clean = stem.replace(/[「」]/g, ""), nm = w => w.raw || `“${first(w.en)}”`, wt = (s, why) => { const w = s && wordOf(s); return w ? `${nm(w)}${w.f && !/dictionary|ます|polite/.test(FNAME(w.f)) ? ` in the ${w.f === "pot" && /られる/.test(JP.plain(w.jp)) ? "passive or “can” form" : esc(FNAME(w.f))}` : ""}, ${why}` : ""; };
    const whole = wordOf(clean); if (whole) return `${nm(whole)}${whole.f ? `, ${esc(FNAME(whole.f))}` : ""}`;
    // な after a な-adjective
    if (/な$/.test(p)) { const w = wordOf(clean.replace(/な$/, "")); if (w && !w.v) return `${nm(w)} + な, which a な-adjective needs before a noun`; if (/^(小さな|大きな)$/.test(p)) return p === "小さな" ? "“small”, before a noun" : "“big”, before a noun"; }
    const t = tailOf(clean), noun = t ? clean.replace(new RegExp(t + "$"), "") : "", nw = noun && (FUNC[bare(noun)] || wordOf(noun));
    if (nw) { const g = typeof nw === "string" ? nw : nm(nw); const sfx = nw.v && SUFFIX.find(z => z[0].test(p)); return sfx ? `${g}, ${sfx[1]}` : t === "の" ? `${g} + の, linking it to the next noun` : `${g} + ${t}. ${role(t, noun, l.slice(i + 1))}`; }
    const e = endOf(kana(clean)); // polite endings of verbs, nouns and adjectives
    if (e) { const cut = clean.replace(/[よね]+$/, "").slice(0, -e[0].length), verbal = /^(ま|たい|たく)/.test(e[0]); const v = verbal ? wt(cut + "ます", e[1]) || wt(cut + "る", e[1]) : (FUNC[bare(cut)] ? `${FUNC[bare(cut)]}, ${e[1]}` : "") || wt(cut, e[1]) || wt(cut + "い", e[1]); if (v) return v; }
    for (const [re, to, why] of [[/かったら$/, "い", "with 〜かったら: “if”"], [/ければ$/, "い", "with 〜ければ: “if”"], [/くても$/, "い", "with 〜くても: “even if”"], [/かった$/, "い", "plain past (“was”)"], [/だったら$/, "", "with だったら: “if it's …”"], [/なのに$/, "", "with なのに: “even though it's …”"], [/だよ$/, "", "plain “is”, with よ for emphasis"], [/かも$/, "", "with かも: “might”"], [/によって$/, "", "with によって: “by”, the one who made it"]]) if (re.test(p)) { const w = wt(clean.replace(re, to), why); if (w) return w; }
    for (const [re, why] of SUFFIX) if (re.test(p)) {
      if (/が\$|から\$|と\$|し\$|でしょう|ので|のに|か\$/.test(re.source)) { const inner = clean.replace(re, ""); if (inner && inner !== clean && /(ます|です|ません|ました|でした|た|う|ない)$/.test(bare(inner))) { const g = gloss(inner, i, l); if (g) return `${g}, ${why}`; } }
      for (const c of [clean.replace(re, ""), clean.replace(/(も|は|から|り|ら)$/, ""), clean.replace(/なければ$|なくても$/, "ない"), clean.replace(/で$/, ""), clean.replace(re, "") + "ます", clean.replace(re, "") + "い", clean.replace(/だ?と$/, "")]) { if (!c || c === clean) continue; const w = wordOf(c); if (w) return `${nm(w)}, ${why}`; } }
    for (const [re, to, why] of [[/く$/, "い", "the 〜く form: how it's done, or before なる and する"], [/くて$/, "い", "the 〜くて form: “and”, or “so”"], [/で$/, "", "with で: “and”, or “so”"], [/に$/, "", "with に"], [/さ[はを]$/, "い", "with 〜さ: “-ness”, a measurement"], [/て$/, "ます", "て-form"], [/(など|だけ|しか|ぐらい|でも|なら|までに|まで|より|も|は)(が|の|は|です)?$/, "", ""]]) if (re.test(p)) { const w = wordOf(clean.replace(re, to)); if (w) { const k = (p.match(/(など|だけ|しか|ぐらい|でも|なら|までに|まで|より|も|は)(が|の|は|です)?$/) || [])[1]; return `${nm(w)}, ${why || { "など": "with など: “and so on”", "だけ": "with だけ: “only”", "しか": "with しか and a negative: “only”", "ぐらい": "with ぐらい: “about”", "でも": "with でも: “or something”, or “even”", "なら": "with なら: “if it's …”", "まで": "with まで: “until”, “as far as”", "までに": "with までに: “by” a deadline", "より": "with より: “than”", "も": "with も: “also”, “even”, or “as much as”", "は": "with は: the topic, or “at least” after an amount" }[k]}`; } }
    return "";
  }
  // The whole answer as a small list. Returns "" when too little of it can be explained.
  function pieces(target, open) {
    const l = String(target).trim().replace(/、(?=\S)/g, "、 ").split(/\s+/); if (l.length < 2) return "";
    const g = l.map((p, i) => gloss(p, i, l)); if (g.filter(Boolean).length < Math.max(2, l.length * .7)) return "";
    return `<details class="why-d"${open ? " open" : ""}><summary>The answer, piece by piece</summary><dl>${l.map((p, i) => g[i] ? `<dt>${say({ jp: p.replace(/[。、]+$/, "") })}</dt><dd>${g[i]}</dd>` : "").join("")}</dl></details>`;
  }

  // Other answers that are just as right inside a sentence. Each group is interchangeable; a third item limits it to certain English.
  const SAME = [
    [["お茶[ちゃ]", "紅茶[こうちゃ]"], "お茶 usually means green or Japanese tea, and 紅茶 is black tea.", en => /\btea\b/i.test(en) && !/green|black|ceremony/i.test(en), "tea"],
    [["食[た]べ物[もの]", "料理[りょうり]"], "食べ物 is food in general, and 料理 is cooked dishes.", en => /\bfood\b/i.test(en), "food"],
    [["おもしろ", "楽[たの]し"], "楽しい is fun to do, and おもしろい is interesting or funny.", en => /\bfun\b/i.test(en), "fun"],
    [["私[わたし]", "僕[ぼく]", "わたくし"]], [["うち", "家[いえ]"], "うち is your own home, and 家 (いえ) is the building."], [["方[かた]", "人[ひと]"], "方 is the polite word for a person."], [["かばん", "バッグ"]], [["パソコン", "コンピューター"]], [["切符[きっぷ]", "チケット"]], [["試験[しけん]", "テスト"]],
    [["会社[かいしゃ]", "オフィス"], "", en => /office/i.test(en)], [["会社[かいしゃ]", "仕事[しごと]"], "会社 is the company or office, and 仕事 is the work itself.", en => /\bwork\b/i.test(en), "work"], [["友達[ともだち]", "友人[ゆうじん]"], "友人 is more formal."], [["妻[つま]", "家内[かない]"]], [["夫[おっと]", "主人[しゅじん]"]], [["だれ", "どなた"], "どなた is more polite."], [["どうして", "なぜ", "なんで"], "なぜ is more formal and なんで is casual."], [["どちら", "どっち"], "どっち is casual."],
    [["晩[ばん]ご飯[はん]", "夕飯[ゆうはん]", "夕[ゆう]ご飯[はん]"]], [["昼[ひる]ご飯[はん]", "ランチ", "お昼[ひる]ご飯[はん]"]], [["今晩[こんばん]", "今夜[こんや]"]], [["ゆうべ", "昨夜[さくや]"]], [["喫茶店[きっさてん]", "カフェ"]], [["本屋[ほんや]", "書店[しょてん]"]], [["お寺[てら]", "寺[てら]"]], [["店[みせ]", "お店[みせ]"]], [["トイレ", "お手洗[てあら]い"], "お手洗い is more polite."], [["車[くるま]", "自動車[じどうしゃ]"]], [["服[ふく]", "洋服[ようふく]"]], [["はし", "お箸[はし]"]], [["お酒[さけ]", "酒[さけ]"]], [["辞書[じしょ]", "辞典[じてん]"]], [["ドア", "戸[と]"]],
    [["少[すこ]し", "ちょっと"]], [["とても", "すごく"], "すごく is casual."], [["たくさん", "いっぱい"], "いっぱい is casual."], [["大切[たいせつ]", "大事[だいじ]"]], [["簡単[かんたん]", "易[やさ]しい"]], [["どのくらい", "どれくらい", "どのぐらい", "どれぐらい"]], [["いっしょに", "一緒[いっしょ]に"]], [["多分[たぶん]", "おそらく"]]
  ];
  const AFTER = /^(は|が|を|に|で|へ|と|も|の|や|から|まで|より|か|だけ|でも|など|な|です|でした|じゃ|では|ありません|ないです|なの|なのに|、|。|？)*$/;
  // The model answer rewritten towards what was said, using only swaps that are equally right, plus a note for each swap used.
  function adapt(said, target, en) {
    let ph = target.trim().split(/\s+/), notes = []; const sc = a => { const c = JP.check(said, a.join(" ")); return c.score - c.extra * .001; }; let best = sc(ph);
    const S = bare(said), H = hira(S), heard = x => { const b = bare(x); return S.includes(b) || H.includes(hira(b)) || H.includes(kana(x)); }; // only swap in something that was really said
    const attempt = (i, x, note, w) => { if (best > .9995 || !heard(w || x)) return; const a = ph.slice(); a[i] = x; const v = sc(a); if (v > best + 1e-6) { ph = a; best = v; notes.push({ soft: 1, t: note }); } };
    for (let i = 0; i < ph.length; i++) {
      const p = bare(ph[i]), end = (ph[i].match(/[。、？！]+$/) || [""])[0], raw = ph[i].slice(0, ph[i].length - end.length), prev = i ? bare(ph[i - 1]) : "", next = ph[i + 1] ? bare(ph[i + 1]) : "", used = ph[i];
      for (const [g, note, when, eng] of SAME) { if (when && !when(en || "")) continue;
        for (const a of g) { const k = bare(a), stem = k === "おもしろ" || k === "楽し"; if (!p.startsWith(k) || !(stem ? /^[ぁ-ん]*$/ : AFTER).test(p.slice(k.length))) continue;
          for (const b of g) if (b !== a && ph[i] === used) attempt(i, b + p.slice(k.length) + end, `${say({ jp: stem ? b + "い" : b })} is right here too${eng ? `, since the English only says “${eng}”` : ""}.${note ? " " + esc(note) : ""}`, b); } }
      const now = bare(ph[i]), base = ph[i].slice(0, ph[i].length - end.length), swap = (re, to, note) => { if (re.test(base)) attempt(i, base.replace(re, to) + end, note, to); };
      if (/へ$/.test(now)) swap(/へ$/, "に", `${q("に")} is right here too. へ points in a direction and に names the destination, but with 行く, 来る and 帰る you can use either.`);
      else if (/に$/.test(now) && /going to takes/.test(role("に", base.replace(/に$/, ""), ph.slice(i + 1)))) swap(/に$/, "へ", `${q("へ")} is right here too. With 行く, 来る and 帰る you can use either.`);
      if (/^会[わいうえおっ]/.test(next)) { if (/と$/.test(now)) swap(/と$/, "に", `${q("に")} is right here too: both 友達に会う and 友達と会う are fine.`); else if (/(友達|さん|人|先生|母|父)に$/.test(now)) swap(/に$/, "と", `${q("と")} is right here too: both 友達に会う and 友達と会う are fine.`); }
      if (/を$/.test(now) && /たい(です)?$/.test(next)) swap(/を$/, "が", `${q("が")} is right here too: with 〜たい you can use either を or が.`);
      const neg = `This is just another way to say the same negative.`;
      swap(/じゃありません/, "ではありません", neg + " では is more formal than じゃ."); swap(/じゃありません/, "じゃないです", neg); swap(/くないです/, "くありません", neg); swap(/くなかったです/, "くありませんでした", neg);
      if (/なければ$/.test(prev)) swap(/なりません/, "いけません", `〜なければ いけません means the same.`);
      if (/^一度/.test(now) && prev === "もう") swap(/^一度(\[[^\]]*\])?/, "一回[いっかい]", `もう 一回 means the same.`);
      if (/ぐらい/.test(now)) swap(/ぐらい/, "くらい", `くらい and ぐらい are the same.`);
    }
    return { target: ph.join(" "), notes };
  }
  function typed(said, target, o) {
    o = o || {}; said = trim(said); if (!said) return [];
    if (o.exact) return sentence(said, target, o).map(x => x.k && !x.soft && !x.ok ? x : x.ok ? `You have all the right words, but the recording has them in a different order.` : x.soft ? x.ex || x.t : x);
    target = target.replace(/、(?=\S)/g, "、 ");
    const tn = turned(said, target); if (tn) return tn;
    const a = adapt(said, target, o.en); let l = sentence(said, a.target, o); if (!l.length || l.every(x => x.ok || x.soft)) return l.concat(a.notes);
    // How the sentence is built comes first; slot-by-slot word swaps only help when the build is right.
    const b = build(said, a.target, o), ks = b.map(x => x.k), big = b.some(x => x.big && /^(q|dem|order)$/.test(x.k));
    const has1 = k => ks.includes(k), about = x => b.some(y => y.w && x.ph && (x.ph.startsWith(y.w) || (y.w.length === 1 && x.ph.includes(y.w))));
    l = l.filter(x => !(big && x.k === "word") && !(has1("end") && x.k === "end") && !(has1("count") && x.k === "word") && !(b.length && x.k === "far") && !((has1("adj") || has1("rel") || has1("form")) && x.k === "add") && !about(x) && !(has1("order") && x.k === "order") && !(has1("q") && /Question words take/.test(x.t))
      && !(has1("exist") && /^(いま|あり)/.test(x.ph || "")) && !(has1("cond") && (x.k === "word" || x.k === "form")) && !(has1("pattern") && (x.k === "end" || (x.k === "miss" && /^(こと|なり|いけ|いい|くださ|しま|おき|い[まる]|くれ|もら|あげ|かも|しれ|思|ほう|いただ)/.test(x.ph || "")))));
    const all = b.concat(l), out = all.filter(x => !x.soft).slice(0, 4);
    if (o.p && o.p.f && (l.some(x => x.k === "form" || x.k === "end") || has1("pattern"))) out.push({ k: "pat", t: `How to make ${say({ jp: o.p.t })}: ${say({ jp: o.p.f.length < 110 ? o.p.f.replace(/ ; /g, "; ") : o.p.f.split(" ; ")[0] })}.` });
    return out.concat(all.filter(x => x.soft), a.notes).slice(0, 6);
  }
  // What separates two particles that are easy to mix up: said + needed.
  const PAIR = { "がは": "が would single it out as new information: “X is the one that …”.", "はが": "は would make it the topic you're talking about, not what the verb or adjective points to.", "にで": "に is for where something is or where it's going, not where an action happens.", "でに": "で is for where an action happens. に is for where something is, or where it ends up.", "をが": "を is only for something an action is done to.", "がを": "が would make it the one doing the action.", "をに": "を would make it the thing the action is done to.", "にを": "に would make it a target or a destination.", "とや": "と gives a complete list. や means there are others too.", "やと": "や means there are others too. と gives the complete list.", "までまでに": "まで means the action continues until then. までに is a deadline.", "までにまで": "までに is a deadline. まで means the action continues until then.", "はを": "は would make it the topic, or contrast it with something else.", "をは": "を would make it the thing the verb acts on.", "へで": "へ is only for a direction of movement.", "でへ": "で is for where an action happens, not where you're heading.", "をへ": "を is for what the verb acts on. A destination takes へ or に.", "のな": "の links nouns.", "とに": "と would mean doing it together with them.", "はに": "は alone doesn't show that it's a place, time or target.", "にと": "に would make them the target, not your companion." };
  function sentence(said, target, o) {
    const c = JP.check(said, target), out = [], put = (k, t) => out.push({ k, t }), R = c.norm, ps = []; if (c.score > .999 && !c.extra) return [];
    // group the units into the phrases written between spaces, with what was heard in each phrase's place
    let cur = { u: [], t: "" }; const src = target.trim().split(/\s+/), raw = [];
    c.units.forEach((u, i) => { if (/^\s+$/.test(u.t)) { if (cur.u.length) raw.push(cur); cur = { u: [] }; } else if (!u.punct) cur.u.push(i); }); if (cur.u.length) raw.push(cur);
    let pos = 0; raw.forEach((p, k) => { const last = [...p.u].reverse().find(i => c.at[i]), end = k === raw.length - 1 ? R.length : last !== undefined ? c.at[last][1] : pos; p.src = src[k] || ""; p.heard = R.slice(pos, Math.max(pos, end)); pos = Math.max(pos, end); p.miss = p.u.filter(i => c.marks[i] === "miss"); ps.push(p); });
    const all = JP.normRec(said), spot = ps.map(p => { const x = all.indexOf(JP.normRec(bare(p.src))); return x < 0 ? all.indexOf(kana(p.src)) : x; }), sorted = ps.length > 2 && spot.some((x, k) => k && x < spot[k - 1]) && c.score < .999 && ps.every(p => { const x = JP.normRec(bare(p.src)), y = kana(p.src); return all.includes(x) || all.includes(y); }) && Math.abs(all.length - ps.reduce((n, p) => n + JP.normRec(bare(p.src)).length, 0)) <= 2;
    if (sorted) { const lastP = ps[ps.length - 1], endsRight = all.endsWith(JP.normRec(bare(lastP.src))) || all.endsWith(kana(lastP.src)), free = endsRight && !ps.slice(0, -1).some(p => !(/(は|が|を|に|で|へ|も|から|まで|より)$/.test(bare(p.src)) || /(友達|人|さん|母|父|家族|子ども|だれ|誰|彼|彼女|先生)と$/.test(bare(p.src))) && !/(時|日|月|年|朝|晩|夜|昨日|今日|明日|きのう|あした|きょう|毎.)$/.test(bare(p.src)));
      return [free ? { ok: 1, t: `All the words are right. Japanese lets you move the parts before the verb, so your order is fine too.` } : { k: "order", t: endsRight && /より/.test(bare(target)) ? `The two things being compared are the wrong way round. In ${q("AはBより…")}, A is the one that is “more”. The order is ${say({ jp: target })}` : endsRight ? `You have all the right words, but in a different order. A describing word or の phrase has to come straight before the noun it describes. The order is ${say({ jp: target })}` : `You have all the right words, but the verb or です part has to come last in Japanese. The order is ${say({ jp: target })}` }]; }
    // the ending of the sentence
    const kS = hira(said).replace(/[\s。、！？!?]/g, ""), eS = endOf(kS), eT = endOf(kana(target)); let endSaid = false;
    if (eT && (!eS || eS[0] !== eT[0]) && ps.length && ps[ps.length - 1].miss.length) { endSaid = true; const en = o.en ? ` The English is “${esc(String(o.en).replace(/[.。]$/, ""))}”.` : "";
      if (eS) put("end", `You ended with ${q("〜" + eS[0])}, which is ${esc(eS[1])}. This needs ${q("〜" + eT[0])}, ${esc(eT[1])}.${/^(でした|じゃ|では)/.test(eS[0]) && /^(かった|くな)/.test(eT[0]) ? " It's an い-adjective, so the い itself changes: 〜かったです, 〜くないです, 〜くなかったです." : /^(かった|くな)/.test(eS[0]) && /^(でした|じゃ|では)/.test(eT[0]) ? " It's a な-adjective or a noun, so です changes, not the word." : ""}${en}`); else put("end", `The ending should be ${q("〜" + eT[0])}, ${esc(eT[1])}.${en}`); }
    let ph = ""; const put0 = out.push.bind(out); out.push = x => put0(typeof x === "object" ? Object.assign({ ph }, x) : x);
    ps.forEach((p, k) => { ph = bare(p.src);
      if (!p.miss.length) return; const isLast = k === ps.length - 1, tail = tailOf(p.src), body = tail ? bare(p.src).slice(0, -tail.length) : bare(p.src), rest = ps.slice(k + 1).map(x => x.src);
      const stem = p.src.replace(/[。、？！]+$/, "").replace(new RegExp(tail + "$"), ""), tu = tail ? p.u.slice(-tail.length) : [], tMiss = tu.some(i => c.marks[i] === "miss"), h = p.heard, bMiss = p.miss.some(i => !tu.includes(i)) && !(tail && h && [JP.normRec(body), kana(stem)].includes(h.replace(PTAIL, "")));
      if (!h) { if (/^(私|わたし)/.test(bare(p.src)) && tail === "は") { out.push({ soft: 1, t: `Leaving out ${q("私は")} is natural when it's clear you mean yourself.`, ex: `The recording also has ${q("私は")} at the start.` }); return; } if (body.length > 1 && all.includes(JP.normRec(body))) { put("word", `${say({ jp: p.src.replace(/[。、]/g, "") })} is in a different place in the answer. A word that describes a noun goes before it; one that ends the sentence goes last.`); return; } const gl = gloss(p.src, k, src); put("miss", `You left out ${say({ jp: p.src.replace(/[。、]/g, "") })}${gl ? `: ${gl}` : ""}${/[.]$/.test(gl) ? "" : "."}`); return; }
      if (tMiss && !bMiss) { const g = (h.match(PTAIL) || [""])[0], got = g && h.length > g.length ? g : ""; const why = role(tail, stem, rest); if (!got && tail === "は" && /^(昨日|今日|明日|今朝|今晩|来週|先週|週末|きのう|きょう|あした|夜|朝|日曜日)$/.test(body)) { out.push({ soft: 1, t: `Leaving out ${q("は")} after ${q(body)} is fine. Adding it sets the time as the topic.`, ex: `The recording also has ${q("は")} after ${q(body)}.` }); return; } put("part", got && got !== tail ? `${q(got)} → ${q(tail)}: ${why}${why.includes(`${got} is `) || why.includes(`${got} means`) ? "" : PAIR[got + tail] ? ` ${PAIR[got + tail]}` : PMEAN[got] && !why.includes(`${got} is only`) && !why.includes(`not ${got}`) ? ` ${PMEAN[got]}.` : ""}` : `You left out ${q(tail)} after ${say({ jp: stem })}. ${why}`); return; }
      const hb = tail && h.endsWith(tail) ? h.slice(0, -tail.length) : h.replace(PTAIL, m => tail ? "" : m), t = look(stem) || look(body) || look(stem.replace(/から$|も$|は$|り$|ら$/, "")) || look(stem.replace(/なければ$|なくても$|なくて$/, "ない")) || look(stem.replace(/んです(が|か)?$|と$|とき$/, "")), vf = t && t.v ? [["dict", t.v[0]], ...Object.entries(t.v[3])].find(([f, s]) => f !== t.f && [hb, h].some(x => x && right(0, x, s))) : null, w = vf ? { jp: vf[1], en: t.en, v: t.v, f: vf[0] } : look(hb) || look(h);
      if (w && t && w.v && t.v && w.v === t.v) { if (!(isLast && endSaid)) { put("form", `${say({ jp: w.v[0] })} is the right verb, but you used the ${esc(w.f && w.f !== "dict" ? FNAME(w.f) : "dictionary form")}. This needs the ${esc(t.f ? FNAME(t.f) : "dictionary form")}, ${say({ jp: stem })}.${t.f ? " " + rule(t.v, t.f) : ""}`); } return; }
      if (w && bare(w.jp) !== bare(stem)) { const n = t ? near(w.v ? w.v[0] : w.jp, t.v ? t.v[0] : t.jp) : ""; const k1 = /^[一-鿿]/.test(bare(stem)) && bare(stem)[0]; put(isLast && k1 && k1 === bare(w.jp)[0] && w.v && !n ? "form" : "word", n ? `You said ${say(w)}. ${n}` : isLast && k1 && k1 === bare(w.jp)[0] && w.v ? `Right verb, wrong form: you said ${say(w)}, but this needs ${say({ jp: stem })}${/られ|[わかがさたなばまら]れ/.test(bare(stem)) && !/られ/.test(bare(w.jp)) ? (o.p && /assive/.test(o.p.t) ? ", the passive form" : ", the passive or “can” form") : ""}.` : `You said ${say(w)}, “${first(w.en)}”. The answer has ${say({ jp: stem })}${t ? `, “${first(t.en)}”` : ""}.`); if (tMiss && tail && !h.endsWith(tail)) put("part", `It also needs ${q(tail)}: ${role(tail, stem, rest)}`); return; }
      if (isLast && endSaid && (c.marks[p.u[0]] !== "miss" || (t && t.v))) return;
      const s = sound(hb, kana(stem)); if (s) { put("sound", s); return; }
      if (t && t.v && t.f && ["te", "ppast", "plneg", "ppneg", "pot", "vol", "ba", "pas", "cau", "imp"].includes(t.f)) { put("form", `Check the verb form: ${rule(t.v, t.f)}${/なければ$/.test(stem) ? ` Then ${q("〜ない")} becomes ${q("〜なければ")}.` : /なくても$/.test(stem) ? ` Then ${q("〜ない")} becomes ${q("〜なくても")}.` : /(から|も|ら|り)$/.test(stem) && !right(0, bare(stem), t.v[3][t.f]) ? ` Then add ${q(bare(stem).slice(bare(t.v[3][t.f]).length))}.` : ""}`); return; }
      if (!(isLast && endSaid)) { const gl = gloss(p.src, k, src); put("word", `You said ${q(h)} where the answer has ${say({ jp: p.src.replace(/[。、]/g, "") })}${gl ? `: ${gl}` : ""}${/[.]$/.test(gl) ? "" : "."}`); }
    });
    if (!out.length && c.extra) { // something added that isn't in the answer
      const add = []; let i0 = 0; c.units.forEach((u, i) => { const a = c.at[i]; if (!a || u.punct) return; if (a[0] > i0) add.push([R.slice(i0, a[0]), i]); i0 = Math.max(i0, a[1]); }); if (i0 < R.length) add.push([R.slice(i0), -1]);
      add.slice(0, 2).forEach(([x, i]) => { const pi = i < 0 ? ps.length - 1 : ps.findIndex(p => p.u.includes(i)), prev = pi > 0 ? bare(ps[pi - 1].src) : ""; if (x === "に" && /(朝|夜|晩|昼)$/.test(prev)) out.push({ soft: 1, t: `${q("に")} after ${q(prev)} is possible, but it's usually left out.`, ex: `You added ${q("に")} after ${q(prev)}. The recording doesn't have it.` }); else if (/^(に|は|を|が|で|へ|と|も|の)$/.test(x)) put("add", x === "に" && /(昨日|きのう|今日|きょう|明日|あした|毎.|朝|夜|晩|今|先週|来週|去年|来年|今年|いつも|今朝|今晩|毎日|毎朝|毎晩|毎週)$/.test(prev) ? `You added ${q("に")} after ${q(prev)}. Words like きのう, 毎日 and 来週 don't take に. Only clock times, dates and days do.` : x === "の" ? `You added ${q("の")}. The の only goes between two nouns, not after an adjective or verb.` : `You added ${q(x)}, which isn't needed here.`); else if (/^(です|だ)$/.test(x)) put("add", `${q(x)} isn't needed after a verb or on top of the ending you already have.`); else put("add", `You added ${q(x)}, which isn't in the answer.`); }); }
    if (c.score < .35 && ps.length > 2 && !o.p && !o.pat) return [];
    if (c.score < .35 && ps.length > 2) return [{ k: "far", t: `Your sentence is quite different from this answer.${o.pat ? ` Build it on ${say({ jp: o.pat })}, one part at a time, and finish with ${say({ jp: src[src.length - 1].replace(/。$/, "") })}.` : o.p ? ` Build it around ${say({ jp: o.p.t })}: ${esc(JP.plain(o.p.f).split(";")[0])}.` : ""}` }].concat(out.filter(x => x.k === "part").slice(0, 1));
    return out.filter(x => !x.soft).concat(out.filter(x => x.soft)).slice(0, 4);
  }

  // ---------- readings and test options ----------
  function reading(said, target, en) {
    said = trim(said); const r = kana(target), s = hira(said), w = look(s), p = JP.plain(target).trim();
    const so = sound(s, r); if (so) return [so]; const real = /^[ぁ-ゖー]+$/.test(s) && JP.check(p, s), out = [];
    if (real && real.score > .999 && !real.extra) out.push(`${q(said)} uses real readings of ${p.replace(/[^一-鿿々]/g, "").length > 1 ? "these kanji" : "this kanji"}, but the word ${q(p)}${en ? ` (“${esc(en)}”)` : ""} is read ${q(r)}. Readings belong to words, so learn the whole word.`);
    else { if (w && bare(w.jp) !== bare(target)) out.push(`${q(said)} is ${say(w)}, “${first(w.en)}”.`); out.push(`${q(p)}${en ? ` (“${esc(en)}”)` : ""} is read ${q(r)}.`); }
    return out;
  }
  const kmean = c => { const k = (A.N5.kanji || []).find(k => k[0] === c); return k ? k[1] : ""; };
  // For test questions: d is what the question maker stored, pick is the option chosen.
  function choice(d, pick) {
    if (!d) return [];
    if (d.t === "read") return reading(pick, d.w, d.en || (look(JP.plain(d.w)) || {}).en);
    if (d.t === "kanji") { const a = [...JP.plain(d.w)], b = [...pick], i = a.findIndex((c, n) => c !== b[n]), x = kmean(b[i] || ""), y = kmean(a[i] || ""); return [`${say({ jp: d.w })} is “${esc(d.en)}”. ${b[i] ? `${q(b[i])}${x ? ` means “${esc(x)}”` : " is a different kanji"}, and ${q(a[i])}${y ? ` means “${esc(y)}”` : " is the one in this word"}.` : ""}`]; }
    if (d.t === "mean") { const w = (A.N5.words || []).find(w => w[1] === pick); return [`${say({ jp: d.w })} means “${esc(d.en)}”.${w ? ` “${esc(pick)}” is ${say({ jp: w[0] })}.` : ""}${w && near(w[0], d.w) ? " " + near(w[0], d.w) : ""}`]; }
    if (d.t === "part") return [`${q(d.pt)}: ${role(d.pt, d.noun, d.rest)}${pick && pick !== d.pt && PMEAN[pick] ? ` You picked ${q(pick)}: ${PMEAN[pick]}.` : ""}`];
    if (d.t === "star") return [`The full sentence is ${say({ jp: d.s })} “${esc(d.en)}” Work backwards: the verb comes last, and each describing part goes straight before what it describes.`];
    if (d.t === "heard") { const e = (A.G || []).flatMap(p => p.ex).find(x => x[1] === pick); return [e && pick !== d.en ? `“${esc(pick)}” would be ${say({ jp: e[0] })}` : ""].filter(Boolean); }
    return [];
  }

  // ---------- showing it ----------
  const text = x => typeof x === "string" ? x : x.t;
  function html(list, o) {
    o = o || {}; const more = o.target && (list || []).some(x => x && !x.ok && !x.soft) ? pieces(o.target, o.open) : ""; const l = (list || []).filter(Boolean), ai = !window.APP_STANDALONE && window.CONVO && CONVO.askWhy && o.ask;
    if (!l.length && !ai) return "";
    return `<div class="why">${l.length ? `<b class="why-h">${esc(o.h || "Why")}</b>${l.length > 1 ? `<ul>${l.map(x => `<li>${text(x)}</li>`).join("")}</ul>` : `<p>${text(l[0])}</p>`}` : ""}${more}${ai ? `<button class="lx-play" data-askwhy>Ask Claude why</button><div class="why-ai" role="status"></div>` : ""}</div>`;
  }
  // Wires the Ask Claude button. a = {target, said, en, task}; onOK runs if Claude says the answer is fine.
  function wire(root, a, onOK) {
    const b = root && root.querySelector("[data-askwhy]"); if (!b) return;
    b.onclick = () => { b.disabled = true; const o = b.nextElementSibling; o.innerHTML = `<p class="note">Claude is looking at it…</p>`;
      CONVO.askWhy(a).then(r => { if (!r) { o.innerHTML = `<p class="note">Claude isn't available right now.</p>`; b.disabled = false; return; } b.hidden = true; o.innerHTML = `<p><b>${r.ok ? "Claude: your answer is fine." : "Claude:"}</b> ${esc(r.why)}</p>${r.says ? `<p><b>What yours says:</b> ${esc(r.says)}</p>` : ""}${r.points && r.points.length ? `<ol class="why-steps">${r.points.map(x => `<li>${esc(x)}</li>`).join("")}</ol>` : ""}${r.better ? "<p><b>Your sentence, fixed:</b></p>" : ""}${r.better ? `<p lang="ja">${ruby(r.better)}</p>` : ""}${r.tip ? `<p><b>Next time:</b> ${esc(r.tip)}</p>` : ""}${r.ok && onOK ? `<button class="lx-play" data-okwhy>Count it as right</button>` : ""}`; const k = o.querySelector("[data-okwhy]"); if (k) k.onclick = () => { onOK(); k.textContent = "Now tap Got it"; k.disabled = true; }; })
        .catch(() => { o.innerHTML = `<p class="note">Claude couldn't check this one. Try again in a minute.</p>`; b.disabled = false; }); };
  }
  document.head.insertAdjacentHTML("beforeend", `<style id="why-css">.why{margin:10px 0 2px;padding:10px 12px;border-left:4px solid var(--shu);background:var(--panel);border-radius:0 10px 10px 0;font-size:15.5px;line-height:1.55;max-width:62ch}.why-d{margin-top:10px}.why-d summary{font-weight:700;font-size:14px;cursor:pointer;min-height:32px;display:flex;align-items:center;gap:6px;list-style:none}.why-d summary::-webkit-details-marker{display:none}.why-d summary::before{content:"▸";color:var(--shu)}.why-d[open] summary::before{content:"▾"}.why-d dl{margin:4px 0 0;display:grid;gap:8px}.why-d dt{font-weight:700;font-size:17px}.why-d dd{margin:-6px 0 0;color:var(--mute);font-size:14.5px}.why-steps{margin:8px 0 0;padding-left:18px;display:grid;gap:8px}.whyw,.why{grid-column:1/-1}.whyw{width:100%}.whyw .why{max-width:none}.why.good{border-left-color:var(--ok)}.why-h{display:block;font-size:14px;margin-bottom:2px}.why p{margin:0}.why ul{margin:2px 0 0;padding-left:18px;display:grid;gap:6px}.why [lang=ja]{font-family:var(--jp)}.why .lx-play{margin:8px 0 0}.why-ai p{margin:8px 0 0}.lx-fb .why{background:var(--bg)}.qfb .why{background:var(--bg)}</style>`);
  window.EXPLAIN = { word, verb, typed, reading, choice, html, wire, near, sound, pieces, _build: build, _alt: ALT, _role: role, _gloss: gloss };
})();
