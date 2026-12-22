/* ============================================================
   films.js — SHARED catalogue. Single source of truth for film
   metadata, the people who curate, the signed lists, and (curated
   now, live later) JustWatch-style streaming availability.

   Loaded BEFORE each page's own inline <script>, so every page sees
   the same globals and they can never drift:
     CATALOGUE   rich per-film records (title, synopsis, take, where…)
     FILMS       legacy [title, 'Director · Year'] tuples, derived from
                 CATALOGUE — kept so existing consumers (list.html's
                 metaFor) keep working unchanged
     PEOPLE      the example curators
     LISTS       the signed lists (Notebook + people)
     LAND_STILL  slugs that own a landscape still (slug--1.jpg)
     FOLLOWING   which people the demo "you" follows (drives the spine
                 "people you follow" vs "community" split)
   plus helpers: listsWithFilm(slug), essayForFilm(slug).

   Thin records are just {title, meta}. Films with a full page add the
   rest — the film page is built to DEGRADE GRACEFULLY when a field is
   absent (no synopsis, no "take", no credits → those sections simply
   don't render; the always-human "appears in lists" spine carries it).

   Availability is curated here in `where{stream,rent,buy}`. A future
   fetchProviders(slug) can return the SAME shape from TMDB's
   /watch/providers (TMDB licenses this from JustWatch) → the film
   page render is untouched.
   ============================================================ */
(function (global) {
  'use strict';

  const PEOPLE = {
    lena:  { name: 'Lena Okonkwo', handle: '@lenao',  avatarK: 'stalker' },
    marco: { name: 'Marco Veloso', handle: '@veloso', avatarK: 'suspiria' },
    priya: { name: 'Priya Anand',  handle: '@priya',  avatarK: 'portrait-lady-fire' },
  };

  /* the demo viewer's follow graph — Lena and Priya are followed, Marco
     is not, so the spine has both a "people you follow" and a "community"
     section to show off the human-proximity ordering. */
  const FOLLOWING = ['lena', 'priya'];

  /* the viewer themselves — "you". Until now the viewer was implicit
     (the watchlist is "yours", the shelf switches between OTHER people).
     Collaborative lists need to attribute picks to a person, so "you"
     becomes a first-class identity. No photo: rendered as an initials
     chip, which also reads as "this one is me" against the photo avatars. */
  const ME = { id: 'you', name: 'You', handle: '@you', initials: 'Y', me: true };
  /* resolve any contributor id (a PEOPLE key or 'you') to a display record */
  function personById(id) { return id === 'you' ? ME : (PEOPLE[id] || null); }

  /* ---- the catalogue. `meta` ("Director · Year") is retained on every
     record so the legacy tuple map below stays valid. All 36 films are now
     enriched for full film pages (line, synopsis, sits, cast, crew, where;
     ~half carry a signed "take"). `hero` is set only where the wider --2
     still beats the default --1. Films with no landscape still fall back to
     a blurred poster-wash hero. The graceful-degradation path still exists
     in code for any future thin record. ---- */
  const CATALOGUE = {
    'aftersun': {
      title: 'Aftersun', meta: 'Wells · 2022',
      director: 'Charlotte Wells', year: 2022, country: 'United Kingdom · USA',
      runtime: 101, genres: ['Drama'],
      hero: 'aftersun--2',   // the wide poolside still — a calmer header than the --1 close-up
      trailer: 'clips/aftersun.mp4',
      line: 'A holiday remembered through the camcorder that filmed it — and the father it couldn’t quite keep.',
      synopsis: 'Twenty years on, Sophie turns over the DV tapes from a Turkish package holiday with her young father, Calum — searching the footage for the man she was too small at the time to really see.',
      sits: 'Charlotte Wells’ debut sits in the lineage of memory-cinema — a companion to the home-movie ache of Terrence Malick and the quiet devastation of Hirokazu Kore-eda.',
      cast: [['Paul Mescal', 'Calum'], ['Frankie Corio', 'Sophie'], ['Celia Rowlson-Hall', 'Adult Sophie']],
      crew: { Director: 'Charlotte Wells', Writer: 'Charlotte Wells', Cinematography: 'Gregory Oke', Editor: 'Blair McClendon' },
      take: { who: 'theo', by: 'Theo Park', role: 'Notebook editor', essay: 'aftersun-home-movies',
        quote: 'The home video is the film’s storyteller — and an unreliable one. It keeps the holiday and loses the man inside it.' },
      where: { stream: [{ name: 'MUBI' }, { name: 'Criterion Channel' }], rent: [{ name: 'Apple TV' }, { name: 'Amazon' }], buy: [{ name: 'Apple TV' }] },
    },
    'stalker': {
      title: 'Stalker', meta: 'Tarkovsky · 1979',
      director: 'Andrei Tarkovsky', year: 1979, country: 'Soviet Union',
      runtime: 162, genres: ['Science Fiction', 'Drama'],
      line: 'A guide leads two men into the Zone, where the room at the centre grants your truest wish — which is exactly the danger.',
      synopsis: 'On the edge of a forbidden, abandoned territory, a Stalker risks everything to lead a Writer and a Professor toward a room said to fulfil one’s deepest desire. The journey is slow, wet, and interior.',
      sits: 'Tarkovsky’s last Soviet film, and the keystone of slow cinema — duration as a spiritual test the camera refuses to fail.',
      cast: [['Alexander Kaidanovsky', 'Stalker'], ['Anatoly Solonitsyn', 'Writer'], ['Nikolai Grinko', 'Professor'], ['Alisa Freindlich', 'Stalker’s Wife']],
      crew: { Director: 'Andrei Tarkovsky', Writers: 'Arkady & Boris Strugatsky', Cinematography: 'Alexander Knyazhinsky' },
      take: { who: 'dana', by: 'Dana Mercer', role: 'Notebook editor', essay: 'long-take-patience',
        quote: 'The Zone asks for patience and repays it. The camera refuses to blink first — and somewhere in that refusal, the film turns from endurance into prayer.' },
      where: { stream: [{ name: 'Criterion Channel' }, { name: 'Kanopy' }, { name: 'MUBI' }], rent: [{ name: 'Apple TV' }], buy: [] },
    },
    'parasite': {
      title: 'Parasite', meta: 'Bong · 2019',
      director: 'Bong Joon-ho', year: 2019, country: 'South Korea',
      runtime: 132, genres: ['Drama', 'Thriller'],
      hero: 'parasite--1',   // the empty modernist living room — a calmer landscape header
      line: 'A poor family talks its way, one forged credential at a time, into the home of a rich one — until the house gives up a secret of its own.',
      synopsis: 'The Kims, scraping by in a semi-basement, scheme their way into employment with the wealthy Park family one job at a time — a con that holds only until the house reveals what has been living beneath it.',
      sits: 'Bong Joon-ho’s Palme d’Or and Best Picture winner — a tragicomedy of class that slides from heist farce into something far darker, all inside one impeccable house.',
      cast: [['Song Kang-ho', 'Ki-taek'], ['Lee Sun-kyun', 'Mr. Park'], ['Cho Yeo-jeong', 'Mrs. Park'], ['Choi Woo-shik', 'Ki-woo'], ['Park So-dam', 'Ki-jung']],
      crew: { Director: 'Bong Joon-ho', Writers: 'Bong Joon-ho & Han Jin-won', Cinematography: 'Hong Kyung-pyo', Editor: 'Yang Jin-mo' },
      take: { who: 'theo', by: 'Theo Park', role: 'Notebook editor',
        quote: 'It begins as the most elegant heist comedy of the decade and ends somewhere underground — Bong builds a perfect house just to show you the staircase beneath it.' },
      where: { stream: [{ name: 'MUBI' }, { name: 'Max' }], rent: [{ name: 'Apple TV' }, { name: 'Amazon' }], buy: [{ name: 'Apple TV' }] },
    },
    'past-lives': {
      title: 'Past Lives', meta: 'Song · 2023',
      director: 'Celine Song', year: 2023, country: 'USA · South Korea',
      runtime: 106, genres: ['Romance', 'Drama'],
      hero: 'past-lives--2',
      line: 'Two childhood friends, separated by an ocean and twenty-four years, sit across a table and weigh the lives they didn’t live.',
      synopsis: 'Nora and Hae Sung were inseparable as children in Seoul before her family emigrated. Two decades later they reunite for a week in New York, confronting the pull of what might have been.',
      sits: 'Celine Song’s debut — a film about in-yun, the Korean idea of providence across lifetimes, told with the restraint of the great melodramatists.',
      cast: [['Greta Lee', 'Nora'], ['Teo Yoo', 'Hae Sung'], ['John Magaro', 'Arthur']],
      crew: { Director: 'Celine Song', Writer: 'Celine Song', Cinematography: 'Shabier Kirchner', Editor: 'Keith Fraase' },
      take: { who: 'priya', by: 'Priya Anand', role: 'a member you follow', essay: 'warmth-not-lesser',
        quote: 'It found me on a train and undid me. Warmth is not a lesser feeling — this is the film that taught me to stop apologising for being moved.' },
      where: { stream: [{ name: 'MUBI' }, { name: 'Paramount+' }], rent: [{ name: 'Apple TV' }, { name: 'Amazon' }], buy: [{ name: 'Apple TV' }] },
    },
    'portrait-lady-fire': {
      title: 'Portrait of a Lady on Fire', meta: 'Sciamma · 2019',
      director: 'Céline Sciamma', year: 2019, country: 'France',
      runtime: 122, genres: ['Romance', 'Drama'],
      hero: 'portrait-lady-fire--2',
      line: 'A painter is hired to portray a reluctant bride in secret — and looking becomes its own kind of love.',
      synopsis: 'On an isolated Breton island in the late 18th century, Marianne is commissioned to paint Héloïse’s wedding portrait without her knowing. Watching turns to being watched, and a brief, total love takes hold.',
      sits: 'Sciamma’s study of the female gaze — a companion piece to the great two-hander romances, where absence is rendered as carefully as presence.',
      cast: [['Noémie Merlant', 'Marianne'], ['Adèle Haenel', 'Héloïse'], ['Luàna Bajrami', 'Sophie']],
      crew: { Director: 'Céline Sciamma', Writer: 'Céline Sciamma', Cinematography: 'Claire Mathon' },
      where: { stream: [{ name: 'Hulu' }, { name: 'Criterion Channel' }], rent: [{ name: 'Apple TV' }], buy: [{ name: 'Apple TV' }] },
    },
    'in-the-mood-for-love': {
      title: 'In the Mood for Love', meta: 'Wong Kar-wai · 2000',
      director: 'Wong Kar-wai', year: 2000, country: 'Hong Kong',
      runtime: 98, genres: ['Romance', 'Drama'],
      trailer: 'clips/in-the-mood-for-love.mp4',
      line: 'Two neighbours discover their spouses are having an affair — and, refusing to be like them, fall into something quieter and more devastating.',
      synopsis: 'In 1962 Hong Kong, Mr Chow and Mrs Chan rent adjacent rooms and slowly realise their absent spouses are involved with each other. Their restraint becomes its own slow-burning intimacy.',
      sits: 'The high-water mark of mood cinema — Christopher Doyle’s smeared neon and Shigeru Umebayashi’s waltz turned longing into a genre of one.',
      cast: [['Tony Leung', 'Chow Mo-wan'], ['Maggie Cheung', 'Su Li-zhen']],
      crew: { Director: 'Wong Kar-wai', Writer: 'Wong Kar-wai', Cinematography: 'Christopher Doyle · Mark Lee Ping-bing' },
      where: { stream: [{ name: 'Criterion Channel' }, { name: 'Max' }], rent: [{ name: 'Apple TV' }], buy: [{ name: 'Apple TV' }] },
    },
    'jeanne-dielman': {
      title: 'Jeanne Dielman, 23 Quai du Commerce', meta: 'Akerman · 1975',
      director: 'Chantal Akerman', year: 1975, country: 'Belgium · France',
      runtime: 201, genres: ['Drama'],
      hero: 'jeanne-dielman--2',
      line: 'Three days in the life of a widow, in real time — until the smallest break in routine becomes unbearable.',
      synopsis: 'A widowed mother keeps house, raises her son, and sees clients in her Brussels apartment. Akerman films the chores in full, until a dropped stitch in the routine detonates.',
      sits: 'Voted the greatest film ever made in the 2022 Sight & Sound poll — the founding text of durational, domestic, feminist cinema.',
      cast: [['Delphine Seyrig', 'Jeanne Dielman']],
      crew: { Director: 'Chantal Akerman', Writer: 'Chantal Akerman', Cinematography: 'Babette Mangolte' },
      where: { stream: [{ name: 'Criterion Channel' }, { name: 'Max' }], rent: [], buy: [] },
    },
    'mulholland-drive': {
      title: 'Mulholland Drive', meta: 'Lynch · 2001',
      director: 'David Lynch', year: 2001, country: 'USA · France',
      runtime: 147, genres: ['Mystery', 'Thriller'],
      line: 'A bright-eyed actress and an amnesiac woman chase an identity through a Los Angeles that keeps rewriting itself.',
      synopsis: 'After a car crash on Mulholland Drive, a dark-haired woman with no memory takes refuge with aspiring star Betty. Their search for who she is folds Hollywood into a dream that curdles.',
      sits: 'Lynch’s great Hollywood nightmare — the film that topped the BBC’s 21st-century poll, where logic dissolves and dread takes its place.',
      cast: [['Naomi Watts', 'Betty / Diane'], ['Laura Harring', 'Rita / Camilla'], ['Justin Theroux', 'Adam']],
      crew: { Director: 'David Lynch', Writer: 'David Lynch', Cinematography: 'Peter Deming' },
      where: { stream: [{ name: 'Criterion Channel' }, { name: 'Max' }], rent: [{ name: 'Apple TV' }], buy: [{ name: 'Apple TV' }] },
    },

    /* ---- the rest of the catalogue, enriched. Most carry the full page;
       a handful are intentionally left without an "Our take" so the
       graceful-degradation path stays visible. `hero` is added by the
       hero-still pass where the wider --2 still beats the default --1. ---- */
    'mirror': {
      title: 'Mirror', meta: 'Tarkovsky · 1975',
      director: 'Andrei Tarkovsky', year: 1975, country: 'Soviet Union', runtime: 107, genres: ['Drama'],
      hero: 'mirror--2',
      line: 'A dying man’s memories surface out of order — wind through a field, a barn on fire, his mother’s face at every age.',
      synopsis: 'On what may be his deathbed, an unseen narrator drifts through childhood, his mother, the war and his own failed marriage, the same actress playing wife and mother across time.',
      sits: 'Tarkovsky’s most personal and least linear film — cinema built the way memory actually works, by association rather than plot.',
      cast: [['Margarita Terekhova', 'Mother / Natalia'], ['Ignat Daniltsev', 'Ignat / Alexei'], ['Alla Demidova', 'Lisa']],
      crew: { Director: 'Andrei Tarkovsky', Writers: 'Andrei Tarkovsky · Aleksandr Misharin', Cinematography: 'Georgy Rerberg' },
      take: { who: 'theo', by: 'Theo Park', role: 'Notebook editor',
        quote: 'Memory doesn’t run in order, so neither does Tarkovsky. Wind through grass, a barn on fire, a mother’s face — assembled the way the mind actually keeps a life.' },
      where: { stream: [{ name: 'Criterion Channel' }, { name: 'Max' }], rent: [{ name: 'Apple TV' }], buy: [] },
    },
    'tree-of-life': {
      title: 'The Tree of Life', meta: 'Malick · 2011',
      director: 'Terrence Malick', year: 2011, country: 'USA', runtime: 139, genres: ['Drama'],
      line: 'One Texas boyhood, set against the birth of the universe — and somehow the small grief is the bigger one.',
      synopsis: 'A man recalls growing up in 1950s Waco between a tender mother and a thwarted, severe father, his memories opening out into the creation of the cosmos and back to a single family’s loss.',
      sits: 'Malick’s Palme d’Or-winner — the most unembarrassed reach for awe in modern American cinema, whispered rather than declaimed.',
      cast: [['Brad Pitt', 'Mr O’Brien'], ['Jessica Chastain', 'Mrs O’Brien'], ['Sean Penn', 'Jack']],
      crew: { Director: 'Terrence Malick', Writer: 'Terrence Malick', Cinematography: 'Emmanuel Lubezki' },
      take: { who: 'theo', by: 'Theo Park', role: 'Notebook editor',
        quote: 'Malick reaches for everything — childhood, grief, the literal cosmos — and somehow holds it in a whisper. Few films are this unembarrassed by awe.' },
      where: { stream: [{ name: 'Criterion Channel' }], rent: [{ name: 'Apple TV' }, { name: 'Amazon' }], buy: [{ name: 'Apple TV' }] },
    },
    'satantango': {
      title: 'Sátántangó', meta: 'Tarr · 1994',
      director: 'Béla Tarr', year: 1994, country: 'Hungary', runtime: 439, genres: ['Drama'],
      line: 'Seven and a half hours in a dying collective farm, where a dead man returns and the rain never once stops.',
      synopsis: 'On a ruined Hungarian estate, villagers wait out the mud and the booze until a charismatic swindler thought dead walks back in with a plan. Tarr films it in long, circling takes across twelve chapters.',
      sits: 'The summit of slow cinema — adapted from Krasznahorkai, structured like a tango: six steps forward, six back.',
      cast: [['Mihály Víg', 'Irimiás'], ['Putyi Horváth', 'Petrina'], ['Erika Bók', 'Estike']],
      crew: { Director: 'Béla Tarr · Ágnes Hranitzky', Writer: 'László Krasznahorkai', Cinematography: 'Gábor Medvigy' },
      take: { who: 'lena', by: 'Lena Okonkwo', role: 'a member you follow',
        quote: 'Seven hours and the rain never stops. Clear an evening; clear two. By the end the duration isn’t something you endure — it’s the only honest way to tell this.' },
      where: { stream: [{ name: 'MUBI' }], rent: [{ name: 'Apple TV' }], buy: [] },
    },
    'brighter-summer-day': {
      title: 'A Brighter Summer Day', meta: 'Yang · 1991',
      director: 'Edward Yang', year: 1991, country: 'Taiwan', runtime: 237, genres: ['Drama', 'Crime'],
      line: 'A teenager drifts between rival gangs in 1960s Taipei, until the tenderness curdles into a crime.',
      synopsis: 'Among the children of mainland émigrés in early-’60s Taiwan, quiet schoolboy Si’r falls in with street gangs and for a girl named Ming, in an epic that builds, almost imperceptibly, toward tragedy.',
      sits: 'Yang’s sprawling masterpiece — a whole displaced society held in one adolescent heartbreak.',
      cast: [['Chang Chen', 'Si’r'], ['Lisa Yang', 'Ming'], ['Chang Kuo-chu', 'Father']],
      crew: { Director: 'Edward Yang', Writer: 'Edward Yang', Cinematography: 'Zhang Huigong · Li Longyu' },
      where: { stream: [{ name: 'Criterion Channel' }], rent: [], buy: [] },
    },
    'taste-of-cherry': {
      title: 'Taste of Cherry', meta: 'Kiarostami · 1997',
      director: 'Abbas Kiarostami', year: 1997, country: 'Iran', runtime: 95, genres: ['Drama'],
      hero: 'taste-of-cherry--2',
      line: 'A man drives the hills above Tehran looking for someone to bury him — and keeps finding reasons to live.',
      synopsis: 'Mr Badii circles the dusty outskirts of the city, offering strangers money to fill in his grave should he go through with his plan. Each passenger answers his request with a different argument for being alive.',
      sits: 'Kiarostami’s Palme d’Or-winner — a film of car windows and conversation that hands its biggest question straight to you.',
      cast: [['Homayoun Ershadi', 'Mr Badii'], ['Abdolrahman Bagheri', 'Mr Bagheri']],
      crew: { Director: 'Abbas Kiarostami', Writer: 'Abbas Kiarostami', Cinematography: 'Homayoun Payvar' },
      take: { who: 'lena', by: 'Lena Okonkwo', role: 'a member you follow',
        quote: 'A car, a road, a question repeated until it changes meaning. Kiarostami lets the silence answer, and trusts you to sit in it.' },
      where: { stream: [{ name: 'Criterion Channel' }, { name: 'Max' }], rent: [{ name: 'Apple TV' }], buy: [] },
    },
    'turin-horse': {
      title: 'The Turin Horse', meta: 'Tarr · 2011',
      director: 'Béla Tarr', year: 2011, country: 'Hungary', runtime: 146, genres: ['Drama'],
      line: 'A farmer, his daughter and a failing horse, six days at the end of the world, the wind never letting up.',
      synopsis: 'On a wind-scoured plain, an old man and his daughter repeat the same hard chores as the well runs dry, the lamps fail and the horse refuses to move. Tarr’s announced final film, told in thirty long takes.',
      sits: 'Tarr’s farewell to cinema — an apocalypse rendered as routine, stripped to almost nothing.',
      cast: [['János Derzsi', 'Ohlsdorfer'], ['Erika Bók', 'Daughter']],
      crew: { Director: 'Béla Tarr · Ágnes Hranitzky', Writer: 'László Krasznahorkai', Cinematography: 'Fred Kelemen' },
      where: { stream: [{ name: 'Kanopy' }], rent: [{ name: 'Apple TV' }], buy: [{ name: 'Apple TV' }] },
    },
    'vitalina-varela': {
      title: 'Vitalina Varela', meta: 'Costa · 2019',
      director: 'Pedro Costa', year: 2019, country: 'Portugal', runtime: 124, genres: ['Drama'],
      line: 'A Cape Verdean woman arrives in Lisbon for her husband’s funeral, decades too late, to a house full of his absence.',
      synopsis: 'Vitalina lands three days after the burial of the husband who left her behind, moving through the unlit slums of Lisbon — playing a version of herself in images carved out of near-total darkness.',
      sits: 'Costa’s Locarno-winner — portraiture as chiaroscuro painting, where the marginalised are lit like saints.',
      cast: [['Vitalina Varela', 'Vitalina'], ['Ventura', 'Priest']],
      crew: { Director: 'Pedro Costa', Writer: 'Pedro Costa', Cinematography: 'Leonardo Simões' },
      where: { stream: [{ name: 'MUBI' }], rent: [{ name: 'Apple TV' }], buy: [] },
    },
    'goodbye-dragon-inn': {
      title: 'Goodbye, Dragon Inn', meta: 'Tsai · 2003',
      director: 'Tsai Ming-liang', year: 2003, country: 'Taiwan', runtime: 82, genres: ['Drama'],
      hero: 'goodbye-dragon-inn--2',
      line: 'On its last rainy night, a crumbling movie palace plays a martial-arts classic to a handful of ghosts and strays.',
      synopsis: 'As a vast Taipei cinema closes for good, a limping ticket-seller, a lonely projectionist and a few drifting patrons haunt its corridors during a final screening of King Hu’s Dragon Inn.',
      sits: 'Tsai’s elegy for moviegoing itself — barely any dialogue, and one of the great films about the rooms we watch films in.',
      cast: [['Chen Shiang-chyi', 'Ticket woman'], ['Lee Kang-sheng', 'Projectionist']],
      crew: { Director: 'Tsai Ming-liang', Writer: 'Tsai Ming-liang', Cinematography: 'Liao Pen-jung' },
      where: { stream: [{ name: 'MUBI' }, { name: 'Metrograph' }], rent: [{ name: 'Apple TV' }], buy: [] },
    },
    'news-from-home': {
      title: 'News from Home', meta: 'Akerman · 1977',
      director: 'Chantal Akerman', year: 1977, country: 'Belgium · France', runtime: 88, genres: ['Documentary'],
      line: 'Static shots of 1970s New York, over which a daughter reads her mother’s anxious letters from home.',
      synopsis: 'Akerman films the streets, subways and storefronts of the city where she’s living, while in voiceover she reads the letters her mother sent from Brussels — longing and reproach laid over indifferent concrete.',
      sits: 'Akerman’s great city-symphony of distance — the gap between where you went and who you left.',
      cast: [],
      crew: { Director: 'Chantal Akerman', Writer: 'Chantal Akerman', Cinematography: 'Babette Mangolte' },
      where: { stream: [{ name: 'Criterion Channel' }], rent: [], buy: [] },
    },
    'suspiria': {
      title: 'Suspiria', meta: 'Argento · 1977',
      director: 'Dario Argento', year: 1977, country: 'Italy', runtime: 92, genres: ['Horror'],
      line: 'An American ballet student arrives at a German dance academy that turns out to be run by witches — and lit like a nightmare.',
      synopsis: 'Suzy Bannion enrols at a prestigious Freiburg dance school where pupils start dying in baroque, impossible ways. Argento drowns the mystery in primary-colour gels and Goblin’s shrieking score.',
      sits: 'The high-water mark of Italian horror — a film where the colour and the sound are the plot.',
      cast: [['Jessica Harper', 'Suzy Bannion'], ['Stefania Casini', 'Sara'], ['Alida Valli', 'Miss Tanner']],
      crew: { Director: 'Dario Argento', Writers: 'Dario Argento · Daria Nicolodi', Cinematography: 'Luciano Tovoli', Music: 'Goblin' },
      take: { who: 'marco', by: 'Marco Veloso', role: 'a member',
        quote: 'The colour is the plot. Argento lights a ballet school like a crime against the eye, and you submit to it. Turn every lamp off and let the red win.' },
      where: { stream: [{ name: 'Tubi' }, { name: 'AMC+' }], rent: [{ name: 'Apple TV' }], buy: [{ name: 'Apple TV' }] },
    },
    'possession': {
      title: 'Possession', meta: 'Żuławski · 1981',
      director: 'Andrzej Żuławski', year: 1981, country: 'France · West Germany', runtime: 124, genres: ['Horror', 'Drama'],
      line: 'A marriage detonates in Cold-War Berlin, and the wife’s affair turns out to be with something not quite human.',
      synopsis: 'When Mark returns from a long trip, his wife Anna asks for a divorce and spirals into violent, inexplicable behaviour. His search for her lover leads somewhere monstrous, in a film that treats a breakup as full-body horror.',
      sits: 'A singular object — domestic collapse staged at operatic, terrifying pitch, anchored by the most committed performance in the genre.',
      cast: [['Isabelle Adjani', 'Anna / Helen'], ['Sam Neill', 'Mark']],
      crew: { Director: 'Andrzej Żuławski', Writer: 'Andrzej Żuławski', Cinematography: 'Bruno Nuytten' },
      take: { who: 'marco', by: 'Marco Veloso', role: 'a member',
        quote: 'Adjani in that subway is the most committed performance ever filmed — a body refusing to stay a metaphor. I have never fully recovered.' },
      where: { stream: [{ name: 'Metrograph' }, { name: 'Shudder' }], rent: [{ name: 'Apple TV' }], buy: [] },
    },
    'climax': {
      title: 'Climax', meta: 'Noé · 2018',
      director: 'Gaspar Noé', year: 2018, country: 'France', runtime: 97, genres: ['Horror', 'Drama'],
      line: 'A dance troupe’s after-party turns to mass hysteria once someone spikes the sangria — one long descent, no way to stop it.',
      synopsis: 'After a triumphant rehearsal in a snowbound studio, a company of dancers drinks, gossips and flirts — until the punch reveals itself to be laced with acid and the night corkscrews into collective nightmare.',
      sits: 'Noé at his most controlled and most punishing — a horror movie that’s also some of the best dancing ever filmed.',
      cast: [['Sofia Boutella', 'Selva'], ['Romain Guillermic', 'David']],
      crew: { Director: 'Gaspar Noé', Writer: 'Gaspar Noé', Cinematography: 'Benoît Debie' },
      take: { who: 'marco', by: 'Marco Veloso', role: 'a member',
        quote: 'Do not pause it once it starts — you won’t be able to anyway. A rehearsal that descends, one long red corridor at a time, into hell.' },
      where: { stream: [{ name: 'MUBI' }, { name: 'Kanopy' }], rent: [{ name: 'Apple TV' }], buy: [] },
    },
    'enter-the-void': {
      title: 'Enter the Void', meta: 'Noé · 2009',
      director: 'Gaspar Noé', year: 2009, country: 'France', runtime: 161, genres: ['Drama'],
      line: 'A small-time dealer is shot in a Tokyo nightclub, and the film keeps going — floating out of his body and over the neon.',
      synopsis: 'Told from inside the eyes (and then the drifting spirit) of a young American in Tokyo, the film follows his death, his memories and his sister’s grief through an unbroken hallucination of light.',
      sits: 'Noé’s first-person trip — a near-death experience rendered as pure cinema, exhausting and unlike anything else.',
      cast: [['Nathaniel Brown', 'Oscar'], ['Paz de la Huerta', 'Linda']],
      crew: { Director: 'Gaspar Noé', Writer: 'Gaspar Noé', Cinematography: 'Benoît Debie' },
      take: { who: 'marco', by: 'Marco Veloso', role: 'a member',
        quote: 'Neon as a near-death experience. Noé puts you behind the eyes and never lets you blink. Not a film you watch so much as one you survive.' },
      where: { stream: [{ name: 'Kanopy' }], rent: [{ name: 'Apple TV' }], buy: [] },
    },
    'mandy': {
      title: 'Mandy', meta: 'Cosmatos · 2018',
      director: 'Panos Cosmatos', year: 2018, country: 'USA', runtime: 121, genres: ['Horror', 'Action'],
      hero: 'mandy--2',
      line: 'A logger’s quiet life is destroyed by a cult, and his revenge plays out as a blood-red heavy-metal fever dream.',
      synopsis: 'In the woods of 1983, Red and Mandy live in peace until a deranged sect and a gang of demonic bikers shatter it. What follows is a hand-forged-axe rampage drenched in crimson light and grief.',
      sits: 'Cosmatos’s cult sensation — Nicolas Cage unleashed inside a Jóhann Jóhannsson score, the year’s most committed midnight movie.',
      cast: [['Nicolas Cage', 'Red Miller'], ['Andrea Riseborough', 'Mandy'], ['Linus Roache', 'Jeremiah']],
      crew: { Director: 'Panos Cosmatos', Writer: 'Panos Cosmatos · Aaron Stewart-Ahn', Cinematography: 'Benjamin Loeb', Music: 'Jóhann Jóhannsson' },
      where: { stream: [{ name: 'Shudder' }], rent: [{ name: 'Apple TV' }], buy: [{ name: 'Apple TV' }] },
    },
    'hausu': {
      title: 'Hausu', meta: 'Obayashi · 1977',
      director: 'Nobuhiko Obayashi', year: 1977, country: 'Japan', runtime: 88, genres: ['Horror', 'Comedy'],
      line: 'Seven schoolgirls visit a country aunt’s house that proceeds, gleefully, to eat them one by one.',
      synopsis: 'A girl nicknamed Gorgeous brings six friends to her ailing aunt’s remote home, where a hungry piano, a flying severed head and a possessed cat dispatch them in handmade, hallucinatory effects.',
      sits: 'A pop-art haunted-house cartoon like nothing before it — childlike, deranged, and weirdly beautiful.',
      cast: [['Kimiko Ikegami', 'Gorgeous'], ['Kumiko Ohba', 'Fantasy']],
      crew: { Director: 'Nobuhiko Obayashi', Writer: 'Chiho Katsura', Cinematography: 'Yoshitaka Sakamoto' },
      where: { stream: [{ name: 'Criterion Channel' }, { name: 'Max' }], rent: [{ name: 'Apple TV' }], buy: [] },
    },
    'beyond-black-rainbow': {
      title: 'Beyond the Black Rainbow', meta: 'Cosmatos · 2010',
      director: 'Panos Cosmatos', year: 2010, country: 'Canada', runtime: 110, genres: ['Science Fiction', 'Horror'],
      line: 'Inside a 1983 New-Age institute, a sinister therapist keeps a silent young woman sedated and captive.',
      synopsis: 'At the Arboria Institute, Dr Nyle holds a psychically gifted girl prisoner behind glass, the whole film bathed in the analog glow and synth dread of an imagined VHS past.',
      sits: 'Cosmatos’s hypnotic debut — less a story than an atmosphere, a Kubrickian acid trip in amber and red.',
      cast: [['Michael Rogers', 'Dr Barry Nyle'], ['Eva Allan', 'Elena']],
      crew: { Director: 'Panos Cosmatos', Writer: 'Panos Cosmatos', Cinematography: 'Norm Li' },
      where: { stream: [{ name: 'Shudder' }], rent: [{ name: 'Apple TV' }], buy: [] },
    },
    'tetsuo': {
      title: 'Tetsuo: The Iron Man', meta: 'Tsukamoto · 1989',
      director: 'Shinya Tsukamoto', year: 1989, country: 'Japan', runtime: 67, genres: ['Horror', 'Science Fiction'],
      line: 'A salaryman starts sprouting metal from his skin, and the city around him turns industrial nightmare.',
      synopsis: 'After a hit-and-run, an ordinary office worker finds scrap iron erupting through his body, locking him into a grotesque, erotic war with a man who can will metal into flesh. Shot in frantic black-and-white stop-motion.',
      sits: 'The founding text of Japanese cyberpunk — 67 minutes of clanging, kinetic body horror on a shoestring.',
      cast: [['Tomorowo Taguchi', 'Man'], ['Kei Fujiwara', 'Woman']],
      crew: { Director: 'Shinya Tsukamoto', Writer: 'Shinya Tsukamoto', Cinematography: 'Shinya Tsukamoto' },
      where: { stream: [{ name: 'Kanopy' }, { name: 'Arrow' }], rent: [{ name: 'Apple TV' }], buy: [] },
    },
    'titane': {
      title: 'Titane', meta: 'Ducournau · 2021',
      director: 'Julia Ducournau', year: 2021, country: 'France', runtime: 108, genres: ['Drama', 'Horror'],
      hero: 'titane--2',
      line: 'A woman with a titanium plate in her skull, a serial killer and an unlikely father — gender and metal melting together.',
      synopsis: 'After a childhood crash leaves her with a metal plate, Alexia becomes a dancer, a murderer and, on the run, the false son of a grieving fire captain — in a body-horror fable about violence and tenderness.',
      sits: 'Ducournau’s Palme d’Or-winner — transgressive and, improbably, deeply moving by the end.',
      cast: [['Agathe Rousselle', 'Alexia'], ['Vincent Lindon', 'Vincent']],
      crew: { Director: 'Julia Ducournau', Writer: 'Julia Ducournau', Cinematography: 'Ruben Impens' },
      where: { stream: [{ name: 'Hulu' }, { name: 'MUBI' }], rent: [{ name: 'Apple TV' }], buy: [] },
    },
    'neon-demon': {
      title: 'The Neon Demon', meta: 'Refn · 2016',
      director: 'Nicolas Winding Refn', year: 2016, country: 'USA · France · Denmark', runtime: 117, genres: ['Horror'],
      line: 'A teenage model arrives in Los Angeles, where her beauty makes her prey for the women who can’t have it.',
      synopsis: 'Sixteen-year-old Jesse rises fast through the LA fashion world, drawing the envy of jaded models and a predatory make-up artist, in a glossy, glacial horror about the literal consumption of beauty.',
      sits: 'Refn at his most divisive — style as content, a runway lit like an altar to be sacrificed on.',
      cast: [['Elle Fanning', 'Jesse'], ['Jena Malone', 'Ruby'], ['Abbey Lee', 'Sarah']],
      crew: { Director: 'Nicolas Winding Refn', Writer: 'Nicolas Winding Refn', Cinematography: 'Natasha Braier', Music: 'Cliff Martinez' },
      where: { stream: [{ name: 'Amazon' }], rent: [{ name: 'Apple TV' }], buy: [] },
    },
    'society': {
      title: 'Society', meta: 'Yuzna · 1989',
      director: 'Brian Yuzna', year: 1989, country: 'USA', runtime: 99, genres: ['Horror'],
      hero: 'society--2',
      line: 'A Beverly Hills teen suspects his family is hiding something — and the rich, it turns out, really do feed on everyone else.',
      synopsis: 'Bill never felt he fit with his wealthy family, and he’s right: the upper class are a separate species who literally absorb the poor, building to one of practical-effects’ most notorious finales.',
      sits: 'A gleeful class-war creature feature — its melting-orgy climax is a Screaming Mad George set piece for the ages.',
      cast: [['Billy Warlock', 'Bill Whitney'], ['Devin DeVasquez', 'Clarissa']],
      crew: { Director: 'Brian Yuzna', Writer: 'Woody Keith · Rick Fry', Cinematography: 'Rick Fichter' },
      where: { stream: [{ name: 'Shudder' }, { name: 'Arrow' }], rent: [{ name: 'Apple TV' }], buy: [] },
    },
    'umbrellas-cherbourg': {
      title: 'The Umbrellas of Cherbourg', meta: 'Demy · 1964',
      director: 'Jacques Demy', year: 1964, country: 'France', runtime: 91, genres: ['Musical', 'Romance'],
      hero: 'umbrellas-cherbourg--2',
      line: 'A jewel-box musical where every word is sung — and the young lovers don’t get the ending the colours promise.',
      synopsis: 'In the seaside town of Cherbourg, umbrella-shop girl Geneviève and mechanic Guy are parted when he’s sent to the Algerian War. Demy films their everyday heartbreak entirely through Michel Legrand’s sung-through score.',
      sits: 'The most ravishing of all film musicals — wall-to-wall colour and melody in the service of a quietly devastating story.',
      cast: [['Catherine Deneuve', 'Geneviève'], ['Nino Castelnuovo', 'Guy']],
      crew: { Director: 'Jacques Demy', Writer: 'Jacques Demy', Music: 'Michel Legrand', Cinematography: 'Jean Rabier' },
      take: { who: 'dana', by: 'Dana Mercer', role: 'Notebook editor',
        quote: 'Every line sung, every frame a different sherbet. The new restoration is almost edible — and the heartbreak underneath has only sharpened.' },
      where: { stream: [{ name: 'Max' }, { name: 'Criterion Channel' }], rent: [{ name: 'Apple TV' }], buy: [{ name: 'Apple TV' }] },
    },
    'paris-texas': {
      title: 'Paris, Texas', meta: 'Wenders · 1984',
      director: 'Wim Wenders', year: 1984, country: 'West Germany · France', runtime: 145, genres: ['Drama'],
      line: 'A man walks out of the desert after four lost years to find his son, and the wife he can only speak to through glass.',
      synopsis: 'Mute and amnesiac, Travis is collected from the Texas desert by his brother and slowly reconnects with the young son he abandoned, before setting out to find the boy’s mother — leading to a peep-booth confession that levels you.',
      sits: 'Wenders’ Palme d’Or-winner — an American road movie seen by a German eye, scored by Ry Cooder’s lonesome slide guitar.',
      cast: [['Harry Dean Stanton', 'Travis'], ['Nastassja Kinski', 'Jane'], ['Dean Stockwell', 'Walt']],
      crew: { Director: 'Wim Wenders', Writer: 'Sam Shepard', Cinematography: 'Robby Müller', Music: 'Ry Cooder' },
      take: { who: 'lena', by: 'Lena Okonkwo', role: 'a member you follow',
        quote: 'Red cap, blue sky, Ry Cooder’s slide guitar like a wound. The peep-show scene is two people and a pane of glass, and it levels you.' },
      where: { stream: [{ name: 'Criterion Channel' }, { name: 'Max' }], rent: [{ name: 'Apple TV' }], buy: [] },
    },
    'cleo': {
      title: 'Cléo from 5 to 7', meta: 'Varda · 1962',
      director: 'Agnès Varda', year: 1962, country: 'France', runtime: 90, genres: ['Drama'],
      line: 'Two hours in near real time with a pop singer waiting on a cancer result, watching herself be watched.',
      synopsis: 'From five o’clock, Cléo drifts through Paris — a tarot reading, a café, a lover, a park — killing time before a medical verdict, her vanity slowly giving way to a clear-eyed look at her own life.',
      sits: 'Varda’s Left Bank landmark — the female gaze turning the city, and the self, into something newly seen.',
      cast: [['Corinne Marchand', 'Cléo'], ['Antoine Bourseiller', 'Antoine']],
      crew: { Director: 'Agnès Varda', Writer: 'Agnès Varda', Cinematography: 'Jean Rabier' },
      take: { who: 'dana', by: 'Dana Mercer', role: 'Notebook editor',
        quote: 'Two hours in near real time with a woman waiting on a diagnosis, watching herself be watched. Varda turns vanity into mortality and back again.' },
      where: { stream: [{ name: 'Criterion Channel' }, { name: 'Max' }], rent: [{ name: 'Apple TV' }], buy: [] },
    },
    'call-me-by-your-name': {
      title: 'Call Me by Your Name', meta: 'Guadagnino · 2017',
      director: 'Luca Guadagnino', year: 2017, country: 'Italy · USA', runtime: 132, genres: ['Romance', 'Drama'],
      line: 'A summer in northern Italy, a visiting student, and a first love you can feel the heat coming off.',
      synopsis: 'In 1983, precocious 17-year-old Elio falls for Oliver, the American graduate staying with his family for the season, in a sun-drenched romance that aches all the more for knowing summers end.',
      sits: 'Guadagnino’s tactile coming-of-age — and an ending, held on Elio’s face, that ranks among the bravest in modern cinema.',
      cast: [['Timothée Chalamet', 'Elio'], ['Armie Hammer', 'Oliver'], ['Michael Stuhlbarg', 'Mr Perlman']],
      crew: { Director: 'Luca Guadagnino', Writer: 'James Ivory', Cinematography: 'Sayombhu Mukdeeprom' },
      take: { who: 'priya', by: 'Priya Anand', role: 'a member you follow',
        quote: 'A summer you can feel the heat coming off. Let the credits run over Elio’s face — the bravest, most generous ending I know.' },
      where: { stream: [{ name: 'Max' }, { name: 'Hulu' }], rent: [{ name: 'Apple TV' }], buy: [{ name: 'Apple TV' }] },
    },
    'petite-maman': {
      title: 'Petite Maman', meta: 'Sciamma · 2021',
      director: 'Céline Sciamma', year: 2021, country: 'France', runtime: 72, genres: ['Drama', 'Fantasy'],
      hero: 'petite-maman--2',
      line: 'Clearing out her late grandmother’s house, a grieving girl meets another child in the woods — her own mother, aged eight.',
      synopsis: 'After her grandmother dies, eight-year-old Nelly wanders the forest behind the family home and befriends a girl building a hut, who turns out to be her mother as a child — a quiet fable about understanding our parents.',
      sits: 'Sciamma in miniature — seventy-two minutes that hold grief, time travel and reconciliation without a wasted frame.',
      cast: [['Joséphine Sanz', 'Nelly'], ['Gabrielle Sanz', 'Marion']],
      crew: { Director: 'Céline Sciamma', Writer: 'Céline Sciamma', Cinematography: 'Claire Mathon' },
      take: { who: 'priya', by: 'Priya Anand', role: 'a member you follow',
        quote: 'Seventy-two minutes, and it understands grief better than films four times its length. A child meets her mother as a child. That’s the whole miracle.' },
      where: { stream: [{ name: 'Hulu' }, { name: 'MUBI' }], rent: [{ name: 'Apple TV' }], buy: [] },
    },
    'columbus': {
      title: 'Columbus', meta: 'Kogonada · 2017',
      director: 'Kogonada', year: 2017, country: 'USA', runtime: 104, genres: ['Drama'],
      line: 'Two strangers walk the modernist buildings of an Indiana town, talking their way toward the lives they’re stuck in.',
      synopsis: 'When his father collapses, Jin is stranded in Columbus, Indiana, where he meets Casey, a young woman tethered to her recovering mother. Their friendship unfolds against the town’s famous architecture.',
      sits: 'Kogonada’s composed debut — a film that uses space and stillness the way others use plot.',
      cast: [['John Cho', 'Jin'], ['Haley Lu Richardson', 'Casey'], ['Parker Posey', 'Eleanor']],
      crew: { Director: 'Kogonada', Writer: 'Kogonada', Cinematography: 'Elisha Christian' },
      where: { stream: [{ name: 'Criterion Channel' }], rent: [{ name: 'Apple TV' }], buy: [] },
    },
    'drive-my-car': {
      title: 'Drive My Car', meta: 'Hamaguchi · 2021',
      director: 'Ryusuke Hamaguchi', year: 2021, country: 'Japan', runtime: 179, genres: ['Drama'],
      hero: 'drive-my-car--2',
      line: 'A grieving actor and the quiet young woman assigned to drive his red Saab process loss at the speed of a road trip.',
      synopsis: 'Two years after his wife’s death, theatre director Yusuke Kafuku stages a multilingual Uncle Vanya in Hiroshima and, against his wishes, is assigned a reserved chauffeur — their long drives slowly opening old wounds.',
      sits: 'Hamaguchi’s Oscar-winning Murakami adaptation — three hours that pass like weather, grief metabolised through Chekhov.',
      cast: [['Hidetoshi Nishijima', 'Yusuke Kafuku'], ['Tōko Miura', 'Misaki'], ['Reika Kirishima', 'Oto']],
      crew: { Director: 'Ryusuke Hamaguchi', Writer: 'Ryusuke Hamaguchi · Takamasa Oe', Cinematography: 'Hidetoshi Shinomiya' },
      take: { who: 'priya', by: 'Priya Anand', role: 'a member you follow',
        quote: 'Three hours that pass like weather. Grief processed at the speed of a red Saab and a Chekhov rehearsal. I cried somewhere around Hokkaido.' },
      where: { stream: [{ name: 'MUBI' }, { name: 'Criterion Channel' }], rent: [{ name: 'Apple TV' }], buy: [] },
    },
    'worst-person': {
      title: 'The Worst Person in the World', meta: 'Trier · 2021',
      director: 'Joachim Trier', year: 2021, country: 'Norway', runtime: 128, genres: ['Drama', 'Romance'],
      line: 'A woman edging through her late twenties in Oslo keeps changing course — careers, lovers, the person she means to be.',
      synopsis: 'Across twelve chapters, Julie drifts between studies, jobs and two very different men, trying to author her own life in a romantic comedy that’s really about indecision, time and mortality.',
      sits: 'The capstone of Trier’s Oslo trilogy — a generational portrait that refuses to punish its heroine for not having it figured out.',
      cast: [['Renate Reinsve', 'Julie'], ['Anders Danielsen Lie', 'Aksel'], ['Herbert Nordrum', 'Eivind']],
      crew: { Director: 'Joachim Trier', Writer: 'Joachim Trier · Eskil Vogt', Cinematography: 'Kasper Tuxen' },
      take: { who: 'priya', by: 'Priya Anand', role: 'a member you follow',
        quote: 'The rare film about being lost in your thirties that doesn’t punish its heroine for it. Reinsve makes indecision look like the most alive thing in the world.' },
      where: { stream: [{ name: 'Hulu' }, { name: 'MUBI' }], rent: [{ name: 'Apple TV' }], buy: [] },
    },
    'moonrise-kingdom': {
      title: 'Moonrise Kingdom', meta: 'Anderson · 2012',
      director: 'Wes Anderson', year: 2012, country: 'USA', runtime: 94, genres: ['Comedy', 'Romance'],
      hero: 'moonrise-kingdom--2',
      line: 'Two twelve-year-olds fall in love and run away together on a New England island, and the whole adult world gives chase.',
      synopsis: 'In the summer of 1965, orphan Khaki Scout Sam and bookish Suzy elope into the wilderness of Penzance Island, sending parents, scoutmaster and police into a storm-bound pursuit, in Anderson’s most tender storybook.',
      sits: 'Peak Wes Anderson whimsy with a real heart — first love rendered as a hand-drawn map.',
      cast: [['Jared Gilman', 'Sam'], ['Kara Hayward', 'Suzy'], ['Bruce Willis', 'Captain Sharp'], ['Edward Norton', 'Scout Master Ward']],
      crew: { Director: 'Wes Anderson', Writer: 'Wes Anderson · Roman Coppola', Cinematography: 'Robert Yeoman' },
      where: { stream: [{ name: 'Max' }], rent: [{ name: 'Apple TV' }], buy: [{ name: 'Apple TV' }] },
    },
    // Added 2026-06-14 on request from the User Profile session (both appear in
    // Lena's canon). Metadata verified via MUBI v4 API (ids 781 / 406102);
    // portrait posters live at stills/<slug>.jpg. No landscape still yet, so the
    // film page uses its blurred-poster hero fallback (not in LAND_STILL).
    'yi-yi': {
      title: 'Yi Yi', meta: 'Yang · 2000',
      director: 'Edward Yang', year: 2000, country: 'Taiwan · Japan', runtime: 173, genres: ['Drama', 'Romance'],
      line: 'A Taipei family — a weary father, a daughter falling in love, a small boy with a camera — each meets life’s hardest questions across one unhurried year.',
      synopsis: 'When his mother slips into a coma, every member of NJ’s middle-class Taipei family is quietly forced to take stock — his teenage daughter through a first romance, his small son through the back of his own camera, and NJ himself through a chance reunion with the woman he didn’t marry.',
      sits: 'Edward Yang’s final film, and his warmest — a three-hour family symphony that holds a whole life, from a wedding to a funeral, in its open hands. A companion to his own A Brighter Summer Day.',
      cast: [['Wu Nien-Jen', 'NJ'], ['Issei Ogata', 'Mr. Ota'], ['Kelly Lee', 'Ting-Ting'], ['Jonathan Chang', 'Yang-Yang'], ['Elaine Jin', 'Min-Min']],
      crew: { Director: 'Edward Yang', Writer: 'Edward Yang', Cinematography: 'Yang Wei-han' },
      where: { stream: [{ name: 'MUBI' }, { name: 'Criterion Channel' }], rent: [{ name: 'Apple TV' }], buy: [] },
    },
    'love-that-remains': {
      title: 'The Love That Remains', meta: 'Pálmason · 2025',
      director: 'Hlynur Pálmason', year: 2025, country: 'Iceland · Denmark', runtime: 109, genres: ['Drama'],
      line: 'A couple come apart, gently and not so gently, across the four seasons of one Icelandic year.',
      synopsis: 'Filming his own children, Hlynur Pálmason follows a separating couple and their three kids through a single year — the playful mornings and the heavy silences alike — and finds both the comedy and the ache in a family learning how to love each other differently.',
      sits: 'Pálmason (Godland) turns his painterly, season-spanning eye on his own household — domestic life rendered with the grandeur he usually saves for landscape.',
      cast: [['Saga Garðarsdóttir', ''], ['Sverrir Gudnason', ''], ['Ingvar Eggert Sigurðsson', '']],
      crew: { Director: 'Hlynur Pálmason', Writer: 'Hlynur Pálmason', Cinematography: 'Maria von Hausswolff' },
      where: { stream: [{ name: 'MUBI' }], rent: [], buy: [] },
    },
  };

  /* legacy tuple map, derived so it can never drift from CATALOGUE */
  const FILMS = {};
  for (const slug in CATALOGUE) FILMS[slug] = [CATALOGUE[slug].title, CATALOGUE[slug].meta];

  /* film slug -> essay/feature id (article.html?id=…). The bidirectional
     half of "essay as doorway": the film links back to the writing. */
  const ESSAYS = {
    'aftersun': 'aftersun-home-movies',
    'stalker': 'long-take-patience',
    'past-lives': 'warmth-not-lesser',
  };
  function essayForFilm(slug) { return ESSAYS[slug] || null; }

  /* The signed lists. `kind:'notebook'` is editorial (bylined to an editor);
     `kind:'person'` is signed by a profile; `kind:'collab'` is co-authored
     (Spotify-style) — owner + named collaborators, each film attributed to the
     person who `by`-added it, with `reactions` (person ids who ♥'d it). `note`
     on a film is the curator's connective logic. */
  const LISTS = {
    /* the collaborative list — "you" + Priya, the intimate two-person case.
       Named-invitees-only (not a public link): `collaborators` can edit,
       `invited` are pending. Per-film `by`/`reactions` drive attribution. */
    'watch-together': { kind: 'collab', owner: 'you', collaborators: ['you', 'priya'], invited: [],
      title: 'Things to watch together', cover: 'in-the-mood-for-love--1',
      thesis: 'The two-person canon — films we’re saving for an evening with nothing else on. One of us adds, the other finds it waiting. No rush, no rules, just the next one we watch side by side.',
      updated: 'Priya added 2 days ago',
      films: [
        { k: 'past-lives', by: 'priya', note: 'For when we’re feeling brave about the roads not taken.', reactions: ['you'] },
        { k: 'in-the-mood-for-love', by: 'you', note: 'You said you’d never seen it. We’re fixing that.', reactions: ['priya'] },
        { k: 'portrait-lady-fire', by: 'priya', reactions: ['you'] },
        { k: 'moonrise-kingdom', by: 'you', note: 'Something light, for a Sunday.' },
        { k: 'call-me-by-your-name', by: 'priya' },
        { k: 'drive-my-car', by: 'you', note: 'Long, but we have the time.', reactions: ['priya'] },
        { k: 'columbus', by: 'priya' },
      ] },
    'refuse-to-cut-away': { kind: 'notebook', editor: 'Theo Park', title: 'Films that refuse to cut away', cover: 'stalker--1',
      thesis: 'The long take isn’t a director showing off — it’s a director trusting you to keep looking. Eight films that hold a single shot until it turns from unbearable to tender, where duration itself becomes the subject. Watch them late, watch them whole.',
      updated: 'Published this week',
      films: [
        { k: 'jeanne-dielman', note: 'The kitchen in real time — three hours that rewire how you read a single gesture.' },
        { k: 'satantango', note: 'Seven hours, and the rain never stops. The cut you’re waiting for never comes.' },
        { k: 'stalker', note: 'The Zone asks for patience and repays it. The camera refuses to blink first.' },
        { k: 'mirror' },
        { k: 'taste-of-cherry', note: 'A car, a road, a question repeated. Kiarostami lets the silence answer.' },
        { k: 'turin-horse' },
        { k: 'news-from-home' },
        { k: 'tree-of-life' },
      ] },
    'restored': { kind: 'notebook', editor: 'Dana Mercer', title: 'Restored this season', cover: 'umbrellas-cherbourg--1',
      thesis: 'New 4K restorations, now streaming — seen the way their directors intended, grain and all. Films pulled back from fading prints, their colour and silence returned.',
      updated: 'Updated this season',
      films: [
        { k: 'lavventura', note: 'Antonioni’s vanishing act — the restoration finally lets the greys breathe.', custom: ["L'avventura", 'Antonioni · 1960'] },
        { k: 'cleo', note: 'Two hours in real time with a woman waiting on a diagnosis. Newly luminous.' },
        { k: 'umbrellas-cherbourg', note: 'Every frame a different sherbet. The new scan is almost edible.' },
        { k: 'news-from-home' },
      ] },
    'in-total-silence': { kind: 'person', who: 'lena', title: 'In total silence', cover: 'jeanne-dielman--1',
      thesis: 'Films best watched alone, phone in another room. Stillness as a demand, not an absence — pictures that only open up when nothing else is competing for your attention.',
      updated: 'Updated 3 weeks ago',
      films: [
        { k: 'stalker', note: 'The Zone asks for patience and repays it. Six rewatches in; different every time.' },
        { k: 'jeanne-dielman', note: 'The original. Sit with the boredom until it becomes dread.' },
        { k: 'mirror' },
        { k: 'satantango', note: 'Clear an evening. Clear two.' },
        { k: 'taste-of-cherry' },
        { k: 'news-from-home' },
      ] },
    'comes-with-a-warning': { kind: 'person', who: 'marco', title: 'Comes with a warning', cover: 'suspiria--1',
      thesis: 'Cinema that rattles the room. Nothing here plays as background — these are films that physically rearrange you. Bring the volume. Maybe bring a friend.',
      updated: 'Updated last week',
      films: [
        { k: 'suspiria', note: 'The colour is the plot. Turn every light off.' },
        { k: 'climax', note: 'Do not stop it once it starts. You won’t be able to anyway.' },
        { k: 'possession', note: 'Adjani in the subway. The single most committed performance ever filmed.' },
        { k: 'enter-the-void' },
        { k: 'mandy' },
        { k: 'titane' },
      ] },
    'being-held': { kind: 'person', who: 'priya', title: 'Films that feel like being held', cover: 'aftersun--1',
      thesis: 'For the evenings that ache a little. Warmth is not a lesser feeling — these are the films that forgive, that hold, that send you to bed a little softer than they found you.',
      updated: 'Updated 2 weeks ago',
      films: [
        { k: 'portrait-lady-fire', note: 'Longing as its own reward. The last shot undoes me every time.' },
        { k: 'call-me-by-your-name', note: 'A summer you can feel the heat of. Let the credits run.' },
        { k: 'aftersun', note: 'A father, a camcorder, a dance floor. You won’t see it coming.' },
        { k: 'past-lives' },
        { k: 'umbrellas-cherbourg' },
        { k: 'petite-maman' },
      ] },
    'longer-than-three-hours': { kind: 'person', who: 'lena', title: 'Longer than three hours', cover: 'satantango--1',
      thesis: 'Films that ask for an evening and give back a year. Length as commitment, not endurance.',
      updated: 'Updated last month',
      films: [{ k: 'satantango' }, { k: 'brighter-summer-day' }, { k: 'tree-of-life' }, { k: 'mirror' }] },
    'neon-and-dread': { kind: 'person', who: 'marco', title: 'Neon & dread', cover: 'enter-the-void--1',
      thesis: 'Neon as a warning light. The palette is the mood — saturated, synthetic, sublime.',
      updated: 'Updated last week',
      films: [{ k: 'enter-the-void' }, { k: 'neon-demon' }, { k: 'mandy' }, { k: 'beyond-black-rainbow' }, { k: 'climax' }] },
    'cried-in-public': { kind: 'person', who: 'priya', title: 'Cried in public', cover: 'past-lives--1',
      thesis: 'No shame in it. The films that found me on a train, in a cinema, at someone else’s wedding.',
      updated: 'Updated 2 months ago',
      films: [{ k: 'past-lives' }, { k: 'aftersun', note: 'The dance floor. I had to leave the carriage.' }, { k: 'worst-person' }, { k: 'umbrellas-cherbourg' }, { k: 'drive-my-car' }] },
    'first-features': { kind: 'person', who: 'marco', title: 'The debut that floored me', cover: 'aftersun--1',
      thesis: 'First films that arrive fully formed — no throat-clearing, no apprenticeship. The work of people who already knew exactly what they were doing.',
      updated: 'Updated last month',
      films: [
        { k: 'aftersun', note: 'Charlotte Wells, first time out, and already this assured. Unfair, really.' },
        { k: 'past-lives' },
        { k: 'columbus' },
      ] },
  };

  /* every list a film appears in, ordered by human proximity:
     lists by people you follow first, then the Notebook, then the wider
     community. Returns [{ id, list, who, note, followed }]. */
  function listsWithFilm(slug) {
    const out = [];
    for (const id in LISTS) {
      const L = LISTS[id];
      const entry = L.films.find((f) => f.k === slug);
      if (!entry) continue;
      const followed = L.kind === 'person' && FOLLOWING.includes(L.who);
      out.push({ id, list: L, who: L.kind === 'person' ? PEOPLE[L.who] : null, note: entry.note || '', followed });
    }
    const rank = (r) => (r.followed ? 0 : r.list.kind === 'notebook' ? 1 : 2);
    out.sort((a, b) => rank(a) - rank(b));
    return out;
  }

  const LAND_STILL = new Set(['aftersun', 'call-me-by-your-name', 'cleo', 'enter-the-void', 'hausu',
    'in-the-mood-for-love', 'jeanne-dielman', 'mirror', 'mulholland-drive', 'paris-texas', 'past-lives',
    'portrait-lady-fire', 'possession', 'satantango', 'stalker', 'suspiria', 'taste-of-cherry', 'tree-of-life', 'umbrellas-cherbourg',
    // landscape stills added from film-grab so every page that can have a still hero does
    'turin-horse', 'goodbye-dragon-inn', 'news-from-home', 'mandy', 'beyond-black-rainbow', 'tetsuo', 'titane',
    'neon-demon', 'society', 'petite-maman', 'columbus', 'drive-my-car', 'worst-person', 'moonrise-kingdom', 'parasite']);

  /* Prototype-wide rule: HORIZONTAL/landscape image slots use a STILL, never
     the (portrait) poster — a poster cropped to landscape reads as "cut off".
     Posters belong in portrait slots only (masonry tiles, the peek, the film
     page intro). landStill() returns the best landscape still key for a slug:
     the curated `hero` if set, else the default `--1`, else null (caller then
     falls back to a blurred-fill contained poster — full poster, never cropped).
     stillsFor() lists every landscape still a film owns (slug--1, slug--2). */
  function landStill(slug) {
    const r = CATALOGUE[slug];
    if (r && r.hero) return r.hero;
    return LAND_STILL.has(slug) ? slug + '--1' : null;
  }
  function stillsFor(slug) {
    return LAND_STILL.has(slug) ? [slug + '--1', slug + '--2'] : [];
  }

  /* ============================================================
     The watchlist — the demo viewer's OWN queue ("what I mean to
     watch"), distinct from Canon (ranked identity) and the signed
     LISTS (authored arguments). It is the single shared store every
     page writes to: film.html's "+ Watchlist" button, list rows, the
     shelf count, and watchlist.html all read/write through here so
     they can never drift.

     Each entry is { slug, from } where `from` is the PROVENANCE — the
     human source you saved it from. It resolves (see provenanceFor)
     to a list id (a signed LIST), a person id (saved off their shelf),
     or a literal: 'film-page' (added straight from the film) / 'search'.
     This is the "discovery is human" thread made visible on the page.

     State persists in sessionStorage so an add on the film page is
     still there after navigating to the watchlist — the prototype runs
     on a real local server (server.js), not an artifact sandbox, so
     storage is available; we degrade to in-memory if it is not. ---- */
  const WL_KEY = 'marquee.watchlist';
  const WL_VIS_KEY = 'marquee.watchlist.visibility';

  /* seed — a coherent "you": thoughtful, warm, a little slow. Every
     entry carries a real provenance so the page reads as lived-in. */
  const WATCHLIST_SEED = [
    { slug: 'drive-my-car',        from: 'cried-in-public' },
    { slug: 'petite-maman',        from: 'being-held' },
    { slug: 'columbus',            from: 'first-features' },
    { slug: 'worst-person',        from: 'cried-in-public' },
    { slug: 'cleo',                from: 'restored' },
    { slug: 'umbrellas-cherbourg', from: 'restored' },
    { slug: 'goodbye-dragon-inn',  from: 'lena' },
    { slug: 'vitalina-varela',     from: 'lena' },
    { slug: 'paris-texas',         from: 'film-page' },
    { slug: 'brighter-summer-day', from: 'longer-than-three-hours' },
    { slug: 'taste-of-cherry',     from: 'in-total-silence' },
    { slug: 'news-from-home',      from: 'refuse-to-cut-away' },
    { slug: 'turin-horse',         from: 'refuse-to-cut-away' },
    { slug: 'titane',              from: 'comes-with-a-warning' },
  ];

  function wlRead(key) { try { return sessionStorage.getItem(key); } catch (e) { return null; } }
  function wlWrite(key, val) { try { sessionStorage.setItem(key, val); } catch (e) {} }

  let WATCHLIST, _visibility;
  (function hydrate() {
    const raw = wlRead(WL_KEY);
    if (raw) { try { WATCHLIST = JSON.parse(raw); } catch (e) { WATCHLIST = null; } }
    if (!Array.isArray(WATCHLIST)) { WATCHLIST = WATCHLIST_SEED.slice(); wlWrite(WL_KEY, JSON.stringify(WATCHLIST)); }
    _visibility = wlRead(WL_VIS_KEY) || 'private';   // private by default
  })();

  function wlPersist() { wlWrite(WL_KEY, JSON.stringify(WATCHLIST)); }

  function inWatchlist(slug) { return WATCHLIST.some((e) => e.slug === slug); }
  function watchlistCount() { return WATCHLIST.length; }

  /* add to the FRONT — the most recent intent reads first. Returns true
     if it was actually added (false if already present). */
  function addToWatchlist(slug, from) {
    if (inWatchlist(slug)) return false;
    WATCHLIST.unshift({ slug, from: from || 'film-page' });
    wlPersist();
    return true;
  }
  function removeFromWatchlist(slug) {
    const i = WATCHLIST.findIndex((e) => e.slug === slug);
    if (i < 0) return false;
    WATCHLIST.splice(i, 1);
    wlPersist();
    return true;
  }
  /* toggle convenience for the film-page button. Returns the new state. */
  function toggleWatchlist(slug, from) {
    if (inWatchlist(slug)) { removeFromWatchlist(slug); return false; }
    addToWatchlist(slug, from); return true;
  }
  /* hand-ordering: move the entry at fromIdx to toIdx (its final index).
     This IS the manual order — the watchlist's resting arrangement, which
     the "Your order" sort surfaces and persists. */
  function moveWatchlistTo(fromIdx, toIdx) {
    if (fromIdx < 0 || fromIdx >= WATCHLIST.length) return;
    toIdx = Math.max(0, Math.min(toIdx, WATCHLIST.length - 1));
    if (toIdx === fromIdx) return;
    const [mv] = WATCHLIST.splice(fromIdx, 1);
    WATCHLIST.splice(toIdx, 0, mv);
    wlPersist();
  }

  function watchlistVisibility() { return _visibility; }
  function setWatchlistVisibility(v) { _visibility = (v === 'public') ? 'public' : 'private'; wlWrite(WL_VIS_KEY, _visibility); return _visibility; }

  /* resolve a `from` token into a human provenance line for the page:
     { label, href } where label is display text ("Lena’s shelf",
     "In total silence", "added from the film"). href deep-links to the
     source when there is one (the list / the person’s shelf). */
  function provenanceFor(from) {
    if (from && LISTS[from]) {
      const L = LISTS[from];
      const who = L.kind === 'notebook' ? 'the Notebook' : (PEOPLE[L.who] ? PEOPLE[L.who].name.split(' ')[0] + '’s list' : 'a list');
      return { label: L.title, source: who, href: 'list.html?id=' + from };
    }
    if (from && PEOPLE[from]) {
      return { label: PEOPLE[from].name.split(' ')[0] + '’s shelf', source: 'a member you follow', href: 'index.html#' + from };
    }
    if (from === 'search') return { label: 'a search', source: 'you found it', href: null };
    if (from === 'library') return { label: 'the Library', source: 'you found it browsing', href: 'catalogue.html' };
    return { label: 'the film', source: 'you added it', href: null };   // 'film-page' / default
  }

  /* ============================================================
     YOUR voice on a film — the three stores that make the page
     personal rather than read-only. All persist in sessionStorage,
     exactly like the watchlist, so an action on the film page is still
     there on the watchlist, the profile, or after a reload. Three
     distinct things, deliberately kept apart:

       WATCHED — the diary fact ("I have seen this"). A real toggle,
                 no longer a throwaway boolean on the page.
       NOTES   — your ONE LINE on a film. The note/quote layer was
                 display-only (editorial takes, curators' list notes);
                 this is the viewer's own entry into that same layer.
                 One note per film, yours, editable. Star averages stay
                 deferred — this is a sentence, not a score.
       CANON   — your RANKED favourites (the ranking entry point back
                 into your own identity). Order = rank; appending puts a
                 film last, you re-rank on your profile. Mirrors the
                 per-profile canon shape in index.html so a future "you"
                 profile can read straight from here.
     ============================================================ */
  const WD_KEY = 'marquee.watched';
  const NOTE_KEY = 'marquee.notes';
  const CANON_KEY = 'marquee.canon';

  /* a coherent "you": the warm, slow taste the watchlist already implies,
     but the half you've SEEN — favourites watched, a few notes in your own
     hand. Lived-in on first load; demonstrates the note layer working. */
  const WATCHED_SEED = [
    { slug: 'in-the-mood-for-love', at: 'last month' },
    { slug: 'portrait-lady-fire',   at: 'last month' },
    { slug: 'aftersun',             at: 'this month' },
    { slug: 'past-lives',           at: 'this month' },
    { slug: 'jeanne-dielman',       at: 'this year' },
    { slug: 'call-me-by-your-name', at: 'last year' },
  ];
  const NOTES_SEED = {
    'aftersun': { text: 'Watched it twice in a week. The second time I knew what was coming and it was worse.', at: 'this month' },
    'in-the-mood-for-love': { text: 'Priya finally made me sit down for it. She was right, as usual.', at: 'last month' },
    'portrait-lady-fire': { text: 'Page 28. That’s the whole review.', at: 'last month' },
  };
  /* your ranked canon — watched favourites, best first. Appending from a
     film page lands a title at the end; you re-rank on your profile. */
  const CANON_SEED = [
    { slug: 'in-the-mood-for-love' },
    { slug: 'portrait-lady-fire', note: 'The one I measure the others against.' },
    { slug: 'jeanne-dielman' },
    { slug: 'aftersun' },
    { slug: 'past-lives' },
  ];

  let WATCHED, NOTES, CANON;
  (function hydrateMine() {
    const raw = (key) => { const v = wlRead(key); if (!v) return null; try { return JSON.parse(v); } catch (e) { return null; } };
    const w = raw(WD_KEY);   WATCHED = Array.isArray(w) ? w : WATCHED_SEED.slice();
    const n = raw(NOTE_KEY);  NOTES = (n && typeof n === 'object') ? n : Object.assign({}, NOTES_SEED);
    const c = raw(CANON_KEY); CANON = Array.isArray(c) ? c : CANON_SEED.slice();
    if (!Array.isArray(w)) wlWrite(WD_KEY, JSON.stringify(WATCHED));
    if (!(n && typeof n === 'object')) wlWrite(NOTE_KEY, JSON.stringify(NOTES));
    if (!Array.isArray(c)) wlWrite(CANON_KEY, JSON.stringify(CANON));
  })();

  /* ---- watched ---- */
  function inWatched(slug) { return WATCHED.some((e) => e.slug === slug); }
  function watchedCount() { return WATCHED.length; }
  function markWatched(slug) {
    if (inWatched(slug)) return false;
    WATCHED.unshift({ slug, at: 'just now' });
    wlWrite(WD_KEY, JSON.stringify(WATCHED));
    return true;
  }
  function unmarkWatched(slug) {
    const i = WATCHED.findIndex((e) => e.slug === slug);
    if (i < 0) return false;
    WATCHED.splice(i, 1);
    wlWrite(WD_KEY, JSON.stringify(WATCHED));
    return true;
  }
  function toggleWatched(slug) {
    if (inWatched(slug)) { unmarkWatched(slug); return false; }
    markWatched(slug); return true;
  }

  /* ---- your one-line note ---- */
  function myNote(slug) { return NOTES[slug] || null; }
  /* set (and persist) your note. Empty/blank text clears it. Returns the
     stored note, or null when cleared. */
  function setMyNote(slug, text) {
    const t = (text || '').trim();
    if (!t) { delete NOTES[slug]; }
    else { NOTES[slug] = { text: t, at: (NOTES[slug] && NOTES[slug].at) || 'just now' }; }
    wlWrite(NOTE_KEY, JSON.stringify(NOTES));
    return NOTES[slug] || null;
  }
  function clearMyNote(slug) { return setMyNote(slug, ''); }

  /* ---- your ranked canon ---- */
  function inCanon(slug) { return CANON.some((e) => e.slug === slug); }
  function canonCount() { return CANON.length; }
  /* 1-based rank, or 0 if not in the canon. */
  function canonRank(slug) { const i = CANON.findIndex((e) => e.slug === slug); return i < 0 ? 0 : i + 1; }
  function addToCanon(slug, note) {
    if (inCanon(slug)) return false;
    const e = { slug }; if (note && note.trim()) e.note = note.trim();
    CANON.push(e);   // append: a new favourite enters last, you re-rank on your profile
    wlWrite(CANON_KEY, JSON.stringify(CANON));
    return true;
  }
  function removeFromCanon(slug) {
    const i = CANON.findIndex((e) => e.slug === slug);
    if (i < 0) return false;
    CANON.splice(i, 1);
    wlWrite(CANON_KEY, JSON.stringify(CANON));
    return true;
  }
  function toggleCanon(slug) {
    if (inCanon(slug)) { removeFromCanon(slug); return false; }
    addToCanon(slug); return true;
  }

  /* ---- private margin notes on Notebook articles ----
     The on-thesis answer to "comments": NOT a public thread (that's the
     town square the research warns against) but a PRIVATE margin — you
     highlight a line in an essay and leave yourself a note, kept in your
     Notebook, seen by no one. Keyed by article id; each note stores the
     quoted text (so the highlight re-applies on load) and your line. */
  const MARGIN_KEY = 'marquee.margin';
  const MARGIN_SEED = {
    'aftersun-home-movies': [
      { id: 1, quote: 'the only place he still moves', note: 'Six words, and the whole film is already in them.', at: 'this month' },
      { id: 2, quote: 'the wanting-to is the love', note: 'Came back to this line twice. Still the truest thing here.', at: 'this month' },
    ],
  };
  let MARGIN;
  (function hydrateMargin() {
    const v = wlRead(MARGIN_KEY); let m = null;
    if (v) { try { m = JSON.parse(v); } catch (e) {} }
    MARGIN = (m && typeof m === 'object') ? m : JSON.parse(JSON.stringify(MARGIN_SEED));
    if (!(m && typeof m === 'object')) wlWrite(MARGIN_KEY, JSON.stringify(MARGIN));
  })();
  function marginPersist() { wlWrite(MARGIN_KEY, JSON.stringify(MARGIN)); }
  /* notes for one article, in the order they were made */
  function marginNotes(articleId) { return (MARGIN[articleId] || []).slice(); }
  function marginCount(articleId) { return (MARGIN[articleId] || []).length; }
  function addMarginNote(articleId, quote, note) {
    const q = (quote || '').trim(), n = (note || '').trim();
    if (!q || !n) return null;
    if (!MARGIN[articleId]) MARGIN[articleId] = [];
    const id = MARGIN[articleId].reduce((mx, e) => Math.max(mx, e.id || 0), 0) + 1;
    const entry = { id, quote: q, note: n, at: 'just now' };
    MARGIN[articleId].push(entry);
    marginPersist();
    return entry;
  }
  /* edit a note's text; empty text removes it (returns false on miss) */
  function updateMarginNote(articleId, id, note) {
    const arr = MARGIN[articleId] || []; const e = arr.find((x) => x.id === id);
    if (!e) return false;
    const n = (note || '').trim();
    if (!n) return removeMarginNote(articleId, id);
    e.note = n; marginPersist(); return true;
  }
  function removeMarginNote(articleId, id) {
    const arr = MARGIN[articleId]; if (!arr) return false;
    const i = arr.findIndex((x) => x.id === id); if (i < 0) return false;
    arr.splice(i, 1); if (!arr.length) delete MARGIN[articleId];
    marginPersist(); return true;
  }

  /* a light, shared index of the Notebook pieces (id → title/kicker/film/href),
     so any surface — not just article.html — can resolve a margin note back to
     the piece it was made on. Lets the profile show a reading record. */
  const ARTICLES = {
    'aftersun-home-movies': { title: 'The home movies that haunt us', kicker: 'Feature', film: 'aftersun', href: 'article.html?id=aftersun-home-movies' },
    'long-take-patience':   { title: 'In praise of the long take',     kicker: 'Essay',   film: 'stalker',   href: 'article.html?id=long-take-patience' },
    'warmth-not-lesser':    { title: 'Warmth is not a lesser feeling',  kicker: 'Opinion', film: 'past-lives', href: 'article.html?id=warmth-not-lesser' },
    'colour-of-dread':      { title: 'The colour of dread',             kicker: 'Video essay', film: 'suspiria', href: 'essay.html?id=colour-of-dread' },
    'restoration-grain':    { title: 'Grain, and other things worth saving', kicker: 'Video essay', film: 'umbrellas-cherbourg', href: 'essay.html?id=restoration-grain' },
  };
  /* every margin note you've made, newest first, each resolved to its piece —
     the flat feed behind the profile's reading record. */
  function allMarginNotes() {
    const out = [];
    for (const aid in MARGIN) {
      const a = ARTICLES[aid] || { title: aid, kicker: 'Notebook', href: '#', film: null };
      (MARGIN[aid] || []).forEach((n) => out.push({ articleId: aid, article: a, id: n.id, quote: n.quote, note: n.note, at: n.at }));
    }
    return out.reverse();
  }

  /* ============================================================
     Collaborative lists (the Spotify borrow). A `kind:'collab'`
     list is co-authored: `collaborators` may edit, each film is
     attributed to whoever `by`-added it, and `reactions` holds the
     person ids who ♥'d it. "You" can add / remove your own / react
     live; the partner's picks are seeded. Edits persist per-list in
     sessionStorage so they survive navigation, like the watchlist.

     Named-invitees-only: there is no public link. `invited` holds
     pending handles; only people on the list see and edit it. ----  */
  const CL_KEY = (id) => 'marquee.collab.' + id;

  /* hydrate every collab list's mutable parts (films + invited) from
     storage on load, so a previous session's adds/reactions return. */
  (function hydrateCollab() {
    for (const id in LISTS) {
      if (LISTS[id].kind !== 'collab') continue;
      const raw = wlRead(CL_KEY(id));
      if (!raw) continue;
      try {
        const saved = JSON.parse(raw);
        if (Array.isArray(saved.films)) LISTS[id].films = saved.films;
        if (Array.isArray(saved.invited)) LISTS[id].invited = saved.invited;
      } catch (e) {}
    }
  })();
  function collabPersist(id) {
    const L = LISTS[id]; if (!L) return;
    wlWrite(CL_KEY(id), JSON.stringify({ films: L.films, invited: L.invited || [] }));
  }

  function isCollaborator(id, who) {
    const L = LISTS[id];
    return !!(L && L.kind === 'collab' && (L.collaborators || []).includes(who || 'you'));
  }
  function collabHasFilm(id, slug) {
    const L = LISTS[id];
    return !!(L && L.films.some((f) => f.k === slug));
  }
  /* add a film as `by` (defaults to you). New picks go to the END — a
     list read top-to-bottom is a shared history, newest last. An optional
     one-line `note` is the curator's connective logic, now writeable from
     the film page (it carries your note onto the entry). */
  function addToCollab(id, slug, by, note) {
    const L = LISTS[id];
    if (!L || L.kind !== 'collab' || collabHasFilm(id, slug)) return false;
    const entry = { k: slug, by: by || 'you', reactions: [] };
    if (note && note.trim()) entry.note = note.trim();
    L.films.push(entry);
    collabPersist(id);
    return true;
  }
  function removeFromCollab(id, slug) {
    const L = LISTS[id]; if (!L) return false;
    const i = L.films.findIndex((f) => f.k === slug);
    if (i < 0) return false;
    L.films.splice(i, 1);
    collabPersist(id);
    return true;
  }
  /* toggle `who`'s reaction on a film. Returns the new reacted state. */
  function toggleReaction(id, slug, who) {
    who = who || 'you';
    const L = LISTS[id]; if (!L) return false;
    const f = L.films.find((x) => x.k === slug); if (!f) return false;
    if (!Array.isArray(f.reactions)) f.reactions = [];
    const i = f.reactions.indexOf(who);
    if (i < 0) f.reactions.push(who); else f.reactions.splice(i, 1);
    collabPersist(id);
    return i < 0;
  }
  function inviteToCollab(id, handle) {
    const L = LISTS[id]; if (!L || L.kind !== 'collab') return false;
    if (!L.invited) L.invited = [];
    const h = String(handle || '').trim().replace(/^@?/, '@');
    if (h.length < 2 || L.invited.includes(h)) return false;
    L.invited.push(h);
    collabPersist(id);
    return true;
  }
  /* contributor → how many films they added, e.g. {you:3, priya:4},
     in collaborator order. Drives the masthead activity line. */
  function collabActivity(id) {
    const L = LISTS[id]; if (!L || L.kind !== 'collab') return [];
    return (L.collaborators || []).map((who) => ({
      who, person: personById(who),
      count: L.films.filter((f) => (f.by || L.owner) === who).length,
    }));
  }

  /* ============================================================
     Sorting (the Amos borrow). His Letterboxd gripe was "you can't
     select two criteria at once" — so the watchlist and the lists
     get a TWO-LEVEL sort (primary, then a tiebreaker). One shared
     engine here so both surfaces sort identically.

     Fields come from the catalogue; director/year fall back to
     parsing the "Director · Year" meta string for thin records, and
     `custom` (a list entry's own [title, meta]) overrides when set. ----  */
  function filmField(slug, custom) {
    const r = CATALOGUE[slug] || {};
    const title = (custom && custom[0]) || r.title || slug;
    const meta = (custom && custom[1]) || r.meta || '';
    let director = r.director, year = r.year;
    if (meta) {
      const parts = meta.split('·').map((s) => s.trim());
      if (!director) director = parts[0] || '';
      if (!year) { const y = parseInt(parts[parts.length - 1], 10); if (!isNaN(y)) year = y; }
    }
    // strip a leading article so "The Turin Horse" files under T-for-Turin
    const sortTitle = title.replace(/^(the|a|an|le|la|les|l['’])\s*/i, '').toLowerCase();
    return { title, sortTitle, director: (director || '').toLowerCase(), year: year || 0, runtime: r.runtime || 0 };
  }

  /* the selectable sort fields, in menu order. `cmp` compares two
     filmField() records; 'added' has none (means "keep input order"). */
  const lastName = (s) => { const p = (s || '').trim().split(/\s+/); return p[p.length - 1] || ''; };
  const SORT_FIELDS = {
    'added':    { label: 'Date added' },
    'title':    { label: 'Title (A–Z)',       cmp: (a, b) => a.sortTitle.localeCompare(b.sortTitle) },
    'director': { label: 'Director (A–Z)',    cmp: (a, b) => lastName(a.director).localeCompare(lastName(b.director)) || a.year - b.year },
    'year-new': { label: 'Year (newest)',     cmp: (a, b) => b.year - a.year },
    'year-old': { label: 'Year (oldest)',     cmp: (a, b) => a.year - b.year },
    'rt-short': { label: 'Runtime (shortest)', cmp: (a, b) => a.runtime - b.runtime },
    'rt-long':  { label: 'Runtime (longest)',  cmp: (a, b) => b.runtime - a.runtime },
  };

  /* sort `items` by primary then secondary, stably. fieldFn maps an
     item to a filmField() record. Returns a NEW array; 'added'/'' at a
     level contributes nothing (so two blanks = original order). */
  function sortFilms(items, primary, secondary, fieldFn) {
    const cmps = [primary, secondary]
      .map((k) => SORT_FIELDS[k] && SORT_FIELDS[k].cmp)
      .filter(Boolean);
    if (!cmps.length) return items.slice();
    return items
      .map((it, i) => ({ it, i, f: fieldFn(it) }))
      .sort((A, B) => {
        for (const c of cmps) { const r = c(A.f, B.f); if (r) return r; }
        return A.i - B.i;   // stable: fall back to original order
      })
      .map((d) => d.it);
  }

  global.CATALOGUE = CATALOGUE;
  global.FILMS = FILMS;
  global.PEOPLE = PEOPLE;
  global.LISTS = LISTS;
  global.FOLLOWING = FOLLOWING;
  global.LAND_STILL = LAND_STILL;
  global.landStill = landStill;
  global.stillsFor = stillsFor;
  global.listsWithFilm = listsWithFilm;
  global.essayForFilm = essayForFilm;
  global.WATCHLIST = WATCHLIST;
  global.inWatchlist = inWatchlist;
  global.watchlistCount = watchlistCount;
  global.addToWatchlist = addToWatchlist;
  global.removeFromWatchlist = removeFromWatchlist;
  global.moveWatchlistTo = moveWatchlistTo;
  global.toggleWatchlist = toggleWatchlist;
  global.watchlistVisibility = watchlistVisibility;
  global.setWatchlistVisibility = setWatchlistVisibility;
  global.provenanceFor = provenanceFor;
  global.inWatched = inWatched;
  global.watchedCount = watchedCount;
  global.markWatched = markWatched;
  global.unmarkWatched = unmarkWatched;
  global.toggleWatched = toggleWatched;
  global.myNote = myNote;
  global.setMyNote = setMyNote;
  global.clearMyNote = clearMyNote;
  global.inCanon = inCanon;
  global.canonCount = canonCount;
  global.canonRank = canonRank;
  global.addToCanon = addToCanon;
  global.removeFromCanon = removeFromCanon;
  global.toggleCanon = toggleCanon;
  global.marginNotes = marginNotes;
  global.marginCount = marginCount;
  global.addMarginNote = addMarginNote;
  global.updateMarginNote = updateMarginNote;
  global.removeMarginNote = removeMarginNote;
  global.ARTICLES = ARTICLES;
  global.allMarginNotes = allMarginNotes;
  global.ME = ME;
  global.personById = personById;
  global.isCollaborator = isCollaborator;
  global.collabHasFilm = collabHasFilm;
  global.addToCollab = addToCollab;
  global.removeFromCollab = removeFromCollab;
  global.toggleReaction = toggleReaction;
  global.inviteToCollab = inviteToCollab;
  global.collabActivity = collabActivity;
  global.filmField = filmField;
  global.SORT_FIELDS = SORT_FIELDS;
  global.sortFilms = sortFilms;
})(window);
