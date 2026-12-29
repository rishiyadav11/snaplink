"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const strict_1 = __importDefault(require("node:assert/strict"));
const node_test_1 = require("node:test");
const app_1 = __importDefault(require("../src/app"));
const urlModel_1 = __importDefault(require("../src/models/urlModel"));
const normalizeUrl_1 = require("../src/utils/normalizeUrl");
const store = new Map();
let base = '';
let server;
(0, node_test_1.before)(() => __awaiter(void 0, void 0, void 0, function* () {
    node_test_1.mock.method(urlModel_1.default, 'findOne', (q) => __awaiter(void 0, void 0, void 0, function* () { var _a; return (_a = [...store.values()].find((u) => u.originalUrl === q.originalUrl)) !== null && _a !== void 0 ? _a : null; }));
    node_test_1.mock.method(urlModel_1.default, 'create', (doc) => __awaiter(void 0, void 0, void 0, function* () {
        store.set(doc.shortId, Object.assign(Object.assign({}, doc), { clicks: 0 }));
        return doc;
    }));
    node_test_1.mock.method(urlModel_1.default, 'findOneAndUpdate', (q) => __awaiter(void 0, void 0, void 0, function* () {
        const url = store.get(q.shortId);
        if (url)
            url.clicks++;
        return url !== null && url !== void 0 ? url : null;
    }));
    yield new Promise((resolve) => { server = app_1.default.listen(0, resolve); });
    base = `http://localhost:${server.address().port}`;
}));
(0, node_test_1.after)(() => { server.close(); });
const shorten = (originalUrl) => fetch(`${base}/api/shorten`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ originalUrl }),
});
(0, node_test_1.test)('normalizeUrl accepts web links and adds a missing scheme', () => {
    strict_1.default.equal((0, normalizeUrl_1.normalizeUrl)(' example.com/a?b=1 '), 'https://example.com/a?b=1');
    strict_1.default.equal((0, normalizeUrl_1.normalizeUrl)('http://example.com'), 'http://example.com/');
    strict_1.default.equal((0, normalizeUrl_1.normalizeUrl)('example.com:8080/x'), 'https://example.com:8080/x');
});
(0, node_test_1.test)('normalizeUrl rejects everything else', () => {
    for (const bad of ['', 'hello', 'javascript:alert(1)', 'data:text/html,x', 'ftp://example.com', 42, null, 'x'.repeat(3000)]) {
        strict_1.default.equal((0, normalizeUrl_1.normalizeUrl)(bad), null, String(bad).slice(0, 30));
    }
});
(0, node_test_1.test)('shortens, redirects and counts the click', () => __awaiter(void 0, void 0, void 0, function* () {
    const res = yield shorten('https://example.com/long');
    strict_1.default.equal(res.status, 201);
    const { shortUrl } = (yield res.json());
    strict_1.default.ok(shortUrl.startsWith(`${base}/api/`));
    const hop = yield fetch(shortUrl, { redirect: 'manual' });
    strict_1.default.equal(hop.status, 302);
    strict_1.default.equal(hop.headers.get('location'), 'https://example.com/long');
    strict_1.default.equal([...store.values()][0].clicks, 1);
}));
(0, node_test_1.test)('returns the same link for the same URL', () => __awaiter(void 0, void 0, void 0, function* () {
    const [a, b] = [yield shorten('https://example.com/same'), yield shorten('https://example.com/same')];
    strict_1.default.deepEqual(yield a.json(), yield b.json());
}));
(0, node_test_1.test)('rejects unsafe input and unknown ids', () => __awaiter(void 0, void 0, void 0, function* () {
    strict_1.default.equal((yield shorten('javascript:alert(1)')).status, 400);
    strict_1.default.equal((yield fetch(`${base}/api/nope`)).status, 404);
}));
