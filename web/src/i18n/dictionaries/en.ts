// The reference dictionary: pt.ts and es.ts must have the same shape (checked by `Dictionary`).

export const en = {
  locale: 'en',
  /** BCP 47 tag for Intl number formatting. */
  intl: 'en',
  meta: {
    title: 'moodtape',
    description: 'Find songs for the mood you are in.',
    catalogTitle: 'What’s in the catalog · moodtape',
  },
  layout: {
    catalog: 'Catalog',
    languages: 'Language',
    footer: 'Audio features from a public Kaggle dataset of Spotify tracks. Playback by Spotify.',
  },
  home: {
    title: 'Find songs for the mood you are in',
    lead: 'Pick a song you love or describe a vibe, and an AI picks matching tracks from the catalog, saying why.',
    catalogLink: 'What’s in the catalog?',
    searching: 'Searching…',
    results: 'Search results',
  },
  forms: {
    vibeLabel: 'Describe a vibe',
    vibePlaceholder: 'melancholic but danceable, for a late-night drive',
    play: '▶ Play',
    songLabel: 'Or start from a song you love',
    songPlaceholder: 'brooklyn baby, poltergeist banks…',
    search: 'Search',
  },
  findSimilar: {
    /** Sent to the AI as the vibe. */
    vibe: (query: string) => `songs that sound like "${query}"`,
    missingTitle: (query: string) => `“${query}” isn’t in our catalog.`,
    missingText: 'The AI can still find songs from the catalog that sound like it, if it knows the song.',
    notListed: 'Not the song you meant? The AI can find songs that sound like it.',
    button: '▶ Find similar songs',
  },
  feed: {
    heading: 'What others are listening to',
    note: 'Recent requests as the AI described them, never in the listener’s own words.',
    from: 'From',
    loading: 'Loading recent requests…',
  },
  mixtape: {
    newSearch: '← New search',
    recording: 'Recording your mixtape…',
    yours: 'Your mixtape',
    closest: 'Closest in sound',
    linerNotes: 'Liner notes',
    fallback: 'The AI could not pick tracks right now (its free quota may be used up), so these are the closest in sound.',
    side: (name: string) => `Side ${name}`,
    more: 'More like this →',
    rateLimited: 'You have asked for a lot of recommendations. Try again in a minute; the AI’s free quota is shared by every visitor.',
    unavailable: 'The AI is unavailable right now (free-tier quota). Try again later.',
    player: (title: string) => `Spotify player: ${title}`,
  },
  catalog: {
    title: 'What’s in the catalog',
    lead: 'Every recommendation comes from this catalog: a public dataset of Spotify tracks. Here is what it holds, and what it doesn’t.',
    loading: 'Reading the shelves…',
    unavailable: 'The catalog is unavailable right now. Try again later.',
    tracks: 'Tracks',
    artists: 'Artists',
    genres: 'Genres',
    soundHeading: 'How it sounds',
    soundNote: 'How many tracks sit at each point of the audio features the recommendations compare.',
    charts: {
      valence: { title: 'Mood (valence)', low: 'sad', high: 'happy' },
      energy: { title: 'Energy', low: 'calm', high: 'intense' },
      danceability: { title: 'Danceability', low: 'hard to dance to', high: 'danceable' },
      acousticness: { title: 'Acousticness', low: 'electronic', high: 'acoustic' },
      tempo: { title: 'Tempo' },
    },
    topArtists: 'Artists with the most tracks',
    missingHeading: 'What’s not here',
    missing: {
      notAll: {
        title: 'Not all of Spotify.',
        text: (genres: number, min: string, max: string) =>
          `The dataset took 1,000 tracks from each of ${genres} genres; after removing duplicates, each genre keeps ${min} to ${max}. So a niche genre has about as many tracks as pop.`,
      },
      notRecent: {
        title: 'No recent releases.',
        text: 'The dataset is a fixed snapshot with no release dates, and new tracks can’t be added: Spotify no longer gives new apps the audio features the recommendations compare.',
      },
      looseGenres: {
        title: 'Loose genre labels.',
        text: 'Genres come from how the dataset was collected, so a few tracks sit in a surprising one. Genre names are kept as the dataset spells them, in English.',
      },
      noBeat: {
        title: (count: string) => `${count} tracks without a beat`,
        text: '(tempo 0) are left out of the tempo chart.',
      },
      noLyrics: { title: 'No lyrics,', text: 'by design.' },
    },
    lookingFor: 'Looking for a song that isn’t here?',
    searchForIt: 'Search for it',
    lookingForEnd: 'and the AI can still find catalog songs that sound like it.',
    allGenres: (count: number) => `All ${count} genres`,
  },
  chart: {
    showTable: 'Show as table',
    range: 'Range',
    tracks: 'Tracks',
    tip: (label: string, count: string) => `${label}: ${count} tracks`,
    under: (bpm: number) => `under ${bpm} bpm`,
    over: (bpm: number) => `${bpm}+ bpm`,
    between: (from: number, to: number) => `${from}–${to} bpm`,
  },
  notFound: {
    title: 'Song not found',
    text: 'This song isn’t in the moodtape catalog.',
    link: 'Search for another song',
  },
};

export type Dictionary = typeof en;
