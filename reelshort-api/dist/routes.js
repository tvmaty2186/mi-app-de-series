"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = createRouter;
const express_1 = require("express");
const reelshort_1 = require("./reelshort");
const ID = /^[a-z0-9]+$/i;
function createRouter(client) {
    const router = (0, express_1.Router)();
    /** Ejecuta la consulta y traduce cada tipo de falla a su código HTTP. */
    const respond = async (res, query) => {
        try {
            res.json(await query());
        }
        catch (e) {
            if (e instanceof reelshort_1.PaidEpisodeError) {
                res.status(402).json({ error: e.message });
            }
            else if (e instanceof reelshort_1.NotFoundError) {
                res.status(404).json({ error: e.message });
            }
            else {
                console.error('ReelShort error:', e.message);
                res.status(502).json({ error: 'ReelShort request failed', details: e.message });
            }
        }
    };
    const bad = (res, error) => res.status(400).json({ error });
    router.get('/catalog', (_req, res) => respond(res, async () => ({ shelves: await client.getCatalog() })));
    router.get('/search', (req, res) => {
        const keywords = String(req.query.keywords ?? '').trim();
        const page = Number(req.query.page ?? 1);
        if (!keywords)
            return bad(res, 'Keywords required');
        if (!Number.isInteger(page) || page < 1)
            return bad(res, 'Invalid page');
        return respond(res, () => client.search(keywords, page));
    });
    router.get('/episodes/:book_id', (req, res) => {
        const bookId = String(req.params.book_id);
        const filteredTitle = String(req.query.filtered_title ?? '');
        if (!ID.test(bookId))
            return bad(res, 'Invalid book_id');
        if (!filteredTitle)
            return bad(res, 'filtered_title required');
        return respond(res, () => client.getEpisodes(bookId, filteredTitle));
    });
    router.get('/video/:book_id/:episode_num', (req, res) => {
        const bookId = String(req.params.book_id);
        const episodeNum = Number(req.params.episode_num);
        const filteredTitle = String(req.query.filtered_title ?? '');
        const chapterId = String(req.query.chapter_id ?? '');
        if (!filteredTitle || !chapterId) {
            return bad(res, 'filtered_title and chapter_id required');
        }
        if (!ID.test(bookId) || !ID.test(chapterId) || !Number.isInteger(episodeNum)) {
            return bad(res, 'Invalid parameters');
        }
        return respond(res, async () => {
            const [video, { episodes }] = await Promise.all([
                client.getVideoUrl(episodeNum, filteredTitle, bookId, chapterId),
                client.getEpisodes(bookId, filteredTitle),
            ]);
            const idx = episodes.findIndex((e) => e.episode === episodeNum);
            return {
                video_url: video.video_url,
                episode: video.serial_number,
                duration: video.duration,
                next_episode: idx === -1 ? null : episodes[idx + 1] ?? null,
            };
        });
    });
    router.get('/dramadub', (_req, res) => respond(res, () => client.getDramaDub()));
    router.get('/newrelease', (_req, res) => respond(res, () => client.getNewRelease()));
    router.get('/recommended', (_req, res) => respond(res, () => client.getRecommended()));
    return router;
}
