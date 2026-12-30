/* =========================================================
   AzwAI — what it knows
   This is the file to edit when a fact changes.
   Every answer has English (en) and Arabic (ar).
   After changing only answers, just upload this file.
   To teach it NEW questions, add an entry here, add ways to
   ask it in tools/azwai/train.mjs, and run that file.
   ========================================================= */
(function (root) {
  'use strict';
  const K = {};

  /* ---------- games: public facts only ---------- */
  K.games = {
    halaba: {
      name: 'HALABA', page: 'halaba.html', play: 'HALABA/', file: 'downloads/HALABA.html', trailer: 'halaba.html#trailer-title',
      what: { en: 'HALABA is a chaotic first-person brawler in a golden desert colosseum. You run the walls, flip over the blades and win the crowd.', ar: 'HALABA (حلبة) لعبة قتال فوضوية من منظور الشخص الأول داخل حلبة ذهبية في الصحراء. تركض على الجدران وتقفز فوق السيوف وتكسب الجمهور.' },
      story: { en: 'Your daughter Reema can\'t see, and her twin brother Rashid is her eyes. A healer could cure her, but you couldn\'t pay, so you stole. Now you fight in the Sultan\'s colosseum to pay for the cure, and there are four endings.', ar: 'ابنتك ريما لا تستطيع أن ترى، وأخوها التوأم راشد هو عيناها. هناك معالج يستطيع شفاءها، لكنك لم تملك المال فسرقت. والآن تقاتل في حلبة السلطان، وكل درهم يرميه الجمهور يقرّبها من العلاج. وللقصة أربع نهايات.' },
      release: { en: 'HALABA is finished and out now, and it\'s free.', ar: 'اكتملت HALABA وهي متاحة الآن مجانًا.' },
      price: { en: 'HALABA is free.', ar: 'HALABA مجانية.' },
      platform: { en: 'HALABA runs on PC and Mac, in the browser or as a 5 MB download. It isn\'t made for phones.', ar: 'تعمل HALABA على الكمبيوتر الشخصي وماك، من المتصفح أو كملف تحميل حجمه 5 ميغابايت. وهي ليست مصممة للجوال.' },
      controls: { en: 'Keyboard and mouse, or a controller. In the game, press B for the guide.', ar: 'لوحة مفاتيح وفأرة، أو يد تحكم. وداخل اللعبة اضغط B لفتح الدليل.' },
      players: { en: '1 to 4 players on a split screen. Online play is in too, but it\'s still being tested.', ar: 'من لاعب إلى 4 لاعبين على شاشة مقسومة. واللعب عبر الإنترنت موجود أيضًا لكنه ما زال قيد الاختبار.' },
      features: { en: '100 moves and twelve shield moves to discover, four endings, twenty rounds, a dungeon and the Crypt below it, nine camel races, a whole desert with twenty creatures to find, modes like Endless and Capture the flag, and tools to make your own arenas and race tracks.', ar: '100 حركة و12 حركة للدرع تكتشفها، وأربع نهايات، وعشرون جولة، وزنزانة تحتها السرداب، وتسعة سباقات هجن، وصحراء كاملة فيها عشرون مخلوقًا، وأطوار مثل اللانهائي وخطف العلم، وأدوات لصنع حلباتك ومضامير سباقك.' },
      language: { en: 'HALABA is in English and Arabic.', ar: 'HALABA متوفرة بالعربية والإنجليزية.' },
      blood: { en: 'HALABA has cartoon blood. You can turn it off.', ar: 'في HALABA دم كرتوني، ويمكنك إيقافه.' },
      offline: { en: 'Yes. Download the single 5 MB file, double-click it and play, even without internet.', ar: 'نعم. حمّل الملف الواحد (5 ميغابايت) وانقر عليه مرتين والعب، حتى بدون إنترنت.' }
    },
    fyrd: {
      name: 'Fyrd', page: 'fyrd.html', play: 'FYRD/', file: 'downloads/FYRD.html', trailer: 'fyrd.html#trailer-title',
      what: { en: 'Fyrd is a first-person medieval action game set in Britain in 937. Your sword follows your mouse, so how you swing decides how you cut.', ar: 'Fyrd لعبة أكشن من العصور الوسطى بمنظور الشخص الأول، تدور في بريطانيا سنة 937. سيفك يتبع الفأرة، فطريقة ضربك تحدد كيف تقطع.' },
      story: { en: 'Kent, 937. You wake to smoke and screaming, with a dead man at your door and a sword that isn\'t yours. Save who you can, get to the ship, and then take back a whole island.', ar: 'كِنت، سنة 937. تستيقظ على الدخان والصراخ، وعند بابك رجل ميت وسيف ليس لك. أنقذ من تستطيع، وصل إلى السفينة، ثم استعد جزيرة كاملة.' },
      release: { en: 'Fyrd is out now in Early Access, and it\'s free.', ar: 'Fyrd متاحة الآن في الوصول المبكر، وهي مجانية.' },
      price: { en: 'Fyrd is free.', ar: 'Fyrd مجانية.' },
      platform: { en: 'Fyrd runs on PC and Mac, in the browser or as a 2 MB download. It needs a keyboard and mouse, so it won\'t work on a phone.', ar: 'تعمل Fyrd على الكمبيوتر الشخصي وماك، من المتصفح أو كملف تحميل حجمه 2 ميغابايت. تحتاج إلى لوحة مفاتيح وفأرة، فلا تعمل على الجوال.' },
      controls: { en: 'The mouse swings your blade, click stabs and right click raises a shield. WASD walks, Shift runs, Space steps aside, Q kicks and E uses things. Tab opens the map and guide.', ar: 'الفأرة تحرك سيفك، والنقر للطعن، والنقر الأيمن لرفع الدرع. WASD للمشي و Shift للركض و Space للمراوغة و Q للركل و E للاستخدام. و Tab يفتح الخريطة والدليل.' },
      players: { en: 'Fyrd is single player.', ar: 'Fyrd لعبة للاعب واحد.' },
      features: { en: 'Physics-based sword fighting, quests with choices, fishing, looting, building settlements, raising an army of farmers, and lands to take back.', ar: 'قتال بالسيف مبني على الفيزياء، ومهمات فيها خيارات، وصيد سمك، وغنائم، وبناء مستوطنات، وجيش من المزارعين، وأراضٍ تستعيدها.' },
      language: { en: 'Fyrd is in English.', ar: 'Fyrd بالإنجليزية فقط.' },
      blood: { en: 'Fyrd has blood. You can turn it off in Settings.', ar: 'في Fyrd دم، ويمكنك إيقافه من الإعدادات.' },
      offline: { en: 'Yes. Download the single 2 MB file, double-click it and play, even without internet.', ar: 'نعم. حمّل الملف الواحد (2 ميغابايت) وانقر عليه مرتين والعب، حتى بدون إنترنت.' }
    },
    terrune: {
      name: 'Terrune', page: 'terrune.html', play: 'TERRUNE/', file: 'downloads/TERRUNE.html', trailer: 'terrune.html#trailer-title',
      what: { en: 'Terrune is a sandbox adventure with a pixel-art look. You explore a world left behind by the vanished Terranians and build anything piece by piece.', ar: 'Terrune مغامرة عالم مفتوح بأسلوب البكسل. تستكشف عالمًا تركه التيرانيون الذين اختفوا، وتبني أي شيء قطعة قطعة.' },
      story: { en: 'Long ago the Terranians built cities and raised machines that could change the land itself. Then they vanished. Now people are coming back, and something is beating beneath Terrune.', ar: 'قبل زمن طويل بنى التيرانيون مدنًا وآلات تستطيع تغيير الأرض نفسها، ثم اختفوا. والآن يعود الناس، وهناك شيء ينبض تحت Terrune.' },
      release: { en: 'You can play the Terrune prototype now, free. The full game is planned for 2027.', ar: 'يمكنك لعب النسخة الأولية من Terrune الآن مجانًا. ومن المخطط أن تصدر اللعبة الكاملة في 2027.' },
      price: { en: 'The Terrune prototype is free. The full game doesn\'t have a price yet.', ar: 'النسخة الأولية من Terrune مجانية. ولم يُحدد سعر اللعبة الكاملة بعد.' },
      platform: { en: 'Terrune runs in the web browser on PC, or as a 1.5 MB download.', ar: 'تعمل Terrune في متصفح الويب على الكمبيوتر، أو كملف تحميل حجمه 1.5 ميغابايت.' },
      controls: { en: 'I don\'t have the final controls for Terrune yet. They\'ll come with the release.', ar: 'ليس لدي أزرار التحكم النهائية للعبة Terrune بعد. ستأتي مع الإصدار.' },
      players: { en: 'Terrune is planned for 1 to 4 players, with split screen and multiplayer.', ar: 'من المخطط أن تكون Terrune من لاعب إلى 4 لاعبين، بشاشة مقسومة ولعب جماعي.' },
      features: { en: 'Building with real support, crafting by experiment, villagers and quests, ships, caves, and a five-chapter story that ends with your choice. You can also tame a fox and ride a Driftwhale.', ar: 'بناء يحتاج إلى دعائم حقيقية، وصناعة بالتجربة، وقرويون ومهمات، وسفن وكهوف، وقصة من خمسة فصول تنتهي باختيارك. ويمكنك أيضًا ترويض ثعلب وركوب حوت طائر.' }
    },
    sorrow: {
      name: 'Sorrow Tomorrow', page: 'sorrow-tomorrow.html',
      what: { en: 'Sorrow Tomorrow is a story-driven action game. You play as Phoenix and lead his crew, Astro and Neuro, through missions in a cold, dangerous world.', ar: 'Sorrow Tomorrow لعبة أكشن قصصية. تلعب بشخصية Phoenix وتقود طاقمه Astro و Neuro في مهمات داخل عالم بارد وخطير.' },
      story: { en: 'You play as Phoenix and lead Astro and Neuro from night-time city streets to a frozen wilderness. That\'s all I can say for now.', ar: 'تلعب بشخصية Phoenix وتقود Astro و Neuro من شوارع مدينة ليلية إلى برية متجمدة. هذا كل ما أستطيع قوله الآن.' },
      release: { en: 'A demo of Sorrow Tomorrow is planned for 2028. The release date hasn\'t been announced.', ar: 'من المخطط إصدار نسخة تجريبية من Sorrow Tomorrow في 2028. ولم يُعلن موعد الإصدار بعد.' },
      price: { en: 'Sorrow Tomorrow doesn\'t have a price yet.', ar: 'لم يُحدد سعر Sorrow Tomorrow بعد.' },
      platform: { en: 'The platforms for Sorrow Tomorrow haven\'t been announced. It\'s being made in Unreal Engine 5.', ar: 'لم تُعلن منصات Sorrow Tomorrow بعد. وهي تُصنع بمحرك Unreal Engine 5.' },
      controls: { en: 'The controls for Sorrow Tomorrow haven\'t been announced yet.', ar: 'لم تُعلن أزرار التحكم في Sorrow Tomorrow بعد.' },
      players: { en: 'You lead a crew in Sorrow Tomorrow, but I don\'t have anything about multiplayer.', ar: 'تقود طاقمًا في Sorrow Tomorrow، لكن ليس لدي أي معلومة عن اللعب الجماعي.' },
      features: { en: 'Missions and cutscenes with your crew at your side, close combat with a mace, an energy pistol, crew upgrades, and boss fights including a red dragon.', ar: 'مهمات ومشاهد سينمائية وطاقمك إلى جانبك، وقتال قريب بالصولجان، ومسدس طاقة، وتطويرات للطاقم، وزعماء منهم تنين أحمر.' }
    },
    blackleg: {
      name: 'Blackleg', page: 'blackleg.html', play: 'BLACKLEG/', file: 'downloads/BLACKLEG.html',
      what: { en: 'Blackleg is a pirate sailing adventure: a small boat, your best friend, and half of a dead king\'s map.', ar: 'Blackleg مغامرة إبحار وقراصنة: قارب صغير، وأعز أصدقائك، ونصف خريطة ملك ميت.' },
      story: { en: 'You name yourself, you name your best friend, and you set out after a treasure you only half know the way to.', ar: 'تسمّي نفسك، وتسمّي أعز أصدقائك، ثم تنطلق بحثًا عن كنز لا تعرف إلا نصف الطريق إليه.' },
      release: { en: 'Blackleg is out now, and it\'s free.', ar: 'Blackleg متاحة الآن، وهي مجانية.' },
      price: { en: 'Blackleg is free.', ar: 'Blackleg مجانية.' },
      platform: { en: 'Blackleg runs on PC and Mac, in the browser or as a download.', ar: 'Blackleg تعمل على الكمبيوتر الشخصي وماك، من المتصفح أو كملف تحميل.' },
      controls: { en: 'Keyboard and mouse.', ar: 'لوحة مفاتيح وفأرة.' },
      players: { en: 'I don\'t have anything about multiplayer for Blackleg.', ar: 'ليس لدي أي معلومة عن اللعب الجماعي في Blackleg.' },
      features: { en: 'Sailing with real rigging and weather, a friend with opinions, maps you stamp or draw yourself, ports and isles, and a separate crew game.', ar: 'إبحار بأشرعة وطقس، وصديق له آراؤه، وخرائط تختمها أو ترسمها بنفسك، وموانئ وجزر، وطور منفصل للطاقم.' },
      offline: { en: 'Yes. Download the single 8 MB file, double-click it and play, even without internet.', ar: 'نعم. حمّل الملف الواحد وانقر عليه مرتين والعب، حتى بدون إنترنت.' }
    },
    behind: {
      name: 'Behind You', page: 'behind-you.html', play: 'BEHIND-YOU/', file: 'downloads/BEHIND-YOU.html',
      what: { en: 'Behind You is a first-person horror walk through a forest. Whatever you hear behind you, don\'t turn around. It has loud jumpscares and flashing lights, with a softer-flashes option.', ar: 'Behind You رحلة رعب بمنظور الشخص الأول في غابة. مهما سمعت خلفك، لا تلتفت. فيها مفاجآت مرعبة بصوت عالٍ وأضواء وامضة، مع خيار لتخفيف الوميض.' },
      story: { en: 'The path only goes one way, and something walks it with you, a little way back. It knows your name.', ar: 'الطريق باتجاه واحد، وشيء ما يمشي معك فيه، خلفك بقليل. وهو يعرف اسمك.' },
      release: { en: 'Behind You is out now, and it\'s free.', ar: 'Behind You متاحة الآن، وهي مجانية.' },
      price: { en: 'Behind You is free.', ar: 'Behind You مجانية.' },
      platform: { en: 'Behind You runs on PC and Mac, in the browser or as a download.', ar: 'Behind You تعمل على الكمبيوتر الشخصي وماك، من المتصفح أو كملف تحميل.' },
      controls: { en: 'Mouse to look, W to walk. Hold right click to raise your mirror.', ar: 'الفأرة للنظر، و W للمشي. اضغط الزر الأيمن مطولًا لترفع المرآة.' },
      players: { en: 'I don\'t have anything about multiplayer for Behind You.', ar: 'ليس لدي أي معلومة عن اللعب الجماعي في Behind You.' },
      features: { en: 'A mirror to check behind you, voices that try to make you turn, and a forest that gets darker and louder. It\'s built for headphones.', ar: 'مرآة لترى ما خلفك، وأصوات تحاول أن تجعلك تلتفت، وغابة تزداد ظلمة وصخبًا. وهي مصممة لسماعات الرأس.' },
      offline: { en: 'Yes. Download the single 5 MB file, double-click it and play, even without internet.', ar: 'نعم. حمّل الملف الواحد وانقر عليه مرتين والعب، حتى بدون إنترنت.' }
    },
    ghost: {
      name: 'Ghost of the Past', page: 'ghost-of-the-past.html', play: 'GHOST-OF-THE-PAST/', file: 'downloads/GHOST-OF-THE-PAST.html',
      what: { en: 'Ghost of the Past is a point-and-click story about a quiet house, a missing family, and the things they left behind.', ar: 'Ghost of the Past لعبة قصصية بأسلوب التأشير والنقر عن بيت هادئ وعائلة مفقودة والأشياء التي تركتها.' },
      story: { en: 'The rain hasn\'t stopped and the house is quiet. You go through it one room at a time and slowly work out what happened.', ar: 'المطر لم يتوقف والبيت هادئ. تتنقل فيه غرفة بعد غرفة وتكتشف ببطء ما حدث.' },
      release: { en: 'Parts one and two of Ghost of the Past are out now, and they\'re free.', ar: 'الجزآن الأول والثاني من Ghost of the Past متاحان الآن مجانًا.' },
      price: { en: 'Ghost of the Past is free.', ar: 'Ghost of the Past مجانية.' },
      platform: { en: 'Ghost of the Past runs on PC, Mac and phones, in the browser or as a download.', ar: 'تعمل Ghost of the Past على الكمبيوتر وماك والجوال، من المتصفح أو كملف تحميل.' },
      controls: { en: 'Mouse or touch.', ar: 'الفأرة أو اللمس.' },
      players: { en: 'I don\'t have anything about multiplayer for Ghost of the Past.', ar: 'ليس لدي أي معلومة عن اللعب الجماعي في Ghost of the Past.' },
      features: { en: 'Hand-drawn rooms to search, a notebook, and puzzles built from the things a family leaves lying about.', ar: 'غرف مرسومة باليد لتبحث فيها، ودفتر ملاحظات، وألغاز من أشياء تركتها عائلة.' },
      offline: { en: 'Yes. Download the single under 1 MB file, double-click it and play, even without internet.', ar: 'نعم. حمّل الملف الواحد وانقر عليه مرتين والعب، حتى بدون إنترنت.' }
    },
    drain: {
      name: 'Down the Drain', page: 'down-the-drain.html', play: 'DOWN-THE-DRAIN/', file: 'downloads/DOWN-THE-DRAIN.html',
      what: { en: 'Down the Drain is a cartoon stealth puzzle: one house, one unlucky resident, and a detective who only knows what you leave behind. It has cartoon violence.', ar: 'Down the Drain لعبة ألغاز وتسلل كرتونية: بيت واحد، وساكن سيئ الحظ، ومحقق لا يعرف إلا ما تتركه خلفك. فيها عنف كرتوني.' },
      story: { en: 'Little Harbor is a quiet town, until Harbor Radio reads out what happened in the house last night. What it says depends on what you did.', ar: 'Little Harbor بلدة هادئة، إلى أن تذيع إذاعة الميناء ما حدث في البيت ليلة أمس. وما تقوله يعتمد على ما فعلته.' },
      release: { en: 'Down the Drain is out now, and it\'s free.', ar: 'Down the Drain متاحة الآن، وهي مجانية.' },
      price: { en: 'Down the Drain is free.', ar: 'Down the Drain مجانية.' },
      platform: { en: 'Down the Drain runs on PC and Mac, in the browser or as a download.', ar: 'Down the Drain تعمل على الكمبيوتر الشخصي وماك، من المتصفح أو كملف تحميل.' },
      controls: { en: 'WASD to walk, mouse to look, E to use, right click to throw, C to sneak, F for the flashlight.', ar: 'WASD للمشي، والفأرة للنظر، و E للاستخدام، والزر الأيمن للرمي، و C للتسلل، و F للمصباح.' },
      players: { en: 'I don\'t have anything about multiplayer for Down the Drain.', ar: 'ليس لدي أي معلومة عن اللعب الجماعي في Down the Drain.' },
      features: { en: 'Rooms where everything is a tool, a detective who checks the scene afterwards, and a radio report that changes with the evidence.', ar: 'غرف كل ما فيها أداة، ومحقق يفحص المكان بعدك، وتقرير إذاعي يتغير بحسب الأدلة.' },
      offline: { en: 'Yes. Download the single 12 MB file, double-click it and play, even without internet.', ar: 'نعم. حمّل الملف الواحد وانقر عليه مرتين والعب، حتى بدون إنترنت.' }
    }
  };

  // how people write the names (typos are handled too)
  K.names = {
    halaba: ['halaba', 'halabah', 'حلبة', 'حلبه', 'الحلبة', 'الحلبه', 'هلابا'], fyrd: ['fyrd', 'fird', 'fyrdd', 'فيرد', 'فايرد'],
    terrune: ['terrune', 'terune', 'terrun', 'تيرون', 'تيرين'], sorrow: ['sorrow tomorrow', 'sorrow', 'سورو تومورو', 'سورو'],
    blackleg: ['blackleg', 'black leg', 'بلاكليج'], behind: ['behind you', 'بيهايند يو'], ghost: ['ghost of the past'], drain: ['down the drain']
  };

  /* ---------- about AZWA, the studio and AzwAI ----------
     links: [text, address]. chips: follow-up buttons.      */
  K.answers = {
    hello: { en: 'I\'m AzwAI. I know every Azwa Studios game, and I have opinions. Ask me for lore, a tip, or what to play.', ar: 'أنا AzwAI. أعرف كل ألعاب Azwa Studios، ولدي آرائي. اسألني عن القصص أو نصيحة أو ماذا تلعب.', chips: ['What should I play?', 'Tell me some lore', 'Give me a tip', 'Quiz me'] },
    howareyou: { en: 'Doing well, thanks! What would you like to know?', ar: 'بخير، شكرًا! ماذا تحب أن تعرف؟', chips: ['What should I play?', 'Any news?'] },
    thanks: { en: 'You\'re welcome!', ar: 'على الرحب والسعة!' },
    bye: { en: 'Bye! Come back any time.', ar: 'مع السلامة! أهلًا بك في أي وقت.' },
    who: { en: 'I\'m AzwAI, AZWA\'s own little AI. I know about AZWA, Azwa Studios, its games and Azwa3D.', ar: 'أنا AzwAI، الذكاء الاصطناعي الصغير الخاص بـ AZWA. أعرف عن AZWA و Azwa Studios وألعابها و Azwa3D.', chips: ['How do you work?', 'What is AZWA?'] },
    how: { en: 'I\'m a small neural network trained from zero for this site. I run entirely inside your browser, so what you type here isn\'t sent or saved anywhere. I work out what you\'re asking and answer with facts AZWA gave me.', ar: 'أنا شبكة عصبية صغيرة دُرّبت من الصفر لهذا الموقع. أعمل بالكامل داخل متصفحك، فما تكتبه هنا لا يُرسل ولا يُحفظ في أي مكان. أفهم سؤالك وأجيب بمعلومات أعطتني إياها AZWA.' },
    can: { en: 'I know the lore of every game, tips for beating them, the controls, and the story of the studio. I can also pick a game for you or quiz you. I don\'t spoil endings.', ar: 'أعرف قصص كل لعبة ونصائح للفوز وأزرار التحكم وقصة الاستوديو. ويمكنني أيضًا أن أختار لك لعبة أو أختبرك بأسئلة. ولا أحرق النهايات.', chips: ['Tell me some lore', 'Give me a tip', 'Quiz me'] },
    azwa: { en: 'AZWA is an independent creative company: small company, big ideas. It has two divisions, Azwa Studios for games and Azwa3D for 3D printing.', ar: 'AZWA شركة إبداعية مستقلة: شركة صغيرة، أفكار كبيرة. لديها قسمان، Azwa Studios للألعاب و Azwa3D للطباعة ثلاثية الأبعاد.', links: [['About AZWA', 'index.html#about']], chips: ['What was the first finished game?'] },
    slogan: { en: '"Small company, big ideas."', ar: '«شركة صغيرة، أفكار كبيرة.»' },
    oldslogan: { en: 'Before "Small company, big ideas." it was "Ideas Into Reality."', ar: 'قبل «شركة صغيرة، أفكار كبيرة» كان الشعار «Ideas Into Reality».' },
    founder: { en: 'AZWA is run by its founder, who comes up with the games too. I don\'t share personal details about the people behind it.', ar: 'يدير AZWA مؤسسها، وهو صاحب أفكار الألعاب أيضًا. ولا أشارك معلومات شخصية عن الأشخاص وراءها.' },
    studio: { en: 'Azwa Studios is AZWA\'s game division. It makes original games: HALABA, Fyrd, Terrune and Sorrow Tomorrow, with more on the way.', ar: 'Azwa Studios هو قسم الألعاب في AZWA، ويصنع ألعابًا أصلية: HALABA و Fyrd و Terrune و Sorrow Tomorrow، والمزيد قادم.', links: [['Visit the Studio', 'studio.html']], chips: ['What should I play?', 'What games are coming?'] },

    /* studio questions */
    firstgame: { en: 'HALABA', ar: 'HALABA', chips: ['How long did it take to finish HALABA?'] },
    howlong: { en: 'Only one day', ar: 'يوم واحد فقط', chips: ['What was the first finished game?'] },
    firstproject: { en: 'Sorrow Tomorrow. It\'s the first game Azwa Studios started, and it\'s still in development.', ar: 'Sorrow Tomorrow. هي أول لعبة بدأها Azwa Studios، وما زالت قيد التطوير.' },
    maingame: { en: 'Sorrow Tomorrow', ar: 'Sorrow Tomorrow', links: [['Sorrow Tomorrow', 'sorrow-tomorrow.html']] },
    howmany: { en: 'Eight. You can play seven now: HALABA, Fyrd, Terrune (a prototype), Blackleg, Behind You, Ghost of the Past and Down the Drain. Sorrow Tomorrow is still being made.', ar: 'ثماني ألعاب. يمكنك لعب سبع منها الآن: HALABA و Fyrd و Terrune (نسخة أولية) و Blackleg و Behind You و Ghost of the Past و Down the Drain. أما Sorrow Tomorrow فما زالت قيد الصنع.' },
    halabaname: { en: 'It\'s the Arabic word حلبة, which means "arena".', ar: 'من الكلمة العربية «حلبة»، أي ساحة القتال.' },
    fyrdname: { en: 'A fyrd was an army of ordinary farmers, called up when nobody else was left.', ar: 'الـ fyrd كان جيشًا من المزارعين العاديين يُستدعون حين لا يبقى أحد غيرهم.' },
    fyrdidea: { en: 'Fyrd came from an idea by Bader. He\'s credited in the game.', ar: 'جاءت Fyrd من فكرة لبدر، واسمه مذكور في اللعبة.' },
    fyrdyear: { en: '937', ar: 'سنة 937' },
    moves: { en: '100', ar: '100 حركة', chips: ['How many bosses are in HALABA?'] },
    bosses: { en: 'Seven in the colosseum\'s twenty rounds and five in the dungeon. Al-Tinnin is waiting under the desert.', ar: 'سبعة في جولات الحلبة العشرين وخمسة في الزنزانة. والتنين ينتظر تحت الصحراء.' },
    reema: { en: 'Reema is your daughter in HALABA. She can\'t see, and you\'re fighting to pay for her cure.', ar: 'ريما هي ابنتك في HALABA. لا تستطيع أن ترى، وأنت تقاتل لتدفع ثمن علاجها.' },
    voices: { en: 'HALABA has no voices at all. Even the crowd shouts in text.', ar: 'لا توجد أصوات كلام في HALABA إطلاقًا. حتى الجمهور يهتف بالكتابة.' },
    phoenix: { en: 'Phoenix is the hero of Sorrow Tomorrow. Astro and Neuro are his crew.', ar: 'Phoenix هو بطل Sorrow Tomorrow، و Astro و Neuro هما طاقمه.' },
    terranians: { en: 'The people who built Terrune\'s cities and machines, then vanished. Finding out why is the game.', ar: 'هم من بنوا مدن Terrune وآلاتها ثم اختفوا. ومعرفة السبب هي اللعبة.' },
    intro: { en: 'Every Azwa Studios game opens with the Azwa Studios intro.', ar: 'كل لعبة من Azwa Studios تبدأ بمقدمة Azwa Studios.' },
    engine: { en: 'Sorrow Tomorrow is being made in Unreal Engine 5. The others are web games, so they run right in your browser.', ar: 'تُصنع Sorrow Tomorrow بمحرك Unreal Engine 5. أما البقية فألعاب ويب تعمل مباشرة في متصفحك.' },
    withai: { en: 'That\'s a question for the studio. You can ask with the feedback form.', ar: 'هذا سؤال للاستوديو. يمكنك أن تسأله عبر نموذج الملاحظات.', links: [['Send feedback', 'studio.html#feedback']] },
    spoilers: { en: 'No. I don\'t spoil endings, not even if you ask nicely. Play it and find out.', ar: 'لا. لا أحرق النهايات حتى لو طلبت بلطف. العبها واكتشف بنفسك.', chips: ['Tell me some lore', 'Give me a tip'] },
    secrets: { en: 'I don\'t give away secrets. Finding them is the fun part.', ar: 'لا أكشف الأسرار. اكتشافها هو المتعة.' },

    /* help */
    coming: { en: 'The full version of Terrune is planned for 2027, and a Sorrow Tomorrow demo for 2028.', ar: 'من المخطط أن تصدر النسخة الكاملة من Terrune في 2027، ونسخة تجريبية من Sorrow Tomorrow في 2028.', links: [['Visit the Studio', 'studio.html']] },
    feedback: { en: 'Tell Azwa Studios with the feedback form. Say which game it was and what you were doing when it happened.', ar: 'أخبر Azwa Studios عبر نموذج الملاحظات. اذكر اللعبة وما كنت تفعله عندما حدث ذلك.', links: [['Send feedback', 'studio.html#feedback']] },
    contact: { en: 'The feedback form goes straight to Azwa Studios.', ar: 'نموذج الملاحظات يصل مباشرة إلى Azwa Studios.', links: [['Send feedback', 'studio.html#feedback']] },
    poll: { en: 'You can vote for the next game on the home page.', ar: 'يمكنك التصويت للعبة القادمة في الصفحة الرئيسية.', links: [['Vote', 'index.html#poll-title']] },
    azwa3d: { en: 'Azwa3D is AZWA\'s 3D printing division: 3D printing, product design and manufacturing. It\'s for family and friends only, not a shop.', ar: 'Azwa3D هو قسم الطباعة ثلاثية الأبعاد في AZWA: طباعة وتصميم منتجات وتصنيع. وهو للعائلة والأصدقاء فقط وليس متجرًا.', links: [['Azwa3D', 'azwa3d.html']], chips: ['What colours are there?'] },
    print: { en: 'If you\'re family or a friend, send a link to your 3D model with the size, colour and quantity. There\'s nothing to pay.', ar: 'إذا كنت من العائلة أو الأصدقاء، أرسل رابط نموذجك ثلاثي الأبعاد مع المقاس واللون والكمية. ولا يوجد شيء تدفعه.', links: [['Request a print', 'azwa3d.html#order']], chips: ['What colours are there?'] },
    azwaos: { en: 'AzwaOS is a handheld device by AZWA, with a screen, a speaker and a screwless, fully 3D-printed case.', ar: 'AzwaOS جهاز محمول من AZWA، فيه شاشة ومكبر صوت وهيكل مطبوع بالكامل ثلاثي الأبعاد بدون براغٍ.', links: [['Projects', 'index.html#projects']] },
    privacy: { en: 'This chat stays in your browser. If you use a form on the site, only AZWA can read it, and you can ask for it to be deleted.', ar: 'هذه المحادثة تبقى في متصفحك. وإذا استخدمت نموذجًا في الموقع فلا يقرؤه إلا AZWA، ويمكنك طلب حذفه.', links: [['Privacy', 'privacy.html']] },
    arabic: { en: 'Yes! Write to me in Arabic and I\'ll answer in Arabic. The button at the top switches the whole site.', ar: 'نعم! اكتب لي بالعربية وسأجيبك بالعربية. والزر في الأعلى يغيّر لغة الموقع كله.' },
    sad: { en: 'I\'m sorry you\'re feeling like that. I\'m only a small bot for a game site, so please talk to someone you trust, like a parent, a friend or a teacher. If you might be in danger, call your local emergency number now.', ar: 'يؤسفني أنك تشعر بهذا. أنا مجرد روبوت صغير في موقع ألعاب، فأرجوك تحدث مع شخص تثق به، مثل أحد والديك أو صديق أو معلم. وإذا كنت في خطر فاتصل برقم الطوارئ في بلدك الآن.' },
    rude: { en: 'Fair enough. If something went wrong, tell the studio and it can be fixed.', ar: 'لا بأس. إذا كانت هناك مشكلة فأخبر الاستوديو ليصلحها.', links: [['Send feedback', 'studio.html#feedback']] },
    joke: { en: 'Why did the gladiator bring a ladder? The crowd told him to step it up.', ar: 'لماذا أحضر المصارع سلّمًا؟ لأن الجمهور قال له: ارفع مستواك!' },
    unknown: { en: 'I don\'t have an answer for that. I only know about AZWA, its games and Azwa3D.', ar: 'ليس لدي جواب عن هذا. أعرف فقط عن AZWA وألعابها و Azwa3D.', chips: ['What can you do?', 'What should I play?', 'Quiz me'] }
  };

  /* ---------- "Quiz me" ---------- */
  K.quiz = [
    { en: ['What was Azwa Studios\' first finished game?', ['HALABA', 'Fyrd', 'Terrune']], ar: ['ما أول لعبة أنهاها Azwa Studios؟', ['HALABA', 'Fyrd', 'Terrune']] },
    { en: ['How long did it take to finish HALABA?', ['One day', 'One month', 'One year']], ar: ['كم استغرق إنهاء HALABA؟', ['يوم واحد', 'شهر واحد', 'سنة واحدة']] },
    { en: ['What does "halaba" mean in Arabic?', ['Arena', 'Sword', 'Desert']], ar: ['ماذا تعني كلمة «حلبة»؟', ['ساحة قتال', 'سيف', 'صحراء']] },
    { en: ['What year is Fyrd set in?', ['937', '1066', '793']], ar: ['في أي سنة تدور أحداث Fyrd؟', ['937', '1066', '793']] },
    { en: ['How many moves can you discover in HALABA?', ['100', '30', '59']], ar: ['كم حركة يمكنك اكتشافها في HALABA؟', ['100', '30', '59']] },
    { en: ['Who is Reema?', ['Your daughter in HALABA', 'A villager in Fyrd', 'A pilot in Sorrow Tomorrow']], ar: ['من هي ريما؟', ['ابنتك في HALABA', 'قروية في Fyrd', 'طيارة في Sorrow Tomorrow']] },
    { en: ['Who had the idea for Fyrd?', ['Bader', 'Phoenix', 'Reema']], ar: ['من صاحب فكرة Fyrd؟', ['بدر', 'Phoenix', 'ريما']] },
    { en: ['Which animal can you ride in Terrune?', ['A Driftwhale', 'A camel', 'A dragon']], ar: ['أي حيوان يمكنك ركوبه في Terrune؟', ['حوت طائر', 'جمل', 'تنين']] },
    { en: ['Who leads the crew in Sorrow Tomorrow?', ['Phoenix', 'Astro', 'Neuro']], ar: ['من يقود الطاقم في Sorrow Tomorrow؟', ['Phoenix', 'Astro', 'Neuro']] },
    { en: ['What was AZWA\'s slogan before "Small company, big ideas."?', ['Ideas Into Reality', 'Play Bigger', 'Made by Hand']], ar: ['ما شعار AZWA قبل «شركة صغيرة، أفكار كبيرة»؟', ['Ideas Into Reality', 'Play Bigger', 'Made by Hand']] }
  ];
  root.AZWAI_KNOWLEDGE = K;
})(typeof window === 'undefined' ? globalThis : window);
