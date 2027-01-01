import axios from 'axios';
import {
  SearchResult,
  SearchPage,
  CatalogShelf,
  EpisodeList,
  VideoData,
  BookInfoFull,
  BookshelfData,
} from './types';

interface RawChapter {
  chapter_id: string;
  chapter_name: string;
  like_count: number;
  publish_at: string;
  create_time: string;
}

interface RawBook {
  book_id?: string;
  book_title: string;
  book_pic: string;
  special_desc: string;
  chapter_count: number;
  chapter_base?: RawChapter[];
}

/** La serie o el episodio no existe en ReelShort. */
export class NotFoundError extends Error {}

/** El episodio es pago: ReelShort no entrega el enlace de video. */
export class PaidEpisodeError extends Error {}

const SITE = 'https://www.reelshort.com';
const MAX_REDIRECTS = 3;

class ReelShortAPI {
  private headers: Record<string, string>;
  private buildId: string | null = null;
  readonly lang: string;

  constructor(lang: string = process.env.REELSHORT_LANG || 'es') {
    this.lang = lang;
    this.headers = {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      Accept: 'application/json, text/plain, */*',
      'Accept-Language': `${lang},en;q=0.8`,
      Referer: `${SITE}/`,
      Origin: SITE,
    };
  }

  async init(): Promise<void> {
    try {
      await this.updateBuildId();
    } catch (e: any) {
      // El servidor arranca igual: se reintenta en el primer pedido.
      console.error('Could not get build ID:', e.message);
    }
  }

  private async updateBuildId(): Promise<void> {
    const res = await axios.get(`${SITE}/${this.lang}`, {
      headers: this.headers,
      timeout: 10000,
    });
    const match = String(res.data).match(/"buildId":"([^"]+)"/);
    if (!match) throw new Error('Build ID not found');
    this.buildId = match[1];
    console.log(`Build ID: ${this.buildId}`);
  }

  /**
   * Pide los datos de una página del sitio (`path` ya codificado, sin idioma).
   * Sigue las redirecciones internas y renueva el build ID si venció.
   */
  private async getPage(
    path: string,
    query: Record<string, string> = {}
  ): Promise<any> {
    const usedBuildId = this.buildId;
    if (usedBuildId) {
      try {
        return await this.fetchPage(path, query);
      } catch (e: any) {
        if (e instanceof NotFoundError || e.response?.status !== 404) throw e;
        // 404 sin "notFound": el sitio se actualizó y el build ID ya no sirve.
      }
    }
    await this.updateBuildId();
    try {
      return await this.fetchPage(path, query);
    } catch (e: any) {
      if (e.response?.status === 404) throw new NotFoundError('Not found');
      throw e;
    }
  }

  private async fetchPage(
    path: string,
    query: Record<string, string>
  ): Promise<any> {
    let current = path;
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const params = new URLSearchParams(query);
      if (/^(movie|episodes)\//.test(current)) {
        params.set('slug', decodeURIComponent(current.split('/')[1]));
      }
      const page = current ? `/${current}` : '';
      const url = `${SITE}/_next/data/${this.buildId}/${this.lang}${page}.json?${params}`;

      const res = await axios.get(url, {
        headers: this.headers,
        timeout: 15000,
        validateStatus: (st) => (st >= 200 && st < 300) || st === 404,
      });
      if (res.status === 404) {
        if (res.data?.notFound) throw new NotFoundError('Not found');
        throw Object.assign(new Error('HTTP 404'), { response: res });
      }

      const props = res.data?.pageProps;
      if (!props) throw new Error('Unexpected response from ReelShort');
      const target = props.__N_REDIRECT;
      if (!target) return props;

      const prefix = `/${this.lang}/`;
      const next = String(target).split('?')[0];
      // Redirigir a otra sección (p. ej. la portada) significa que no existe.
      if (!next.startsWith(`${prefix}${path.split('/')[0]}/`)) {
        throw new NotFoundError('Not found');
      }
      current = next.slice(prefix.length);
    }
    throw new Error('Too many redirects');
  }

  async search(keywords: string, page = 1): Promise<SearchPage> {
    // El sitio redirige si se le pide explícitamente la página 1.
    const props = await this.getPage('search', {
      keywords,
      ...(page > 1 && { page: String(page) }),
    });
    return {
      results: (props.books ?? []).map((b: any) => this.toSearchResult(b)),
      page: props.page ?? page,
      total_pages: props.totalPage ?? 1,
    };
  }

  private toSearchResult(book: any): SearchResult {
    return {
      book_id: book._id ?? book.book_id,
      book_title: book.book_title ?? '',
      filtered_title: this.filterTitle(book.book_title ?? ''),
      book_pic: book.book_pic ?? '',
      chapter_count: book.chapter_count ?? 0,
      special_desc: book.special_desc ?? '',
    };
  }

  /** Todas las secciones de la portada. */
  async getCatalog(): Promise<CatalogShelf[]> {
    const list = await this.getRawBookshelves();
    return list
      .filter((s) => s.bookshelf_name && s.books?.length)
      .map((s) => ({
        name: s.bookshelf_name,
        books: s.books
          .map((b: any) => this.toSearchResult(b))
          .filter((b: SearchResult) => b.book_id),
      }));
  }

  async getEpisodes(
    bookId: string,
    filteredTitle: string
  ): Promise<EpisodeList> {
    const slug = encodeURIComponent(`${filteredTitle}-${bookId}`);
    const { data } = await this.getPage(`movie/${slug}`);
    if (!data?.online_base) throw new NotFoundError('Book not found');
    const paidStart = data.paid_start ?? 0;
    return {
      // Puede diferir del pedido: el sitio redirige ids viejos al vigente.
      book_id: data.book_id,
      filtered_title: this.filterTitle(data.book_title ?? ''),
      book_title: data.book_title ?? '',
      special_desc: data.special_desc ?? '',
      paid_start: paidStart,
      episodes: data.online_base
        // Los avances y extras no llevan número de episodio.
        .filter((ep: any) => ep.serial_number > 0)
        .map((ep: any) => ({
          episode: ep.serial_number,
          chapter_id: ep.chapter_id,
          paid: paidStart > 0 && ep.serial_number >= paidStart,
        })),
    };
  }

  async getVideoUrl(
    episodeNum: number,
    filteredTitle: string,
    bookId: string,
    chapterId: string
  ): Promise<VideoData> {
    const slug = encodeURIComponent(
      `episode-${episodeNum}-${filteredTitle}-${bookId}-${chapterId}`
    );
    const { data } = await this.getPage(`episodes/${slug}`, { play_time: '1' });
    if (!data) throw new NotFoundError('Video not found');
    if (!data.video_url) {
      if (data.paid_start > 0 && episodeNum >= data.paid_start) {
        throw new PaidEpisodeError('Paid episode');
      }
      throw new NotFoundError('Video not found');
    }
    return {
      video_url: data.video_url,
      serial_number: data.serial_number ?? episodeNum,
      duration: data.duration ?? 0,
    };
  }

  private async getRawBookshelves(): Promise<any[]> {
    const props = await this.getPage('');
    const list = props.fallback?.['/api/ms/hall/webInfo']?.bookShelfList;
    if (!list) throw new Error('Failed to fetch bookshelf data');
    return list;
  }

  private async getBookIdFromSearch(
    filteredTitle: string
  ): Promise<string | null> {
    const { results } = await this.search(filteredTitle.replace(/-/g, ' '));
    return (
      results.find((r) => r.filtered_title === filteredTitle)?.book_id ?? null
    );
  }

  private async parseShelfData(shelf: any): Promise<BookshelfData> {
    const shelfName = shelf.bookshelf_name;
    const books: RawBook[] = shelf.books ?? [];

    const bookInfos: BookInfoFull[] = [];
    for (const book of books) {
      const filteredTitle = this.filterTitle(book.book_title ?? '');
      const bookId =
        book.book_id ??
        (await this.getBookIdFromSearch(filteredTitle));

      bookInfos.push({
        book_title: book.book_title,
        filtered_title: filteredTitle,
        book_pic: book.book_pic,
        special_desc: (book as any).special_desc ?? '',
        chapter_count: book.chapter_count ?? 0,
        book_id: bookId,
        chapter_base: (book.chapter_base ?? []).map(
          (ch: RawChapter) => ({
            chapter_id: ch.chapter_id,
            chapter_name: ch.chapter_name,
            like_count: ch.like_count ?? 0,
            publish_at: ch.publish_at ?? '',
            create_time: ch.create_time ?? '',
          })
        ),
      });
    }

    return {
      bookshelf_name: shelfName,
      books: bookInfos,
    };
  }

  private async getShelf(pattern: RegExp): Promise<BookshelfData> {
    const list = await this.getRawBookshelves();
    const shelf = list.find((s) => pattern.test(s.bookshelf_name ?? ''));
    if (!shelf) {
      const avail = list.map((s) => s.bookshelf_name).filter(Boolean);
      throw new NotFoundError(`Bookshelf not found. Available: ${avail.join(', ')}`);
    }
    return this.parseShelfData(shelf);
  }

  // El nombre de cada sección depende del idioma: español o indonesio.
  getDramaDub(): Promise<BookshelfData> {
    return this.getShelf(/serie doblada|drama dengan dub/i);
  }

  getNewRelease(): Promise<BookshelfData> {
    return this.getShelf(/nuevos lanzamientos|rilis baru/i);
  }

  getRecommended(): Promise<BookshelfData> {
    return this.getShelf(/más recomendados|lebih direkomendasikan/i);
  }

  filterTitle(title: string): string {
    return title
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/ /g, '-');
  }
}

export default ReelShortAPI;
