import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const ADMIN_TOKEN = 'hushtv_admin_Masterpan1';
const MAX_SOURCES = 15;
const MAX_CHARS_PER_SOURCE = 20000;

function htmlToText(html: string): string {
    let text = html
        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
        .replace(/<svg[\s\S]*?<\/svg>/gi, ' ');
    text = text.replace(/<\/(p|div|li|h[1-6]|tr|section|article|header|footer|blockquote)>/gi, '\n');
    text = text.replace(/<br\s*\/?>/gi, '\n');
    text = text.replace(/<[^>]+>/g, ' ');
    text = text
        .replace(/&nbsp;/gi, ' ')
        .replace(/&amp;/gi, '&')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/&quot;/gi, '"')
        .replace(/&#39;|&#x27;/gi, "'")
        .replace(/&mdash;/gi, '-')
        .replace(/&ndash;/gi, '-');
    text = text
        .split('\n')
        .map((line) => line.replace(/[ \t]+/g, ' ').trim())
        .filter((line) => line !== '')
        .join('\n');
    return text;
}

// hushtv.com renders its pages in the browser and only serves the finished
// markup to crawlers, so ask for it the way a crawler does.
const CRAWLER_UA = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)';

async function loadHtml(url: string, userAgent: string) {
    const res = await fetch(url, {
        headers: {
            'User-Agent': userAgent,
            'Accept': 'text/html,application/xhtml+xml'
        },
        signal: AbortSignal.timeout(20000)
    });
    if (!res.ok) return { ok: false, error: `HTTP ${res.status}` };
    return { ok: true, html: await res.text() };
}

async function fetchPageText(url: string) {
    try {
        let loaded = await loadHtml(url, CRAWLER_UA);
        if (loaded.ok && htmlToText(loaded.html).length < 400) {
            const plain = await loadHtml(url, 'Mozilla/5.0');
            if (plain.ok && htmlToText(plain.html).length > htmlToText(loaded.html).length) {
                loaded = plain;
            }
        }
        if (!loaded.ok) return { url, ok: false, error: loaded.error };
        const html = loaded.html;
        let text = htmlToText(html);
        const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
        const title = titleMatch ? htmlToText(titleMatch[1]) : '';
        if (text.length > MAX_CHARS_PER_SOURCE) text = text.slice(0, MAX_CHARS_PER_SOURCE) + '\n[... truncated]';
        if (!text) return { url, ok: false, error: 'No readable text found' };
        return { url, ok: true, title, text };
    } catch (error) {
        return { url, ok: false, error: error.message || 'Could not load page' };
    }
}

function appKnowledge(): string {
    return `# HushTV — Knowledge Pack

This document is the reference for answering customer questions about HushTV. Answer from these facts only. If something is not covered here, say you will pass the question to the HushTV team rather than guessing.

## 1. What HushTV is
- HushTV is an IPTV streaming player with a web player and a dedicated TV interface for Android TV, Fire TV and other big-screen browsers.
- Customers watch with the Xtream Codes login that comes with their subscription: a server URL, a username and a password.
- HushTV is the player, not the broadcaster. Channels, movies and series come from the customer's own subscription account, so content availability, picture quality, connection limits and account expiry are set by that provider.

## 2. Signing in
1. Open the HushTV web player and choose "Sign In To HushTV".
2. Enter the Server URL exactly as supplied with the subscription (the HushTV default is https://accesshsh.online:443).
3. Enter the username and password from the subscription.
4. Select Connect. When the details are accepted the account is saved on that device and the main menu opens.
- Account details are stored only on the device or browser used to sign in.
- Several accounts can be added; each one appears as its own card on the dashboard, and "Clear all data" removes the saved accounts from that device.

## 3. What customers can do
- Live TV: browse by main group (PPV & Events, Sports, USA, United Kingdom, Canada, Adult), then by channel category, then watch a channel with the programme guide showing what is on now and what is up next.
- Sports brings every sports category together, including Sportsnet/TSN 4K, MLB Live, MLB Teams, NFL Live, NFL Teams, NHL Live, NHL Teams, NBA Live, NBA Teams, WNBA Live, NCAAF, DAZN, Flo Hockey, TNT Sports UK and Sky Sports UK.
- Movies: browse by category, open a title for its poster, rating, cast and synopsis, then play it.
- Series: browse by category, open a series to see its seasons and episodes, then play an episode.
- Continue Watching: titles the customer started appear on the main menu and resume from where they stopped.
- Favorites: customers can star channels, movies and series to find them quickly later.
- Search: search across live channels, movies and series; the AI search answers a plain-language request with matching titles.
- Casting: the Cast button sends the channel being watched to a Chromecast device on the same Wi-Fi network.
- TV interface: the same account works at /tv, a full-screen layout built for TV remotes with D-pad navigation.

## 4. Common problems and fixes
- "Invalid username or password" or the sign-in form will not connect: the server URL, username or password is mistyped. Copy the details from the subscription email exactly, including the http:// or https:// prefix and the port, and try again.
- The sign-in page keeps returning to Welcome: no account is saved on that device yet, so sign in again. If an account was just cleared, add it again from the sign-in screen.
- A channel or movie will not play, or keeps buffering: check the internet connection first, then try another channel. If every stream fails, the subscription may be expired or out of connections. Buffering on a single channel is usually that channel's source.
- Only one stream at a time, or a stream stops when another starts: the subscription's connection limit has been reached. Close HushTV on the other device or contact the provider to add connections.
- The account works on one device but not another: the second device is either not signed in or is using an old server address. Sign in again with the current details.
- The TV app shows an old version of the site: reload the app; if it stays stale, clear the app cache or reinstall it.
- Content that used to play has disappeared: the provider removed or renamed the channel or title, or the subscription expired.

## 5. Owner tools (not customer-facing)
- The admin panel at /admin shows who is connected, sends broadcast messages that appear at the top of every player, and holds settings and usage analytics.
- Broadcast messages are used for outages, maintenance notices and announcements. They appear inside the player, so no email is needed.

## 6. Tone for replies
- Short, calm and practical. One fix at a time, in the order a customer can follow.
- Never ask for a password in chat. If a customer shares one, tell them to change it with their provider.
- Never promise refunds, free time or extra connections; those decisions belong to the provider or the HushTV team.`;
}

export default async function (req: Request): Promise<Response> {
    if (req.method === 'OPTIONS') {
        return new Response('ok', {
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type'
            }
        });
    }

    try {
        const base44 = createClientFromRequest(req);
        const body = await req.json().catch(() => ({}));
        const { admin_token, sources } = body;

        if (admin_token !== ADMIN_TOKEN) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        let urls: string[] = [];
        if (Array.isArray(sources)) {
            urls = sources;
        } else {
            const config = await base44.asServiceRole.entities.AppConfig.filter({ key: 'knowledge_sources' }, '-created_date', 1);
            if (config.length > 0) {
                try { urls = JSON.parse(config[0].value || '[]'); } catch { urls = []; }
            }
        }

        urls = urls
            .map((u) => String(u).trim())
            .filter((u) => /^https?:\/\//i.test(u))
            .slice(0, MAX_SOURCES);

        const pageResults = [];
        for (let i = 0; i < urls.length; i += 6) {
            const batch = urls.slice(i, i + 6);
            const settled = await Promise.all(batch.map((url) => fetchPageText(url)));
            pageResults.push(...settled);
        }

        const websiteSection = pageResults.length === 0
            ? 'No website pages were included in this export. Add page URLs in the admin Knowledge Pack tab to include them.'
            : pageResults.map((page) => {
                if (!page.ok) {
                    return `### ${page.url}\n(Could not be loaded: ${page.error})`;
                }
                return `### ${page.title ? page.title + ' — ' : ''}${page.url}\n\n${page.text}`;
            }).join('\n\n---\n\n');

        const markdown = `${appKnowledge()}

## 7. Website content

The pages below were copied from the HushTV website. Use them for pricing, plans, reseller and partner information, ordering steps and anything else published there.

${websiteSection}

---
Generated ${new Date().toISOString()}`;

        return Response.json({
            filename: 'hushtv-knowledge-pack.md',
            markdown,
            sources: pageResults.map((page) => ({
                url: page.url,
                ok: page.ok,
                chars: page.ok ? page.text.length : 0,
                error: page.ok ? null : page.error
            }))
        });
    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
}