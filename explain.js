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
  const FNAME = f => f === "potneg" ? "negative potential (can't …)" : (X().FL[f] || f);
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
  const ENDS = [["ませんでしたか", "polite past negative question"], ["ませんでした", "polite past negative (“didn't”)"], ["ましょうか", "an offer (“shall I?”)"], ["ましょう", "“let's”"], ["ませんか", "an invitation (“won't you?”)"], ["ましたか", "a polite question about the past"], ["ますか", "a polite question"], ["ないでください", "“please don't”"], ["てください", "“please do”"], ["でください", "“please do”"], ["ました", "polite past"], ["ません", "polite negative"], ["ます", "polite present or future"], ["じゃありませんでした", "past negative (“wasn't”)"], ["ではありませんでした", "past negative (“wasn't”)"], ["じゃありません", "negative (“isn't”)"], ["ではありません", "negative (“isn't”)"], ["くなかったです", "past negative (“wasn't”)"], ["くないです", "negative (“isn't”)"], ["たかったです", "“wanted to”"], ["たくないです", "“don't want to”"], ["たくありません", "“don't want to”"], ["たくなかったです", "“didn't want to”"], ["たいですか", "“do you want to?”"], ["たいです", "“want to”"], ["かったです", "past (“was”)"], ["でしたか", "a question about the past"], ["ですか", "a question"], ["でした", "past (“was”)"], ["でしょう", "“probably”"], ["んです", "giving an explanation"], ["です", "polite present (“is”)"], ["なかった", "plain past negative"], ["ない", "plain negative"]];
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
  const formOf = t => { const w = String(t).split(/\s+/).map(x => look(lone0(x))).find(w => w && w.v && w.f && !/^(masu|past|neg|pneg)$/.test(w.f)); return w ? w.f : "dict"; }, lone0 = x => x.replace(/[。、？！]+$/, "");
  function build(said, target, o) {
    const S = bare(said), T = bare(target), out = [], tq = say({ jp: target }), add = (k, t, big, w) => out.push({ k, t, big, w, tag: k === "end" ? /い-adjective|な-adjective/.test(t) ? "g:adj" : "e:" + endClass(kana(T).slice(-7)) : k === "form" ? "f:" + formOf(target) : undefined });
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
  const TE = [[/^ください(ませんか)?$/, "after a て-form: “please …”"], [/^くださ(い|る)/, "after a て-form: a superior does it for me"], [/^い(ます|る|ました|ません|て|た(?!だ)|な)/, "after a て-form: happening now, a habit, or a state that lasts"], [/^あり(ます|ました)/, "after a て-form: left that way on purpose"], [/^お(き|い)/, "after a て-form: do it in advance, or leave it as it is"], [/^しま(い|っ|う|お)/, "after a て-form: completely done, or done by mistake"], [/^み(ます|たい|ても|た|て|る|よう)/, "after a て-form: try it and see"], [/^(来|きて|きた|きま|くる)/, "after a て-form: go and do it, then come back, or “start to”"], [/^あげ/, "after a て-form: do it for someone"], [/^くれ/, "after a て-form: someone does it for me"], [/^もらえませんか/, "after a て-form: “could you … for me?”"], [/^くれませんか|^くれますか|^くれる$/, "after a て-form: “could you …?”, or someone doing it for me"], [/^もら/, "after a て-form: have someone do it for me"], [/^いただけませんか/, "after a て-form: “could you please …?”"], [/^いただ/, "after a て-form: have a superior do it for me"]];
  const MORE = [["なんですか", "asking for an explanation (“is it that …?”)"], ["なんですが", "explaining, before a “but” or a request"], ["なんです", "explaining (“you see, it's …”)"], ["んですが", "explaining, before a “but” or a request"], ["んですか", "asking for an explanation"], ["ですが", "“is”, with が: “but”"], ["ですから", "“is”, with から: “because”"], ["だけなんです", "with だけ: “only”, explaining"], ["だけで", "with だけ: “only”"], ["だけ", "with だけ: “only”"], ["だけは", "with だけ: “only that one”"], ["でしたが", "“was”, with が: “but”"], ["みたいでしょう", "“looks like …, don't you think?”"], ["だ", "plain “is”"], ["だと", "“if it's …”, or quoting “it's …”"], ["かな", "“I wonder if it's …”"], ["とか", "“… and things like that”"], ["か", "“… or”"], ["でも", "“even with …”, “… or something”"], ["で", "with で: “with”, “by”, “at”, or joining to what follows"], ["だけど", "“is, but”"], ["たいんですが", "“want to”, explaining, before a “but” or a request"], ["たいんです", "“want to”, explaining"], ["たいんですか", "“want to?”, asking for an explanation"], ["たいから", "“want to”, with から: “because”"], ["たいですから", "“want to”, with から: “because”"], ["たいと", "“want to”, with と before 思う"], ["たい", "“want to”"], ["たかったんですが", "“wanted to”, explaining, before a “but”"], ["たかったんです", "“wanted to”, explaining"], ["たかったですか", "“did you want to?”"], ["ましたから", "polite past, with から: “because”"], ["ますから", "polite, with から: “because”"], ["ましょうか", "an offer (“shall I?”)"], ["なくて", "“not …, so” or “not … and”"], ["ない", "plain negative"], ["なかった", "plain past negative"]];
  const EXTRA = { "かばん": "bag", "お国": "country (polite)", "会社員": "company employee", "受付": "reception desk", "会議室": "meeting room", "中国語": "Chinese (language)", "箱": "box", "馬": "horse", "髪": "hair", "麦": "barley", "食事": "meal", "資料": "documents", "部下": "someone who works under you", "柔道": "judo", "野球": "baseball", "最近": "recently", "昔": "long ago", "新幹線": "bullet train", "市役所": "city office", "説明書": "instructions, manual", "日本料理": "Japanese food", "イタリア料理": "Italian food", "温泉": "hot spring", "修理": "repair", "国際会議": "international conference", "冬休み": "winter holidays", "昼休み": "lunch break", "週末": "weekend", "生活": "life, daily living", "物価": "prices, cost of living", "操作": "operating (a machine)", "電話番号": "phone number", "ワイン": "wine", "マラソン": "marathon", "チョコレート": "chocolate", "レポート": "report", "ジョギング": "jogging", "サラダ": "salad", "メモ": "note", "パスポート": "passport", "クリスマスカード": "Christmas card", "マーク": "sign, symbol", "ローマ字": "roman letters", "ひらがな": "hiragana", "はさみ": "scissors", "のど": "throat", "お花見": "cherry-blossom viewing", "一度": "once, one time", "もう一度": "once more", "元": "original (place)", "シャープペンシル": "mechanical pencil", "変": "strange", "必要": "necessary", "たった今": "just now", "今日中": "by the end of today", "どうぞ": "please, go ahead", "ほど": "the more …; to the extent that", "京都": "Kyoto", "大阪": "Osaka", "奈良": "Nara", "神戸": "Kobe", "沖縄": "Okinawa", "白馬": "Hakuba", "北海道": "Hokkaido", "東京": "Tokyo", "富士山": "Mt Fuji", "アメリカ": "America", "イタリア": "Italy", "ドイツ": "Germany", "フランス": "France", "ブラジル": "Brazil", "アメリカ人": "American (person)", "さくら大学": "Sakura University", "紫式部": "Murasaki Shikibu (a writer)", "どのくらい": "how long, how much", "雨": "rain", "場合": "in the case of", "自由": "free, freely", "ミラー": "Miller", "貯金": "savings", "お部屋": "room (polite)", "ご説明": "explanation (humble)", "ご注意": "take care, be careful" };
  Object.assign(EXTRA, { "十分": "enough", "温かい": "warm", "古い": "old", "説明": "explanation", "そば": "nearby", "小学校": "primary school", "ラーメン": "ramen", "おすし": "sushi", "寿司": "sushi", "うち": "home, my place", "ご家族": "your family (polite)", "家族": "family", "ご主人": "your husband (polite)", "送別会": "farewell party", "レインコート": "raincoat", "牛乳": "milk", "帽子": "hat", "ご注文": "your order (polite)", "サンドイッチ": "sandwich", "アルバイト": "part-time job", "セール": "sale", "ピクニック": "picnic", "市民病院": "city hospital", "消しゴム": "eraser", "席": "seat", "すき焼き": "sukiyaki (beef hot pot)", "鍋": "hot pot, pan", "お鍋": "hot pot, pan", "改札": "ticket gate", "桜": "cherry blossom", "結婚式": "wedding", "派手": "showy, loud", "お葬式": "funeral", "葬式": "funeral", "聴解": "listening comprehension", "平日": "weekday", "水泳": "swimming", "水泳教室": "swimming class", "結局": "in the end", "喉": "throat", "タクシー乗り場": "taxi rank", "本当": "true, really", "楽しみ": "something to look forward to", "横浜": "Yokohama", "新宿": "Shinjuku", "すてき": "lovely, nice", "スープ": "soup", "携帯": "mobile phone", "スマホ": "smartphone", "人気": "popularity", "いちご": "strawberry", "ハンバーガー": "hamburger", "コーラ": "cola", "オレンジジュース": "orange juice", "折りたたみ": "folding, foldable", "ポスト": "postbox", "プロジェクター": "projector", "生け花": "flower arranging", "家庭料理": "home cooking", "市役所前": "City Hall (bus stop)", "バス停": "bus stop", "誕生日": "birthday", "コーヒーカップ": "coffee cup", "急行": "express train", "さくら歯科": "Sakura Dental Clinic", "バーベキュー": "barbecue", "お肉": "meat", "肉": "meat", "デザート": "dessert", "電池": "battery", "リモコン": "remote control", "現金": "cash", "ハイキング": "hiking", "京都旅行": "trip to Kyoto", "旅館": "Japanese-style inn", "アニメ": "anime", "日本人": "Japanese person", "奥": "the back, inner part", "発表": "presentation", "心配": "worried, worry", "ボランティア": "volunteer work", "仕事": "work, job", "メール": "email", "インターネット": "internet", "餃子": "gyoza, dumplings", "寮": "dormitory", "納豆": "natto (fermented beans)", "刺身": "sashimi", "梅干し": "pickled plum", "天ぷら": "tempura", "窓側": "window side", "通路側": "aisle side", "運動会": "sports day", "トラック": "truck", "売り切れ": "sold out", "茶色": "brown", "社員食堂": "staff canteen", "残り": "the rest, what's left", "ウーロン茶": "oolong tea", "工事": "construction work", "電球": "light bulb", "エアコン": "air conditioner", "専門": "specialist, speciality", "テーマ": "theme, topic", "裏": "the back, behind", "扇子": "folding fan", "関係": "connection, relevance", "忘れ物": "something left behind", "手袋": "gloves", "ゲーム": "game", "雪だるま": "snowman", "おととし": "the year before last", "ジム": "gym", "出": "appearance", "書類": "documents, paperwork", "店長": "shop manager", "出身": "where you're from", "高学年": "upper years of primary school", "連休": "long weekend, run of holidays", "ドラマ": "TV drama", "本": "book", "そちら": "there, your side (polite)", "有名": "famous", "今日": "today", "普通": "normal, ordinary", "だめ": "no good, not allowed", "嫌い": "disliked", "好き": "liked", "お店": "shop", "仕事中": "at work", "不便": "inconvenient", "大変": "tough, hard", "クッキー": "cookie", "人": "person", "僕たち": "we", "私たち": "we, us", "ぼく": "I (male, casual)", "僕": "I (male, casual)", "お一人": "one person (polite)", "そんな": "that kind of", "リビング": "living room"});
  // Set phrases, with what they mean in conversation.
  const SAID = { "そばは": "“soba (buckwheat noodles)” + は", "そばに": "“soba (buckwheat noodles)” + に; そばに します: “I'll have the soba”", "いっぱいで": "“full”, with で: “so”",  "20分のに": "“the 20-past one” + に", "日の": "“sun” + の; 日の 出 is the sunrise", "出を": "日の 出: “sunrise” + を", "どこにも": "“nowhere”, with a negative", "天気なのに": "“even though the weather is …”", "なくて": "“there isn't …, so” or “not having …”", "好きな": "“favourite”, “that I like” + な, before a noun", "9時ぐらいまで": "“until around 9 o'clock”",  "楽しみなのは": "“what I'm looking forward to” + は", "好きなのは": "“the one I like” + は", "時計のも": "“the clock's one too”", "多いのは": "“what there's a lot of” + は", "よかったのは": "“what was good” + は", "コピーの": "“copying” + の, linking it to the next noun", "あるかもしれませんから": "“because there might be …”", "買ったんだった": "“that's right, I bought …” (remembering)", "牛乳だけだね": "“just the milk, then”", "寝坊したんじゃ": "“that I overslept”, before a negative: “it's not that I overslept”", "広くなくても": "“even if it isn't spacious”", "多くなったので": "“because there's been more of it”", "あるんだけど": "“there are …, so…” (casual)", "いつもと": "“as always”, before 同じ (the same) or 違う (different)", "あ": "“oh”, “ah”", "え": "“huh?”, “what?”", "えっ": "“what?!”, surprise", "うーん": "“hmm…”", "へえ": "“wow, really?”", "ああ": "“ah”, “oh”", "ね": "“right?”, “you know”", "そう": "“so”, “that's right”", "そうね": "“yeah”, “that's right”", "そうですか": "“I see”, or “is that so?”", "そうですね": "“let me see”, or “that's right”", "そうでした": "“that's right, I remember now”", "そうでしたね": "“that's right, it was”", "そうだった": "“that's right, I forgot”", "そうだったんですか": "“oh, so that's what happened”", "実は": "“actually”, “the truth is”", "いいよ": "“sure”, “OK” (casual)", "どうしたの": "“what's wrong?”, “what happened?” (casual)", "どうしたんですか": "“what happened?”, “what's wrong?”", "どうなった": "“how did it turn out?” (casual)", "やっぱり": "“after all”, “as I thought”", "もしもし": "“hello” (on the phone)", "お大事に": "“take care”, “get well soon”", "おめでとうございます": "“congratulations”", "申し訳ありません": "“I'm very sorry” (very polite)", "お願い": "“please” (casual)", "お願いします": "“please”", "お願いできますか": "“could I ask you to?” (polite)", "お願いしたいんですが": "“I'd like to ask for…” (polite)", "よかったね": "“that's great!”, “good for you” (casual)", "よろしいですか": "“is that all right?” (very polite)", "お借りします": "“I'll borrow it” (humble)", "お持ちします": "“I'll bring it” (humble)", "お持ち帰りですか": "“is that to take away?”", "ございます": "“there is”, “we have” (very polite)", "ずっと": "“the whole time”, “by far”", "ただ": "“however”, or “free of charge”", "まず": "“first of all”", "はじめ": "“the beginning”", "はじめは": "“at first” + は", "そんなに": "“that much”, “not so…” with a negative", "多分": "“probably”", "遅くまで": "“until late”", "一日中": "“all day long”", "お一人で": "“by yourself”, “alone” (polite)", "いやだ": "“I don't like it”, “no way” (casual)", "誰か": "“someone”", "だれか": "“someone”", "何か": "“something”", "どこか": "“somewhere”", "どこかに": "“somewhere” + に", "どこかへ": "“(to) somewhere” + へ", "何でも": "“anything”", "いつか": "“some day”", "何も": "“nothing”, with a negative", "どこも": "“nowhere” with a negative, or “everywhere”", "それで": "“so”, “and then”", "それに": "“besides”, “on top of that”", "それが": "“well, actually…”, or “that” + が", "ところが": "“but”, “however”", "これで": "“with this”, “so”", "ほかに": "“besides”, “anything else”", "先に": "“first”, “ahead of others”", "ありがとう": "“thank you” (casual)", "うん": "“yeah” (casual)", "ごめん": "“sorry” (casual)", "いらっしゃいませ": "“welcome” (said in shops)", "どうぞ": "“please”, “here you are”, “go ahead”", "まだです": "“not yet”", "これからです": "“not yet, I'm about to”", "いかがですか": "“how is it?”, “would you like…?” (polite)", "お先に": "“ahead of you”", "また": "“again”", "もう少し": "“a little more”", "じゃ": "“well then”, “OK”", "では": "“well then” (a bit formal)", "ちょっと": "“a little”; also a soft way to say no", "だめですか": "“can't I?”, “is it no good?”", "関係ないです": "“that has nothing to do with it”", "いいえ": "“no”", "いえ": "“no” (softer than いいえ)", "本当ですね": "“you're right”, “it really is”", "楽しみです": "“I'm looking forward to it”", "しれません": "completes かも しれません: “might”", "かもしれません": "“might”", "いいですよ": "“sure”, “that's fine”", "いいです": "“it's fine”; as a reply it can mean “no thank you”", "とか": "“and things like that”", "すっぱすぎて": "“too sour, so…”", "そのときは": "“at that time”, “in that case” + は", "みんなで": "“all together”", "忘れちゃった": "“I've forgotten” (casual for 忘れてしまった)", "席しか": "“seat”, with しか and a negative: “only”", "なくして": "“to lose”, て-form", "何日ですか": "“what date is it?”, or “how many days?”", "つもりですか": "“do you plan to?”", "こと": "“thing”, “matter”; after a verb it means “doing …”", "ことは": "“thing”, “matter” + は; after a verb it means “doing …”", "人じゃ": "“person”, before a negative", "201じゃ": "“201”, before a negative"};
  // Numbers in plain English: 10時半 is "half past 10", 3枚 is "3 (flat things)".
  const KN = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 }, MON = "January February March April May June July August September October November December".split(" "), ord = n => n + (n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");
  function number(b) {
    let m = b.match(/^約?([0-9]+)時([0-9]+)分$/); if (m) return `${m[1]}:${m[2].padStart(2, "0")}`;
    m = b.match(/^約?(何|[0-9,.]+|[一二三四五六七八九十]+)(億|万|千)?(時間|週間|か月|番目|つ目|メートル|ページ|人分|円|人|枚|本|冊|台|個|つ|回|杯|匹|階|歳|分|時|日|月|年|番|度|部|泊)?(半)?$/); if (!m) return "";
    const what = m[1] === "何", raw = m[1].replace(/,/g, ""), v0 = what ? 0 : /^[0-9.]+$/.test(raw) ? +raw : KN[raw] || 0, v = v0 * ({ 億: 1e8, 万: 1e4, 千: 1e3 }[m[2]] || 1), c = m[3], n = v.toLocaleString("en"), s1 = v === 1 ? "" : "s"; if (!what && !v) return ""; if (!c) return what || /^[一二三四五六七八九十]/.test(m[1]) ? "" : `“${raw}”`;
    if (what) return ({ 時間: "how many hours", 週間: "how many weeks", か月: "how many months", 人: "how many people", 枚: "how many (flat things)", 本: "how many (long, thin things)", 冊: "how many books", 台: "how many machines", 個: "how many (small things)", 回: "how many times", 階: "what floor", 歳: "how old", 分: "how many minutes", 時: "what time", 日: "what date, how many days", 月: "what month", 年: "what year, how many years", 番: "what number", 度: "how many times or degrees", 円: "how many yen", 杯: "how many cups", ページ: "what page" }[c] || "").replace(/^.+$/, "“$&”");
    if (c === "時") return m[4] ? `“half past ${v}”` : `“${v} o'clock”`;
    const t = { 時間: `${n}${m[4] ? "½" : ""} hour${m[4] ? "s" : s1}`, 週間: `${n} week${s1}`, か月: `${n} month${s1}`, 番目: `the ${ord(v)}`, つ目: `the ${ord(v)}`, メートル: `${n} metre${s1}`, ページ: `page ${n}, or ${n} pages`, 人分: `enough for ${n}`, 円: `${n} yen`, 人: v === 1 ? "one person" : `${n} people`, 枚: `${n} (flat things, such as paper or stamps)`, 本: `${n} (long, thin things)`, 冊: `${n} book${s1}`, 台: `${n} machine${s1} or vehicle${s1}`, 個: `${n} (small things)`, つ: `${n} (thing${s1})`, 回: v === 1 ? "once" : v === 2 ? "twice" : `${n} times`, 杯: `${n} cup${s1} or glass${v === 1 ? "" : "es"}`, 匹: `${n} small animal${s1}`, 階: `the ${ord(v)} floor`, 歳: `${n} years old`, 分: `${n} minute${s1}`, 日: v === 1 ? "one day" : `the ${ord(v)}, or ${n} days`, 月: MON[v - 1] || "", 年: v > 1000 ? `the year ${v}` : `${n} year${s1}`, 番: `number ${n}`, 度: `${n} degrees or times`, 部: `${n} cop${v === 1 ? "y" : "ies"}`, 泊: `${n} night${s1}` }[c]; return t ? `“${t}”` : "";
  }
  const NAME = /^[一-鿿ァ-ヶー]{1,8}さん$/;
  const MOREV = "変わる=to change|写る=to appear (in a photo)|過ごす=to spend (time)|売れる=to sell well, be sold|取る=to take, get|動く=to move, work (a machine)|替える=to replace, change|見つかる=to be found|転ぶ=to fall over|合う=to match, suit|運ぶ=to carry|通る=to pass through|落とす=to drop, lose|降る=to fall (rain / snow)|遊ぶ=to play, hang out|終わらせる=to finish (something)|言われる=to be told|泳ぐ=to swim|作る=to make|飲む=to drink|行く=to go|帰る=to return home|やる=to do (casual)|習う=to learn (from a teacher)|見せる=to show|並べる=to line up|決める=to decide|迎える=to go and meet|直る=to be fixed".split("|").map(x => x.split("=")), ICH = /^(売れる|替える|終わらせる|言われる|見せる|並べる|決める|迎える)$/; let VXI = null;
  function more(b) {
    if (!VXI) { VXI = {}; const put = (k, d, en, f) => { if (!(k in VXI)) VXI[k] = { jp: k, en, f, v: [d, en] }; }, set = (d, en, st, i, te, a) => { put(d, d, en); put(st + i + "ます", d, en, "masu"); put(te, d, en, "te"); put(te.replace(/て$/, "た").replace(/で$/, "だ"), d, en, "ppast"); put(a + "ない", d, en, "plneg"); };
      MOREV.forEach(([d, en]) => { const e = d.slice(-1), st = d.slice(0, -1); if (ICH.test(d)) return set(d, en, st, "", st + "て", st); const c = COL[e], T = { "う": "って", "つ": "って", "る": "って", "む": "んで", "ぶ": "んで", "ぬ": "んで", "く": "いて", "ぐ": "いで", "す": "して" }; set(d, en, st, c[1], d === "行く" ? "行って" : st + T[e], st + c[0]); put(st + c[3] + "る", d, en, "pot"); put(st + c[3] + "ない", d, en, "potneg"); put(st + c[3] + "ます", d, en, "pot"); });
      [["コピー", "to copy"], ["準備", "to prepare"], ["寝坊", "to oversleep"], ["ゲーム", "to play a game"], ["散歩", "to take a walk"], ["勉強", "to study"]].forEach(([n, en]) => { const d = n + "する"; set(d, en, n, "し", n + "して", n + "し"); put(n + "しよう", d, en, "vol"); }); }
    return VXI[b] || null;
  }
  const NAMES = { 田中: "Tanaka", 山田: "Yamada", 木村: "Kimura", 鈴木: "Suzuki", 佐藤: "Sato", 中村: "Nakamura", 山本: "Yamamoto", 林: "Hayashi", 小林: "Kobayashi", 高橋: "Takahashi", 伊藤: "Ito", 渡辺: "Watanabe", ミラー: "Miller", サントス: "Santos", マリア: "Maria", ワン: "Wang", クララ: "Clara" };
  let LAST = null; // the dictionary word behind the last gloss
  const wordOf = s => { const b = bare(s); let w = null; if (EXTRA[b]) w = { jp: s, en: EXTRA[b] }; else { const n = number(b); w = n ? { jp: s, raw: n } : look(s) || more(b) || (NAME.test(b) && !/^(お|奥)/.test(b) ? { jp: s, raw: `“${NAMES[b.replace(/さん$/, "")] || b.replace(/さん$/, "")}”, a name with さん` } : null); } if (w) LAST = w; return w; };
  function gloss(ph, i, l) {
    LAST = null; const p = bare(ph), prev = i ? bare(l[i - 1]) : "", pw = prev && look(prev), te = !/[、。？！]$/.test(l[i - 1] || "") && (!!(pw && pw.f === "te") || (/て$/.test(prev) && !/^(どうして|そして|それで|はじめて|初めて|とって)$/.test(prev)) || /ないで$/.test(prev)); let x;
    if (p === "ところが" && prev && !/[。]$/.test(l[i - 1])) return "“a part” or “a place”, described by what comes before it + が";
    if (/^ない(です|んです)?(か|が|から|よ|ね)*$/.test(p) && !te) return /(じゃ|では|く)$/.test(prev) ? "makes it negative: “not …”" : `“there isn't”, “I don't have”${/から/.test(p) ? ", with から: “because”" : /んですが/.test(p) ? ", explaining" : ""}`;
    if (SAID[p]) return SAID[p];
    const as = (d, en, x0) => { const v = (A.V || []).find(v => bare(v[0]) === d); LAST = { jp: v ? v[0] : d, en, v }; const g = x0 || ""; return `“${en}”${g ? ", " + g : ""}`; }, fm = () => { const e = endOf(p); return e ? e[1] : /たら$/.test(p) ? "with 〜たら: “if” or “when”" : /たので$/.test(p) ? "plain past, with ので: “because”" : /て$/.test(p) ? "て-form" : /た$/.test(p) ? "plain past" : /ない/.test(p) ? "plain negative" : /と$/.test(p) ? "with と: “if”, “when”" : ""; };
    if (/^降り/.test(p) && l.slice(Math.max(0, i - 3), i).some(x => /^(雨|雪)/.test(bare(x)))) return as("降る", "to fall (rain / snow)", fm() || (/ましたから$/.test(p) ? "polite past, with から: “because”" : /から$/.test(p) ? "with から: “because”" : ""));
    if (/に$/.test(prev) && p === "ついて") return "“about”, after a noun + に";
    if (/^(電気|テレビ|エアコン|電球)が$/.test(prev) && /^つ[かきい]/.test(p)) return as("つく", "to come on (lights, power)", fm());
    if (/^(眼鏡|めがね)を$/.test(prev) && /^かけ/.test(p)) return as("掛ける", "to wear (glasses)", fm());
    if (/^(電話)を$/.test(prev) && /^かけ/.test(p)) return as("掛ける", "to make (a phone call)", fm());
    if (/なければ$|なくては$/.test(prev) && /^なら/.test(p)) return "after なければ: “must” (literally “it won't do if not”)";
    if (FUNC[p]) return FUNC[p];
    if (te && (x = TE.find(t => t[0].test(p)))) return x[1];
    if (/^くださいま|^くださる/.test(p)) return "“give me”, when the giver is a superior";
    if (/^ください/.test(p)) return "“please give me”";
    if (/^いただ/.test(p)) return "“receive” from a superior (humble)";
    if (/なければ$/.test(prev) && /^(なりません|いけません)/.test(p)) return "after なければ: “must” (literally “it won't do if not”)";
    if (/(ては|では)$/.test(prev) && /^いけません/.test(p)) return "after 〜ては: “you mustn't”";
    if (/(ても|でも)$/.test(prev) && /^いいです/.test(p)) return "after 〜ても: “it's OK”";
    if (/ほうが$/.test(prev) && /^いいです/.test(p)) return !/(た|だ|ない)$/.test(bare(l[i - 2] || "")) ? "after ほうが: “is better”" : "after 〜ほうが: “you'd better”";
    if (/^いいです(よ|ね|か)*$/.test(p)) return /か$/.test(p) ? "“is it good?”, or “should I?” after 〜たら and 〜ば" : "“is good”, “is fine”";
    if (/かも$/.test(prev) && /^しれ/.test(p)) return "completes かも しれません: “might”";
    const stem = String(ph).replace(/[。、？！]+$/, "").replace(/^「/, ""), clean = stem.replace(/[「」]/g, ""), nm = w => w.raw || `“${first(w.en)}”`, wt = (s, why) => { const w = s && wordOf(s); return w ? `${nm(w)}${w.f && !/dictionary|ます|polite/.test(FNAME(w.f)) ? ` in the ${w.f === "pot" && /られる/.test(JP.plain(w.jp)) ? "passive or “can” form" : esc(FNAME(w.f))}` : ""}, ${why}` : ""; };
    const whole = wordOf(clean); if (whole) return `${nm(whole)}${whole.f ? `, ${esc(FNAME(whole.f))}` : ""}`;
    // な after a な-adjective
    if (/な$/.test(p)) { const w = wordOf(clean.replace(/な$/, "")); if (w && !w.v) return `${nm(w)} + な, which a な-adjective needs before a noun`; if (/^(小さな|大きな)$/.test(p)) return p === "小さな" ? "“small”, before a noun" : "“big”, before a noun"; }
    if (/(の|ほう)(は|が|を|も|に|です)?$/.test(p)) { const m = p.match(/(な)?(の|ほう)(は|が|を|も|に|です)?$/), w = wordOf(clean.slice(0, -m[0].length)); if (w && !w.v && (m[1] || /い$/.test(bare(w.jp)) || (m[2] === "の" && /^[はがをも]/.test(m[3] || "")))) { const x1 = w.raw ? w.raw.replace(/[“”]/g, "") : first(w.en).split(",")[0]; return m[2] === "ほう" ? `“the ${x1} one” of the two${m[3] ? ` + ${m[3]}` : ""}` : `“the ${x1} one”, or “what's ${x1}”${m[3] ? ` + ${m[3]}` : ""}`; } }
    const t = tailOf(clean), noun = t ? clean.replace(new RegExp(t + "$"), "") : "", nw = noun && (FUNC[bare(noun)] || wordOf(noun));
    if (nw) { const g = typeof nw === "string" ? nw : nm(nw); const sfx = nw.v && SUFFIX.find(z => z[0].test(p)); return sfx ? `${g}, ${sfx[1]}` : t === "の" ? `${g} + の, linking it to the next noun` : `${g} + ${t}. ${role(t, noun, l.slice(i + 1))}`; }
    const cl0 = clean.replace(/[よね]+$/, ""), hk = hira(bare(clean)).replace(/[よね]+$/, ""); // polite endings of verbs, nouns and adjectives
    for (const e of ENDS.concat(MORE).filter(e => hk.endsWith(e[0])).sort((a, b) => b[0].length - a[0].length)) { const cut = cl0.slice(0, -e[0].length), verbal = /^(ま|たい|たく|たか|な[いくか])/.test(e[0]); const v = verbal ? wt(cut + "ます", e[1]) || wt(cut + "る", e[1]) || (/^な/.test(e[0]) ? wt(cut + "ない", e[1]) || wt(cut + "ない", "") : "") : (FUNC[bare(cut)] ? `${FUNC[bare(cut)]}, ${e[1]}` : "") || wt(cut, e[1]) || wt(cut + "い", e[1]); if (v) return v; }
    for (const [re, to, why] of [[/かったら$/, "い", "with 〜かったら: “if”"], [/ければ$/, "い", "with 〜ければ: “if”"], [/くても$/, "い", "with 〜くても: “even if”"], [/かった$/, "い", "plain past (“was”)"], [/だったら$/, "", "with だったら: “if it's …”"], [/なのに$/, "", "with なのに: “even though it's …”"], [/だよ$/, "", "plain “is”, with よ for emphasis"], [/かも$/, "", "with かも: “might”"], [/によって$/, "", "with によって: “by”, the one who made it"]]) if (re.test(p)) { const w = wt(clean.replace(re, to), why); if (w) return w; }
    for (const [re, why] of SUFFIX) if (re.test(p)) {
      if (/が\$|から\$|と\$|し\$|でしょう|ので|のに|か\$/.test(re.source)) { const inner = clean.replace(re, ""); if (inner && inner !== clean && /(ます|です|ません|ました|でした|た|う|ない)$/.test(bare(inner))) { const g = gloss(inner, i, l); if (g) return `${g}, ${why}`; } }
      for (const c of [clean.replace(re, ""), clean.replace(/(も|は|から|り|ら)$/, ""), clean.replace(/なければ$|なくても$/, "ない"), clean.replace(/で$/, ""), clean.replace(re, "") + "ます", clean.replace(re, "") + "い", clean.replace(/だ?と$/, "")]) { if (!c || c === clean) continue; const w = wordOf(c); if (w) return `${nm(w)}, ${why}`; } }
    for (const [re, why] of [[/よね?$|ね$/, ""], [/んですか$/, "asking for an explanation"], [/んですが$/, "explaining, before a “but” or a request"], [/なんです$|んです$|んだ$/, "explaining"], [/みたいな$|みたい$/, "with みたい: “it seems”"], [/ためです(か)?$/, "with ため: “in order to”"], [/ように$/, "with ように: “so that”, or “come to” before なる"], [/ですから$|から$/, "with から: “because”"], [/なので$|ので$/, "with ので: “because”"], [/ですが$/, "with が: “but”"], [/ですか$/, "a question"], [/です$/, "polite"], [/(ごろ|ぐらい)(まで|に)?$/, "“around”"], [/じゃ$/, "before a negative"], [/と$/, "with と: marks what's said or thought"], [/ね$|よ$/, ""]]) if (re.test(p)) { const inner = clean.replace(re, ""); if (!inner || inner === clean) continue; const g = gloss(inner, i, l); if (g) return why && !/\.$/.test(g) ? `${g}, ${why}` : g; }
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
  // ---------- your sentence against the answer, part by part ----------
  // Each part of the answer is looked for anywhere in what was said, so one swap doesn't make everything after it look wrong.
  // ops: numbered differences, smallest true set. you / ans: the two sentences cut into parts, each carrying its number.
  const PHEAD = /^(から|までに|まで|より|には|では|は|が|を|に|で|へ|と|も|の|や|な)/;
  function diff(said, target, shown) {
    const S = bare(said), src = target.trim().split(/\s+/), show = shown && shown.length === src.length ? shown : src, n = src.length, used = new Array(S.length).fill(-1), P = src.map((p, k) => { const t = tailOf(p), b = bare(p); return { k, full: b, tail: t, body: t ? b.slice(0, -t.length) : b, raw: p.replace(/[。、？！「」]/g, "") }; });
    const same = (s, p) => { const a = JP.normRec(s, p), b = JP.normRec(bare(p)); if (a === b || a === kana(p)) return true; if (!/[一-鿿]/.test(s + p) || Math.abs(a.length - b.length) > 4) return false; const c = JP.check(s, p); return c.score > .999 && !c.extra; };
    const free = (i, j) => { for (let x = i; x < j; x++) if (used[x] >= 0) return false; return true; };
    const find = (txt, k) => { let best = null; const L = bare(txt).length, R = kana(txt).length, hi = Math.max(L, R) + 2, lo = Math.max(1, Math.min(L, R) - 2);
      for (let i = 0; i < S.length; i++) for (let j = Math.min(S.length, i + hi); j >= i + lo; j--) { if (!free(i, j) || !same(S.slice(i, j), txt)) continue; if (/[0-9一二三四五六七八九十]/.test(S[i]) && i && /[0-9一二三四五六七八九十]/.test(S[i - 1])) continue; const d = Math.abs(i / S.length - k / n); if (!best || d < best.d) best = { i, j, d }; }
      return best; };
    const claim = (p, f, full) => { p.at = [f.i, f.j]; p.ok = full; for (let x = f.i; x < f.j; x++) used[x] = p.k; };
    const byLen = P.slice().sort((a, b) => b.full.length - a.full.length);
    byLen.forEach(p => { const f = (p.full.length > 1 || /[一-鿿]/.test(p.full)) && find(p.raw, p.k); if (f) claim(p, f, true); });
    byLen.filter(p => !p.at && p.tail && (p.body.length > 1 || /[一-鿿]/.test(p.body))).forEach(p => { const stem = p.raw.slice(0, -p.tail.length), f = find(stem, p.k); if (f) { claim(p, f, false); } });
    // what follows each part that was found: its own particle, another one, or nothing
    const gapAfter = j => { let e = j; while (e < S.length && used[e] < 0) e++; return S.slice(j, e); };
    P.forEach(p => { if (!p.at) return; const g = gapAfter(p.at[1]), m = g.match(PHEAD); if (m && (!p.ok || g === m[0]) && !(m[0] === "な" && p.ok)) { p.got = m[0]; p.gat = [p.at[1], p.at[1] + m[0].length]; for (let x = p.gat[0]; x < p.gat[1]; x++) used[x] = p.k; } else p.got = ""; });
    const found = P.filter(p => p.at).sort((a, b) => a.at[0] - b.at[0]), cover = P.reduce((s, p) => s + (p.at ? p.full.length : 0), 0) / P.reduce((s, p) => s + p.full.length, 0), ops = [], op = x => { x.n = ops.length; ops.push(x); return x; };
    const need = new Map(P.map(p => [p.k, p])), slot = new Map(P.map(p => [p.k, p.k])); // slot: whose place each found part sits in
    // order: two parts swapped, or one part out of place
    const seq = found.map(p => p.k), rises = s => s.every((x, i) => !i || x > s[i - 1]); let swap = null;
    if (!rises(seq)) {
      for (let a = 0; a < seq.length && !swap; a++) for (let b = a + 1; b < seq.length && !swap; b++) { const t = seq.slice(); [t[a], t[b]] = [t[b], t[a]]; if (rises(t)) swap = [found[a], found[b]]; }
      if (swap) { const [x, y] = swap, free2 = p => p.tail && p.tail !== "の" && p.ok; // whole phrases with their own particles may move freely before the verb
        if (free2(x) && free2(y) && Math.max(x.k, y.k) < n - 1) swap = null; else { slot.set(x.k, y.k); slot.set(y.k, x.k); op({ t: "swap", a: x, b: y }); } }
      if (!swap) { const lis = s => { const b = s.map((x, i) => { let m = [x]; for (let j = 0; j < i; j++) if (s[j] < x && L[j].length + 1 > m.length) m = L[j].concat(x); return (L[i] = m); }); return b.reduce((a, c) => c.length > a.length ? c : a, []); }, L = [], keep = lis(seq);
        found.filter(p => !keep.includes(p.k)).forEach(p => { if (p.tail && p.tail !== "の" && p.ok && S.length !== p.at[1]) return; op({ t: "move", p }); }); }
    }
    // particles
    found.forEach(p => { const w = need.get(slot.get(p.k)), got = p.got; if (slot.get(p.k) === p.k && p.ok) { if (got) op({ t: "xpart", p, got }); return; } const want = w.tail; if (slot.get(p.k) !== p.k && p.ok && p.tail === want) return; const g = p.ok && slot.get(p.k) !== p.k ? p.tail : got; if (g === want) return; op(want ? { t: "part", p: w, at: p, got: g, want } : { t: "xpart", p, got: g }); });
    // one wrong letter where the particle should be (元気く なりました)
    ops.forEach(o => { if (o.t !== "part" || o.got || o.at.ok) return; const j = o.at.at[1]; if (j < S.length && used[j] < 0 && (j + 1 === S.length || used[j + 1] >= 0) && /[ぁ-ん]/.test(S[j])) { o.got = S[j]; o.at.gat = [j, j + 1]; used[j] = o.at.k; } });
    // stretches that match nothing, against the parts of the answer that weren't found
    const gaps = []; for (let i = 0; i < S.length; i++) if (used[i] < 0) { let j = i; while (j < S.length && used[j] < 0) j++; gaps.push({ i, j, s: S.slice(i, j), prev: i ? used[i - 1] : -1, next: j < S.length ? used[j] : n }); i = j; }
    const runs = []; P.forEach(p => { if (p.at) return; const l = runs[runs.length - 1]; if (l && l[l.length - 1].k === p.k - 1) l.push(p); else runs.push([p]); });
    const place = k => slot.has(k) ? slot.get(k) : k, pairs = [];
    runs.forEach(r => gaps.forEach(g => { const a = r[0].k, b = r[r.length - 1].k, near1 = (g.prev < 0 ? a === 0 : place(g.prev) === a - 1) + (g.next >= n ? b === n - 1 : place(g.next) === b + 1), c = JP.check(g.s, r.map(p => p.raw).join(" ")), like = c.score; if (near1 || like > .4) pairs.push({ r, g, v: near1 + like * 2 }); }));
    pairs.sort((x, y) => y.v - x.v).forEach(({ r, g }) => { if (r.done || g.done) return; r.done = g.done = 1; op({ t: "sub", r, g }); });
    runs.filter(r => !r.done).forEach(r => op({ t: "miss", r })); gaps.filter(g => !g.done).forEach(g => op({ t: "extra", g }));
    // number them in the order they come up in the answer
    const where = o => o.t === "swap" ? Math.min(o.a.k, o.b.k) : o.p ? place(o.p.k) : o.r ? o.r[0].k : o.g.prev < 0 ? -.5 : place(o.g.prev) + .5;
    ops.sort((a, b) => where(a) - where(b)).forEach((o, i) => o.n = i + 1);
    // the two lines
    const you = [], mark = (i, j, o, c) => you.push({ i, j, n: o.n, c });
    ops.forEach(o => { if (o.t === "swap") { mark(...o.a.at, o, "w"); mark(...o.b.at, o, "w"); } else if (o.t === "move") mark(o.p.at[0], (o.p.gat || o.p.at)[1], o, "w"); else if (o.t === "xpart") mark(...o.p.gat, o, "x"); else if (o.t === "part") { const a = o.at; if (a.gat) mark(...a.gat, o, "w"); else if (a.ok && a.tail) mark(a.at[1] - a.tail.length, a.at[1], o, "w"); else mark(a.at[1], a.at[1], o, "m"); } else if (o.t === "sub") mark(o.g.i, o.g.j, o, "w"); else if (o.t === "extra") mark(o.g.i, o.g.j, o, "x"); else { const k = o.r[0].k, pv = P.slice(0, k).reverse().find(p => p.at); const a = pv ? found.find(p => place(p.k) === pv.k) || pv : null, e = a ? (a.gat || a.at)[1] : 0; mark(e, e, o, "m"); } });
    you.sort((a, b) => a.i - b.i || a.j - b.j); let pos = 0, y = ""; const num = k => `<i>${k}</i>`, t0 = s => esc(s);
    you.forEach(m => { if (m.i < pos) return; y += t0(S.slice(pos, m.i)); y += m.c === "m" ? `<span class="cm m" aria-label="missing">${num(m.n)}</span>` : `<span class="cm ${m.c}">${num(m.n)}${t0(S.slice(m.i, m.j))}</span>`; pos = m.j; }); y += t0(S.slice(pos));
    const am = {}; ops.forEach(o => { const put = (k, part) => { if (!(k in am)) am[k] = { n: o.n, part }; }; if (o.t === "swap") { put(o.a.k, "body"); put(o.b.k, "body"); } else if (o.t === "move") put(o.p.k, "all"); else if (o.t === "part") put(o.p.k, "tail"); else if (o.r) o.r.forEach((p, i) => put(p.k, i ? "more" : "all")); });
    const box = document.createElement("div"); box.innerHTML = tap(show.join(" "));
    const ws = show.map(p => cutUp(p).length); let w0 = 0; const kids = box.firstChild, els = cutUp(show.join(" ")).map((_, i) => kids.querySelector(`[data-w="${i}"]`));
    show.forEach((p, k) => { const m = am[k]; if (m && m.part !== "more") for (let x = 0; x < ws[k]; x++) { const e = els[w0 + x]; if (!e) continue; e.classList.add("cg"); if (!x) e.insertAdjacentHTML("afterbegin", num(m.n)); } else if (m) for (let x = 0; x < ws[k]; x++) els[w0 + x] && els[w0 + x].classList.add("cg"); w0 += ws[k]; });
    return { ops, cover, you: y, ans: box.innerHTML, P, S, src };
  }
  const plainP = p => p.raw.replace(/[。、]/g, ""), jp1 = s => say({ jp: s }), COUNTED = /(ぐらい|くらい|[0-9０-９一二三四五六七八九十]+(分|時間|日|週間|か月|年|円|人|枚|本|冊|台|個|つ|回|度|杯|匹))$/;
  // One short line and one fuller reason for each difference. old: reasons already worked out, used where they're about the same part.
  function told(d, old) {
    const { P, src } = d, n = src.length, pick = (k, kinds) => { const x = old.find(x => !x.soft && !x.ok && !x.taken && x.ph === P[k].full && kinds.includes(x.k)); if (x) x.taken = 1; return x; }, mean = k => { const g = gloss(src[k], k, src); return g; }, short = k => { const m = String(mean(k)).replace(/<[^>]+>/g, "").match(/“([^”]+)”/); return m ? ` <small>“${esc(m[1])}”</small>` : ""; }, dot = g => g ? g + (/[.”]$/.test(g) && !/”$/.test(g) ? "" : ".") : "";
    const subs = d.ops.filter(o => o.t === "sub" || o.t === "xpart" || (o.t === "part" && o.got)), loose = o => { const own = old.filter(x => !x.soft && !x.ok && !x.taken && !x.ph && ((x.k === "end" && o.r && o.r[o.r.length - 1].k === n - 1) || (subs.length === 1 && subs[0] === o && /^(adj|rel|exist|count|cond|dem|form|q)$/.test(x.k)))); own.forEach(x => x.taken = 1); return own; };
    return d.ops.map(o => { let s, t, k = "word", tag; const own = loose(o);
      if (o.t === "swap") { const [a, b] = [o.a, o.b].sort((x, y) => x.k - y.k), body = p => p.tail ? p.raw.slice(0, -p.tail.length) : p.raw; s = `Swap ${jp1(body(o.a))} and ${jp1(body(o.b))}`; k = "order";
        const mid = P.slice(a.k, b.k).every(p => p.tail === "の"); const sEnd = Math.max(o.a.at[1], o.b.at[1]), sBeg = Math.min(o.a.at[0], o.b.at[0]);
        t = mid ? `With の, the last noun is the main one and the rest describes it. You said ${q(d.S.slice(sBeg, sEnd))}, so the main thing is ${jp1(body(a))}${short(a.k)}. Here it should be ${jp1(body(b))}${short(b.k)}: ${jp1(P.slice(a.k, b.k).map(plainP).join("") + body(b))}.` : `${o.a.k === n - 1 || o.b.k === n - 1 ? "The verb or です part comes last in Japanese. " : ""}Each one is in the other's place. The answer has ${jp1(plainP(a))} first and ${jp1(plainP(b))} after it.`; }
      else if (o.t === "move") { const nx = P[o.p.k + 1], last = o.p.k === n - 1; s = last ? `Put ${jp1(plainP(o.p))} at the end` : `Move ${jp1(plainP(o.p))} before ${jp1(plainP(nx))}`; k = "order"; t = last ? `The verb or です part comes last in Japanese.` : o.p.tail === "の" || !o.p.tail ? `${jp1(plainP(o.p))} goes straight before the word it describes.` : `The answer has it in a different place.`; }
      else if (o.t === "xpart") { const c = COUNTED.test(o.p.full); s = `Take out ${q(o.got)} after ${jp1(plainP(o.p))}`; k = "add"; t = c ? `Amounts and lengths of time go straight before the verb, with no particle: ${jp1(plainP(o.p))} + verb.` : o.got === "に" && /(昨日|きのう|今日|きょう|明日|あした|毎.|朝|夜|晩|今|先週|来週|去年|来年|今年|いつも|今朝|今晩)$/.test(o.p.full) ? `Words like きのう, 毎日 and 来週 don't take に. Only clock times, dates and days do.` : o.got === "の" ? `の only goes between two nouns, not after an adjective or verb.` : `${q(o.got)} isn't needed here.`; }
      else if (o.t === "part") { const p = o.p, x = pick(p.k, ["part"]), stem = p.raw.slice(0, -p.tail.length), why = role(o.want, stem, src.slice(p.k + 1)); k = "part"; tag = `p:${o.got || "-"}>${o.want}`; s = o.got ? `${q(o.got)} → ${q(o.want)} after ${jp1(stem)}` : `Add ${q(o.want)} after ${jp1(stem)}`; t = x ? x.t.replace(/^<b lang="ja">[^<]*<\/b> → <b lang="ja">[^<]*<\/b>: /, "").replace(/^You left out .*?after .*?<\/span>\. /, "") : `${why}${o.got && PAIR[o.got + o.want] ? " " + PAIR[o.got + o.want] : ""}`; }
      else if (o.t === "miss") { const l = o.r, x = l.length === 1 && pick(l[0].k, ["miss", "end"]); k = x && x.k === "end" ? "end" : "miss"; tag = x ? x.tag : undefined; s = `Add ${jp1(l.map(plainP).join(" "))}${l.length === 1 ? short(l[0].k) : ""}`; t = x && x.k === "end" ? x.t : l.map(p => mean(p.k) ? `${jp1(plainP(p))}: ${dot(mean(p.k))}` : "").filter(Boolean).join(" "); l.forEach(p => pick(p.k, ["miss", "word", "part", "form"])); }
      else if (o.t === "extra") { s = `Take out ${q(o.g.s)}`; k = "add"; const w = look(o.g.s); t = /^(です|だ)$/.test(o.g.s) ? `${q(o.g.s)} isn't needed after a verb or on top of the ending you already have.` : w ? `${q(o.g.s)} means “${first(w.en)}”, and the answer doesn't need it.` : `It isn't in the answer.`; }
      else { const l = o.r, xs = l.map(p => pick(p.k, ["end", "form", "sound", "word", "part", "miss"]) || pick(p.k, ["word", "part"])).filter(Boolean), want = l.map(plainP).join(" "); s = `${q(o.g.s)} → ${jp1(want)}`; const x = xs[0]; if (x) { k = x.k; tag = x.tag; } t = xs.filter(x => !/^You said <b[^>]*>[^<]*<\/b> where the answer has/.test(x.t) && !/^You left out/.test(x.t)).map(x => x.t).join(" ") || l.map(p => mean(p.k) ? `${jp1(plainP(p))}: ${dot(mean(p.k))}` : "").filter(Boolean).join(" "); }
      if (own.length) { k = own[0].k; tag = own[0].tag; t = own.map(x => x.t).join(" "); }
      return { n: o.n, s, t: t || "", k, tag }; });
  }
  function compare(list, said, target, used) {
    try {
      const l0 = target.trim().replace(/、(?=\S)/g, "、 ").split(/\s+/), d = diff(said, used.replace(/、(?=\S)/g, "、 "), l0); if (l0.length < 2 || !d.ops.length) return list;
      const sure = (d.cover >= .45 && d.ops.length <= 5 || d.ops.length < 3 && d.cover > .2) && !(d.ops.length > 1 && list.some(x => /^(q|dem)$/.test(x.k) && !x.soft && /(it points|it stands|by itself)/.test(x.t))), big = x => /^(q|dem|adj|rel|exist|count|cond|pattern|pat|end)$/.test(x.k);
      // Without a good match only the two lines are shown, above the reasons already found.
      if (!sure) { list.cmp = { you: d.S ? esc(d.S) : "", ans: d.ans.replace(/<i>\d+<\/i>/g, "").replace(/ cg/g, ""), n: 0 }; return list; }
      const pts = told(d, list), rest = list.filter(x => !x.taken && (x.soft || x.ok || (big(x) && !x.ph) || (big(x) && !pts.some(p => p.t === x.t) && x.k !== "end")));
      const out = pts.concat(rest); out.cmp = { you: d.you, ans: d.ans, n: pts.length }; return out;
    } catch (e) { return list; }
  }
  // One slipped letter in a longer word is a typo, not a mistake, as long as it didn't make a different word.
  // Only names, nouns and the like: in a verb or a particle, one letter is the grammar. Dictation and word cards stay strict.
  const PAIRS2 = /^(びよういん|びょういん|おばさん|おばあさん|おじさん|おじいさん|しゅじん|しゅうじん)$/;
  const slip1 = (a, b) => { if (a === b || Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; const x = a.slice(i), y = b.slice(i); return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x.length > 1 && x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2)); };
  function typos(said, target) {
    let S = bare(said); const notes = []; let sc = JP.check(S, target).score;
    target.trim().split(/\s+/).forEach(p => {
      const raw = p.replace(/[。、？！「」]/g, ""), t = tailOf(raw), word = (t ? raw.slice(0, -t.length) : raw).replace(/(です|でした)(か|ね|よ)*$/, ""), w = look(word), k = kana(word), b = bare(word);
      if (k.length < 4 || (w && w.v) || (!w && !/[一-鿿ァ-ヶ]/.test(b)) || /[0-9]/.test(b) || /(ます|ました|ません|ましょう|たい|ない|て|で|た)$/.test(k) || PAIRS2.test(k) || S.includes(b) || hira(S).includes(k)) return;
      let best = null; const H = hira(S);
      for (let n = k.length - 1; n <= k.length + 1; n++) for (let i = 0; i + n <= S.length; i++) { const h = H.slice(i, i + n); if (/[一-鿿0-9]/.test(h) || (h[0] !== k[0] && h[n - 1] !== k[k.length - 1]) || !slip1(h, k) || look(h) || PAIRS2.test(h)) continue; const S2 = S.slice(0, i) + b + S.slice(i + n), v = JP.check(S2, target).score + (h[0] === k[0]) * .001 + (h[n - 1] === k[k.length - 1]) * .001; if (v > sc && (!best || v > best.v)) best = { v, S2, was: S.slice(i, i + n) }; }
      if (best) { S = best.S2; sc = JP.check(S, target).score; notes.push({ was: best.was, b, t: `Small typo: you wrote ${q(best.was)}, and it's ${say({ jp: word })}${hira(bare(word)) === k ? "" : ` (${q(JP.kana(word))})`}. It isn't counted against you.` }); }
    });
    return notes.length ? { said: S, notes } : null;
  }
  function typed(said, target, o) {
    o = o || {}; said = trim(said); if (!said) return [];
    const ty = !o.exact && !o.fixed && typos(said, target);
    if (ty) { const c = JP.check(ty.said, target), l = c.score > .999 && !c.extra ? [] : typed(ty.said, target, Object.assign({}, o, { fixed: 1 })), out = l.concat(ty.notes.map(x => ({ soft: 1, t: x.t })));
      if (l.cmp) { out.cmp = l.cmp; ty.notes.forEach(x => { out.cmp.you = out.cmp.you.replace(esc(x.b), `<span class="ty">${esc(x.was)}</span>`); }); } return !l.length && !(c.score > .999 && !c.extra) ? [] : out; }
    if (o.exact) return compare(sentence(said, target, o).map(x => x.k && !x.soft && !x.ok ? x : x.ok ? `You have all the right words, but the recording has them in a different order.` : x.soft ? { t: x.ex || x.t, k: "note" } : x), said, target, target);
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
    return compare(out.concat(all.filter(x => x.soft), a.notes).slice(0, 6), said, target, a.target);
  }
  // What separates two particles that are easy to mix up: said + needed.
  const PAIR = { "がは": "が would single it out as new information: “X is the one that …”.", "はが": "は would make it the topic you're talking about, not what the verb or adjective points to.", "にで": "に is for where something is or where it's going, not where an action happens.", "でに": "で is for where an action happens. に is for where something is, or where it ends up.", "をが": "を is only for something an action is done to.", "がを": "が would make it the one doing the action.", "をに": "を would make it the thing the action is done to.", "にを": "に would make it a target or a destination.", "とや": "と gives a complete list. や means there are others too.", "やと": "や means there are others too. と gives the complete list.", "までまでに": "まで means the action continues until then. までに is a deadline.", "までにまで": "までに is a deadline. まで means the action continues until then.", "はを": "は would make it the topic, or contrast it with something else.", "をは": "を would make it the thing the verb acts on.", "へで": "へ is only for a direction of movement.", "でへ": "で is for where an action happens, not where you're heading.", "をへ": "を is for what the verb acts on. A destination takes へ or に.", "のな": "の links nouns.", "とに": "と would mean doing it together with them.", "はに": "は alone doesn't show that it's a place, time or target.", "にと": "に would make them the target, not your companion." };
  const endClass = e => /ませんでした|なかった/.test(e) ? "pastneg" : /たい|たく/.test(e) ? "want" : /ませんか|ましょう/.test(e) ? "invite" : /ください/.test(e) ? "ask" : /ました|でした|かった/.test(e) ? "past" : /ません|ない/.test(e) ? "neg" : /か$/.test(e) ? "q" : "polite";
  function sentence(said, target, o) {
    const c = JP.check(said, target), out = [], put = (k, t, tag) => out.push({ k, t, tag }), R = c.norm, ps = []; if (c.score > .999 && !c.extra) return [];
    // group the units into the phrases written between spaces, with what was heard in each phrase's place
    let cur = { u: [], t: "" }; const src = target.trim().split(/\s+/), raw = [];
    c.units.forEach((u, i) => { if (/^\s+$/.test(u.t)) { if (cur.u.length) raw.push(cur); cur = { u: [] }; } else if (!u.punct) cur.u.push(i); }); if (cur.u.length) raw.push(cur);
    let pos = 0; raw.forEach((p, k) => { const last = [...p.u].reverse().find(i => c.at[i]), end = k === raw.length - 1 ? R.length : last !== undefined ? c.at[last][1] : pos; p.src = src[k] || ""; p.heard = R.slice(pos, Math.max(pos, end)); pos = Math.max(pos, end); p.miss = p.u.filter(i => c.marks[i] === "miss"); ps.push(p); });
    const all = JP.normRec(said), spot = ps.map(p => { const x = all.indexOf(JP.normRec(bare(p.src))); return x < 0 ? all.indexOf(kana(p.src)) : x; }), sorted = ps.length > 2 && spot.some((x, k) => k && x < spot[k - 1]) && c.score < .999 && ps.every(p => { const x = JP.normRec(bare(p.src)), y = kana(p.src); return all.includes(x) || all.includes(y); }) && Math.abs(all.length - ps.reduce((n, p) => n + JP.normRec(bare(p.src)).length, 0)) <= 2;
    if (sorted) { const lastP = ps[ps.length - 1], endsRight = all.endsWith(JP.normRec(bare(lastP.src))) || all.endsWith(kana(lastP.src)), free = endsRight && !ps.slice(0, -1).some(p => !(/(は|が|を|に|で|へ|も|から|まで|より)$/.test(bare(p.src)) || /(友達|人|さん|母|父|家族|子ども|だれ|誰|彼|彼女|先生)と$/.test(bare(p.src))) && !/(時|日|月|年|朝|晩|夜|昨日|今日|明日|きのう|あした|きょう|毎.)$/.test(bare(p.src)));
      return [free ? { ok: 1, t: `All the words are right. Japanese lets you move the parts before the verb, so your order is fine too.` } : { k: "order", t: endsRight && /より/.test(bare(target)) ? `The two things being compared are the wrong way round. In ${q("AはBより…")}, A is the one that is “more”. The order is ${say({ jp: target })}` : endsRight ? `You have all the right words, but in a different order. A describing word or の phrase has to come straight before the noun it describes. The order is ${say({ jp: target })}` : `You have all the right words, but the verb or です part has to come last in Japanese. The order is ${say({ jp: target })}` }]; }
    // the ending of the sentence
    const kS = hira(said).replace(/[\s。、！？!?]/g, ""), real = (e, w) => e && /^ん/.test(e[0]) && !bare(w).includes(e[0]) ? endOf(e[0].slice(1)) : e, eS = real(endOf(kS), said), eT = real(endOf(kana(target)), target); let endSaid = false;
    if (eT && (!eS || eS[0] !== eT[0]) && ps.length && ps[ps.length - 1].miss.length) { endSaid = true; const en = o.en ? ` The English is “${esc(String(o.en).replace(/[.。]$/, ""))}”.` : "";
      if (eS) put("end", `You ended with ${q("〜" + eS[0])}, which is ${esc(eS[1])}. This needs ${q("〜" + eT[0])}, ${esc(eT[1])}.${/^(でした|じゃ|では)/.test(eS[0]) && /^(かった|くな)/.test(eT[0]) ? " It's an い-adjective, so the い itself changes: 〜かったです, 〜くないです, 〜くなかったです." : /^(かった|くな)/.test(eS[0]) && /^(でした|じゃ|では)/.test(eT[0]) ? " It's a な-adjective or a noun, so です changes, not the word." : ""}${en}`, "e:" + endClass(eT[0])); else put("end", `The ending should be ${q("〜" + eT[0])}, ${esc(eT[1])}.${en}`, "e:" + endClass(eT[0])); }
    let ph = ""; const put0 = out.push.bind(out); out.push = x => put0(typeof x === "object" ? Object.assign({ ph }, x) : x);
    ps.forEach((p, k) => { ph = bare(p.src);
      if (!p.miss.length) return; const isLast = k === ps.length - 1, tail = tailOf(p.src), body = tail ? bare(p.src).slice(0, -tail.length) : bare(p.src), rest = ps.slice(k + 1).map(x => x.src);
      const stem = p.src.replace(/[。、？！]+$/, "").replace(new RegExp(tail + "$"), ""), tu = tail ? p.u.slice(-tail.length) : [], tMiss = tu.some(i => c.marks[i] === "miss"), h = p.heard, bMiss = p.miss.some(i => !tu.includes(i)) && !(tail && h && [JP.normRec(body), kana(stem)].includes(h.replace(PTAIL, "")));
      if (!h) { if (/^(私|わたし)/.test(bare(p.src)) && tail === "は") { out.push({ soft: 1, t: `Leaving out ${q("私は")} is natural when it's clear you mean yourself.`, ex: `The recording also has ${q("私は")} at the start.` }); return; } if (body.length > 1 && all.includes(JP.normRec(body))) { put("word", `${say({ jp: p.src.replace(/[。、]/g, "") })} is in a different place in the answer. A word that describes a noun goes before it; one that ends the sentence goes last.`); return; } const gl = gloss(p.src, k, src); put("miss", `You left out ${say({ jp: p.src.replace(/[。、]/g, "") })}${gl ? `: ${gl}` : ""}${/[.]$/.test(gl) ? "" : "."}`); return; }
      if (tMiss && !bMiss) { const g = (h.match(PTAIL) || [""])[0], got = g && h.length > g.length ? g : ""; const why = role(tail, stem, rest); if (!got && tail === "は" && /^(昨日|今日|明日|今朝|今晩|来週|先週|週末|きのう|きょう|あした|夜|朝|日曜日)$/.test(body)) { out.push({ soft: 1, t: `Leaving out ${q("は")} after ${q(body)} is fine. Adding it sets the time as the topic.`, ex: `The recording also has ${q("は")} after ${q(body)}.` }); return; } put("part", got && got !== tail ? `${q(got)} → ${q(tail)}: ${why}${why.includes(`${got} is `) || why.includes(`${got} means`) ? "" : PAIR[got + tail] ? ` ${PAIR[got + tail]}` : PMEAN[got] && !why.includes(`${got} is only`) && !why.includes(`not ${got}`) ? ` ${PMEAN[got]}.` : ""}` : `You left out ${q(tail)} after ${say({ jp: stem })}. ${why}`, `p:${got && got !== tail ? got : "-"}>${tail}`); return; }
      const hb = tail && h.endsWith(tail) ? h.slice(0, -tail.length) : h.replace(PTAIL, m => tail ? "" : m), t = look(stem) || look(body) || look(stem.replace(/から$|も$|は$|り$|ら$/, "")) || look(stem.replace(/なければ$|なくても$|なくて$/, "ない")) || look(stem.replace(/んです(が|か)?$|と$|とき$/, "")), vf = t && t.v ? [["dict", t.v[0]], ...Object.entries(t.v[3])].find(([f, s]) => f !== t.f && [hb, h].some(x => x && right(0, x, s))) : null, w = vf ? { jp: vf[1], en: t.en, v: t.v, f: vf[0] } : look(hb) || look(h);
      if (w && t && w.v && t.v && w.v === t.v) { if (!(isLast && endSaid)) { put("form", `${say({ jp: w.v[0] })} is the right verb, but you used the ${esc(w.f && w.f !== "dict" ? FNAME(w.f) : "dictionary form")}. This needs the ${esc(t.f ? FNAME(t.f) : "dictionary form")}, ${say({ jp: stem })}.${t.f ? " " + rule(t.v, t.f) : ""}`, "f:" + (t.f || "dict")); } return; }
      if (w && bare(w.jp) !== bare(stem)) { const n = t ? near(w.v ? w.v[0] : w.jp, t.v ? t.v[0] : t.jp) : ""; const k1 = /^[一-鿿]/.test(bare(stem)) && bare(stem)[0]; put(isLast && k1 && k1 === bare(w.jp)[0] && w.v && !n ? "form" : "word", n ? `You said ${say(w)}. ${n}` : isLast && k1 && k1 === bare(w.jp)[0] && w.v ? `Right verb, wrong form: you said ${say(w)}, but this needs ${say({ jp: stem })}${/られ|[わかがさたなばまら]れ/.test(bare(stem)) && !/られ/.test(bare(w.jp)) ? (o.p && /assive/.test(o.p.t) ? ", the passive form" : ", the passive or “can” form") : ""}.` : `You said ${say(w)}, “${first(w.en)}”. The answer has ${say({ jp: stem })}${t ? `, “${first(t.en)}”` : ""}.`); if (tMiss && tail && !h.endsWith(tail)) put("part", `It also needs ${q(tail)}: ${role(tail, stem, rest)}`, `p:-> ${tail}`.replace(" ", "")); return; }
      if (isLast && endSaid && (c.marks[p.u[0]] !== "miss" || (t && t.v))) return;
      const s = sound(hb, kana(stem)); if (s) { put("sound", s); return; }
      if (t && t.v && t.f && ["te", "ppast", "plneg", "ppneg", "pot", "vol", "ba", "pas", "cau", "imp"].includes(t.f)) { put("form", `Check the verb form: ${rule(t.v, t.f)}${/なければ$/.test(stem) ? ` Then ${q("〜ない")} becomes ${q("〜なければ")}.` : /なくても$/.test(stem) ? ` Then ${q("〜ない")} becomes ${q("〜なくても")}.` : /(から|も|ら|り)$/.test(stem) && !right(0, bare(stem), t.v[3][t.f]) ? ` Then add ${q(bare(stem).slice(bare(t.v[3][t.f]).length))}.` : ""}`, "f:" + t.f); return; }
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
  // Whether the fuller reasons start open: as the person last left them.
  let wide = false; try { wide = localStorage.getItem("jp-why-open") === "1"; } catch (e) {}
  document.addEventListener("toggle", e => { const d = e.target; if (d.matches && d.matches(".why-w")) { wide = d.open; try { localStorage.setItem("jp-why-open", wide ? "1" : "0"); } catch (x) {} } }, true);
  function html(list, o) {
    o = o || {}; const cmp = list && list.cmp, more = o.target && (list || []).some(x => x && !x.ok && !x.soft) ? pieces(o.target, cmp ? false : o.open) : ""; const l = (list || []).filter(Boolean), ai = !window.APP_STANDALONE && window.CONVO && CONVO.askWhy && o.ask;
    if (!l.length && !ai) return "";
    const ask = ai ? `<button class="lx-play" data-askwhy>Ask Claude why</button><div class="why-ai" role="status"></div>` : "";
    if (cmp) {
      const pts = l.filter(x => x.n), rest = l.filter(x => !x.n), one = pts.length === 1 && rest.length < 2, li = x => `<li${x.n ? ` value="${x.n}"` : ' class="nn"'}>${x.n ? `<b class="cmp-n">${x.n}</b>` : ""}<div>${x.n ? `<b>${x.s}</b><p>${x.t}</p>` : `<p>${text(x)}</p>`}</div></li>`;
      return `<div class="why cmp ${A.S.set.furi === false ? "nofuri" : ""}"><div class="cmp-l"><span>You</span><p lang="ja">${cmp.you}</p></div><div class="cmp-l a"><span>Answer</span><p lang="ja">${cmp.ans}</p></div>
        ${pts.length ? `<b class="why-h">${pts.length === 1 ? "One thing to fix" : pts.length + " things to fix"}</b>${one ? `<ol class="cmp-f full">${l.map(li).join("")}</ol>` : `<ol class="cmp-f">${pts.map(x => `<li value="${x.n}"><b class="cmp-n">${x.n}</b><div>${x.s}</div></li>`).join("")}</ol><details class="why-d why-w"${wide ? " open" : ""}><summary>Why</summary><ol class="cmp-f full">${l.map(li).join("")}</ol></details>`}` : `<b class="why-h">${esc(o.h || "Why")}</b><ol class="cmp-f full">${l.map(li).join("")}</ol>`}${more}${ask}</div>`;
    }
    return `<div class="why">${l.length ? `<b class="why-h">${esc(o.h || "Why")}</b>${l.length > 1 ? `<ul>${l.map(x => `<li>${text(x)}</li>`).join("")}</ul>` : `<p>${text(l[0])}</p>`}` : ""}${more}${ask}</div>`;
  }
  // Wires the Ask Claude button. a = {target, said, en, task}; onOK runs if Claude says the answer is fine.
  function wire(root, a, onOK) {
    const b = root && root.querySelector("[data-askwhy]"); if (!b) return;
    b.onclick = () => { b.disabled = true; const o = b.nextElementSibling; o.innerHTML = `<p class="note">Claude is looking at it…</p>`;
      CONVO.askWhy(a).then(r => { if (!r) { o.innerHTML = `<p class="note">Claude isn't available right now.</p>`; b.disabled = false; return; } b.hidden = true; o.innerHTML = `<p><b>${r.ok ? "Claude: your answer is fine." : "Claude:"}</b> ${esc(r.why)}</p>${r.says ? `<p><b>What yours says:</b> ${esc(r.says)}</p>` : ""}${r.points && r.points.length ? `<ol class="why-steps">${r.points.map(x => `<li>${esc(x)}</li>`).join("")}</ol>` : ""}${r.better ? "<p><b>Your sentence, fixed:</b></p>" : ""}${r.better ? `<p lang="ja">${ruby(r.better)}</p>` : ""}${r.tip ? `<p><b>Next time:</b> ${esc(r.tip)}</p>` : ""}${r.ok && onOK ? `<button class="lx-play" data-okwhy>Count it as right</button>` : ""}`; const k = o.querySelector("[data-okwhy]"); if (k) k.onclick = () => { onOK(); k.textContent = "Now tap Got it"; k.disabled = true; }; })
        .catch(() => { o.innerHTML = `<p class="note">Claude couldn't check this one. Try again in a minute.</p>`; b.disabled = false; }); };
  }
  document.head.insertAdjacentHTML("beforeend", `<style id="why-css">.why{margin:10px 0 2px;padding:10px 12px;border-left:4px solid var(--shu);background:var(--panel);border-radius:0 10px 10px 0;font-size:15.5px;line-height:1.55;max-width:62ch}.why-d{margin-top:10px}.why-d summary{font-weight:700;font-size:14px;cursor:pointer;min-height:32px;display:flex;align-items:center;gap:6px;list-style:none}.why-d summary::-webkit-details-marker{display:none}.why-d summary::before{content:"▸";color:var(--shu)}.why-d[open] summary::before{content:"▾"}.why-d dl{margin:4px 0 0;display:grid;gap:8px}.why-d dt{font-weight:700;font-size:17px}.why-d dd{margin:-6px 0 0;color:var(--mute);font-size:14.5px}.why-steps{margin:8px 0 0;padding-left:18px;display:grid;gap:8px}.whyw,.why{grid-column:1/-1}.whyw{width:100%}.whyw .why{max-width:none}.why.good{border-left-color:var(--ok)}.why-h{display:block;font-size:14px;margin-bottom:2px}.why p{margin:0}.why ul{margin:2px 0 0;padding-left:18px;display:grid;gap:6px}.why [lang=ja]{font-family:var(--jp)}.why .lx-play{margin:8px 0 0}.why-ai p{margin:8px 0 0}.lx-fb .why{background:var(--bg)}.qfb .why{background:var(--bg)}
.cmp{padding:12px 14px}.cmp-l{display:grid;grid-template-columns:58px minmax(0,1fr);gap:8px;align-items:baseline}.cmp-l>span{font-size:13px;font-weight:700;color:var(--mute)}.cmp-l>p{font-size:20px;line-height:1.95;overflow-wrap:anywhere}@media(max-width:600px){.cmp-l{grid-template-columns:minmax(0,1fr);gap:0}}.cmp-l.a>p{word-break:keep-all}.cmp-f:not(:has(.cmp-n)) li.nn{padding-left:0}.cmp-l.a{border-top:1.5px solid var(--line);margin-top:6px;padding-top:6px}.cmp-l.a>span{color:var(--ok)}
.cmp-l i,.cmp-n{display:inline-grid;place-items:center;min-width:17px;height:17px;border-radius:50%;background:var(--shu);color:var(--bg);font:700 11.5px/1 system-ui,sans-serif;vertical-align:.18em;margin:0 3px 0 1px}.cmp-l.a i{background:var(--ok)}
.cm{border-radius:6px;padding:2px 4px 2px 2px;background:color-mix(in srgb,var(--shu) 17%,transparent);font-weight:700}.cm.x{text-decoration:line-through;text-decoration-thickness:2px;text-decoration-color:var(--shu)}.cm.x i{text-decoration:none}.cm.m{border:1.5px dashed var(--shu);background:none;padding:2px 12px 2px 3px;margin:0 2px}
.tapw.cg{background:color-mix(in srgb,var(--ok) 18%,transparent);font-weight:700;padding:2px 4px 2px 2px}
.cmp .why-h{margin:12px 0 6px}.cmp-f{list-style:none;margin:0;padding:0;display:grid;gap:8px}.cmp-f li{display:grid;grid-template-columns:22px minmax(0,1fr);gap:6px;align-items:baseline;font-size:17px;line-height:1.6}.cmp-f li.nn{grid-template-columns:minmax(0,1fr);padding-left:28px}.cmp-f small{font-size:14px;color:var(--mute)}.cmp-f.full p{font-size:15.5px;color:var(--ink);font-weight:400;line-height:1.55}.cmp-f .cmp-n{margin:0;min-width:20px;height:20px}.cmp-f.full{gap:12px;margin-top:4px}
.cmp .ty{text-decoration:underline dotted;text-underline-offset:4px;text-decoration-color:var(--mute)}
.cmp.nofuri rt{display:none}
.lx-fb:has(.cmp)>:is(.said,.was,.what,.sent,.lab.ls){display:none}.res:has(.cmp) :is(.ans,.heard){display:none}.res:has(.cmp) .whyw{order:-1}.res:has(.cmp) .grades{order:1}</style>`);
  // ---------- tap a word in a transcript ----------
  const cutUp = t => String(t).replace(/([、。？！…」]+)(?=[^、。？！…」\s])/g, "$1 ").trim().split(/\s+/);
  const lone = p => p.replace(/^[「（]+|[、。？！…」）]+$/g, "");
  // A line of Japanese where each word can be tapped for its meaning.
  const tap = t => `<span class="tapl" lang="ja" data-src="${esc(t)}">${cutUp(t).map((p, i) => bare(p) && !/^[（）()0-9０-９★_＿\s]+$/.test(bare(p)) ? `<span class="tapw" role="button" tabindex="0" data-w="${i}">${ruby(p)}</span>` : ruby(p)).join("<wbr>")}</span>`;
  // Turns the Japanese in an element into tappable words. ruby() leaves its source on each span.
  function enable(root) { if (!root) return; root.querySelectorAll("span[data-r]").forEach(x => { const t = x.dataset.r; if (x.closest("button, .tapl, .tapbox") || bare(t).length < 2 || !/[ぁ-んァ-ヶ一-鿿]/.test(t)) return; x.outerHTML = tap(t); }); }
  const SPOTS = ".exs .jp, .lx-ex .jp, .lx-fb .sent, .qp.tapok, .paper-text.tapok, .sw-ctx";
  let due = 0; const sweep = () => { due = 0; document.querySelectorAll(SPOTS).forEach(enable); };
  if (window.MutationObserver) new MutationObserver(() => { if (!due) due = requestAnimationFrame(sweep); }).observe(document.body, { childList: true, subtree: true });
  // What saving the word keeps: its dictionary form and meaning.
  function entry(l, i) {
    const p = lone(l[i]), g = gloss(p, i, l), w = LAST; if (!g) return null; if (SAID[bare(p)]) { const m = strip1(g); return m ? { jp: p, en: m } : null; }
    if (!w || w.raw || !w.en) return null; const jp = w.v ? w.v[0] : w.jp; return { jp: JP.kana(jp) && /[一-鿿]/.test(JP.plain(jp)) && !/\[/.test(jp) ? read(jp, p) : jp, en: first(w.en) };
  }
  const strip1 = g => { const m = String(g).replace(/<[^>]+>/g, "").match(/“([^”]+)”/); return m ? m[1] : ""; };
  // A dictionary form without its reading takes it from the word list.
  function read(jp, p) { const k = bare(jp), all = (A.N5.words || []).concat(N4W).map(w => w[0]).concat((A.N5.kanji || []).flatMap(x => x[3].map(e => e[0]))), hit = all.find(x => bare(x) === k); if (hit) return hit; const m = String(p).match(/^((?:[一-鿿々]+\[[^\]]+\])+)/); return m && k.startsWith(bare(m[1])) ? m[1] + k.slice(bare(m[1]).length) : jp; }
  function meaning(l, i) {
    const p = lone(l[i]), set = !!SAID[bare(p)], g = gloss(p, i, l.map(x => x)), w = LAST; if (!g) return `<p>This one isn't in the app's word list yet.</p>`;
    const base = w && w.v ? w.v[0] : "", m = g.match(/^(“[^”]*”)\s*(.*)$/), rest = m ? m[2].replace(/^[,.;]\s*/, "") : "";
    if (!set && base && bare(base) !== bare(p) && m) return `<p><b>${say({ jp: base })}</b> ${m[1]}</p><p class="tap-n">Here: ${rest.replace(/^in the /, "")}</p>`;
    return m && !set ? `<p><b>${m[1]}</b></p>${rest ? `<p class="tap-n">${rest}</p>` : ""}` : `<p>${g}</p>`;
  }
  let open = null;
  function shut() { if (open) { open.box.remove(); open.w.classList.remove("on"); open.w.removeAttribute("aria-expanded"); open = null; } }
  function show(w) {
    if (open && open.w === w) return shut(); shut();
    const line = w.closest(".tapl"), l = cutUp(line.dataset.src), i = +w.dataset.w, box = document.createElement("div"); box.className = "tapbox"; box.setAttribute("role", "status");
    box.innerHTML = `<div class="tap-h"><b>${ruby(lone(l[i]))}</b><button type="button" data-say aria-label="Hear this word">▶ Hear it</button><button type="button" data-x aria-label="Close">✕</button></div>${meaning(l, i)}${window.MINE && entry(l, i) ? `<button type="button" class="tap-s" data-keep></button>` : ""}`;
    const sv = box.querySelector("[data-keep]"); if (sv) { const en = entry(l, i), lab = () => { const on = MINE.has(en.jp); sv.textContent = on ? "✓ Saved to My words" : "＋ Save word"; sv.classList.toggle("on", on); }; lab(); sv.onclick = e => { e.stopPropagation(); MINE.toggle(en.jp, en.en, line.dataset.src); lab(); }; }
    (line.closest(".lx-tl, p, li") || line).insertAdjacentElement(line.closest("li") ? "beforeend" : "afterend", box); w.classList.add("on"); w.setAttribute("aria-expanded", "true"); open = { w, box };
    box.querySelector("[data-say]").onclick = e => { e.stopPropagation(); A.speak(lone(l[i])); }; box.querySelector("[data-x]").onclick = e => { e.stopPropagation(); shut(); }; box.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  // Capture phase, so tapping a word doesn't also play the whole line.
  document.addEventListener("click", e => { const w = e.target.closest && e.target.closest(".tapw"); if (open && !document.contains(open.w)) open = null; if (w) { e.stopPropagation(); e.preventDefault(); show(w); } }, true);
  document.addEventListener("keydown", e => { const w = e.target.classList && e.target.classList.contains("tapw") ? e.target : null; if (w && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); e.stopPropagation(); show(w); } else if (e.key === "Escape") shut(); }, true);
  document.head.insertAdjacentHTML("beforeend", `<style>.tapw{cursor:pointer;border-radius:6px;padding:2px 1px;-webkit-tap-highlight-color:transparent}.tapw:active,.tapw.on{background:color-mix(in srgb,var(--ai) 26%,transparent);box-shadow:0 2px 0 var(--ai)}.tapbox{margin:4px 0 10px;padding:10px 12px;border:2px solid var(--ai);border-radius:12px;background:var(--panel);color:var(--ink);font-size:16px;line-height:1.5;text-align:left}.tapbox p{margin:6px 0 0}.tapbox .tap-s{margin-top:10px;min-height:44px;padding:6px 14px;border:2px solid var(--ai);border-radius:10px;background:var(--ai);color:var(--on-ai);font-weight:700;font-size:15px}.tapbox .tap-s.on{background:none;color:var(--ai)}.tapbox .tap-n{color:var(--mute);font-size:14.5px}.tap-h{display:flex;align-items:center;gap:8px}.tap-h>b{flex:1;font-size:21px;font-family:var(--jp);line-height:1.7}.tap-h button{min-height:40px;padding:4px 12px;border:2px solid var(--ai);border-radius:10px;background:none;color:var(--ai);font-weight:700;font-size:14px}.tap-h [data-x]{border-color:transparent;color:var(--mute);padding:4px 10px}</style>`);
  window.EXPLAIN = { tap, tapGloss: (l, i) => gloss(lone(l[i]), i, l), word, verb, typed, reading, choice, html, wire, near, sound, pieces, _build: build, _alt: ALT, _role: role, _tail: tailOf, _look: look, enable, _gloss: gloss };
})();
