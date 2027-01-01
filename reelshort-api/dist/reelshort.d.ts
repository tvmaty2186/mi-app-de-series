import { SearchPage, CatalogShelf, EpisodeList, VideoData, BookshelfData } from './types';
/** La serie o el episodio no existe en ReelShort. */
export declare class NotFoundError extends Error {
}
/** El episodio es pago: ReelShort no entrega el enlace de video. */
export declare class PaidEpisodeError extends Error {
}
declare class ReelShortAPI {
    private headers;
    private buildId;
    readonly lang: string;
    constructor(lang?: string);
    init(): Promise<void>;
    private updateBuildId;
    /**
     * Pide los datos de una página del sitio (`path` ya codificado, sin idioma).
     * Sigue las redirecciones internas y renueva el build ID si venció.
     */
    private getPage;
    private fetchPage;
    search(keywords: string, page?: number): Promise<SearchPage>;
    private toSearchResult;
    /** Todas las secciones de la portada. */
    getCatalog(): Promise<CatalogShelf[]>;
    getEpisodes(bookId: string, filteredTitle: string): Promise<EpisodeList>;
    getVideoUrl(episodeNum: number, filteredTitle: string, bookId: string, chapterId: string): Promise<VideoData>;
    private getRawBookshelves;
    private getBookIdFromSearch;
    private parseShelfData;
    private getShelf;
    getDramaDub(): Promise<BookshelfData>;
    getNewRelease(): Promise<BookshelfData>;
    getRecommended(): Promise<BookshelfData>;
    filterTitle(title: string): string;
}
export default ReelShortAPI;
