// Everything the site says about the organs, from the lowest floor to the highest. Add a stream here and it appears in the calendar.
// Times are UTC. "yt" is the YouTube video id.
export const PLACES = [
  { name: 'Saint-Sulpice', city: 'Paris', zone: 'Europe/Paris', organ: 'Aristide Cavaillé-Coll, 1862',
    replay: { yt: 'oeAqPrXVvgU', title: 'Zuzana Ferjenčíková plays Liszt, Mozart and Franck', when: 'Recorded live, 22 November 2026' } },
  { name: 'National Cathedral', city: 'Washington, DC', zone: 'America/New_York', organ: 'Ernest M. Skinner, 1938. Its pipes are being restored until 2029, and a digital organ stands in',
    replay: { yt: 'X5GWTx6fFkg', title: 'Michael Hey in recital', when: 'Recorded live, 22 November 2026' } },
  { name: 'Grace Cathedral', city: 'San Francisco', zone: 'America/Los_Angeles', organ: 'Aeolian-Skinner, 1934. 7,466 pipes',
    watch: 'https://gracecathedral.org/watch-grace-cathedral/' },
  { name: 'Martinikerk', city: 'Groningen', zone: 'Europe/Amsterdam', organ: 'Arp Schnitger, 1692',
    replay: { yt: 'Pi0IuyTS_ic', title: 'Bach, Toccata and fugue in D minor', when: 'Leo van Doeselaar, for the Netherlands Bach Society' } },
  { name: 'Sint-Bavokerk', city: 'Haarlem', zone: 'Europe/Amsterdam', organ: 'Christian Müller, 1738',
    replay: { yt: 'RzswHY9mNoI', title: 'Bach, Prelude and fugue in G major', when: 'Matthias Havinga, for the Netherlands Bach Society' } },
  { name: 'Waalse Kerk', city: 'Amsterdam', zone: 'Europe/Amsterdam', organ: 'Christian Müller, 1734',
    replay: { yt: 'gQMUTuNfBww', title: 'Bach, Dorian toccata and fugue', when: 'Leo van Doeselaar, for the Netherlands Bach Society' } },
  { name: 'Lutheran Church', city: 'The Hague', zone: 'Europe/Amsterdam', organ: 'Johann Heinrich Hartmann Bätz, 1762',
    replay: { yt: 'zzBXZ__LN_M', title: 'Bach, Passacaglia in C minor', when: 'Reitze Smits, for the Netherlands Bach Society' } },
  { name: 'Sankt Burchardi', city: 'Halberstadt', zone: 'Europe/Berlin', organ: 'John Cage, As Slow as Possible', always: true },
];
// Streams announced by the churches themselves.
export const LIVES = [
  { place: 1, at: '2026-12-25T18:30:00Z', title: 'Christmas Day organ recital', by: 'The Cathedral organists', yt: 'bqzZYcQXLI8' },
  { place: 2, at: '2027-01-03T23:00:00Z', title: 'Organ recital', by: 'Raymond Nagem', url: 'https://gracecathedral.org/watch-grace-cathedral/' },
  { place: 2, at: '2027-02-07T23:00:00Z', title: 'Organ recital', by: 'Stephen Buzard', url: 'https://gracecathedral.org/watch-grace-cathedral/' },
  { place: 1, at: '2027-02-21T19:00:00Z', title: 'Organ recital', by: 'David Enlow', url: 'https://cathedral.org/calendar/organ-recital-david-enlow/' },
  { place: 2, at: '2027-03-07T23:00:00Z', title: 'Organ recital', by: 'Robert Huw Morgan', url: 'https://gracecathedral.org/watch-grace-cathedral/' },
  { place: 1, at: '2027-03-28T18:00:00Z', title: 'Easter Day organ recital', by: 'The Cathedral organists', url: 'https://cathedral.org/calendar/easter-day-organ-recital-2027/' },
  { place: 2, at: '2027-04-04T22:00:00Z', title: 'Organ recital', by: 'Patrick Pope', url: 'https://gracecathedral.org/calendar-events/organ-recital-by-patrick-pope-in-person-and-livestream/' },
  { place: 2, at: '2027-05-02T22:00:00Z', title: 'Organ recital', by: 'Christopher Keady', url: 'https://gracecathedral.org/watch-grace-cathedral/' },
];
