import { AlbumCoverArtPipe, AlbumLargeCoverArtPipe } from './album-pipe';

describe('album cover art pipes', () => {
  const album = {
    albumDetails: {
      name: 'Test album',
      uri: 'spotify:album:test',
      tracks: [],
      coverArt: {
        sources: [
          { url: 'small.jpg', height: 64 },
          { url: 'medium.jpg', height: 300 },
          { url: 'large.jpg', height: 640 },
        ],
      },
    },
    dailyChanges: { count: 0, change: 0, percentChange: 0 },
  };

  it('selects a cover suitable for normal album lists', () => {
    expect(new AlbumCoverArtPipe().transform(album)).toBe('medium.jpg');
  });

  it('selects a large cover for detail views', () => {
    expect(new AlbumLargeCoverArtPipe().transform(album)).toBe('large.jpg');
  });

  it('returns an empty string when no cover sources are available', () => {
    const albumWithoutArt = {
      ...album,
      albumDetails: { ...album.albumDetails, coverArt: { sources: [] } },
    };
    expect(new AlbumCoverArtPipe().transform(albumWithoutArt)).toBe('');
    expect(new AlbumLargeCoverArtPipe().transform(albumWithoutArt)).toBe('');
  });

  it('falls back to the first source when no source meets the size requirement', () => {
    const albumWithSmallArt = {
      ...album,
      albumDetails: {
        ...album.albumDetails,
        coverArt: { sources: [{ url: 'small.jpg' }] },
      },
    };

    expect(new AlbumCoverArtPipe().transform(albumWithSmallArt)).toBe('small.jpg');
    expect(new AlbumLargeCoverArtPipe().transform(albumWithSmallArt)).toBe('small.jpg');
  });
});
