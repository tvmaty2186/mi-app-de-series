"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = handler;
const fs_1 = require("fs");
const path_1 = __importDefault(require("path"));
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const swagger_ui_express_1 = __importDefault(require("swagger-ui-express"));
const reelshort_1 = __importDefault(require("./reelshort"));
const routes_1 = __importDefault(require("./routes"));
// Páginas que pueden usar la API desde el navegador.
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || 'https://tvmaty2186.github.io')
    .split(',')
    .map((o) => o.trim());
// La app, para abrirla desde este mismo servidor cuando corre en el repositorio.
const APP_HTML = path_1.default.resolve(__dirname, '../../index.html');
// Adónde enviar a quien abre la dirección de la API cuando la app no está al lado.
const APP_URL = process.env.APP_URL || 'https://tvmaty2186.github.io/mi-app-de-series/';
async function createApp() {
    const client = new reelshort_1.default();
    await client.init();
    const app = (0, express_1.default)();
    app.use((0, cors_1.default)({ origin: ALLOWED_ORIGINS }));
    app.use(express_1.default.json());
    const swaggerSpec = {
        openapi: '3.0.0',
        info: {
            title: 'ReelShort API',
            version: '1.0',
            description: 'API untuk mengakses konten ReelShort - Platform Nonton Drama China',
        },
        servers: [{ url: '/api/v1' }],
        paths: {
            '/reelshort/catalog': {
                get: {
                    tags: ['ReelShort'],
                    summary: 'Todas las secciones de la portada',
                    responses: { '200': { description: 'Secciones con sus series' } },
                },
            },
            '/reelshort/search': {
                get: {
                    tags: ['ReelShort'],
                    summary: 'Cari drama',
                    parameters: [
                        { name: 'keywords', in: 'query', required: true, schema: { type: 'string' } },
                        { name: 'page', in: 'query', required: false, schema: { type: 'integer' } },
                    ],
                    responses: { '200': { description: 'Daftar drama ditemukan' }, '400': { description: 'Keywords required' } },
                },
            },
            '/reelshort/episodes/{book_id}': {
                get: {
                    tags: ['ReelShort'],
                    summary: 'Daftar episode',
                    parameters: [
                        { name: 'book_id', in: 'path', required: true, schema: { type: 'string' } },
                        { name: 'filtered_title', in: 'query', required: true, schema: { type: 'string' } },
                    ],
                    responses: { '200': { description: 'Daftar episode' }, '400': { description: 'filtered_title required' } },
                },
            },
            '/reelshort/video/{book_id}/{episode_num}': {
                get: {
                    tags: ['ReelShort'],
                    summary: 'URL video',
                    parameters: [
                        { name: 'book_id', in: 'path', required: true, schema: { type: 'string' } },
                        { name: 'episode_num', in: 'path', required: true, schema: { type: 'integer' } },
                        { name: 'filtered_title', in: 'query', required: true, schema: { type: 'string' } },
                        { name: 'chapter_id', in: 'query', required: true, schema: { type: 'string' } },
                    ],
                    responses: { '200': { description: 'URL video' }, '402': { description: 'Episodio pago' }, '400': { description: 'filtered_title and chapter_id required' } },
                },
            },
            '/reelshort/dramadub': {
                get: {
                    tags: ['Bookshelf'],
                    summary: 'Bookshelf "Drama dengan Dub" - FULL DATA',
                    responses: { '200': { description: 'Data bookshelf' } },
                },
            },
            '/reelshort/newrelease': {
                get: {
                    tags: ['Bookshelf'],
                    summary: 'Bookshelf "Rilis Baru" - FULL DATA',
                    responses: { '200': { description: 'Data bookshelf' } },
                },
            },
            '/reelshort/recommended': {
                get: {
                    tags: ['Bookshelf'],
                    summary: 'Bookshelf "Lebih Direkomendasikan" - FULL DATA',
                    responses: { '200': { description: 'Data bookshelf' } },
                },
            },
        },
    };
    app.use('/docs', swagger_ui_express_1.default.serve, swagger_ui_express_1.default.setup(swaggerSpec));
    const router = (0, routes_1.default)(client);
    app.use('/api/v1/reelshort', router);
    app.get('/health', (_req, res) => res.json({ status: 'ok' }));
    if ((0, fs_1.existsSync)(APP_HTML)) {
        app.get('/', (_req, res) => res.sendFile(APP_HTML));
    }
    else {
        app.get('/', (_req, res) => res.redirect(APP_URL));
    }
    return app;
}
let app = null;
async function handler(req, res) {
    if (!app) {
        app = await createApp();
    }
    return app(req, res);
}
const PORT = process.env.PORT || 3000;
if (process.env.NODE_ENV !== 'production' || process.env.VERCEL !== '1') {
    createApp().then((app) => {
        app.listen(PORT, () => {
            console.log(`ReelShort API running on port ${PORT}`);
            console.log(`Swagger docs: http://localhost:${PORT}/docs`);
        });
    });
}
